import { SearchInput } from "@/components/search-input";

export default function LandingPage() {
  return (
    <section className="relative">
      <div className="max-w-3xl mx-auto px-6 pt-24 pb-16 text-center">
        <h1 className="text-5xl sm:text-6xl font-semibold tracking-tight leading-none">
          <span className="gradient-text">scan before you ape.</span>
        </h1>
        <p className="mt-5 text-muted max-w-xl mx-auto">
          Paste a Solana mint and get a 0–100 safety score across authorities, LP,
          holders, honeypot simulation, and creator history.
        </p>
        <div className="mt-10">
          <SearchInput />
        </div>
        <div className="mt-10 grid grid-cols-3 gap-3 text-xs text-muted mono">
          <div className="border border-border rounded-md p-3">authorities</div>
          <div className="border border-border rounded-md p-3">lp status</div>
          <div className="border border-border rounded-md p-3">holders</div>
          <div className="border border-border rounded-md p-3">honeypot sim</div>
          <div className="border border-border rounded-md p-3">creator history</div>
          <div className="border border-border rounded-md p-3">metadata</div>
        </div>
      </div>
    </section>
  );
}
