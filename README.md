# DocuMind

**Author: Abdullah**

Enterprise Agentic RAG research assistant. Sign in with Google, upload PDFs / DOCX / TXT / Markdown documents, and ask questions that get grounded, citation-backed answers with a hallucination check, per-query observability, and offline evaluation. Built entirely on free tiers.

## Pages

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Landing page (shadcn/ui + Framer Motion, both open source) with Google sign-in |
| `/app` | Signed in | Private workspace: upload, chat, citations, quota badge, sign out |
| `/dashboard` | Signed in | Per-user latency, token cost, recent queries and Ragas scores |
| `/usage` | Public | Aggregate token consumption across **all** users (no PII) |
| `/privacy` | Public | Privacy policy — data stored in the US region |

## Architecture

```
                           ┌────────────────────────────────────────────┐
 User ── upload ─────────► │ Ingestion: parse → chunk (~600 tok / 15%   │
   │                        │ overlap) → embed (gemini-embedding-001, 768d)│
   │                        │ → Supabase pgvector + full-text            │
   │                        └────────────────────────────────────────────┘
   │
   │ chat query
   ▼
 ┌─────────────┐   ┌─────────────────────────────────────────────────────┐
 │ /api/chat   ├──►│ Agentic pipeline (lib/agent/multihop.ts)            │
 └─────────────┘   │ rewrite → hybrid retrieve (RRF) → Cohere rerank (   │
                    │ fallback on quota) → grounded generation (citations)│
                    │ → multi-hop evidence check (max 2) → grounding audit│
                    └─────────────────────────────────────────────────────┘
                                    │
                                    ▼  every call
                    ┌─────────────────────────────────────────────────────┐
                    │ Langfuse tracing + query_logs (latency, tokens,     │
                    │ cost) → /dashboard · Ragas offline eval → eval_runs │
                    └─────────────────────────────────────────────────────┘
```

Guardrails: retrieved content is wrapped in delimited `<context>` blocks and instruction-like patterns are neutralized before prompting (`lib/guardrails/sanitize.ts`).

Every account is isolated: documents, conversations and query logs are scoped by `user_id`. The public usage endpoint only exposes aggregate totals.

## 1. Database (Supabase, free tier)

