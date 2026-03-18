"use client";

import { Card, CardContent, CardHeader, CardTitle, CardAction } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RadarChartComponent } from "./radar-chart";
import type { RadarScores, RadarAxis } from "@/lib/analyzer/types";

const LABELS: Record<RadarAxis, string> = {
  stereotyped_phrases: "Frasi stereotipate",
  generic_tone: "Tono generico",
  abstractness: "Astrattezza",
  artificial_structure: "Struttura artificiale",
  standard_cta: "CTA standard",
  redundancy: "Ridondanza",
};

interface RadarCardProps {
  scores: RadarScores;
  overallScore: number;
  badge?: string;
}

export function RadarCard({ scores, overallScore, badge }: RadarCardProps) {
  const highestAxis = (Object.keys(scores) as RadarAxis[]).reduce((a, b) =>
    scores[a] >= scores[b] ? a : b
  );
  const highestScore = scores[highestAxis];
  const highestLabel = LABELS[highestAxis];

  return (
    <Card
      className="border border-[var(--vv-border)] rounded-[28px] shadow-none bg-white"
    >
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Radar AI</CardTitle>
        {badge && (
          <CardAction>
            <Badge variant="secondary">{badge}</Badge>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        <RadarChartComponent scores={scores} />
        <div className="flex flex-col items-center gap-1">
          <span className="text-4xl font-bold" style={{ color: "var(--vv-text-primary)" }}>
            {overallScore}
          </span>
          <span className="text-sm" style={{ color: "var(--vv-text-secondary)" }}>
            Punteggio AI
          </span>
        </div>
        <p className="text-sm text-center" style={{ color: "var(--vv-text-secondary)" }}>
          L&apos;asse più critico è {highestLabel} ({highestScore}/100)
        </p>
      </CardContent>
    </Card>
  );
}
