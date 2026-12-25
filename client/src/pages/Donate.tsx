import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { EmptyState, PageMasthead } from "@/components/Shell";
import { useDocument } from "@/lib/hooks";
import { blockBody, blockByKey, blockTitle, languageMeta, parseData, t, type Language, type SiteData } from "@/lib/site";

function CopyRow({ label, value, language }: { label: string; value: string; language: Language }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); }
    catch {
      const area = document.createElement("textarea"); area.value = value; document.body.appendChild(area); area.select(); document.execCommand("copy"); area.remove();
    }
    setCopied(true); window.setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button type="button" className="copy-row" onClick={copy} aria-label={`${t(language, "Copy", "کاپی کریں", "نسخ")} ${label}`}>
      <span className="copy-label">{label}</span>
      <span className="copy-value" dir="ltr">{value}</span>
      <span className="copy-icon">{copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}</span>
      <span className="visually-hidden" role="status">{copied ? t(language, "Copied", "کاپی ہو گیا", "تم النسخ") : ""}</span>
    </button>
  );
}

export default function DonatePage({ data, language }: { data: SiteData; language: Language }) {
  useDocument("Donate Us | AL-JAMEATUL QADRIYA");
  const donation = blockByKey(data, "donation.introduction");
  const donationData = parseData(donation, { hadith: "The Prophet (ﷺ) said: Charity does not decrease wealth.", reference: "Sahih Muslim" });
  const upi = "boim-445268110068@boi";
  const upiLink = "upi://pay?pa=" + encodeURIComponent(upi) + "&pn=" + encodeURIComponent("AL JAMEATUL QUADRIA") + "&cu=INR";

  return (
    <>
      <PageMasthead language={language} title={blockTitle(donation, language, "A lasting gift of learning")} />
      <section className="section">
        <div className="page-frame">
          <div dir={languageMeta[language].dir} style={{ maxWidth: 760, marginBottom: 40 }}>
            <p style={{ fontSize: "var(--text-lg)", color: "var(--ink-soft)", margin: "0 0 20px" }}>
              {blockBody(donation, language, "Sadaqah Jariyah can support education, accommodation, meals, educational resources, Islamic studies, students, and the future Huffaz and scholars.")}
            </p>
            <blockquote style={{ margin: 0, padding: "16px 20px", borderInlineStart: "3px solid var(--gold-bright)", background: "var(--surface-warm)", borderRadius: "0 var(--radius-card) var(--radius-card) 0" }}>
              <p style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "var(--text-xl)" }}>{donationData.hadith}</p>
              <cite style={{ color: "var(--muted)", fontSize: "var(--text-sm)", fontStyle: "normal" }}>{donationData.reference}</cite>
            </blockquote>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 20 }}>
              <span className="chip">{t(language, "Free education", "مفت تعلیم", "التعليم المجاني")}</span>
              <span className="chip">{t(language, "Accommodation & meals", "رہائش اور کھانا", "السكن والوجبات")}</span>
              <span className="chip">{t(language, "Educational resources", "تعلیمی وسائل", "الموارد التعليمية")}</span>
              <span className="chip">{t(language, "Future Huffaz & scholars", "آئندہ حفاظ و علماء", "حفّاظ وعلماء المستقبل")}</span>
            </div>
          </div>

          <div className="donate-grid">
            <div className="panel bank-card">
              <h2>{t(language, "Give by bank transfer", "بینک ٹرانسفر سے عطیہ دیں", "تبرع عبر التحويل البنكي")}</h2>
              <p style={{ color: "var(--muted)", margin: "0 0 8px" }}>
                {t(language, "You can give directly to the Jamia's account. Tap any detail to copy it.", "آپ براہ راست جامعہ کے اکاؤنٹ میں عطیہ دے سکتے ہیں۔ کسی بھی تفصیل پر ٹیپ کریں اسے کاپی کرنے کے لیے۔", "يمكنك التبرع مباشرة إلى حساب الجامعة. اضغط على أي تفصيلة لنسخها.")}
              </p>
              <CopyRow language={language} label={t(language, "Account name", "اکاؤنٹ کا نام", "اسم الحساب")} value="AL JAMEATUL QUADRIA" />
              <CopyRow language={language} label={t(language, "Account number", "اکاؤنٹ نمبر", "رقم الحساب")} value="445210210000068" />
              <CopyRow language={language} label="IFSC" value="BKID0004452" />
              <CopyRow language={language} label="UPI ID" value={upi} />
            </div>
            <div className="panel qr-card">
              <a href={upiLink}>
                <img src="https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/donation-upi-qr.png" alt={t(language, "UPI QR code for donations", "عطیہ کے لیے UPI کیو آر کوڈ", "رمز الاستجابة السريعة للتبرع عبر UPI")} />
              </a>
              <p>{t(language, "Scan with any UPI app, or tap the code on your phone to open it.", "کسی بھی UPI ایپ سے اسکین کریں، یا فون پر کوڈ پر ٹیپ کر کے کھولیں۔", "امسح الرمز بأي تطبيق UPI، أو اضغط عليه من هاتفك لفتحه.")}</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function DonationStatusPage({ language, cancelled }: { language: Language; cancelled: boolean }) {
  useDocument("Donation status | AL-JAMEATUL QADRIYA");
  const title = cancelled
    ? t(language, "Donation was not completed", "عطیہ مکمل نہیں ہوا", "لم يكتمل التبرع")
    : t(language, "Donation status", "عطیہ کی حیثیت", "حالة التبرع");
  const body = t(language,
    "No payment has been processed through this website. Online donation remains unavailable until an eligible, verified provider can be configured.",
    "اس ویب سائٹ کے ذریعے کوئی ادائیگی عمل میں نہیں آئی۔ آن لائن عطیہ اس وقت تک دستیاب نہیں جب تک اہل اور تصدیق شدہ فراہم کنندہ ترتیب نہ دیا جائے۔",
    "لم تتم معالجة أي دفعة عبر هذا الموقع. يظل التبرع عبر الإنترنت غير متاح حتى يتم إعداد مزود مؤهل وموثق.");
  return (
    <>
      <PageMasthead language={language} title={title} />
      <section className="section">
        <div className="page-frame">
          <EmptyState title={title} body={body} />
        </div>
      </section>
    </>
  );
}
