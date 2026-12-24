/**
 * Market CV guides.
 *
 * Every guide is built from the country pack (photo/personal/paper conventions)
 * and country template (length, ATS note) that the builder actually uses, plus
 * curated market prose. No statistics, salary figures, hiring rates or legal
 * claims are stored here: the pages are guidance, not law.
 */

import { CONVENTION_LABELS, getCountryPack, paperLabel } from "@/lib/cv/countries";
import { getCountryTemplate } from "@/lib/cv/country-templates";
import { PERSONAL_FIELD_LABELS, PERSONAL_FIELD_ORDER } from "@/lib/cv/model";

export type GuideSection = { heading: string; paragraphs: string[]; bullets?: string[] };

export type GuideFaq = { q: string; a: string };

export type CvGuide = {
  slug: string;
  code: string;
  name: string;
  region: string;
  title: string;
  description: string;
  intro: string;
  market: string;
  sections: GuideSection[];
  faqs: GuideFaq[];
  toolSlugs: string[];
  updated: string;
  arabic?: {
    title: string;
    description: string;
    intro: string;
    sections: GuideSection[];
    faqs: GuideFaq[];
  };
};

type GuideSeed = {
  code: string;
  slug: string;
  name?: string;
  title: string;
  description: string;
  intro: string;
  market: string;
  atsExtra: string[];
  mistakes: string[];
  toolSlugs: string[];
  arabic?: CvGuide["arabic"];
};

const UPDATED = "2026-12-01";

function photoRule(code: string): GuideSection {
  const pack = getCountryPack(code);
  switch (pack.photo) {
    case "avoid":
      return {
        heading: "Photo and personal details",
        paragraphs: [
          "A photo is usually left out for this market, and personal details beyond contact information are generally not expected. Leaving both out keeps the CV focused on evidence and avoids questions an employer should not be asking.",
        ],
      };
    case "common":
      return {
        heading: "Photo and personal details",
        paragraphs: [
          "A photo is conventional in this market but remains optional. Include one only if you are comfortable and the employer's application instructions do not discourage it. Personal details such as nationality, date of birth or visa status are often shown when they affect work authorisation; keep each one clearly labelled and remove anything you would rather not share.",
        ],
      };
    default:
      return {
        heading: "Photo and personal details",
        paragraphs: [
          "A photo is sometimes included but is not required. Personal details beyond contact information are usually left out. If you include a photo, use a plain headshot; if you omit it, the CV is not weakened.",
        ],
      };
  }
}

function personalDetailLabels(code: string): string {
  const template = getCountryTemplate(code);
  const fields = PERSONAL_FIELD_ORDER.filter((field) => template.personalFields.includes(field));
  return fields.map((field) => PERSONAL_FIELD_LABELS[field]).join(", ");
}

function defineGuide(seed: GuideSeed): CvGuide {
  const pack = getCountryPack(seed.code);
  const template = getCountryTemplate(seed.code);
  const name = seed.name ?? pack.name;
  const photo = photoRule(seed.code);
  const personal = personalDetailLabels(seed.code);

  const sections: GuideSection[] = [
    {
      heading: `How a ${name} CV is usually structured`,
      paragraphs: [
        seed.market,
        `Start with contact details and a short summary aimed at the role, then list experience in reverse-chronological order. Education, skills and languages follow. The template for ${name} uses ${paperLabel(template.paper)} paper and ${template.sectionOrder.length} sections in a familiar order, so a recruiter can scan it quickly.`,
      ],
      bullets: [
        `Paper: ${paperLabel(template.paper)}.`,
        `Length: ${template.lengthGuidance}`,
        personal ? `Personal details the template can show: ${personal}.` : "Personal details: usually none beyond contact information.",
      ],
    },
    photo,
    {
      heading: "Evidence, language and formatting",
      paragraphs: [
        "Write achievement bullets that state what you did, the scale you did it at and the result. Use the same language as the job posting where you can, and name tools and qualifications exactly as the employer writes them. Keep dates as month and year, and use a single-column, selectable-text layout for online applications.",
        pack.notes.join(" "),
      ],
      bullets: [
        template.atsNote,
        "Keep contact details, dates and headings as real text, not images.",
        seed.atsExtra.join(" "),
      ],
    },
    {
      heading: "Common mistakes to avoid",
      paragraphs: [
        "Most rejections at this stage are avoidable presentation problems rather than a lack of experience. Fix these before you send the file.",
      ],
      bullets: seed.mistakes,
    },
  ];

  const faqs: GuideFaq[] = [
    {
      q: `What paper size should a ${name} CV use?`,
      a: `${name} CVs in this template use ${paperLabel(template.paper)}. If you apply through an online form, PDF at that size is the safest choice.`,
    },
    {
      q: `Should a ${name} CV include a photo?`,
      a:
        pack.photo === "avoid"
          ? "Usually no. A photo is generally omitted in this market and the template leaves it out by default."
          : pack.photo === "common"
            ? "A photo is customary but optional. Include one only if you are comfortable; the template lets you switch it off."
            : "A photo is optional. Include one only if the employer expects it and you are comfortable doing so.",
    },
    {
      q: "Do I need a separate Arabic CV?",
      a:
        seed.code === "SA" || seed.code === "AE" || seed.code === "QA" || seed.code === "KW" || seed.code === "OM" || seed.code === "BH" || seed.code === "EG"
          ? "For Arabic-language postings, an Arabic version is often useful. Keep one master CV in each language rather than mixing scripts in a single file."
          : "Only if the employer asks for one or the posting is in Arabic. A clean single-language CV is easier to screen.",
    },
    {
      q: "What is the safest ATS format?",
      a: `${template.atsNote} Prefer a single-column layout, standard headings and selectable text; download as PDF unless the employer asks for Word.`,
    },
  ];

  return {
    slug: seed.slug,
    code: seed.code,
    name: name,
    region: pack.region,
    title: seed.title,
    description: seed.description,
    intro: seed.intro,
    market: seed.market,
    sections,
    faqs,
    toolSlugs: seed.toolSlugs,
    updated: UPDATED,
    arabic: seed.arabic,
  };
}

