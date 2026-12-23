/**
 * Deterministic CV content library.
 *
 * Every entry is a *template*: bracketed placeholders such as [X]%, [number] or
 * [stack] must be replaced with facts the candidate can verify. Nothing here
 * invents an employer, date, metric or qualification, and no network or AI call
 * is involved. Arabic examples are provided for the main job families.
 */

export type Bilingual = { en: string; ar?: string };

export type JobFamily = {
  id: string;
  label: string;
  labelAr: string;
  /** Lower-case phrases used to match a target role to this family. */
  keywords: string[];
  summary: Bilingual;
  skills: { core: string[]; tools: string[]; soft: string[] };
  bullets: Bilingual[];
  /** Terms applicant tracking systems commonly search for in this family. */
  atsKeywords: string[];
};

export const JOB_FAMILIES: JobFamily[] = [
  {
    id: "software-engineering",
    label: "Software engineering",
    labelAr: "هندسة البرمجيات",
    keywords: ["software engineer", "developer", "programmer", "frontend", "backend", "full stack", "fullstack", "web developer", "mobile developer", "devops", "sre", "qa engineer"],
    summary: {
      en: "Software engineer with [X] years building [type] applications in [stack]. Known for [strength], with a focus on [domain] and shipping reliable, tested code.",
      ar: "مهندس برمجيات بخبرة [X] سنوات في بناء تطبيقات [النوع] باستخدام [التقنيات]. معروف بـ[نقطة القوة] مع التركيز على [المجال] وتسليم كود موثوق ومختبر.",
    },
    skills: {
      core: ["JavaScript", "TypeScript", "Python", "SQL", "REST APIs", "Data structures", "Algorithms", "System design"],
      tools: ["React", "Node.js", "Git", "Docker", "CI/CD", "PostgreSQL", "AWS", "Jest"],
      soft: ["Code review", "Mentoring", "Debugging", "Cross-team collaboration", "Technical writing"],
    },
    bullets: [
      { en: "Built and shipped [feature] using [stack], serving [number] users.", ar: "بنيت وأطلقت [ميزة] باستخدام [التقنيات]، تخدم [عدد] مستخدم." },
      { en: "Reduced [latency/cost] by [X]% by [action].", ar: "خفضت [زمن الاستجابة/التكلفة] بنسبة [X]% من خلال [الإجراء]." },
      { en: "Led a [team size]-person team to deliver [project] on time and within scope.", ar: "قدت فريقًا من [حجم الفريق] أفراد لتسليم [مشروع] في الوقت المحدد وضمن النطاق." },
      { en: "Raised automated test coverage from [X]% to [Y]%, catching regressions before release.", ar: "رفعت تغطية الاختبارات الآلية من [X]% إلى [Y]%، مما كشف الأخطاء قبل الإصدار." },
      { en: "Migrated [system] from [old stack] to [new stack], cutting [cost/latency] by [X]%.", ar: "نقلت [النظام] من [التقنيات القديمة] إلى [التقنيات الجديدة]، مما خفض [التكلفة/زمن الاستجابة] بنسبة [X]%." },
      { en: "Reviewed [number] pull requests per month and mentored [number] engineers.", ar: "راجعت [عدد] طلبات دمج شهريًا وأرشدت [عدد] مهندسين." },
    ],
    atsKeywords: ["javascript", "typescript", "react", "node.js", "rest api", "ci/cd", "unit testing", "agile", "git", "sql"],
  },
  {
    id: "data-analytics",
    label: "Data & analytics",
    labelAr: "البيانات والتحليلات",
    keywords: ["data analyst", "data scientist", "business intelligence", "analytics", "bi analyst", "data engineer", "machine learning", "ml engineer"],
    summary: {
      en: "Data professional with [X] years turning [domain] data into decisions. Skilled in [tools], with a record of [outcome].",
      ar: "متخصص بيانات بخبرة [X] سنوات في تحويل بيانات [المجال] إلى قرارات. ماهر في [الأدوات] مع سجل في [النتيجة].",
    },
    skills: {
      core: ["SQL", "Python", "Statistics", "Data modelling", "Dashboarding", "A/B testing", "Data quality"],
      tools: ["pandas", "Tableau", "Power BI", "dbt", "Airflow", "Snowflake", "BigQuery", "Excel"],
      soft: ["Stakeholder communication", "Storytelling with data", "Problem framing", "Attention to detail"],
    },
    bullets: [
      { en: "Built [dashboard/report] in [tool] used by [number] stakeholders to track [metric].", ar: "بنيت [لوحة معلومات/تقرير] في [الأداة] يستخدمها [عدد] من أصحاب المصلحة لمتابعة [المؤشر]." },
      { en: "Improved [metric] by [X]% by [analysis or model].", ar: "حسنت [المؤشر] بنسبة [X]% من خلال [التحليل أو النموذج]." },
      { en: "Automated a manual [process] in SQL/Python, saving [number] hours per week.", ar: "أتمت [عملية] يدوية باستخدام SQL/Python، موفرًا [عدد] ساعات أسبوعيًا." },
      { en: "Designed and analysed [number] A/B tests, leading to [decision].", ar: "صممت وحللت [عدد] اختبارات A/B، مما أدى إلى [القرار]." },
      { en: "Cleaned and modelled [number] million rows, reducing reporting errors by [X]%.", ar: "نظفت ونمذجت [عدد] مليون صف، مما خفض أخطاء التقارير بنسبة [X]%." },
      { en: "Presented findings to [audience], translating analysis into [action].", ar: "قدمت النتائج إلى [الجمهور]، محولًا التحليل إلى [الإجراء]." },
    ],
    atsKeywords: ["sql", "python", "tableau", "power bi", "etl", "data modelling", "statistics", "a/b testing", "dashboards"],
  },
  {
    id: "product-management",
    label: "Product management",
    labelAr: "إدارة المنتجات",
    keywords: ["product manager", "product owner", "product lead", "technical product", "program manager"],
    summary: {
      en: "Product manager with [X] years shipping [type] products. Blends customer research, data and delivery to solve [problem] for [audience].",
      ar: "مدير منتج بخبرة [X] سنوات في إطلاق منتجات [النوع]. أجمع بين بحث العملاء والبيانات والتنفيذ لحل [المشكلة] لصالح [الجمهور].",
    },
    skills: {
      core: ["Roadmapping", "User research", "Prioritisation", "Product discovery", "Metrics", "Go-to-market"],
      tools: ["Jira", "Confluence", "Figma", "Amplitude", "SQL", "Notion"],
      soft: ["Stakeholder management", "Written communication", "Decision making", "Customer empathy"],
    },
    bullets: [
      { en: "Owned the roadmap for [product area], delivering [number] releases in [period].", ar: "امتلكت خارطة طريق [مجال المنتج]، مسلمًا [عدد] إصدارات خلال [الفترة]." },
      { en: "Grew [metric] from [X] to [Y] by [initiative].", ar: "نميت [المؤشر] من [X] إلى [Y] من خلال [المبادرة]." },
      { en: "Ran [number] customer interviews and turned findings into [outcome].", ar: "أجريت [عدد] مقابلات عملاء وحولت النتائج إلى [النتيجة]." },
      { en: "Prioritised a backlog of [number] items using [framework], improving delivery predictability.", ar: "رتبت أولويات قائمة مهام من [عدد] عناصر باستخدام [الإطار]، مما حسّن إمكانية التنبؤ بالتسليم." },
      { en: "Aligned [number] teams across engineering, design and sales on [launch].", ar: "وازنت بين [عدد] فرق في الهندسة والتصميم والمبيعات بشأن [الإطلاق]." },
      { en: "Cut time-to-market by [X]% by [process change].", ar: "خفضت وقت الوصول للسوق بنسبة [X]% من خلال [تغيير العملية]." },
    ],
    atsKeywords: ["roadmap", "product strategy", "user research", "agile", "scrum", "stakeholder management", "kpis", "a/b testing"],
  },
  {
    id: "design-ux",
    label: "Design & UX",
    labelAr: "التصميم وتجربة المستخدم",
    keywords: ["designer", "ux", "ui", "product designer", "graphic designer", "visual designer", "ux researcher", "interaction designer"],
    summary: {
      en: "Designer with [X] years creating [type] experiences for [audience]. Combines research and craft to improve [metric].",
      ar: "مصمم بخبرة [X] سنوات في إنشاء تجارب [النوع] لصالح [الجمهور]. أجمع بين البحث والحرفة لتحسين [المؤشر].",
    },
    skills: {
      core: ["User research", "Wireframing", "Prototyping", "Design systems", "Accessibility", "Usability testing"],
      tools: ["Figma", "Sketch", "Adobe Illustrator", "Photoshop", "FigJam", "Maze"],
      soft: ["Visual storytelling", "Feedback handling", "Collaboration", "Attention to detail"],
    },
    bullets: [
      { en: "Redesigned [flow] in [product], lifting [metric] by [X]%.", ar: "أعدت تصميم [التدفق] في [المنتج]، مما رفع [المؤشر] بنسبة [X]%." },
      { en: "Built and documented a design system used by [number] teams.", ar: "بنيت ووثقت نظام تصميم يستخدمه [عدد] فرق." },
      { en: "Ran [number] usability sessions and shipped [number] fixes from the findings.", ar: "أجريت [عدد] جلسات قابلية استخدام ونفذت [عدد] إصلاحات بناءً على النتائج." },
      { en: "Improved accessibility to WCAG [level] across [number] screens.", ar: "حسنت إمكانية الوصول إلى مستوى WCAG [المستوى] عبر [عدد] شاشات." },
      { en: "Partnered with engineering to cut design-to-build time by [X]%.", ar: "تعاونت مع الهندسة لخفض وقت الانتقال من التصميم إلى التنفيذ بنسبة [X]%." },
      { en: "Created [number] prototypes that informed [decision].", ar: "أنشأت [عدد] نماذج أولية ساهمت في [القرار]." },
    ],
    atsKeywords: ["figma", "ux", "ui", "prototyping", "wireframing", "design system", "usability testing", "accessibility", "wcag"],
  },
  {
    id: "marketing",
    label: "Marketing",
    labelAr: "التسويق",
    keywords: ["marketing", "digital marketing", "seo", "content marketing", "growth", "social media", "brand", "copywriter", "email marketing", "ppc"],
    summary: {
      en: "Marketing specialist with [X] years running [channel] campaigns for [audience]. Focused on measurable growth in [metric].",
      ar: "أخصائي تسويق بخبرة [X] سنوات في إدارة حملات [القناة] لصالح [الجمهور]. أركز على نمو قابل للقياس في [المؤشر].",
    },
    skills: {
      core: ["SEO", "Content strategy", "Email marketing", "Paid social", "Analytics", "Copywriting"],
      tools: ["Google Analytics 4", "Google Ads", "Meta Ads", "HubSpot", "Ahrefs", "Canva"],
      soft: ["Creativity", "Project management", "Data interpretation", "Written communication"],
    },
    bullets: [
      { en: "Grew organic traffic by [X]% in [period] through [SEO/content actions].", ar: "زدت الزيارات العضوية بنسبة [X]% خلال [الفترة] من خلال [إجراءات SEO/المحتوى]." },
      { en: "Managed a [budget] monthly budget across [channels], improving ROAS by [X]%.", ar: "أدرت ميزانية شهرية بقيمة [الميزانية] عبر [القنوات]، مما حسّن العائد على الإنفاق الإعلاني بنسبة [X]%." },
      { en: "Launched [campaign] that generated [number] qualified leads.", ar: "أطلقت [حملة] ولّدت [عدد] عملاء محتملين مؤهلين." },
      { en: "Raised email open rate from [X]% to [Y]% by [change].", ar: "رفعت معدل فتح البريد من [X]% إلى [Y]% من خلال [التغيير]." },
      { en: "Produced [number] articles/campaigns per month with [result].", ar: "أنتجت [عدد] مقالات/حملات شهريًا مع [النتيجة]." },
      { en: "Reduced cost per acquisition by [X]% while scaling spend.", ar: "خفضت تكلفة الاستحواذ بنسبة [X]% مع زيادة الإنفاق." },
    ],
    atsKeywords: ["seo", "sem", "google analytics", "content marketing", "email marketing", "ppc", "crm", "conversion rate", "social media"],
  },
  {
    id: "sales",
    label: "Sales & business development",
    labelAr: "المبيعات وتطوير الأعمال",
    keywords: ["sales", "account executive", "account manager", "business development", "bdr", "sdr", "sales manager", "key account"],
    summary: {
      en: "Sales professional with [X] years closing [type] deals in [market]. Consistent record against quota, with strong [skill].",
      ar: "محترف مبيعات بخبرة [X] سنوات في إغلاق صفقات [النوع] في [السوق]. سجل ثابت مقابل الحصة المستهدفة مع مهارة قوية في [المهارة].",
    },
    skills: {
      core: ["Prospecting", "Negotiation", "Pipeline management", "Forecasting", "Account planning", "Consultative selling"],
      tools: ["Salesforce", "HubSpot", "LinkedIn Sales Navigator", "Outreach", "Excel"],
      soft: ["Relationship building", "Resilience", "Active listening", "Presentation"],
    },
    bullets: [
      { en: "Closed [amount] in new business in [period], at [X]% of quota.", ar: "أغلقت [المبلغ] في أعمال جديدة خلال [الفترة] بنسبة [X]% من الحصة المستهدفة." },
      { en: "Grew territory revenue by [X]% by [action].", ar: "نميت إيرادات المنطقة بنسبة [X]% من خلال [الإجراء]." },
      { en: "Built a pipeline of [number] qualified opportunities worth [amount].", ar: "بنيت خط أعمال من [عدد] فرص مؤهلة بقيمة [المبلغ]." },
      { en: "Shortened the sales cycle from [X] to [Y] days.", ar: "قصرت دورة البيع من [X] إلى [Y] يومًا." },
      { en: "Retained [X]% of key accounts through [action].", ar: "حافظت على [X]% من الحسابات الرئيسية من خلال [الإجراء]." },
      { en: "Mentored [number] junior reps, [result].", ar: "أرشدت [عدد] مندوبين مبتدئين، [النتيجة]." },
    ],
    atsKeywords: ["b2b sales", "pipeline", "quota", "crm", "salesforce", "negotiation", "account management", "forecasting", "lead generation"],
  },
  {
    id: "customer-support",
    label: "Customer support",
    labelAr: "دعم العملاء",
    keywords: ["customer support", "customer service", "support agent", "help desk", "call center", "client services", "customer success"],
    summary: {
      en: "Customer support specialist with [X] years resolving [type] issues for [audience]. Known for [strength] and clear, calm communication.",
      ar: "أخصائي دعم عملاء بخبرة [X] سنوات في حل مشكلات [النوع] لصالح [الجمهور]. معروف بـ[نقطة القوة] والتواصل الواضح والهادئ.",
    },
    skills: {
      core: ["Ticketing", "Troubleshooting", "SLA management", "Escalation handling", "Knowledge base writing"],
      tools: ["Zendesk", "Freshdesk", "Intercom", "Jira", "Salesforce"],
      soft: ["Empathy", "Patience", "Clear writing", "Prioritisation"],
    },
    bullets: [
      { en: "Handled [number] tickets per month while maintaining a [X]% satisfaction score.", ar: "تعاملت مع [عدد] تذكرة شهريًا مع الحفاظ على نسبة رضا [X]%." },
      { en: "Reduced average resolution time from [X] to [Y] hours by [action].", ar: "خفضت متوسط وقت الحل من [X] إلى [Y] ساعة من خلال [الإجراء]." },
      { en: "Wrote [number] help-centre articles that cut repeat contacts by [X]%.", ar: "كتبت [عدد] مقالات في مركز المساعدة خفضت الاتصالات المتكررة بنسبة [X]%." },
      { en: "Escalated and resolved [number] critical incidents with [result].", ar: "صعدت وحللت [عدد] حوادث حرجة مع [النتيجة]." },
      { en: "Trained [number] new agents on [process].", ar: "دربت [عدد] وكلاء جدد على [العملية]." },
      { en: "Improved first-contact resolution from [X]% to [Y]%.", ar: "حسنت حل المشكلة من أول تواصل من [X]% إلى [Y]%." },
    ],
    atsKeywords: ["customer support", "zendesk", "sla", "ticketing", "customer satisfaction", "csat", "troubleshooting", "escalation"],
  },
  {
    id: "finance-accounting",
    label: "Finance & accounting",
    labelAr: "المالية والمحاسبة",
    keywords: ["accountant", "finance", "financial analyst", "audit", "bookkeeper", "controller", "tax", "treasury", "accounts payable", "accounts receivable"],
    summary: {
      en: "Finance professional with [X] years in [area] across [industry]. Strong in [tools] and known for accurate, timely reporting.",
      ar: "محترف مالية بخبرة [X] سنوات في [المجال] ضمن [القطاع]. متمكن في [الأدوات] ومعروف بالتقارير الدقيقة وفي الوقت المحدد.",
    },
    skills: {
      core: ["Financial reporting", "Reconciliation", "Budgeting", "Forecasting", "VAT/tax compliance", "Audit support"],
      tools: ["Excel", "SAP", "QuickBooks", "Xero", "NetSuite", "Power BI"],
      soft: ["Accuracy", "Deadline management", "Integrity", "Stakeholder communication"],
    },
    bullets: [
      { en: "Closed monthly books for [number] entities within [X] days.", ar: "أغلقت الحسابات الشهرية لـ[عدد] كيانات خلال [X] أيام." },
      { en: "Reduced reconciliation errors by [X]% by [action].", ar: "خفضت أخطاء التسويات بنسبة [X]% من خلال [الإجراء]." },
      { en: "Prepared [budget] annual budget and tracked variance within [X]%.", ar: "أعددت ميزانية سنوية بقيمة [الميزانية] وتابعت الانحرافات ضمن [X]%." },
      { en: "Supported [number] audits with zero material findings.", ar: "دعمت [عدد] عمليات تدقيق دون أي ملاحظات جوهرية." },
      { en: "Automated [report] in Excel/Power BI, saving [number] hours per month.", ar: "أتمت [التقرير] في Excel/Power BI، موفرًا [عدد] ساعات شهريًا." },
      { en: "Improved accounts-receivable collection time from [X] to [Y] days.", ar: "حسنت مدة تحصيل الذمم المدينة من [X] إلى [Y] يومًا." },
    ],
    atsKeywords: ["financial reporting", "reconciliation", "budgeting", "forecasting", "audit", "vat", "excel", "sap", "ifrs", "accounts payable"],
  },
  {
    id: "human-resources",
    label: "Human resources",
    labelAr: "الموارد البشرية",
    keywords: ["hr", "human resources", "recruiter", "talent acquisition", "people operations", "hr generalist", "hrbp", "compensation"],
    summary: {
      en: "HR professional with [X] years across [areas]. Focused on fair, consistent processes and a measurable candidate and employee experience.",
      ar: "محترف موارد بشرية بخبرة [X] سنوات في [المجالات]. أركز على عمليات عادلة ومتسقة وتجربة موظفين ومرشحين قابلة للقياس.",
    },
    skills: {
      core: ["Recruitment", "Onboarding", "Employee relations", "HR policy", "Performance reviews", "Compensation"],
      tools: ["Workday", "BambooHR", "Greenhouse", "LinkedIn Recruiter", "Excel"],
      soft: ["Confidentiality", "Empathy", "Negotiation", "Documentation"],
    },
    bullets: [
      { en: "Filled [number] roles in [period], reducing time-to-hire from [X] to [Y] days.", ar: "شغلت [عدد] وظائف خلال [الفترة]، مما خفض مدة التوظيف من [X] إلى [Y] يومًا." },
      { en: "Cut first-year attrition by [X]% through [onboarding change].", ar: "خفضت تناقص الموظفين في السنة الأولى بنسبة [X]% من خلال [تغيير التأهيل]." },
      { en: "Rolled out [policy/programme] for [number] employees.", ar: "أطلقت [سياسة/برنامج] لـ[عدد] موظفين." },
      { en: "Ran [number] performance review cycles on schedule.", ar: "أدرت [عدد] دورات تقييم أداء في موعدها." },
      { en: "Improved offer acceptance rate from [X]% to [Y]%.", ar: "حسنت معدل قبول العروض من [X]% إلى [Y]%." },
      { en: "Resolved [number] employee-relations cases with [result].", ar: "حللت [عدد] حالات علاقات موظفين مع [النتيجة]." },
    ],
    atsKeywords: ["recruitment", "talent acquisition", "onboarding", "employee relations", "hris", "performance management", "compensation", "hr policy"],
  },
  {
    id: "operations-logistics",
    label: "Operations & logistics",
    labelAr: "العمليات واللوجستيات",
    keywords: ["operations", "logistics", "supply chain", "warehouse", "procurement", "inventory", "fleet", "production supervisor", "coordinator"],
    summary: {
      en: "Operations professional with [X] years coordinating [area] across [scope]. Strong on process, cost and on-time delivery.",
      ar: "محترف عمليات بخبرة [X] سنوات في تنسيق [المجال] ضمن [النطاق]. قوي في العمليات والتكلفة والتسليم في الوقت المحدد.",
    },
    skills: {
      core: ["Process improvement", "Inventory control", "Scheduling", "Vendor management", "Health & safety", "Cost control"],
      tools: ["SAP", "Excel", "WMS", "ERP", "Power BI"],
      soft: ["Coordination", "Problem solving", "Attention to detail", "Pressure handling"],
    },
    bullets: [
      { en: "Improved on-time delivery from [X]% to [Y]% across [scope].", ar: "رفعت التسليم في الوقت المحدد من [X]% إلى [Y]% ضمن [النطاق]." },
      { en: "Reduced stock variance by [X]% through [action].", ar: "خفضت انحراف المخزون بنسبة [X]% من خلال [الإجراء]." },
      { en: "Managed [number] suppliers and [amount] annual spend.", ar: "أدرت [عدد] موردين وإنفاقًا سنويًا بقيمة [المبلغ]." },
      { en: "Cut processing time by [X]% by redesigning [process].", ar: "خفضت وقت المعالجة بنسبة [X]% بإعادة تصميم [العملية]." },
      { en: "Maintained [X]% compliance across [number] safety audits.", ar: "حافظت على امتثال [X]% عبر [عدد] عمليات تدقيق سلامة." },
      { en: "Coordinated [number] staff across [number] shifts/sites.", ar: "نسقت [عدد] موظفين عبر [عدد] نوبات/مواقع." },
    ],
    atsKeywords: ["supply chain", "inventory", "logistics", "procurement", "process improvement", "sap", "warehouse", "health and safety"],
  },
  {
    id: "project-management",
    label: "Project & programme management",
    labelAr: "إدارة المشاريع",
    keywords: ["project manager", "programme manager", "program manager", "pmo", "delivery manager", "scrum master", "coordinator"],
    summary: {
      en: "Project manager with [X] years delivering [type] projects up to [budget]. Known for clear plans, risk control and stakeholder alignment.",
      ar: "مدير مشاريع بخبرة [X] سنوات في تسليم مشاريع [النوع] حتى [الميزانية]. معروف بخطط واضحة وضبط المخاطر ومواءمة أصحاب المصلحة.",
    },
    skills: {
      core: ["Planning", "Risk management", "Budgeting", "Stakeholder management", "Agile/Waterfall", "Reporting"],
      tools: ["Jira", "MS Project", "Asana", "Confluence", "Excel"],
      soft: ["Leadership", "Negotiation", "Communication", "Decision making"],
    },
    bullets: [
      { en: "Delivered [project] worth [budget] on time and within [X]% of budget.", ar: "سلمت [مشروع] بقيمة [الميزانية] في الوقت المحدد وضمن [X]% من الميزانية." },
      { en: "Managed [number] workstreams and [number] stakeholders.", ar: "أدرت [عدد] مسارات عمل و[عدد] من أصحاب المصلحة." },
      { en: "Reduced project delays by [X]% through [action].", ar: "خفضت تأخيرات المشروع بنسبة [X]% من خلال [الإجراء]." },
      { en: "Ran risk reviews that prevented [number] critical issues.", ar: "أجريت مراجعات مخاطر منعت [عدد] مشكلات حرجة." },
      { en: "Introduced [tool/process] that improved reporting cadence.", ar: "أدخلت [أداة/عملية] حسّنت وتيرة إعداد التقارير." },
      { en: "Led a team of [number] across [number] locations.", ar: "قدت فريقًا من [عدد] أفراد عبر [عدد] مواقع." },
    ],
    atsKeywords: ["project management", "risk management", "stakeholder management", "budget", "agile", "scrum", "pmp", "ms project", "pmo"],
  },
  {
    id: "healthcare-nursing",
    label: "Healthcare & nursing",
    labelAr: "الرعاية الصحية والتمريض",
    keywords: ["nurse", "registered nurse", "healthcare", "clinical", "medical", "pharmacist", "radiographer", "physiotherapist", "care assistant"],
    summary: {
      en: "Registered [role] with [X] years in [setting]. Committed to safe, patient-centred care and clear multidisciplinary communication.",
      ar: "‏[المسمى] مسجل بخبرة [X] سنوات في [بيئة العمل]. ملتزم برعاية آمنة تتمحور حول المريض وتواصل واضح مع الفريق متعدد التخصصات.",
    },
    skills: {
      core: ["Patient assessment", "Clinical documentation", "Medication administration", "Infection control", "Care planning"],
      tools: ["Electronic health records", "EPR", "Vital-signs monitoring", "Excel"],
      soft: ["Compassion", "Calm under pressure", "Teamwork", "Attention to detail"],
    },
    bullets: [
      { en: "Cared for [number] patients per shift in [setting].", ar: "اعتنيت بـ[عدد] مرضى في كل نوبة في [بيئة العمل]." },
      { en: "Maintained [X]% compliance with infection-control audits.", ar: "حافظت على امتثال [X]% لتدقيقات مكافحة العدوى." },
      { en: "Reduced [incident type] by [X]% through [action].", ar: "خفضت [نوع الحادث] بنسبة [X]% من خلال [الإجراء]." },
      { en: "Documented care accurately in [system] for [number] patients.", ar: "وثقت الرعاية بدقة في [النظام] لـ[عدد] مرضى." },
      { en: "Trained [number] junior staff on [protocol].", ar: "دربت [عدد] من الموظفين المبتدئين على [البروتوكول]." },
      { en: "Supported [number] multidisciplinary rounds per week.", ar: "دعمت [عدد] جولات متعددة التخصصات أسبوعيًا." },
    ],
    atsKeywords: ["patient care", "clinical", "medication administration", "infection control", "care planning", "ehr", "bls", "registered nurse"],
  },
  {
    id: "education-teaching",
    label: "Education & teaching",
    labelAr: "التعليم والتدريس",
    keywords: ["teacher", "lecturer", "tutor", "education", "instructor", "curriculum", "teaching assistant", "trainer"],
    summary: {
      en: "Educator with [X] years teaching [subject] to [level]. Focused on measurable progress and inclusive classrooms.",
      ar: "معلم بخبرة [X] سنوات في تدريس [المادة] لـ[المرحلة]. أركز على تقدم قابل للقياس وفصول شاملة.",
    },
    skills: {
      core: ["Lesson planning", "Curriculum design", "Assessment", "Classroom management", "Differentiation"],
      tools: ["Google Classroom", "Microsoft Teams", "Moodle", "Excel"],
      soft: ["Patience", "Communication", "Mentoring", "Adaptability"],
    },
    bullets: [
      { en: "Taught [number] students across [number] classes in [subject].", ar: "درست [عدد] طلاب عبر [عدد] فصول في [المادة]." },
      { en: "Raised [assessment] pass rate from [X]% to [Y]%.", ar: "رفعت معدل النجاح في [التقييم] من [X]% إلى [Y]%." },
      { en: "Designed [number] lesson units aligned to [curriculum].", ar: "صممت [عدد] وحدات دراسية متوافقة مع [المنهج]." },
      { en: "Introduced [method] that improved engagement by [X]%.", ar: "أدخلت [الطريقة] التي حسنت التفاعل بنسبة [X]%." },
      { en: "Mentored [number] new teachers.", ar: "أرشدت [عدد] معلمين جدد." },
      { en: "Led [club/programme] with [number] participants.", ar: "قدت [نادي/برنامج] بمشاركة [عدد] مشاركين." },
    ],
    atsKeywords: ["lesson planning", "curriculum", "assessment", "classroom management", "student outcomes", "differentiation", "teaching"],
  },
  {
    id: "engineering-technical",
    label: "Engineering & technical trades",
    labelAr: "الهندسة والمهن الفنية",
    keywords: ["engineer", "mechanical", "electrical", "civil", "site engineer", "technician", "maintenance", "supervisor", "hse", "qc"],
    summary: {
      en: "[Discipline] engineer with [X] years on [project type]. Strong in [skills], safety and quality compliance.",
      ar: "مهندس [التخصص] بخبرة [X] سنوات في [نوع المشروع]. قوي في [المهارات] والسلامة والامتثال للجودة.",
    },
    skills: {
      core: ["Technical drawing", "Quality control", "Safety compliance", "Maintenance planning", "Commissioning", "Reporting"],
      tools: ["AutoCAD", "Revit", "Primavera", "Excel", "SAP"],
      soft: ["Problem solving", "Site coordination", "Attention to detail", "Teamwork"],
    },
    bullets: [
      { en: "Delivered [scope] on [project] with [X]% schedule adherence.", ar: "سلمت [النطاق] في [المشروع] بنسبة التزام بالجدول [X]%." },
      { en: "Reduced downtime by [X]% through [maintenance change].", ar: "خفضت وقت التوقف بنسبة [X]% من خلال [تغيير الصيانة]." },
      { en: "Completed [number] inspections with zero non-conformances.", ar: "أكملت [عدد] عمليات تفتيش دون أي حالات عدم مطابقة." },
      { en: "Coordinated [number] contractors across [site].", ar: "نسقت [عدد] مقاولين عبر [الموقع]." },
      { en: "Cut material waste by [X]% by [action].", ar: "خفضت هدر المواد بنسبة [X]% من خلال [الإجراء]." },
      { en: "Maintained [X]% safety compliance across [number] audits.", ar: "حافظت على امتثال سلامة بنسبة [X]% عبر [عدد] عمليات تدقيق." },
    ],
    atsKeywords: ["autocad", "quality control", "hse", "maintenance", "commissioning", "project engineering", "iso 9001", "site supervision"],
  },
  {
    id: "admin-office",
    label: "Administration & office support",
    labelAr: "الإدارة والدعم المكتبي",
    keywords: ["administrator", "admin", "executive assistant", "office manager", "receptionist", "secretary", "data entry", "back office"],
    summary: {
      en: "Administrative professional with [X] years supporting [team/function]. Organised, discreet and accurate under deadlines.",
      ar: "محترف إداري بخبرة [X] سنوات في دعم [الفريق/الوظيفة]. منظم ودقيق ويعمل تحت المواعيد النهائية.",
    },
    skills: {
      core: ["Scheduling", "Correspondence", "Record keeping", "Travel coordination", "Meeting support"],
      tools: ["Microsoft Office", "Excel", "Outlook", "Google Workspace", "Zoom"],
      soft: ["Organisation", "Discretion", "Written communication", "Time management"],
    },
    bullets: [
      { en: "Managed calendars and travel for [number] executives.", ar: "أدرت التقويمات والسفر لـ[عدد] من المديرين التنفيذيين." },
      { en: "Processed [number] documents per week with [X]% accuracy.", ar: "عالجت [عدد] مستندات أسبوعيًا بدقة [X]%." },
      { en: "Coordinated [number] meetings per month across [number] teams.", ar: "نسقت [عدد] اجتماعات شهريًا عبر [عدد] فرق." },
      { en: "Digitised [number] records, cutting retrieval time by [X]%.", ar: "رقمنت [عدد] سجلات، مما خفض وقت الاسترجاع بنسبة [X]%." },
      { en: "Handled [number] enquiries per day with [result].", ar: "تعاملت مع [عدد] استفسارات يوميًا مع [النتيجة]." },
      { en: "Introduced [system] that reduced scheduling conflicts.", ar: "أدخلت [نظام] قلل تعارضات الجدولة." },
    ],
    atsKeywords: ["administration", "scheduling", "microsoft office", "excel", "data entry", "office management", "correspondence"],
  },
];

