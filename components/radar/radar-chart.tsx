"use client";

import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
} from "recharts";
import type { RadarScores, RadarAxis } from "@/lib/analyzer/types";

const AXES: RadarAxis[] = [
  "stereotyped_phrases",
  "generic_tone",
  "abstractness",
  "artificial_structure",
  "standard_cta",
  "redundancy",
];

const LABELS: Record<RadarAxis, string> = {
  stereotyped_phrases: "Frasi stereotipate",
  generic_tone: "Tono generico",
  abstractness: "Astrattezza",
  artificial_structure: "Struttura artificiale",
  standard_cta: "CTA standard",
  redundancy: "Ridondanza",
};

interface RadarChartProps {
  scores: RadarScores;
}

export function RadarChartComponent({ scores }: RadarChartProps) {
  const data = AXES.map((key) => ({ axis: LABELS[key], value: scores[key] }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <RadarChart data={data}>
        <PolarGrid />
        <PolarAngleAxis dataKey="axis" tick={{ fontSize: 12 }} />
        <Radar
          dataKey="value"
          fill="var(--vv-brand)"
          fillOpacity={0.25}
          stroke="var(--vv-brand)"
          strokeWidth={2}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}
