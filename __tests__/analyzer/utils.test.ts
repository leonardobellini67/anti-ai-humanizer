import { splitSentences, splitParagraphs, jaccard, extractKeywords, countInText } from "@/lib/analyzer/utils";

describe("splitSentences", () => {
  it("splits Italian text on period, question mark, exclamation", () => {
    const result = splitSentences("Prima frase. Seconda frase? Terza!");
    expect(result).toEqual(["Prima frase.", "Seconda frase?", "Terza!"]);
  });

  it("returns empty array for empty string", () => {
    expect(splitSentences("")).toEqual([]);
  });

  it("captures trailing text without terminal punctuation", () => {
    const result = splitSentences("Prima frase. Seconda frase");
    expect(result).toEqual(["Prima frase.", "Seconda frase"]);
  });
});

describe("jaccard", () => {
  it("returns 1 for identical sets", () => {
    expect(jaccard(new Set(["a", "b"]), new Set(["a", "b"]))).toBe(1);
  });

  it("returns 0 for disjoint sets", () => {
    expect(jaccard(new Set(["a"]), new Set(["b"]))).toBe(0);
  });

  it("returns correct value for partial overlap", () => {
    expect(jaccard(new Set(["a", "b", "c"]), new Set(["b", "c", "d"]))).toBeCloseTo(0.5);
  });

  it("returns 0 for two empty sets", () => {
    expect(jaccard(new Set(), new Set())).toBe(0);
  });
});

describe("extractKeywords", () => {
  it("removes Italian stopwords and returns lowercase tokens", () => {
    const result = extractKeywords("Ho analizzato il profilo di LinkedIn");
    expect(result).toContain("analizzato");
    expect(result).toContain("profilo");
    expect(result).toContain("linkedin");
    expect(result).not.toContain("il");
    expect(result).not.toContain("di");
  });
});

describe("countInText", () => {
  it("counts regex matches", () => {
    expect(countInText("ho fatto ho detto ho visto", /\bho\b/gi)).toBe(3);
  });
});
