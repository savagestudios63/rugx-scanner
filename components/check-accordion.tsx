"use client";

import * as Accordion from "@radix-ui/react-accordion";
import { ChevronDown } from "lucide-react";
import type { CheckResult, Severity } from "@/lib/scanner/types";
import { cn } from "@/lib/utils";

const palette: Record<Severity, string> = {
  pass: "border-severity-pass/40 text-severity-pass bg-severity-pass/5",
  warn: "border-severity-warn/40 text-severity-warn bg-severity-warn/5",
  fail: "border-severity-fail/40 text-severity-fail bg-severity-fail/5",
  info: "border-border text-muted bg-transparent",
};

const dot: Record<Severity, string> = {
  pass: "bg-severity-pass",
  warn: "bg-severity-warn",
  fail: "bg-severity-fail",
  info: "bg-muted",
};

export function CheckAccordion({ checks }: { checks: CheckResult[] }) {
  return (
    <Accordion.Root type="multiple" className="space-y-2">
      {checks.map((c) => (
        <Accordion.Item
          key={c.id}
          value={c.id}
          className={cn(
            "rounded-lg border bg-panel overflow-hidden",
            palette[c.severity],
          )}
        >
          <Accordion.Header>
            <Accordion.Trigger className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/[0.02] group">
              <div className="flex items-center gap-3 text-left">
                <span
                  className={cn("h-2 w-2 rounded-full", dot[c.severity])}
                  aria-hidden
                />
                <div>
                  <div className="text-sm font-medium text-text">{c.title}</div>
                  <div className="text-xs text-muted mono mt-0.5">{c.summary}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="mono text-sm">{c.score}/100</span>
                <ChevronDown className="h-4 w-4 text-muted transition-transform group-data-[state=open]:rotate-180" />
              </div>
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content className="px-4 pb-4 pt-0 text-xs text-muted mono overflow-hidden">
            <pre className="whitespace-pre-wrap break-words bg-black/40 border border-border rounded-md p-3 max-h-80 overflow-auto">
              {JSON.stringify(c.details, null, 2)}
            </pre>
            {c.error && (
              <p className="mt-2 text-severity-fail">error: {c.error}</p>
            )}
          </Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}
