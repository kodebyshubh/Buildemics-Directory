"use server";

import { del } from "@vercel/blob";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { pingIndexNow } from "@/lib/indexnow";
import { profileInputSchema, publishBlockers } from "@/lib/profile/edit-schema";
import { reindexProfile } from "@/lib/profile/indexing";
import { findHiddenLeaks } from "@/lib/profile/leaks";
import { getOrCreateMyProfile } from "@/lib/profile/owner";
import { slugFitsName, uniqueSlug } from "@/lib/profile/slug";
import { formatDisplayName } from "@/lib/profile/visibility";
import { requireUser } from "@/lib/session";
import type { Prisma } from "@/lib/generated/prisma/client";

export interface ActionResult {
  ok: boolean;
  message: string;
  errors?: string[];
}

/** Every action re-checks the session and only ever touches the caller's own profile. */
async function myProfile() {
  const user = await requireUser();
  return getOrCreateMyProfile(user);
}

function refreshPublic(slug: string): void {
  revalidatePath("/me");
  revalidatePath("/students");
  revalidatePath(`/s/${slug}`);
  revalidatePath("/");
}

const consentSchema = z.object({ consent: z.boolean(), guardianConfirmed: z.boolean() });

export async function setConsentAction(input: { consent: boolean; guardianConfirmed: boolean }): Promise<ActionResult> {
  const parsed = consentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Invalid request." };
  const { consent, guardianConfirmed } = parsed.data;
  const profile = await myProfile();
  if (consent && !guardianConfirmed) {
    return { ok: false, message: "Please confirm a parent or guardian knows about your public profile." };
  }
  const wasLive = profile.status === "PUBLISHED" && profile.consentGiven;
  await prisma.$transaction([
    prisma.profile.update({
      where: { id: profile.id },
      data: consent
        ? { consentGiven: true, guardianConfirmed: true, consentAt: new Date() }
        : // Revoking consent takes the profile off every public surface immediately.
          { consentGiven: false, guardianConfirmed: false, status: "DRAFT", unpublishedAt: wasLive ? new Date() : profile.unpublishedAt },
    }),
    prisma.consentEvent.create({ data: { profileId: profile.id, action: consent ? "GRANTED" : "REVOKED", guardianConfirmed } }),
  ]);
  refreshPublic(profile.slug);
  if (wasLive && !consent) await pingIndexNow([`/s/${profile.slug}`]);
  return { ok: true, message: consent ? "Consent saved. You can now publish." : "Consent withdrawn. Your profile is no longer public." };
}

export async function saveProfileAction(raw: unknown): Promise<ActionResult> {
  const parsed = profileInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, message: "Please fix the highlighted fields.", errors: parsed.error.issues.map((i) => i.message) };
  }
  const profile = await myProfile();
  const { projects, links, aiFlags, ...fields } = parsed.data;
  // The URL must not reveal more of the name than the page does. Drafts follow the name;
  // a live profile only re-slugs when the student switches to initials (privacy beats link stability).
  const displayName = formatDisplayName(fields.fullName, fields.nameDisplay);
  const mayReslug = !profile.publishedAt || fields.nameDisplay === "FIRST_LAST_INITIAL";
  const slug =
    mayReslug && !slugFitsName(profile.slug, displayName)
      ? await uniqueSlug(displayName, async (s) => (await prisma.profile.count({ where: { slug: s, NOT: { id: profile.id } } })) > 0)
      : profile.slug;
  await prisma.$transaction([
    prisma.profile.update({
      where: { id: profile.id },
      data: { ...fields, slug, links: links as Prisma.InputJsonValue, aiFlags: aiFlags as Prisma.InputJsonValue },
    }),
    prisma.project.deleteMany({ where: { profileId: profile.id } }),
    prisma.project.createMany({
      data: projects.map((p, position) => ({ ...p, profileId: profile.id, position })),
    }),
  ]);
  const live = profile.status === "PUBLISHED" && profile.consentGiven;
  if (live) {
    await reindexProfile(profile.id);
    await pingIndexNow(slug === profile.slug ? [`/s/${slug}`] : [`/s/${slug}`, `/s/${profile.slug}`]);
  }
  refreshPublic(slug);
  if (slug !== profile.slug) refreshPublic(profile.slug);
  const leaks = findHiddenLeaks(fields, [fields.headline, fields.bio, ...projects.flatMap((p) => [p.title, p.summary, p.role])]);
  const base = live ? "Saved. Your public profile is updated." : "Draft saved.";
  if (leaks.length) {
    return {
      ok: true,
      message: `${base} Note: your text mentions ${leaks.join(", ")}, which you chose to hide. It shows as [hidden] publicly; edit the text to read naturally.`,
    };
  }
  return { ok: true, message: base };
}

export async function publishAction(): Promise<ActionResult> {
  const profile = await myProfile();
  const blockers = publishBlockers(profile);
  if (blockers.length) return { ok: false, message: "Not ready to publish yet.", errors: blockers };
  await prisma.profile.update({
    where: { id: profile.id },
    data: { status: "PUBLISHED", publishedAt: profile.publishedAt ?? new Date(), unpublishedAt: null },
  });
  await reindexProfile(profile.id);
  refreshPublic(profile.slug);
  await pingIndexNow([`/s/${profile.slug}`, "/students"]);
  return { ok: true, message: "Published! Your profile is live." };
}

export async function unpublishAction(): Promise<ActionResult> {
  const profile = await myProfile();
  if (profile.status !== "PUBLISHED") return { ok: true, message: "Already private." };
  await prisma.profile.update({ where: { id: profile.id }, data: { status: "DRAFT", unpublishedAt: new Date() } });
  refreshPublic(profile.slug);
  await pingIndexNow([`/s/${profile.slug}`]);
  return { ok: true, message: "Unpublished. The public page now says the profile was removed." };
}

/** Deletes the profile, projects, uploads (including stored resume files) and consent log. */
export async function deleteMyDataAction(): Promise<void> {
  const profile = await myProfile();
  const uploads = await prisma.upload.findMany({ where: { profileId: profile.id, blobUrl: { not: null } }, select: { blobUrl: true } });
  const urls = uploads.map((u) => u.blobUrl).filter((u): u is string => Boolean(u));
  if (urls.length) {
    try {
      await del(urls);
    } catch {
      // Blob cleanup is retried on next delete; the DB rows are removed regardless.
    }
  }
  const wasLive = profile.status === "PUBLISHED";
  await prisma.profile.delete({ where: { id: profile.id } });
  refreshPublic(profile.slug);
  if (wasLive) await pingIndexNow([`/s/${profile.slug}`]);
  redirect("/me?deleted=1");
}
