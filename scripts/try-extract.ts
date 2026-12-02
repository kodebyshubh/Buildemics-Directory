import "dotenv/config";
import { readFile } from "node:fs/promises";
import { pdfToText } from "../lib/ai/pdf";
import { extractProfile } from "../lib/ai/extract";

/** Dev tool: npx tsx scripts/try-extract.ts <file.pdf|file.txt> -> prints the verified draft. */
async function main(): Promise<void> {
  const file = process.argv[2];
  if (!file) throw new Error("usage: tsx scripts/try-extract.ts <file>");
  const bytes = new Uint8Array(await readFile(file));
  const t0 = Date.now();
  const source = file.endsWith(".pdf") ? await pdfToText(bytes) : { text: new TextDecoder().decode(bytes), pages: 1, mode: "TEXT" };
  process.stdout.write(`read: ${source.mode}, ${source.pages} page(s), ${source.text.length} chars, ${Date.now() - t0} ms\n`);
  const t1 = Date.now();
  const result = await extractProfile(source.text);
  process.stdout.write(`model: ${result.model}, chunks: ${result.chunks}, ${Date.now() - t1} ms\n`);
  process.stdout.write(`${JSON.stringify(result.profile, null, 2)}\n`);
}

main().catch((e: unknown) => {
  process.stderr.write(`${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}\n`);
  process.exitCode = 1;
});
