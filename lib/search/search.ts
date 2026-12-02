import { prisma } from "@/lib/db";
import { embed, toPgVector } from "@/lib/ai/gemini";
import { buildWhere, getPublicProfilesBySlugs, type DirectoryFilters } from "@/lib/profile/queries";
import type { PublicProfile } from "@/lib/profile/types";
import { matchReasons } from "./reasons";

/** Calibrated on Gemini embedding-001 @768: related 0.60-0.70, unrelated ~0.54. */
const MIN_SIM = 0.58;
const GAP_FROM_TOP = 0.045;
const FEATURED_BOOST = 0.01;
const MAX_QUERY = 200;

export interface SearchHit {
  profile: PublicProfile;
  score: number;
  reasons: string[];
  semantic: boolean;
}

export interface SearchResult {
  hits: SearchHit[];
  mode: "hybrid" | "keyword";
}

interface ScoreRow {
  slug: string;
  sim: number | null;
  fts: number;
  isFeatured: boolean;
}

/** Pure ranking step (unit tested): keep keyword hits and semantic hits close to the best one. */
export function rankRows(rows: ScoreRow[]): { slug: string; score: number; semantic: boolean }[] {
  const top = Math.max(0, ...rows.map((r) => r.sim ?? 0));
  // With exact keyword hits present, a meaning-only hit must be at least as close as the weakest keyword hit.
  const keywordSims = rows.filter((r) => r.fts > 0 && r.sim !== null).map((r) => r.sim as number);
  const floor = Math.max(MIN_SIM, top - GAP_FROM_TOP, keywordSims.length ? Math.min(...keywordSims) : 0);
  return rows
    .filter((r) => r.fts > 0 || (r.sim !== null && r.sim >= floor))
    .map((r) => ({
      slug: r.slug,
      score: (r.sim ?? 0) + 0.5 * Math.min(r.fts, 1) + (r.isFeatured ? FEATURED_BOOST : 0),
      semantic: r.fts === 0,
    }))
    .sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug));
}

/**
 * Hybrid search: Postgres full-text rank + pgvector cosine similarity over the
 * public-only searchText/embedding, with the same filters as the directory.
 * Falls back to keyword-only when embeddings are unavailable.
 */
export async function searchProfiles(rawQuery: string, filters: DirectoryFilters = {}, limit = 30): Promise<SearchResult> {
  const q = rawQuery.trim().slice(0, MAX_QUERY);
  if (!q) return { hits: [], mode: "keyword" };

  const candidates = await prisma.profile.findMany({ where: buildWhere(filters), select: { id: true } });
  if (candidates.length === 0) return { hits: [], mode: "keyword" };
  const ids = candidates.map((c) => c.id);

  const vector = await embed(q, "RETRIEVAL_QUERY");
  const rows = vector
    ? await prisma.$queryRaw<ScoreRow[]>`
        SELECT slug, "isFeatured",
          CASE WHEN embedding IS NULL THEN NULL ELSE 1 - (embedding <=> ${toPgVector(vector)}::vector) END AS sim,
          ts_rank_cd(to_tsvector('english', "searchText"), websearch_to_tsquery('english', ${q})) AS fts
        FROM profile WHERE id = ANY(${ids})`
    : await prisma.$queryRaw<ScoreRow[]>`
        SELECT slug, "isFeatured", NULL::float AS sim,
          ts_rank_cd(to_tsvector('english', "searchText"), websearch_to_tsquery('english', ${q})) AS fts
        FROM profile WHERE id = ANY(${ids})`;

  const ranked = rankRows(rows.map((r) => ({ ...r, sim: r.sim === null ? null : Number(r.sim), fts: Number(r.fts) }))).slice(0, limit);
  const profiles = await getPublicProfilesBySlugs(ranked.map((r) => r.slug));
  const hits = ranked.flatMap((r) => {
    const profile = profiles.get(r.slug);
    return profile ? [{ profile, score: r.score, semantic: r.semantic, reasons: matchReasons(profile, q, r.semantic) }] : [];
  });
  return { hits, mode: vector ? "hybrid" : "keyword" };
}
