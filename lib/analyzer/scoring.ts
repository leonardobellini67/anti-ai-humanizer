import type { Finding, RadarAxis, RadarScores } from "./types";
import { rules } from "./rules";

const MAX_EXPECTED: Record<RadarAxis, number> = {
  stereotyped_phrases: 6,
  generic_tone: 4,
  abstractness: 4,
  artificial_structure: 4,
  standard_cta: 2,
  redundancy: 2,
};

const SEVERITY_WEIGHT = { critical: 1.5, warning: 1.0 } as const;

const AXES = Object.keys(MAX_EXPECTED) as RadarAxis[];

const RULE_AXIS_MAP = new Map(rules.map((r) => [r.id, r.radar_axis]));

function ruleAxis(ruleId: string): RadarAxis {
  return RULE_AXIS_MAP.get(ruleId) ?? "stereotyped_phrases";
}

export function computeRadarScores(findings: Finding[]): RadarScores {
  const scores = Object.fromEntries(AXES.map((a) => [a, 0])) as RadarScores;

  for (const f of findings) {
    const axis = ruleAxis(f.rule_id);
    scores[axis] += SEVERITY_WEIGHT[f.severity];
  }

  for (const axis of AXES) {
    scores[axis] = Math.min(100, Math.round((scores[axis] / MAX_EXPECTED[axis]) * 100));
  }

  return scores;
}

export function computeOverallScore(scores: RadarScores): number {
  const values = AXES.map((a) => scores[a]);
  return Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
}
