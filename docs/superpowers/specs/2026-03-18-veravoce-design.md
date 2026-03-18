# VeraVoce — Design Specification

**Date:** 2026-03-18
**Status:** Draft
**Project:** anti-ai-humanizer

---

## 1. Overview

VeraVoce is a web app that analyzes LinkedIn content for AI-generated writing patterns and produces a more human, authentic version. It targets LinkedIn creators, consultants, marketers, and personal branding professionals who use AI for drafts but want to maintain a personal voice.

**Core value proposition:** Paste text up to 3000 characters, get a radar visualization of AI signals, specific rule-by-rule feedback, and an AI-powered rewrite that sounds human.

**Emotional thesis:** Calm competence. The app feels like a premium editor for LinkedIn professionals — not an aggressive AI detector.

---

## 2. Architecture

### 2.1 Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, React 19) |
| Styling | Tailwind CSS v4 + shadcn/ui (base-nova) |
| Charts | Recharts (radar chart) |
| Auth + Database | Supabase (Auth + Postgres) |
| AI Rewriting | Anthropic Claude API (direct, `@anthropic-ai/sdk`) |
| Deployment | Vercel |

### 2.2 Two-Level Engine

**Level 1 — Analyzer (deterministic, client-side)**

Runs in the browser with zero latency. Takes the input text and passes it through 25 rules organized in 6 categories. Outputs an array of `findings` — each finding contains the violated rule ID, text position (start/end index), severity (warning/critical), explanation, and a static suggestion.

Also computes a radar score per axis (0-100) and an aggregated overall score.

**Level 2 — Humanizer (AI, server-side)**

A Next.js API Route (`/api/humanize`) calls the Anthropic Claude API with:
- System prompt containing all Anti-AI Rules (banned vocabulary, structural patterns, authenticity principles)
- The original text + Level 1 findings as context
- Instructions to rewrite preserving meaning while eliminating AI signals

Returns: humanized text.

The radar score is always deterministic (Level 1 only) — it never depends on the AI call.

---

## 3. Pages and User Flow

### 3.1 Route Map

```
/                    → Homepage (hero + CTA)
/analisi             → Analysis workspace (free: 1 analysis, then gate)
/auth/login          → Login
/auth/register       → Registration
/auth/callback       → OAuth callback (Supabase code exchange)
/dashboard           → User dashboard (protected)
/regole              → Anti-AI rules library (public)
```

### 3.2 Primary User Flow

```
Homepage → CTA "Analizza il mio testo"
  → /analisi (textarea + 3000 char counter)
  → User pastes text → clicks "Analizza"
  → Level 1 analyzer runs client-side (instant)
  → Shows: radar + findings + text highlights
  → For AI rewrite → auth check
     → Not logged in: show gate "Registrati per la versione umanizzata"
     → Logged in: call Claude API → show humanized text + diff
```

### 3.3 Freemium Gating

- **First visit:** 1 free analysis (radar + findings) without registration. Result saved in localStorage.
- **AI rewrite:** Always requires auth.
- **Subsequent analyses:** Require registration.
- **Free analysis counter:** localStorage-based (sufficient for MVP, not anti-abuse).

### 3.4 Page Specifications

#### Homepage (`/`)

Two-column hero layout:
- **Left:** pill badge ("25 regole Anti-AI"), oversized headline with one keyword in brand blue, subtitle, two CTAs (primary: "Analizza il mio testo", secondary: "Come funziona"), benefit row below CTAs
- **Right:** radar preview card with demo data and synthetic insight

Design: `#F3F4F9` background, `#FFFFFF` cards, `#326FF5` brand blue, oversized headline (72-88px desktop), generous whitespace.

#### Analysis Workspace (`/analisi`)

**Desktop layout:** Two columns
- Left: original text with inline highlights (colored underlines per severity)
- Right: radar chart + explanation list + suggestions

**Mobile layout:** Stacked — textarea, radar, rules list, rewrite

Each highlight in the text opens a tooltip/panel showing:
- Which Anti-AI rule was triggered
- Plain explanation
- Suggested modification

