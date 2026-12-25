export type ToolCategory =
  | "convert"
  | "pdf"
  | "ocr"
  | "intelligence"
  | "language";

export type ToolOption = {
  key: string;
  label: string;
  type: "select" | "text" | "number" | "toggle" | "range";
  default: string | number | boolean;
  choices?: { value: string; label: string }[];
  help?: string;
  min?: number;
  max?: number;
};

export type Tool = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: ToolCategory;
  icon: string;
  op: string;
  endpoint: "convert" | "intelligence" | "ocr" | "batch" | "spreadsheets" | "generate";
  custom?: "generate";
  accept: string;
  multiple: boolean;
  featured: boolean;
  requiresAi: boolean;
  options: ToolOption[];
  seo: { title: string; description: string; keywords: string[] };
};

const OCR_LANGUAGES: { value: string; label: string }[] = [
  { value: "auto", label: "Auto-detect (recommended)" },
  { value: "eng", label: "English" },
  { value: "ara", label: "Arabic" },
  { value: "eng+ara", label: "Arabic + English" },
  { value: "urd", label: "Urdu" },
  { value: "fas", label: "Persian (Farsi)" },
  { value: "hin", label: "Hindi" },
  { value: "ben", label: "Bengali" },
  { value: "fra", label: "French" },
  { value: "deu", label: "German" },
  { value: "spa", label: "Spanish" },
  { value: "por", label: "Portuguese" },
  { value: "ita", label: "Italian" },
  { value: "rus", label: "Russian" },
  { value: "tur", label: "Turkish" },
  { value: "zho", label: "Chinese (Simplified)" },
  { value: "jpn", label: "Japanese" },
  { value: "kor", label: "Korean" },
  { value: "ind", label: "Indonesian" },
  { value: "msa", label: "Malay" },
];

