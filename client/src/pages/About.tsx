import { PageMasthead } from "@/components/Shell";
import { useDocument } from "@/lib/hooks";
import { blockBody, blockByKey, blockTitle, languageMeta, parseData, t, type Language, type SiteData } from "@/lib/site";

export default function AboutPage({ data, language }: { data: SiteData; language: Language }) {
  useDocument("About Us | AL-JAMEATUL QADRIYA");
  const story = blockByKey(data, "about.story");
  const contributors = blockByKey(data, "about.contributors");
  const intro = blockByKey(data, "home.introduction");
  const timelineData = parseData(story, { timeline: { en: [] as { date: string; text: string }[], ur: [] as { date: string; text: string }[], ar: [] as { date: string; text: string }[] } }).timeline as Record<Language, { date: string; text: string }[]>;
  const timeline = timelineData[language] ?? timelineData.en;

  return (
    <>
      <PageMasthead language={language} title={t(language, "A history rooted in Jaltolia", "جَلٹولیا میں جڑی ہوئی تاریخ", "تاريخ متجذر في جلتوليا")} />
      <section className="section">
        <div className="page-frame longform">
          <aside className="longform-aside">
            <div className="card">
              <h3>{t(language, "Institution", "ادارہ", "المؤسسة")}</h3>
              <p>{t(language, "Jaltolia, Siwan, Bihar", "جلٹولیا، سیوان، بہار", "جلتوليا، سيوان، بيهار")}</p>
            </div>
            <div className="card">
              <h3>{t(language, "Pillars", "ستون", "الركائز")}</h3>
              <p>
                {t(language, "Educational System", "تعلیمی نظام", "النظام التعليمي")}<br />
                {t(language, "Training System", "تربیتی نظام", "نظام التدريب")}<br />
                {t(language, "Developmental Progress", "ترقیاتی پیش رفت", "التقدم التنموي")}
              </p>
            </div>
          </aside>
          <div className="longform-body" dir={languageMeta[language].dir}>
            <p>{blockBody(story, language, "The institution’s history is rooted in the community of Jaltolia.")}</p>
            <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 400, fontSize: "var(--text-2xl)", margin: "32px 0 8px" }}>
              {t(language, "The foundation timeline", "تاریخِ تاسیس", "الخط الزمني للتأسيس")}
            </h2>
            <ol className="timeline">
              {timeline.map(entry => (
                <li key={entry.date}>
                  <time>{entry.date}</time>
                  <p>{entry.text}</p>
                </li>
              ))}
            </ol>
            <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 400, fontSize: "var(--text-2xl)", margin: "32px 0 8px" }}>
              {blockTitle(contributors, language, "Founders and contributors")}
            </h2>
            <p>{blockBody(contributors, language, "The institution’s leadership is associated with Hazrat Maulana MOHMMAD KHALILULLAH.")}</p>
            <img src="https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/courtyard-labelled.webp" alt={t(language, "Campus courtyard facade with Urdu signage", "اردو بورڈ کے ساتھ کیمپس صحن کا منظر", "واجهة ساحة الحرم مع لافتة أردية")} loading="lazy"
              style={{ width: "100%", borderRadius: "var(--radius-panel)", marginTop: 24 }} />
          </div>
        </div>
      </section>
      <section className="section-tight" style={{ paddingTop: 0 }}>
        <div className="page-frame">
          <div className="quote-band">
            <p dir={languageMeta[language].dir}>{blockBody(intro, language, "Islamic studies, primary learning, disciplined training, and a caring campus environment come together for students.")}</p>
          </div>
        </div>
      </section>
    </>
  );
}
