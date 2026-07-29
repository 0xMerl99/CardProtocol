import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { StakeForm } from "@/components/StakeForm";
import { STAKING_BANNER } from "@/lib/site";

export const metadata: Metadata = { title: "Staking | Card Protocol" };

export default function StakingPage() {
  return (
    <>
      <PageHeader
        eyebrow="Staking"
        title="Stake $CARD"
        description="Stakers split whatever dealer fees get swept into the pool, in proportion to how much $CARD they've got locked up."
      />

      <div className="container-page pb-24">
        <p className="mb-6 text-sm text-gray-600">
          {STAKING_BANNER} Off the main nav for now until $CARD is trading somewhere - this page still works if
          you're here directly.
        </p>

        <StakeForm />
      </div>
    </>
  );
}
