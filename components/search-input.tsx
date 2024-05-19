"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { isValidSolanaMint } from "@/lib/utils";

export function SearchInput() {
  const router = useRouter();
  const [val, setVal] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const mint = val.trim();
    if (!isValidSolanaMint(mint)) {
      setErr("not a valid Solana mint address");
      return;
    }
    setErr(null);
    router.push(`/token/${mint}`);
  }

  return (
    <form onSubmit={submit} className="max-w-2xl mx-auto">
      <div className="flex items-center gap-2 rounded-lg border border-border bg-panel px-3 py-2 focus-within:border-accent-green/60 transition-colors">
        <span className="text-muted text-sm mono">mint</span>
        <input
          value={val}
          onChange={(e) => setVal(e.target.value)}
          placeholder="paste Solana mint address…"
          className="flex-1 bg-transparent outline-none py-2 px-2 mono text-sm placeholder:text-muted"
          spellCheck={false}
          autoFocus
        />
        <button
          type="submit"
          className="rounded-md px-4 py-2 text-sm font-medium bg-accent-green/20 text-accent-green border border-accent-green/40 hover:bg-accent-green/30 transition-colors"
        >
          scan →
        </button>
      </div>
      {err && <p className="mt-2 text-sm text-severity-fail">{err}</p>}
    </form>
  );
}