export const GENERIC_BULLETS: Bilingual[] = [
  { en: "Delivered [outcome] for [audience] by [action].", ar: "حققت [النتيجة] لصالح [الجمهور] من خلال [الإجراء]." },
  { en: "Improved [metric] by [X]% through [action].", ar: "حسنت [المؤشر] بنسبة [X]% من خلال [الإجراء]." },
  { en: "Led [number]-person team to complete [project] on time.", ar: "قدت فريقًا من [عدد] أفراد لإنجاز [مشروع] في الوقت المحدد." },
  { en: "Reduced [cost/time] by [X]% by [action].", ar: "خفضت [التكلفة/الوقت] بنسبة [X]% من خلال [الإجراء]." },
  { en: "Trained [number] colleagues on [process/tool].", ar: "دربت [عدد] زملاء على [العملية/الأداة]." },
  { en: "Managed [scope] with [X]% quality/on-time performance.", ar: "أدرت [النطاق] بأداء جودة/التزام بالمواعيد بنسبة [X]%." },
];

/** Finds the closest family for a target role; null when nothing matches. */
export function findJobFamily(role?: string): JobFamily | null {
  if (!role) return null;
  const text = role.toLowerCase();
  let best: { family: JobFamily; score: number } | null = null;

  for (const family of JOB_FAMILIES) {
    let score = 0;
    for (const keyword of family.keywords) {
      if (text.includes(keyword)) score += keyword.length > 5 ? 3 : 2;
    }
    if (text.includes(family.label.toLowerCase())) score += 3;
    if (text.includes(family.labelAr)) score += 3;
    if (score > 0 && (!best || score > best.score)) best = { family, score };
  }

  return best?.family ?? null;
}

export type ContentIdeas = {
  family: JobFamily | null;
  summaries: Bilingual[];
  bullets: Bilingual[];
  skills: { core: string[]; tools: string[]; soft: string[] };
  atsKeywords: string[];
};

/** Deterministic suggestions for a role; unknown roles fall back to generic templates. */
export function contentIdeas(role?: string): ContentIdeas {
  const family = findJobFamily(role);
  if (!family) {
    return {
      family: null,
      summaries: [
        {
          en: "Professional with [X] years in [field]. Known for [strength] and delivering [outcome].",
          ar: "محترف بخبرة [X] سنوات في [المجال]. معروف بـ[نقطة القوة] وتحقيق [النتيجة].",
        },
      ],
      bullets: GENERIC_BULLETS,
      skills: { core: [], tools: [], soft: [] },
      atsKeywords: [],
    };
  }

  return {
    family,
    summaries: [family.summary],
    bullets: family.bullets,
    skills: family.skills,
    atsKeywords: family.atsKeywords,
  };
}

/** Picks the requested language, falling back to English when Arabic is absent. */
export function pickBilingual(entry: Bilingual, language: "en" | "ar" = "en"): string {
  return language === "ar" && entry.ar ? entry.ar : entry.en;
}
