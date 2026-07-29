import fs from "fs";
import path from "path";

// Server-only: resolves whichever brand asset filename actually exists in
// public/brand/, so dropping a file there "just works" without touching
// any component code. Safe to call from Server Components / metadata only
// (uses Node's fs, not available in the browser).
const BRAND_DIR = path.join(process.cwd(), "public", "brand");

function firstExisting(candidates: string[]): string | null {
  for (const name of candidates) {
    if (fs.existsSync(path.join(BRAND_DIR, name))) {
      return `/brand/${name}`;
    }
  }
  return null;
}

export function getLogoSrc(): string | null {
  return firstExisting(["logo.svg", "logo.png", "logo.jpg", "logo.jpeg"]);
}

export function getFaviconSrc(): string | null {
  return firstExisting(["favicon.png", "favicon.svg", "favicon.ico", "icon.png"]);
}
