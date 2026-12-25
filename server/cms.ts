import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import nodemailer from "nodemailer";
import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import {
  announcements,
  auditLogs,
  contactMessages,
  contentBlocks,
  donations,
  emailTemplates,
  events,
  galleryCategories,
  galleryImages,
  integrationConfigs,
  navigationItems,
  notificationRecipients,
  smtpProfiles,
  teachers,
  users,
} from "../drizzle/schema";
import { getDb } from "./db";
import { cached, ADMIN_CACHE_TTL_MS } from "./_core/cache";
import { BUILD_TAG, ENV } from "./_core/env";
import { DEFAULT_PRAYER_API_SETTINGS } from "./localTime";
import { DEFAULT_ISLAMIC_EVENTS_SETTINGS, clearIslamicEventsCache, getUpcomingIslamicEvents } from "./islamicEvents";
import { imagekitConfigured } from "./imagekit";

const localizedText = {
  titleEn: z.string().max(8_000).nullable().optional(),
  titleUr: z.string().max(8_000).nullable().optional(),
  titleAr: z.string().max(8_000).nullable().optional(),
  bodyEn: z.string().max(40_000).nullable().optional(),
  bodyUr: z.string().max(40_000).nullable().optional(),
  bodyAr: z.string().max(40_000).nullable().optional(),
};

const contentInput = z.object({
  id: z.number().int().positive().optional(),
  key: z.string().trim().min(2).max(128).regex(/^[a-z0-9._-]+$/),
  group: z.string().trim().min(2).max(64),
  ...localizedText,
  data: z.string().max(60_000).nullable().optional(),
  published: z.boolean().default(true),
});

const categoryInput = z.object({
  id: z.number().int().positive().optional(),
  slug: z.string().trim().min(2).max(96).regex(/^[a-z0-9-]+$/),
  nameEn: z.string().trim().min(2).max(120),
  nameUr: z.string().max(180).nullable().optional(),
  nameAr: z.string().max(180).nullable().optional(),
  sortOrder: z.number().int().min(0).max(9_999).default(0),
  published: z.boolean().default(true),
});

const imageInput = z.object({
  id: z.number().int().positive().optional(),
  categoryId: z.number().int().positive(),
  storageKey: z.string().max(512).nullable().optional(),
  url: z.string().trim().max(1_024).refine(value => value.startsWith("/") || /^https:\/\//.test(value), "Use a relative site path or HTTPS URL"),
  titleEn: z.string().max(180).nullable().optional(),
  titleUr: z.string().max(240).nullable().optional(),
  titleAr: z.string().max(240).nullable().optional(),
  captionEn: z.string().max(8_000).nullable().optional(),
  captionUr: z.string().max(8_000).nullable().optional(),
  captionAr: z.string().max(8_000).nullable().optional(),
  altEn: z.string().trim().min(4).max(360),
  altUr: z.string().max(420).nullable().optional(),
  altAr: z.string().max(420).nullable().optional(),
  width: z.number().int().positive().max(10_000).nullable().optional(),
  height: z.number().int().positive().max(10_000).nullable().optional(),
  sortOrder: z.number().int().min(0).max(9_999).default(0),
  published: z.boolean().default(true),
});

const teacherInput = z.object({
  id: z.number().int().positive().optional(),
  photoUrl: z.string().max(1_024).nullable().optional(),
  nameEn: z.string().trim().min(2).max(180),
  nameUr: z.string().max(240).nullable().optional(),
  nameAr: z.string().max(240).nullable().optional(),
  designationEn: z.string().max(180).nullable().optional(),
  designationUr: z.string().max(240).nullable().optional(),
  designationAr: z.string().max(240).nullable().optional(),
  qualificationEn: z.string().max(8_000).nullable().optional(),
  qualificationUr: z.string().max(8_000).nullable().optional(),
  qualificationAr: z.string().max(8_000).nullable().optional(),
  subjectsEn: z.string().max(8_000).nullable().optional(),
  subjectsUr: z.string().max(8_000).nullable().optional(),
  subjectsAr: z.string().max(8_000).nullable().optional(),
  biographyEn: z.string().max(12_000).nullable().optional(),
  biographyUr: z.string().max(12_000).nullable().optional(),
  biographyAr: z.string().max(12_000).nullable().optional(),
  experienceEn: z.string().max(180).nullable().optional(),
  sortOrder: z.number().int().min(0).max(9_999).default(0),
  published: z.boolean().default(false),
});

const eventInput = z.object({
  id: z.number().int().positive().optional(),
  slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9-]+$/),
  titleEn: z.string().trim().min(2).max(240),
  titleUr: z.string().max(320).nullable().optional(),
  titleAr: z.string().max(320).nullable().optional(),
  descriptionEn: z.string().max(20_000).nullable().optional(),
  descriptionUr: z.string().max(20_000).nullable().optional(),
  descriptionAr: z.string().max(20_000).nullable().optional(),
  eventDate: z.date().nullable().optional(),
  eventTime: z.string().max(160).nullable().optional(),
  locationEn: z.string().max(240).nullable().optional(),
  locationUr: z.string().max(320).nullable().optional(),
  locationAr: z.string().max(320).nullable().optional(),
  coverImageUrl: z.string().max(1_024).nullable().optional(),
  galleryImageIds: z.string().max(5_000).nullable().optional(),
  featured: z.boolean().default(false),
  published: z.boolean().default(false),
});

const navigationInput = z.object({
  id: z.number().int().positive().optional(),
  area: z.enum(["header", "footer", "important"]),
  labelEn: z.string().trim().min(1).max(120),
  labelUr: z.string().max(180).nullable().optional(),
  labelAr: z.string().max(180).nullable().optional(),
  href: z.string().trim().min(1).max(512),
  external: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(9_999).default(0),
  published: z.boolean().default(true),
});

const smtpInput = z.object({
  id: z.number().int().positive().optional(),
  profileName: z.string().trim().min(2).max(180),
  host: z.string().trim().min(2).max(240).regex(/^[a-zA-Z0-9.-]+$/, "Enter a hostname only"),
  port: z.number().int().min(1).max(65_535),
  secure: z.boolean().default(true),
  username: z.string().max(320).nullable().optional(),
  password: z.string().min(1).max(4_096).optional(),
  credentialReference: z.string().max(180).nullable().optional(),
  fromName: z.string().trim().min(2).max(180),
  fromEmail: z.string().trim().email().max(320),
  enabled: z.boolean().default(false),
  isDefault: z.boolean().default(false),
  priority: z.number().int().min(1).max(9_999).default(100),
});

const recipientInput = z.object({
  id: z.number().int().positive().optional(),
  purpose: z.enum(["contact", "donation", "general", "admin"]),
  email: z.string().trim().email().max(320),
  enabled: z.boolean().default(true),
});

const emailTemplateInput = z.object({
  id: z.number().int().positive().optional(),
  key: z.string().trim().min(2).max(128).regex(/^[a-z0-9._-]+$/),
  subject: z.string().trim().min(2).max(320),
  htmlBody: z.string().min(1).max(40_000),
  plainTextBody: z.string().min(1).max(40_000),
  enabled: z.boolean().default(true),
});

const integrationInput = z.object({
  id: z.number().int().positive().optional(),
  key: z.string().trim().min(2).max(128).regex(/^[a-z0-9._-]+$/),
  provider: z.string().trim().min(2).max(120),
  status: z.enum(["not_configured", "blocked", "test", "live", "disabled"]),
  publicConfig: z.string().max(20_000).nullable().optional(),
  privateReference: z.string().max(180).nullable().optional(),
  note: z.string().max(12_000).nullable().optional(),
});

const announcementInput = z.object({
  id: z.number().int().positive().optional(),
  titleEn: z.string().trim().min(2).max(240),
  titleUr: z.string().max(320).nullable().optional(),
  titleAr: z.string().max(320).nullable().optional(),
  bodyEn: z.string().max(20_000).nullable().optional(),
  bodyUr: z.string().max(20_000).nullable().optional(),
  bodyAr: z.string().max(20_000).nullable().optional(),
  display: z.enum(["banner", "popup"]).default("banner"),
  target: z.enum(["all", "home", "routes"]).default("all"),
  targetRoutes: z.string().max(5_000).nullable().optional(),
  startsAt: z.date().nullable().optional(),
  endsAt: z.date().nullable().optional(),
  active: z.boolean().default(true),
});

const maintenanceInput = z.object({
  enabled: z.boolean(),
  message: z.string().max(2_000).nullable().optional(),
});

const userRoleInput = z.object({
  id: z.number().int().positive(),
  role: z.enum(["user", "admin"]),
});

const contactInput = z.object({
  name: z.string().trim().min(2).max(180),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().max(64).optional(),
  subject: z.string().trim().max(240).optional(),
  message: z.string().trim().min(10).max(8_000),
  website: z.string().max(120).optional(),
  language: z.enum(["en", "ur", "ar"]).optional(),
});

