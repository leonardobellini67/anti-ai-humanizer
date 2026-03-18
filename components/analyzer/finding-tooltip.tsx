"use client";

import { useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import type { Finding } from "@/lib/analyzer/types";

interface FindingTooltipProps {
  finding: Finding;
  children: React.ReactNode;
}

export function FindingTooltip({ finding, children }: FindingTooltipProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);

  const isWarning = finding.severity === "warning";
  const borderColor = isWarning ? "border-amber-400" : "border-red-500";
  const badgeClass = isWarning
    ? "bg-amber-100 text-amber-800 border-amber-300"
    : "bg-red-100 text-red-700 border-red-300";

  function handleToggle(e: React.MouseEvent) {
    e.stopPropagation();
    setOpen((prev) => !prev);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setOpen((prev) => !prev);
    }
    if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <span
      ref={containerRef}
      className="relative inline"
      onClick={handleToggle}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-expanded={open}
      aria-label={`Finding: ${finding.rule_id}`}
    >
      {children}

      {open && (
        <>
          {/* Backdrop to close on outside click */}
          <span
            className="fixed inset-0 z-10"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
            }}
            aria-hidden
          />
          <span
            className={`
              absolute bottom-full left-0 z-20 mb-2 w-72 rounded-xl border-l-4
              ${borderColor} bg-white p-3 shadow-lg
              text-left text-sm text-[var(--vv-text-primary)]
            `}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <span className="mb-2 flex items-center gap-2">
              <span className="font-mono text-xs text-[var(--vv-text-secondary)]">
                {finding.rule_id}
              </span>
              <Badge
                className={`border text-xs font-semibold ${badgeClass}`}
                variant="outline"
              >
                {finding.severity}
              </Badge>
            </span>

            {/* Explanation */}
            <span className="mb-1 block leading-snug">
              {finding.explanation}
            </span>

            {/* Suggestion */}
            <span className="block italic text-[var(--vv-text-secondary)]">
              {finding.suggestion}
            </span>
          </span>
        </>
      )}
    </span>
  );
}
