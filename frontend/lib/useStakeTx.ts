"use client";
import { useAccount, usePublicClient, useWriteContract } from "wagmi";
import { erc20Abi } from "viem";
import { streakVaultAbi } from "@learnit/backend/abis";
import { ADDR } from "@learnit/backend/chain";
import { fmtGD } from "@learnit/backend/format";
import type { StakeCohort } from "@learnit/backend/stakeView";

export type StakeStep = "checking" | "approve" | "stake";
export const STAKE_STEP_LABEL: Record<StakeStep, string> = {
  checking: "Checking…",
  approve: "Step 1 of 2: allow in wallet",
  stake: "Step 2 of 2: confirm in wallet",
};

/** The wallet steps for a stake, shared by the Stake page and the popups. It throws when a step fails, and `onStep` says what the wallet is being asked for. */
export function useStakeTx() {
  const pc = usePublicClient();
  const { address } = useAccount();
  const { writeContractAsync } = useWriteContract();
  return async (c: StakeCohort, wei: bigint, onStep: (s: StakeStep) => void) => {
    if (!pc || !address) throw new Error("Connect your wallet first.");
    if (wei < BigInt(c.min) || wei > BigInt(c.max)) throw new Error(`Stake between ${fmtGD(c.min)} and ${fmtGD(c.max)} G$.`);
    onStep("checking");
    // Approve only when the current allowance is too small. Two prompts, two receipts.
    const allowance = await pc.readContract({ address: ADDR.gd, abi: erc20Abi, functionName: "allowance", args: [address, ADDR.streakVault] });
    if (allowance < wei) {
      onStep("approve");
      const h = await writeContractAsync({ address: ADDR.gd, abi: erc20Abi, functionName: "approve", args: [ADDR.streakVault, wei] });
      const r = await pc.waitForTransactionReceipt({ hash: h });
      if (r.status !== "success") throw new Error("The approval did not go through. Nothing was staked.");
    }
    onStep("checking");
    const { request } = await pc.simulateContract({ account: address, address: ADDR.streakVault, abi: streakVaultAbi, functionName: "stake", args: [BigInt(c.id), wei] });
    onStep("stake");
    const h2 = await writeContractAsync(request);
    const r2 = await pc.waitForTransactionReceipt({ hash: h2 });
    if (r2.status !== "success") throw new Error("The stake did not go through. Your G$ stayed in your wallet.");
  };
}
