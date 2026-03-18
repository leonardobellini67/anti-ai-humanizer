"use client";

export const dynamic = "force-dynamic";

import { useEffect, useRef, useState } from "react";

import { TextInput } from "@/components/analyzer/text-input";
import { TextHighlights } from "@/components/analyzer/text-highlights";
import { RadarCard } from "@/components/radar/radar-card";
import { DiffView } from "@/components/humanizer/diff-view";
import { HumanizeButton } from "@/components/humanizer/humanize-button";
import { AuthGate } from "@/components/auth/auth-gate";
import { Button } from "@/components/ui/button";

import { analyzeText } from "@/lib/analyzer/engine";
import { createClient } from "@/lib/supabase/client";
import type { AnalysisResult, Finding } from "@/lib/analyzer/types";

type Phase = "input" | "results" | "humanized";

const LS_LAST_ANALYSIS = "veravoce_last_analysis";
const LS_FREE_ANALYSES = "veravoce_free_analyses";

interface SavedAnalysis {
  text: string;
  findings: Finding[];
  radar_scores: AnalysisResult["radar_scores"];
  overall_score: number;
}

function getFreeAnalysesCount(): number {
  if (typeof window === "undefined") return 0;
  const raw = localStorage.getItem(LS_FREE_ANALYSES);
  const parsed = parseInt(raw ?? "0", 10);
  return isNaN(parsed) ? 0 : parsed;
}

function incrementFreeAnalyses(): void {
  const current = getFreeAnalysesCount();
  localStorage.setItem(LS_FREE_ANALYSES, String(current + 1));
}

