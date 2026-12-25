import { Home } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "wouter";

// Hosting answers this path with HTTP 404 while still serving the app.
const NOT_FOUND_PATH = "/404";

export default function NotFound() {
  const [language] = useState<"en" | "ur" | "ar">(() => {
    try {
      const saved = localStorage.getItem("alqadriya-language");
      return saved === "ur" || saved === "ar" ? saved : "en";
    } catch {
      return "en";
    }
  });
  useEffect(() => {
    document.title = "404 | AL-JAMEATUL QADRIYA";
    if (window.location.pathname !== NOT_FOUND_PATH) {
      window.history.replaceState(null, "", NOT_FOUND_PATH);
    }
  }, []);

  const text = {
    en: { title: "Page not found", body: "The page you are looking for does not exist or has been moved.", action: "Return home" },
    ur: { title: "صفحہ نہیں ملا", body: "آپ جو صفحہ تلاش کر رہے ہیں وہ موجود نہیں یا منتقل ہو گیا ہے۔", action: "ہوم پر واپس جائیں" },
    ar: { title: "الصفحة غير موجودة", body: "الصفحة التي تبحث عنها غير موجودة أو تم نقلها.", action: "العودة إلى الرئيسية" },
  }[language];

  return (
    <div className="site">
      <main className="page-frame maintenance">
        <div>
          <div className="arch-ornament" aria-hidden="true" />
          <h1>{text.title}</h1>
          <p>{text.body}</p>
          <p style={{ marginTop: 24 }}>
            <Link href="/" className="btn btn-primary"><Home size={16} aria-hidden="true" /> {text.action}</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
