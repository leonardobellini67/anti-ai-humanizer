"use client";

import { Textarea } from "@/components/ui/textarea";

const MAX_CHARS = 3000;

interface TextInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function TextInput({ value, onChange, disabled }: TextInputProps) {
  const count = value.length;
  const overLimit = count > MAX_CHARS;

  return (
    <div className="relative">
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder="Paste your text here to analyze it for AI-like patterns…"
        className="
          min-h-[200px] w-full resize-y rounded-xl border border-[var(--vv-border)]
          bg-white px-4 py-3 text-sm text-[var(--vv-text-primary)]
          placeholder:text-[var(--vv-text-secondary)]
          focus-visible:border-[var(--vv-brand)] focus-visible:ring-2
          focus-visible:ring-[var(--vv-brand)]/30
          disabled:cursor-not-allowed disabled:opacity-50
        "
      />
      <span
        className={`
          absolute bottom-2 right-3 select-none text-sm
          ${overLimit ? "text-red-500" : "text-[var(--vv-text-secondary)]"}
        `}
      >
        {count}/{MAX_CHARS}
      </span>
    </div>
  );
}
