import { CURRENT_CHAIN_NAME, FEE_AMOUNT, GAS_TOKEN_SYMBOL, MAX_CARDS, REVEAL_LATENCY } from "@/lib/site";

const STATS = [
  { value: FEE_AMOUNT, unit: GAS_TOKEN_SYMBOL, label: "Cost per draw" },
  { value: `~${REVEAL_LATENCY.replace(" seconds", "")}`, unit: "seconds", label: "Time to reveal" },
  { value: String(MAX_CARDS), unit: "cards", label: "Full deck" },
  { value: CURRENT_CHAIN_NAME, unit: "network", label: "Where it's live" },
] as const;

export function StatBar() {
  return (
    <section className="px-6 py-12">
      <div className="hairline-grid mx-auto max-w-5xl grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {STATS.map((stat) => (
          <div key={stat.label} className="hairline-cell text-center">
            <div className="text-2xl font-bold tracking-tight md:text-4xl">{stat.value}</div>
            <div className="mt-1 text-xs uppercase tracking-wider text-gray-600">{stat.unit}</div>
            <div className="mt-2 text-sm text-gray-400">{stat.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