const defaultBlocks = [
  {
    key: "site.identity",
    group: "site",
    titleEn: "AL-JAMEATUL QADRIYA",
    titleUr: "الجامعۃ القادریہ",
    titleAr: "الجامعة القادرية",
    bodyEn: "An Islamic educational institution in Jaltolia, Siwan, Bihar, India, offering Islamic education alongside primary schooling through Class 8.",
    bodyUr: "جَلٹولیا، سیوان، بہار میں ایک اسلامی تعلیمی ادارہ جہاں اسلامی تعلیم کے ساتھ آٹھویں جماعت تک ابتدائی تعلیم بھی دی جاتی ہے۔",
    bodyAr: "مؤسسة تعليمية إسلامية في جلتوليا، سيوان، بيهار، الهند، تجمع بين التعليم الإسلامي والتعليم الابتدائي حتى الصف الثامن.",
    data: JSON.stringify({ mottoEn: "Knowledge is Light.", mottoUr: "علم نور ہے", mottoAr: "الْعِلْمُ نُورٌ", location: "Jaltolia, Siwan, Bihar, India" }),
  },
  {
    key: "home.hero",
    group: "home",
    titleEn: "Knowledge is Light.",
    titleUr: "علم نور ہے",
    titleAr: "الْعِلْمُ نُورٌ",
    bodyEn: "A place for Islamic learning, careful upbringing, and primary education in the heart of Jaltolia.",
    bodyUr: "جَلٹولیا کے دل میں اسلامی تعلیم، عمدہ تربیت اور ابتدائی تعلیم کا ایک مرکز۔",
    bodyAr: "مكان للتعلم الإسلامي والتربية الراسخة والتعليم الابتدائي في قلب جلتوليا.",
    data: JSON.stringify({ primaryAction: "Explore education", secondaryAction: "Donate" }),
  },
  {
    key: "home.introduction",
    group: "home",
    titleEn: "Education with purpose",
    titleUr: "مقصد کے ساتھ تعلیم",
    titleAr: "تعليم ذو غاية",
    bodyEn: "AL-JAMEATUL QADRIYA brings together Islamic studies, primary learning, disciplined training, and a caring campus environment for its students.",
    bodyUr: "الجامعۃ القادریہ طلبہ کے لیے اسلامی تعلیم، ابتدائی تعلیم، منظم تربیت اور ایک نگہداشت بھرا تعلیمی ماحول فراہم کرتی ہے۔",
    bodyAr: "تجمع الجامعة القادرية بين الدراسات الإسلامية والتعليم الابتدائي والتدريب المنضبط والبيئة التعليمية الراعية للطلاب.",
    data: JSON.stringify({ pillars: ["Educational System", "Training System", "Developmental Progress"] }),
  },
  {
    key: "home.programmes",
    group: "home",
    titleEn: "Two paths of learning",
    titleUr: "تعلیم کے دو راستے",
    titleAr: "مساران للتعلّم",
    bodyEn: "Islamic education and primary schooling are presented together with care for knowledge, character, and everyday learning.",
    bodyUr: "اسلامی تعلیم اور ابتدائی تعلیم کو علم، کردار اور روزمرہ سیکھنے کی توجہ کے ساتھ پیش کیا جاتا ہے۔",
    bodyAr: "يُقدَّم التعليم الإسلامي والتعليم الابتدائي مع العناية بالمعرفة والشخصية والتعلم اليومي.",
    data: JSON.stringify({
      islamic: { en: ["Dars-e-Nizami", "Hifz-ul-Quran", "Qira'at", "Daur-e-Hifz", "Islamic studies"], ur: ["درسِ نظامی", "حفظُ القرآن", "قرأت", "دورۂ حفظ", "اسلامی علوم"], ar: ["الدرس النظامي", "حفظ القرآن", "القراءات", "دورة الحفظ", "الدراسات الإسلامية"] },
      primary: { en: ["English", "Hindi", "Mathematics", "Computer studies", "Other relevant primary subjects"], ur: ["انگریزی", "ہندی", "ریاضی", "کمپیوٹر تعلیم", "دیگر متعلقہ ابتدائی مضامین"], ar: ["اللغة الإنجليزية", "اللغة الهندية", "الرياضيات", "دراسات الحاسوب", "مواد ابتدائية أخرى ذات صلة"] },
    }),
  },
  {
    key: "home.facilities",
    group: "home",
    titleEn: "A campus made for learning",
    titleUr: "تعلیم کے لیے بنایا گیا کیمپس",
    titleAr: "حرم تعليمي للتعلّم",
    bodyEn: "The supplied institution information describes free education, accommodation, meals, qualified teachers, a safe learning environment, CCTV, clean drinking water, computer classes, a playground, and extracurricular activities. These descriptions remain editable by the administrator.",
    bodyUr: "فراہم کردہ ادارہ جاتی معلومات میں مفت تعلیم، رہائش، کھانے، مستند اساتذہ، محفوظ تعلیمی ماحول، سی سی ٹی وی، صاف پینے کا پانی، کمپیوٹر کلاسیں، کھیل کا میدان اور غیر نصابی سرگرمیاں شامل ہیں۔ یہ تمام تفصیل منتظم تبدیل کر سکتے ہیں۔",
    bodyAr: "تصف المعلومات المقدمة عن المؤسسة التعليم المجاني والسكن والوجبات والمعلمين المؤهلين وبيئة تعلم آمنة وكاميرات المراقبة ومياه الشرب النظيفة وحصص الحاسوب والملعب والأنشطة اللامنهجية. ويمكن للمسؤول تعديل هذه الأوصاف.",
    data: JSON.stringify({ image: "/assets/gallery/classroom-benches.webp" }),
  },
  {
    key: "about.story",
    group: "about",
    titleEn: "A history rooted in Jaltolia",
    titleUr: "جَلٹولیا میں جڑی ہوئی تاریخ",
    titleAr: "تاريخ متجذر في جلتوليا",
    bodyEn: "On 31 December 1990, respected people of Jaltolia initiated a madrasa/maktab in response to educational backwardness and the need for Islamic education. Among the foremost contributors were Hazrat Hafiz Abdul Shakoor and Hazrat Hafiz Muhammad Jasar Hussain. The institution first worked through makeshift arrangements as Jamia Qadriya Rizvia Naeemia.",
    bodyUr: "31 دسمبر 1990 کو جَلٹولیا کے معزز لوگوں نے تعلیمی پسماندگی اور اسلامی تعلیم کی ضرورت کے پیش نظر مدرسہ/مکتب شروع کیا۔ نمایاں معاونین میں حضرت حافظ عبد الشکور اور حضرت حافظ محمد یاسر حسین شامل تھے۔ ابتدا میں ادارہ عارضی انتظامات کے تحت جامعہ قادریہ رضویہ نعیمیہ کے نام سے قائم تھا۔",
    bodyAr: "في 31 ديسمبر 1990، بادر أهل جلتوليا إلى إنشاء مدرسة/مكتب استجابة للتأخر التعليمي والحاجة إلى التعليم الإسلامي. وكان من أبرز المساهمين حضرة حافظ عبد الشكور وحضرة حافظ محمد ياسر حسين. وعملَت المؤسسة أولاً في ترتيبات مؤقتة باسم جامِعَة قادِرية رضوية نعيمية.",
    data: JSON.stringify({ timeline: {
      en: [
        { date: "31 December 1990", text: "Community initiative for Islamic education and response to educational backwardness." },
        { date: "11 July 1991", text: "Hazrat Muhammad Jasar Hussain entrusted a dedicated individual with leadership responsibility." },
        { date: "11 April 1992", text: "Foundation laid and the institution named Al-Jamia Al-Qadriya in honour of Syedna Sheikh Abdul Qadir Jilani (RA)." },
      ],
      ur: [
        { date: "31 دسمبر 1990", text: "تعلیمی پسماندگی اور اسلامی تعلیم کی ضرورت کے جواب میں کمیونٹی کی جانب سے ابتدائی کوشش۔" },
        { date: "11 جولائی 1991", text: "حضرت محمد یاسر حسین نے ایک مخلص فرد کو قیادت کی ذمہ داری سونپی۔" },
        { date: "11 اپریل 1992", text: "سنگِ بنیاد رکھا گیا اور سیدنا شیخ عبدالقادر جیلانیؒ کے اعزاز میں ادارے کا نام الجامعۃ القادریہ رکھا گیا۔" },
      ],
      ar: [
        { date: "31 ديسمبر 1990", text: "مبادرة مجتمعية للتعليم الإسلامي استجابة للتأخر التعليمي والحاجة إلى التعلّم الديني." },
        { date: "11 يوليو 1991", text: "أسند حضرة محمد ياسر حسين مسؤولية القيادة إلى شخص مخلص." },
        { date: "11 أبريل 1992", text: "وُضع حجر الأساس وسميت المؤسسة الجامعة القادرية تكريماً لسيدنا الشيخ عبد القادر الجيلاني رحمه الله." },
      ],
    } }),
  },
  {
    key: "about.contributors",
    group: "about",
    titleEn: "Founders and contributors",
    titleUr: "بانی اور معاونین",
    titleAr: "المؤسسون والمساهمون",
    bodyEn: "The foundation ceremony was attended by Khateeb-ul-Hind Hazrat Allama Qari Razaullah, Hazrat Allama Ayub, Hazrat Allama Imamuddin, Hazrat Mufti Liaquat, and Hazrat Allama Wasi Ahmed Siddiqi. The institution’s devoted leadership is associated with Hazrat Maulana MOHMMAD KHALILULLAH.",
    bodyUr: "سنگِ بنیاد کی تقریب میں خطیب الہند حضرت علامہ قاری رضی اللہ، حضرت علامہ ایوب، حضرت علامہ امام الدین، حضرت مفتی لیاقت اور حضرت علامہ واصی احمد صدیقی نے شرکت کی۔ ادارے کی مخلص قیادت کا تعلق حضرت علامہ مولانا محمد خلیل اللہ قادری سے ہے۔",
    bodyAr: "حضر مراسم التأسيس خطيب الهند حضرة العلامة قاري رضا الله، وحضرة العلامة أيوب، وحضرة العلامة إمام الدين، وحضرة المفتي لياقت، وحضرة العلامة واصي أحمد صديقي. وترتبط قيادة المؤسسة المخلصة بحضرة العلامة مولانا محمد خليل الله القادري.",
    data: JSON.stringify({ principalFallbackImage: "/assets/gallery/courtyard-wide-1.webp", portraitStatus: "A portrait has not yet been supplied." }),
  },
  {
    key: "donation.introduction",
    group: "donation",
    titleEn: "A lasting gift of learning",
    titleUr: "تعلیم کا دائمی تحفہ",
    titleAr: "عطاءٌ دائم للتعلّم",
    bodyEn: "Sadaqah Jariyah can support free education, accommodation, meals, educational resources, Islamic studies, students, and the future Huffaz and scholars of the institution.",
    bodyUr: "صدقۂ جاریہ مفت تعلیم، رہائش، کھانے، تعلیمی وسائل، اسلامی تعلیم، طلبہ اور آئندہ حفاظ و علماء کی مدد کا ذریعہ بن سکتا ہے۔",
    bodyAr: "يمكن للصدقة الجارية أن تدعم التعليم المجاني والسكن والوجبات والموارد التعليمية والدراسات الإسلامية والطلاب وحفّاظ القرآن والعلماء في المستقبل.",
    data: JSON.stringify({ hadith: "The Prophet (ﷺ) said: Charity does not decrease wealth.", reference: "Sahih Muslim" }),
  },
  {
    key: "live.stream",
    group: "live",
    titleEn: "Live broadcast",
    titleUr: "براہِ راست نشریات",
    titleAr: "البث المباشر",
    bodyEn: "No live stream has been configured yet. Administrators can add a validated YouTube or video URL from the CMS.",
    bodyUr: "ابھی کوئی براہِ راست نشریات ترتیب نہیں دی گئی۔ منتظم CMS سے درست یوٹیوب یا ویڈیو لنک شامل کر سکتے ہیں۔",
    bodyAr: "لم يتم إعداد بث مباشر بعد. ويمكن للمسؤولين إضافة رابط YouTube أو فيديو صالح من نظام إدارة المحتوى.",
    data: JSON.stringify({ status: "offline", url: "", scheduled: "" }),
  },
  {
    key: "contact.details",
    group: "contact",
    titleEn: "Write to the institution",
    titleUr: "ادارے سے رابطہ کریں",
    titleAr: "راسل المؤسسة",
    bodyEn: "For general enquiries, use the form below. Contact phone, WhatsApp and email addresses can be added by an administrator when verified.",
    bodyUr: "عمومی معلومات کے لیے نیچے دیا گیا فارم استعمال کریں۔ تصدیق ہونے پر منتظم فون، واٹس ایپ اور ای میل پتے شامل کر سکتے ہیں۔",
    bodyAr: "للاستفسارات العامة، استخدم النموذج أدناه. ويمكن للمسؤول إضافة رقم الهاتف وواتساب والبريد الإلكتروني بعد التحقق منها.",
    data: JSON.stringify({ address: "Jaltolia, Siwan, Bihar, India", phone: "", email: "", whatsapp: "", mapUrl: "" }),
  },
  {
    key: "footer.settings",
    group: "footer",
    titleEn: "AL-JAMEATUL QADRIYA",
    titleUr: "الجامعۃ القادریہ",
    titleAr: "الجامعة القادرية",
    bodyEn: "Knowledge is Light.",
    bodyUr: "علم نور ہے",
    bodyAr: "الْعِلْمُ نُورٌ",
    data: JSON.stringify({
      background: "emerald", textColor: "ivory", accentColor: "gold", borderColor: "gold",
      copyright: "© {year} AL-JAMEATUL QADRIYA. All Rights Reserved.",
      automaticYear: true, customYear: "", legalText: "", showLanguageSelector: true,
      newsletterEnabled: false, privacyUrl: "", termsUrl: "", socialLinks: { youtube: "", facebook: "", instagram: "" },
    }),
  },
  {
    key: "seo.settings",
    group: "seo",
    titleEn: "AL-JAMEATUL QADRIYA | Islamic Education in Jaltolia, Siwan",
    titleUr: "الجامعۃ القادریہ | جَلٹولیا، سیوان میں اسلامی تعلیم",
    titleAr: "الجامعة القادرية | التعليم الإسلامي في جلتوليا، سيوان",
    bodyEn: "AL-JAMEATUL QADRIYA in Jaltolia, Siwan, Bihar provides Islamic education alongside primary schooling through Class 8.",
    bodyUr: "الجامعۃ القادریہ جَلٹولیا، سیوان، بہار میں اسلامی تعلیم کے ساتھ آٹھویں جماعت تک ابتدائی تعلیم فراہم کرتی ہے۔",
    bodyAr: "تقدم الجامعة القادرية في جلتوليا، سيوان، بيهار، التعليم الإسلامي إلى جانب التعليم الابتدائي حتى الصف الثامن.",
    data: JSON.stringify({ canonicalUrl: "https://aljameatulqadriya.com", robots: "index,follow", ogImage: "/assets/gallery/entrance-front.webp" }),
  },
];

