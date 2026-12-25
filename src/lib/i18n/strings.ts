/**
 * Lightweight bilingual strings for core UI chrome.
 *
 * This is not a full i18n framework: it covers navigation, page headers and a
 * handful of primary controls so Arabic users get an Arabic shell while the
 * document content and long-form product copy stay in their source language.
 * The active language follows the existing direction preference (RTL = Arabic).
 */

export type Lang = "en" | "ar";

export const STRINGS = {
  en: {
    "nav.os": "Document workspace",
    "nav.tools": "All tools",
    "nav.cv": "CV & career",
    "nav.guides": "CV guides",
    "nav.chat": "AI chat",
    "nav.library": "My documents",
    "nav.automations": "Automations",
    "nav.pricing": "Pricing",
    "nav.open": "Open a document",
    "footer.product": "Product",
    "footer.cv": "CV & career",
    "footer.account": "Account",
    "account.signIn": "Sign in",
    "account.signUp": "Create account",
    "account.privacy": "Privacy",
    "footer.tagline":
      "Document intelligence for people who work with documents every day. Convert, OCR, analyse and ask questions with evidence.",
    "footer.note":
      "Files are processed for your request only and are not used to train models. Electronic signatures and legally recognised digital signatures are not interchangeable.",
    "home.badge": "Document intelligence, not just conversion",
    "home.titleLead": "Read, understand and transform",
    "home.titleAccent": "any document",
    "home.description":
      "DOCNYX converts PDFs, OCRs scanned pages, extracts structured data and answers questions with page-level citations — with first-class Arabic and English support.",
    "home.ctaTools": "Explore all tools",
    "home.ctaChat": "Ask your document",
    "home.noSignup": "No sign-up required",
    "home.noTraining": "Files never used for training",
    "home.instant": "Instant processing",
    "home.tryNow": "Try it now",
    "home.popular": "Popular document tools",
    "home.popularDesc": "Every tool is a working app, not an article about one.",
    "home.allTools": "All tools",
    "home.lifecycle": "Built for the whole document lifecycle",
    "home.lifecycleDesc": "Conversion is the entry point. The intelligence layer is where DOCNYX earns its keep.",
    "tools.title": "All document tools",
    "tools.description":
      "Working tools for converting, digitising, analysing and comparing documents. Pick a tool, drop a file, download the result.",
    "tools.aiRequired": "AI provider required",
    "guides.title": "CV guides by country",
    "guides.description":
      "Practical guidance for writing a CV that fits a specific job market: structure, photo and personal-detail conventions, paper size, length, ATS tips and common mistakes.",
    "os.title": "One workspace, every document",
    "os.description":
      "Drop a file once. The workspace extracts the text, works out what the document is, pulls out fields and suggests what to do next. You approve each step, and results stay in one place — no re-uploading between tools.",
    "cv.title": "CV and career",
    "cv.description":
      "Everything needed to write an honest, well-structured CV and check it against a real job description. Suggestions are always labelled as suggestions, and nothing is ever invented on your behalf.",
    "cv.builder": "CV builder",
    "cv.templates": "Templates",
    "cv.importLink": "Import a CV",
    "cv.jobMatch": "Job matcher",
    "cv.coverLetter": "Cover letters",
    "cv.start": "Start building",
    "cv.import": "Import a CV",
    "cv.guidesHeading": "CV guides by country",
    "cv.guidesDesc":
      "Local conventions for photo, personal details, paper size, length and ATS screening — with a free template for each market.",
    "cv.allGuides": "All guides",
    "builder.title": "CV builder",
    "builder.description":
      "Write your CV once, keep every version, and export it as PDF or Word. Nothing is sent to an AI provider unless you explicitly ask for it.",
    "billing.title": "Billing",
    "billing.currentPlan": "Current plan",
    "billing.usage": "Usage this month",
    "billing.invoices": "Invoices",
    "billing.noInvoices": "No invoices yet.",
    "billing.upgrade": "Upgrade",
    "billing.downgrade": "Downgrade",
    "billing.cancel": "Cancel plan",
    "billing.testMode": "Test mode — no real charges are made.",
    "billing.free": "Free",
  },
  ar: {
    "nav.os": "مساحة المستندات",
    "nav.tools": "كل الأدوات",
    "nav.cv": "السيرة الذاتية والمسار المهني",
    "nav.guides": "أدلة السيرة الذاتية",
    "nav.chat": "الدردشة مع المستند",
    "nav.library": "مستنداتي",
    "nav.automations": "الأتمتة",
    "nav.pricing": "الأسعار",
    "nav.open": "افتح مستندًا",
    "footer.product": "المنتج",
    "footer.cv": "السيرة الذاتية والمسار المهني",
    "footer.account": "الحساب",
    "account.signIn": "تسجيل الدخول",
    "account.signUp": "إنشاء حساب",
    "account.privacy": "الخصوصية",
    "footer.tagline": "ذكاء المستندات لمن يتعاملون معها يوميًا. حوّل، واستخرج النصوص، وحلّل، واسأل مع الأدلة.",
    "footer.note":
      "تُعالج الملفات لطلبك فقط ولا تُستخدم لتدريب النماذج. التوقيع الإلكتروني والتوقيع الرقمي المعترف به قانونيًا ليسا متبادلين.",
    "home.badge": "ذكاء المستندات، لا مجرد تحويل",
    "home.titleLead": "اقرأ وافهم وحوّل",
    "home.titleAccent": "أي مستند",
    "home.description":
      "يحوّل DOCNYX ملفات PDF، ويستخرج النصوص من الصفحات الممسوحة، ويستخرج البيانات المنظمة، ويجيب عن الأسئلة بمراجع على مستوى الصفحة — مع دعم كامل للعربية والإنجليزية.",
    "home.ctaTools": "استكشف كل الأدوات",
    "home.ctaChat": "اسأل مستندك",
    "home.noSignup": "لا حاجة للتسجيل",
    "home.noTraining": "الملفات لا تُستخدم للتدريب",
    "home.instant": "معالجة فورية",
    "home.tryNow": "جرّبه الآن",
    "home.popular": "أدوات المستندات الشائعة",
    "home.popularDesc": "كل أداة تطبيق يعمل فعليًا، وليست مقالًا عنها.",
    "home.allTools": "كل الأدوات",
    "home.lifecycle": "مصمّم لدورة حياة المستند كاملة",
    "home.lifecycleDesc": "التحويل نقطة البداية، وطبقة الذكاء هي ما يميّز DOCNYX.",
    "tools.title": "كل أدوات المستندات",
    "tools.description": "أدوات تعمل فعليًا للتحويل والرقمنة والتحليل والمقارنة. اختر أداة، وأسقط ملفًا، ونزّل النتيجة.",
    "tools.aiRequired": "يلزم مزوّد ذكاء اصطناعي",
    "guides.title": "أدلة السيرة الذاتية حسب الدولة",
    "guides.description":
      "إرشادات عملية لكتابة سيرة ذاتية تناسب سوقًا معينًا: البنية، والصورة والبيانات الشخصية، ومقاس الورق، والطول، ونصائح أنظمة التتبع، وأخطاء شائعة.",
    "os.title": "مساحة عمل واحدة لكل مستند",
    "os.description":
      "أسقط الملف مرة واحدة: تستخرج المساحة النص، وتحدد نوع المستند، وتستخرج الحقول، وتقترح الخطوة التالية. أنت توافق على كل خطوة، وتبقى النتائج في مكان واحد.",
    "cv.title": "السيرة الذاتية والمسار المهني",
    "cv.description":
      "كل ما تحتاجه لكتابة سيرة ذاتية صادقة ومنظمة، ومراجعتها مقابل وصف وظيفة حقيقي. الاقتراحات تُوسم دائمًا كاقتراحات، ولا يُختلق شيء نيابة عنك.",
    "cv.builder": "منشئ السيرة الذاتية",
    "cv.templates": "القوالب",
    "cv.importLink": "استيراد سيرة ذاتية",
    "cv.jobMatch": "مطابقة الوظيفة",
    "cv.coverLetter": "خطابات التقديم",
    "cv.start": "ابدأ الإنشاء",
    "cv.import": "استيراد سيرة ذاتية",
    "cv.guidesHeading": "أدلة السيرة الذاتية حسب الدولة",
    "cv.guidesDesc": "الأعراف المحلية للصورة والبيانات الشخصية ومقاس الورق والطول وأنظمة التتبع — مع قالب مجاني لكل سوق.",
    "cv.allGuides": "كل الأدلة",
    "builder.title": "منشئ السيرة الذاتية",
    "builder.description":
      "اكتب سيرتك مرة واحدة، واحفظ كل نسخة، وصدّرها PDF أو Word. لا يُرسل شيء إلى مزوّد ذكاء اصطناعي إلا إذا طلبته صراحة.",
    "billing.title": "الفوترة",
    "billing.currentPlan": "الخطة الحالية",
    "billing.usage": "الاستخدام هذا الشهر",
    "billing.invoices": "الفواتير",
    "billing.noInvoices": "لا توجد فواتير بعد.",
    "billing.upgrade": "الترقية",
    "billing.downgrade": "التخفيض",
    "billing.cancel": "إلغاء الخطة",
    "billing.testMode": "وضع الاختبار — لا تُفرض أي رسوم حقيقية.",
    "billing.free": "مجاني",
  },
} as const;

export type StringKey = keyof (typeof STRINGS)["en"];

export function t(lang: Lang, key: StringKey): string {
  return STRINGS[lang][key] ?? STRINGS.en[key];
}

export function langFromDirection(direction: "ltr" | "rtl"): Lang {
  return direction === "rtl" ? "ar" : "en";
}
