"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AnalysisPoint {
  overall_score: number;
  created_at: string;
}

interface ScoreTrendProps {
  analyses: AnalysisPoint[];
}

function formatShortDate(dateStr: string): string {
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "2-digit",
  }).format(new Date(dateStr));
}

export function ScoreTrend({ analyses }: ScoreTrendProps) {
  if (analyses.length < 2) return null;

  const data = analyses
    .slice(0, 20)
    .reverse()
    .map((a) => ({
      date: formatShortDate(a.created_at),
      score: a.overall_score,
    }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Andamento punteggio AI</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: -16 }}>
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: "var(--vv-text-secondary)" }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fontSize: 11, fill: "var(--vv-text-secondary)" }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{
                background: "var(--vv-surface)",
                border: "1px solid var(--vv-border)",
                borderRadius: "8px",
                fontSize: "12px",
              }}
              labelStyle={{ color: "var(--vv-text-secondary)" }}
              itemStyle={{ color: "var(--vv-text-primary)" }}
              formatter={(value) => [value, "Punteggio AI"]}
            />
            <Line
              type="monotone"
              dataKey="score"
              stroke="var(--vv-brand)"
              strokeWidth={2}
              dot={{ r: 3, fill: "var(--vv-brand)", strokeWidth: 0 }}
              activeDot={{ r: 5, fill: "var(--vv-brand)", strokeWidth: 0 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
