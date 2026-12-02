import "dotenv/config";
import { put, del } from "@vercel/blob";
import { parseKeyList } from "../lib/env";

/** Smoke-tests every external key. Prints key positions and statuses, never values. */
async function checkGroq(): Promise<void> {
  const keys = parseKeyList(process.env.GROQ_API_KEYS);
  const modelSets: string[][] = [];
  for (const [i, key] of keys.entries()) {
    const res = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${key}` },
    });
    const body = res.ok ? ((await res.json()) as { data: { id: string; active?: boolean }[] }) : null;
    const ids = body?.data.filter((m) => m.active !== false).map((m) => m.id) ?? [];
    modelSets.push(ids);
    process.stdout.write(`Groq key #${i + 1}: HTTP ${res.status}, ${ids.length} models\n`);
  }
  const all = [...new Set(modelSets.flat())].sort();
  process.stdout.write(`Groq models available: ${all.join(", ")}\n`);
}

async function checkGemini(): Promise<void> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return void process.stdout.write("Gemini: no key (FTS fallback)\n");
  const res = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        content: { parts: [{ text: "student who did climate research" }] },
        outputDimensionality: 768,
      }),
    },
  );
  const body = (await res.json()) as { embedding?: { values: number[] }; error?: { message: string } };
  process.stdout.write(
    `Gemini embedding: HTTP ${res.status}, dims ${body.embedding?.values.length ?? 0}${body.error ? `, ${body.error.message}` : ""}\n`,
  );
}

async function checkBlob(): Promise<void> {
  const blob = await put(`healthcheck/${Date.now()}.txt`, "ok", {
    access: "private",
    addRandomSuffix: true,
  });
  await del(blob.url);
  process.stdout.write("Vercel Blob: put + delete OK\n");
}

async function main(): Promise<void> {
  for (const [name, fn] of [
    ["groq", checkGroq],
    ["gemini", checkGemini],
    ["blob", checkBlob],
  ] as const) {
    try {
      await fn();
    } catch (error: unknown) {
      process.stdout.write(`${name} FAILED: ${error instanceof Error ? error.message : String(error)}\n`);
      process.exitCode = 1;
    }
  }
}

void main();
