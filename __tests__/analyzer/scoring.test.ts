import { computeRadarScores, computeOverallScore } from "@/lib/analyzer/scoring";
import type { Finding } from "@/lib/analyzer/types";

describe("computeRadarScores", () => {
  it("returns 0 for all axes with no findings", () => {
    const scores = computeRadarScores([]);
    expect(scores.stereotyped_phrases).toBe(0);
    expect(scores.generic_tone).toBe(0);
  });

  it("scores critical findings at 1.5x weight", () => {
    const findings: Finding[] = [
      { rule_id: "vocab_panorama", start_index: 0, end_index: 10, matched_text: "test", severity: "critical", explanation: "", suggestion: "" },
    ];
    const scores = computeRadarScores(findings);
    // 1 critical finding on stereotyped_phrases: (1.5 / 6) * 100 = 25
    expect(scores.stereotyped_phrases).toBe(25);
  });

  it("caps at 100", () => {
    // Use the real rule ID vocab_panorama (axis: stereotyped_phrases) repeated many times
    const findings: Finding[] = Array(10).fill(null).map(() => ({
      rule_id: "vocab_panorama", start_index: 0, end_index: 10, matched_text: "test", severity: "critical" as const, explanation: "", suggestion: "",
    }));
    const scores = computeRadarScores(findings);
    expect(scores.stereotyped_phrases).toBe(100);
  });
});

describe("computeOverallScore", () => {
  it("averages all 6 axes", () => {
    const scores = {
      stereotyped_phrases: 60, generic_tone: 40, abstractness: 80,
      artificial_structure: 20, standard_cta: 100, redundancy: 0,
    };
    expect(computeOverallScore(scores)).toBe(50);
  });
});
