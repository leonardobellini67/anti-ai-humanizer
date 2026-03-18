# VeraVoce Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a hybrid rule-based + AI text analyzer and humanizer for LinkedIn content, with freemium gating, Supabase auth, and a premium editorial UI.

**Architecture:** Client-side deterministic analyzer (25 Anti-AI rules) produces radar scores and findings. Server-side API route calls Claude for AI rewriting. Supabase handles auth and persistence. Next.js 16 App Router with shadcn/ui.

**Tech Stack:** Next.js 16, React 19, Tailwind CSS v4, shadcn/ui (base-nova), Recharts, Supabase (Auth + Postgres), Anthropic Claude API (`@anthropic-ai/sdk`)

**Spec:** `docs/superpowers/specs/2026-03-18-veravoce-design.md`

---

## File Map

### New files to create

```
# Design system & layout
app/globals.css                          (modify — custom color tokens)
app/layout.tsx                           (modify — add Supabase provider, navbar)
components/layout/navbar.tsx             (create)
components/layout/footer.tsx             (create)

# Analyzer engine (client-side)
lib/analyzer/types.ts                    (create)
lib/analyzer/rules.ts                    (create)
lib/analyzer/engine.ts                   (create)
lib/analyzer/scoring.ts                  (create)
lib/analyzer/utils.ts                    (create — Jaccard, sentence splitting)

# Supabase
lib/supabase/client.ts                   (create)
lib/supabase/server.ts                   (create)
middleware.ts                            (create — auth middleware)
supabase/migrations/001_initial.sql      (create)
supabase/seed.sql                        (create)

# Humanizer
lib/humanizer/prompt.ts                  (create)
lib/humanizer/client.ts                  (create)

# Pages
app/page.tsx                             (modify — homepage)
app/analisi/page.tsx                     (create)
app/auth/login/page.tsx                  (create)
app/auth/register/page.tsx               (create)
app/auth/callback/route.ts               (create)
app/dashboard/page.tsx                   (create)
app/regole/page.tsx                      (create)

# API routes
app/api/humanize/route.ts               (create)
app/api/analyses/route.ts               (create)
app/api/analyses/[id]/route.ts          (create)

# Components
components/analyzer/text-input.tsx       (create)
components/analyzer/text-highlights.tsx  (create)
components/analyzer/finding-tooltip.tsx  (create)
components/radar/radar-chart.tsx         (create)
components/radar/radar-card.tsx          (create)
components/humanizer/diff-view.tsx       (create)
components/humanizer/humanize-button.tsx (create)
components/rules/rule-card.tsx           (create)
components/rules/rules-grid.tsx          (create)
components/dashboard/analysis-history.tsx(create)
components/dashboard/score-trend.tsx     (create)
components/dashboard/recurring-patterns.tsx (create)
components/auth/auth-form.tsx            (create)
components/auth/auth-gate.tsx            (create)

# Tests
__tests__/analyzer/rules.test.ts         (create)
__tests__/analyzer/engine.test.ts        (create)
__tests__/analyzer/scoring.test.ts       (create)
__tests__/analyzer/utils.test.ts         (create)
__tests__/humanizer/prompt.test.ts       (create)
__tests__/api/humanize.test.ts           (create)
__tests__/api/analyses.test.ts           (create)
```

---

## Task 1: Project Setup & Dependencies

**Files:**
- Modify: `package.json`
- Modify: `app/globals.css`
- Modify: `app/layout.tsx`
- Create: `lib/supabase/client.ts`
- Create: `lib/supabase/server.ts`
- Create: `.env.local.example`

- [ ] **Step 1: Install dependencies**

```bash
npm install @supabase/supabase-js @supabase/ssr @anthropic-ai/sdk
```

- [ ] **Step 2: Create `.env.local.example`**

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ANTHROPIC_API_KEY=
```

- [ ] **Step 3: Create Supabase browser client at `lib/supabase/client.ts`**

```typescript
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

- [ ] **Step 4: Create Supabase server client at `lib/supabase/server.ts`**

```typescript
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll(); },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        },
      },
    }
  );
}
```

- [ ] **Step 5: Update `app/globals.css` — add VeraVoce color tokens**

Add custom CSS variables after the existing theme block:

```css
:root {
  --vv-bg: #F3F4F9;
  --vv-surface: #FFFFFF;
  --vv-text-primary: #0D1427;
  --vv-text-secondary: #64748B;
  --vv-brand: #326FF5;
  --vv-brand-hover: #275FE0;
  --vv-border: #E5EAF3;
  --vv-badge-bg: #F8FAFF;
  --vv-positive: #0F766E;
  --vv-warning: #B45309;
  --vv-critical: #DC2626;
}
```

- [ ] **Step 6: Update `app/layout.tsx` — set body background and metadata**

Update metadata to VeraVoce branding. Set `<body>` className to use `bg-[var(--vv-bg)]` and Geist font.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "feat: project setup — Supabase clients, color tokens, dependencies"
```

---

## Task 2: Analyzer Types & Utility Functions

**Files:**
- Create: `lib/analyzer/types.ts`
- Create: `lib/analyzer/utils.ts`
- Create: `__tests__/analyzer/utils.test.ts`

- [ ] **Step 1: Create types at `lib/analyzer/types.ts`**

```typescript
export type Severity = "warning" | "critical";