// All nine main pages live in the header navigation bar, in this order.
const defaultNavigation = [
  ["header", "Home", "ہوم", "الرئيسية", "/", 1],
  ["header", "About", "تعارف", "من نحن", "/about", 2],
  ["header", "Gallery", "گیلری", "المعرض", "/gallery", 3],
  ["header", "Contact", "رابطہ", "اتصل بنا", "/contact", 4],
  ["header", "Donate Us", "عطیہ دیں", "تبرع", "/donate", 5],
  ["header", "Education", "تعلیم", "التعليم", "/education", 6],
  ["header", "Teachers", "اساتذہ", "المعلمون", "/teachers", 7],
  ["header", "Events", "تقریبات", "الفعاليات", "/events", 8],
  ["header", "Live", "براہ راست", "مباشر", "/live", 9],
] as const;

const defaultCategories = [
  ["library", "Library", "لائبریری", "المكتبة"],
  ["students", "Students", "طلبہ", "الطلاب"],
  ["primary", "Primary", "ابتدائی", "الابتدائية"],
  ["madarsa", "Madarsa", "مدرسہ", "المدرسة"],
  ["teachers", "Teachers", "اساتذہ", "المعلمون"],
  ["events", "Events", "تقریبات", "الفعاليات"],
  ["general", "General", "عمومی", "عام"],
] as const;

const defaultGallery = [
  ["madarsa", "/assets/gallery/hall-pillars.webp", "Arched hall", "Turquoise arched interior of the institution", 1145, 607],
  ["students", "/assets/gallery/morning-assembly-high-angle.webp", "Morning assembly", "High-angle view of students gathered in the campus courtyard", 1156, 867],
  ["madarsa", "/assets/gallery/entrance-front.webp", "Campus entrance", "Front view of the green and white campus building", 1085, 727],
  ["general", "/assets/gallery/corridor-wide.webp", "Campus corridor", "Wide turquoise corridor with a row of columns", 1215, 616],
  ["madarsa", "/assets/gallery/hall-long-view.webp", "Hall interior", "Long view through the turquoise arched hall", 1162, 756],
  ["madarsa", "/assets/gallery/entrance-side.webp", "Side entrance", "Side approach to the institution's entrance", 1079, 740],
  ["madarsa", "/assets/gallery/courtyard-labelled.webp", "Courtyard facade", "Campus courtyard facade carrying Urdu signage", 1161, 637],
  ["madarsa", "/assets/gallery/hall-green-carpet.webp", "Green-carpet hall", "Prayer and study hall with green carpet", 1068, 590],
  ["general", "/assets/gallery/minaret-construction.webp", "Construction", "Vertical view of a campus construction project", 635, 792],
  ["students", "/assets/gallery/morning-assembly-trees.webp", "Assembly by trees", "Students gathered beside courtyard trees", 1156, 867],
  ["students", "/assets/gallery/boys-line.webp", "Students in line", "Students standing in a campus line", 1600, 1200],
  ["students", "/assets/gallery/assembly-side.webp", "Assembly side view", "Side view of the courtyard assembly", 1156, 867],
  ["students", "/assets/gallery/assembly-close.webp", "Assembly close view", "Closer view of students at the campus assembly", 1156, 867],
  ["students", "/assets/gallery/boys-line-alternate.webp", "Students in line", "Alternate close view of students in a courtyard line", 1600, 1200],
  ["students", "/assets/gallery/morning-assembly-alternate.webp", "Morning assembly", "Alternate high-angle view of campus assembly", 1156, 867],
  ["teachers", "/assets/gallery/assembly-teacher-facing.webp", "Assembly gathering", "Students assembled facing a teacher or adult at the courtyard", 1156, 867],
  ["students", "/assets/gallery/assembly-trees.webp", "Assembly view", "Student assembly viewed across the trees", 1156, 867],
  ["students", "/assets/gallery/morning-assembly-courtyard.webp", "Courtyard assembly", "Students assembled in the courtyard", 1156, 867],
  ["library", "/assets/gallery/courtyard-library.webp", "Library-side courtyard", "Courtyard facade identified as the library side in the supplied image", 1149, 694],
  ["library", "/assets/gallery/courtyard-library-labelled.webp", "Library courtyard", "Campus courtyard identified as library in supplied image", 1090, 672],
  ["primary", "/assets/gallery/classroom-red-mats.webp", "Classroom", "Small turquoise classroom with red floor mats", 536, 590],
  ["primary", "/assets/gallery/classroom-green-mats.webp", "Classroom", "Small turquoise classroom with green mats", 536, 591],
  ["primary", "/assets/gallery/classroom-benches.webp", "Classroom benches", "Turquoise classroom with benches and mats", 1146, 641],
  ["primary", "/assets/gallery/classroom-benches-alt.webp", "Classroom view", "Alternate view of classroom benches and mats", 1124, 668],
  ["general", "/assets/gallery/corridor-left.webp", "Corridor", "Portrait view along a turquoise corridor", 431, 573],
  ["general", "/assets/gallery/corridor-right.webp", "Corridor", "Portrait view along a corridor with arched windows", 425, 573],
  ["general", "/assets/gallery/courtyard-hostel.webp", "Courtyard building", "Campus facade identified as hostel in the supplied image", 1089, 675],
  ["general", "/assets/gallery/courtyard-wide-2.webp", "Courtyard", "Wide view of the institutional courtyard", 1140, 751],
  ["general", "/assets/gallery/courtyard-wide-1.webp", "Courtyard view", "Wide view of the institutional courtyard from another angle", 1129, 634],
] as const;

const defaultTemplates = [
  ["contact.confirmation", "We received your message", "<p>Assalamu alaikum {{name}},</p><p>Thank you for writing to AL-JAMEATUL QADRIYA. Your message has been received.</p>", "Assalamu alaikum {{name}},\n\nThank you for writing to AL-JAMEATUL QADRIYA. Your message has been received."],
  ["contact.admin", "New website contact message", "<p>A new contact message was received from {{name}} ({{email}}).</p><p>{{message}}</p>", "New contact message from {{name}} ({{email}}).\n\n{{message}}"],
  ["donation.confirmation", "Donation status", "<p>Thank you for your intention to support AL-JAMEATUL QADRIYA.</p>", "Thank you for your intention to support AL-JAMEATUL QADRIYA."],
  ["donation.admin", "Donation status update", "<p>A donation status changed for {{email}}.</p>", "A donation status changed for {{email}}."],
  ["general.notification", "AL-JAMEATUL QADRIYA notification", "<p>{{message}}</p>", "{{message}}"],
  ["smtp.test", "SMTP test from AL-JAMEATUL QADRIYA", "<p>This is a configured SMTP test message.</p>", "This is a configured SMTP test message."],
] as const;

async function logAudit(actorUserId: number | null | undefined, action: string, entity: string, entityId?: string, details?: string) {
  const db = await getDb();
  if (!db) return;
  await db.insert(auditLogs).values({ actorUserId: actorUserId ?? null, action, entity, entityId: entityId ?? null, details: details ?? null });
}

