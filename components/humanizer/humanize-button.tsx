"use client"

import { ArrowRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface HumanizeButtonProps {
  onClick: () => void
  loading?: boolean
  disabled?: boolean
}

export function HumanizeButton({ onClick, loading = false, disabled = false }: HumanizeButtonProps) {
  return (
    <Button
      onClick={onClick}
      disabled={disabled || loading}
      className={cn(
        "rounded-full px-6 py-2.5 text-white",
        "bg-[var(--vv-brand)] hover:bg-[var(--vv-brand-hover)]",
        "gap-2 transition-colors",
        (disabled || loading) && "opacity-50"
      )}
    >
      {loading ? (
        <>
          <span
            className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
            aria-hidden="true"
          />
          <span>Elaborazione...</span>
        </>
      ) : (
        <>
          <span>Ottieni versione umana</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </>
      )}
    </Button>
  )
}
