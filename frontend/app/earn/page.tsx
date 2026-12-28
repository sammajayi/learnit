"use client";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAccount, useWriteContract, usePublicClient } from "wagmi";
import { useSendTransaction, useWallets } from "@privy-io/react-auth";
import { encodeFunctionData, erc20Abi } from "viem";
import { useApi } from "@/lib/useApi";
import { friendlyError, STALE_ERRORS } from "@/lib/txErrors";
import { rewardsPoolAbi } from "@learnit/backend/abis";
import { ADDR, CHAIN } from "@learnit/backend/chain";
import { fmtGD } from "@learnit/backend/format";
import { claimRoom, fitClaims } from "@learnit/backend/claimFit";
import { RewardsView, type Data, type Step, type V, type VoucherState } from "@/components/rewards/RewardsView";
import { useDailyClaim } from "@/components/ClaimCard";
import { ClaimSheet } from "@/components/ClaimSheet";
import { useAuthGate } from "@/components/useAuthGate";
import { EarnSkeleton } from "@/components/Skeletons";


const sumOf = (vs: V[]) => vs.reduce((n, v) => n + BigInt(v.amount), 0n);
const toArg = (v: V) => ({ root: v.root, amount: BigInt(v.amount), nonce: BigInt(v.nonce), expiry: BigInt(v.expiry) });

