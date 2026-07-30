"use client";

import { useEffect, useMemo, useState } from "react";
import { formatEther, parseEther } from "viem";
import { useAccount, useReadContract, useWaitForTransactionReceipt, useWriteContract } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { cardStakingAddress, cardStakingContract, cardTokenAddress, cardTokenContract } from "@/lib/contracts";
import { GAS_TOKEN_SYMBOL } from "@/lib/site";

function fmt(value?: bigint, digits = 4): string {
  if (value === undefined) return "-";
  return Number(formatEther(value)).toLocaleString(undefined, { maximumFractionDigits: digits });
}

export function StakeForm() {
  const { address, isConnected } = useAccount();
  const [stakeInput, setStakeInput] = useState("");
  const [unstakeInput, setUnstakeInput] = useState("");

  const deployed = Boolean(cardStakingAddress && cardTokenAddress);
  const enabled = deployed && isConnected;

  const cardBalance = useReadContract({
    ...cardTokenContract,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: Boolean(enabled && address) },
  });

  const allowance = useReadContract({
    ...cardTokenContract,
    functionName: "allowance",
    args: address && cardStakingAddress ? [address, cardStakingAddress] : undefined,
    query: { enabled: Boolean(enabled && address) },
  });

  const stakedBalance = useReadContract({
    ...cardStakingContract,
    functionName: "stakedBalance",
    args: address ? [address] : undefined,
    query: { enabled: Boolean(enabled && address) },
  });

  const earned = useReadContract({
    ...cardStakingContract,
    functionName: "earned",
    args: address ? [address] : undefined,
    query: { enabled: Boolean(enabled && address) },
  });

  const totalStaked = useReadContract({
    ...cardStakingContract,
    functionName: "totalStaked",
    query: { enabled: deployed },
  });

  const { writeContract, data: txHash, isPending, reset } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash: txHash });

  useEffect(() => {
    if (!isConfirmed) return;
    cardBalance.refetch();
    allowance.refetch();
    stakedBalance.refetch();
    earned.refetch();
    totalStaked.refetch();
    reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConfirmed]);

  const stakeAmount = useMemo(() => {
    try {
      return stakeInput ? parseEther(stakeInput) : 0n;
    } catch {
      return 0n;
    }
  }, [stakeInput]);

  const unstakeAmount = useMemo(() => {
    try {
      return unstakeInput ? parseEther(unstakeInput) : 0n;
    } catch {
      return 0n;
    }
  }, [unstakeInput]);

  const needsApproval = stakeAmount > 0n && (allowance.data ?? 0n) < stakeAmount;
  const busy = isPending || isConfirming;

  if (!deployed) {
    return (
      <div className="rounded-lg border border-gray-800 p-8 text-center text-gray-400">
        Contracts haven&apos;t been deployed to this environment yet. Run{" "}
        <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-sm text-white">
          npm run contracts:deploy
        </code>{" "}
        and fill in the site&apos;s environment variables to enable staking.
      </div>
    );
  }

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-lg border border-gray-800 p-8 text-center text-gray-400">
        <p>Connect a wallet to stake $CARD.</p>
        <ConnectButton showBalance={false} chainStatus="icon" accountStatus="address" />
      </div>
    );
  }

  // `deployed` already guarantees these are set - narrow them once here so
  // the write calls below don't have to juggle `| undefined`.
  const stakingAddress = cardStakingAddress as `0x${string}`;
  const tokenAddress = cardTokenAddress as `0x${string}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <div className="rounded-lg border border-gray-800 space-y-4 p-6">
        <Stat label="Your $CARD balance" value={`${fmt(cardBalance.data)} CARD`} />
        <Stat label="Your staked balance" value={`${fmt(stakedBalance.data)} CARD`} />
        <Stat label="Unclaimed rewards" value={`${fmt(earned.data)} ${GAS_TOKEN_SYMBOL}`} highlight />
        <Stat label="Total staked (protocol-wide)" value={`${fmt(totalStaked.data)} CARD`} />
      </div>

      <div className="rounded-lg border border-gray-800 space-y-6 p-6">
        <div>
          <label className="text-sm font-medium text-zinc-300">Stake</label>
          <div className="mt-2 flex gap-2">
            <input
              value={stakeInput}
              onChange={(e) => setStakeInput(e.target.value)}
              placeholder="0.0"
              inputMode="decimal"
              className="w-full rounded-lg border border-gray-800 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-white"
            />
            {needsApproval ? (
              <button
                disabled={busy || stakeAmount === 0n}
                onClick={() =>
                  writeContract({
                    ...cardTokenContract,
                    address: tokenAddress,
                    functionName: "approve",
                    args: [stakingAddress, stakeAmount],
                  })
                }
                className="whitespace-nowrap bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-gray-200 disabled:opacity-50"
              >
                Approve
              </button>
            ) : (
              <button
                disabled={busy || stakeAmount === 0n}
                onClick={() =>
                  writeContract({ ...cardStakingContract, address: stakingAddress, functionName: "stake", args: [stakeAmount] })
                }
                className="whitespace-nowrap bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-gray-200 disabled:opacity-50"
              >
                Stake
              </button>
            )}
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-zinc-300">Unstake</label>
          <div className="mt-2 flex gap-2">
            <input
              value={unstakeInput}
              onChange={(e) => setUnstakeInput(e.target.value)}
              placeholder="0.0"
              inputMode="decimal"
              className="w-full rounded-lg border border-gray-800 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-white"
            />
            <button
              disabled={busy || unstakeAmount === 0n}
              onClick={() =>
                writeContract({ ...cardStakingContract, address: stakingAddress, functionName: "unstake", args: [unstakeAmount] })
              }
              className="whitespace-nowrap border border-gray-700 px-4 py-2 text-sm font-medium text-gray-200 transition-colors hover:border-gray-500 disabled:opacity-50"
            >
              Unstake
            </button>
          </div>
        </div>

        <button
          disabled={busy || (earned.data ?? 0n) === 0n}
          onClick={() => writeContract({ ...cardStakingContract, address: stakingAddress, functionName: "claimRewards" })}
          className="w-full border border-gray-700 px-4 py-2 text-sm font-medium text-gray-200 transition-colors hover:border-gray-500 disabled:opacity-50"
        >
          Claim rewards
        </button>

        {busy && <p className="text-xs text-gray-500">Waiting for transaction confirmation…</p>}
      </div>
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between border-b border-gray-800/70 pb-3 last:border-0 last:pb-0">
      <span className="text-sm text-gray-400">{label}</span>
      <span className={`font-mono text-sm font-semibold ${highlight ? "text-ruby-400" : "text-white"}`}>
        {value}
      </span>
    </div>
  );
}
