import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const rawLimit = parseInt(searchParams.get("limit") ?? "20", 10) || 20;
  const limit = Math.min(50, Math.max(1, rawLimit));
  const offset = (page - 1) * limit;

  const { data: analyses, error: dbError, count } = await supabase
    .from("analyses")
    .select(
      "id, original_text, overall_score, char_count, humanized_text, created_at",
      { count: "exact" }
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (dbError) {
    return NextResponse.json(
      { error: "db_error", message: "Errore nel recupero delle analisi." },
      { status: 500 }
    );
  }

  const shaped = (analyses ?? []).map((a) => ({
    id: a.id,
    original_text: a.original_text,
    overall_score: a.overall_score,
    char_count: a.char_count,
    has_humanized: a.humanized_text != null && a.humanized_text !== "",
    created_at: a.created_at,
  }));

  return NextResponse.json({
    analyses: shaped,
    total: count ?? 0,
    page,
    limit,
  });
}
