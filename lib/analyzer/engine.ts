import type { AnalysisResult } from "./types";
import { rules } from "./rules";
import { computeRadarScores, computeOverallScore } from "./scoring";

export function analyzeText(text: string): AnalysisResult {
  const findings = rules.flatMap((rule) => rule.detect(text));
  const radar_scores = computeRadarScores(findings);
  const overall_score = computeOverallScore(radar_scores);
  return { findings, radar_scores, overall_score };
}