**Humanized version section (post-auth):**
- Original text
- Revised text
- Highlighted differences
- Buttons: "Copia testo finale", "Rigenera proposta", "Vedi regole applicate"

#### Auth Pages (`/auth/login`, `/auth/register`)

Registration fields:
- Full name (required)
- Email (required)
- LinkedIn profile URL (optional)
- Password (required)
- Google OAuth button as alternative

Same visual style as homepage: centered wide card, soft borders, whitespace, reassuring copy.

Password: use Supabase default minimum (6 characters). No additional complexity rules for MVP.

#### OAuth Callback (`/auth/callback`)

Server-side route handler that exchanges the OAuth `code` query parameter for a Supabase session using `supabase.auth.exchangeCodeForSession(code)`, then redirects to `/analisi`.

#### Dashboard (`/dashboard`, protected)

- Analysis history with score per analysis
- Average "humanity" score
- Recurring patterns (rules the user violates most often)
- Quick resume of recent revisions

**Empty states:** When the user has 0 analyses, show a centered illustration with "Non hai ancora analizzato nessun testo" and a CTA to `/analisi`. Score trend chart and recurring patterns are hidden until at least 2 analyses exist.

#### Rules Library (`/regole`, public)

- 25 cards, one per rule
- Each card: rule name, explanation, before/after example
- Editorial, didactic, simple tone
- Public page (SEO-friendly for organic traffic)

---

## 4. Data Model (Supabase)

### 4.1 Tables

```sql
-- User profiles (extends Supabase Auth)
CREATE TABLE profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name   TEXT NOT NULL,
  linkedin_url TEXT,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Saved analyses
CREATE TABLE analyses (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES profiles(id) ON DELETE CASCADE,
  original_text   TEXT NOT NULL,
  char_count      INT NOT NULL,
  radar_scores    JSONB NOT NULL,
  overall_score   INT NOT NULL,
  findings        JSONB NOT NULL,
  humanized_text  TEXT,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Anti-AI rules (seeded at deploy)
CREATE TABLE rules (
  id          TEXT PRIMARY KEY,
  category    TEXT NOT NULL,
  name        TEXT NOT NULL,
  description TEXT NOT NULL,
  example_bad TEXT NOT NULL,
  example_good TEXT NOT NULL,
  severity    TEXT NOT NULL CHECK (severity IN ('warning', 'critical')),
  radar_axis  TEXT NOT NULL,
  sort_order  INT NOT NULL
);
```

### 4.2 JSONB Schemas

**`radar_scores`:**
```json
{
  "stereotyped_phrases": 72,
  "generic_tone": 45,
  "abstractness": 60,
  "artificial_structure": 30,
  "standard_cta": 85,
  "redundancy": 20
}
```

**`findings`:**
```json
[
  {
    "rule_id": "vocab_panorama",
    "start_index": 0,
    "end_index": 25,
    "matched_text": "Nel panorama digitale odierno",
    "severity": "critical",
    "explanation": "Questa apertura e' il segnale AI piu' riconoscibile.",
    "suggestion": "Sostituisci con un dato specifico o un riferimento temporale concreto."
  }
]
```

### 4.3 Row Level Security

- `profiles`: Users can only read/update their own row.
- `analyses`: Users can only read/insert/delete their own rows.
- `rules`: Public read access for all.

---

## 5. The 25 Anti-AI Rules

### Category 1: Banned Vocabulary (8 rules) → axis: `stereotyped_phrases`

| ID | Rule | Detection | Severity |
|---|---|---|---|
| `vocab_panorama` | "Nel panorama [anything]" | Regex: `/nel panorama\b/i` | critical |
| `vocab_sfruttare` | Sfruttare/Massimizzare/Ottimizzare without context | Word match + no specific data in same sentence | warning |
| `vocab_fondamentale` | Fondamentale/Essenziale/Cruciale without explanation | Word match + no "perche'" in sentence | warning |
| `vocab_frontiere` | "Esplorare nuove frontiere" | Exact regex | critical |
| `vocab_mondo_evoluzione` | "In un mondo in continua evoluzione" | Exact regex | critical |
| `vocab_innovativo` | Innovativo/Rivoluzionario/Disruptive without evidence | Word match + no numbers/data | warning |
| `vocab_implementare` | Potenziare/Implementare/Integrare without specifics | Word match + no "come" | warning |
| `vocab_filler` | "E' importante sottolineare" / "Vale la pena notare" / "Nel contesto attuale" | Multiple regex | critical |

