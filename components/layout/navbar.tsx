"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import type { User } from "@supabase/supabase-js";

export function Navbar() {
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.refresh();
  };

  return (
    <div className="sticky top-0 z-50 w-full px-4 pt-4">
      <nav
        className="max-w-4xl mx-auto flex items-center justify-between px-6 py-3 bg-white/80 backdrop-blur-md rounded-full shadow-sm border border-[var(--vv-border)]"
      >
        {/* Logo */}
        <Link
          href="/"
          className="text-base font-semibold tracking-tight text-[var(--vv-text-primary)] hover:text-[var(--vv-brand)] transition-colors"
        >
          VeraVoce
        </Link>

        {/* Center nav links */}
        <div className="flex items-center gap-6">
          <Link
            href="/analisi"
            className="text-sm text-[var(--vv-text-secondary)] hover:text-[var(--vv-text-primary)] transition-colors"
          >
            Analizza
          </Link>
          <Link
            href="/regole"
            className="text-sm text-[var(--vv-text-secondary)] hover:text-[var(--vv-text-primary)] transition-colors"
          >
            Regole
          </Link>
          {user && (
            <Link
              href="/dashboard"
              className="text-sm text-[var(--vv-text-secondary)] hover:text-[var(--vv-text-primary)] transition-colors"
            >
              Dashboard
            </Link>
          )}
        </div>

        {/* Auth state */}
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span className="text-sm text-[var(--vv-text-secondary)] hidden sm:block">
                {user.email}
              </span>
              <Button variant="outline" size="sm" onClick={handleSignOut}>
                Esci
              </Button>
            </>
          ) : (
            <Link href="/auth/login">
              <Button size="sm">Accedi</Button>
            </Link>
          )}
        </div>
      </nav>
    </div>
  );
}
