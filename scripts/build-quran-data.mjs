// Converts QUL (Quranic Universal Library) dataset downloads into the static
// JSON the Quran section reads from /quran/.
//
// Input : QURAN_DATA_DIR (default ../../quran-data) — raw QUL downloads:
//           script-uthmani-ayah/simple.json        {s:a: {text}}
//           script-uthmani-words/words.json        {s:a:w: {text}}
//           translation-en-saheeh/translation-with-footnote-tags.json  {s:a: {t, f}}
//           translation-ur-junagarhi/translation-with-footnote-tags.json {s:a: {t, f}}
//           wbw-en/words.json, wbw-ur/words.json   {s:a:w: string}
//           transliteration/transliteration.json   {s:a: string}
//           tafsir-en-ibn-kathir/tafsir.json       {s:a: string | {text}} (HTML)
//           tafsir-ur-ibn-kathir/tafsir.json       {s:a: string | {text}} (HTML)
//           metadata/metadata.json                 {id: {name_simple, name_arabic, revelation_place, verses_count}}
//           surah-info/info-en.json, info-ur.json  {id: {text}} (HTML)
//           audio-afasy/segments.json              {s:a: {segments: [[w,start,end]], timestamp_from, timestamp_to}}
//           similar-ayahs/similar.json             {s:a: [{matched_ayah_key}]}
//           mutashabihat/mutashabihat.json         {s:a: [phraseId, ...]} (inverted at build)
//           ayah-themes/themes.json                {s:a: [theme, ...]} (converted from SQLite)
//           grammar/word-grammar.json              {s:a:w: {root, lemma, stem}} (converted from SQLite)
// Output: client/public/quran/metadata.json
//         client/public/quran/surahs/{1..114}.json
//         client/public/quran/search-index.json
//
// Audio: set QURAN_AUDIO_PATTERN to the per-surah MP3 URL pattern with
// {surah} (and optional {surah3} for zero-padded) placeholders, e.g.
//   QURAN_AUDIO_PATTERN="https://example.com/afasy/{surah3}.mp3" node scripts/build-quran-data.mjs
// Without it, surahs ship without audioUrl and the player stays hidden.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(here, "..");
const inputDir = process.env.QURAN_DATA_DIR ?? join(projectRoot, "..", "quran-data");
const outDir = join(projectRoot, "client", "public", "quran");
const audioPattern = process.env.QURAN_AUDIO_PATTERN ?? "";

function readJson(relPath) {
  const full = join(inputDir, relPath);
  if (!existsSync(full)) return null;
  return JSON.parse(readFileSync(full, "utf8"));
}

function requireJson(relPath, label) {
  const data = readJson(relPath);
  if (data === null) {
    console.error(`MISSING ${label}: expected ${join(inputDir, relPath)}`);
    process.exitCode = 1;
  }
  return data;
}

const ENTITIES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&apos;": "'", "&nbsp;": " " };
function htmlToText(html) {
  return String(html)
    .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(?:amp|lt|gt|quot|#39|apos|nbsp);/g, m => ENTITIES[m] ?? m)
    .replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(Number(n)))
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .split("\n").map(line => line.trim()).join("\n")
    .trim();
}

// {s:a: {t, f}} → Map ref → {text, footnotes[]}
function translationMap(data) {
  const map = new Map();
  for (const [ref, value] of Object.entries(data)) {
    if (typeof value === "string") { map.set(ref, { text: value, footnotes: [] }); continue; }
    const notes = [];
    const text = String(value.t ?? "")
      .replace(/<sup foot_note="(\d+)">(\d+)<\/sup>/g, (_m, id, n) => { notes.push(value.f?.[id] ?? ""); return ` [${n}]`; })
      .replace(/<[^>]+>/g, "");
    map.set(ref, { text, footnotes: notes });
  }
  return map;
}