export async function getMaintenance(): Promise<{ enabled: boolean; message: string }> {
  const db = await getDb();
  if (!db) return { enabled: false, message: "" };
  const rows = await db.select().from(contentBlocks).where(eq(contentBlocks.key, "site.maintenance")).limit(1);
  if (!rows[0]?.data) return { enabled: false, message: "" };
  try {
    const parsed = JSON.parse(rows[0].data) as { enabled?: boolean; message?: string };
    return { enabled: Boolean(parsed.enabled), message: typeof parsed.message === "string" ? parsed.message : "" };
  } catch { return { enabled: false, message: "" }; }
}

// Seed + live-database repairs run once per server process. Before this,
// every admin/public request re-ran the whole repair pass (navigation
// upserts, gallery URL migration, content-block rewrites) on top of the
// request's own queries, which made every admin page feel slow.
let cmsSeedComplete = false;

// A missing-tables database otherwise surfaces as a cryptic drizzle
// "Failed query: select ..." error on every page. Translate the two
// cases that actually happen here into the action that fixes them.
function translateSeedError(error: unknown): unknown {
  const messages: string[] = [];
  let current: unknown = error;
  for (let depth = 0; depth < 5 && current; depth++) {
    if (current instanceof Error) messages.push(current.message);
    else messages.push(String(current));
    current = (current as { cause?: unknown }).cause;
  }
  const joined = messages.join(" ");
  if (/42P01|does not exist/i.test(joined)) return new Error("Database tables are missing. Run 'npm run db:migrate' once on this server, then reload the page.");
  if (/permission denied/i.test(joined)) return new Error("The database user does not have permission on the CMS tables. Run 'npm run db:migrate' as the database owner, or fix the database user's grants.");
  return error;
}

export async function ensureCmsSeed() {
  try { await ensureCmsSeedInner(); }
  catch (error) { throw translateSeedError(error); }
}

async function ensureCmsSeedInner() {
  if (cmsSeedComplete) return;
  const seedStarted = Date.now();
  const db = await getDb();
  if (!db) throw new Error("Database is not available");

  const existingContent = await db.select({ id: contentBlocks.id }).from(contentBlocks).limit(1);
  if (existingContent.length === 0) await db.insert(contentBlocks).values(defaultBlocks);

  // Translation backfill (2026-11-02): databases seeded before a block
  // gained its Urdu/Arabic text show English in those languages, because
  // the block reader falls back to English when a translation is empty.
  // Fill only empty translation fields from the current seed defaults —
  // never overwrite text an admin has written. In steady state this
  // writes nothing.
  const existingBlocks = await db.select().from(contentBlocks);
  for (const def of defaultBlocks) {
    const row = existingBlocks.find(item => item.key === def.key);
    if (!row) continue;
    const patch: Record<string, string> = {};
    if (!row.titleUr && def.titleUr) patch.titleUr = def.titleUr;
    if (!row.titleAr && def.titleAr) patch.titleAr = def.titleAr;
    if (!row.bodyUr && def.bodyUr) patch.bodyUr = def.bodyUr;
    if (!row.bodyAr && def.bodyAr) patch.bodyAr = def.bodyAr;
    if (Object.keys(patch).length > 0) await db.update(contentBlocks).set(patch).where(eq(contentBlocks.id, row.id));
  }

  // Upsert by English label, so a database seeded with the old split
  // (some pages only in the footer) is moved into the header bar too.
  const existingNavigation = await db.select().from(navigationItems);
  for (const [area, labelEn, labelUr, labelAr, href, sortOrder] of defaultNavigation) {
    const row = existingNavigation.find(item => item.labelEn === labelEn);
    if (!row) await db.insert(navigationItems).values({ area, labelEn, labelUr, labelAr, href, sortOrder });
    else if (row.area !== area || row.href !== href || row.sortOrder !== sortOrder) await db.update(navigationItems).set({ area, href, sortOrder }).where(eq(navigationItems.id, row.id));
  }
  // Footer repair (2026-11-02): the footer Explore column was always
  // empty because no footer-area rows ever existed, and the old
  // Privacy/Terms rows pointed at "#" (dead links, already hidden by the
  // footer's href filter). Drop those placeholders, then insert real
  // footer paths only when the footer column is completely empty.
  await db.delete(navigationItems).where(and(eq(navigationItems.href, "#"), inArray(navigationItems.labelEn, ["Privacy Policy", "Terms and Conditions"])));
  const refreshedNavigation = await db.select().from(navigationItems);
  if (!refreshedNavigation.some(item => item.area === "footer")) {
    const footerDefaults = [
      ["Home", "ہوم", "الرئيسية", "/", 1],
      ["About", "تعارف", "من نحن", "/about", 2],
      ["Gallery", "گیلری", "المعرض", "/gallery", 3],
      ["Contact", "رابطہ", "اتصل بنا", "/contact", 4],
      ["Donate Us", "عطیہ دیں", "تبرع", "/donate", 5],
    ] as const;
    await db.insert(navigationItems).values(footerDefaults.map(([labelEn, labelUr, labelAr, href, sortOrder]) => ({ area: "footer" as const, labelEn, labelUr, labelAr, href, sortOrder })));
  }
  // Poster teachers (2026-11-02): the two people from the donation
  // poster, added at the administrator's request. The principal is first
  // (sortOrder 1) so the hierarchy shows him on top; the public page
  // already orders by sortOrder and the admin editor already has a
  // Display order number field to reorder them. No photos yet — the
  // teacher cards fall back to a campus image until the admin uploads
  // real portraits. Teachers have no phone column, so each number is
  // shown as a labelled contact line in the profile text, editable
  // from the same editor.
  const existingTeachers = await db.select().from(teachers);
  const posterTeachers = [
    { nameEn: "Hazrat Maulana MOHMMAD KHALILULLAH", nameUr: "حضرت مولانا محمد خلیل اللہ قادری", nameAr: "حضرة مولانا محمد خليل الله القادري", designationEn: "Principal · Sadr al-Mudarrisin", designationUr: "پرنسپل · صدر المدرسین", designationAr: "المدير · صدر المدرسين", biographyEn: "Phone: 9934698901", biographyUr: "فون: 9934698901", biographyAr: "الهاتف: 9934698901", sortOrder: 1, published: true },
    { nameEn: "Hazrat Maulana Muhammad Nawazish Raza Naimi", nameUr: "حضرت مولانا محمد نوازش رضا نعیمی", nameAr: "حضرة مولانا محمد نوازش رضا النعيمي", designationEn: "Teacher", designationUr: "استاد", designationAr: "معلم", biographyEn: "Phone: 8051798381", biographyUr: "فون: 8051798381", biographyAr: "الهاتف: 8051798381", sortOrder: 2, published: true },
  ] as const;
  for (const seed of posterTeachers) {
    if (!existingTeachers.some(item => item.nameEn === seed.nameEn)) await db.insert(teachers).values({ ...seed, photoUrl: null });
  }
  // Gallery reorganisation (2026-11-02): all campus photos now live in
  // /assets/gallery/ as WebP. One select, then only rows that still point
  // at an old path are updated — in steady state this writes nothing.
  const galleryMoves: Array<[string, string]> = [
    ["/assets/primary/morning-assembly.webp", "/assets/gallery/morning-assembly-high-angle.webp"],
    ["/assets/gallery/morning-assembly.webp", "/assets/gallery/morning-assembly-high-angle.webp"],
    ["/assets/principal/courtyard-fallback.webp", "/assets/gallery/courtyard-wide-1.webp"],
  ];
  for (const folder of ["primary", "students", "madarsa", "library", "classrooms", "general", "principal"]) {
    galleryMoves.push([`/assets/${folder}/`, "/assets/gallery/"]);
  }
  const applyGalleryMove = (url: string) => {
    for (const [oldUrl, newUrl] of galleryMoves) {
      if (oldUrl.endsWith("/")) { if (url.startsWith(oldUrl)) return newUrl + url.slice(oldUrl.length); }
      else if (url === oldUrl) return newUrl;
    }
    return url;
  };
  const galleryRows = await db.select({ id: galleryImages.id, url: galleryImages.url }).from(galleryImages);
  for (const row of galleryRows) {
    const nextUrl = applyGalleryMove(row.url);
    if (nextUrl !== row.url) await db.update(galleryImages).set({ url: nextUrl }).where(eq(galleryImages.id, row.id));
  }
  // Insert the courtyard-wide-1 photo, which was previously only stored
  // under the principal fallback name and never appeared in the gallery.
  // (Skipped when the gallery is empty — the default seed below adds it.)
  if (galleryRows.length > 0 && !galleryRows.some(row => row.url === "/assets/gallery/courtyard-wide-1.webp")) {
    const categories = await db.select().from(galleryCategories);
    const generalId = categories.find(c => c.slug === "general")?.id;
    if (generalId) await db.insert(galleryImages).values({ categoryId: generalId, url: "/assets/gallery/courtyard-wide-1.webp", titleEn: "Courtyard view", altEn: "Wide view of the institutional courtyard from another angle", titleUr: "کیمپس کی تصویر", titleAr: "صورة من الحرم", altUr: "الجامعۃ القادریہ کے کیمپس کی تصویر", altAr: "صورة من حرم الجامعة القادرية", width: 1129, height: 634, sortOrder: 999 });
  }
  // Same move inside stored content blocks (facilities image, principal
  // fallback image, SEO og image), which otherwise would keep old URLs.
  const blocks = await db.select().from(contentBlocks);
  for (const block of blocks) {
    if (!block.data) continue;
    let data = block.data;
    for (const [oldUrl, newUrl] of galleryMoves) data = data.split(oldUrl).join(newUrl);
    if (data !== block.data) await db.update(contentBlocks).set({ data }).where(eq(contentBlocks.id, block.id));
  }

  const existingCategories = await db.select({ id: galleryCategories.id }).from(galleryCategories).limit(1);
  if (existingCategories.length === 0) {
    await db.insert(galleryCategories).values(defaultCategories.map(([slug, nameEn, nameUr, nameAr], index) => ({ slug, nameEn, nameUr, nameAr, sortOrder: index + 1 })));
  }

  if (galleryRows.length === 0) {
    const categories = await db.select().from(galleryCategories);
    const categoryIds = new Map(categories.map(category => [category.slug, category.id]));
    await db.insert(galleryImages).values(defaultGallery.map(([categorySlug, url, titleEn, altEn, width, height], index) => ({
      categoryId: categoryIds.get(categorySlug)!, url, titleEn, altEn,
      titleUr: "کیمپس کی تصویر", titleAr: "صورة من الحرم", altUr: "الجامعۃ القادریہ کے کیمپس کی تصویر", altAr: "صورة من حرم الجامعة القادرية",
      width, height, sortOrder: index + 1,
    })));
  }

  const existingIntegration = await db.select({ id: integrationConfigs.id }).from(integrationConfigs).where(eq(integrationConfigs.key, "stripe.donations")).limit(1);
  if (existingIntegration.length === 0) {
    await db.insert(integrationConfigs).values({
      key: "stripe.donations", provider: "Stripe", status: "blocked",
      note: "Stripe's official support policy states that Stripe cannot support charities or donations to them in India. This integration remains intentionally unconfigured; do not activate checkout until eligibility changes and verification is complete.",
      publicConfig: JSON.stringify({ country: "IN", currency: "INR", checkoutEnabled: false }),
    });
  }

  const apiIntegrations = [
    {
      key: "prayer.aladhan", provider: "AlAdhan Prayer Times", status: "live" as const,
      publicConfig: JSON.stringify(DEFAULT_PRAYER_API_SETTINGS),
      note: "Prayer times use the visitor IP to estimate location, then request local timings from AlAdhan. The visitor IP is not stored.",
    },
    {
      key: "events.aladhan", provider: "AlAdhan Islamic Calendar", status: "live" as const,
      publicConfig: JSON.stringify(DEFAULT_ISLAMIC_EVENTS_SETTINGS),
      note: "Upcoming Islamic dates are converted by AlAdhan from Hijri dates. A local moon-sighting announcement may differ by one day.",
    },
  ];
  for (const apiIntegration of apiIntegrations) {
    const existing = await db.select({ id: integrationConfigs.id }).from(integrationConfigs).where(eq(integrationConfigs.key, apiIntegration.key)).limit(1);
    if (existing.length === 0) await db.insert(integrationConfigs).values(apiIntegration);
  }

  const existingTemplates = await db.select({ id: emailTemplates.id }).from(emailTemplates).limit(1);
  if (existingTemplates.length === 0) {
    await db.insert(emailTemplates).values(defaultTemplates.map(([key, subject, htmlBody, plainTextBody]) => ({ key, subject, htmlBody, plainTextBody })));
  }
  // One-time principal name correction (owner request 2026-12-02):
  // display "Hazrat Maulana MOHMMAD KHALILULLAH" everywhere.
  await db.update(teachers)
    .set({ nameEn: "Hazrat Maulana MOHMMAD KHALILULLAH" })
    .where(eq(teachers.nameEn, "Hazrat Maulana Muhammad Khalilullah Qadri"));
  const contributorsBlock = await db.select({ id: contentBlocks.id, bodyEn: contentBlocks.bodyEn }).from(contentBlocks).where(eq(contentBlocks.key, "about.contributors")).limit(1);
  if (contributorsBlock[0]?.bodyEn?.includes("Hazrat Allama Maulana Muhammad Khalilullah Qadri")) {
    await db.update(contentBlocks)
      .set({ bodyEn: contributorsBlock[0].bodyEn.split("Hazrat Allama Maulana Muhammad Khalilullah Qadri").join("Hazrat Maulana MOHMMAD KHALILULLAH") })
      .where(eq(contentBlocks.id, contributorsBlock[0].id));
  }

  // SEO canonical domain correction (2026-12-03): replace the placeholder
  // domain (or a missing value) with the real one so canonical, Open Graph,
  // robots.txt and sitemap.xml point at the live site.
  const seoBlock = await db.select({ id: contentBlocks.id, data: contentBlocks.data }).from(contentBlocks).where(eq(contentBlocks.key, "seo.settings")).limit(1);
  if (seoBlock[0]) {
    let seoData: Record<string, unknown> = {};
    try { seoData = seoBlock[0].data ? JSON.parse(seoBlock[0].data) as Record<string, unknown> : {}; } catch { seoData = {}; }
    const current = typeof seoData.canonicalUrl === "string" ? seoData.canonicalUrl : "";
    if (!current || current.includes("your-real-domain.example")) {
      seoData.canonicalUrl = "https://aljameatulqadriya.com";
      await db.update(contentBlocks).set({ data: JSON.stringify(seoData) }).where(eq(contentBlocks.id, seoBlock[0].id));
    }
  }

  cmsSeedComplete = true;
  const seedMs = Date.now() - seedStarted;
  if (seedMs > 5000) console.warn(`[slow-query] seed took ${seedMs}ms`);
}

