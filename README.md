# Buildemics Student Directory

A public, searchable directory of Buildemics school students. Students log in, give consent, upload a resume or describe their projects, review an AI-drafted profile, and publish it. The directory, every profile page, and machine-readable versions of each profile are built so that search engines and AI assistants (ChatGPT, Claude, Perplexity) can read them.

- **Live:** `https://<deployment>.vercel.app` (link in the submission email)
- **Test login:** on `/login`, click **Try the demo student account**. No password is needed. The demo account is shared and resets after 30 minutes without activity.

## What it does

| Flow | Where |
|---|---|
| Sign up or log in (email and password), or use the one-click demo | `/login`, `/signup` |
| Consent: "Show my profile in the Buildemics public directory". Off by default, needs a guardian confirmation, can be withdrawn, and every change is logged | `/me` |
| Upload a resume PDF (scanned PDFs work too) and/or describe projects in plain words | `/me/edit` |
| The AI drafts the profile. Every field shows whether it was found in the upload, needs checking, or was written by the AI | `/me/edit` |
| Edit everything, choose per field what is public, show only "First L." | `/me/edit` |
| Publish, unpublish, or delete all data (including the stored resume) | `/me` |
| Directory: Buildemics Researchers first, filter by skill, subject, grade and work type, all in the URL | `/students` |
| Natural-language search with a reason for every match | `/students?q=hardware for farmers` |
| Profile page at its own URL, with share button and OG image | `/s/{slug}` |

## What makes it different

1. **The AI can't make things up.** After the model returns a draft, every value is checked against the uploaded text (`lib/ai/verify.ts`). Skills that are not in the source are removed and listed for the student. Projects, schools and names that can't be found are flagged. Emails and links must appear word for word. Headline and bio are labelled "written by AI". This is measured by an eval with messy fixtures (garbled two-column PDF text, Hindi-English mix, a prompt-injection resume, a college resume):

   | Fields correct | Skill recall | Project recall | Invented or injected values |
   |---|---|---|---|
   | 24/24 | 100% | 100% | **0** |

   Run it with `npm run eval`. The full table is in [eval/results.md](eval/results.md).

2. **Built for AI search, not only Google.** Each profile is available in four forms: server-rendered HTML with schema.org `ProfilePage` + `Person` JSON-LD (Researchers get `hasCredential`), markdown (`/s/{slug}.md`), and JSON (`/s/{slug}/data.json`). The site also has `llms.txt`, `llms-full.txt`, a natural-language search API (`/api/ask?q=`), a guide for agents (`/for-ai`), a sitemap, a robots.txt that welcomes AI crawlers, and IndexNow pings on every change. Each profile page has a **"How AI sees this profile"** panel that shows the student exactly what an AI reads.

3. **Consent and privacy for minors.**
   - When consent is withdrawn, the profile disappears from every surface on the next request. Its URL answers **410 Gone** with `noindex`, which is the strongest "remove this" signal for search engines and AI crawlers.
   - Hidden fields go through a single function (`toPublicProfile`), so they never reach HTML, JSON-LD, markdown, llms files, search text or embeddings.
   - Free text is checked too. If an AI-written bio says "a Class 11 student in Bengaluru" and the student hid their city, that value is redacted. In initials mode the URL slug never contains the surname.
   - Defaults are privacy-first: email and city start hidden.

4. **"Ask the directory".** Search is hybrid: Postgres full-text plus pgvector similarity on Gemini embeddings, using only public fields. Each result explains why it matched ("Skill: Arduino", "Research: …", or "related by meaning"). Unrelated queries return nothing instead of random students.

5. **Buildemics Researcher badge.** It shows the research title, mentor and cohort. Researchers are listed first, have their own filter, and carry a schema.org credential.

## Architecture

```
Next.js 16 (App Router, server components, server actions)  ── Vercel
 ├─ Better Auth (email + password, DB sessions)
 ├─ Prisma 7 + pg ── Neon Postgres 18 (+ pgvector, full-text search)
 ├─ Vercel Blob (private) ── uploaded resumes, never public
 ├─ Groq (openai/gpt-oss-120b, fallback 20b) ── structured extraction, strict JSON schema
 │    key pool: round-robin, 429 cool-down, dead-key skip
 └─ Gemini (free AI Studio) ── embeddings (768d) + OCR for scanned PDFs
```

Key files:

- `lib/ai/`: PDF text, OCR fallback, extraction prompt, evidence grounding (`verify.ts`, `evidence.ts`), Groq key pool
- `lib/profile/visibility.ts`: the only way data becomes public (`toPublicProfile`)
- `lib/profile/leaks.ts`: hidden values in free text
- `lib/search/`: hybrid ranking and match reasons
- `lib/seo/`: JSON-LD, markdown and JSON exports
- `proxy.ts`: 410 for withdrawn profiles
- `app/me/actions.ts`: consent, save, publish, unpublish, delete (all owner-scoped)

Public pages render on each request (no page cache), so a withdrawn profile can never be served from cache. The directory is small and each query is indexed.

**Everything runs on free tiers:** Vercel Hobby, Neon Free, Groq free, Gemini free, Vercel Blob free.

## Run locally

Requires Node 22 or newer. Locally, Node 20 also works through a small shim.

```bash
npm install
cp .env.example .env        # fill in the values (all free tiers)
npx prisma migrate deploy   # creates tables + pgvector
npm run db:seed             # 10 fictional students, 3 Researchers
npm run dev
```

| Script | What it does |
|---|---|
| `npm test` | 52 unit tests (grounding, privacy, slugs, search ranking, redirects) |
| `npm run test:e2e` | 20 Playwright tests (desktop + mobile), including the full consent → publish → revoke → 410 journey |
| `npm run eval` | Extraction quality eval against live Groq |
| `npm run admin:feature -- <slug> --title "…" --mentor "…" --cohort "…"` | Give or remove (`--off`) the Researcher badge |
| `npm run env:check` | Checks which env vars are set (never prints values) |

## Security notes

- Every profile mutation re-checks the session and touches only the caller's own profile.
- Rate limits are stored in Postgres (they work across serverless instances) for login, signup, demo login and AI import.
- PDFs are checked by magic bytes, limited to 4 MB and 8 pages, and stored in a private Blob store.
- Resume text is passed to the model as delimited data, the output must match a strict JSON schema, and the grounding step removes anything not in the source.
- JSON-LD is escaped against `</script>` injection. Links must be `http(s)`. The post-login redirect only allows same-site paths.

## Known limits / what's next

- Guardian consent is a checkbox. A real parental verification step (OTP to a parent) is next.
- Granting the Researcher badge is a CLI command for now. An admin screen is planned.
- Resumes are re-read on each upload. Extraction across multiple files is merged by the student in the editor.