export type RadarAxis =
  | "stereotyped_phrases"
  | "generic_tone"
  | "abstractness"
  | "artificial_structure"
  | "standard_cta"
  | "redundancy";

export interface Finding {
  rule_id: string;
  start_index: number;
  end_index: number;
  matched_text: string;
  severity: Severity;
  explanation: string;
  suggestion: string;
}

export interface Rule {
  id: string;
  category: string;
  name: string;
  description: string;
  example_bad: string;
  example_good: string;
  severity: Severity;
  radar_axis: RadarAxis;
  detect: (text: string) => Finding[];
}

export type RadarScores = Record<RadarAxis, number>;

export interface AnalysisResult {
  findings: Finding[];
  radar_scores: RadarScores;
  overall_score: number;
}
```

- [ ] **Step 2: Write failing tests for utility functions at `__tests__/analyzer/utils.test.ts`**

```typescript
import { splitSentences, splitParagraphs, jaccard, extractKeywords, countInText } from "@/lib/analyzer/utils";

describe("splitSentences", () => {
  it("splits Italian text on period, question mark, exclamation", () => {
    const result = splitSentences("Prima frase. Seconda frase? Terza!");
    expect(result).toEqual(["Prima frase.", "Seconda frase?", "Terza!"]);
  });

  it("returns empty array for empty string", () => {
    expect(splitSentences("")).toEqual([]);
  });

  it("captures trailing text without terminal punctuation", () => {
    const result = splitSentences("Prima frase. Seconda frase");
    expect(result).toEqual(["Prima frase.", "Seconda frase"]);
  });
});

describe("jaccard", () => {
  it("returns 1 for identical sets", () => {
    expect(jaccard(new Set(["a", "b"]), new Set(["a", "b"]))).toBe(1);
  });

  it("returns 0 for disjoint sets", () => {
    expect(jaccard(new Set(["a"]), new Set(["b"]))).toBe(0);
  });

  it("returns correct value for partial overlap", () => {
    expect(jaccard(new Set(["a", "b", "c"]), new Set(["b", "c", "d"]))).toBeCloseTo(0.5);
  });

  it("returns 0 for two empty sets", () => {
    expect(jaccard(new Set(), new Set())).toBe(0);
  });
});

describe("extractKeywords", () => {
  it("removes Italian stopwords and returns lowercase tokens", () => {
    const result = extractKeywords("Ho analizzato il profilo di LinkedIn");
    expect(result).toContain("analizzato");
    expect(result).toContain("profilo");
    expect(result).toContain("linkedin");
    expect(result).not.toContain("il");
    expect(result).not.toContain("di");
  });
});

