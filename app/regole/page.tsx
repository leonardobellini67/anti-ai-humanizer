import type { Metadata } from "next";
import { rules } from "@/lib/analyzer/rules";
import { RulesGrid } from "@/components/rules/rules-grid";

export const metadata: Metadata = {
  title: "Le 25 regole Anti-AI | VeraVoce",
  description:
    "Scopri le 25 regole per riconoscere e correggere i pattern di scrittura AI nei contenuti LinkedIn.",
};

const CATEGORY_LABELS: Record<string, string> = {
  all: "Tutte",
  vocabulary: "Vocabolario",
  structure: "Struttura",
  tone: "Tono",
  specificity: "Specificità",
  cta: "CTA",
  redundancy: "Ridondanza",
};

const CATEGORIES = ["all", "vocabulary", "structure", "tone", "specificity", "cta", "redundancy"];

export default function RegolePage({
  searchParams,
}: {
  searchParams: Promise<{ categoria?: string }>;
}) {
  // Map rules from lib (which already include example_bad and example_good)
  const allRules = rules.map((rule) => ({
    id: rule.id,
    category: rule.category,
    name: rule.name,
    description: rule.description,
    example_bad: rule.example_bad,
    example_good: rule.example_good,
    severity: rule.severity,
    radar_axis: rule.radar_axis,
  }));

  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--vv-bg)" }}>
      <div className="max-w-5xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-4xl font-bold text-[var(--vv-text-primary)] mb-3 tracking-tight">
            Le 25 regole Anti-AI
          </h1>
          <p className="text-lg text-[var(--vv-text-secondary)] max-w-2xl">
            Scopri i pattern che rendono un testo LinkedIn riconoscibile come AI-generated.
          </p>
        </div>

        {/* Category filter tabs */}
        <div className="flex flex-wrap gap-2 mb-8">
          {CATEGORIES.map((cat) => (
            <a
              key={cat}
              href={cat === "all" ? "/regole" : `/regole?categoria=${cat}`}
              className="px-4 py-1.5 rounded-full text-sm font-medium transition-colors border border-[var(--vv-border)] bg-white text-[var(--vv-text-secondary)] hover:border-[var(--vv-brand)] hover:text-[var(--vv-brand)]"
            >
              {CATEGORY_LABELS[cat]}
            </a>
          ))}
        </div>

        {/* Rules grid */}
        <RulesGrid rules={allRules} />

        {/* Footer note */}
        <p className="mt-10 text-sm text-[var(--vv-text-secondary)] text-center">
          {allRules.length} regole totali — aggiornate costantemente.
        </p>
      </div>
    </div>
  );
}
