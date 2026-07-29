import { WORKFLOW_HEADING, WORKFLOW_STEPS, WORKFLOW_SUBHEADING } from "@/lib/site";

export function WorkflowSteps() {
  return (
    <section className="border-t border-gray-800 px-6 py-24">
      <div className="mx-auto max-w-4xl">
        <div className="mb-16 text-center">
          <p className="mb-3 text-xs uppercase tracking-wider text-gray-600">How it works</p>
          <h2 className="text-4xl font-bold tracking-tight">{WORKFLOW_HEADING}</h2>
          <p className="mx-auto mt-4 max-w-xl text-gray-500">{WORKFLOW_SUBHEADING}</p>
        </div>

        <div className="hairline-grid md:grid-cols-3">
          {WORKFLOW_STEPS.map((s) => (
            <div key={s.step} className="hairline-cell">
              <div className="mb-4 text-5xl font-bold tabular-nums text-gray-800">{s.step}</div>
              <h3 className="mb-2 text-2xl font-semibold">{s.title}</h3>
              <p className="text-sm leading-relaxed text-gray-400">{s.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
