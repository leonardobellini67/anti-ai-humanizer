"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ScoreTrend } from "@/components/dashboard/score-trend";
import { RecurringPatterns } from "@/components/dashboard/recurring-patterns";
import { AnalysisHistory } from "@/components/dashboard/analysis-history";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface AnalysisSummary {
  id: string;
  original_text: string;
  overall_score: number;
  char_count: number;
  has_humanized: boolean;
  created_at: string;
}

interface FindingSlim {
  rule_id: string;
}

interface AnalysisDetail {
  findings: FindingSlim[];
}

type LoadState = "loading" | "unauthenticated" | "ready" | "error";

export default function DashboardPage() {
  const router = useRouter();
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [analyses, setAnalyses] = useState<AnalysisSummary[]>([]);
  const [allFindings, setAllFindings] = useState<FindingSlim[]>([]);
  const [avgHumanity, setAvgHumanity] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        if (!cancelled) setLoadState("unauthenticated");
        return;
      }

      try {
        const res = await fetch("/api/analyses?limit=50");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: { analyses: AnalysisSummary[]; total: number } = await res.json();

        if (cancelled) return;

        const list = data.analyses;
        setAnalyses(list);

        if (list.length === 0) {
          setLoadState("ready");
          return;
        }

        // Compute average humanity score
        const avg = list.reduce((sum, a) => sum + a.overall_score, 0) / list.length;
        setAvgHumanity(Math.round(100 - avg));

        // Fetch findings from details only if there are at least 2 analyses
        if (list.length >= 2) {
          const detailResults = await Promise.allSettled(
            list.map((a) =>
              fetch(`/api/analyses/${a.id}`)
                .then((r) => (r.ok ? (r.json() as Promise<AnalysisDetail>) : null))
                .catch(() => null)
            )
          );

          if (cancelled) return;

          const flatFindings: FindingSlim[] = [];
          for (const result of detailResults) {
            if (result.status === "fulfilled" && result.value?.findings) {
              for (const f of result.value.findings) {
                flatFindings.push({ rule_id: f.rule_id });
              }
            }
          }
          setAllFindings(flatFindings);
        }

        setLoadState("ready");
      } catch {
        if (!cancelled) setLoadState("error");
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loadState === "loading") {
    return (
      <main className="min-h-screen bg-[var(--vv-bg)]">
        <div className="max-w-4xl mx-auto px-4 py-12">
          <p className="text-[var(--vv-text-secondary)]">Caricamento…</p>
        </div>
      </main>
    );
  }

  if (loadState === "unauthenticated") {
    return (
      <main className="min-h-screen bg-[var(--vv-bg)]">
        <div className="max-w-4xl mx-auto px-4 py-12 flex flex-col items-center gap-4">
          <p className="text-[var(--vv-text-secondary)]">
            Devi accedere per vedere la tua dashboard.
          </p>
          <Button onClick={() => router.push("/auth/login")}>Accedi</Button>
        </div>
      </main>
    );
  }

  if (loadState === "error") {
    return (
      <main className="min-h-screen bg-[var(--vv-bg)]">
        <div className="max-w-4xl mx-auto px-4 py-12">
          <p className="text-[var(--vv-critical)]">
            Si è verificato un errore nel caricamento dei dati.
          </p>
        </div>
      </main>
    );
  }

  // Empty state
  if (analyses.length === 0) {
    return (
      <main className="min-h-screen bg-[var(--vv-bg)]">
        <div className="max-w-4xl mx-auto px-4 py-12">
          <h1 className="text-3xl font-bold text-[var(--vv-text-primary)] mb-8">
            La tua dashboard
          </h1>
          <div className="flex justify-center">
            <Card className="max-w-md w-full text-center">
              <CardContent className="flex flex-col items-center gap-4 py-8">
                <p className="text-[var(--vv-text-secondary)]">
                  Non hai ancora analizzato nessun testo
                </p>
                <Button
                  onClick={() => router.push("/analisi")}
                  className="rounded-full bg-[var(--vv-brand)] hover:bg-[var(--vv-brand-hover)] text-white"
                >
                  Analizza il tuo primo testo
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--vv-bg)]">
      <div className="max-w-4xl mx-auto px-4 py-12 flex flex-col gap-8">
        <h1 className="text-3xl font-bold text-[var(--vv-text-primary)]">
          La tua dashboard
        </h1>

        {/* Average humanity score card */}
        {avgHumanity !== null && (
          <Card>
            <CardContent className="flex flex-col items-center gap-1 py-8">
              <span
                className="text-6xl font-bold tabular-nums"
                style={{ color: "var(--vv-brand)" }}
              >
                {avgHumanity}
              </span>
              <span className="text-sm text-[var(--vv-text-secondary)]">
                Punteggio umanità medio
              </span>
            </CardContent>
          </Card>
        )}

        {/* Score trend chart */}
        <ScoreTrend analyses={analyses} />

        {/* Recurring patterns */}
        <RecurringPatterns findings={allFindings} />

        {/* Analysis history */}
        <AnalysisHistory />
      </div>
    </main>
  );
}
