export type AutomationOption = {
  key: string;
  label: string;
  type: "text" | "number" | "select";
  default: string | number;
  choices?: { value: string; label: string }[];
};

export type AutomationOp = {
  op: string;
  label: string;
  description: string;
  options: AutomationOption[];
};

export const AUTOMATION_OPS: AutomationOp[] = [
  {
    op: "pdfToText",
    label: "PDF to text",
    description: "Extract the text of every page with page markers.",
    options: [],
  },
  {
    op: "pdfToDocx",
    label: "PDF to Word",
    description: "Rebuild the document as an editable .docx file.",
    options: [],
  },
  {
    op: "pdfToXlsx",
    label: "PDF to Excel",
    description: "Move detected tables into a workbook.",
    options: [],
  },
  {
    op: "pdfToCsv",
    label: "PDF to CSV",
    description: "Export the extracted text as CSV.",
    options: [],
  },
  {
    op: "compressPdf",
    label: "Compress PDF",
    description: "Re-encode the file to reduce its size.",
    options: [
      {
        key: "level",
        label: "Level",
        type: "select",
        default: "balanced",
        choices: [
          { value: "light", label: "Light" },
          { value: "balanced", label: "Balanced" },
          { value: "strong", label: "Strong" },
        ],
      },
    ],
  },
  {
    op: "rotatePdf",
    label: "Rotate PDF",
    description: "Turn every page by the given angle.",
    options: [
      {
        key: "angle",
        label: "Angle",
        type: "select",
        default: "90",
        choices: [
          { value: "90", label: "90°" },
          { value: "180", label: "180°" },
          { value: "270", label: "270°" },
        ],
      },
    ],
  },
  {
    op: "extractPages",
    label: "Extract pages",
    description: "Keep only the pages you name, for example 1-3,5.",
    options: [{ key: "pages", label: "Pages", type: "text", default: "1" }],
  },
  {
    op: "addPageNumbers",
    label: "Add page numbers",
    description: "Stamp a page number on every page.",
    options: [{ key: "format", label: "Format", type: "text", default: "Page {n} of {total}" }],
  },
  {
    op: "addWatermark",
    label: "Add watermark",
    description: "Overlay a text watermark on every page.",
    options: [{ key: "text", label: "Text", type: "text", default: "CONFIDENTIAL" }],
  },
];

export const AUTOMATION_OPS_BY_NAME = new Map(AUTOMATION_OPS.map((op) => [op.op, op]));
