import Link from "next/link";
import { GITHUB_URL, NAV_LINKS, FOOTER_DISCLAIMER } from "@/lib/site";

export function Footer() {
  return (
    <footer className="border-t border-gray-800/50 py-10 text-sm text-gray-500">
      <div className="container-page flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-semibold text-gray-200">
            Card <span className="ruby-text">Protocol</span>
          </p>
          <p className="mt-1 max-w-sm">{FOOTER_DISCLAIMER}</p>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-white">
              {link.label}
            </Link>
          ))}
          <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="hover:text-white">
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