### Category 2: Structural Patterns (5 rules) → axis: `artificial_structure`

| ID | Rule | Detection | Severity |
|---|---|---|---|
| `struct_liste_simmetriche` | Lists with 5+ items of similar length | Count bullet points + stddev of item character length < 15 chars | warning |
| `struct_voce_passiva` | Systematic passive voice | Regex: "sono stati/e", "e' stato/a", "vengono" + past participle patterns | warning |
| `struct_hook_banale` | Banal hook with generic rhetorical question | Regex on first 2 lines: "Vuoi..?", "Ti sei mai chiesto..?", "Sei pronto..?" | critical |
| `struct_ripetizione_circolare` | Opening and closing repeat the same concept | Jaccard similarity on keywords between first and last sentence > 0.4 | warning |
| `struct_cta_multiple` | More than 1 CTA per post | Count CTA patterns in last 20% of text: "segui", "commenta", "scrivi", "scarica", "attiva" | critical |

### Category 3: Tone and Authenticity (5 rules) → axis: `generic_tone`

| ID | Rule | Detection | Severity |
|---|---|---|---|
| `tone_no_prima_persona` | No first person usage | Frequency of "io/ho/mio/mi" < 1 per 200 chars | warning |
| `tone_brochure` | Corporate brochure tone | Density of generic adjectives: "eccellente", "significativo", "efficace", "straordinario" | warning |
| `tone_no_voce` | No personal voice or colloquial expressions | Heuristic: no sentences shorter than 5 words, no interjections ("guarda", "ecco", "beh", "insomma", "dai"), no sentences starting with "E " or "Ma " | warning |
| `tone_best_practice` | Cites "best practice" instead of personal experience | Regex: "best practice", "secondo gli esperti", "le ricerche dimostrano" | critical |
| `tone_motivazionale` | Generic motivational closing | Regex on last 2 lines: "il successo", "il futuro", "non arrenderti", "inizia oggi" | warning |

### Category 4: Specificity (4 rules) → axis: `abstractness`

| ID | Rule | Detection | Severity |
|---|---|---|---|
| `spec_no_numeri` | No numbers or data in the text | Count digits and percentages — if 0, flag | critical |
| `spec_claim_vago` | Vague claims without concrete data | Phrases with "diverse aziende", "molti clienti", "vari progetti" without numbers | warning |
| `spec_no_timeline` | No specific time reference | Absence of dates, "settimana scorsa", month names | warning |
| `spec_generico` | Content that "could be anyone's" | Count capitalized words (non sentence-initial, non-"I") + known tool/platform names (LinkedIn, Google, HubSpot, Salesforce, etc.) — if 0 matches, flag | critical |

### Category 5: CTA and Closing (2 rules) → axis: `standard_cta`

| ID | Rule | Detection | Severity |
|---|---|---|---|
| `cta_generica` | Generic CTA ("Cosa ne pensi?", "Segui per altri contenuti") | Regex on last 3 lines | warning |
| `cta_chiusura_ripetuta` | Closing reformulates the opening | Jaccard similarity between last sentence keywords and first sentence keywords > 0.4 | warning |

### Category 6: Redundancy (1 rule) → axis: `redundancy`

| ID | Rule | Detection | Severity |
|---|---|---|---|
| `redund_paragrafo_circolare` | Paragraph opens and closes with same concept | Per paragraph: Jaccard keyword similarity between first and last sentence > 0.35 | warning |

### 5.1 Radar Score Calculation

Each axis score (0-100): `min(100, (sum_of_severity_weights / max_expected) * 100)`

Where `sum_of_severity_weights` = sum of weights for each finding on that axis.

Severity weights: `critical` = 1.5, `warning` = 1.0

**`max_expected` per axis:**