export default function Earn() {
  const ok = useAuthGate();
  const api = useApi();
  const qc = useQueryClient();
  const pc = usePublicClient();
  const { address } = useAccount();
  const { writeContractAsync } = useWriteContract();
  const [step, setStep] = useState<Step>(null);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [asking, setAsking] = useState<{ batch: V[]; withDaily: boolean } | null>(null);
  const { sendTransaction } = useSendTransaction();
  const { wallets } = useWallets();
  // A LearnIt (built-in) wallet is the one Privy created for the person. Only there can we replace the wallet's own approval window.
  const builtIn = !!address && wallets.some((w) => w.walletClientType === "privy" && w.address.toLowerCase() === address.toLowerCase());
  const live = Boolean(ADDR.rewardsPool);

  const { data } = useQuery({ queryKey: ["vouchers"], queryFn: () => api<Data>("/api/vouchers"), enabled: ok });

  // Is the pool paused? Checked before we offer a Claim button, so nobody hits a revert.
  const paused = useQuery({ queryKey: ["paused", "pool"], enabled: ok && live && !!pc, staleTime: 30_000,
    queryFn: () => pc!.readContract({ address: ADDR.rewardsPool, abi: rewardsPoolAbi, functionName: "paused" }) });

  // Has any voucher already been claimed (for example on another device)? The contract is the source of truth.
  const list = data?.vouchers ?? [];
  const used = useQuery({ queryKey: ["nonces", list.map((v) => v.id).join()], enabled: ok && live && !!pc && list.length > 0,
    queryFn: async () => {
      const res = await pc!.multicall({ allowFailure: true, contracts: list.map((v) => ({ address: ADDR.rewardsPool, abi: rewardsPoolAbi, functionName: "nonceUsed" as const, args: [v.root, BigInt(v.nonce)] as const })) });
      return Object.fromEntries(list.map((v, i) => [v.id, res[i].status === "success" && res[i].result === true])) as Record<string, boolean>;
    } });
  useEffect(() => { if (Object.values(used.data ?? {}).some(Boolean)) void qc.invalidateQueries({ queryKey: ["vouchers"] }); }, [used.data, qc]);

  // How much the pool will let this person collect right now, so Claim all never asks for more than it can pay.
  const root = list[0]?.root;
  const room = useQuery({ queryKey: ["claimRoom", root], enabled: ok && live && !!pc && !!root, staleTime: 15_000,
    queryFn: async () => {
      const day = BigInt(Math.floor(Date.now() / 86_400_000)), pool = { address: ADDR.rewardsPool, abi: rewardsPoolAbi } as const;
      const [dailyCap, claimedToday, weeklyCap, claimedWeek, dailyBudget, spentToday, balance] = await pc!.multicall({ allowFailure: false, contracts: [
        { ...pool, functionName: "dailyCap" }, { ...pool, functionName: "claimedOnDay", args: [root!, day] },
        { ...pool, functionName: "weeklyCap" }, { ...pool, functionName: "claimedInWeek", args: [root!, day / 7n] },
        { ...pool, functionName: "dailyBudget" }, { ...pool, functionName: "spentOnDay", args: [day] },
        { address: ADDR.gd, abi: erc20Abi, functionName: "balanceOf", args: [ADDR.rewardsPool] },
      ] });
      return claimRoom({ dailyCap, claimedToday, weeklyCap, claimedWeek, dailyBudget, spentToday, balance });
    } });

  const daily = useDailyClaim(ok && !!data?.verified);

  if (!data) return <EarnSkeleton />;

  const now = Math.floor(Date.now() / 1000);
  const stateOf = (v: V): VoucherState => (v.expiry < now ? "expired" : used.data?.[v.id] ? "claimed" : "ready");
  const ready = list.filter((v) => stateOf(v) === "ready");
  const isPaused = paused.data === true;
  // Until the room is known (or if it cannot be read) offer everything, as before: the simulation below still catches a refusal.
  const fits = room.data ? fitClaims(ready, room.data.all) : ready;
  const blocked = room.data && ready.length > 0 && fits.length === 0 ? (fitClaims(ready, room.data.person).length === 0 ? "person" as const : "pool" as const) : null;

  /** `own` means the person already confirmed on our sheet, so the wallet's own approval window is skipped. */
  async function claim(batch: V[], own = false, already = 0n) {
    if (!pc || !address || !live) return setErr("Rewards are not live yet.");
    setErr(null); setDone(null); setStep("checking");
    try {
      const call = batch.length === 1
        ? { functionName: "claim", args: [toArg(batch[0]), batch[0].signature] }
        : { functionName: "claimBatch", args: [batch.map(toArg), batch.map((v) => v.signature)] };
      // Simulate first: a revert becomes a clear message instead of a failed, fee-costing transaction.
      const { request } = await pc.simulateContract({ account: address, address: ADDR.rewardsPool, abi: rewardsPoolAbi, ...call } as never);
      setStep(own ? "confirming" : "wallet"); // our own sheet already asked, so there is no wallet window to wait for
      let hash: `0x${string}`;
      if (own) {
        try {
          // The claim only pays into the person's wallet and the contract refuses a voucher used twice, so falling back to the wallet's own window is safe.
          const r = request as unknown as { abi: typeof rewardsPoolAbi; functionName: string; args: readonly unknown[]; address: `0x${string}` };
          const sent = await sendTransaction({ to: r.address, data: encodeFunctionData({ abi: r.abi, functionName: r.functionName, args: r.args } as never), chainId: CHAIN.id }, { address, uiOptions: { showWalletUIs: false } });
          hash = sent.hash;
        } catch { hash = await writeContractAsync(request as never); }
      } else hash = await writeContractAsync(request as never);
      setStep("confirming");
      const receipt = await pc.waitForTransactionReceipt({ hash });
      if (receipt.status !== "success") throw new Error("The transaction failed on the network. Your reward is still here; try again.");
      await Promise.all([qc.invalidateQueries({ queryKey: ["vouchers"] }), qc.invalidateQueries({ queryKey: ["claimRoom"] })]);
      setDone(`${fmtGD(sumOf(batch) + already)} G$ is in your wallet.`);
    } catch (e) {
      const msg = friendlyError(e);
      setErr(already > 0n ? `Your daily G$ is in your wallet, but the lesson rewards are not yet. ${msg}` : msg);
      void qc.invalidateQueries({ queryKey: ["claimRoom"] });
      if (STALE_ERRORS.test(msg)) await qc.invalidateQueries({ queryKey: ["vouchers"] });
    } finally { setStep(null); }
  }

  /** Today's free G$ first, then the lesson rewards. They are two contracts, so one failing never holds back the other. */
  async function claimAll(batch: V[], withDaily: boolean, own = false) {
    setErr(null); setDone(null);
    if (withDaily && !daily.ready) { setErr("Connect your wallet first."); return; }
    const free = withDaily ? BigInt(daily.data?.claimable ?? "0") : 0n;
    const got = withDaily && (await daily.claim()) ? free : 0n;
    if (batch.length) await claim(batch, own, got);
    else if (got > 0n) setDone(`${fmtGD(got)} G$ is in your wallet.`);
    void qc.invalidateQueries({ queryKey: ["balances"] });
  }

  // The pool counts UTC days. Show the reset in the person's own time.
  const resetAt = new Date((Math.floor(Date.now() / 86_400_000) + 1) * 86_400_000).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

  const askTotal = asking ? fmtGD(sumOf(asking.batch) + (asking.withDaily ? BigInt(daily.data?.claimable ?? "0") : 0n)) : "";
  return (
    <>
      <RewardsView data={data} fits={fits} blocked={blocked} stateOf={stateOf} now={now} live={live} isPaused={isPaused} step={step} done={done} err={err ?? daily.err} resetAt={resetAt} 
        // Our own sheet only stands in for the wallet's window on the lesson rewards; the daily claim alone goes straight to the wallet.
        onClaim={(batch, withDaily) => (builtIn && batch.length ? setAsking({ batch, withDaily }) : void claimAll(batch, withDaily))}
        daily={data.verified ? { loading: !daily.data, canClaim: !!daily.data?.canClaim, claimable: daily.data?.claimable ?? "0", left: daily.left, busy: daily.busy } : undefined} />
      {address && <ClaimSheet open={!!asking} onClose={() => setAsking(null)} amount={askTotal} withDaily={asking?.withDaily} address={address}
        onConfirm={() => { const a = asking; setAsking(null); if (a) void claimAll(a.batch, a.withDaily, true); }} />}
    </>
  );
}