export default function AnalisiPage() {
  const [phase, setPhase] = useState<Phase>("input");
  const [inputText, setInputText] = useState("");
  const [analyzing, setAnalyzing] = useState(false);

  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [analyzedText, setAnalyzedText] = useState("");

  const [humanizedText, setHumanizedText] = useState("");
  const [humanizing, setHumanizing] = useState(false);
  const [humanizeError, setHumanizeError] = useState<string | null>(null);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showFindings, setShowFindings] = useState(false);

  const findingsPanelRef = useRef<HTMLDivElement>(null);

  // Check auth on mount
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setIsAuthenticated(!!data.user);
    });
  }, []);

  // On mount: restore last analysis from localStorage if available
  useEffect(() => {
    const raw = localStorage.getItem(LS_LAST_ANALYSIS);
    if (!raw) return;
    try {
      const saved: SavedAnalysis = JSON.parse(raw);
      if (
        saved &&
        typeof saved.text === "string" &&
        Array.isArray(saved.findings) &&
        saved.radar_scores &&
        typeof saved.overall_score === "number"
      ) {
        setAnalyzedText(saved.text);
        setInputText(saved.text);
        setAnalysisResult({
          findings: saved.findings,
          radar_scores: saved.radar_scores,
          overall_score: saved.overall_score,
        });
        setPhase("results");
      }
    } catch {
      // Invalid JSON — ignore
    }
  }, []);

  function handleAnalyze() {
    if (!inputText.trim()) return;
    setAnalyzing(true);
    // Run synchronously but yield to the event loop first so the UI can render
    setTimeout(() => {
      const result = analyzeText(inputText);
      const saved: SavedAnalysis = {
        text: inputText,
        findings: result.findings,
        radar_scores: result.radar_scores,
        overall_score: result.overall_score,
      };
      localStorage.setItem(LS_LAST_ANALYSIS, JSON.stringify(saved));
      incrementFreeAnalyses();
      setAnalysisResult(result);
      setAnalyzedText(inputText);
      setPhase("results");
      setAnalyzing(false);
    }, 0);
  }

  async function handleHumanize() {
    if (!analysisResult) return;
    setHumanizing(true);
    setHumanizeError(null);
    try {
      const res = await fetch("/api/humanize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: analyzedText,
          findings: analysisResult.findings,
          radar_scores: analysisResult.radar_scores,
          overall_score: analysisResult.overall_score,
        }),
      });
      if (!res.ok) {
        throw new Error(`Server error: ${res.status}`);
      }
      const data: { humanized_text: string; analysis_id: string } = await res.json();
      setHumanizedText(data.humanized_text);
      setPhase("humanized");
    } catch (err) {
      setHumanizeError(err instanceof Error ? err.message : "Errore sconosciuto");
    } finally {
      setHumanizing(false);
    }
  }

  async function handleRegenerate() {
    await handleHumanize();
  }

  function handleCopyHumanized() {
    if (humanizedText) {
      navigator.clipboard.writeText(humanizedText);
    }
  }

  function handleToggleFindings() {
    setShowFindings((prev) => !prev);
    if (!showFindings && findingsPanelRef.current) {
      setTimeout(() => {
        findingsPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 50);
    }
  }

  function handleNewAnalysis() {
    setPhase("input");
    setInputText("");
    setAnalysisResult(null);
    setAnalyzedText("");
    setHumanizedText("");
    setHumanizeError(null);
    setShowFindings(false);
    localStorage.removeItem(LS_LAST_ANALYSIS);
  }

  const freeCount = getFreeAnalysesCount();
  const showAuthGate = !isAuthenticated && freeCount >= 1;

  return (
    <main className="min-h-screen bg-[var(--vv-bg)]">
      <div className="max-w-6xl mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold text-[var(--vv-text-primary)] mb-8">
          Analizza il tuo testo
        </h1>

        {/* ── INPUT PHASE ── */}
        {phase === "input" && (
          <div className="bg-white border border-[var(--vv-border)] rounded-2xl p-6 flex flex-col gap-4">
            <TextInput
              value={inputText}
              onChange={setInputText}
              disabled={analyzing}
            />
            <div className="flex justify-end">
              <Button
                onClick={handleAnalyze}
                disabled={analyzing || !inputText.trim()}
                className="rounded-full px-6 py-2.5 bg-[var(--vv-brand)] hover:bg-[var(--vv-brand-hover)] text-white transition-colors"
              >
                {analyzing ? "Analisi in corso…" : "Analizza"}
              </Button>
            </div>
          </div>
        )}

        {/* ── RESULTS PHASE ── */}
        {phase === "results" && analysisResult && (
          <div className="flex flex-col gap-6">
            {/* Two-column layout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Left: highlighted text */}
              <div className="bg-white border border-[var(--vv-border)] rounded-2xl p-6">
                <h2 className="text-base font-semibold text-[var(--vv-text-primary)] mb-4">
                  Testo analizzato
                </h2>
                <TextHighlights
                  text={analyzedText}
                  findings={analysisResult.findings}
                />
              </div>

              {/* Right: radar + findings */}
              <div className="flex flex-col gap-4">
                <RadarCard
                  scores={analysisResult.radar_scores}
                  overallScore={analysisResult.overall_score}
                />
              </div>
            </div>

            {/* Humanize CTA or AuthGate */}
            <div className="relative bg-white border border-[var(--vv-border)] rounded-2xl p-6 flex flex-col items-center gap-3">
              {showAuthGate ? (
                <AuthGate />
              ) : (
                <>
                  <HumanizeButton
                    onClick={handleHumanize}
                    loading={humanizing}
                    disabled={humanizing}
                  />
                  {humanizeError && (
                    <div className="w-full mt-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex flex-col gap-2">
                      <p className="text-sm text-red-600 font-medium">
                        Errore durante la riscrittura
                      </p>
                      <p className="text-sm text-red-500">{humanizeError}</p>
                      <Button
                        size="sm"
                        variant="outline"
                        className="self-start rounded-full border-red-300 text-red-600 hover:bg-red-100"
                        onClick={handleHumanize}
                        disabled={humanizing}
                      >
                        Riprova
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* ── HUMANIZED PHASE ── */}
        {phase === "humanized" && analysisResult && (
          <div className="flex flex-col gap-6">
            {/* Diff view */}
            <div className="bg-white border border-[var(--vv-border)] rounded-2xl p-6">
              <h2 className="text-base font-semibold text-[var(--vv-text-primary)] mb-4">
                Confronto testi
              </h2>
              <DiffView original={analyzedText} humanized={humanizedText} />
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap gap-3">
              <Button
                onClick={handleCopyHumanized}
                variant="outline"
                className="rounded-full"
              >
                Copia testo
              </Button>
              <Button
                onClick={handleRegenerate}
                disabled={humanizing}
                variant="outline"
                className="rounded-full"
              >
                {humanizing ? "Rigenerazione…" : "Rigenera proposta"}
              </Button>
              <Button
                onClick={handleToggleFindings}
                variant="outline"
                className="rounded-full"
              >
                {showFindings ? "Nascondi regole applicate" : "Vedi regole applicate"}
              </Button>
              <Button
                onClick={handleNewAnalysis}
                variant="outline"
                className="rounded-full"
              >
                Nuova analisi
              </Button>
            </div>

            {/* Findings panel (togglable) */}
            {showFindings && (
              <div
                ref={findingsPanelRef}
                className="bg-white border border-[var(--vv-border)] rounded-2xl p-6"
              >
                <h2 className="text-base font-semibold text-[var(--vv-text-primary)] mb-4">
                  Regole applicate
                </h2>
                <TextHighlights
                  text={analyzedText}
                  findings={analysisResult.findings}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
