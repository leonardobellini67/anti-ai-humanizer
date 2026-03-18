import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { RadarCard } from "@/components/radar/radar-card";
import type { RadarScores } from "@/lib/analyzer/types";

const DEMO_SCORES: RadarScores = {
  stereotyped_phrases: 72,
  generic_tone: 45,
  abstractness: 60,
  artificial_structure: 30,
  standard_cta: 85,
  redundancy: 20,
};

const HOW_IT_WORKS_STEPS = [
  {
    number: 1,
    title: "Incolla il testo",
    description: "Copia e incolla il tuo post LinkedIn nell'editor",
  },
  {
    number: 2,
    title: "Analisi istantanea",
    description: "25 regole Anti-AI analizzano il tuo testo in tempo reale",
  },
  {
    number: 3,
    title: "Riscrivi con AI",
    description: "Ottieni una versione umanizzata con un click",
  },
];

const BENEFITS = [
  { icon: "⚡", label: "Analisi istantanea" },
  { icon: "🎯", label: "25 regole Anti-AI" },
  { icon: "✨", label: "Riscrittura AI" },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[var(--vv-bg)]">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 py-20 md:py-32">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left Column */}
          <div className="flex flex-col gap-6">
            {/* Pill Badge */}
            <div>
              <Badge
                className="bg-[var(--vv-badge-bg)] border border-[var(--vv-border)] text-[var(--vv-text-secondary)] rounded-full px-4 py-1 text-sm font-medium"
                variant="outline"
              >
                25 regole Anti-AI
              </Badge>
            </div>

            {/* H1 Headline */}
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold leading-[1.1] tracking-tight text-[var(--vv-text-primary)]">
              Scopri quanto suona{" "}
              <span className="text-[var(--vv-brand)]">umano</span> il tuo testo
            </h1>

            {/* Subtitle */}
            <p className="text-lg text-[var(--vv-text-secondary)] leading-relaxed max-w-lg">
              Incolla il tuo contenuto LinkedIn e analizzalo con le nostre 25
              regole Anti-AI. Poi riscrivi tutto con un click.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap gap-3">
              <Link
                href="/analisi"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[var(--vv-brand)] text-white font-semibold text-base hover:bg-[var(--vv-brand-hover)] transition-colors"
              >
                Analizza ora
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </Link>
              <a
                href="#come-funziona"
                className="inline-flex items-center px-6 py-3 rounded-full border border-[var(--vv-border)] text-[var(--vv-text-primary)] font-semibold text-base bg-white hover:bg-[var(--vv-badge-bg)] transition-colors"
              >
                Come funziona
              </a>
            </div>

            {/* Benefit Row */}
            <div className="flex flex-wrap gap-4 pt-2">
              {BENEFITS.map(({ icon, label }) => (
                <div
                  key={label}
                  className="flex items-center gap-2 text-sm text-[var(--vv-text-secondary)]"
                >
                  <span aria-hidden="true">{icon}</span>
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column — RadarCard */}
          <div className="flex justify-center lg:justify-end">
            <div className="w-full max-w-md">
              <RadarCard
                scores={DEMO_SCORES}
                overallScore={52}
                badge="Preview"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Come Funziona Section */}
      <section id="come-funziona" className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-[var(--vv-text-primary)] mb-4">
            Come funziona
          </h2>
          <p className="text-lg text-[var(--vv-text-secondary)] max-w-xl mx-auto">
            Tre semplici passi per rendere il tuo testo più umano
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {HOW_IT_WORKS_STEPS.map(({ number, title, description }) => (
            <div
              key={number}
              className="bg-white border border-[var(--vv-border)] rounded-2xl p-8 flex flex-col gap-4"
            >
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[var(--vv-brand)] text-white font-bold text-lg self-start">
                {number}
              </div>
              <h3 className="text-xl font-semibold text-[var(--vv-text-primary)]">
                {title}
              </h3>
              <p className="text-[var(--vv-text-secondary)] leading-relaxed">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
