"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_LINKS, GITHUB_URL } from "@/lib/site";

function NavItem({ href, label, disabled, active }: { href: string; label: string; disabled?: boolean; active: boolean }) {
  if (disabled) {
    return (
      <span className="inline-flex items-center gap-1.5 text-gray-700">
        {label}
        <span className="rounded-full border border-gray-800 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-gray-600">
          Soon
        </span>
      </span>
    );
  }
  return (
    <Link href={href} className={active ? "text-white" : "transition-colors hover:text-white"}>
      {label}
    </Link>
  );
}

export function Nav({ logoSrc }: { logoSrc?: string | null }) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-gray-800/50 bg-black/80 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          {logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element -- small static brand asset, not worth Next's image pipeline
            <img src={logoSrc} alt="Card Protocol" className="h-6 w-6 object-contain" />
          ) : (
            <span className="text-xl leading-none">🂡</span>
          )}
          <span>
            Card <span className="ruby-text">Protocol</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-gray-400 md:flex">
          {NAV_LINKS.map((link) => (
            <NavItem key={link.href} {...link} active={pathname === link.href} />
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/token"
            className="rounded-full border border-ruby-500/40 px-3 py-1.5 text-xs font-semibold text-ruby-400 transition-colors hover:bg-ruby-500/10"
          >
            $CARD
          </Link>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 border border-white px-3 py-1.5 text-xs font-medium transition-colors hover:bg-white hover:text-black"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2c-3.2.7-3.87-1.54-3.87-1.54-.53-1.34-1.3-1.7-1.3-1.7-1.06-.72.08-.71.08-.71 1.17.08 1.79 1.2 1.79 1.2 1.04 1.79 2.73 1.27 3.4.97.11-.75.41-1.27.74-1.56-2.55-.29-5.23-1.28-5.23-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 015.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.69 5.41-5.25 5.69.42.36.79 1.08.79 2.18v3.23c0 .31.21.68.8.56A11.51 11.51 0 0023.5 12C23.5 5.65 18.35.5 12 .5z" />
            </svg>
            GitHub
          </a>
        </div>
      </div>

      <nav className="container-page flex gap-4 overflow-x-auto pb-3 text-sm font-medium text-gray-400 md:hidden">
        {NAV_LINKS.map((link) => (
          <NavItem key={link.href} {...link} active={pathname === link.href} />
        ))}
      </nav>
    </header>
  );
}
