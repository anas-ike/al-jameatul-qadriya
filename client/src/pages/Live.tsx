import { EmptyState, PageMasthead } from "@/components/Shell";
import { useDocument } from "@/lib/hooks";
import { blockBody, blockByKey, blockTitle, parseData, t, type Language, type SiteData } from "@/lib/site";

function toYouTubeEmbed(value: string) {
  try {
    const url = new URL(value);
    const parts = url.pathname.split("/").filter(Boolean);
    const id = url.hostname.includes("youtu.be") ? parts[0] : (url.searchParams.get("v") || (parts[0] === "embed" || parts[0] === "live" || parts[0] === "shorts" ? parts[1] : ""));
    return id && /^[A-Za-z0-9_-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}?modestbranding=1&rel=0&playsinline=1` : "";
  } catch { return ""; }
}

export default function LivePage({ data, language }: { data: SiteData; language: Language }) {
  useDocument("Live | AL-JAMEATUL QADRIYA");
  const live = blockByKey(data, "live.stream");
  const liveData = parseData(live, { status: "offline", url: "", scheduled: "" }) as { status: string; url: string; scheduled: string };
  const embed = toYouTubeEmbed(liveData.url);
  return (
    <>
      <PageMasthead language={language} title={blockTitle(live, language, "Live broadcast")} />
      <section className="section">
        <div className="page-frame">
          {liveData.status === "live" && embed ? (
            <div className="live-frame">
              <iframe title="AL-JAMEATUL QADRIYA live broadcast" src={embed} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
            </div>
          ) : (
            <EmptyState
              title={t(language, "The broadcast is currently offline", "نشریات فی الحال بند ہیں", "البث غير متاح حالياً")}
              body={blockBody(live, language, "No live stream has been configured yet. Administrators can add a validated YouTube or video URL from the CMS.")}
            />
          )}
        </div>
      </section>
    </>
  );
}
