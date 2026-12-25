import { BookOpen, Check } from "lucide-react";
import { PageMasthead, SectionHeading } from "@/components/Shell";
import { useDocument } from "@/lib/hooks";
import { blockBody, blockByKey, blockTitle, fallbackProgrammeData, languageMeta, parseData, t, type Language, type SiteData } from "@/lib/site";

const facilityItems: Record<Language, string[]> = {
  en: ["Free education", "Accommodation", "Meals", "Qualified teachers", "Safe environment", "CCTV", "Clean drinking water", "Computer classes", "Playground", "Extracurricular activities"],
  ur: ["مفت تعلیم", "رہائش", "کھانا", "مستند اساتذہ", "محفوظ ماحول", "سی سی ٹی وی", "صاف پینے کا پانی", "کمپیوٹر کلاسیں", "کھیل کا میدان", "غیر نصابی سرگرمیاں"],
  ar: ["التعليم المجاني", "السكن", "الوجبات", "معلمون مؤهلون", "بيئة آمنة", "كاميرات المراقبة", "مياه شرب نظيفة", "حصص الحاسوب", "الملعب", "الأنشطة اللامنهجية"],
};

export default function EducationPage({ data, language }: { data: SiteData; language: Language }) {
  useDocument("Education | AL-JAMEATUL QADRIYA");
  const programmes = blockByKey(data, "home.programmes");
  const programmeData = parseData(programmes, fallbackProgrammeData) as { islamic: Record<Language, string[]>; primary: Record<Language, string[]> };
  const facilities = blockByKey(data, "home.facilities");
  const islamic = programmeData.islamic[language] ?? programmeData.islamic.en;
  const primary = programmeData.primary[language] ?? programmeData.primary.en;

  return (
    <>
      <PageMasthead language={language} title={blockTitle(programmes, language, "Two paths of learning")} />
      <section className="section">
        <div className="page-frame">
          <SectionHeading language={language}
            title={blockTitle(programmes, language, "Two paths of learning")}
            body={blockBody(programmes, language, "Islamic education and primary schooling are presented together.")} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 24 }}>
            <div className="panel" dir={languageMeta[language].dir}>
              <h2 style={{ margin: "0 0 16px", fontSize: "var(--text-xl)", fontWeight: 600 }}>{t(language, "Islamic education", "اسلامی تعلیم", "التعليم الإسلامي")}</h2>
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {islamic.map(item => (
                  <li key={item} style={{ display: "flex", gap: 10, alignItems: "center", padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
                    <BookOpen size={16} aria-hidden="true" style={{ color: "var(--gold)", flex: "none" }} />{item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="panel" dir={languageMeta[language].dir}>
              <h2 style={{ margin: "0 0 16px", fontSize: "var(--text-xl)", fontWeight: 600 }}>{t(language, "Primary education", "ابتدائی تعلیم", "التعليم الابتدائي")}</h2>
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {primary.map(item => (
                  <li key={item} style={{ display: "flex", gap: 10, alignItems: "center", padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
                    <BookOpen size={16} aria-hidden="true" style={{ color: "var(--gold)", flex: "none" }} />{item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
      <section className="section-tight" style={{ paddingTop: 0 }}>
        <div className="page-frame">
          <SectionHeading language={language}
            title={blockTitle(facilities, language, "Campus facilities")}
            body={blockBody(facilities, language, "")} />
          <ul className="facility-list" dir={languageMeta[language].dir}>
            {facilityItems[language].map(item => (
              <li key={item}><Check size={16} aria-hidden="true" />{item}</li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