| Axis | max_expected | Rationale |
|---|---|---|
| `stereotyped_phrases` | 6 | 8 rules but unlikely to hit all in 3000 chars |
| `generic_tone` | 4 | 5 rules, some mutually exclusive |
| `abstractness` | 4 | 4 rules |
| `artificial_structure` | 4 | 5 rules but balanced items rare together |
| `standard_cta` | 2 | 2 rules |
| `redundancy` | 2 | 1 rule but can fire per-paragraph |

Overall score: simple average of 6 axis scores.

The score represents "how much the text looks AI-generated" — 0 is fully human, 100 is fully AI-patterned.

---

## 6. API Routes

### 6.1 `/api/humanize` (POST, authenticated)

**Request:**
```json
{
  "text": "Nel panorama digitale odierno...",
  "findings": [{ "rule_id": "vocab_panorama", ... }],
  "radar_scores": { "stereotyped_phrases": 72, ... },
  "overall_score": 55
}
```

**Processing:**
1. Validate auth via Supabase session cookie
2. Validate text length <= 3000 chars
3. Call Anthropic Claude API (`claude-sonnet-4-20250514`, `max_tokens: 4096`, `temperature: 0.7`, no streaming — response returned as complete JSON)
4. Save full analysis to `analyses` table (text, scores, findings, humanized_text)
5. Return humanized text

**Timeout:** 30s for Claude API call. If exceeded, return 504.

**Error responses:**

| Status | Condition | Body |
|---|---|---|
| 400 | Text empty or > 3000 chars | `{ "error": "text_invalid", "message": "..." }` |
| 401 | No valid session | `{ "error": "unauthorized" }` |
| 429 | Anthropic rate limit | `{ "error": "rate_limited", "message": "Riprova tra qualche secondo." }` |
| 500 | Anthropic API error | `{ "error": "ai_error", "message": "Errore nella generazione. Riprova." }` |
| 504 | Anthropic timeout | `{ "error": "timeout", "message": "La richiesta ha impiegato troppo tempo." }` |

No retry strategy on the server — the client shows the error message and offers a "Riprova" button.

**Success response (200):**
```json
{
  "humanized_text": "Da quando LinkedIn ha cambiato...",
  "analysis_id": "uuid"
}
```

### 6.2 `/api/analyses` (GET, authenticated)

**Query parameters:**
- `page` (int, default: 1)
- `limit` (int, default: 20, max: 50)

**Response (200):**
```json
{
  "analyses": [
    {
      "id": "uuid",
      "original_text": "...",
      "overall_score": 55,
      "char_count": 1200,
      "has_humanized": true,
      "created_at": "2026-03-18T10:00:00Z"
    }
  ],
  "total": 42,
  "page": 1,
  "limit": 20
}
```

**Errors:** 401 if unauthenticated.

### 6.3 `/api/analyses/[id]` (GET, authenticated)

**Response (200):**
```json
{
  "id": "uuid",
  "original_text": "...",
  "char_count": 1200,
  "radar_scores": { ... },
  "overall_score": 55,
  "findings": [ ... ],
  "humanized_text": "...",
  "created_at": "2026-03-18T10:00:00Z"
}
```

**Errors:** 401 if unauthenticated. 404 if analysis not found or belongs to another user.

### 6.4 "Rigenera proposta" Behavior

Regeneration calls `/api/humanize` again with the same text and findings. It creates a new `analyses` row (separate entry in history). No limit on regenerations beyond normal API rate limits.

### 6.5 Rate Limiting

No app-level rate limiting for MVP. Cost exposure is managed by the Anthropic API key's own rate limits. If costs become a concern post-launch, add per-user limits (e.g., 20 rewrites/day) via a counter in the `profiles` table.

---

## 7. Claude System Prompt (for Humanizer)