describe("countInText", () => {
  it("counts regex matches", () => {
    expect(countInText("ho fatto ho detto ho visto", /\bho\b/gi)).toBe(3);
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

```bash
npx jest __tests__/analyzer/utils.test.ts
```

Expected: FAIL — modules not found.

- [ ] **Step 4: Install test dependencies**

```bash
npm install -D jest ts-jest @types/jest @jest/globals
npx ts-jest config:init
```

Update `jest.config.ts` to use `moduleNameMapper` for `@/` alias:
```typescript
moduleNameMapper: { "^@/(.*)$": "<rootDir>/$1" }
```

- [ ] **Step 5: Implement `lib/analyzer/utils.ts`**

```typescript
const STOPWORDS_IT = new Set([
  "il", "lo", "la", "i", "gli", "le", "un", "uno", "una",
  "di", "a", "da", "in", "con", "su", "per", "tra", "fra",
  "e", "o", "ma", "che", "non", "si", "ci", "ne", "se",
  "come", "anche", "dove", "quando", "questo", "quello",
  "sono", "è", "ha", "hanno", "essere", "avere", "del", "della",
  "dei", "delle", "al", "alla", "ai", "alle", "dal", "dalla",
]);

export function splitSentences(text: string): string[] {
  if (!text.trim()) return [];
  const withPunctuation = text.match(/[^.!?]+[.!?]+/g)?.map((s) => s.trim()) ?? [];
  // Handle trailing text without terminal punctuation
  const consumed = withPunctuation.join("").length;
  const remainder = text.slice(consumed).trim();
  if (remainder) withPunctuation.push(remainder);
  return withPunctuation.filter(Boolean);
}

export function splitParagraphs(text: string): string[] {
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

export function extractKeywords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\sàèéìòù]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS_IT.has(w));
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  const intersection = new Set([...a].filter((x) => b.has(x)));
  const union = new Set([...a, ...b]);
  return intersection.size / union.size;
}

export function countInText(text: string, pattern: RegExp): number {
  return (text.match(pattern) ?? []).length;
}

export function getSentencesFromRange(text: string, startPct: number, endPct: number): string[] {
  const start = Math.floor(text.length * startPct);
  const end = Math.floor(text.length * endPct);
  return splitSentences(text.slice(start, end));
}
```

- [ ] **Step 6: Run tests to verify they pass**

```bash
npx jest __tests__/analyzer/utils.test.ts
```

Expected: ALL PASS.

- [ ] **Step 7: Commit**

```bash
git add lib/analyzer/types.ts lib/analyzer/utils.ts __tests__/analyzer/utils.test.ts jest.config.ts package.json package-lock.json
git commit -m "feat: analyzer types and utility functions with tests"
```

---

## Task 3: The 25 Anti-AI Rules

**Files:**
- Create: `lib/analyzer/rules.ts`
- Create: `__tests__/analyzer/rules.test.ts`

- [ ] **Step 1: Write failing tests for vocabulary rules at `__tests__/analyzer/rules.test.ts`**

```typescript
import { rules } from "@/lib/analyzer/rules";

function findRule(id: string) {
  return rules.find((r) => r.id === id)!;
}

describe("vocab_panorama", () => {
  const rule = findRule("vocab_panorama");

  it("detects 'Nel panorama digitale'", () => {
    const findings = rule.detect("Nel panorama digitale odierno si nota un cambiamento.");
    expect(findings.length).toBe(1);
    expect(findings[0].severity).toBe("critical");
    expect(findings[0].matched_text).toContain("Nel panorama");
  });

  it("does not flag text without the pattern", () => {
    const findings = rule.detect("Ho analizzato 200 profili LinkedIn.");
    expect(findings.length).toBe(0);
  });
});

describe("vocab_sfruttare", () => {
  const rule = findRule("vocab_sfruttare");

  it("detects 'sfruttare' without data context", () => {
    const findings = rule.detect("Bisogna sfruttare le opportunità del mercato.");
    expect(findings.length).toBe(1);
  });

  it("does not flag when specific data is present in same sentence", () => {
    const findings = rule.detect("Ho sfruttato il 40% del budget per il targeting.");
    expect(findings.length).toBe(0);
  });
});

describe("struct_liste_simmetriche", () => {
  const rule = findRule("struct_liste_simmetriche");

  it("detects 5 symmetric bullet points", () => {
    const text = "Ecco cinque punti:\n• Primo punto della lista\n• Secondo punto della lista\n• Terzo punto della lista\n• Quarto punto della lista\n• Quinto punto della lista";
    const findings = rule.detect(text);
    expect(findings.length).toBe(1);
  });

  it("does not flag 3 items of different lengths", () => {
    const text = "• Ho buttato €15K prima di capirlo.\n• Le campagne con video costano meno (CPC -32%) ma convertono peggio.\n• Il copy più performante? Quello che pensavo fosse troppo diretto.";
    const findings = rule.detect(text);
    expect(findings.length).toBe(0);
  });
});

describe("struct_hook_banale", () => {
  const rule = findRule("struct_hook_banale");

  it("detects 'Vuoi migliorare..?'", () => {
    const findings = rule.detect("Vuoi migliorare il tuo profilo LinkedIn? Ecco come fare.");
    expect(findings.length).toBe(1);
  });

  it("does not flag a specific hook", () => {
    const findings = rule.detect("Ho speso €12.000 in LinkedIn Ads il mese scorso.");
    expect(findings.length).toBe(0);
  });
});

describe("spec_no_numeri", () => {
  const rule = findRule("spec_no_numeri");

  it("flags text with zero numbers", () => {
    const findings = rule.detect("Ho aiutato diverse aziende a migliorare i risultati in modo significativo.");
    expect(findings.length).toBe(1);
  });

  it("does not flag text with numbers", () => {
    const findings = rule.detect("Ho aiutato 4 aziende SaaS B2B con un budget di €50K.");
    expect(findings.length).toBe(0);
  });
});

describe("tone_no_prima_persona", () => {
  const rule = findRule("tone_no_prima_persona");

  it("flags text with no first person", () => {
    const findings = rule.detect("Il content marketing è fondamentale per la crescita aziendale. Le strategie devono essere implementate con attenzione. I risultati arrivano nel tempo.");
    expect(findings.length).toBe(1);
  });

  it("does not flag first-person text", () => {
    const findings = rule.detect("Ho analizzato 500 profili. Il mio approccio ha funzionato. Mi sono reso conto che il targeting era sbagliato.");
    expect(findings.length).toBe(0);
  });
});

describe("all rules have required fields", () => {
  it("every rule has id, category, severity, radar_axis, detect", () => {
    rules.forEach((rule) => {
      expect(rule.id).toBeTruthy();
      expect(rule.category).toBeTruthy();
      expect(rule.severity).toMatch(/^(warning|critical)$/);
      expect(rule.radar_axis).toBeTruthy();
      expect(typeof rule.detect).toBe("function");
    });
  });

  it("has exactly 25 rules", () => {
    expect(rules.length).toBe(25);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npx jest __tests__/analyzer/rules.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement all 25 rules at `lib/analyzer/rules.ts`**

Implement each rule's `detect` function using the detection strategies from the spec (Section 5). Each function takes `text: string` and returns `Finding[]`. Use the utility functions from `lib/analyzer/utils.ts`.

The file exports a `rules: Rule[]` array with all 25 rules. Each rule includes `id`, `category`, `name`, `description`, `example_bad`, `example_good`, `severity`, `radar_axis`, and `detect`.

Key implementation details per rule:
- **Vocabulary rules (8):** Regex matching with context checks (presence of numbers, "perche'", "come" in same sentence).
- **Structural rules (5):** Bullet point counting + stddev for lists, regex for passive voice, Jaccard similarity for repetition.
- **Tone rules (5):** First-person frequency counting, adjective density, interjection presence, regex for best practice phrases.
- **Specificity rules (4):** Number/digit counting, vague claim regex, time reference detection, capitalized word + known platform name counting.
- **CTA rules (2):** Regex on last lines, Jaccard similarity.
- **Redundancy (1):** Per-paragraph Jaccard check.

Each finding includes `start_index` and `end_index` computed from the regex match position or paragraph boundaries.

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx jest __tests__/analyzer/rules.test.ts
```

Expected: ALL PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/analyzer/rules.ts __tests__/analyzer/rules.test.ts
git commit -m "feat: implement 25 Anti-AI rules with detection functions"
```

---

## Task 4: Analyzer Engine & Scoring

**Files:**
- Create: `lib/analyzer/engine.ts`
- Create: `lib/analyzer/scoring.ts`
- Create: `__tests__/analyzer/engine.test.ts`
- Create: `__tests__/analyzer/scoring.test.ts`

- [ ] **Step 1: Write failing tests for scoring at `__tests__/analyzer/scoring.test.ts`**

```typescript
import { computeRadarScores, computeOverallScore } from "@/lib/analyzer/scoring";
import type { Finding } from "@/lib/analyzer/types";

describe("computeRadarScores", () => {
  it("returns 0 for all axes with no findings", () => {
    const scores = computeRadarScores([]);
    expect(scores.stereotyped_phrases).toBe(0);
    expect(scores.generic_tone).toBe(0);
  });

  it("scores critical findings at 1.5x weight", () => {
    const findings: Finding[] = [
      { rule_id: "vocab_panorama", start_index: 0, end_index: 10, matched_text: "test", severity: "critical", explanation: "", suggestion: "" },
    ];
    const scores = computeRadarScores(findings);
    // 1 critical finding on stereotyped_phrases: (1.5 / 6) * 100 = 25
    expect(scores.stereotyped_phrases).toBe(25);
  });

  it("caps at 100", () => {
    // Use the real rule ID vocab_panorama (axis: stereotyped_phrases) repeated many times
    const findings: Finding[] = Array(10).fill(null).map(() => ({
      rule_id: "vocab_panorama", start_index: 0, end_index: 10, matched_text: "test", severity: "critical" as const, explanation: "", suggestion: "",
    }));
    const scores = computeRadarScores(findings);
    expect(scores.stereotyped_phrases).toBe(100);
  });
});

describe("computeOverallScore", () => {
  it("averages all 6 axes", () => {
    const scores = {
      stereotyped_phrases: 60, generic_tone: 40, abstractness: 80,
      artificial_structure: 20, standard_cta: 100, redundancy: 0,
    };
    expect(computeOverallScore(scores)).toBe(50);
  });
});
```

- [ ] **Step 2: Write failing tests for engine at `__tests__/analyzer/engine.test.ts`**

```typescript
import { analyzeText } from "@/lib/analyzer/engine";

describe("analyzeText", () => {
  it("returns findings, radar_scores, and overall_score", () => {
    const result = analyzeText("Nel panorama digitale odierno, è fondamentale sfruttare le opportunità.");
    expect(result.findings.length).toBeGreaterThan(0);
    expect(result.radar_scores).toBeDefined();
    expect(typeof result.overall_score).toBe("number");
  });

  it("returns zero findings for clean human text", () => {
    const result = analyzeText("Ho analizzato 200 profili LinkedIn la settimana scorsa. Il 73% aveva lo stesso errore nell'headline.");
    expect(result.findings.length).toBe(0);
    expect(result.overall_score).toBe(0);
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

```bash
npx jest __tests__/analyzer/scoring.test.ts __tests__/analyzer/engine.test.ts
```

- [ ] **Step 4: Implement scoring at `lib/analyzer/scoring.ts`**

```typescript
import type { Finding, RadarAxis, RadarScores } from "./types";
import { rules } from "./rules";

const MAX_EXPECTED: Record<RadarAxis, number> = {
  stereotyped_phrases: 6,
  generic_tone: 4,
  abstractness: 4,
  artificial_structure: 4,
  standard_cta: 2,
  redundancy: 2,
};

const SEVERITY_WEIGHT = { critical: 1.5, warning: 1.0 } as const;

const AXES: RadarAxis[] = [
  "stereotyped_phrases", "generic_tone", "abstractness",
  "artificial_structure", "standard_cta", "redundancy",
];

function ruleAxis(ruleId: string): RadarAxis {
  const rule = rules.find((r) => r.id === ruleId);
  return rule?.radar_axis ?? "stereotyped_phrases";
}

export function computeRadarScores(findings: Finding[]): RadarScores {
  const scores = Object.fromEntries(AXES.map((a) => [a, 0])) as RadarScores;

  for (const f of findings) {
    const axis = ruleAxis(f.rule_id);
    scores[axis] += SEVERITY_WEIGHT[f.severity];
  }

  for (const axis of AXES) {
    scores[axis] = Math.min(100, Math.round((scores[axis] / MAX_EXPECTED[axis]) * 100));
  }

  return scores;
}

export function computeOverallScore(scores: RadarScores): number {
  const values = AXES.map((a) => scores[a]);
  return Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
}
```

- [ ] **Step 5: Implement engine at `lib/analyzer/engine.ts`**

```typescript
import type { AnalysisResult } from "./types";
import { rules } from "./rules";
import { computeRadarScores, computeOverallScore } from "./scoring";

export function analyzeText(text: string): AnalysisResult {
  const findings = rules.flatMap((rule) => rule.detect(text));
  const radar_scores = computeRadarScores(findings);
  const overall_score = computeOverallScore(radar_scores);
  return { findings, radar_scores, overall_score };
}
```

- [ ] **Step 6: Run tests to verify they pass**

```bash
npx jest __tests__/analyzer/
```

Expected: ALL PASS.

- [ ] **Step 7: Commit**

```bash
git add lib/analyzer/engine.ts lib/analyzer/scoring.ts __tests__/analyzer/engine.test.ts __tests__/analyzer/scoring.test.ts
git commit -m "feat: analyzer engine and radar scoring with tests"
```

---

## Task 5: Supabase Schema & Auth Middleware

**Files:**
- Create: `supabase/migrations/001_initial.sql`
- Create: `supabase/seed.sql`
- Create: `middleware.ts`

- [ ] **Step 1: Create migration at `supabase/migrations/001_initial.sql`**

Include the 3 tables (`profiles`, `analyses`, `rules`) from spec Section 4.1, plus RLS policies from Section 4.3. Add a trigger to auto-create a profile row when a user signs up via `auth.users`.

- [ ] **Step 2: Create seed data at `supabase/seed.sql`**

Insert all 25 rules with `id`, `category`, `name`, `description`, `example_bad`, `example_good`, `severity`, `radar_axis`, `sort_order`. Content sourced from the Anti-AI Style Rules PDFs.

- [ ] **Step 3: Create auth middleware at `middleware.ts` (project root)**

```typescript
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_ROUTES = ["/dashboard"];
const PROTECTED_API = ["/api/humanize", "/api/analyses"];

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll(); },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            supabaseResponse.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  const pathname = request.nextUrl.pathname;

  if (!user && PROTECTED_ROUTES.some((r) => pathname.startsWith(r))) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    return NextResponse.redirect(url);
  }

  if (!user && PROTECTED_API.some((r) => pathname.startsWith(r))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/dashboard/:path*", "/api/humanize", "/api/analyses/:path*"],
};
```

- [ ] **Step 4: Commit**

```bash
git add supabase/ middleware.ts
git commit -m "feat: Supabase schema, seed data, and auth middleware"
```

---

## Task 6: Humanizer (Claude API Integration)

**Files:**
- Create: `lib/humanizer/prompt.ts`
- Create: `lib/humanizer/client.ts`
- Create: `__tests__/humanizer/prompt.test.ts`

- [ ] **Step 1: Write test for prompt builder at `__tests__/humanizer/prompt.test.ts`**

```typescript
import { buildSystemPrompt, buildUserMessage } from "@/lib/humanizer/prompt";
import type { Finding } from "@/lib/analyzer/types";

describe("buildSystemPrompt", () => {
  it("contains all banned vocabulary", () => {
    const prompt = buildSystemPrompt();
    expect(prompt).toContain("nel panorama");
    expect(prompt).toContain("sfruttare");
    expect(prompt).toContain("Test del caffe");
  });
});

describe("buildUserMessage", () => {
  it("includes the original text and findings summary", () => {
    const findings: Finding[] = [{
      rule_id: "vocab_panorama", start_index: 0, end_index: 20,
      matched_text: "Nel panorama digitale", severity: "critical",
      explanation: "Segnale AI", suggestion: "Usa dato specifico",
    }];
    const msg = buildUserMessage("Nel panorama digitale...", findings);
    expect(msg).toContain("Nel panorama digitale...");
    expect(msg).toContain("vocab_panorama");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx jest __tests__/humanizer/prompt.test.ts
```

- [ ] **Step 3: Implement prompt builder at `lib/humanizer/prompt.ts`**

The `buildSystemPrompt()` function returns the full Claude system prompt from spec Section 7. The `buildUserMessage()` function takes the original text and findings array, formats a summary of findings, and returns the user message.

- [ ] **Step 4: Implement Claude client at `lib/humanizer/client.ts`**

```typescript
import Anthropic from "@anthropic-ai/sdk";
import { buildSystemPrompt, buildUserMessage } from "./prompt";
import type { Finding } from "@/lib/analyzer/types";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function humanizeText(text: string, findings: Finding[]): Promise<string> {
  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4096,
    temperature: 0.7,
    system: buildSystemPrompt(),
    messages: [{ role: "user", content: buildUserMessage(text, findings) }],
  });

  const block = response.content[0];
  if (block.type === "text") return block.text;
  throw new Error("Unexpected response format");
}
```

- [ ] **Step 5: Run tests**

```bash
npx jest __tests__/humanizer/prompt.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add lib/humanizer/ __tests__/humanizer/
git commit -m "feat: Claude humanizer client and prompt builder"
```

---

## Task 7: API Routes

**Files:**
- Create: `app/api/humanize/route.ts`
- Create: `app/api/analyses/route.ts`
- Create: `app/api/analyses/[id]/route.ts`

- [ ] **Step 1: Create `/api/humanize` route at `app/api/humanize/route.ts`**

POST handler that:
1. Gets Supabase user from session
2. Validates request body (text <= 3000, findings array, radar_scores, overall_score)
3. Calls `humanizeText()` from `lib/humanizer/client.ts`
4. Saves to `analyses` table
5. Returns `{ humanized_text, analysis_id }`
6. Handles errors: 400, 429 (Anthropic rate limit), 500, 504 (timeout via AbortController at 30s)

- [ ] **Step 2: Create `/api/analyses` route at `app/api/analyses/route.ts`**

GET handler that:
1. Gets Supabase user from session
2. Reads `page` and `limit` from searchParams
3. Queries `analyses` table with pagination, ordered by `created_at DESC`
4. Returns `{ analyses, total, page, limit }` with `has_humanized` boolean projection

- [ ] **Step 3: Create `/api/analyses/[id]` route at `app/api/analyses/[id]/route.ts`**

GET handler that:
1. Gets Supabase user from session
2. Queries single analysis by ID where `user_id` matches
3. Returns full analysis object or 404

- [ ] **Step 4: Write tests for API routes at `__tests__/api/humanize.test.ts` and `__tests__/api/analyses.test.ts`**

Test the `/api/humanize` route:
- Returns 400 for missing `text` field
- Returns 400 for text > 3000 chars
- Returns 400 for missing `findings` array
- Returns 200 with `humanized_text` and `analysis_id` for valid input (mock the Claude client)
- Returns 504 when Claude times out (mock timeout)

Test the `/api/analyses` route:
- Returns 401 when not authenticated (mock no session)
- Returns paginated list with correct shape
- Defaults to `page=1, limit=20`
- Returns 200 with empty array when user has no analyses

Test the `/api/analyses/[id]` route:
- Returns 404 for non-existent analysis ID
- Returns 401 when not authenticated

- [ ] **Step 5: Run API tests**

```bash
npx jest __tests__/api/
```

Expected: ALL PASS.

- [ ] **Step 6: Commit**

```bash
git add app/api/ __tests__/api/
git commit -m "feat: API routes — humanize, analyses list, analyses detail with tests"
```

---

## Task 8: Auth Pages & OAuth Callback

**Files:**
- Create: `components/auth/auth-form.tsx`
- Create: `app/auth/login/page.tsx`
- Create: `app/auth/register/page.tsx`
- Create: `app/auth/callback/route.ts`

- [ ] **Step 1: Create `auth-form.tsx` component**

A shared form component that accepts a `mode` prop ("login" | "register"). Uses shadcn `Card`, `Input`, `Label`, `Button`. Fields:
- Register: full_name, email, linkedin_url (optional), password, Google OAuth button
- Login: email, password, Google OAuth button

Uses Supabase client-side `signUp` / `signInWithPassword` / `signInWithOAuth`.

On successful register, inserts into `profiles` table (full_name, linkedin_url).
On successful login, redirects to `/analisi`.

- [ ] **Step 2: Create login page at `app/auth/login/page.tsx`**

Server component that renders `<AuthForm mode="login" />` in a centered layout.

- [ ] **Step 3: Create register page at `app/auth/register/page.tsx`**

Server component that renders `<AuthForm mode="register" />` in a centered layout.

- [ ] **Step 4: Create OAuth callback at `app/auth/callback/route.ts`**

```typescript
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }

  return NextResponse.redirect(`${origin}/analisi`);
}
```

- [ ] **Step 5: Commit**

```bash
git add components/auth/ app/auth/
git commit -m "feat: auth pages — login, register, OAuth callback"
```

---

## Task 9: Layout Components (Navbar + Footer)

**Files:**
- Create: `components/layout/navbar.tsx`
- Create: `components/layout/footer.tsx`
- Modify: `app/layout.tsx`

- [ ] **Step 1: Create navbar at `components/layout/navbar.tsx`**

Client component with floating nav: VeraVoce logo left, "Come funziona" link center-ish, auth state right (show "Accedi" button if not logged in, user avatar + dropdown if logged in). Uses Supabase client to check session.

Style: `bg-white/80 backdrop-blur`, pill shape, `shadow-sm`, `border border-[var(--vv-border)]`, `rounded-full`, `max-w-4xl mx-auto`.

- [ ] **Step 2: Create footer at `components/layout/footer.tsx`**

Minimal footer: "VeraVoce" + "LinkedInForBusiness.it" + copyright.

- [ ] **Step 3: Update `app/layout.tsx` to include Navbar and Footer**

- [ ] **Step 4: Commit**

```bash
git add components/layout/ app/layout.tsx
git commit -m "feat: navbar and footer layout components"
```

---

## Task 10: Radar Chart Components

**Files:**
- Create: `components/radar/radar-chart.tsx`
- Create: `components/radar/radar-card.tsx`

- [ ] **Step 1: Create radar chart at `components/radar/radar-chart.tsx`**

Client component using Recharts `RadarChart`, `PolarGrid`, `PolarAngleAxis`, `Radar`. Takes `scores: RadarScores` prop. Maps axis keys to Italian labels:
- stereotyped_phrases → "Frasi stereotipate"
- generic_tone → "Tono generico"
- abstractness → "Astrattezza"
- artificial_structure → "Struttura artificiale"
- standard_cta → "CTA standard"
- redundancy → "Ridondanza"

Blue fill with low opacity, blue stroke.

- [ ] **Step 2: Create radar card at `components/radar/radar-card.tsx`**

Wraps radar chart in a shadcn `Card` with:
- Title "Radar AI" top-left
- Badge "Preview" or "Analisi" top-right
- RadarChart centered
- Overall score number below chart
- Insight text: dynamically generated based on highest-scoring axis

Style: `border-[var(--vv-border)]`, `rounded-[28px]`, `shadow-none`.

- [ ] **Step 3: Commit**

```bash
git add components/radar/
git commit -m "feat: radar chart and radar card components"
```

---

## Task 11: Analyzer UI Components

**Files:**
- Create: `components/analyzer/text-input.tsx`
- Create: `components/analyzer/text-highlights.tsx`
- Create: `components/analyzer/finding-tooltip.tsx`

- [ ] **Step 1: Create text input at `components/analyzer/text-input.tsx`**

Client component: shadcn `Textarea` with a live character counter (`{count}/3000`). Counter turns red when > 3000. Prop: `value`, `onChange`, `disabled`.

- [ ] **Step 2: Create finding tooltip at `components/analyzer/finding-tooltip.tsx`**

Client component that displays a finding's explanation and suggestion in a popover/tooltip. Props: `finding: Finding`. Shows rule name, explanation, suggestion. Color-coded by severity.

- [ ] **Step 3: Create text highlights at `components/analyzer/text-highlights.tsx`**

Client component that renders the original text with colored underlines at each finding's `start_index`/`end_index`. Clicking a highlight opens the `FindingTooltip`. Underline color: amber for warning, red for critical.

- [ ] **Step 4: Commit**

```bash
git add components/analyzer/
git commit -m "feat: analyzer UI — text input, highlights, finding tooltips"
```

---

## Task 12: Humanizer UI Components

**Files:**
- Create: `components/humanizer/diff-view.tsx`
- Create: `components/humanizer/humanize-button.tsx`
- Create: `components/auth/auth-gate.tsx`

- [ ] **Step 1: Create diff view at `components/humanizer/diff-view.tsx`**

Client component that shows word-level diff between original and humanized text. Words removed are `text-red-500 line-through`, words added are `text-green-600 font-medium`. Takes `original: string` and `humanized: string` props.

Implement word-level diff using LCS (Longest Common Subsequence) algorithm:
1. Split both texts into word arrays
2. Compute LCS table between the two word arrays
3. Backtrack to produce a sequence of `keep`, `remove`, `add` operations
4. Render each operation with appropriate styling

This is more correct than a two-pointer approach for rewritten text where words may be reordered or substituted in the middle. The LCS algorithm handles insertions and deletions gracefully for LinkedIn post lengths (< 3000 chars, typically < 500 words).

- [ ] **Step 2: Create humanize button at `components/humanizer/humanize-button.tsx`**

Client component: primary CTA "Ottieni versione umana". Props: `onClick`, `loading`, `disabled`. Shows spinner when loading.

- [ ] **Step 3: Create auth gate at `components/auth/auth-gate.tsx`**

Client component: a card overlay shown when an unauthenticated user tries to access gated features. Shows: message "Registrati per la versione umanizzata", "Registrati gratis" button (links to `/auth/register`), "Accedi" link.

- [ ] **Step 4: Commit**

```bash
git add components/humanizer/ components/auth/auth-gate.tsx
git commit -m "feat: humanizer UI — diff view, humanize button, auth gate"
```

---

## Task 13: Homepage

**Files:**
- Modify: `app/page.tsx`

- [ ] **Step 1: Build the homepage at `app/page.tsx`**

Server component. Two-column hero:
- **Left column:** pill Badge ("25 regole Anti-AI"), H1 headline "Scopri quanto suona **umano** il tuo testo" (with "umano" in brand blue), subtitle paragraph, two CTA buttons (primary link to `/analisi`, secondary anchor to `#come-funziona`), benefit row with 3 items.
- **Right column:** `RadarCard` with demo data (static scores showing a moderately AI-heavy text).

Below hero: a "Come funziona" section (id `come-funziona`) with 3 steps in cards.

All styled per design system: `bg-[var(--vv-bg)]`, oversized type, generous spacing.

- [ ] **Step 2: Verify the page renders**

```bash
npm run dev
```

Open `http://localhost:3000` and verify the hero renders correctly.

- [ ] **Step 3: Commit**

```bash
git add app/page.tsx
git commit -m "feat: homepage with hero, radar preview, and how-it-works section"
```

---

## Task 14: Analysis Workspace Page

**Files:**
- Create: `app/analisi/page.tsx`

- [ ] **Step 1: Build the analysis workspace at `app/analisi/page.tsx`**

Client component (`"use client"`). State machine with phases:
1. **Input phase:** `TextInput` component, "Analizza" button
2. **Results phase:** Two columns — `TextHighlights` left, `RadarCard` + findings list right
3. **Humanized phase:** `DiffView` + copy/regenerate buttons (only if authenticated)

Logic:
- On "Analizza" click: run `analyzeText()` from `lib/analyzer/engine.ts` client-side
- Check localStorage `veravoce_free_analyses` — if >= 1 and not authenticated, show `AuthGate`
- If authenticated, show `HumanizeButton`. On click, POST to `/api/humanize` with text + findings + scores
- Save results to localStorage `veravoce_last_analysis` (cached result so returning visitors can see it)
- On mount, check `veravoce_last_analysis` in localStorage — if present, restore the result and skip to results phase
- On "Rigenera proposta" click: POST to `/api/humanize` again with the same text/findings — this creates a **new** `analyses` row (not an update)
- Show "Vedi regole applicate" button in humanized phase — scrolls to / opens the findings panel showing which rules triggered

- [ ] **Step 2: Verify the full flow**

```bash
npm run dev
```

Open `http://localhost:3000/analisi`, paste AI-heavy text, click analyze. Verify radar and findings appear.

- [ ] **Step 3: Commit**

```bash
git add app/analisi/
git commit -m "feat: analysis workspace page with full analyzer flow"
```

---

## Task 15: Rules Library Page

**Files:**
- Create: `components/rules/rule-card.tsx`
- Create: `components/rules/rules-grid.tsx`
- Create: `app/regole/page.tsx`

- [ ] **Step 1: Create rule card at `components/rules/rule-card.tsx`**

Card showing: rule name (H3), description, "Prima" (red tinted) and "Dopo" (green tinted) examples. Severity badge. Uses shadcn `Card`.

- [ ] **Step 2: Create rules grid at `components/rules/rules-grid.tsx`**

Grid layout (2 columns desktop, 1 mobile) of `RuleCard` components. Takes `rules` prop.

- [ ] **Step 3: Create rules page at `app/regole/page.tsx`**

Server component. Fetches rules from Supabase `rules` table (public read). Renders heading + `RulesGrid`. Includes metadata for SEO.

- [ ] **Step 4: Commit**

```bash
git add components/rules/ app/regole/
git commit -m "feat: rules library page with 25 Anti-AI rule cards"
```

---

## Task 16: Dashboard Page

**Files:**
- Create: `components/dashboard/analysis-history.tsx`
- Create: `components/dashboard/score-trend.tsx`
- Create: `components/dashboard/recurring-patterns.tsx`
- Create: `app/dashboard/page.tsx`

- [ ] **Step 1: Create analysis history component**

Client component. Fetches from `/api/analyses`. Shows paginated list: text preview (first 100 chars), score badge, date, humanized indicator. Click navigates to full analysis view.

- [ ] **Step 2: Create score trend component**

Client component. Recharts `LineChart` showing `overall_score` over last 20 analyses. Hidden if < 2 analyses.

- [ ] **Step 3: Create recurring patterns component**

Client component. Shows top 5 most violated rules as a simple ranked list with count badges. Hidden if < 2 analyses.

- [ ] **Step 4: Create dashboard page at `app/dashboard/page.tsx`**

Server component (fetches user server-side to verify auth). Renders:
- H1 "La tua dashboard"
- Average humanity score card (computed as `100 - AVG(overall_score)` — the `overall_score` is the AI score, so humanity = 100 minus that)
- Score trend chart
- Recurring patterns
- Analysis history

Empty state: if 0 analyses, show centered message + CTA to `/analisi`.

- [ ] **Step 5: Commit**

```bash
git add components/dashboard/ app/dashboard/
git commit -m "feat: dashboard page with history, score trend, recurring patterns"
```

---

## Task 17: Final Integration & Polish

**Files:**
- Various existing files

- [ ] **Step 1: Wire up all navigation links in navbar**

Ensure navbar links: Home (`/`), Come funziona (`/#come-funziona`), Regole (`/regole`), Dashboard (`/dashboard` — only if logged in), Accedi/Logout.

- [ ] **Step 2: Add loading states**

Add loading skeletons to: analysis workspace (during AI rewrite), dashboard (during data fetch), rules page (during fetch).

- [ ] **Step 3: Add error handling UI**

Add error boundaries and user-friendly error messages for API failures in the analysis workspace.

- [ ] **Step 4: Verify full end-to-end flow**

```bash
npm run dev
```

Test the complete flow:
1. Homepage → click "Analizza il mio testo"
2. Paste AI text → click "Analizza" → verify radar + findings
3. Click "Ottieni versione umana" → verify auth gate appears
4. Register → verify redirect back to analysis
5. Click "Ottieni versione umana" → verify Claude rewrite appears
6. Navigate to dashboard → verify analysis in history
7. Navigate to rules library → verify 25 rules render

- [ ] **Step 5: Run linter and fix issues**

```bash
npm run lint
```

- [ ] **Step 6: Run build to verify no errors**

```bash
npm run build
```

- [ ] **Step 7: Final commit**

```bash
git add -A && git commit -m "feat: final integration, loading states, error handling, navigation"
```
