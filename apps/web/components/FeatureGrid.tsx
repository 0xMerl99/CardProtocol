import { FEATURES, FEATURES_HEADING, FEATURES_SUBHEADING } from "@/lib/site";

const ICONS: Record<string, JSX.Element> = {
  "No single party controls the deck": (
    <path d="M12 2L4 6v6c0 5 3.5 9.5 8 10 4.5-.5 8-5 8-10V6l-8-4zM9 12l2 2 4-4" />
  ),
  "Check the math yourself": <path d="M4 11h16v10H4zM8 11V7a4 4 0 018 0v4" />,
  "A real SDK, not just a spec": <path d="M16 18l6-6-6-6M8 6l-6 6 6 6" />,
  "Not locked to one chain": <path d="M3 11h18v10H3zM7 5a2 2 0 002 2h6a2 2 0 002-2" />,
};

export function FeatureGrid() {
  return (
    <section className="border-t border-gray-800 px-6 py-24">
      <div className="mx-auto max-w-5xl">
        <div className="mb-16 text-center">
          <p className="mb-3 text-xs uppercase tracking-wider text-gray-600">Why Card Protocol</p>
          <h2 className="text-4xl font-bold tracking-tight">{FEATURES_HEADING}</h2>
          <p className="mx-auto mt-4 max-w-xl text-gray-500">{FEATURES_SUBHEADING}</p>
        </div>

        <div className="hairline-grid md:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="hairline-cell">
              <svg
                className="mb-4 h-7 w-7"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {ICONS[feature.title]}
              </svg>
              <h3 className="mb-2 text-lg font-semibold">{feature.title}</h3>
              <p className="text-sm leading-relaxed text-gray-400">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