function main() {
  mkdirSync(join(outDir, "surahs"), { recursive: true });

  const script = requireJson("script-uthmani-ayah/simple.json", "Uthmani ayah text");
  const enRaw = requireJson("translation-en-saheeh/translation-with-footnote-tags.json", "Saheeh International");
  const urRaw = requireJson("translation-ur-junagarhi/translation-with-footnote-tags.json", "Junagarhi Urdu");
  const metaRaw = requireJson("metadata/metadata.json", "Surah metadata");
  if (!script || !enRaw || !urRaw || !metaRaw) return;

  const enMap = translationMap(enRaw);
  const urMap = translationMap(urRaw);

  const wordsRaw = readJson("script-uthmani-words/words.json") ?? {};
  const wbwEn = readJson("wbw-en/words.json") ?? {};
  const wbwUr = readJson("wbw-ur/words.json") ?? {};
  const grammar = readJson("grammar/word-grammar.json") ?? {};
  const translit = readJson("transliteration/transliteration.json") ?? {};
  const themes = readJson("ayah-themes/themes.json") ?? {};
  const similarRaw = readJson("similar-ayahs/similar.json") ?? {};
  const mutashabihat = readJson("mutashabihat/mutashabihat.json") ?? {};
  const audioRaw = readJson("audio-afasy/segments.json") ?? {};
  const infoEn = readJson("surah-info/info-en.json") ?? {};
  const infoUr = readJson("surah-info/info-ur.json") ?? {};
  const tafsirEnRaw = readJson("tafsir-en-ibn-kathir/tafsir.json") ?? {};
  const tafsirUrRaw = readJson("tafsir-ur-ibn-kathir/tafsir.json") ?? {};

  const tafsirText = (raw, ref) => {
    const value = raw[ref];
    if (!value) return "";
    const text = htmlToText(typeof value === "string" ? value : value.text ?? "");
    return text.length > 20 ? text : "";
  };

  // Words grouped per ayah, ordered by word number.
  const wordsByAyah = new Map();
  for (const [loc, entry] of Object.entries(wordsRaw)) {
    const [s, a, w] = loc.split(":").map(Number);
    const ref = `${s}:${a}`;
    if (!wordsByAyah.has(ref)) wordsByAyah.set(ref, []);
    const word = { ar: entry.text ?? "", _w: w };
    if (wbwEn[loc]) word.en = wbwEn[loc];
    if (wbwUr[loc]) word.ur = wbwUr[loc];
    const g = grammar[loc];
    if (g?.root) word.root = g.root;
    if (g?.lemma) word.lemma = g.lemma;
    if (g?.stem) word.stem = g.stem;
    wordsByAyah.get(ref).push(word);
  }
  for (const words of wordsByAyah.values()) {
    words.sort((x, y) => x._w - y._w);
    for (const word of words) delete word._w;
  }

  // Mutashabihat: invert phrase ids → ayahs sharing a phrase are similar.
  const phraseToAyahs = new Map();
  for (const [ref, phraseIds] of Object.entries(mutashabihat)) {
    for (const pid of phraseIds) {
      if (!phraseToAyahs.has(pid)) phraseToAyahs.set(pid, []);
      phraseToAyahs.get(pid).push(ref);
    }
  }
  const similarByAyah = new Map();
  const addSimilar = (ref, other) => {
    if (ref === other) return;
    if (!similarByAyah.has(ref)) similarByAyah.set(ref, new Map());
    const counts = similarByAyah.get(ref);
    counts.set(other, (counts.get(other) ?? 0) + 1);
  };
  for (const [ref, matches] of Object.entries(similarRaw)) {
    for (const match of matches) if (match.matched_ayah_key) addSimilar(ref, match.matched_ayah_key);
  }
  for (const [ref, phraseIds] of Object.entries(mutashabihat)) {
    for (const pid of phraseIds) {
      for (const other of phraseToAyahs.get(pid) ?? []) addSimilar(ref, other);
    }
  }

  // Audio segments per surah: [ayah, wordIndex0, startMs, endMs].
  const segmentsBySurah = new Map();
  for (const [ref, entry] of Object.entries(audioRaw)) {
    const [s, a] = ref.split(":").map(Number);
    if (!segmentsBySurah.has(s)) segmentsBySurah.set(s, []);
    for (const [w, start, end] of entry.segments ?? []) {
      segmentsBySurah.get(s).push([a, w - 1, start, end]);
    }
  }
  for (const segments of segmentsBySurah.values()) segments.sort((x, y) => x[2] - y[2]);

  const metaList = [];
  const searchIndex = [];
  for (let id = 1; id <= 114; id++) {
    const m = metaRaw[String(id)];
    if (!m) { console.error(`metadata missing surah ${id}`); process.exitCode = 1; continue; }
    const meta = {
      id,
      nameEn: m.name_simple ?? m.name ?? "",
      nameAr: m.name_arabic ?? "",
      nameUr: "",
      ayahs: m.verses_count,
      revelation: m.revelation_place === "madinah" ? "madinah" : "makkah",
    };
    if (infoEn[String(id)]?.text) meta.infoEn = htmlToText(infoEn[String(id)].text);
    if (infoUr[String(id)]?.text) meta.infoUr = htmlToText(infoUr[String(id)].text);
    metaList.push(meta);

    const ayahs = [];
    for (let n = 1; n <= meta.ayahs; n++) {
      const ref = `${id}:${n}`;
      const ayah = { n, ar: script[ref]?.text ?? "" };
      const en = enMap.get(ref);
      if (en) { ayah.en = en.text; if (en.footnotes.length) ayah.enFootnotes = en.footnotes; }
      const ur = urMap.get(ref);
      if (ur) { ayah.ur = ur.text; if (ur.footnotes.length) ayah.urFootnotes = ur.footnotes; }
      if (wordsByAyah.has(ref)) ayah.words = wordsByAyah.get(ref);
      if (translit[ref]) ayah.translit = translit[ref];
      const tEn = tafsirText(tafsirEnRaw, ref);
      if (tEn) ayah.tafsirEn = tEn;
      const tUr = tafsirText(tafsirUrRaw, ref);
      if (tUr) ayah.tafsirUr = tUr;
      if (themes[ref]?.length) ayah.themes = [...new Set(themes[ref])];
      const similar = similarByAyah.get(ref);
      if (similar?.size) {
        ayah.similar = [...similar.entries()].sort((x, y) => y[1] - x[1]).slice(0, 8).map(([other]) => other);
      }
      ayahs.push(ayah);
      searchIndex.push({ ref, surah: id, ayah: n, ar: ayah.ar, en: ayah.en ?? "", ur: ayah.ur ?? "" });
    }

    const surahData = { meta, ayahs };
    const segments = segmentsBySurah.get(id);
    if (segments?.length) surahData.segments = segments;
    if (audioPattern) {
      surahData.audioUrl = audioPattern
        .replace("{surah3}", String(id).padStart(3, "0"))
        .replace("{surah}", String(id));
    }
    writeFileSync(join(outDir, "surahs", `${id}.json`), JSON.stringify(surahData));
  }

  writeFileSync(join(outDir, "metadata.json"), JSON.stringify(metaList));
  writeFileSync(join(outDir, "search-index.json"), JSON.stringify(searchIndex));
  console.log(`Wrote ${metaList.length} surahs + search index (${searchIndex.length} ayahs) to ${outDir}`);
  console.log(audioPattern ? `Audio pattern: ${audioPattern}` : "WARNING: QURAN_AUDIO_PATTERN not set — surahs have segments but no audioUrl (player hidden).");
}

main();
