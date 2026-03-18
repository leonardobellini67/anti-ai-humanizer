"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface Analysis {
  id: string;
  original_text: string;
  overall_score: number;
  char_count: number;
  has_humanized: boolean;
  created_at: string;
}

interface ApiResponse {
  analyses: Analysis[];
  total: number;
  page: number;
  limit: number;
}

const PAGE_SIZE = 10;

function scoreColor(score: number): string {
  if (score < 30) return "var(--vv-positive)";
  if (score <= 60) return "var(--vv-warning)";
  return "var(--vv-critical)";
}

function formatDate(dateStr: string): string {
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(dateStr));
}

export function AnalysisHistory() {
  const router = useRouter();
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/analyses?page=${page}&limit=${PAGE_SIZE}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<ApiResponse>;
      })
      .then((data) => {
        if (!cancelled) {
          setAnalyses(data.analyses);
          setTotal(data.total);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Errore sconosciuto");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [page]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Cronologia analisi</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-[var(--vv-text-secondary)]">Caricamento…</p>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Cronologia analisi</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-[var(--vv-critical)]">Errore: {error}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Cronologia analisi</CardTitle>
      </CardHeader>
      <CardContent>
        {analyses.length === 0 ? (
          <p className="text-sm text-[var(--vv-text-secondary)]">Nessuna analisi trovata.</p>
        ) : (
          <>
            <ul className="flex flex-col gap-2">
              {analyses.map((analysis) => (
                <li
                  key={analysis.id}
                  onClick={() => router.push("/analisi")}
                  className="flex items-center justify-between gap-4 rounded-xl border border-[var(--vv-border)] bg-[var(--vv-surface)] px-4 py-3 cursor-pointer hover:bg-[var(--vv-bg)] transition-colors"
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <p className="text-sm text-[var(--vv-text-primary)] truncate">
                      {analysis.original_text.slice(0, 100)}
                      {analysis.original_text.length > 100 ? "…" : ""}
                    </p>
                    <p className="text-xs text-[var(--vv-text-secondary)]">
                      {formatDate(analysis.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold text-white"
                      style={{ backgroundColor: scoreColor(analysis.overall_score) }}
                    >
                      {analysis.overall_score}
                    </span>
                    {analysis.has_humanized && (
                      <span
                        title="Testo umanizzato disponibile"
                        className="inline-flex items-center justify-center size-5 rounded-full"
                        style={{ backgroundColor: "var(--vv-positive)" }}
                      >
                        <CheckIcon className="size-3 text-white" />
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                >
                  Precedente
                </Button>
                <span className="text-xs text-[var(--vv-text-secondary)]">
                  {page} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                >
                  Successivo
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
