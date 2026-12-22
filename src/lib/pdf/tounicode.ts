import { inflateSync } from "node:zlib";
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFRawStream,
  PDFRef,
} from "pdf-lib";

type CMap = Map<number, number[]>;

const ARABIC_DIGIT = /[\u0660-\u0669\u06F0-\u06F9]/;

function isDigit(codePoint: number): boolean {
  return (
    (codePoint >= 0x30 && codePoint <= 0x39) || ARABIC_DIGIT.test(String.fromCodePoint(codePoint))
  );
}

function unitsOfHex(hex: string): number[] {
  const clean = hex.replace(/[^0-9A-Fa-f]/g, "");
  const units: number[] = [];
  for (let i = 0; i + 4 <= clean.length; i += 4) {
    units.push(parseInt(clean.slice(i, i + 4), 16));
  }
  if (clean.length % 4 === 2) units.push(parseInt(clean.slice(-2), 16));
  return units;
}

function hexOf(units: number[]): string {
  return units.map((unit) => unit.toString(16).padStart(4, "0")).join("");
}

function parseToUnicode(text: string): CMap {
  const map: CMap = new Map();
  for (const block of text.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const match of block[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g)) {
      map.set(parseInt(match[1], 16), unitsOfHex(match[2]));
    }
  }
  for (const block of text.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    const pattern = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(?:<([0-9A-Fa-f]+)>|\[([^\]]*)\])/g;
    for (const match of block[1].matchAll(pattern)) {
      const low = parseInt(match[1], 16);
      const high = parseInt(match[2], 16);
      if (match[4] !== undefined) {
        const items = [...match[4].matchAll(/<([0-9A-Fa-f]+)>/g)].map((entry) => unitsOfHex(entry[1]));
        for (let code = low; code <= high; code++) {
          const destination = items[code - low];
          if (destination) map.set(code, destination);
        }
      } else {
        const start = unitsOfHex(match[3]);
        for (let code = low; code <= high; code++) {
          const destination = start.slice();
          if (destination.length > 0) {
            destination[destination.length - 1] =
              (destination[destination.length - 1] + (code - low)) & 0xffff;
          }
          map.set(code, destination);
        }
      }
    }
  }
  return map;
}

function buildToUnicode(map: CMap): string {
  const entries = [...map.entries()].sort((a, b) => a[0] - b[0]);
  let out =
    "/CIDInit /ProcSet findresource begin\n" +
    "12 dict begin\nbegincmap\n" +
    "/CIDSystemInfo\n<< /Registry (Adobe)\n/Ordering (UCS)\n/Supplement 0\n>> def\n" +
    "/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n" +
    "1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n";
  for (let start = 0; start < entries.length; start += 100) {
    const chunk = entries.slice(start, start + 100);
    out += `${chunk.length} beginbfchar\n`;
    for (const [code, destination] of chunk) {
      out += `<${code.toString(16).padStart(4, "0")}> <${hexOf(destination)}>\n`;
    }
    out += "endbfchar\n";
  }
  return out + "endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n";
}

function parseTrueTypeCmap(bytes: Buffer): Map<number, number> {
  const result: Map<number, number> = new Map();
  if (bytes.length < 12 || bytes.toString("hex", 0, 4) !== "00010000") return result;
  const tableCount = bytes.readUInt16BE(4);
  let cmapOffset = 0;
  for (let index = 0; index < tableCount; index++) {
    const entry = 12 + index * 16;
    if (bytes.toString("ascii", entry, entry + 4) === "cmap") {
      cmapOffset = bytes.readUInt32BE(entry + 8);
      break;
    }
  }
  if (cmapOffset === 0) return result;

  const recordCount = bytes.readUInt16BE(cmapOffset + 2);
  for (let record = 0; record < recordCount; record++) {
    const offset = cmapOffset + 4 + record * 8;
    const subtable = cmapOffset + bytes.readUInt32BE(offset + 4);
    const format = bytes.readUInt16BE(subtable);
    if (format === 4) {
      const segments = bytes.readUInt16BE(subtable + 6) / 2;
      let cursor = subtable + 14;
      const endCodes: number[] = [];
      const startCodes: number[] = [];
      const deltas: number[] = [];
      const rangeOffsets: number[] = [];
      for (let i = 0; i < segments; i++) endCodes.push(bytes.readUInt16BE(cursor + i * 2));
      cursor += segments * 2 + 2;
      for (let i = 0; i < segments; i++) startCodes.push(bytes.readUInt16BE(cursor + i * 2));
      cursor += segments * 2;
      for (let i = 0; i < segments; i++) deltas.push(bytes.readInt16BE(cursor + i * 2));
      cursor += segments * 2;
      const rangeBase = cursor;
      for (let i = 0; i < segments; i++) rangeOffsets.push(bytes.readUInt16BE(cursor + i * 2));
      for (let i = 0; i < segments; i++) {
        for (let code = startCodes[i]; code <= endCodes[i] && code !== 0xffff; code++) {
          let glyph: number;
          const rangeOffset = rangeOffsets[i];
          if (rangeOffset === 0) {
            glyph = (code + deltas[i]) & 0xffff;
          } else {
            const glyphOffset = rangeBase + i * 2 + rangeOffset + (code - startCodes[i]) * 2;
            glyph = bytes.readUInt16BE(glyphOffset);
            if (glyph !== 0) glyph = (glyph + deltas[i]) & 0xffff;
          }
          if (glyph !== 0 && !result.has(glyph)) result.set(glyph, code);
        }
      }
    } else if (format === 12) {
      const groups = bytes.readUInt32BE(subtable + 12);
      let cursor = subtable + 16;
      for (let group = 0; group < groups; group++) {
        const start = bytes.readUInt32BE(cursor);
        const end = bytes.readUInt32BE(cursor + 4);
        const startGlyph = bytes.readUInt32BE(cursor + 8);
        cursor += 12;
        for (let code = start; code <= end; code++) {
          const glyph = (startGlyph + (code - start)) & 0xffff;
          if (glyph !== 0 && !result.has(glyph)) result.set(glyph, code);
        }
      }
    }
  }
  return result;
}

