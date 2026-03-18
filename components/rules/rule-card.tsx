import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface RuleCardProps {
  rule: {
    id: string;
    category: string;
    name: string;
    description: string;
    example_bad: string;
    example_good: string;
    severity: string;
    radar_axis: string;
  };
}

const CATEGORY_LABELS: Record<string, string> = {
  vocabulary: "Vocabolario",
  structure: "Struttura",
  tone: "Tono",
  specificity: "Specificità",
  cta: "CTA",
  redundancy: "Ridondanza",
};

export function RuleCard({ rule }: RuleCardProps) {
  const categoryLabel = CATEGORY_LABELS[rule.category] ?? rule.category;

  return (
    <Card className="bg-white border border-[var(--vv-border)] rounded-2xl flex flex-col gap-0 py-0 overflow-hidden">
      <CardHeader className="px-5 pt-5 pb-4 gap-2 border-b border-[var(--vv-border)]">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-semibold text-[var(--vv-text-primary)] leading-snug">
            {rule.name}
          </h3>
          <Badge
            className={
              rule.severity === "critical"
                ? "shrink-0 bg-red-50 text-[var(--vv-critical)] border-red-200"
                : "shrink-0 bg-amber-50 text-[var(--vv-warning)] border-amber-200"
            }
            variant="outline"
          >
            {rule.severity === "critical" ? "Critico" : "Attenzione"}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--vv-text-secondary)] bg-[var(--vv-badge-bg)] border border-[var(--vv-border)] px-2 py-0.5 rounded-full">
            {categoryLabel}
          </span>
        </div>
        <p className="text-sm text-[var(--vv-text-secondary)] leading-relaxed">
          {rule.description}
        </p>
      </CardHeader>

      <CardContent className="px-5 py-4 flex flex-col gap-3">
        <div className="rounded-lg bg-red-50 border border-red-100 px-4 py-3">
          <p className="text-xs font-medium text-red-600 mb-1.5 uppercase tracking-wide">
            Prima
          </p>
          <p className="text-sm text-red-800 leading-relaxed italic">
            &ldquo;{rule.example_bad}&rdquo;
          </p>
        </div>

        <div className="rounded-lg bg-green-50 border border-green-100 px-4 py-3">
          <p className="text-xs font-medium text-green-600 mb-1.5 uppercase tracking-wide">
            Dopo
          </p>
          <p className="text-sm text-green-800 leading-relaxed italic">
            &ldquo;{rule.example_good}&rdquo;
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
