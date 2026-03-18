import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { humanizeText } from "@/lib/humanizer/client";
import type { Finding, RadarScores } from "@/lib/analyzer/types";

export async function POST(request: NextRequest) {
  // Auth check
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // Parse body
  let body: {
    text?: unknown;
    findings?: unknown;
    radar_scores?: unknown;
    overall_score?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "text_invalid", message: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const { text, findings, radar_scores, overall_score } = body;

  // Validate text
  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return NextResponse.json(
      { error: "text_invalid", message: "Il testo non può essere vuoto." },
      { status: 400 }
    );
  }
  if (text.length > 3000) {
    return NextResponse.json(
      {
        error: "text_invalid",
        message: "Il testo non può superare i 3000 caratteri.",
      },
      { status: 400 }
    );
  }

  // Validate findings
  if (!Array.isArray(findings)) {
    return NextResponse.json(
      { error: "text_invalid", message: "Il campo findings deve essere un array." },
      { status: 400 }
    );
  }

  // Call humanizer with AbortController timeout (30s)
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30_000);

  let humanizedText: string;
  try {
    humanizedText = await Promise.race([
      humanizeText(text, findings as Finding[]),
      new Promise<never>((_, reject) => {
        controller.signal.addEventListener("abort", () =>
          reject(new Error("timeout"))
        );
      }),
    ]);
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    const message = err instanceof Error ? err.message : String(err);

    if (message === "timeout" || (err instanceof Error && err.name === "AbortError")) {
      return NextResponse.json(
        { error: "timeout", message: "La richiesta ha impiegato troppo tempo." },
        { status: 504 }
      );
    }
    if (message.includes("rate_limit") || message.includes("429")) {
      return NextResponse.json(
        { error: "rate_limited", message: "Riprova tra qualche secondo." },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "ai_error", message: "Errore nella generazione. Riprova." },
      { status: 500 }
    );
  } finally {
    clearTimeout(timeoutId);
  }

  // Save to analyses table
  const { data: analysis, error: dbError } = await supabase
    .from("analyses")
    .insert({
      original_text: text,
      char_count: text.length,
      radar_scores: radar_scores as RadarScores,
      overall_score: overall_score as number,
      findings: findings as Finding[],
      humanized_text: humanizedText,
      user_id: user.id,
    })
    .select("id")
    .single();

  if (dbError || !analysis) {
    return NextResponse.json(
      { error: "ai_error", message: "Errore nel salvataggio dell'analisi." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    humanized_text: humanizedText,
    analysis_id: analysis.id,
  });
}
