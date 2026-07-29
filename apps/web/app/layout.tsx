import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { getFaviconSrc, getLogoSrc } from "@/lib/brand";

const faviconSrc = getFaviconSrc();

export const metadata: Metadata = {
  title: "Card Protocol | Onchain Verifiable Card Randomness",
  description:
    "Card Protocol is a commit-reveal randomness oracle for verifiable card shuffling and drawing, built for onchain card games.",
  icons: faviconSrc ? { icon: faviconSrc, apple: faviconSrc } : undefined,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const logoSrc = getLogoSrc();

  return (
    <html lang="en" className="dark">
      <body>
        <Providers>
          <div className="flex min-h-screen flex-col">
            <Nav logoSrc={logoSrc} />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  );
}
