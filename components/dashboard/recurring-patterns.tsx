"use client";

import { useMemo } from "react";
import { rules } from "@/lib/analyzer/rules";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface FindingSlim {
  rule_id: string;
}

interface RecurringPatternsProps {
  findings: FindingSlim[];
}

const SEVERITY_COLOR: Record<string, string> = {
  high: "var(--vv-critical)",
  medium: "var(--vv-warning)",
  low: "var(--vv-positive)",
};

const ruleMap = new Map(rules.map((r) => [r.id, r]));

export function RecurringPatterns({ findings }: RecurringPatternsProps) {
  const top5 = useMemo(() => {
    const counts = new Map<string, number>();
    for (const f of findings) {
      counts.set(f.rule_id, (counts.get(f.rule_id) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([rule_id, count]) => ({ rule_id, count, rule: ruleMap.get(rule_id) }));
  }, [findings]);

  if (findings.length < 2) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pattern ricorrenti</CardTitle>
      </CardHeader>
      <CardContent>
        {top5.length === 0 ? (
          <p className="text-sm text-[var(--vv-text-secondary)]">Nessun pattern rilevato.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {top5.map(({ rule_id, count, rule }, index) => (
              <li
                key={rule_id}
                className="flex items-center gap-3 rounded-xl border border-[var(--vv-border)] bg-[var(--vv-surface)] px-4 py-3"
              >
                <span className="text-sm font-semibold text-[var(--vv-text-secondary)] w-5 shrink-0">
                  {index + 1}.
                </span>
                <span className="flex-1 text-sm text-[var(--vv-text-primary)] min-w-0 truncate">
                  {rule?.name ?? rule_id}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className="inline-block size-2 rounded-full"
                    style={{
                      backgroundColor:
                        SEVERITY_COLOR[rule?.severity ?? "medium"] ?? SEVERITY_COLOR.medium,
                    }}
                    title={rule?.severity}
                  />
                  <span className="inline-flex items-center rounded-full bg-[var(--vv-badge-bg)] border border-[var(--vv-border)] px-2 py-0.5 text-xs font-medium text-[var(--vv-text-secondary)]">
                    {count}×
                  </span>
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
