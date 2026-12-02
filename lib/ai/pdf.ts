import { extractLinks, extractText, getDocumentProxy } from "unpdf";
import { transcribePdf } from "./gemini";

// PDF.js expects the ES2025 global `Iterator` (Node 22+). Shim it on older runtimes (local Node 20).
const g = globalThis as { Iterator?: unknown };
if (typeof g.Iterator === "undefined") {
  g.Iterator = { prototype: Object.getPrototypeOf(Object.getPrototypeOf([][Symbol.iterator]())) };
}

// Vercel caps request bodies at 4.5 MB, so 4 MB leaves room for the multipart envelope.
export const MAX_PDF_BYTES = 4 * 1024 * 1024;
const MIN_CHARS_PER_PAGE = 120;
const MAX_PAGES = 8;

export class InvalidPdfError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidPdfError";
  }
}

/** Checks the magic bytes, not the file name or the browser-sent MIME type. */
export function assertPdf(bytes: Uint8Array): void {
  if (bytes.byteLength === 0) throw new InvalidPdfError("The file is empty.");
  if (bytes.byteLength > MAX_PDF_BYTES) throw new InvalidPdfError("PDF is larger than 4 MB.");
  const head = new TextDecoder().decode(bytes.slice(0, 1024));
  if (!head.includes("%PDF-")) throw new InvalidPdfError("That file is not a PDF.");
}

/** Collapses whitespace noise from PDF text layers without losing line structure. */
export function tidyText(text: string): string {
  return text
    .replace(/\u0000/g, "")
    .replace(/[ \t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Clickable http(s) link annotations (mailto and others skipped), deduped, max 20. */
async function hyperlinks(doc: Parameters<typeof extractLinks>[0]): Promise<string[]> {
  try {
    const { links } = await extractLinks(doc);
    const flat = (links as unknown[]).flat(2).filter((u): u is string => typeof u === "string");
    return [...new Set(flat.filter((u) => /^https?:\/\//i.test(u)))].slice(0, 20);
  } catch {
    return [];
  }
}

export interface PdfText {
  text: string;
  pages: number;
  mode: "TEXT" | "VISION";
}

/**
 * Text layer first (fast, free). If the PDF is a scan (almost no text per page),
 * fall back to Gemini OCR so photographed or scanned resumes still work.
 */
export async function pdfToText(bytes: Uint8Array): Promise<PdfText> {
  assertPdf(bytes);
  let pages = 1;
  let text = "";
  try {
    const doc = await getDocumentProxy(new Uint8Array(bytes));
    pages = doc.numPages;
    if (pages > MAX_PAGES) throw new InvalidPdfError(`Please upload a resume of ${MAX_PAGES} pages or fewer.`);
    const out = await extractText(doc, { mergePages: true });
    text = tidyText(Array.isArray(out.text) ? out.text.join("\n") : out.text);
    const links = await hyperlinks(doc);
    // Resumes often hide URLs behind "GitHub"/"LinkedIn" labels; add them so they count as source.
    if (links.length) text = `${text}\n\nLinks in document:\n${links.join("\n")}`;
  } catch (error: unknown) {
    if (error instanceof InvalidPdfError) throw error;
    throw new InvalidPdfError("Could not read this PDF. Is it password protected or damaged?");
  }
  if (text.length >= MIN_CHARS_PER_PAGE * Math.min(pages, 2)) return { text, pages, mode: "TEXT" };

  const ocr = tidyText(await transcribePdf(bytes));
  if (!ocr) throw new InvalidPdfError("No readable text found in this PDF.");
  return { text: ocr, pages, mode: "VISION" };
}
