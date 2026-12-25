import { ExternalLink, Mail, MapPin, Phone, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { localizedAddress, PageMasthead } from "@/components/Shell";
import { useDocument } from "@/lib/hooks";
import { trpc } from "@/lib/trpc";
import { blockBody, blockByKey, MAP_URL, parseData, t, type Language, type SiteData } from "@/lib/site";

type ContactFieldErrors = { name?: string; email?: string; message?: string };

function contactFieldMessage(field: string, language: Language): string {
  if (field === "email") return t(language, "Please enter a valid email address.", "براہ کرم درست ای میل درج کریں۔", "يرجى إدخال بريد إلكتروني صحيح.");
  if (field === "name") return t(language, "Please enter your name.", "براہ کرم اپنا نام درج کریں۔", "يرجى إدخال اسمك.");
  if (field === "message") return t(language, "Please write a message of at least 10 characters.", "براہ کرم کم از کم 10 حروف کا پیغام لکھیں۔", "يرجى كتابة رسالة لا تقل عن 10 أحرف.");
  return "";
}

function parseContactFieldErrors(error: unknown, language: Language): ContactFieldErrors {
  if (!(error instanceof Error)) return {};
  try {
    const issues = JSON.parse(error.message);
    if (!Array.isArray(issues)) return {};
    const found: ContactFieldErrors = {};
    for (const issue of issues) {
      const field: unknown = Array.isArray(issue.path) ? issue.path[0] : "";
      if ((field === "name" || field === "email" || field === "message") && !found[field]) found[field] = contactFieldMessage(field, language);
    }
    return found;
  } catch { return {}; }
}

function friendlySubmitError(error: unknown, language: Language): string {
  const unable = t(language, "Unable to send your message.", "آپ کا پیغام نہیں بھیجا جا سکا۔", "تعذّر إرسال رسالتك.");
  if (!(error instanceof Error)) return unable;
  if (error.message.includes("Too many messages")) return t(language, "Too many messages from this address. Please try again in a few minutes.", "اس ایڈریس سے بہت زیادہ پیغامات بھیجے گئے ہیں۔ براہ کرم چند منٹ بعد دوبارہ کوشش کریں۔", "تم إرسال عدد كبير من الرسائل من هذا العنوان. يرجى المحاولة مجدداً بعد بضع دقائق.");
  const fields = parseContactFieldErrors(error, language);
  if (fields.name || fields.email || fields.message) return t(language, "Please check the form and try again.", "براہ کرم فارم چیک کریں اور دوبارہ کوشش کریں۔", "يرجى مراجعة النموذج والمحاولة مجدداً.");
  return unable;
}

export default function ContactPage({ data, language }: { data: SiteData; language: Language }) {
  useDocument("Contact Us | AL-JAMEATUL QADRIYA");
  const contact = blockByKey(data, "contact.details");
  const contactData = parseData(contact, { address: "Jaltolia, Siwan, Bihar, India", phone: "", email: "", whatsapp: "", mapUrl: "" });
  const submit = trpc.cms.submitContact.useMutation();
  const [status, setStatus] = useState<string>("");
  const [sent, setSent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<ContactFieldErrors>({});
  const clearFieldError = (field: keyof ContactFieldErrors) => setFieldErrors(current => current[field] ? { ...current, [field]: undefined } : current);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim();
    const message = String(form.get("message") || "").trim();
    const errors: ContactFieldErrors = {};
    if (name.length < 2) errors.name = contactFieldMessage("name", language);
    if (!email || email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = contactFieldMessage("email", language);
    if (message.length < 10) errors.message = contactFieldMessage("message", language);
    setFieldErrors(errors);
    if (errors.name || errors.email || errors.message) {
      setStatus(t(language, "Please check the form and try again.", "براہ کرم فارم چیک کریں اور دوبارہ کوشش کریں۔", "يرجى مراجعة النموذج والمحاولة مجدداً."));
      setSent(false);
      const first = (["name", "email", "message"] as const).find(field => errors[field]);
      if (first) (formEl.querySelector(`[name="${first}"]`) as HTMLElement | null)?.focus();
      return;
    }
    setStatus("");
    try {
      const result = await submit.mutateAsync({ name, email, phone: String(form.get("phone") || ""), subject: String(form.get("subject") || ""), message, website: String(form.get("website") || ""), language });
      setStatus(result.message);
      setSent(true);
      setFieldErrors({});
      formEl.reset();
    } catch (error) {
      setFieldErrors(parseContactFieldErrors(error, language));
      setStatus(friendlySubmitError(error, language));
      setSent(false);
    }
  }

  const errorEntries = (Object.keys(fieldErrors) as Array<keyof ContactFieldErrors>).filter(field => fieldErrors[field]);

  return (
    <>
      <PageMasthead language={language} title={t(language, "Contact the institution", "ادارے سے رابطہ کریں", "اتصل بالمؤسسة")} />
      <section className="section">
        <div className="page-frame contact-grid">
          <div>
            <p style={{ fontSize: "var(--text-lg)", color: "var(--ink-soft)", margin: "0 0 24px" }}>
              {blockBody(contact, language, "For general enquiries, use the form below.")}
            </p>
            <div className="contact-details">
              <div className="card contact-detail">
                <MapPin size={20} aria-hidden="true" />
                <div>
                  <h3>{t(language, "Address", "پتہ", "العنوان")}</h3>
                  <p>{localizedAddress(contactData.address, language)}</p>
                  <p><a className="text-link" href={contactData.mapUrl || MAP_URL} target="_blank" rel="noreferrer">{t(language, "View on Google Maps", "گوگل میپس پر دیکھیں", "عرض على خرائط جوجل")}<ExternalLink size={14} aria-hidden="true" /></a></p>
                </div>
              </div>
              {contactData.phone && (
                <div className="card contact-detail">
                  <Phone size={20} aria-hidden="true" />
                  <div>
                    <h3>{t(language, "Phone", "فون", "الهاتف")}</h3>
                    <p><a href={`tel:${contactData.phone}`}>{contactData.phone}</a></p>
                  </div>
                </div>
              )}
              {contactData.email && (
                <div className="card contact-detail">
                  <Mail size={20} aria-hidden="true" />
                  <div>
                    <h3>{t(language, "Email", "ای میل", "البريد الإلكتروني")}</h3>
                    <p><a href={`mailto:${contactData.email}`}>{contactData.email}</a></p>
                  </div>
                </div>
              )}
            </div>
            <img src="https://ik.imagekit.io/4ee1ksfjq/Al-jameatul-quadriya/entrance-front.webp" alt={t(language, "Front view of the AL-JAMEATUL QADRIYA campus", "الجامعۃ القادریہ کیمپس کا سامنے کا منظر", "منظر أمامي لحرم الجامعة القادرية")} loading="lazy"
              style={{ width: "100%", borderRadius: "var(--radius-panel)", marginTop: 24 }} />
          </div>
          <form className="panel" onSubmit={onSubmit} noValidate>
            <h2 style={{ margin: "0 0 4px", fontSize: "var(--text-xl)", fontWeight: 600 }}>{t(language, "Send a message", "پیغام بھیجیں", "أرسل رسالة")}</h2>
            <p className="field-hint" style={{ marginBottom: 20 }}>{t(language, "Fields marked with * are required.", "ستارے والے خانے ضروری ہیں۔", "الحقول التي عليها نجمة مطلوبة.")}</p>
            {errorEntries.length > 0 && (
              <div className="form-error-summary" role="alert">
                <strong>{t(language, "Please check the form", "براہ کرم فارم چیک کریں", "يرجى مراجعة النموذج")}</strong>
                <ul>
                  {errorEntries.map(field => <li key={field}><a href={`#contact-${field}`}>{fieldErrors[field]}</a></li>)}
                </ul>
              </div>
            )}
            <div className="field">
              <label htmlFor="contact-name">{t(language, "Name *", "نام *", "الاسم *")}</label>
              <input id="contact-name" name="name" required autoComplete="name" aria-invalid={fieldErrors.name ? true : undefined} aria-describedby={fieldErrors.name ? "name-error" : undefined} onChange={() => clearFieldError("name")} />
              {fieldErrors.name && <p className="field-error" id="name-error">{fieldErrors.name}</p>}
            </div>
            <div className="field">
              <label htmlFor="contact-email">{t(language, "Email *", "ای میل *", "البريد الإلكتروني *")}</label>
              <input id="contact-email" name="email" required type="email" autoComplete="email" aria-invalid={fieldErrors.email ? true : undefined} aria-describedby={fieldErrors.email ? "email-error" : undefined} onChange={() => clearFieldError("email")} />
              {fieldErrors.email && <p className="field-error" id="email-error">{fieldErrors.email}</p>}
            </div>
            <div className="field">
              <label htmlFor="contact-phone">{t(language, "Phone", "فون", "الهاتف")}</label>
              <input id="contact-phone" name="phone" type="tel" autoComplete="tel" />
            </div>
            <div className="field">
              <label htmlFor="contact-subject">{t(language, "Subject", "موضوع", "الموضوع")}</label>
              <input id="contact-subject" name="subject" />
            </div>
            <div className="field">
              <label htmlFor="contact-message">{t(language, "Message *", "پیغام *", "الرسالة *")}</label>
              <textarea id="contact-message" name="message" required minLength={10} rows={6} aria-invalid={fieldErrors.message ? true : undefined} aria-describedby={fieldErrors.message ? "message-error" : undefined} onChange={() => clearFieldError("message")} />
              {fieldErrors.message && <p className="field-error" id="message-error">{fieldErrors.message}</p>}
            </div>
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }} />
            <button className="btn btn-primary" type="submit" disabled={submit.isPending}>
              {submit.isPending
                ? t(language, "Sending…", "بھیجا جا رہا ہے…", "جارٍ الإرسال…")
                : <><Send size={16} aria-hidden="true" /> {t(language, "Send message", "پیغام بھیجیں", "أرسل الرسالة")}</>}
            </button>
            <div role="status" style={{ marginTop: status ? 16 : 0 }}>
              {status && (sent
                ? <p className="form-success">{status}</p>
                : <p className="field-error">{status}</p>)}
            </div>
          </form>
        </div>
      </section>
    </>
  );
}