export const TOOLS: Tool[] = [
  {
    slug: "pdf-to-word",
    name: "PDF to Word",
    tagline: "Turn PDFs into editable .docx files",
    description:
      "Convert a PDF into an editable Microsoft Word document that keeps its content: text, reading order and headings are rebuilt, photos, logos and stamps are embedded as images, and scanned pages are included as full-page images so nothing is lost. Use OCR PDF when scanned text also needs to be editable.",
    category: "convert",
    icon: "FileText",
    op: "pdfToDocx",
    endpoint: "convert",
    accept: "application/pdf",
    multiple: false,
    featured: true,
    requiresAi: false,
    options: [],
    seo: {
      title: "PDF to Word Converter — Free DOCX Conversion Online",
      description: "Convert PDF files to editable Word documents online for free. Keeps text order, headings, photos, stamps and scanned page images.",
      keywords: ["pdf to word", "pdf to docx", "convert pdf to word", "free pdf converter", "pdf images to word"],
    },
  },
  {
    slug: "pdf-to-excel",
    name: "PDF to Excel",
    tagline: "Extract PDF tables into spreadsheets",
    description:
      "Detect tables inside a PDF and export them to an .xlsx workbook with one sheet per table, plus a full extracted-text sheet.",
    category: "convert",
    icon: "Table",
    op: "pdfToXlsx",
    endpoint: "convert",
    accept: "application/pdf",
    multiple: false,
    featured: true,
    requiresAi: false,
    options: [],
    seo: {
      title: "PDF to Excel Converter — Extract PDF Tables to XLSX",
      description: "Convert PDF tables into Excel spreadsheets. Detect tables, keep rows and columns aligned, download an .xlsx file.",
      keywords: ["pdf to excel", "pdf table extraction", "pdf to xlsx", "extract table from pdf"],
    },
  },
  {
    slug: "pdf-to-text",
    name: "PDF to Text",
    tagline: "Extract selectable text from PDFs",
    description:
      "Extract clean, paragraph-ordered text from any text-based PDF, with page numbers attached to every block.",
    category: "convert",
    icon: "Type",
    op: "pdfToText",
    endpoint: "convert",
    accept: "application/pdf",
    multiple: false,
    featured: true,
    requiresAi: false,
    options: [],
    seo: {
      title: "PDF Text Extractor — Copy Text from PDF Online",
      description: "Extract text from PDF files online. Fast, free and page-numbered output you can copy or download.",
      keywords: ["pdf to text", "extract text from pdf", "pdf text extractor", "copy text from pdf"],
    },
  },
  {
    slug: "pdf-to-images",
    name: "PDF to Images",
    tagline: "Render every page as PNG or JPG",
    description:
      "Render each PDF page to a high-resolution PNG or JPEG image, ready for sharing, presentations or further editing.",
    category: "convert",
    icon: "Image",
    op: "pdfToImages",
    endpoint: "convert",
    accept: "application/pdf",
    multiple: false,
    featured: true,
    requiresAi: false,
    options: [
      { key: "format", label: "Image format", type: "select", default: "png", choices: [
        { value: "png", label: "PNG (lossless)" },
        { value: "jpeg", label: "JPG (smaller)" },
      ] },
      { key: "scale", label: "Resolution", type: "select", default: "2", choices: [
        { value: "1", label: "Screen (72 dpi)" },
        { value: "2", label: "High (144 dpi)" },
        { value: "3", label: "Print (216 dpi)" },
      ] },
    ],
    seo: {
      title: "PDF to Image Converter — PNG & JPG Online",
      description: "Convert PDF pages to PNG or JPG images in your browser. Choose resolution, download every page.",
      keywords: ["pdf to jpg", "pdf to png", "pdf to image", "convert pdf pages"],
    },
  },
  {
    slug: "images-to-pdf",
    name: "Images to PDF",
    tagline: "Combine JPG and PNG files into a PDF",
    description:
      "Turn a batch of JPG, PNG or JPEG images into a single PDF, with optional A4/Letter page sizes and margins.",
    category: "convert",
    icon: "Images",
    op: "imagesToPdf",
    endpoint: "convert",
    accept: "image/jpeg,image/png",
    multiple: true,
    featured: true,
    requiresAi: false,
    options: [
      { key: "pageSize", label: "Page size", type: "select", default: "fit", choices: [
        { value: "fit", label: "Fit to image" },
        { value: "a4", label: "A4" },
        { value: "letter", label: "Letter" },
      ] },
      { key: "orientation", label: "Orientation", type: "select", default: "auto", choices: [
        { value: "auto", label: "Automatic" },
        { value: "portrait", label: "Portrait" },
        { value: "landscape", label: "Landscape" },
      ] },
      { key: "margin", label: "Margin (pt)", type: "number", default: 0 },
    ],
    seo: {
      title: "Image to PDF Converter — JPG, PNG to PDF Online",
      description: "Combine images into a single PDF for free. Supports JPG and PNG, A4 or Letter pages, adjustable margins.",
      keywords: ["image to pdf", "jpg to pdf", "png to pdf", "photos to pdf"],
    },
  },
  {
    slug: "word-to-pdf",
    name: "Word to PDF",
    tagline: "Convert .docx files to PDF",
    description:
      "Convert a Word (.docx) document to PDF. Headings, text, inline styling, lists, tables and images are preserved; exact original fonts and multi-column layouts are approximated and flagged in the quality report.",
    category: "convert",
    icon: "FileType",
    op: "docxToPdf",
    endpoint: "convert",
    accept: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    multiple: false,
    featured: false,
    requiresAi: false,
    options: [],
    seo: {
      title: "Word to PDF Converter — DOCX to PDF Online",
      description: "Convert Word DOCX documents to PDF for free. Fast, private and no sign-up required.",
      keywords: ["word to pdf", "docx to pdf", "convert word document"],
    },
  },
  {
    slug: "merge-pdf",
    name: "Merge PDF",
    tagline: "Combine multiple PDFs into one",
    description:
      "Join several PDF files into a single document in the order you choose. Nothing is re-encoded, so quality stays identical.",
    category: "pdf",
    icon: "Combine",
    op: "mergePdf",
    endpoint: "convert",
    accept: "application/pdf",
    multiple: true,
    featured: true,
    requiresAi: false,
    options: [],
    seo: {
      title: "Merge PDF Files — Combine PDFs Online Free",
      description: "Merge multiple PDF files into one document online. Reorder, preview and download. Free and private.",
      keywords: ["merge pdf", "combine pdf", "join pdf files"],
    },
  },
  {
    slug: "split-pdf",
    name: "Split PDF",
    tagline: "Separate a PDF into multiple documents",
    description:
      "Split a PDF into separate files by page range, or explode it into one file per page. Each part downloads as its own PDF.",
    category: "pdf",
    icon: "Scissors",
    op: "splitPdf",
    endpoint: "convert",
    accept: "application/pdf",
    multiple: false,
    featured: true,
    requiresAi: false,
    options: [
      { key: "mode", label: "Split mode", type: "select", default: "ranges", choices: [
        { value: "ranges", label: "By range (e.g. 1-3, 4-8)" },
        { value: "each", label: "Every page separately" },
      ] },
      { key: "range", label: "Ranges", type: "text", default: "1-", help: "Only used in range mode. Example: 1-3,5,8-10" },
    ],
    seo: {
      title: "Split PDF — Extract Pages & Separate Documents Online",
      description: "Split a PDF by page range or into single pages. Free, instant and no file size surprises.",
      keywords: ["split pdf", "extract pages from pdf", "separate pdf pages"],
    },
  },
  {
    slug: "compress-pdf",
    name: "Compress PDF",
    tagline: "Reduce PDF file size",
    description:
      "Shrink PDFs with three levels of compression. Light mode rewrites the file without touching content; stronger levels re-encode page images and are lossy.",
    category: "pdf",
    icon: "Shrink",
    op: "compressPdf",
    endpoint: "convert",
    accept: "application/pdf",
    multiple: false,
    featured: true,
    requiresAi: false,
    options: [
      { key: "level", label: "Compression level", type: "select", default: "light", choices: [
        { value: "light", label: "Light — lossless rewrite" },
        { value: "balanced", label: "Balanced — image re-encode" },
        { value: "strong", label: "Strong — smallest file" },
      ] },
    ],
    seo: {
      title: "Compress PDF — Reduce PDF File Size Online Free",
      description: "Compress PDF files online. Choose a light lossless rewrite or stronger image re-encoding for smaller files.",
      keywords: ["compress pdf", "reduce pdf file size", "pdf compressor"],
    },
  },
  {
    slug: "rotate-pdf",
    name: "Rotate PDF",
    tagline: "Fix page orientation",
    description:
      "Rotate every page or a selected subset by 90, 180 or 270 degrees. Rotations stack if a page is turned twice.",
    category: "pdf",
    icon: "RotateCw",
    op: "rotatePdf",
    endpoint: "convert",
    accept: "application/pdf",
    multiple: false,
    featured: false,
    requiresAi: false,
    options: [
      { key: "angle", label: "Rotation", type: "select", default: "90", choices: [
        { value: "90", label: "90° clockwise" },
        { value: "180", label: "180°" },
        { value: "270", label: "270° clockwise" },
      ] },
      { key: "pages", label: "Pages (blank = all)", type: "text", default: "", help: "Example: 1,3,5-7" },
    ],
    seo: {
      title: "Rotate PDF — Fix Page Orientation Online",
      description: "Rotate PDF pages by 90, 180 or 270 degrees. Free and instant.",
      keywords: ["rotate pdf", "turn pdf pages", "fix pdf orientation"],
    },
  },
  {
    slug: "extract-pages",
    name: "Extract Pages",
    tagline: "Keep only the pages you need",
    description:
      "Create a new PDF containing only the selected pages, in the order you list them.",
    category: "pdf",
    icon: "FileOutput",
    op: "extractPages",
    endpoint: "convert",
    accept: "application/pdf",
    multiple: false,
    featured: false,
    requiresAi: false,
    options: [
      { key: "pages", label: "Pages", type: "text", default: "1", help: "Example: 1,3,5-7" },
    ],
    seo: {
      title: "Extract Pages from PDF — Free Online Tool",
      description: "Extract specific pages from a PDF into a new document. Free, fast and private.",
      keywords: ["extract pages from pdf", "delete pdf pages", "select pdf pages"],
    },
  },
  {
    slug: "remove-pages",
    name: "Remove Pages",
    tagline: "Delete pages you do not need",
    description:
      "Remove one or more pages from a PDF and download the rest as a new document, in the original order.",
    category: "pdf",
    icon: "Scissors",
    op: "removePages",
    endpoint: "convert",
    accept: "application/pdf",
    multiple: false,
    featured: false,
    requiresAi: false,
    options: [
      { key: "pages", label: "Pages to remove", type: "text", default: "", help: "Example: 2 or 1,3,5-7" },
    ],
    seo: {
      title: "Remove Pages from PDF — Delete PDF Pages Online",
      description: "Delete specific pages from a PDF and download the remaining pages. Free, fast and private.",
      keywords: ["remove pages from pdf", "delete pdf pages", "pdf page remover"],
    },
  },
  {
    slug: "crop-pdf",
    name: "Crop PDF",
    tagline: "Trim page margins",
    description:
      "Crop every page by top, right, bottom and left margins in points (72 points = 1 inch) and download the trimmed PDF.",
    category: "pdf",
    icon: "Crop",
    op: "cropPdf",
    endpoint: "convert",
    accept: "application/pdf",
    multiple: false,
    featured: false,
    requiresAi: false,
    options: [
      { key: "top", label: "Top margin (pt)", type: "number", default: 36 },
      { key: "right", label: "Right margin (pt)", type: "number", default: 36 },
      { key: "bottom", label: "Bottom margin (pt)", type: "number", default: 36 },
      { key: "left", label: "Left margin (pt)", type: "number", default: 36 },
    ],
    seo: {
      title: "Crop PDF — Trim PDF Margins Online",
      description: "Crop PDF pages by margins and download the trimmed document. Free, fast and private.",
      keywords: ["crop pdf", "trim pdf margins", "pdf cropper"],
    },
  },
  {
    slug: "reorder-pages",
    name: "Reorder Pages",
    tagline: "Organize pages in a new order",
    description:
      "Rearrange the pages of a PDF into the order you list. Every page must appear exactly once.",
    category: "pdf",
    icon: "ArrowUpDown",
    op: "reorderPages",
    endpoint: "convert",
    accept: "application/pdf",
    multiple: false,
    featured: false,
    requiresAi: false,
    options: [
      { key: "order", label: "New page order", type: "text", default: "", help: "Example for 3 pages: 3,1,2" },
    ],
    seo: {
      title: "Reorder PDF Pages — Organize PDF Online",
      description: "Rearrange PDF pages into a new order and download the result. Free, fast and private.",
      keywords: ["reorder pdf pages", "organize pdf", "rearrange pdf pages"],
    },
  },
  {
    slug: "pdf-metadata",
    name: "PDF Metadata",
    tagline: "Set title, author and keywords",
    description:
      "Update the document title, author, subject and keywords stored inside the PDF. Empty fields keep their current values.",
    category: "pdf",
    icon: "Info",
    op: "pdfMetadata",
    endpoint: "convert",
    accept: "application/pdf",
    multiple: false,
    featured: false,
    requiresAi: false,
    options: [
      { key: "title", label: "Title", type: "text", default: "" },
      { key: "author", label: "Author", type: "text", default: "" },
      { key: "subject", label: "Subject", type: "text", default: "" },
      { key: "keywords", label: "Keywords (comma separated)", type: "text", default: "" },
    ],
    seo: {
      title: "Edit PDF Metadata — Title, Author, Keywords Online",
      description: "Update PDF title, author, subject and keywords and download the updated document. Free and private.",
      keywords: ["edit pdf metadata", "pdf title author", "pdf properties"],
    },
  },
  {
    slug: "sign-pdf",
    name: "Sign PDF",
    tagline: "Add your signature stamp",
    description:
      "Stamp your typed signature at the bottom of a page with an optional date line. This is a visual signature stamp, not a cryptographic digital signature.",
    category: "pdf",
    icon: "PenLine",
    op: "signPdf",
    endpoint: "convert",
    accept: "application/pdf",
    multiple: false,
    featured: false,
    requiresAi: false,
    options: [
      { key: "signature", label: "Your name (signature)", type: "text", default: "" },
      { key: "page", label: "Page (0 = last page)", type: "number", default: 0 },
      { key: "dateLine", label: "Date line (optional)", type: "text", default: "" },
    ],
    seo: {
      title: "Sign PDF — Add a Signature Stamp Online",
      description: "Add a typed signature stamp to a PDF page and download the signed document. Free and private.",
      keywords: ["sign pdf", "add signature to pdf", "pdf signature"],
    },
  },
  {
    slug: "resize-pdf",
    name: "Resize PDF Pages",
    tagline: "Scale pages to A4, Letter or A5",
    description:
      "Scale every page to a standard paper size while keeping portrait or landscape orientation.",
    category: "pdf",
    icon: "Scaling",
    op: "resizePages",
    endpoint: "convert",
    accept: "application/pdf",
    multiple: false,
    featured: false,
    requiresAi: false,
    options: [
      { key: "size", label: "Page size", type: "select", default: "a4", choices: [
        { value: "a4", label: "A4" },
        { value: "letter", label: "Letter" },
        { value: "a5", label: "A5" },
      ] },
    ],
    seo: {
      title: "Resize PDF Pages — A4, Letter, A5 Online",
      description: "Scale PDF pages to A4, Letter or A5 and download the resized document. Free and private.",
      keywords: ["resize pdf", "pdf page size", "scale pdf to a4"],
    },
  },
  {
    slug: "pdf-to-html",
    name: "PDF to HTML",
    tagline: "Convert PDF to a web page",
    description:
      "Convert a PDF into a clean HTML document with headings, paragraphs and tables preserved as markup.",
    category: "convert",
    icon: "Code",
    op: "pdfToHtml",
    endpoint: "convert",
    accept: "application/pdf",
    multiple: false,
    featured: false,
    requiresAi: false,
    options: [],
    seo: {
      title: "PDF to HTML — Convert PDF to Web Page Online",
      description: "Convert PDF to HTML markup with structure preserved. Free, fast and private.",
      keywords: ["pdf to html", "convert pdf to webpage"],
    },
  },
  {
    slug: "pdf-to-csv",
    name: "PDF to CSV",
    tagline: "Tables and text as CSV",
    description:
      "Extract text and table rows from a PDF into a CSV file you can open in any spreadsheet app.",
    category: "convert",
    icon: "Table",
    op: "pdfToCsv",
    endpoint: "convert",
    accept: "application/pdf",
    multiple: false,
    featured: false,
    requiresAi: false,
    options: [],
    seo: {
      title: "PDF to CSV — Extract PDF Tables to CSV Online",
      description: "Convert PDF tables and text to CSV for spreadsheets. Free, fast and private.",
      keywords: ["pdf to csv", "extract pdf table to csv"],
    },
  },
  {
    slug: "page-numbers",
    name: "Add Page Numbers",
    tagline: "Number pages automatically",
    description:
      "Stamp page numbers onto every page with a custom format such as \"Page 3 of 12\".",
    category: "pdf",
    icon: "Hash",
    op: "addPageNumbers",
    endpoint: "convert",
    accept: "application/pdf",
    multiple: false,
    featured: false,
    requiresAi: false,
    options: [
      { key: "format", label: "Format", type: "text", default: "Page {n} of {total}", help: "Use {n} for the number and {total} for the page count" },
      { key: "startAt", label: "Start numbering at", type: "number", default: 1 },
      { key: "skipFirst", label: "Skip the first page", type: "toggle", default: false },
    ],
    seo: {
      title: "Add Page Numbers to PDF Online",
      description: "Add custom page numbers to any PDF. Choose the format and starting number.",
      keywords: ["add page numbers pdf", "number pdf pages", "pdf page numbering"],
    },
  },
  {
    slug: "watermark",
    name: "Add Watermark",
    tagline: "Stamp text across every page",
    description:
      "Overlay a diagonal text watermark on every page, with adjustable size and opacity.",
    category: "pdf",
    icon: "Droplets",
    op: "addWatermark",
    endpoint: "convert",
    accept: "application/pdf",
    multiple: false,
    featured: false,
    requiresAi: false,
    options: [
      { key: "text", label: "Watermark text", type: "text", default: "CONFIDENTIAL" },
      { key: "fontSize", label: "Font size", type: "number", default: 42 },
      { key: "opacity", label: "Opacity", type: "range", default: 0.15, min: 0.05, max: 0.8 },
    ],
    seo: {
      title: "Add Watermark to PDF — Text Watermark Online",
      description: "Add a diagonal text watermark to PDF pages. Adjust size and opacity. Free and instant.",
      keywords: ["watermark pdf", "add watermark pdf", "stamp pdf"],
    },
  },
  {
    slug: "ocr-image",
    name: "OCR Image",
    tagline: "Read text from photos and scans",
    description:
      "Optical character recognition for images and scans in any Tesseract language, with automatic language and orientation detection, quality-aware preprocessing, best-result selection and optional AI vision escalation. The editable Word export also embeds the source page images and extracted stamps/logos so nothing is lost. Exports editable Word (.docx), HTML, Markdown, JSON, Excel (.xlsx), CSV and plain text.",
    category: "ocr",
    icon: "ScanText",
    op: "ocrImage",
    endpoint: "ocr",
    accept: "image/jpeg,image/png",
    multiple: true,
    featured: true,
    requiresAi: false,
    options: [
      { key: "lang", label: "Language", type: "select", default: "auto", choices: OCR_LANGUAGES },
      {
        key: "extraLang",
        label: "Additional languages",
        type: "text",
        default: "",
        help: "Optional Tesseract codes, e.g. urd, fas or deu. Missing language data downloads on first use.",
      },
      {
        key: "autoRotate",
        label: "Auto-rotate pages",
        type: "toggle",
        default: true,
        help: "Detects sideways or upside-down scans and rotates them before OCR.",
      },
      {
        key: "upscale",
        label: "Upscale small images",
        type: "toggle",
        default: true,
      },
      {
        key: "ai",
        label: "AI vision OCR (premium)",
        type: "toggle",
        default: false,
        help: "Escalates low-confidence pages to a vision model for handwriting, stamps and complex layouts. Needs an AI provider; falls back to the built-in OCR automatically.",
      },
      {
        key: "embedImages",
        label: "Embed page images in Word",
        type: "toggle",
        default: true,
        help: "Keeps the scanned page image in the .docx next to the editable text, so photos, stamps and seals are not lost.",
      },
    ],
    seo: {
      title: "OCR Image Online — Any Language, Editable Word Export",
      description: "Extract text from images and scans in English, Arabic, Urdu and many more languages. Download editable .docx, Excel, CSV, HTML, Markdown and JSON with confidence scores.",
      keywords: ["ocr online", "image to text", "arabic ocr", "ocr to word", "ocr any language"],
    },
  },
  {
    slug: "ocr-pdf",
    name: "OCR PDF",
    tagline: "Make scanned PDFs searchable and editable",
    description:
      "Run high-resolution OCR on every page of a scanned PDF in any Tesseract language, with automatic language and orientation detection, quality-aware preprocessing, best-result selection and optional AI vision escalation. Reuses existing digital text (ignoring junk text layers), keeps original pages untouched while adding a Unicode text layer, and exports a searchable PDF, editable Word (.docx), HTML, Markdown, JSON, Excel (.xlsx), CSV and plain text.",
    category: "ocr",
    icon: "FileSearch",
    op: "ocrPdf",
    endpoint: "ocr",
    accept: "application/pdf",
    multiple: false,
    featured: true,
    requiresAi: false,
    options: [
      { key: "lang", label: "Language", type: "select", default: "auto", choices: OCR_LANGUAGES },
      {
        key: "extraLang",
        label: "Additional languages",
        type: "text",
        default: "",
        help: "Optional Tesseract codes, e.g. urd, fas or deu. Missing language data downloads on first use.",
      },
      {
        key: "autoRotate",
        label: "Auto-rotate pages",
        type: "toggle",
        default: true,
        help: "Detects sideways or upside-down scans and rotates them before OCR.",
      },
      {
        key: "quality",
        label: "OCR quality",
        type: "select",
        default: "high",
        choices: [
          { value: "standard", label: "Standard — 200 DPI (faster)" },
          { value: "high", label: "High — 300 DPI" },
          { value: "maximum", label: "Maximum — 400 DPI (slowest)" },
        ],
        help: "Higher resolution reads small print and Arabic diacritics better. Maximum is the slowest.",
      },
      {
        key: "ai",
        label: "AI vision OCR (premium)",
        type: "toggle",
        default: false,
        help: "Escalates low-confidence pages to a vision model for handwriting, stamps and complex layouts. Needs an AI provider; falls back to the built-in OCR automatically.",
      },
      {
        key: "embedImages",
        label: "Embed page images in Word",
        type: "toggle",
        default: true,
        help: "Keeps the scanned page image in the .docx next to the editable text, so photos, stamps and seals are not lost.",
      },
    ],
    seo: {
      title: "OCR PDF — Searchable PDF & Editable Word, Any Language",
      description: "Run high-resolution OCR on scanned PDFs in English, Arabic, Urdu and many more languages. Download a searchable PDF plus editable .docx, Excel, CSV, HTML, Markdown and JSON.",
      keywords: ["ocr pdf", "scanned pdf to text", "searchable pdf", "ocr to word", "ocr arabic pdf"],
    },
  },
  {
    slug: "summarize",
    name: "Summarize Document",
    tagline: "Get the key points in seconds",
    description:
      "Produce a structured summary with the main points, key figures and action items. Every claim is anchored to the page it came from.",
    category: "intelligence",
    icon: "Sparkles",
    op: "summarize",
    endpoint: "intelligence",
    accept: "application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    multiple: false,
    featured: true,
    requiresAi: true,
    options: [
      { key: "length", label: "Summary length", type: "select", default: "standard", choices: [
        { value: "brief", label: "Brief (3 bullet points)" },
        { value: "standard", label: "Standard" },
        { value: "detailed", label: "Detailed" },
      ] },
    ],
    seo: {
      title: "AI PDF Summarizer — Summarize Documents Online",
      description: "Summarize PDF, Word and text documents with page-cited summaries. Key points, figures and action items.",
      keywords: ["pdf summarizer", "summarize document", "ai summary pdf", "document summary tool"],
    },
  },
  {
    slug: "extract-tables",
    name: "Extract Tables",
    tagline: "Pull structured tables out of PDFs",
    description:
      "Detect tables and export them as CSV or JSON with the source page number for every table.",
    category: "intelligence",
    icon: "Grid3x3",
    op: "extractTables",
    endpoint: "intelligence",
    accept: "application/pdf",
    multiple: false,
    featured: true,
    requiresAi: false,
    options: [
      {
        key: "aiRepair",
        label: "Verify tables with AI",
        type: "toggle",
        default: true,
        help: "When an AI provider is connected, low-confidence tables get a second pass that can re-balance cells. Values can never be added or removed.",
      },
    ],
    seo: {
      title: "Extract Tables from PDF — CSV & JSON Export",
      description: "Detect and extract tables from PDF documents. Download CSV or JSON with page references.",
      keywords: ["extract tables from pdf", "pdf table extraction", "pdf to structured data"],
    },
  },
  {
    slug: "extract-entities",
    name: "Extract Entities",
    tagline: "Pull names, dates, amounts and IDs",
    description:
      "Find names, organisations, emails, phone numbers, dates, monetary amounts, tax IDs and invoice numbers with their page references.",
    category: "intelligence",
    icon: "Tags",
    op: "extractEntities",
    endpoint: "intelligence",
    accept: "application/pdf,text/plain",
    multiple: false,
    featured: true,
    requiresAi: false,
    options: [],
    seo: {
      title: "Entity Extraction from Documents — Names, Dates, Amounts",
      description: "Extract structured entities from documents: emails, phone numbers, dates, amounts, invoice and tax numbers.",
      keywords: ["entity extraction", "extract invoice numbers", "document data extraction", "key information extraction"],
    },
  },
  {
    slug: "classify-document",
    name: "Classify Document",
    tagline: "Detect the document type automatically",
    description:
      "Identify whether a document is an invoice, contract, bank statement, CV, academic paper and more, with a confidence score.",
    category: "intelligence",
    icon: "Shapes",
    op: "classify",
    endpoint: "intelligence",
    accept: "application/pdf,text/plain",
    multiple: false,
    featured: false,
    requiresAi: false,
    options: [],
    seo: {
      title: "Document Classification — Detect Document Type Online",
      description: "Automatically classify documents as invoices, contracts, statements, CVs and more with confidence scores.",
      keywords: ["document classification", "detect document type", "invoice classifier"],
    },
  },
  {
    slug: "extract-fields",
    name: "Extract Fields to JSON",
    tagline: "Turn documents into structured records",
    description:
      "Extract business fields such as invoice number, total, due date and counterparty into JSON or CSV, keeping the page each value came from.",
    category: "intelligence",
    icon: "Braces",
    op: "extractFields",
    endpoint: "intelligence",
    accept: "application/pdf,text/plain",
    multiple: false,
    featured: true,
    requiresAi: false,
    options: [
      { key: "schema", label: "Fields (comma separated)", type: "text", default: "invoice_number, invoice_date, due_date, total, currency, vendor, customer", help: "Leave empty for a default invoice schema" },
    ],
    seo: {
      title: "Invoice Data Extractor — Documents to Structured JSON",
      description: "Extract invoice and contract fields into JSON or CSV with source page references. Batch-ready extraction.",
      keywords: ["invoice data extraction", "document to json", "structured data extraction", "invoice extractor"],
    },
  },
  {
    slug: "compare-documents",
    name: "Compare Documents",
    tagline: "Spot every meaningful difference",
    description:
      "Compare two documents and get added, removed and modified content, plus differences in dates, amounts and key clauses.",
    category: "intelligence",
    icon: "GitCompare",
    op: "compare",
    endpoint: "intelligence",
    accept: "application/pdf",
    multiple: true,
    featured: true,
    requiresAi: false,
    options: [],
    seo: {
      title: "Compare PDF Documents — Find Differences Online",
      description: "Compare two PDF or Word documents and see added, removed and changed content including dates and amounts.",
      keywords: ["compare pdf", "document comparison", "diff two pdf files", "contract comparison"],
    },
  },
  {
    slug: "translate",
    name: "Translate Document",
    tagline: "Translate with layout preserved",
    description:
      "Translate documents between English and Arabic while keeping headings, tables and paragraph structure aligned.",
    category: "language",
    icon: "Languages",
    op: "translate",
    endpoint: "intelligence",
    accept: "application/pdf,text/plain",
    multiple: false,
    featured: true,
    requiresAi: true,
    options: [
      { key: "target", label: "Translate to", type: "select", default: "ara", choices: [
        { value: "ara", label: "Arabic" },
        { value: "eng", label: "English" },
        { value: "fra", label: "French" },
        { value: "spa", label: "Spanish" },
        { value: "deu", label: "German" },
        { value: "zho", label: "Chinese" },
      ] },
    ],
    seo: {
      title: "Document Translator — PDF Translation English to Arabic",
      description: "Translate PDF and text documents to Arabic, English and more while preserving structure and tables.",
      keywords: ["pdf translator", "translate pdf to arabic", "document translation", "arabic translator"],
    },
  },

  {
    slug: "batch-convert",
    name: "Batch Convert",
    tagline: "Process many files in one job",
    description:
      "Run the same operation over dozens of files at once. Every file is processed independently, failures are reported per file, and the successful results are delivered as a single ZIP archive.",
    category: "convert",
    icon: "Layers",
    op: "batch",
    endpoint: "batch",
    accept: "application/pdf",
    multiple: true,
    featured: true,
    requiresAi: false,
    options: [
      { key: "operation", label: "Operation", type: "select", default: "pdfToDocx", choices: [
        { value: "pdfToDocx", label: "PDF to Word" },
        { value: "pdfToXlsx", label: "PDF to Excel" },
        { value: "pdfToText", label: "PDF to text" },
        { value: "pdfToImages", label: "PDF to images" },
        { value: "compressPdf", label: "Compress PDF" },
        { value: "pdfToCsv", label: "PDF to CSV" },
      ] },
    ],
    seo: {
      title: "Batch Convert Documents — Many Files to ZIP",
      description: "Convert or compress dozens of PDF files in one batch. Per-file status, failures reported, results delivered as a ZIP.",
      keywords: ["batch pdf conversion", "convert multiple pdf", "batch pdf to word", "bulk pdf converter"],
    },
  },
  {
    slug: "analyze-spreadsheet",
    name: "Analyze Spreadsheet",
    tagline: "Understand CSV and Excel data instantly",
    description:
      "Profile a CSV or Excel workbook: column types, totals, averages, distributions, missing values, duplicate rows and statistically unusual values — computed deterministically, not guessed.",
    category: "intelligence",
    icon: "ChartColumn",
    op: "analyzeSpreadsheet",
    endpoint: "spreadsheets",
    accept: "text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/plain",
    multiple: true,
    featured: true,
    requiresAi: false,
    options: [],
    seo: {
      title: "Spreadsheet Analyzer — CSV & Excel Statistics Online",
      description: "Analyse CSV and Excel files: column types, totals, averages, missing values, duplicates and anomaly detection. Export as JSON.",
      keywords: ["csv analyzer", "excel analysis", "spreadsheet statistics", "data profiling"],
    },
  },
  {
    slug: "generate-document",
    name: "Generate Document",
    tagline: "Create Word, Excel, PowerPoint or PDF files",
    description:
      "Build a professional document from a structured brief: headings, paragraphs, bullet lists and tables. Export to DOCX, XLSX, PPTX or PDF and edit the result in any office suite.",
    category: "intelligence",
    icon: "FilePlus",
    op: "generateDocument",
    endpoint: "generate",
    accept: "",
    multiple: false,
    featured: true,
    requiresAi: false,
    custom: "generate",
    options: [],
    seo: {
      title: "Document Generator — Create DOCX, PPTX, XLSX and PDF Online",
      description: "Generate business documents, reports and presentations from a structured brief. Export to Word, PowerPoint, Excel or PDF.",
      keywords: ["document generator", "create pdf online", "ai document generator", "make pptx"],
    },
  },
];

export const TOOLS_BY_SLUG = new Map(TOOLS.map((tool) => [tool.slug, tool]));

export const CATEGORY_LABELS: Record<ToolCategory, string> = {
  convert: "Convert",
  pdf: "PDF tools",
  ocr: "OCR & digitization",
  intelligence: "Document intelligence",
  language: "Translation",
};

export const CATEGORY_ORDER: ToolCategory[] = [
  "convert",
  "pdf",
  "ocr",
  "intelligence",
  "language",
];