```
Sei un editor esperto di contenuti LinkedIn. Il tuo compito e' riscrivere il testo
dell'utente eliminando ogni segnale di scrittura AI, seguendo rigorosamente
queste regole Anti-AI:

VOCABOLARIO VIETATO:
- Mai usare: "nel panorama", "sfruttare", "massimizzare", "ottimizzare",
  "fondamentale", "essenziale", "cruciale", "esplorare nuove frontiere",
  "in un mondo in continua evoluzione", "innovativo", "rivoluzionario",
  "disruptive", "potenziare", "implementare", "integrare",
  "e' importante sottolineare", "vale la pena notare", "nel contesto attuale",
  "strategia innovativa", "approccio olistico"

REGOLE STRUTTURALI:
- Niente liste simmetriche da 5 punti. Liste asimmetriche con dettagli specifici.
- Voce attiva, prima persona. Mai voce passiva sistematica.
- Hook specifico con numero/dato/tensione narrativa. Mai domande retoriche generiche.
- Mai ripetere il concetto iniziale alla fine.
- Una sola CTA per post.

PRINCIPI:
- Test del caffe': ogni frase deve suonare come qualcosa che diresti a un collega.
- Specificita' ossessiva: numeri, nomi, date, tool, aziende concrete.
- Esperienza > Teoria: racconta cosa hai fatto, non le best practice.
- Imperfezioni strategiche: frasi brevi, frammentate. Funzionano.
- Linguaggio dell'autore: modi di dire, voce personale, non neutro.

L'utente ha incollato un testo con questi problemi specifici rilevati dall'analisi:
{findings_summary}

Riscrivi il testo mantenendo il senso originale ma eliminando tutti i segnali AI.
Non aggiungere contenuto inventato. Non aggiungere dati che non esistono nel testo.
Dove mancano dati specifici, lascia placeholder come [inserisci dato] o [nome azienda].
Tono: professionale, accessibile, diretto. Mai da brochure.
```

---

## 8. Design System

### 8.1 Colors

| Token | Value | Usage |
|---|---|---|
| Background | `#F3F4F9` | Page background |
| Surface | `#FFFFFF` | Cards, inputs |
| Primary text | `#0D1427` | Headings, body |
| Secondary text | `#64748B` | Descriptions, meta |
| Brand blue | `#326FF5` | CTAs, highlights, accented words |
| Blue hover | `#275FE0` | Button hover state |
| Soft border | `#E5EAF3` | Card borders |
| Soft badge bg | `#F8FAFF` | Badge backgrounds |
| Positive | `#0F766E` | Good scores, human signals |
| Warning | `#B45309` | Warning severity findings |
| Critical | `#DC2626` | Critical severity findings |

### 8.2 Typography

- Font: Geist Sans (already configured in the project)
- H1: 72-88px, bold, compact line-height, keyword in brand blue
- H2: 36-44px
- H3: 24-30px
- Body: 18px, generous line-height
- Small: 14-16px
- Geist Mono for code/scores/IDs

### 8.3 Components

- **Cards:** border-radius 24-28px, very light border (`#E5EAF3`), near-imperceptible shadow
- **CTA Primary:** solid blue, white text, pill shape, arrow icon right
- **CTA Secondary:** outline blue, white background, same height as primary
- **Badges:** very light background, soft border, small icon, blue-gray text
- **Inputs/Textarea:** white background, generous radius, subtle border, blue focus ring
- **Radar Chart:** white card, title top-left, chart centered, insight box below
- **Text Highlights:** colored underline (warning: amber, critical: red), clickable

### 8.4 Motion

- Subtle hover on buttons (200ms ease-in-out)
- Fade-in + slide-up on cards (250ms)
- Soft radar chart animation on load
- No futuristic effects, glow, or neon

---

## 9. Microcopy Guidelines

Tone: competent, clear, reassuring. Never accusatory toward the user's text.

Examples:
- "Abbiamo trovato alcuni punti che suonano un po' standardizzati."
- "Questo passaggio puo' diventare piu' umano con un dettaglio concreto."
- "La riscrittura mantiene il senso, ma migliora ritmo e credibilita'."

---

## 10. Project Structure

