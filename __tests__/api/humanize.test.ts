import { NextRequest } from "next/server";
import { POST } from "@/app/api/humanize/route";

// --- Mocks ---

const mockInsertSingle = jest.fn();
const mockFrom = jest.fn(() => ({
  insert: jest.fn(() => ({
    select: jest.fn(() => ({
      single: mockInsertSingle,
    })),
  })),
}));

const mockGetUser = jest.fn();

jest.mock("@/lib/supabase/server", () => ({
  createClient: jest.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: mockFrom,
  })),
}));

jest.mock("@/lib/humanizer/client", () => ({
  humanizeText: jest.fn(async () => "Da quando LinkedIn ha cambiato tutto..."),
}));

// Helper
function makeRequest(body: unknown): NextRequest {
  return new NextRequest("http://localhost/api/humanize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const validBody = {
  text: "Questo è un testo di test valido.",
  findings: [
    {
      rule_id: "vocab_panorama",
      start_index: 0,
      end_index: 10,
      matched_text: "nel panorama",
      severity: "critical",
      explanation: "Segnale AI",
      suggestion: "Usa dato specifico",
    },
  ],
  radar_scores: { stereotyped_phrases: 50, generic_tone: 30, abstractness: 20, artificial_structure: 10, standard_cta: 5, redundancy: 15 },
  overall_score: 55,
};

beforeEach(() => {
  jest.clearAllMocks();
  mockGetUser.mockResolvedValue({ data: { user: { id: "user-123" } }, error: null });
  mockInsertSingle.mockResolvedValue({ data: { id: "analysis-uuid-456" }, error: null });
});

describe("POST /api/humanize", () => {
  it("returns 400 for missing text field", async () => {
    const req = makeRequest({ findings: [], radar_scores: {}, overall_score: 0 });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("text_invalid");
  });

  it("returns 400 for empty text string", async () => {
    const req = makeRequest({ text: "   ", findings: [], radar_scores: {}, overall_score: 0 });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("text_invalid");
  });

  it("returns 400 for text longer than 3000 characters", async () => {
    const longText = "a".repeat(3001);
    const req = makeRequest({ text: longText, findings: [], radar_scores: {}, overall_score: 0 });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("text_invalid");
  });

  it("returns 400 for missing findings array", async () => {
    const req = makeRequest({ text: "Testo valido.", radar_scores: {}, overall_score: 0 });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("text_invalid");
  });

  it("returns 400 when findings is not an array", async () => {
    const req = makeRequest({ text: "Testo valido.", findings: "not-an-array", radar_scores: {}, overall_score: 0 });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("text_invalid");
  });

  it("returns 401 when not authenticated", async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: new Error("no session") });
    const req = makeRequest(validBody);
    const res = await POST(req);
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBe("unauthorized");
  });

  it("returns 200 with humanized_text and analysis_id for valid input", async () => {
    const req = makeRequest(validBody);
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.humanized_text).toBe("Da quando LinkedIn ha cambiato tutto...");
    expect(body.analysis_id).toBe("analysis-uuid-456");
  });

  it("returns 504 when humanizeText times out", async () => {
    const { humanizeText } = await import("@/lib/humanizer/client");
    (humanizeText as jest.Mock).mockRejectedValueOnce(new Error("timeout"));

    const req = makeRequest(validBody);
    const res = await POST(req);
    expect(res.status).toBe(504);
    const body = await res.json();
    expect(body.error).toBe("timeout");
  });

  it("returns 429 when Anthropic returns rate limit error", async () => {
    const { humanizeText } = await import("@/lib/humanizer/client");
    (humanizeText as jest.Mock).mockRejectedValueOnce(new Error("rate_limit exceeded 429"));

    const req = makeRequest(validBody);
    const res = await POST(req);
    expect(res.status).toBe(429);
    const body = await res.json();
    expect(body.error).toBe("rate_limited");
  });

  it("returns 500 when Anthropic returns a generic API error", async () => {
    const { humanizeText } = await import("@/lib/humanizer/client");
    (humanizeText as jest.Mock).mockRejectedValueOnce(new Error("Internal server error"));

    const req = makeRequest(validBody);
    const res = await POST(req);
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBe("ai_error");
  });
});
