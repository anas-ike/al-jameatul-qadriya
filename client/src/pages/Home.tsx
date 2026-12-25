import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PrayerCard } from "@/components/PrayerCard";
import { SectionHeading, SiteLink, type LocalPrayerState } from "@/components/Shell";
import { useDocument } from "@/lib/hooks";
import {
  blockBody, blockByKey, blockTitle, choose, fallbackGalleryImages, fallbackProgrammeData, languageMeta, parseData, t,
  type Language, type SiteData,
} from "@/lib/site";

const heroImages = [
  "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/entrance-front.webp",
  "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/hall-pillars.webp",
  "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/morning-assembly-high-angle.webp",
  "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/corridor-wide.webp",
];

function Hero({ data, language }: { data: SiteData; language: Language }) {
  const reduceMotion = useReducedMotion();
  const hero = blockByKey(data, "home.hero");
  const identity = blockByKey(data, "site.identity");
  const heroData = parseData(hero, { primaryAction: "Explore education", secondaryAction: "Donate" });
  const primaryAction = heroData.primaryAction && heroData.primaryAction !== "Explore education" ? heroData.primaryAction : t(language, "Explore education", "تعلیم دریافت کریں", "استكشف التعليم");
  const secondaryAction = heroData.secondaryAction && heroData.secondaryAction !== "Donate" ? heroData.secondaryAction : t(language, "Donate", "عطیہ دیں", "تبرع");
  const [index, setIndex] = useState(0);
  const [hoverPaused, setHoverPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  useEffect(() => {
    if (reduceMotion || hoverPaused) return;
    const timer = window.setInterval(() => setIndex(current => (current + 1) % heroImages.length), 6_000);
    return () => window.clearInterval(timer);
  }, [reduceMotion, hoverPaused]);
  const go = (dir: number) => setIndex(current => (current + dir + heroImages.length) % heroImages.length);

  return (
    <section className="hero">
      <div className="page-frame hero-inner">
        <div className="hero-copy" dir={languageMeta[language].dir}>
          <p className="hero-kicker" dir="rtl">{choose(identity ?? {}, "title", "ar", "الجامعة القادرية")}</p>
          <motion.h1 initial={reduceMotion ? false : { y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
            {blockTitle(hero, language, "Knowledge is Light.")}
          </motion.h1>
          <motion.p className="hero-statement" initial={reduceMotion ? false : { y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.4, delay: reduceMotion ? 0 : 0.08, ease: [0.22, 1, 0.36, 1] }}>
            {blockBody(hero, language, "A place for Islamic learning, careful upbringing, and primary education in the heart of Jaltolia.")}
          </motion.p>
          <div className="hero-actions">
            <SiteLink href="/education" className="btn btn-primary">{primaryAction}<ArrowRight size={16} aria-hidden="true" /></SiteLink>
            <SiteLink href="/donate" className="btn btn-secondary">{secondaryAction}</SiteLink>
          </div>
        </div>
        <div
          className="hero-visual"
          onMouseEnter={() => setHoverPaused(true)}
          onMouseLeave={() => setHoverPaused(false)}
          onFocus={() => setHoverPaused(true)}
          onBlur={() => setHoverPaused(false)}
          onTouchStart={event => { touchX.current = event.touches[0].clientX; }}
          onTouchEnd={event => { if (touchX.current === null) return; const delta = event.changedTouches[0].clientX - touchX.current; touchX.current = null; if (Math.abs(delta) > 40) go(delta < 0 ? 1 : -1); }}
        >
          <div className="hero-arch-ring" aria-hidden="true" />
          <div className="arch-frame hero-arch">
            {heroImages.map((src, i) => (
              <img key={src} src={src} alt="" className={i === index ? "is-active" : undefined} aria-hidden={i !== index} fetchPriority={i === 0 ? "high" : "auto"} />
            ))}
          </div>
          <div className="hero-dots" role="group" aria-label={t(language, "Campus photos", "کیمپس کی تصاویر", "صور الحرم")}>
            {heroImages.map((src, i) => (
              <button key={src} type="button" aria-current={i === index ? "true" : undefined} aria-label={t(language, `Photo ${i + 1}`, `تصویر ${i + 1}`, `الصورة ${i + 1}`)} onClick={() => setIndex(i)} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const slideshowSlides = [
  { src: "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/morning-assembly-trees.webp", altEn: "Students gathered for assembly beneath trees", altUr: "درختوں کے نیچے اسمبلی کے لیے جمع طلبہ", altAr: "طلاب مجتمعون للطابور تحت الأشجار", captionEn: "Campus gathering", captionUr: "کیمپس اجتماع", captionAr: "تجمع في الحرم" },
  { src: "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/courtyard-library.webp", altEn: "Courtyard facade identified as the library side", altUr: "لائبریری کی طرف صحن کا منظر", altAr: "واجهة الساحة من جهة المكتبة", captionEn: "Library side", captionUr: "لائبریری کی طرف", captionAr: "جهة المكتبة" },
  { src: "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/classroom-green-mats.webp", altEn: "Turquoise classroom with green mats", altUr: "سبز چٹائیوں والی فیروزی کلاس روم", altAr: "فصل دراسي فيروزي بالحصير الأخضر", captionEn: "Classroom", captionUr: "کلاس روم", captionAr: "فصل دراسي" },
  { src: "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/corridor-left.webp", altEn: "Turquoise corridor in the campus", altUr: "کیمپس میں فیروزی راہداری", altAr: "ممر فيروزي في الحرم", captionEn: "Campus corridor", captionUr: "کیمپس راہداری", captionAr: "ممر الحرم" },
];

function CampusSlideshow({ language }: { language: Language }) {
  const [index, setIndex] = useState(0);
  const touchX = useRef<number | null>(null);
  const rtl = languageMeta[language].dir === "rtl";
  const go = (step: number) => setIndex(current => (current + step + slideshowSlides.length) % slideshowSlides.length);
  return (
    <div
      className="slideshow" role="region" aria-roledescription="carousel"
      aria-label={t(language, "Campus photos", "کیمپس کی تصاویر", "صور الحرم")}
      onTouchStart={event => { touchX.current = event.touches[0].clientX; }}
      onTouchEnd={event => { if (touchX.current === null) return; const delta = event.changedTouches[0].clientX - touchX.current; touchX.current = null; if (Math.abs(delta) > 50) go(delta < 0 ? 1 : -1); }}
    >
      <div className="slideshow-frame" aria-live="polite">
        {slideshowSlides.map((slide, i) => (
          <img key={slide.src} src={slide.src} className={i === index ? "is-active" : undefined}
            alt={i === index ? t(language, slide.altEn, slide.altUr, slide.altAr) : ""}
            loading={i === index ? "eager" : "lazy"} draggable="false" />
        ))}
      </div>
      <div className="slideshow-bar">
        <span className="slideshow-count">{index + 1} / {slideshowSlides.length}</span>
        <span className="slideshow-title">{t(language, slideshowSlides[index].captionEn, slideshowSlides[index].captionUr, slideshowSlides[index].captionAr)}</span>
        <span className="slideshow-controls">
          <button type="button" className="icon-button" onClick={() => go(-1)} aria-label={t(language, "Previous photo", "پچھلی تصویر", "الصورة السابقة")}>{rtl ? <ChevronRight size={20} aria-hidden="true" /> : <ChevronLeft size={20} aria-hidden="true" />}</button>
          <button type="button" className="icon-button" onClick={() => go(1)} aria-label={t(language, "Next photo", "اگلی تصویر", "الصورة التالية")}>{rtl ? <ChevronLeft size={20} aria-hidden="true" /> : <ChevronRight size={20} aria-hidden="true" />}</button>
        </span>
      </div>
    </div>
  );
}

export default function HomePage({ data, language, localPrayer }: { data: SiteData; language: Language; localPrayer: LocalPrayerState }) {
  useDocument("AL-JAMEATUL QADRIYA | Knowledge is Light");
  const intro = blockByKey(data, "home.introduction");
  const programmes = blockByKey(data, "home.programmes");
  const programmeData = parseData(programmes, fallbackProgrammeData) as { islamic: Record<Language, string[]>; primary: Record<Language, string[]> };
  const facilities = blockByKey(data, "home.facilities");
  const facilitiesData = parseData(facilities, { image: "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/classroom-benches.webp" });
  const principal = blockByKey(data, "about.contributors");
  const principalData = parseData(principal, { principalFallbackImage: "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/courtyard-wide-1.webp" });
  const principalTeacher = data.faculty.find(teacher => /principal/i.test(teacher.designationEn || "") && teacher.photoUrl) ?? data.faculty.find(teacher => /principal/i.test(teacher.designationEn || "")) ?? data.faculty[0];
  const principalPhoto = principalTeacher?.photoUrl || principalData.principalFallbackImage || "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/courtyard-wide-1.webp";
  const story = blockByKey(data, "about.story");
  const donation = blockByKey(data, "donation.introduction");
  const donationData = parseData(donation, { hadith: "The Prophet (ﷺ) said: Charity does not decrease wealth.", reference: "Sahih Muslim" });
  const [programme, setProgramme] = useState<"islamic" | "primary">("islamic");
  const galleryPreview = (data.images.length ? data.images : fallbackGalleryImages).slice(0, 6);
  const introCells = [
    { title: t(language, "Where", "کہاں", "أين"), body: t(language, "Jaltolia, Siwan, Bihar, India.", "جلٹولیا، سیوان، بہار، بھارت۔", "جلتوليا، سيوان، بيهار، الهند.") },
    { title: t(language, "For learning", "تعلیم کے لیے", "للتعلّم"), body: t(language, "Islamic studies alongside primary schooling through Class 8.", "اسلامی تعلیم کے ساتھ آٹھویں جماعت تک ابتدائی تعلیم۔", "الدراسات الإسلامية إلى جانب التعليم الابتدائي حتى الصف الثامن.") },
    { title: t(language, "With care", "نگہداشت کے ساتھ", "بعناية"), body: t(language, "A campus environment focused on learning, training, and development.", "تعلیم، تربیت اور ترقی پر مرکوز کیمپس کا ماحول۔", "بيئة جامعية تركز على التعلم والتدريب والتطوير.") },
    { title: t(language, "In dialogue", "رابطے میں", "في تواصل"), body: t(language, "Explore the institution, its educational paths, gallery, and contact details.", "ادارہ، اس کے تعلیمی راستے، گیلری اور رابطے کی تفصیلات دیکھیں۔", "استكشف المؤسسة ومساراتها التعليمية والمعرض وتفاصيل الاتصال.") },
  ];

  return (
    <>
      <Hero data={data} language={language} />

      <section className="section-tight" style={{ paddingTop: 0 }}>
        <div className="page-frame">
          <PrayerCard state={localPrayer} language={language} />
        </div>
      </section>

      <section className="section-tight" style={{ paddingTop: 0 }}>
        <div className="page-frame" dir={languageMeta[language].dir}>
          <SectionHeading language={language} kicker={t(language, "Welcome", "خوش آمدید", "أهلاً بكم")}
            title={blockTitle(intro, language, "Education with purpose")}
            body={blockBody(intro, language, "AL-JAMEATUL QADRIYA brings together Islamic studies, primary learning, disciplined training, and a caring campus environment for its students.")} />
          <div className="intro-grid">
            {introCells.map(cell => (
              <div key={cell.title} className="intro-cell">
                <h3>{cell.title}</h3>
                <p>{cell.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="page-frame">
          <SectionHeading language={language} kicker={t(language, "Programmes", "پروگرامز", "البرامج")}
            title={blockTitle(programmes, language, "Two paths of learning")}
            body={blockBody(programmes, language, "Islamic education and primary schooling are presented together.")} />
          <div className="programme-switch" role="tablist" aria-label={t(language, "Educational programme paths", "تعلیمی پروگرام کے راستے", "مسارات البرامج التعليمية")}>
            <button type="button" role="tab" aria-pressed={programme === "islamic"} aria-selected={programme === "islamic"} onClick={() => setProgramme("islamic")}>{t(language, "Islamic education", "اسلامی تعلیم", "التعليم الإسلامي")}</button>
            <button type="button" role="tab" aria-pressed={programme === "primary"} aria-selected={programme === "primary"} onClick={() => setProgramme("primary")}>{t(language, "Primary education", "ابتدائی تعلیم", "التعليم الابتدائي")}</button>
          </div>
          <div className="programme-panel" role="tabpanel">
            <ul>
              {(programme === "islamic" ? programmeData.islamic : programmeData.primary)[language].map(item => (
                <li key={item}><BookOpen size={18} aria-hidden="true" />{item}</li>
              ))}
            </ul>
            <img src={programme === "islamic" ? "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/hall-green-carpet.webp" : "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/classroom-benches.webp"}
              alt={programme === "islamic" ? t(language, "Green-carpet hall used for learning", "تعلیم کے لیے سبز قالین والا ہال", "قاعة بسجاد أخضر للتعلم") : t(language, "Classroom with benches", "بینچوں والی کلاس روم", "فصل دراسي بالمقاعد")}
              loading="lazy" draggable="false" />
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="page-frame">
          <SectionHeading language={language} kicker={t(language, "Campus", "کیمپس", "الحرم")}
            title={t(language, "The campus in use", "کیمپس کی جھلکیاں", "الحرم في الحياة اليومية")} />
          <CampusSlideshow language={language} />
        </div>
      </section>

      <section className="section-tight">
        <div className="page-frame facilities-grid">
          <img src={facilitiesData.image || "https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/classroom-benches.webp"} alt={t(language, "Classroom with benches and learning space", "بینچوں اور تعلیمی جگہ والی کلاس روم", "فصل دراسي بالمقاعد ومساحة تعليمية")} loading="lazy" />
          <div dir={languageMeta[language].dir}>
            <SectionHeading language={language} kicker={t(language, "Facilities", "سہولیات", "المرافق")}
              title={blockTitle(facilities, language, "A campus made for learning")}
              body={blockBody(facilities, language, "The supplied institution information describes a caring learning environment.")} />
            <SiteLink href="/about" className="text-link">{t(language, "Learn about the institution", "ادارے کے بارے میں جانیں", "تعرّف إلى المؤسسة")}<ArrowRight size={16} aria-hidden="true" /></SiteLink>
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="page-frame principal-grid">
          <div className="arch-frame principal-photo">
            <img src={principalPhoto} alt={principalTeacher?.photoUrl ? choose(principalTeacher, "name", language, "Hazrat Maulana MOHMMAD KHALILULLAH") : t(language, "Courtyard of AL-JAMEATUL QADRIYA", "الجامعۃ القادریہ کا صحن", "ساحة الجامعة القادرية")} loading="lazy" />
          </div>
          <div dir={languageMeta[language].dir}>
            <p className="section-kicker">{t(language, "Current principal", "موجودہ پرنسپل", "المدير الحالي")}</p>
            <p className="principal-quote">{t(language, "The institution’s devoted leadership is associated with Hazrat Maulana MOHMMAD KHALILULLAH.", "ادارے کی مخلص قیادت حضرت علامہ مولانا محمد خلیل اللہ قادری سے وابستہ ہے۔", "ترتبط قيادة المؤسسة المخلصة بحضرة العلامة مولانا محمد خليل الله القادري.")}</p>
            <p className="principal-name">{choose(principalTeacher ?? {}, "name", language, t(language, "Hazrat Maulana MOHMMAD KHALILULLAH", "حضرت علامہ مولانا محمد خلیل اللہ قادری", "حضرة العلامة مولانا محمد خليل الله القادري"))}</p>
            <p className="principal-role">{choose(principalTeacher ?? {}, "designation", language, t(language, "Principal · Sadr al-Mudarrisin", "پرنسپل · صدر المدرسین", "المدير · صدر المدرسين"))}</p>
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="page-frame">
          <div className="history-band">
            <p className="section-kicker" style={{ color: "var(--gold-bright)" }}>{t(language, "Foundation", "تاریخ", "التأسيس")}</p>
            <h2 dir={languageMeta[language].dir}>{blockTitle(story, language, "A history rooted in Jaltolia")}</h2>
            <p dir={languageMeta[language].dir}>{blockBody(story, language, "The institution has a history rooted in the community of Jaltolia.")}</p>
            <SiteLink href="/about" className="btn btn-gold">{t(language, "Read the full history", "مکمل تاریخ پڑھیں", "اقرأ التاريخ الكامل")}<ArrowRight size={16} aria-hidden="true" /></SiteLink>
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="page-frame">
          <SectionHeading language={language} kicker={t(language, "Gallery", "گیلری", "المعرض")}
            title={t(language, "Views from the campus", "کیمپس کی تصاویر", "مشاهد من الحرم")}
            body={t(language, "Authentic moments and places from AL-JAMEATUL QADRIYA.", "الجامعۃ القادریہ کے حقیقی لمحات اور مقامات۔", "لحظات وأماكن حقيقية من الجامعة القادرية.")} />
          <div className="gallery-preview-grid">
            {galleryPreview.map(image => (
              <SiteLink key={image.id} href="/gallery" ariaLabel={choose(image, "alt", language, image.altEn)}>
                <img src={image.url} alt={choose(image, "alt", language, image.altEn)} loading="lazy" />
              </SiteLink>
            ))}
          </div>
          <p style={{ marginTop: 24 }}>
            <SiteLink href="/gallery" className="btn btn-secondary">{t(language, "Visit the gallery", "گیلری دیکھیں", "زيارة المعرض")}<ArrowRight size={16} aria-hidden="true" /></SiteLink>
          </p>
        </div>
      </section>

      <section className="section-tight">
        <div className="page-frame donation-callout">
          <div dir={languageMeta[language].dir}>
            <p className="section-kicker">{t(language, "Sadaqah Jariyah", "صدقہ جاریہ", "صدقة جارية")}</p>
            <p className="hadith">{donationData.hadith}</p>
            <p className="hadith-ref">{donationData.reference}</p>
          </div>
          <div dir={languageMeta[language].dir}>
            <SectionHeading language={language}
              title={t(language, "Support a lasting gift of learning", "تعلیم کے دائمی تحفے میں تعاون کریں", "ادعم عطاءً دائماً للتعلّم")}
              body={t(language, "Learn how support can help education, accommodation, meals, resources and future students.", "جانیں کہ تعاون تعلیم، رہائش، کھانے، وسائل اور آئندہ طلبہ کی کس طرح مدد کر سکتا ہے۔", "تعرّف إلى كيف يمكن للدعم أن يساعد التعليم والسكن والوجبات والموارد والطلاب في المستقبل.")} />
            <SiteLink href="/donate" className="btn btn-primary">{t(language, "See donation information", "عطیہ کی معلومات", "معلومات التبرع")}<ArrowRight size={16} aria-hidden="true" /></SiteLink>
          </div>
        </div>
      </section>
    </>
  );
}