async function getPublicSiteDataUncached() {
  const noDb = await getDb();
  if (!noDb) {
    return { content: [], navigation: [], categories: [], images: [], faculty: [], events: [], donationIntegration: null, announcements: [], maintenance: { enabled: false, message: "" } };
  }
  await ensureCmsSeed();
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const [content, navigation, categories, images, faculty, publishedEvents, integrations, allAnnouncements] = await Promise.all([
    db.select().from(contentBlocks).where(eq(contentBlocks.published, true)).orderBy(asc(contentBlocks.group), asc(contentBlocks.key)),
    db.select().from(navigationItems).where(eq(navigationItems.published, true)).orderBy(asc(navigationItems.area), asc(navigationItems.sortOrder)),
    db.select().from(galleryCategories).where(eq(galleryCategories.published, true)).orderBy(asc(galleryCategories.sortOrder)),
    db.select().from(galleryImages).where(eq(galleryImages.published, true)).orderBy(asc(galleryImages.sortOrder)),
    db.select().from(teachers).where(eq(teachers.published, true)).orderBy(asc(teachers.sortOrder)),
    db.select().from(events).where(eq(events.published, true)).orderBy(asc(events.eventDate)),
    db.select().from(integrationConfigs).where(inArray(integrationConfigs.key, ["stripe.donations", "prayer.aladhan", "events.aladhan"])),
    db.select().from(announcements).where(eq(announcements.active, true)).orderBy(desc(announcements.createdAt)),
  ]);
  const donation = integrations.find(item => item.key === "stripe.donations");
  const donationIntegration = donation ? {
    key: donation.key,
    provider: donation.provider,
    status: donation.status,
    publicConfig: donation.publicConfig,
    note: donation.note,
    updatedAt: donation.updatedAt,
  } : null;
  const now = new Date();
  const activeAnnouncements = allAnnouncements.filter(item => (!item.startsAt || item.startsAt <= now) && (!item.endsAt || item.endsAt >= now));
  const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const manualEvents = publishedEvents.filter(item => !item.eventDate || item.eventDate >= startOfToday);
  const eventsIntegration = integrations.find(item => item.key === "events.aladhan");
  let islamicEvents: Array<Record<string, unknown>> = [];
  const eventsApiEnabled = eventsIntegration && !["disabled", "not_configured", "blocked"].includes(eventsIntegration.status);
  try { islamicEvents = await getUpcomingIslamicEvents(eventsApiEnabled ? (eventsIntegration?.publicConfig ? JSON.parse(eventsIntegration.publicConfig) : DEFAULT_ISLAMIC_EVENTS_SETTINGS) : { enabled: false }, now); } catch (error) { console.warn("[Islamic events] unavailable", error instanceof Error ? error.message : "unknown error"); }
  const maintenance = await getMaintenance();
  return { content, navigation, categories, images, faculty, events: [...manualEvents, ...islamicEvents].sort((a, b) => (a.eventDate ? new Date(String(a.eventDate)).getTime() : Number.MAX_SAFE_INTEGER) - (b.eventDate ? new Date(String(b.eventDate)).getTime() : Number.MAX_SAFE_INTEGER)), donationIntegration, announcements: activeAnnouncements, maintenance };
}

export async function getPublicSiteData() {
  return cached("public:site", () => getPublicSiteDataUncached(), 60_000);
}

export async function getPublicIntegrationConfig(key: string) {
  return cached(`public:integration:${key}`, async () => {
    const db = await getDb();
    if (!db) return null;
    await ensureCmsSeed();
    const rows = await db.select({ key: integrationConfigs.key, provider: integrationConfigs.provider, status: integrationConfigs.status, publicConfig: integrationConfigs.publicConfig, note: integrationConfigs.note }).from(integrationConfigs).where(eq(integrationConfigs.key, key)).limit(1);
    return rows[0] ?? null;
  }, 60_000);
}

async function guardContactRateLimit(email: string) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const cutoff = new Date(Date.now() - 10 * 60 * 1_000);
  const attempts = await db.select({ count: sql<number>`count(*)` }).from(contactMessages).where(and(eq(contactMessages.email, email), gte(contactMessages.createdAt, cutoff)));
  if (Number(attempts[0]?.count ?? 0) >= 3) throw new Error("Too many messages from this address. Please try again in a few minutes.");
}

function safeErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : "Unknown error";
  return message.replace(/(pass(word)?|token|secret|auth)\s*[:=]\s*[^\s]+/gi, "$1=[redacted]").slice(0, 400);
}

function encryptionKey() {
  // No separate SMTP key is required any more: fall back to the admin
  // session secret (which the admin account already needs), so passwords
  // are still encrypted at rest without a second secret to configure.
  // A dedicated SMTP_ENCRYPTION_KEY still wins when it is set. Changing
  // whichever secret is in use means stored SMTP passwords must be
  // re-entered, because the old ciphertext cannot be decrypted.
  const secret = process.env.SMTP_ENCRYPTION_KEY || process.env.ADMIN_SESSION_SECRET;
  if (!secret) return null;
  return createHash("sha256").update(secret).digest();
}

function encryptPassword(value: string) {
  const key = encryptionKey();
  if (!key) throw new Error("SMTP password storage requires ADMIN_SESSION_SECRET (or SMTP_ENCRYPTION_KEY) in the server environment.");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return `${iv.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}.${encrypted.toString("base64url")}`;
}

function decryptPassword(value: string) {
  const key = encryptionKey();
  if (!key) throw new Error("SMTP encryption secret is not configured.");
  const [ivValue, tagValue, encryptedValue] = value.split(".");
  if (!ivValue || !tagValue || !encryptedValue) throw new Error("Stored SMTP credential is malformed.");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivValue, "base64url"));
  decipher.setAuthTag(Buffer.from(tagValue, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(encryptedValue, "base64url")), decipher.final()]).toString("utf8");
}