```
app/
  layout.tsx                  # Root layout (Geist font, Supabase provider)
  page.tsx                    # Homepage
  analisi/
    page.tsx                  # Analysis workspace
  auth/
    login/page.tsx
    register/page.tsx
    callback/route.ts        # OAuth code exchange
  dashboard/
    page.tsx                  # User dashboard (protected)
  regole/
    page.tsx                  # Rules library
  api/
    humanize/route.ts         # POST - Claude rewrite
    analyses/route.ts         # GET - list analyses
    analyses/[id]/route.ts    # GET - single analysis

components/
  ui/                         # shadcn components (existing)
  analyzer/
    text-input.tsx            # Textarea with char counter
    text-highlights.tsx       # Text with inline highlights
    finding-tooltip.tsx       # Tooltip for each finding
  radar/
    radar-chart.tsx           # Recharts radar visualization
    radar-card.tsx            # Card wrapper with score + insight
  humanizer/
    diff-view.tsx             # Side-by-side original vs humanized
    humanize-button.tsx       # CTA that triggers AI rewrite
  rules/
    rule-card.tsx             # Single rule card for library
    rules-grid.tsx            # Grid of rule cards
  dashboard/
    analysis-history.tsx      # List of past analyses
    score-trend.tsx           # Average score over time
    recurring-patterns.tsx    # Most violated rules
  auth/
    auth-form.tsx             # Login/register form
    auth-gate.tsx             # Freemium gate component
  layout/
    navbar.tsx                # Floating navbar
    footer.tsx

lib/
  utils.ts                    # Existing cn() utility
  supabase/
    client.ts                 # Browser Supabase client
    server.ts                 # Server Supabase client
    middleware.ts              # Auth middleware
  analyzer/
    engine.ts                 # Main analyzer orchestrator
    rules.ts                  # 25 rules definitions with detection functions
    scoring.ts                # Radar score calculation
    types.ts                  # Finding, Rule, RadarScores types
  humanizer/
    prompt.ts                 # Claude system prompt builder
    client.ts                 # Anthropic API client wrapper

supabase/
  migrations/
    001_initial.sql           # Tables + RLS
  seed.sql                    # 25 rules seed data
```

---

## 11. Auth Middleware Integration

Supabase auth uses cookie-based sessions. A Next.js `middleware.ts` at the project root refreshes the session on every request and protects routes.

**Protected routes:** `/dashboard`, `/api/humanize`, `/api/analyses`
**Public routes:** `/`, `/analisi`, `/auth/*`, `/regole`, `/api` (health)

The middleware uses `@supabase/ssr` to create a server client, calls `supabase.auth.getUser()`, and redirects unauthenticated users to `/auth/login` for protected routes. API routes return 401 instead of redirecting.

---

## 12. Dashboard Query Details

- **Average humanity score:** Computed as `100 - AVG(overall_score)` across all user analyses (all time). Displayed as "Punteggio medio di umanita'".
- **Recurring patterns:** Top 5 most violated `rule_id` values across all findings in user's analyses, with count.
- **Analysis history:** Paginated list (most recent first), showing original text preview (first 100 chars), overall score, date, and whether humanized text exists.
- **Score trend:** Line chart of `overall_score` over time (last 20 analyses). Uses Recharts `LineChart`.

---

## 13. Diff Strategy

The humanized text comparison uses word-level diffing. Implementation: a simple word-by-word comparison function (no external library). Words present in original but not in humanized are marked red (removed); words in humanized but not in original are marked green (added). Shared words are unstyled.

This is sufficient for LinkedIn post lengths (max 3000 chars). If precision becomes an issue, swap in `diff-match-patch` later.

---

## 14. Freemium localStorage Schema

```json
{
  "veravoce_free_analyses": 1,
  "veravoce_last_analysis": { "radar_scores": {...}, "findings": [...], "text": "..." }
}
```

- Key `veravoce_free_analyses`: integer counter. Starts absent (treated as 0). Incremented after each analysis. If >= 1 and user is not authenticated, show registration gate.
- Key `veravoce_last_analysis`: cached result of the free analysis so the user can see it after navigating away and returning.

---

## 15. Environment Variables

```
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Anthropic
ANTHROPIC_API_KEY=

# Optional: Google OAuth (configured in Supabase dashboard)
```

---

## 16. Out of Scope (MVP)

- Editor Coach AI assistant (future feature)
- Adaptive memory across sessions (future)
- Team/agency features
- Payment/subscription management
- Multiple language support (Italian only for MVP)
- Anti-abuse measures beyond localStorage counter