function streamBytes(object: PDFRawStream): Buffer {
  let bytes = Buffer.from(object.contents ?? object.getContents());
  const filter = object.dict.get(PDFName.of("Filter"))?.toString() ?? "";
  if (/FlateDecode/.test(filter)) bytes = inflateSync(bytes);
  return bytes;
}

function repairMap(map: CMap, glyphDigits: Map<number, number>): boolean {
  let changed = false;
  for (const [code, destination] of map) {
    if (destination.length !== 1) continue;
    const current = destination[0];
    const truth = glyphDigits.get(code);
    if (truth === undefined) continue;
    if (isDigit(current) && isDigit(truth) && current !== truth) {
      map.set(code, [truth]);
      changed = true;
    }
  }
  for (const [glyph, codePoint] of glyphDigits) {
    if (!isDigit(codePoint) || map.has(glyph)) continue;
    map.set(glyph, [codePoint]);
    changed = true;
  }
  return changed;
}

/**
 * Some PDF generators ship an incomplete or wrong ToUnicode table, so numbers
 * in an otherwise fine Arabic/Urdu line extract as the wrong digits. The
 * embedded TrueType `cmap` still describes the real glyphs, so digit mappings
 * are corrected from it before pdf.js reads the document.
 */
export async function repairToUnicode(data: Uint8Array): Promise<Uint8Array> {
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(data, {
      updateMetadata: false,
      ignoreEncryption: true,
      throwOnInvalidObject: false,
    });
  } catch {
    return data;
  }

  const context = doc.context;
  const seen = new Set<string>();
  let changed = false;

  for (const page of doc.getPages()) {
    const resources = page.node.Resources();
    if (!resources) continue;
    const fonts = resources.lookupMaybe(PDFName.of("Font"), PDFDict);
    if (!fonts) continue;
    for (const key of fonts.keys()) {
      const font = fonts.lookupMaybe(key, PDFDict);
      if (!font || font.get(PDFName.of("Subtype"))?.toString() !== "/Type0") continue;
      const descendants = font.get(PDFName.of("DescendantFonts"));
      const toUnicodeRef = font.get(PDFName.of("ToUnicode"));
      if (!descendants || !toUnicodeRef) continue;
      const identity = toUnicodeRef.toString();
      if (seen.has(identity)) continue;
      seen.add(identity);

      try {
        const descendantArray = context.lookup(descendants) as PDFArray;
        const cidFont = context.lookup(descendantArray.get(0)) as PDFDict;
        const descriptor = cidFont.get(PDFName.of("FontDescriptor"));
        if (!descriptor) continue;
        const descriptorDict = context.lookup(descriptor) as PDFDict;
        const fontFile = descriptorDict.get(PDFName.of("FontFile2"));
        if (!fontFile) continue;
        const glyphDigits = parseTrueTypeCmap(
          streamBytes(context.lookup(fontFile) as PDFRawStream),
        );
        if (glyphDigits.size === 0) continue;

        const toUnicode = context.lookup(toUnicodeRef) as PDFRawStream;
        const map = parseToUnicode(streamBytes(toUnicode).toString("latin1"));
        if (!repairMap(map, glyphDigits)) continue;

        const replacement = context.flateStream(Buffer.from(buildToUnicode(map), "latin1"));
        if (toUnicodeRef instanceof PDFRef) context.assign(toUnicodeRef, replacement);
        else font.set(PDFName.of("ToUnicode"), replacement);
        changed = true;
      } catch {
        continue;
      }
    }
  }

  if (!changed) return data;
  try {
    return await doc.save();
  } catch {
    return data;
  }
}