function visibleSmtpProfile(profile: typeof smtpProfiles.$inferSelect) {
  const { passwordEncrypted: _passwordEncrypted, ...safe } = profile;
  return { ...safe, passwordConfigured: Boolean(profile.passwordEncrypted) };
}

async function sendWithProfile(profile: typeof smtpProfiles.$inferSelect, recipient: string, subject: string, html: string, text: string) {
  if (!profile.passwordEncrypted || !profile.username) throw new Error("No encrypted SMTP password and username are configured for this profile.");
  const transporter = nodemailer.createTransport({
    host: profile.host,
    port: profile.port,
    secure: profile.secure,
    auth: { user: profile.username, pass: decryptPassword(profile.passwordEncrypted) },
  });
  await transporter.verify();
  await transporter.sendMail({ from: { name: profile.fromName, address: profile.fromEmail }, to: recipient, subject, html, text });
}

function escapeEmailHtml(value: string) {
  return value.replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[character] as string));
}

function interpolateTemplate(template: string, values: Record<string, string>, html: boolean) {
  return template.replace(/{{(name|email|message)}}/g, (_match, key: string) => html ? escapeEmailHtml(values[key] ?? "") : (values[key] ?? ""));
}

type EmailDelivery = { recipient: string; subject: string; html: string; text: string };
async function deliverWithFailover(profiles: Array<typeof smtpProfiles.$inferSelect>, deliveries: EmailDelivery[]) {
  const db = await getDb();
  if (!db) return "not_configured" as const;
  const pending = [...deliveries];
  for (const profile of profiles.sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || a.priority - b.priority)) {
    let deliveredByProfile = 0;
    for (let index = pending.length - 1; index >= 0; index -= 1) {
      try {
        const delivery = pending[index];
        await sendWithProfile(profile, delivery.recipient, delivery.subject, delivery.html, delivery.text);
        pending.splice(index, 1);
        deliveredByProfile += 1;
      } catch (error) {
        await db.update(smtpProfiles).set({ connectionStatus: "failed", lastTestedAt: new Date(), lastTestMessage: safeErrorMessage(error) }).where(eq(smtpProfiles.id, profile.id));
        break;
      }
    }
    if (deliveredByProfile > 0) await db.update(smtpProfiles).set({ connectionStatus: "verified", lastTestedAt: new Date(), lastTestMessage: "Email delivered through priority failover." }).where(eq(smtpProfiles.id, profile.id));
    if (pending.length === 0) return "sent" as const;
  }
  return pending.length === deliveries.length ? "failed" as const : "sent" as const;
}

async function notifyContactMessage(message: { id: number; name: string; email: string; message: string }) {
  const db = await getDb();
  if (!db) return "not_configured" as const;
  const [profiles, recipients, templates] = await Promise.all([
    db.select().from(smtpProfiles).where(eq(smtpProfiles.enabled, true)).orderBy(asc(smtpProfiles.priority)),
    db.select().from(notificationRecipients).where(eq(notificationRecipients.purpose, "contact")),
    db.select().from(emailTemplates).where(sql`${emailTemplates.key} in ('contact.admin', 'contact.confirmation')`),
  ]);
  const adminTemplate = templates.find(template => template.key === "contact.admin" && template.enabled);
  const confirmationTemplate = templates.find(template => template.key === "contact.confirmation" && template.enabled);
  const values = { name: message.name, email: message.email, message: message.message };
  const deliveries: EmailDelivery[] = [];
  if (adminTemplate) {
    for (const recipient of recipients.filter(row => row.enabled)) deliveries.push({
      recipient: recipient.email,
      subject: interpolateTemplate(adminTemplate.subject, values, false),
      html: interpolateTemplate(adminTemplate.htmlBody, values, true),
      text: interpolateTemplate(adminTemplate.plainTextBody, values, false),
    });
  }
  if (confirmationTemplate) deliveries.push({
    recipient: message.email,
    subject: interpolateTemplate(confirmationTemplate.subject, values, false),
    html: interpolateTemplate(confirmationTemplate.htmlBody, values, true),
    text: interpolateTemplate(confirmationTemplate.plainTextBody, values, false),
  });
  if (profiles.length === 0 || deliveries.length === 0) return "not_configured" as const;
  return deliverWithFailover(profiles, deliveries);
}

export async function submitContactMessage(input: z.infer<typeof contactInput>) {
  const parsed = contactInput.parse(input);
  const contactLang = parsed.language ?? "en";
  const received = contactLang === "ur" ? "آپ کا پیغام موصول ہو گیا ہے۔" : contactLang === "ar" ? "تم استلام رسالتك." : "Your message was received.";
  const receivedSent = contactLang === "ur" ? "آپ کا پیغام موصول ہو گیا ہے اور اطلاع بھیج دی گئی ہے۔" : contactLang === "ar" ? "تم استلام رسالتك وإرسال الإشعار." : "Your message was received and notification was sent.";
  if (parsed.website) return { success: true, message: received };
  await ensureCmsSeed();
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await guardContactRateLimit(parsed.email.toLowerCase());
  const [inserted] = await db.insert(contactMessages).values({
    name: parsed.name, email: parsed.email, phone: parsed.phone || null, subject: parsed.subject || null, message: parsed.message,
  }).returning({ id: contactMessages.id });
  if (!inserted) throw new Error("Contact message could not be stored.");
  const id = inserted.id;
  const deliveryStatus = await notifyContactMessage({ id, name: parsed.name, email: parsed.email, message: parsed.message });
  await db.update(contactMessages).set({ deliveryStatus }).where(eq(contactMessages.id, id));
  await logAudit(null, "contact.created", "contactMessage", String(id), `Notification status: ${deliveryStatus}`);
  return { success: true, message: deliveryStatus === "sent" ? receivedSent : received };
}

async function requireDb() {
  await ensureCmsSeed();
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  return db;
}

async function dashboardData() {
  const started = Date.now();
  const result = await cached("admin:dashboard", async () => {
  const db = await requireDb();
  // One SQL statement for all eight counts, instead of eight separate
  // count queries (plus the seed pass) on every dashboard load.
  const countRaw = await db.execute(sql`select
    (select count(*) from "galleryImages") as "galleryImageCount",
    (select count(*) from "galleryCategories") as "categoryCount",
    (select count(*) from "teachers") as "teacherCount",
    (select count(*) from "events") as "eventCount",
    (select count(*) from "contactMessages") as "messageCount",
    (select count(*) from "contactMessages" where "status" = 'new') as "unreadCount",
    (select count(*) from "events" where "published" = true) as "upcomingCount",
    (select coalesce(sum("amountMinor"), 0) from "donations" where "status" = 'succeeded') as "donationTotalMinor"`);
  // postgres-js returns rows directly; other drivers wrap them in .rows.
  const countRows = Array.isArray(countRaw) ? countRaw : ((countRaw as unknown as { rows?: unknown[] }).rows ?? []);
  const counts = (countRows[0] as Record<string, string> | undefined) ?? {};
  const num = (value: unknown) => Number(value ?? 0);
  const [recentMessages, recentDonations, profiles] = await Promise.all([
    db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(5),
    db.select().from(donations).orderBy(desc(donations.createdAt)).limit(5),
    db.select().from(smtpProfiles).orderBy(asc(smtpProfiles.priority)),
  ]);
  const [messagesByStatusRows, galleryByCategoryRows, teacherVisibilityRows, eventVisibilityRows, recentAudit] = await Promise.all([
    db.select({ status: contactMessages.status, count: sql<number>`count(*)` }).from(contactMessages).groupBy(contactMessages.status),
    db.select({ category: galleryCategories.nameEn, count: sql<number>`count(*)` }).from(galleryImages).innerJoin(galleryCategories, eq(galleryImages.categoryId, galleryCategories.id)).groupBy(galleryCategories.nameEn).orderBy(sql`count(*) desc`).limit(10),
    db.select({ published: teachers.published, count: sql<number>`count(*)` }).from(teachers).groupBy(teachers.published),
    db.select({ published: events.published, count: sql<number>`count(*)` }).from(events).groupBy(events.published),
    db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(5),
  ]);
  const visibility = (rows: Array<{ published: boolean; count: number }>) => ({
    published: Number(rows.find(row => row.published)?.count ?? 0),
    hidden: Number(rows.find(row => !row.published)?.count ?? 0),
  });
  return {
    totals: { galleryImageCount: num(counts.galleryImageCount), categoryCount: num(counts.categoryCount), teacherCount: num(counts.teacherCount), eventCount: num(counts.eventCount), messageCount: num(counts.messageCount), unreadCount: num(counts.unreadCount), upcomingCount: num(counts.upcomingCount), donationTotalMinor: num(counts.donationTotalMinor) },
    recentMessages, recentDonations,
    smtp: profiles.map(visibleSmtpProfile),
    messagesByStatus: messagesByStatusRows.map(row => ({ status: row.status, count: Number(row.count) })),
    galleryByCategory: galleryByCategoryRows.map(row => ({ category: row.category, count: Number(row.count) })),
    teacherVisibility: visibility(teacherVisibilityRows),
    eventVisibility: visibility(eventVisibilityRows),
    recentAudit,
  };
  }, ADMIN_CACHE_TTL_MS);
  const ms = Date.now() - started;
  if (ms > 5000) console.warn(`[slow-query] dashboard took ${ms}ms`);
  return result;
}