const PHOTO_LABEL = (code: string) => CONVENTION_LABELS[getCountryPack(code).photo];

export const CV_GUIDES: CvGuide[] = [
  defineGuide({
    code: "SA",
    slug: "saudi-arabia",
    title: "How to Write a CV for Saudi Arabia (2026 Guide)",
    description:
      "A practical guide to Saudi CVs: A4 format, photo and personal details, iqama/visa wording, length, ATS tips and common mistakes, with a free editable template.",
    intro:
      "Saudi employers usually read the CV quickly and weigh work authorisation early. A clear, well-structured A4 document with an optional photo and honest visa wording works better than a decorative layout.",
    market:
      "Saudi CVs commonly open with contact details, nationality and visa status, followed by a short summary and reverse-chronological experience. Arabic and English versions are often useful; keep each version consistent and free of mixed-script headings.",
    atsExtra: [
      "If you are not a Saudi national, state your iqama or transferable-visa status as text when the posting asks for it.",
      "Mirror the job title used in the posting, in the same language as the posting.",
    ],
    mistakes: [
      "Hiding or vaguing up visa status when the employer has asked for it.",
      "Mixing Arabic and English in one heading or sentence so neither reads cleanly.",
      "Using a decorative multi-column layout that breaks when a recruiter copies text.",
      "Listing duties instead of results, scale and tools.",
      "Sending a photo-heavy file where the application form expects selectable text.",
    ],
    toolSlugs: ["pdf-to-word", "ocr-pdf", "pdf-to-text"],
    arabic: {
      title: "كيف تكتب سيرة ذاتية للسعودية (دليل 2026)",
      description:
        "دليل عملي للسيرة الذاتية في السعودية: ورق A4، الصورة والبيانات الشخصية، ذكر الإقامة أو نقل الكفالة، الطول المناسب، نصائح أنظمة التتبع، وأخطاء شائعة، مع قالب مجاني قابل للتعديل.",
      intro:
        "يقرأ مسؤولو التوظيف في السعودية السيرة الذاتية بسرعة، ويهتمون مبكرًا بوضع الإقامة أو التأشيرة. مستند واضح على ورق A4، بصورة اختيارية وبيانات صادقة، أنفع من تصميم مزخرف.",
      sections: [
        {
          heading: "البنية المعتادة",
          paragraphs: [
            "تبدأ السيرة عادة ببيانات الاتصال ثم الجنسية ووضع الإقامة، يليها ملخص قصير موجه للوظيفة، ثم الخبرات بالترتيب الزمني العكسي، فالتعليم والمهارات واللغات.",
            "من المفيد تجهيز نسخة عربية ونسخة إنجليزية، مع الحفاظ على اتساق كل نسخة وعدم خلط اللغتين داخل العنوان نفسه.",
          ],
          bullets: ["الورق: A4.", "الطول: صفحة إلى صفحتان مع ذكر وضع التأشيرة عند الحاجة."],
        },
        {
          heading: "الصورة والبيانات الشخصية",
          paragraphs: [
            "الصورة شائعة في السوق السعودي لكنها اختيارية. أضفها فقط إذا كنت مرتاحًا لذلك. تُذكر الجنسية ووضع الإقامة عندما يؤثران في أهلية العمل، ويجب أن تكون كل معلومة صحيحة وموسومة بوضوح.",
          ],
        },
        {
          heading: "نصائح الأنظمة والكلمات المفتاحية",
          paragraphs: [
            "استخدم عناوين قياسية ونصًا قابلًا للتحديد، وطابق مسمى الوظيفة كما ورد في الإعلان. اذكر أدوات العمل والمؤهلات بالاسم الرسمي.",
            "إذا كنت غير سعودي، اكتب وضع الإقامة أو قابلية نقل الكفالة كنص عندما يطلبه الإعلان، ولا تخفِ معلومة طلبها صاحب العمل.",
          ],
        },
        {
          heading: "أخطاء شائعة",
          paragraphs: ["معظم حالات الرفض في هذه المرحلة سببها العرض لا الخبرة. أصلح هذه النقاط قبل الإرسال."],
          bullets: [
            "إخفاء وضع الإقامة عند طلبه.",
            "خلط العربية والإنجليزية في العنوان أو الجملة.",
            "استخدام تصميم متعدد الأعمدة يتشوه عند نسخ النص.",
            "سرد المهام بدل النتائج والأرقام والأدوات.",
          ],
        },
      ],
      faqs: [
        { q: "ما مقاس الورق المناسب؟", a: "A4 هو المعتاد في السوق السعودي، ويوفره القالب تلقائيًا." },
        {
          q: "هل أضع صورة؟",
          a: "الصورة شائعة لكنها اختيارية. أضفها فقط إذا كنت مرتاحًا، ويمكن إيقافها من القالب.",
        },
        {
          q: "هل أحتاج نسخة عربية؟",
          a: "للإعلانات بالعربية، النسخة العربية مفيدة. جهّز نسخة رئيسية لكل لغة بدل خلط اللغتين في ملف واحد.",
        },
      ],
    },
  }),
  defineGuide({
    code: "QA",
    slug: "qatar",
    title: "How to Write a CV for Qatar (2026 Guide)",
    description:
      "Qatar CV guide: A4 format, photo and personal details, visa and sponsorship wording, length, ATS tips and mistakes, with a free editable template.",
    intro:
      "Qatar applications commonly assess nationality, visa status and transferable sponsorship early. Put the facts in plain text, then let the experience do the selling.",
    market:
      "A Qatar CV usually starts with contact details and work-authorisation status, followed by a targeted summary and recent experience. Arabic and English versions are often useful.",
    atsExtra: [
      "State your visa or sponsorship status clearly if you are not a national.",
      "If the posting names a notice period, include yours as text.",
    ],
    mistakes: [
      "Leaving sponsorship status ambiguous when the posting asks for it.",
      "Writing a long personal history instead of a targeted summary.",
      "Using images for contact details or section headings.",
      "Forgetting to state a notice period the employer requested.",
    ],
    toolSlugs: ["pdf-to-word", "ocr-pdf", "pdf-to-text"],
    arabic: {
      title: "كيف تكتب سيرة ذاتية لقطر (دليل 2026)",
      description:
        "دليل السيرة الذاتية في قطر: ورق A4، الصورة والبيانات الشخصية، وضع التأشيرة والكفالة، الطول، نصائح الأنظمة، وأخطاء شائعة، مع قالب مجاني.",
      intro:
        "تقيّم طلبات التوظيف في قطر غالبًا الجنسية ووضع التأشيرة وقابلية نقل الكفالة في مرحلة مبكرة. اكتب الحقائق بوضوح ثم اترك الخبرة تتحدث.",
      sections: [
        {
          heading: "البنية والمحتوى",
          paragraphs: [
            "ابدأ ببيانات الاتصال ووضع العمل، ثم ملخص موجّه للوظيفة وخبرات حديثة بالترتيب الزمني العكسي. النسختان العربية والإنجليزية مفيدتان.",
          ],
        },
        {
          heading: "التأشيرة والكفالة",
          paragraphs: [
            "إذا كنت غير قطري، اذكر وضع التأشيرة أو الكفالة أو قابلية النقل كنص واضح عندما يطلبه الإعلان، مع فترة الإشعار إن ذُكرت.",
          ],
        },
        {
          heading: "الصورة والبيانات",
          paragraphs: [
            "الصورة شائعة لكنها اختيارية. تُذكر الجنسية ووضع الإقامة عندما يؤثران في أهلية العمل، وتبقى كل معلومة صادقة وقابلة للإيقاف.",
          ],
        },
      ],
      faqs: [
        { q: "ما مقاس الورق؟", a: "A4 هو المعتاد، ويوفره القالب." },
        { q: "هل الصورة إلزامية؟", a: "شائعة لكنها اختيارية، ويمكن إيقافها من القالب." },
        { q: "ماذا أكتب عن التأشيرة؟", a: "اذكر وضعك الحالي وقابلية نقل الكفالة أو فترة الإشعار إن طلبها الإعلان." },
      ],
    },
  }),
  defineGuide({
    code: "AE",
    slug: "uae",
    title: "How to Write a CV for the UAE (2026 Guide)",
    description:
      "UAE CV guide: A4 format, photo and personal details, visa status and notice period, length, ATS tips and common mistakes, with a free editable template.",
    intro:
      "UAE recruiters often screen for work authorisation and notice period before reading the full history. Make those facts easy to find, then support them with measurable experience.",
    market:
      "A UAE CV usually shows contact details, nationality, visa status and notice period near the top, followed by a short summary and recent roles. Many candidates keep both English and Arabic versions.",
    atsExtra: [
      "State visa status and notice period as text when the posting asks for them.",
      "Keep the job title matched to the posting, including the emirate if the employer names it.",
    ],
    mistakes: [
      "Omitting notice period when the employer explicitly asks for it.",
      "Using a photo when the application form asks for a text-only CV.",
      "Listing every short project instead of the roles that support the target job.",
      "Leaving dates ambiguous or overlapping without explanation.",
    ],
    toolSlugs: ["pdf-to-word", "ocr-pdf", "pdf-to-text"],
    arabic: {
      title: "كيف تكتب سيرة ذاتية للإمارات (دليل 2026)",
      description:
        "دليل السيرة الذاتية في الإمارات: ورق A4، الصورة والبيانات، وضع التأشيرة وفترة الإشعار، الطول، نصائح الأنظمة، وأخطاء شائعة، مع قالب مجاني.",
      intro:
        "كثيرًا ما تتحقق فرق التوظيف في الإمارات من أهلية العمل وفترة الإشعار قبل قراءة السيرة كاملة. اجعل هذه الحقائق سهلة الوصول ثم ادعمها بخبرة قابلة للقياس.",
      sections: [
        {
          heading: "ما الذي يُقرأ أولًا",
          paragraphs: [
            "بيانات الاتصال والجنسية ووضع التأشيرة وفترة الإشعار تظهر عادة قرب الأعلى، ثم ملخص قصير وخبرات حديثة. النسختان الإنجليزية والعربية شائعتان.",
          ],
        },
        {
          heading: "الصورة والبيانات الشخصية",
          paragraphs: [
            "الصورة شائعة لكنها اختيارية. تُذكر الجنسية ووضع الإقامة عندما يؤثران في أهلية العمل، مع إمكانية إيقاف أي حقل لا ترغب في مشاركته.",
          ],
        },
        {
          heading: "الأنظمة والأخطاء",
          paragraphs: [
            "استخدم عناوين قياسية ونصًا قابلًا للتحديد، وطابق مسمى الوظيفة. من الأخطاء الشائعة إغفال فترة الإشعار أو إدراج صورة حيث يطلب النموذج نصًا فقط.",
          ],
        },
      ],
      faqs: [
        { q: "ما مقاس الورق؟", a: "A4 هو المعتاد، ويوفره القالب." },
        { q: "هل أذكر التأشيرة؟", a: "نعم عندما يؤثر وضعك في أهلية العمل أو يطلبه الإعلان، واكتبها كنص واضح." },
        { q: "هل أحتاج نسخة عربية؟", a: "مفيدة للإعلانات العربية، مع الحفاظ على نسخة واحدة متسقة لكل لغة." },
      ],
    },
  }),
  defineGuide({
    code: "KW",
    slug: "kuwait",
    title: "How to Write a CV for Kuwait (2026 Guide)",
    description:
      "Kuwait CV guide: A4 format, photo and personal details, residency and notice period, length, ATS tips and mistakes, with a free editable template.",
    intro:
      "Kuwaiti CVs commonly show residency or work-permit status and a notice period. Keep the layout simple and the facts easy to verify.",
    market:
      "A Kuwait CV usually opens with contact details and residency status, then a summary and recent experience. A photo is customary but optional; one to two pages is typical.",
    atsExtra: [
      "Mention residency or work-permit status and notice period as text.",
      "Use standard headings so a parser can map experience and education.",
    ],
    mistakes: [
      "Burying residency status at the bottom of the file.",
      "Using a graphic-heavy template that cannot be parsed.",
      "Including personal details you are not comfortable sharing.",
      "Leaving out education dates or institution names.",
    ],
    toolSlugs: ["pdf-to-word", "ocr-pdf", "pdf-to-text"],
    arabic: {
      title: "كيف تكتب سيرة ذاتية للكويت (دليل 2026)",
      description:
        "دليل السيرة الذاتية في الكويت: ورق A4، الصورة والبيانات، الإقامة وفترة الإشعار، الطول، نصائح الأنظمة، وأخطاء شائعة، مع قالب مجاني.",
      intro:
        "تُظهر السيرة الذاتية في الكويت عادة وضع الإقامة أو تصريح العمل وفترة الإشعار. حافظ على تخطيط بسيط ومعلومات يسهل التحقق منها.",
      sections: [
        {
          heading: "البنية",
          paragraphs: [
            "تبدأ ببيانات الاتصال ووضع الإقامة، ثم ملخص وخبرات حديثة. الصورة معتادة لكنها اختيارية، والطول المعتاد صفحة إلى صفحتين.",
          ],
        },
        {
          heading: "الإقامة وفترة الإشعار",
          paragraphs: [
            "اذكر وضع الإقامة أو تصريح العمل وفترة الإشعار كنص واضح، خاصة إذا طلبها الإعلان أو كانت تؤثر في بدء العمل.",
          ],
        },
        {
          heading: "الأنظمة والأخطاء",
          paragraphs: [
            "استخدم عناوين قياسية ونصًا قابلًا للتحديد. من الأخطاء الشائعة إخفاء وضع الإقامة أو استخدام قالب مصور لا يقرأه النظام.",
          ],
        },
      ],
      faqs: [
        { q: "ما مقاس الورق؟", a: "A4 هو المعتاد، ويوفره القالب." },
        { q: "هل أضع صورة؟", a: "الصورة معتادة لكنها اختيارية، ويمكن إيقافها." },
        { q: "هل أذكر الإقامة؟", a: "نعم كنص واضح عندما يؤثر وضعك في العمل أو يطلبه الإعلان." },
      ],
    },
  }),
  defineGuide({
    code: "OM",
    slug: "oman",
    title: "How to Write a CV for Oman (2026 Guide)",
    description:
      "Oman CV guide: A4 format, photo and personal details, nationality and visa status, length, ATS tips and mistakes, with a free editable template.",
    intro:
      "Omani employers often weigh nationality and visa status early, especially for expatriate roles. State the facts plainly and keep the rest of the CV focused on evidence.",
    market:
      "An Oman CV usually includes contact details, nationality and visa status, then a targeted summary and recent roles. Arabic and English versions are often useful.",
    atsExtra: [
      "State nationality and visa status clearly when they affect eligibility.",
      "Keep headings standard in whichever language you choose.",
    ],
    mistakes: [
      "Mixing languages inside one heading.",
      "Omitting visa status for an expatriate application.",
      "Using a photo where the employer asked for a text-only file.",
      "Writing long paragraphs instead of scannable bullets.",
    ],
    toolSlugs: ["pdf-to-word", "ocr-pdf", "pdf-to-text"],
    arabic: {
      title: "كيف تكتب سيرة ذاتية لعُمان (دليل 2026)",
      description:
        "دليل السيرة الذاتية في عُمان: ورق A4، الصورة والبيانات، الجنسية ووضع التأشيرة، الطول، نصائح الأنظمة، وأخطاء شائعة، مع قالب مجاني.",
      intro:
        "يهتم أصحاب العمل في عُمان غالبًا بالجنسية ووضع التأشيرة مبكرًا، خاصة للوظائف التي يشغلها وافدون. اكتب الحقائق بوضوح واجعل بقية السيرة قائمة على الأدلة.",
      sections: [
        {
          heading: "البنية",
          paragraphs: [
            "تشمل السيرة عادة بيانات الاتصال والجنسية ووضع التأشيرة، ثم ملخصًا موجّهًا وخبرات حديثة. النسختان العربية والإنجليزية مفيدتان.",
          ],
        },
        {
          heading: "الصورة والبيانات",
          paragraphs: [
            "الصورة شائعة لكنها اختيارية، وتُذكر الجنسية ووضع التأشيرة عندما تؤثر في أهلية العمل، مع إمكانية إيقاف أي حقل.",
          ],
        },
        {
          heading: "الأنظمة والأخطاء",
          paragraphs: [
            "استخدم عناوين قياسية ونصًا قابلًا للتحديد. تجنّب خلط اللغات داخل العنوان وإغفال وضع التأشيرة في طلبات الوافدين.",
          ],
        },
      ],
      faqs: [
        { q: "ما مقاس الورق؟", a: "A4 هو المعتاد، ويوفره القالب." },
        { q: "هل الصورة مطلوبة؟", a: "شائعة لكنها اختيارية، ويمكن إيقافها." },
        { q: "هل أحتاج نسخة عربية؟", a: "مفيدة للإعلانات العربية، مع الحفاظ على اتساق كل نسخة." },
      ],
    },
  }),
  defineGuide({
    code: "BH",
    slug: "bahrain",
    title: "How to Write a CV for Bahrain (2026 Guide)",
    description:
      "Bahrain CV guide: A4 format, photo and personal details, sponsorship status and notice period, length, ATS tips and mistakes, with a free editable template.",
    intro:
      "Bahraini applications often ask about sponsorship and availability. Answer those questions in the CV text, then keep the structure simple enough for screening software.",
    market:
      "A Bahrain CV commonly shows contact details, nationality, visa or sponsorship status and notice period, followed by a concise summary and recent experience.",
    atsExtra: [
      "Mention sponsorship or visa status and notice period when requested.",
      "Keep the CV to one or two pages with selectable text.",
    ],
    mistakes: [
      "Leaving sponsorship status out when the posting asks for it.",
      "Using a two-column layout with critical details in a sidebar.",
      "Including a photo by default in a text-only application.",
      "Repeating the same responsibility across several roles.",
    ],
    toolSlugs: ["pdf-to-word", "ocr-pdf", "pdf-to-text"],
    arabic: {
      title: "كيف تكتب سيرة ذاتية للبحرين (دليل 2026)",
      description:
        "دليل السيرة الذاتية في البحرين: ورق A4، الصورة والبيانات، الكفالة وفترة الإشعار، الطول، نصائح الأنظمة، وأخطاء شائعة، مع قالب مجاني.",
      intro:
        "تسأل طلبات التوظيف في البحرين غالبًا عن الكفالة والتوفر. أجب عن هذه الأسئلة داخل نص السيرة، ثم حافظ على بنية بسيطة تقرأها الأنظمة.",
      sections: [
        {
          heading: "البنية",
          paragraphs: [
            "تظهر بيانات الاتصال والجنسية ووضع التأشيرة أو الكفالة وفترة الإشعار، ثم ملخص موجز وخبرات حديثة.",
          ],
        },
        {
          heading: "الصورة والبيانات",
          paragraphs: [
            "الصورة شائعة لكنها اختيارية. تُذكر الجنسية ووضع الكفالة عندما يؤثران في العمل، مع إمكانية إيقاف أي حقل.",
          ],
        },
        {
          heading: "الأنظمة والأخطاء",
          paragraphs: [
            "حافظ على صفحة إلى صفحتين ونص قابل للتحديد. تجنّب التخطيط متعدد الأعمدة وإغفال وضع الكفالة عند طلبه.",
          ],
        },
      ],
      faqs: [
        { q: "ما مقاس الورق؟", a: "A4 هو المعتاد، ويوفره القالب." },
        { q: "هل أذكر الكفالة؟", a: "نعم عندما يطلبها الإعلان أو تؤثر في بدء العمل." },
        { q: "كم صفحة؟", a: "صفحة إلى صفحتان عادة، مع التركيز على أحدث الخبرات." },
      ],
    },
  }),
  defineGuide({
    code: "PK",
    slug: "pakistan",
    title: "How to Write a CV for Pakistan (2026 Guide)",
    description:
      "Pakistan CV guide: A4 format, photo and personal details, degree and result formatting, length, ATS tips and common mistakes, with a free editable template.",
    intro:
      "Pakistani CVs often include a photo and personal details, but the strongest files still lead with relevant skills and results. Use the conventions where they help and drop the rest.",
    market:
      "A Pakistan CV commonly starts with contact details and a short objective, then education and experience in reverse-chronological order. One to two pages is usual.",
    atsExtra: [
      "List degree, institution and result clearly; use the exact qualification names.",
      "Keep a skills section near the top for keyword screening.",
    ],
    mistakes: [
      "Listing duties without outcomes or scale.",
      "Leaving out the institution or result for a degree.",
      "Using a decorative layout that hides contact details.",
      "Including personal details the employer did not ask for.",
    ],
    toolSlugs: ["pdf-to-word", "ocr-pdf", "pdf-to-text"],
  }),
  defineGuide({
    code: "IN",
    slug: "india",
    title: "How to Write a CV for India (2026 Guide)",
    description:
      "India CV guide: A4 format, photo and personal details, skills-first structure, length, ATS tips and common mistakes, with a free editable template.",
    intro:
      "Indian hiring often screens on keywords and a clear skills section. Keep the format plain, put the most relevant skills near the top and support them with measurable experience.",
    market:
      "An India CV commonly includes a photo and personal details, a skills section near the top, then experience and education. Two pages are common for experienced candidates.",
    atsExtra: [
      "Match the job title and technical terms from the posting exactly.",
      "Keep dates and company names as text; avoid logo images.",
    ],
    mistakes: [
      "Hiding the skills section below a long personal profile.",
      "Using a photo or personal details where the employer asked for a plain CV.",
      "Writing project descriptions without your specific contribution.",
      "Leaving gaps in dates unexplained.",
    ],
    toolSlugs: ["pdf-to-word", "ocr-pdf", "pdf-to-text"],
  }),
  defineGuide({
    code: "BD",
    slug: "bangladesh",
    title: "How to Write a CV for Bangladesh (2026 Guide)",
    description:
      "Bangladesh CV guide: A4 format, photo and personal details, education and result formatting, length, ATS tips and mistakes, with a free editable template.",
    intro:
      "Bangladeshi CVs often show a photo, date of birth and nationality. Keep those conventional details tidy, then make education and results easy to verify.",
    market:
      "A Bangladesh CV usually opens with contact details and a short objective, followed by education and experience. One to two pages is usual.",
    atsExtra: [
      "List your degree, institution and result clearly.",
      "Use standard headings so screening software maps each section.",
    ],
    mistakes: [
      "Omitting the institution or result for a degree.",
      "Using a long personal statement instead of a targeted summary.",
      "Burying relevant experience below unrelated education.",
      "Sending an image-based CV that cannot be parsed.",
    ],
    toolSlugs: ["pdf-to-word", "ocr-pdf", "pdf-to-text"],
  }),
  defineGuide({
    code: "NP",
    slug: "nepal",
    title: "How to Write a CV for Nepal (2026 Guide)",
    description:
      "Nepal CV guide: A4 format, photo and personal details, qualification formatting, length, ATS tips and mistakes, with a free editable template.",
    intro:
      "Nepali CVs commonly include a photo and personal details. The file still needs a clear structure and verifiable qualifications, especially for international employers.",
    market:
      "A Nepal CV usually starts with contact details, then a summary, experience and education. One to two pages is usual; list qualifications clearly.",
    atsExtra: [
      "Keep qualification names and institutions exactly as awarded.",
      "Use selectable text and standard headings for online applications.",
    ],
    mistakes: [
      "Leaving out dates for education or experience.",
      "Using a photo by default for an international text-only application.",
      "Writing vague duties instead of results.",
      "Mixing several fonts and sizes that break the reading order.",
    ],
    toolSlugs: ["pdf-to-word", "ocr-pdf", "pdf-to-text"],
  }),
  defineGuide({
    code: "LK",
    slug: "sri-lanka",
    title: "How to Write a CV for Sri Lanka (2026 Guide)",
    description:
      "Sri Lanka CV guide: A4 format, photo and personal details, referees, length, ATS tips and mistakes, with a free editable template.",
    intro:
      "Sri Lankan CVs often run to two pages and include referees or a note that they are available on request. Keep the layout simple and the evidence specific.",
    market:
      "A Sri Lanka CV commonly shows contact details, a summary, experience, education and referees. Two pages are common for experienced candidates.",
    atsExtra: [
      "Include referees as text or state they are available on request.",
      "Use standard headings and keep dates unambiguous.",
    ],
    mistakes: [
      "Including referee contact details without their permission.",
      "Letting the CV run long with unrelated early roles.",
      "Using a graphic-heavy layout for an online form.",
      "Leaving out the specific tools or systems you used.",
    ],
    toolSlugs: ["pdf-to-word", "ocr-pdf", "pdf-to-text"],
  }),
  defineGuide({
    code: "GB",
    slug: "uk",
    title: "How to Write a CV for the UK (2026 Guide)",
    description:
      "UK CV guide: A4, no photo, personal statement, two-page norm, ATS tips and common mistakes, with a free editable template.",
    intro:
      "UK CVs are usually two pages, omit a photo and personal details, and open with a short personal statement. Keep the tone factual and the evidence specific.",
    market:
      "A UK CV usually opens with contact details and a personal statement, then experience, education and skills. Two pages are normal; a photo and personal details are usually left out.",
    atsExtra: [
      "Use a short personal statement above your experience.",
      "Keep the layout single-column with selectable text.",
    ],
    mistakes: [
      "Including a photo or date of birth by default.",
      "Writing a long cover-letter-style profile instead of a CV summary.",
      "Using a two-column layout with key skills in a sidebar.",
      "Leaving employment gaps unexplained where the posting asks about them.",
    ],
    toolSlugs: ["pdf-to-word", "ocr-pdf", "pdf-to-text"],
  }),
  defineGuide({
    code: "DE",
    slug: "germany",
    title: "How to Write a CV for Germany (2026 Guide)",
    description:
      "Germany CV guide: Lebenslauf structure, photo and personal details, language levels, length, ATS tips and mistakes, with a free editable template.",
    intro:
      "German applications often follow a Lebenslauf structure and expect factual, well-labelled details. A photo is conventional but optional; language levels should be explicit.",
    market:
      "A German CV usually lists personal details, experience, education and skills in a clear table-like order. Keep the structure simple and label language proficiency with CEFR levels where relevant.",
    atsExtra: [
      "Add language levels such as B2 or C1 where the posting asks for them.",
      "Include the job title in German as well as English when the posting is German.",
    ],
    mistakes: [
      "Including a photo because it is conventional, without checking comfort or instructions.",
      "Leaving language proficiency vague instead of using CEFR levels.",
      "Using a graphics-heavy layout that hides dates or employers.",
      "Omitting relevant certifications or their issuing body.",
    ],
    toolSlugs: ["pdf-to-word", "ocr-pdf", "pdf-to-text"],
  }),
  defineGuide({
    code: "FR",
    slug: "france",
    title: "How to Write a CV for France (2026 Guide)",
    description:
      "France CV guide: A4, optional photo, one-page norm early on, French headings, ATS tips and mistakes, with a free editable template.",
    intro:
      "French CVs are often one page early in a career, with a short headline naming the target role. A photo is optional and personal details beyond contact information are usually left out.",
    market:
      "A French CV usually opens with a headline and short profile, then experience, education and languages. One page is common early in a career.",
    atsExtra: [
      "Add a short headline that names the target role.",
      "Use French section headings when applying to a French-language posting.",
    ],
    mistakes: [
      "Writing a long profile instead of a concise headline.",
      "Including personal details the employer did not ask for.",
      "Using a photo when the application form expects a plain file.",
      "Leaving out language levels when the role requires them.",
    ],
    toolSlugs: ["pdf-to-word", "ocr-pdf", "pdf-to-text"],
  }),
  defineGuide({
    code: "PH",
    slug: "philippines",
    title: "How to Write a CV for the Philippines (2026 Guide)",
    description:
      "Philippines CV guide: A4 format, photo and personal details, objective, length, ATS tips and mistakes, with a free editable template.",
    intro:
      "Philippine resumes commonly include a photo, personal details and a short objective. Keep those conventions tidy and make the achievements easy to scan.",
    market:
      "A Philippine resume usually opens with contact details and a short objective, then experience, education and skills. One to two pages is usual.",
    atsExtra: [
      "Use standard headings and a single column for online applications.",
      "Name the tools and systems you used in each role.",
    ],
    mistakes: [
      "Using a long objective instead of a targeted summary.",
      "Including personal details the employer did not request.",
      "Listing duties without results.",
      "Using an image-based layout that cannot be parsed.",
    ],
    toolSlugs: ["pdf-to-word", "ocr-pdf", "pdf-to-text"],
  }),
  defineGuide({
    code: "EG",
    slug: "egypt",
    title: "How to Write a CV for Egypt (2026 Guide)",
    description:
      "Egypt CV guide: A4 format, photo and personal details, Arabic and English versions, length, ATS tips and mistakes, with a free editable template.",
    intro:
      "Egyptian CVs commonly include a photo and personal details, and many candidates keep Arabic and English versions. Keep each version consistent and clearly labelled.",
    market:
      "An Egypt CV usually shows contact details, personal details, a summary and experience in reverse-chronological order. One to two pages is usual.",
    atsExtra: [
      "Keep personal details clearly labelled.",
      "Use one language per version so headings and dates parse cleanly.",
    ],
    mistakes: [
      "Mixing Arabic and English inside one heading.",
      "Including a photo by default in a text-only application.",
      "Leaving dates or employers ambiguous.",
      "Writing long paragraphs instead of scannable bullets.",
    ],
    toolSlugs: ["pdf-to-word", "ocr-pdf", "pdf-to-text"],
  }),
];

export const CV_GUIDE_BY_SLUG = new Map(CV_GUIDES.map((guide) => [guide.slug, guide]));
export const CV_GUIDE_BY_CODE = new Map(CV_GUIDES.map((guide) => [guide.code, guide]));

export function getCvGuide(slug: string): CvGuide | null {
  return CV_GUIDE_BY_SLUG.get(slug) ?? null;
}

export function cvGuidePath(slug: string): string {
  return `/guides/cv/${slug}`;
}

export function guideForCountry(code: string): CvGuide | null {
  return CV_GUIDE_BY_CODE.get(code.toUpperCase()) ?? null;
}

/** Guides in the same region first, then the rest, for contextual linking. */
export function relatedGuides(slug: string, limit = 4): CvGuide[] {
  const guide = getCvGuide(slug);
  if (!guide) return [];
  const sameRegion = CV_GUIDES.filter((candidate) => candidate.slug !== slug && candidate.region === guide.region);
  const rest = CV_GUIDES.filter((candidate) => candidate.slug !== slug && candidate.region !== guide.region);
  return [...sameRegion, ...rest].slice(0, limit);
}

export function guidePhotoLabel(code: string): string {
  return PHOTO_LABEL(code);
}
