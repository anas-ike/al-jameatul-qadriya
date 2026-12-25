import { EmptyState, PageMasthead } from "@/components/Shell";
import { useDocument } from "@/lib/hooks";
import { choose, t, type Language, type SiteData } from "@/lib/site";

export default function TeachersPage({ data, language }: { data: SiteData; language: Language }) {
  useDocument("Teachers | AL-JAMEATUL QADRIYA");
  const teachers = data.faculty;
  return (
    <>
      <PageMasthead language={language} title={t(language, "Teachers and faculty", "اساتذہ اور عملہ", "المعلمون والهيئة التعليمية")} />
      <section className="section">
        <div className="page-frame">
          {teachers.length ? (
            <div className="faculty-grid">
              {teachers.map(teacher => (
                <article key={teacher.id} className="card faculty-card">
                  <div className="arch-frame faculty-photo">
                    {teacher.photoUrl
                      ? <img src={teacher.photoUrl} alt={choose(teacher, "name", language, "Faculty member")} loading="lazy" />
                      : <span className="photo-empty" aria-hidden="true">ق</span>}
                  </div>
                  <h3>{choose(teacher, "name", language, "")}</h3>
                  <p className="faculty-role">{choose(teacher, "designation", language, "")}</p>
                  <p className="faculty-bio">{choose(teacher, "biography", language, "")}</p>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              title={t(language, "Faculty profiles will appear here", "اساتذہ کے تعارف یہاں ظاہر ہوں گے", "ستظهر ملفات المعلمين هنا")}
              body={t(language, "Faculty profiles will appear here soon.", "اساتذہ کے تعارف جلد یہاں ظاہر ہوں گے۔", "ستظهر ملفات المعلمين هنا قريبًا.")}
            />
          )}
        </div>
      </section>
    </>
  );
}