1. Create a project at [supabase.com](https://supabase.com) with the Postgres provider. Choose a **US region** so the privacy page is accurate.
2. Enable the vector extension and run **`supabase_schema.sql`** in the SQL editor. It creates/updates `documents`, `chunks` (pgvector 768 + HNSW + full-text), `conversations`, `messages`, `query_logs`, `eval_runs`, `profiles`, `app_settings`, the search RPCs, the quota RPCs (`check_quota`, `consume_tokens`), the public `public_usage()` aggregate, and the new-user trigger.
3. Run **`supabase_seed.sql`** to seed settings, backfill profiles for existing auth users, and apply the admin allow-list.

Both SQL files are idempotent — re-running them is safe.

## 2. Google sign-in (Supabase Auth)

### Google Cloud Console → APIs & Services → Credentials

Create an **OAuth 2.0 Client ID** of type **Web application**.

**Authorized JavaScript origins**

```
http://localhost:3000
https://documind.nitrr.in
```

**Authorized redirect URIs** — this must be the **Supabase** callback, not the app callback:

```
https://nrlkmumxfpgdtwikmktj.supabase.co/auth/v1/callback
```

Replace `nrlkmumxfpgdtwikmktj` with your own project ref if you use a different Supabase project.

### Supabase Dashboard → Authentication

1. **Providers → Google**: enable it and paste the Google Client ID and Client Secret.
2. **URL Configuration**:
   - **Site URL**: `https://documind.nitrr.in` (use `http://localhost:3000` only for local development).
   - **Redirect URLs** (add all that apply):
     ```
     http://localhost:3000/auth/callback
     https://documind.nitrr.in/auth/callback
     ```
3. The app exchanges the OAuth code at `/auth/callback` and stores the session in cookies.

### Environment variables

```bash
cp env.local.example .env.local   # then fill in the values
npm install
npm run dev
```

Add at minimum:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
GEMINI_API_KEY=...
COHERE_API_KEY=...

NEXT_PUBLIC_SITE_URL=https://documind.nitrr.in
NEXT_PUBLIC_CONTACT_EMAIL=abdullahsknitrr@gmail.com   # shown on quota exhaustion
ADMIN_EMAILS=abdullahsknitrr@gmail.com                # comma-separated
DEFAULT_TOKEN_LIMIT=5000
EVAL_API_KEY=                               # optional, for eval/run_eval.py
```

Open <https://documind.nitrr.in> (or <http://localhost:3000> locally), click **Continue with Google**, and the workspace opens at `/app`.

## 3. Token quota

Each new Google account gets `DEFAULT_TOKEN_LIMIT` tokens (default `5000`). The chat route checks the quota before any LLM call and charges `tokens_in + tokens_out` after each answer.

When the budget is exhausted the API returns HTTP `429` and the chat UI shows:

> Usage limit reached. Please tell the admin to reset your quota or contact the developer.

### Reset a quota

**Option A — admin API** (caller must be an admin):

```bash
curl -X POST https://documind.nitrr.in/api/admin/reset \
  -H "Content-Type: application/json" \
  -H "Cookie: <your-signed-in-cookie>" \
  -d '{"email":"user@example.com","tokenLimit":5000}'
```

Admins are accounts with `profiles.is_admin = true` or an email listed in `ADMIN_EMAILS`.

**Option B — SQL editor**:

```sql
update profiles
set tokens_used = 0, token_limit = 5000, updated_at = now()
where email = 'user@example.com';
```

You can also change the default for future accounts:

```sql
update app_settings set value = '10000' where key = 'default_token_limit';
```

## 4. Tests & build

```bash
npm test          # unit tests: chunking, RRF, prompts, guardrails, auth/quota helpers
npm run build
```

## Offline evaluation (Ragas)

```bash
pip install -r eval/requirements.txt
export EVAL_API_KEY=<same value as the app env>
python eval/run_eval.py                 # docs localhost:3000
python eval/run_eval.py --url <deployed-url>
```

The script sends `Authorization: Bearer $EVAL_API_KEY` to the authenticated APIs, ingests `eval/sample_docs/`, asks the 18 questions in `eval/test_set.json` through `/api/chat`, scores them with Ragas (Gemini as judge), and stores the run in `eval_runs` via `/api/eval-runs`. Eval documents are global (`user_id is null`) and are never mixed with a real user's workspace.

## Deploying

Production URL: **https://documind.nitrr.in** · Admin: **abdullahsknitrr@gmail.com**

1. Push this repository to GitHub.
2. Import it into [Vercel](https://vercel.com) (framework preset: Next.js).
3. Add all keys from `env.local.example` as environment variables in Vercel. Set `NEXT_PUBLIC_SITE_URL=https://documind.nitrr.in`, `ADMIN_EMAILS=abdullahsknitrr@gmail.com`, and `NEXT_PUBLIC_CONTACT_EMAIL=abdullahsknitrr@gmail.com`.
4. In Supabase → Authentication → URL Configuration, set **Site URL** to `https://documind.nitrr.in` and add `https://documind.nitrr.in/auth/callback` to the redirect list (keep the localhost URL for development).
5. In Supabase → Authentication → Providers → Google, enable the provider and paste the Client ID + Client Secret from the downloaded OAuth JSON.
6. In Google Cloud Console, add `https://documind.nitrr.in` to Authorized JavaScript origins and `https://nrlkmumxfpgdtwikmktj.supabase.co/auth/v1/callback` to Authorized redirect URIs.
7. Deploy.

> **Secrets:** the downloaded `client_secret_*.json` is git-ignored. Never commit it; paste its values into the Supabase Google provider settings (and Vercel only if a future integration needs them).

## Project structure

- `app/` — routes: landing (`/`), workspace (`/app`), dashboard (`/dashboard`), public usage (`/usage`), privacy (`/privacy`), auth callback, API handlers.
- `components/landing/` — public landing page.
- `components/auth/` — Google button, user menu, quota badge.
- `lib/auth.ts`, `lib/auth-shared.ts`, `lib/quota.ts` — session/profile helpers, quota checks and shared messages.
- `lib/ingest/` — parse, chunk, embed, index.
- `lib/retrieve/` — vector + FTS (user-scoped), reciprocal rank fusion.
- `lib/agent/` — rewrite, generate, grounding, multi-hop orchestrator, prompts.
- `lib/guardrails/` — prompt-injection sanitization.
- `lib/rerank/` — Cohere rerank with quota fallback.
- `lib/observability/` — Langfuse tracing (no-op when unset).
- `supabase_schema.sql` — full schema, RPCs, triggers and RLS.
- `supabase_seed.sql` — settings, profile backfill and admin allow-list.
- `eval/` — Ragas offline evaluation harness.
