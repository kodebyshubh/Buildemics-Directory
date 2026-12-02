/** Gemini (free AI Studio key): embeddings for search and transcription of scanned PDFs. */

const BASE = "https://generativelanguage.googleapis.com/v1beta/models";
export const EMBED_DIMS = 768;
const EMBED_MODEL = "gemini-embedding-001";

export type EmbedTask = "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY";

function apiKey(): string | null {
  return process.env.GEMINI_API_KEY?.trim() || null;
}

export function isEmbeddingEnabled(): boolean {
  return apiKey() !== null;
}

/** Returns a 768-dim vector, or null when no key / API failure (callers fall back to keyword search). */
export async function embed(text: string, task: EmbedTask): Promise<number[] | null> {
  const key = apiKey();
  if (!key || !text.trim()) return null;
  try {
    const res = await fetch(`${BASE}/${EMBED_MODEL}:embedContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        content: { parts: [{ text: text.slice(0, 8000) }] },
        taskType: task,
        outputDimensionality: EMBED_DIMS,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { embedding?: { values?: number[] } };
    const values = body.embedding?.values;
    return values && values.length === EMBED_DIMS ? normalizeVector(values) : null;
  } catch {
    return null;
  }
}

/** Reduced-dimension Gemini embeddings are not unit length; normalise for cosine. */
export function normalizeVector(v: number[]): number[] {
  const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / norm);
}

export function toPgVector(v: number[]): string {
  return `[${v.map((x) => Number(x.toFixed(6))).join(",")}]`;
}

/** Reads a scanned/image PDF and returns its text. Used only when the PDF has no text layer. */
export async function transcribePdf(bytes: Uint8Array): Promise<string> {
  const key = apiKey();
  if (!key) throw new Error("Scanned PDF needs GEMINI_API_KEY for OCR");
  const model = process.env.GEMINI_VISION_MODEL?.trim() || "gemini-flash-latest";
  const res = await fetch(`${BASE}/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { inline_data: { mime_type: "application/pdf", data: Buffer.from(bytes).toString("base64") } },
            {
              text: "Transcribe all text in this document exactly as written, in reading order. Output plain text only. Do not summarise, translate or add anything.",
            },
          ],
        },
      ],
      generationConfig: { temperature: 0 },
    }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) throw new Error(`OCR failed (${res.status})`);
  const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  return (body.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("\n").trim();
}
