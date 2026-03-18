"use client";

import { FindingTooltip } from "@/components/analyzer/finding-tooltip";
import type { Finding } from "@/lib/analyzer/types";

interface TextHighlightsProps {
  text: string;
  findings: Finding[];
}

interface Segment {
  type: "plain" | "highlight";
  text: string;
  finding?: Finding;
}

function buildSegments(text: string, findings: Finding[]): Segment[] {
  if (findings.length === 0) {
    return [{ type: "plain", text }];
  }

  const sorted = [...findings].sort((a, b) => a.start_index - b.start_index);
  const segments: Segment[] = [];
  let cursor = 0;

  for (const finding of sorted) {
    const start = Math.max(finding.start_index, cursor);
    const end = Math.min(finding.end_index, text.length);

    if (start > cursor) {
      segments.push({ type: "plain", text: text.slice(cursor, start) });
    }

    if (start < end) {
      segments.push({
        type: "highlight",
        text: text.slice(start, end),
        finding,
      });
    }

    cursor = Math.max(cursor, end);
  }

  if (cursor < text.length) {
    segments.push({ type: "plain", text: text.slice(cursor) });
  }

  return segments;
}

export function TextHighlights({ text, findings }: TextHighlightsProps) {
  const segments = buildSegments(text, findings);

  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--vv-text-primary)]">
      {segments.map((segment, index) => {
        if (segment.type === "plain") {
          return <span key={index}>{segment.text}</span>;
        }

        const finding = segment.finding!;
        const underlineClass =
          finding.severity === "warning"
            ? "border-b-2 border-amber-400 cursor-pointer"
            : "border-b-2 border-red-500 cursor-pointer";

        return (
          <FindingTooltip key={index} finding={finding}>
            <span className={underlineClass}>{segment.text}</span>
          </FindingTooltip>
        );
      })}
    </p>
  );
}
