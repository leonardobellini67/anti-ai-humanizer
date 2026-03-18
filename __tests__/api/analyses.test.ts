import { NextRequest } from "next/server";
import { GET as getAnalyses } from "@/app/api/analyses/route";
import { GET as getAnalysisById } from "@/app/api/analyses/[id]/route";

// --- Shared mock state ---

let mockUserResult: { data: { user: { id: string } | null }; error: Error | null } = {
  data: { user: { id: "user-123" } },
  error: null,
};

let mockSelectResult: { data: unknown[] | null; error: Error | null; count: number | null } = {
  data: [],
  error: null,
  count: 0,
};

let mockSingleResult: { data: unknown | null; error: Error | null } = {
  data: null,
  error: null,
};

// Builder for the list query chain
function makeSelectChain() {
  return {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    range: jest.fn(() => Promise.resolve(mockSelectResult)),
    single: jest.fn(() => Promise.resolve(mockSingleResult)),
  };
}

const mockFrom = jest.fn(() => makeSelectChain());

const mockGetUser = jest.fn(() => Promise.resolve(mockUserResult));

jest.mock("@/lib/supabase/server", () => ({
  createClient: jest.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: mockFrom,
  })),
}));

// Helper
function makeRequest(path: string, params?: Record<string, string>): NextRequest {
  const url = new URL(`http://localhost${path}`);
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  }
  return new NextRequest(url.toString());
}

const sampleAnalyses = [
  {
    id: "uuid-1",
    original_text: "Testo di esempio uno.",
    overall_score: 55,
    char_count: 21,
    humanized_text: "Versione umanizzata.",
    created_at: "2026-03-18T10:00:00Z",
  },
  {
    id: "uuid-2",
    original_text: "Testo di esempio due.",
    overall_score: 30,
    char_count: 21,
    humanized_text: null,
    created_at: "2026-03-17T10:00:00Z",
  },
];

beforeEach(() => {
  jest.clearAllMocks();
  mockUserResult = { data: { user: { id: "user-123" } }, error: null };
  mockSelectResult = { data: [], error: null, count: 0 };
  mockSingleResult = { data: null, error: null };
  mockGetUser.mockImplementation(() => Promise.resolve(mockUserResult));
  mockFrom.mockImplementation(() => makeSelectChain());
});

// ─── GET /api/analyses ─────────────────────────────────────────────────────

describe("GET /api/analyses", () => {
  it("returns 401 when not authenticated", async () => {
    mockUserResult = { data: { user: null }, error: new Error("no session") };
    mockGetUser.mockResolvedValue(mockUserResult);

    const req = makeRequest("/api/analyses");
    const res = await getAnalyses(req);
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBe("unauthorized");
  });

  it("returns 200 with empty array when user has no analyses", async () => {
    mockSelectResult = { data: [], error: null, count: 0 };
    mockFrom.mockImplementation(() => makeSelectChain());

    const req = makeRequest("/api/analyses");
    const res = await getAnalyses(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.analyses).toEqual([]);
    expect(body.total).toBe(0);
  });

  it("defaults to page=1 and limit=20", async () => {
    mockSelectResult = { data: [], error: null, count: 0 };
    mockFrom.mockImplementation(() => makeSelectChain());

    const req = makeRequest("/api/analyses");
    const res = await getAnalyses(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.page).toBe(1);
    expect(body.limit).toBe(20);
  });

  it("returns paginated list with correct shape including has_humanized", async () => {
    mockSelectResult = { data: sampleAnalyses, error: null, count: 2 };
    mockFrom.mockImplementation(() => makeSelectChain());

    const req = makeRequest("/api/analyses", { page: "1", limit: "10" });
    const res = await getAnalyses(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.total).toBe(2);
    expect(body.page).toBe(1);
    expect(body.limit).toBe(10);
    expect(body.analyses).toHaveLength(2);

    const first = body.analyses[0];
    expect(first).toHaveProperty("id", "uuid-1");
    expect(first).toHaveProperty("original_text");
    expect(first).toHaveProperty("overall_score", 55);
    expect(first).toHaveProperty("char_count", 21);
    expect(first).toHaveProperty("has_humanized", true);
    expect(first).toHaveProperty("created_at");
    // humanized_text raw field should NOT be exposed
    expect(first).not.toHaveProperty("humanized_text");

    const second = body.analyses[1];
    expect(second).toHaveProperty("has_humanized", false);
  });

  it("caps limit at 50", async () => {
    mockSelectResult = { data: [], error: null, count: 0 };
    mockFrom.mockImplementation(() => makeSelectChain());

    const req = makeRequest("/api/analyses", { limit: "999" });
    const res = await getAnalyses(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.limit).toBe(50);
  });
});

// ─── GET /api/analyses/[id] ────────────────────────────────────────────────

describe("GET /api/analyses/[id]", () => {
  it("returns 401 when not authenticated", async () => {
    mockUserResult = { data: { user: null }, error: new Error("no session") };
    mockGetUser.mockResolvedValue(mockUserResult);

    const req = makeRequest("/api/analyses/uuid-1");
    const res = await getAnalysisById(req, { params: Promise.resolve({ id: "uuid-1" }) });
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBe("unauthorized");
  });

  it("returns 404 for non-existent analysis ID", async () => {
    mockSingleResult = { data: null, error: new Error("not found") };
    mockFrom.mockImplementation(() => makeSelectChain());

    const req = makeRequest("/api/analyses/nonexistent-id");
    const res = await getAnalysisById(req, {
      params: Promise.resolve({ id: "nonexistent-id" }),
    });
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error).toBe("not_found");
  });

  it("returns 200 with full analysis object for a valid ID", async () => {
    const fullAnalysis = {
      id: "uuid-1",
      original_text: "Testo.",
      overall_score: 55,
      char_count: 6,
      humanized_text: "Versione umanizzata.",
      radar_scores: {},
      findings: [],
      user_id: "user-123",
      created_at: "2026-03-18T10:00:00Z",
    };
    mockSingleResult = { data: fullAnalysis, error: null };
    mockFrom.mockImplementation(() => makeSelectChain());

    const req = makeRequest("/api/analyses/uuid-1");
    const res = await getAnalysisById(req, { params: Promise.resolve({ id: "uuid-1" }) });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.id).toBe("uuid-1");
    expect(body.humanized_text).toBe("Versione umanizzata.");
  });
});