async function listAdmin(entity: z.infer<typeof adminEntity>) {
  const started = Date.now();
  const result = await cached(`admin:list:${entity}`, async () => {
  if (entity === "integration") await ensureCmsSeed();
  const db = await requireDb();
  switch (entity) {
    case "content": return db.select().from(contentBlocks).orderBy(asc(contentBlocks.group), asc(contentBlocks.key));
    case "navigation": return db.select().from(navigationItems).orderBy(asc(navigationItems.area), asc(navigationItems.sortOrder));
    case "galleryCategory": return db.select().from(galleryCategories).orderBy(asc(galleryCategories.sortOrder));
    case "galleryImage": return db.select().from(galleryImages).orderBy(asc(galleryImages.sortOrder));
    case "teacher": return db.select().from(teachers).orderBy(asc(teachers.sortOrder));
    case "event": return db.select().from(events).orderBy(desc(events.eventDate));
    case "message": return db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt));
    case "smtp": return (await db.select().from(smtpProfiles).orderBy(asc(smtpProfiles.priority))).map(visibleSmtpProfile);
    case "recipient": return db.select().from(notificationRecipients).orderBy(asc(notificationRecipients.purpose), asc(notificationRecipients.email));
    case "emailTemplate": return db.select().from(emailTemplates).orderBy(asc(emailTemplates.key));
    case "donation": return db.select().from(donations).orderBy(desc(donations.createdAt));
    case "integration": return db.select().from(integrationConfigs).orderBy(asc(integrationConfigs.key));
    case "announcement": return db.select().from(announcements).orderBy(desc(announcements.createdAt));
    case "user": return db.select().from(users).orderBy(desc(users.createdAt));
    case "audit": return db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100);
  }
  }, ADMIN_CACHE_TTL_MS);
  const ms = Date.now() - started;
  if (ms > 5000) console.warn(`[slow-query] list ${entity} took ${ms}ms`);
  return result;
}

const adminEntity = z.enum(["content", "navigation", "galleryCategory", "galleryImage", "teacher", "event", "message", "smtp", "recipient", "emailTemplate", "donation", "integration", "announcement", "user", "audit"]);

export const cmsInput = {
  contentInput, categoryInput, imageInput, teacherInput, eventInput, navigationInput, smtpInput, recipientInput, emailTemplateInput, integrationInput, contactInput, adminEntity, announcementInput, maintenanceInput, userRoleInput,
};

