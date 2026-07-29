import Link from "next/link";
import { Hero } from "@/components/Hero";
import { StatBar } from "@/components/StatBar";
import { FeatureGrid } from "@/components/FeatureGrid";
import { WorkflowSteps } from "@/components/WorkflowSteps";
import { IntegrationSnippet } from "@/components/IntegrationSnippet";

export default function HomePage() {
  return (
    <>
      <Hero />
      <StatBar />
      <FeatureGrid />
      <WorkflowSteps />
      <IntegrationSnippet />

      <section className="px-6 py-24">
        <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-6 border border-gray-800 p-10 text-center sm:flex-row sm:text-left">
          <div>
            <h2 className="text-xl font-semibold">Ready to deal your first hand?</h2>
            <p className="mt-1 text-gray-500">Read the integration guide or drop into the SDK reference.</p>
          </div>
          <div className="flex flex-none gap-3">
            <Link href="/docs" className="bg-white px-5 py-2.5 text-sm font-medium text-black transition-colors hover:bg-gray-200">
              Get started
            </Link>
            <Link
              href="/sdk"
              className="border border-white px-5 py-2.5 text-sm font-medium transition-colors hover:bg-white hover:text-black"
            >
              View SDK
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
