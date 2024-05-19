import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "rugx — Solana token risk scanner",
  description:
    "Paste a Solana mint. Get a 0–100 safety score with a breakdown of authorities, LP, holders, creator history, honeypot simulation, and more.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="preconnect"
          href="https://fonts.googleapis.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
        />
      </head>
      <body className="bg-black text-text antialiased">
        <div className="min-h-screen flex flex-col">
          <header className="border-b border-border">
            <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
              <a href="/" className="flex items-center gap-2">
                <div className="h-6 w-6 rounded-sm bg-gradient-to-br from-accent-green to-accent-purple" />
                <span className="font-semibold tracking-tight">rugx</span>
                <span className="text-muted text-xs mono">/scanner</span>
              </a>
              <nav className="text-xs text-muted mono">solana · mainnet</nav>
            </div>
          </header>
          <main className="flex-1">{children}</main>
          <footer className="border-t border-border py-6 text-center text-xs text-muted">
            NOT FINANCIAL ADVICE · heuristic scanner · verify on-chain before trading
          </footer>
        </div>
      </body>
    </html>
  );
}
