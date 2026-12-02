import { del, put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { extractProfile, ExtractionError } from "@/lib/ai/extract";
import { InvalidPdfError, MAX_PDF_BYTES, pdfToText } from "@/lib/ai/pdf";
import { getOrCreateMyProfile } from "@/lib/profile/owner";
import { clientIp, hit } from "@/lib/rate-limit";
import { getSessionUser } from "@/lib/session";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_NOTES = 8_000;
const MAX_BODY = MAX_PDF_BYTES + MAX_NOTES * 4 + 64 * 1024;
const RUNS_PER_HOUR = 8;

function fail(status: number, error: string) {
  return NextResponse.json({ ok: false, error }, { status });
}

/** Keeps only the newest stored resume per student (older files are deleted from Blob). */
async function storeResume(profileId: string, bytes: Uint8Array): Promise<string | null> {
  const old = await prisma.upload.findMany({ where: { profileId, kind: "RESUME", blobUrl: { not: null } }, select: { id: true, blobUrl: true } });
  try {
    const blob = await put(`resumes/${profileId}/resume.pdf`, Buffer.from(bytes), { access: "private", contentType: "application/pdf", addRandomSuffix: true });
    if (old.length) {
      await del(old.map((u) => u.blobUrl as string)).catch(() => undefined);
      await prisma.upload.updateMany({ where: { id: { in: old.map((u) => u.id) } }, data: { blobUrl: null } });
    }
    return blob.url;
  } catch {
    return null;
  }
}

/**
 * POST multipart: file (PDF, optional) + notes (text about projects, optional).
 * Returns a verified draft for the review screen. Nothing is published here.
 */
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return fail(401, "Please log in first.");
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return fail(413, "Upload is too large. PDFs must be under 4 MB.");

  // Counted before any work, so failed PDFs and parallel requests use up the quota too.
  const allowed = (await hit(`import:user:${user.id}`, RUNS_PER_HOUR, 3600)) && (await hit(`import:ip:${await clientIp()}`, 30, 3600));
  if (!allowed) return fail(429, "You have used the AI 8 times this hour. Edit by hand or try again later.");
  const profile = await getOrCreateMyProfile(user);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail(400, "Upload could not be read. Files must be under 4 MB.");
  }
  const file = form.get("file");
  const notes = String(form.get("notes") ?? "").trim().slice(0, MAX_NOTES);
  const hasFile = file instanceof File && file.size > 0;
  if (!hasFile && notes.length < 40) return fail(400, "Upload a resume PDF or write a few lines about your work.");
  if (hasFile && file.size > MAX_PDF_BYTES) return fail(413, "PDF is larger than 4 MB.");

  const parts: string[] = [];
  let mode: "TEXT" | "VISION" | null = null;
  if (hasFile) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    try {
      const pdf = await pdfToText(bytes);
      mode = pdf.mode;
      parts.push(pdf.text);
    } catch (error: unknown) {
      return fail(422, error instanceof InvalidPdfError ? error.message : "Could not read this PDF.");
    }
    // Stored privately (never linked publicly) so the student can re-run extraction later.
    const blobUrl = await storeResume(profile.id, bytes);
    await prisma.upload.create({
      data: { profileId: profile.id, kind: "RESUME", blobUrl, fileName: file.name.slice(0, 120), extractedText: parts[0], mode },
    });
  }
  if (notes) {
    parts.push(`Student's own notes about their work:\n${notes}`);
    await prisma.upload.create({ data: { profileId: profile.id, kind: "TEXT", extractedText: notes, mode: "TEXT" } });
  }

  const started = Date.now();
  try {
    const result = await extractProfile(parts.join("\n\n"));
    await prisma.extractionRun.create({
      data: { profileId: profile.id, model: result.model, ok: true, durationMs: Date.now() - started },
    });
    return NextResponse.json({ ok: true, draft: result.profile, model: result.model, mode });
  } catch (error: unknown) {
    const message = error instanceof ExtractionError ? error.userMessage : "The AI could not read this upload.";
    await prisma.extractionRun.create({
      data: {
        profileId: profile.id,
        model: "n/a",
        ok: false,
        durationMs: Date.now() - started,
        error: (error instanceof Error ? error.message : String(error)).slice(0, 300),
      },
    });
    return fail(502, message);
  }
}
