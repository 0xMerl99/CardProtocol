import Link from "next/link";
import { CURRENT_CHAIN_NAME } from "@/lib/site";
import { getLogoSrc } from "@/lib/brand";
import { cardEntropyAddress, cardPonsAddress, explorerAddressUrl, PONS_LAUNCHPAD_BASE_URL } from "@/lib/contracts";

export function Hero() {
  const logoSrc = getLogoSrc();
  const oracleExplorerUrl = cardEntropyAddress ? explorerAddressUrl(cardEntropyAddress) : null;
  const ponsUrl = `${PONS_LAUNCHPAD_BASE_URL}/${cardPonsAddress}`;

  return (
    <section className="relative px-6 pb-20 pt-32">
      <div className="mx-auto max-w-4xl text-center">
        <div className="mb-8 flex animate-fade-up justify-center">
          {logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element -- small static brand asset, not worth Next's image pipeline
            <img src={logoSrc} alt="Card Protocol" className="h-10 w-10 object-contain" />
          ) : (
            <span className="text-4xl leading-none">🂡</span>
          )}
        </div>

        <h1 className="animate-fade-up fade-up-delay-1 text-5xl font-bold leading-[1.05] tracking-tight md:text-7xl">
          A deck nobody
          <br />
          <span className="text-gray-600">can stack.</span>
        </h1>

        <p className="animate-fade-up fade-up-delay-2 mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-gray-500 md:text-xl">
          Card Protocol hands out shuffles and draws through a two-party commit-reveal exchange, so no dealer and no
          player can steer a hand alone. Publish the seed and anyone can redeal it to check the result.
          <br />
          <span className="mt-2 inline-flex items-center gap-1.5 text-gray-400">
            Running on <span className="text-gray-300">{CURRENT_CHAIN_NAME}</span>
          </span>
        </p>

        <div className="animate-fade-up fade-up-delay-3 mt-12 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link
            href="/docs"
            className="flex w-full items-center justify-center gap-2 bg-white px-8 py-3.5 text-sm font-medium text-black transition-colors hover:bg-gray-200 sm:w-auto"
          >
            Read the docs
            <span aria-hidden>→</span>
          </Link>
          <Link
            href="/whitepaper"
            className="flex w-full items-center justify-center gap-2 border border-white px-8 py-3.5 text-sm font-medium transition-colors hover:bg-white hover:text-black sm:w-auto"
          >
            Whitepaper
          </Link>
        </div>

        <div className="animate-fade-up fade-up-delay-3 mx-auto mt-16 flex max-w-md flex-col gap-6 sm:flex-row sm:justify-center sm:gap-16 sm:text-left">
          <div>
            <a
              href={ponsUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs uppercase tracking-wider text-gray-600 underline underline-offset-4 hover:text-gray-400"
            >
              $CARD · Trade on Pons
            </a>
            <a
              href={ponsUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-2 block break-all font-mono text-sm text-gray-600 underline underline-offset-4 hover:text-gray-400"
            >
              {cardPonsAddress}
            </a>
          </div>

          <div>
            <p className="text-xs uppercase tracking-wider text-gray-600">Oracle Contract</p>
            {oracleExplorerUrl ? (
              <a
                href={oracleExplorerUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 block break-all font-mono text-sm text-gray-400 underline underline-offset-4 hover:text-white"
              >
                {cardEntropyAddress}
              </a>
            ) : (
              <p className="mt-2 break-all font-mono text-sm text-gray-600">not yet deployed</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
