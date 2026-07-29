import type { ReactNode } from "react";

export function PageHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description: ReactNode }) {
  return (
    <div className="container-page pb-10 pt-20 text-center">
      <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-600">{eyebrow}</p>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
      <p className="mx-auto mt-4 max-w-2xl text-lg text-gray-500">{description}</p>
    </div>
  );
}
