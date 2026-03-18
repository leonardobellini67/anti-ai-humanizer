"use client"

import Link from "next/link"
import { ShieldCheck } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export function AuthGate() {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center backdrop-blur-sm bg-white/60">
      <Card className="w-full max-w-sm shadow-xl">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--vv-brand)]/10">
            <ShieldCheck className="size-6 text-[var(--vv-brand)]" aria-hidden="true" />
          </div>
          <CardTitle className="text-base font-semibold text-[var(--vv-text-primary)]">
            Registrati per la versione umanizzata
          </CardTitle>
          <CardDescription className="text-[var(--vv-text-secondary)]">
            Crea un account gratuito per accedere alla riscrittura AI
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-3">
          <Link
            href="/auth/register"
            className="inline-flex w-full items-center justify-center rounded-full bg-[var(--vv-brand)] px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--vv-brand-hover)]"
          >
            Registrati gratis
          </Link>
        </CardContent>

        <CardFooter className="justify-center border-t bg-transparent py-3">
          <p className="text-xs text-[var(--vv-text-secondary)]">
            Hai già un account?{" "}
            <Link
              href="/auth/login"
              className="font-medium text-[var(--vv-brand)] underline-offset-2 hover:underline"
            >
              Accedi
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  )
}