export const cmsActions = {
  getPublicSiteData,
  submitContactMessage,
  dashboardData,
  listAdmin,
  async saveContent(input: z.infer<typeof contentInput>, actorId: number) {
    const value = contentInput.parse(input); const db = await requireDb();
    if (value.data) {
      try { JSON.parse(value.data); } catch { throw new Error("Structured settings must be valid JSON."); }
    }
    if (value.id) await db.update(contentBlocks).set(value).where(eq(contentBlocks.id, value.id));
    else await db.insert(contentBlocks).values(value);
    await logAudit(actorId, value.id ? "content.updated" : "content.created", "contentBlock", value.id ? String(value.id) : value.key);
    return { success: true };
  },
  async saveNavigation(input: z.infer<typeof navigationInput>, actorId: number) {
    const value = navigationInput.parse(input); const db = await requireDb();
    if (value.id) await db.update(navigationItems).set(value).where(eq(navigationItems.id, value.id));
    else await db.insert(navigationItems).values(value);
    await logAudit(actorId, value.id ? "navigation.updated" : "navigation.created", "navigationItem", value.id ? String(value.id) : value.href);
    return { success: true };
  },
  async saveCategory(input: z.infer<typeof categoryInput>, actorId: number) {
    const value = categoryInput.parse(input); const db = await requireDb();
    if (value.id) await db.update(galleryCategories).set(value).where(eq(galleryCategories.id, value.id));
    else await db.insert(galleryCategories).values(value);
    await logAudit(actorId, value.id ? "galleryCategory.updated" : "galleryCategory.created", "galleryCategory", value.id ? String(value.id) : value.slug);
    return { success: true };
  },
  async saveImage(input: z.infer<typeof imageInput>, actorId: number) {
    const value = imageInput.parse(input); const db = await requireDb();
    const category = await db.select({ id: galleryCategories.id }).from(galleryCategories).where(eq(galleryCategories.id, value.categoryId)).limit(1);
    if (!category[0]) throw new Error("Select an existing gallery category before saving this image.");
    if (value.id) await db.update(galleryImages).set(value).where(eq(galleryImages.id, value.id));
    else await db.insert(galleryImages).values(value);
    await logAudit(actorId, value.id ? "galleryImage.updated" : "galleryImage.created", "galleryImage", value.id ? String(value.id) : value.url);
    return { success: true };
  },
  async saveTeacher(input: z.infer<typeof teacherInput>, actorId: number) {
    const value = teacherInput.parse(input); const db = await requireDb();
    if (value.id) await db.update(teachers).set(value).where(eq(teachers.id, value.id));
    else await db.insert(teachers).values(value);
    await logAudit(actorId, value.id ? "teacher.updated" : "teacher.created", "teacher", value.id ? String(value.id) : value.nameEn);
    return { success: true };
  },
  async saveEvent(input: z.infer<typeof eventInput>, actorId: number) {
    const value = eventInput.parse(input); const db = await requireDb();
    if (value.galleryImageIds) {
      try {
        const ids = JSON.parse(value.galleryImageIds);
        if (!Array.isArray(ids) || !ids.every(item => Number.isInteger(item) && item > 0)) throw new Error();
      } catch { throw new Error("Gallery image IDs must be a JSON array of positive numeric IDs."); }
    }
    if (value.id) await db.update(events).set(value).where(eq(events.id, value.id));
    else await db.insert(events).values(value);
    await logAudit(actorId, value.id ? "event.updated" : "event.created", "event", value.id ? String(value.id) : value.slug);
    return { success: true };
  },
  async saveSmtp(input: z.infer<typeof smtpInput>, actorId: number) {
    const parsed = smtpInput.parse(input); const { password, id, ...rest } = parsed; const db = await requireDb();
    const passwordEncrypted = password ? encryptPassword(password) : undefined;
    if (id) {
      await db.update(smtpProfiles).set({ ...rest, ...(passwordEncrypted ? { passwordEncrypted } : {}) }).where(eq(smtpProfiles.id, id));
      if (rest.isDefault) await db.update(smtpProfiles).set({ isDefault: false }).where(sql`${smtpProfiles.id} <> ${id}`);
    } else {
      const [inserted] = await db.insert(smtpProfiles).values({ ...rest, passwordEncrypted: passwordEncrypted ?? null }).returning({ id: smtpProfiles.id });
      if (!inserted) throw new Error("SMTP profile could not be stored.");
      const newId = inserted.id;
      if (rest.isDefault) await db.update(smtpProfiles).set({ isDefault: false }).where(sql`${smtpProfiles.id} <> ${newId}`);
    }
    await logAudit(actorId, id ? "smtp.updated" : "smtp.created", "smtpProfile", id ? String(id) : rest.profileName, "Credential material omitted from audit record.");
    return { success: true };
  },
  async saveRecipient(input: z.infer<typeof recipientInput>, actorId: number) {
    const value = recipientInput.parse(input); const db = await requireDb();
    if (value.id) await db.update(notificationRecipients).set(value).where(eq(notificationRecipients.id, value.id));
    else await db.insert(notificationRecipients).values(value);
    await logAudit(actorId, value.id ? "recipient.updated" : "recipient.created", "notificationRecipient", value.id ? String(value.id) : value.email);
    return { success: true };
  },
  async saveTemplate(input: z.infer<typeof emailTemplateInput>, actorId: number) {
    const value = emailTemplateInput.parse(input); const db = await requireDb();
    if (value.id) await db.update(emailTemplates).set(value).where(eq(emailTemplates.id, value.id));
    else await db.insert(emailTemplates).values(value);
    await logAudit(actorId, value.id ? "emailTemplate.updated" : "emailTemplate.created", "emailTemplate", value.id ? String(value.id) : value.key);
    return { success: true };
  },
  async saveIntegration(input: z.infer<typeof integrationInput>, actorId: number) {
    const value = integrationInput.parse(input); const db = await requireDb();
    if (value.publicConfig) {
      try { const parsed = JSON.parse(value.publicConfig); if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error(); } catch { throw new Error("Public API settings must be valid JSON object data."); }
    }
    if (value.key === "stripe.donations" && (value.status === "test" || value.status === "live")) {
      throw new Error("Stripe donation activation is blocked while Stripe cannot support charities or donations to them in India.");
    }
    if (value.id) await db.update(integrationConfigs).set(value).where(eq(integrationConfigs.id, value.id));
    else await db.insert(integrationConfigs).values(value);
    if (value.key === "events.aladhan") clearIslamicEventsCache();
    await logAudit(actorId, value.id ? "integration.updated" : "integration.created", "integrationConfig", value.id ? String(value.id) : value.key);
    return { success: true };
  },
  async updateMessageStatus(id: number, status: "new" | "read" | "archived", actorId: number) {
    const db = await requireDb(); await db.update(contactMessages).set({ status }).where(eq(contactMessages.id, id));
    await logAudit(actorId, "contact.statusUpdated", "contactMessage", String(id), status); return { success: true };
  },
  async testSmtp(profileId: number, recipient: string, actorId: number) {
    const email = z.string().email().parse(recipient); const db = await requireDb();
    const rows = await db.select().from(smtpProfiles).where(eq(smtpProfiles.id, profileId)).limit(1);
    const profile = rows[0]; if (!profile) throw new Error("SMTP profile not found.");
    // The smtp.test template is now actually used for test mail (it was
    // previously seeded but ignored). Fall back to the built-in text when
    // it is missing or disabled.
    const testTemplates = await db.select().from(emailTemplates).where(eq(emailTemplates.key, "smtp.test")).limit(1);
    const testTemplate = testTemplates[0]?.enabled ? testTemplates[0] : null;
    const values = { name: "Test", email, message: "This is a configured SMTP test message." };
    try {
      await sendWithProfile(profile, email,
        testTemplate ? interpolateTemplate(testTemplate.subject, values, false) : "SMTP test from AL-JAMEATUL QADRIYA",
        testTemplate ? interpolateTemplate(testTemplate.htmlBody, values, true) : "<p>This is a configured SMTP test message.</p>",
        testTemplate ? interpolateTemplate(testTemplate.plainTextBody, values, false) : "This is a configured SMTP test message.");
      await db.update(smtpProfiles).set({ connectionStatus: "verified", lastTestedAt: new Date(), lastTestMessage: "Test email sent." }).where(eq(smtpProfiles.id, profileId));
      await logAudit(actorId, "smtp.tested", "smtpProfile", String(profileId), `Successful test delivered to ${email}.`);
      return { success: true, message: "Test email was sent." };
    } catch (error) {
      const message = safeErrorMessage(error);
      await db.update(smtpProfiles).set({ connectionStatus: "failed", lastTestedAt: new Date(), lastTestMessage: message }).where(eq(smtpProfiles.id, profileId));
      await logAudit(actorId, "smtp.testFailed", "smtpProfile", String(profileId), message);
      throw new Error(`SMTP test failed: ${message}`);
    }
  },
  async remove(entity: z.infer<typeof adminEntity>, id: number, actorId: number) {
    const db = await requireDb(); const validId = z.number().int().positive().parse(id);
    switch (entity) {
      case "content": await db.delete(contentBlocks).where(eq(contentBlocks.id, validId)); break;
      case "navigation": await db.delete(navigationItems).where(eq(navigationItems.id, validId)); break;
      case "galleryCategory": {
        const usage = await db.select({ count: sql<number>`count(*)` }).from(galleryImages).where(eq(galleryImages.categoryId, validId));
        if (Number(usage[0]?.count ?? 0) > 0) throw new Error("Move or remove the images in this category before deleting it.");
        await db.delete(galleryCategories).where(eq(galleryCategories.id, validId));
        break;
      }
      case "galleryImage": await db.delete(galleryImages).where(eq(galleryImages.id, validId)); break;
      case "teacher": await db.delete(teachers).where(eq(teachers.id, validId)); break;
      case "event": await db.delete(events).where(eq(events.id, validId)); break;
      case "message": await db.delete(contactMessages).where(eq(contactMessages.id, validId)); break;
      case "smtp": await db.delete(smtpProfiles).where(eq(smtpProfiles.id, validId)); break;
      case "recipient": await db.delete(notificationRecipients).where(eq(notificationRecipients.id, validId)); break;
      case "emailTemplate": await db.delete(emailTemplates).where(eq(emailTemplates.id, validId)); break;
      case "integration": await db.delete(integrationConfigs).where(eq(integrationConfigs.id, validId)); break;
      case "announcement": await db.delete(announcements).where(eq(announcements.id, validId)); break;
      case "user": throw new Error("Delete users from the Users section, which guards the last administrator account.");
      case "audit": throw new Error("Audit records are read-only.");
      case "donation": throw new Error("Donation records cannot be deleted through the CMS.");
    }
    await logAudit(actorId, "entity.deleted", entity, String(validId)); return { success: true };
  },
  async saveAnnouncement(input: z.infer<typeof announcementInput>, actorId: number) {
    const value = announcementInput.parse(input); const db = await requireDb();
    if (value.targetRoutes) {
      try {
        const routes = JSON.parse(value.targetRoutes);
        if (!Array.isArray(routes) || !routes.every(route => typeof route === "string" && route.startsWith("/"))) throw new Error();
      } catch { throw new Error("Target routes must be a JSON array of paths starting with /."); }
    }
    if (value.startsAt && value.endsAt && value.endsAt < value.startsAt) throw new Error("End date must be after start date.");
    if (value.id) await db.update(announcements).set(value).where(eq(announcements.id, value.id));
    else await db.insert(announcements).values(value);
    await logAudit(actorId, value.id ? "announcement.updated" : "announcement.created", "announcement", value.id ? String(value.id) : value.titleEn);
    return { success: true };
  },
  async setMaintenance(input: z.infer<typeof maintenanceInput>, actorId: number) {
    const value = maintenanceInput.parse(input); const db = await requireDb();
    const data = JSON.stringify({ enabled: value.enabled, message: value.message ?? "" });
    const existing = await db.select({ id: contentBlocks.id }).from(contentBlocks).where(eq(contentBlocks.key, "site.maintenance")).limit(1);
    if (existing[0]) await db.update(contentBlocks).set({ data }).where(eq(contentBlocks.id, existing[0].id));
    else await db.insert(contentBlocks).values({ key: "site.maintenance", group: "site", titleEn: "Maintenance mode", data, published: true });
    await logAudit(actorId, "maintenance.updated", "siteSettings", "site.maintenance", value.enabled ? "enabled" : "disabled");
    return { success: true, maintenance: { enabled: value.enabled, message: value.message ?? "" } };
  },
  async getMaintenance() {
    return getMaintenance();
  },
  async updateUserRole(input: z.infer<typeof userRoleInput>, actorId: number) {
    const value = userRoleInput.parse(input); const db = await requireDb();
    await db.update(users).set({ role: value.role }).where(eq(users.id, value.id));
    await logAudit(actorId, "user.roleUpdated", "user", String(value.id), value.role);
    return { success: true };
  },
  async deleteUser(id: number, actorId: number) {
    const validId = z.number().int().positive().parse(id); const db = await requireDb();
    const rows = await db.select().from(users).where(eq(users.id, validId)).limit(1);
    if (!rows[0]) throw new Error("User not found.");
    if (rows[0].role === "admin") {
      const admins = await db.select({ count: sql<number>`count(*)` }).from(users).where(eq(users.role, "admin"));
      if (Number(admins[0]?.count ?? 0) <= 1) throw new Error("Cannot delete the last administrator account. The env admin account remains available for sign-in.");
    }
    await db.delete(users).where(eq(users.id, validId));
    await logAudit(actorId, "user.deleted", "user", String(validId));
    return { success: true };
  },
  async diagnostics() {
    const db = await getDb();
    const started = Date.now();
    let dbLatencyMs: number | null = null;
    try { if (db) { await db.execute(sql`select 1`); dbLatencyMs = Date.now() - started; } } catch { dbLatencyMs = null; }
    const profiles = db ? await db.select({ enabled: smtpProfiles.enabled }).from(smtpProfiles).catch(() => []) : [];
    let dbTablesOk = false;
    let dbTablesError: string | null = null;
    if (db) {
      try { await db.select({ id: contentBlocks.id }).from(contentBlocks).limit(1); dbTablesOk = true; }
      catch (error) { dbTablesError = String((error as Error).message ?? error).split("\n")[0].slice(0, 200).replace(/postgres(?:ql)?:\/\/\S+/gi, "[database url]"); }
    }
    let maintenance: { enabled: boolean; message: string } = { enabled: false, message: "" };
    try { maintenance = await getMaintenance(); } catch { maintenance = { enabled: false, message: "" }; }
    return {
      buildTag: BUILD_TAG,
      dbConnected: Boolean(db),
      dbLatencyMs,
      dbTablesOk,
      dbTablesError,
      migrationFolder: "drizzle/postgres",
      envSet: {
        DATABASE_URL: Boolean(process.env.DATABASE_URL),
        POSTGRES_DATABASE_URL: Boolean(process.env.POSTGRES_DATABASE_URL),
        PUBLIC_SITE_URL: Boolean(ENV.publicSiteUrl),
        ADMIN_EMAIL: Boolean(ENV.adminEmail),
        ADMIN_PASSWORD: Boolean(ENV.adminPassword),
        ADMIN_SESSION_SECRET: Boolean(ENV.adminSessionSecret),
        SMTP_ENCRYPTION_KEY: Boolean(ENV.smtpEncryptionKey),
      },
      publicOriginConfigured: Boolean(ENV.publicSiteUrl),
      smtpConfigured: profiles.some(profile => profile.enabled),
      storageMode: "local",
      maintenance,
    };
  },
  // Admin alerts: internal notifications belong here in the dashboard,
  // never on public pages (production site rule, 2026-12-20).
  async alerts() {
    type Alert = { severity: "warning" | "info"; title: string; detail: string; href: string | null };
    const alerts: Alert[] = [];
    const db = await getDb();
    if (!db) {
      return { alerts: [{ severity: "warning" as const, title: "Database unavailable", detail: "The CMS database could not be reached.", href: "/admin/diagnostics" }] };
    }
    try {
      const maintenance = await getMaintenance();
      if (maintenance.enabled) alerts.push({ severity: "warning", title: "Maintenance mode is ON", detail: "Visitors currently see the maintenance notice instead of the website.", href: "/admin/maintenance" });
    } catch { /* maintenance check is best-effort */ }
    const integrations = await db.select().from(integrationConfigs).catch(() => []);
    for (const integration of integrations) {
      if (integration.status === "blocked") {
        alerts.push({ severity: "info", title: `${integration.provider} integration is blocked`, detail: integration.note || "This integration is intentionally unconfigured.", href: "/admin/donations" });
      }
    }
    if (!imagekitConfigured()) {
      alerts.push({ severity: "warning", title: "ImageKit CDN is not configured", detail: "Images are served from local files. Add the IMAGEKIT_* values to the server .env to enable the CDN.", href: "/admin/gallery" });
    }
    const images = await db.select({ url: galleryImages.url }).from(galleryImages).catch(() => []);
    const localImages = images.filter(image => image.url.startsWith("/assets/") || image.url.startsWith("/uploads/")).length;
    if (localImages > 0) {
      alerts.push({ severity: "info", title: `${localImages} gallery image(s) not on the CDN`, detail: "Run “Sync images to CDN” in Gallery to move them to ImageKit.", href: "/admin/gallery" });
    }
    const profiles = await db.select({ enabled: smtpProfiles.enabled }).from(smtpProfiles).catch(() => []);
    if (!profiles.some(profile => profile.enabled)) {
      alerts.push({ severity: "warning", title: "Email (SMTP) is not configured", detail: "Contact-form messages are stored in the dashboard, but no email notification is sent.", href: "/admin/email" });
    }
    const faculty = await db.select({ nameEn: teachers.nameEn }).from(teachers).catch(() => []);
    const nameCounts = new Map<string, number>();
    for (const teacher of faculty) nameCounts.set(teacher.nameEn, (nameCounts.get(teacher.nameEn) ?? 0) + 1);
    for (const [name, count] of nameCounts) {
      if (count > 1) alerts.push({ severity: "warning", title: `Duplicate teacher record: ${name}`, detail: `${count} records share this name. Delete the duplicate (usually the one without a photo) in Teachers.`, href: "/admin/teachers" });
    }
    const contact = await db.select({ data: contentBlocks.data }).from(contentBlocks).where(eq(contentBlocks.key, "contact.details")).limit(1).catch(() => []);
    if (contact[0]) {
      let contactData: Record<string, unknown> = {};
      try { contactData = contact[0].data ? JSON.parse(contact[0].data) as Record<string, unknown> : {}; } catch { contactData = {}; }
      const missing = ["phone", "whatsapp", "mapUrl"].filter(key => !contactData[key]);
      if (missing.length) alerts.push({ severity: "info", title: "Contact details incomplete", detail: `The public contact page is missing: ${missing.join(", ")}. Add them in Website content (contact.details).`, href: "/admin/content" });
    }
    return { alerts };
  },
};
