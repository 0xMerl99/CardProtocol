import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { ROADMAP, IS_TESTNET } from "@/lib/site";

export const metadata: Metadata = { title: "Roadmap | Card Protocol" };

const STATUS_STYLES: Record<(typeof ROADMAP)[number]["status"], string> = {
  shipped: "bg-emerald-500/15 text-emerald-400",
  "in-progress": "bg-ruby-500/15 text-ruby-400",
  planned: "bg-zinc-500/15 text-zinc-400",
};

const STATUS_LABEL: Record<(typeof ROADMAP)[number]["status"], string> = {
  shipped: "Shipped",
  "in-progress": "In progress",
  planned: "Planned",
};

export default function RoadmapPage() {
  return (
    <>
      <PageHeader
        eyebrow="Roadmap"
        title="Where Card Protocol is headed"
        description={`A phased plan from the current ${IS_TESTNET ? "testnet" : "live"} deployment through provider redundancy and economics.`}
      />

      <div className="container-page pb-24">
        <div className="hairline-grid md:grid-cols-3">
          {ROADMAP.map((phase) => (
            <div key={phase.version} className="hairline-cell flex flex-col">
              <div className="flex items-center justify-between">
                <span className="font-mono text-lg font-bold text-white">{phase.version}</span>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[phase.status]}`}>
                  {STATUS_LABEL[phase.status]}
                </span>
              </div>
              <h2 className="mt-3 text-lg font-semibold text-white">{phase.title}</h2>
              <p className="text-sm text-gray-500">{phase.window}</p>
              <ul className="mt-4 space-y-2 text-sm text-gray-400">
                {phase.items.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="mt-1 h-1 w-1 flex-none rounded-full bg-ruby-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
