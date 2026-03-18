export type Severity = "warning" | "critical";

export type RadarAxis =
  | "stereotyped_phrases"
  | "generic_tone"
  | "abstractness"
  | "artificial_structure"
  | "standard_cta"
  | "redundancy";

export interface Finding {
  rule_id: string;
  start_index: number;
  end_index: number;
  matched_text: string;
  severity: Severity;
  explanation: string;
  suggestion: string;
}

export interface Rule {
  id: string;
  category: string;
  name: string;
  description: string;
  example_bad: string;
  example_good: string;
  severity: Severity;
  radar_axis: RadarAxis;
  detect: (text: string) => Finding[];
}

export type RadarScores = Record<RadarAxis, number>;

export interface AnalysisResult {
  findings: Finding[];
  radar_scores: RadarScores;
  overall_score: number;
}
