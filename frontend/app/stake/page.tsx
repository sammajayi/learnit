"use client";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAccount, useWriteContract, usePublicClient } from "wagmi";
import { erc20Abi } from "viem";
import { useApi } from "@/lib/useApi";
import { useMe } from "@/lib/useMe";
import { useBalances } from "@/lib/useBalances";
import { useToday } from "@/lib/useToday";
import { friendlyError } from "@/lib/txErrors";
import { SEEN_MISSED_KEY, readSeenMissed } from "@/lib/stakeSeen";
import { streakVaultAbi } from "@learnit/backend/abis";
import { ADDR } from "@learnit/backend/chain";
import { fmtGD } from "@learnit/backend/format";
import { stakeDays, stakeView, type StakeCohort } from "@learnit/backend/stakeView";
import { AppShell } from "@/components/AppShell";
import { SubHeader } from "@/components/SubHeader";
import { Button, Notice } from "@/components/ui";
import { useAuthGate } from "@/components/useAuthGate";
import { StakeSkeleton } from "@/components/Skeletons";
import { StakeBody } from "@/components/StakeView";

type Step = null | "checking" | "approve" | "stake" | "withdraw" | "cancel";
const STEP_LABEL: Record<Exclude<Step, null>, string> = {
  checking: "Checking…",
  approve: "Step 1 of 2: allow in wallet",
  stake: "Step 2 of 2: confirm in wallet",
  withdraw: "Confirm in your wallet",
  cancel: "Step 1 of 2: cancel in wallet",
};

export default function Stake() {
  const ok = useAuthGate();
  const api = useApi();
  const qc = useQueryClient();
  const pc = usePublicClient();
  const { address } = useAccount();
  const { data: me } = useMe();
  const { data: balances } = useBalances();
  const { data: today } = useToday();
  const { writeContractAsync } = useWriteContract();
  const [step, setStep] = useState<Step>(null);
  const [paying, setPaying] = useState<number | null>(null); // which payout is being withdrawn, so only that row shows progress
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  // The prompt and the goal page link here with a length and an amount picked. A lost stake is shown on one visit, then the way back in is.
  const [start, setStart] = useState<{ days?: number; amount?: string; seen: number[] } | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const a = q.get("amount"), d = Number(q.get("days"));
    setStart({ amount: a && /^\d*\.?\d*$/.test(a) ? a : undefined, days: [7, 14, 30].includes(d) ? d : undefined, seen: readSeenMissed() });
  }, []);
  const live = Boolean(ADDR.streakVault);
  const busy = step !== null;

  const { data, isError, refetch, isFetching } = useQuery({ queryKey: ["cohorts"], queryFn: () => api<{ cohorts: StakeCohort[] }>("/api/cohorts/open"), enabled: ok, retry: 3, staleTime: 10_000, refetchOnWindowFocus: true }); // a challenge can settle while the page sits open, so look again when you come back
  // Checked before the stake form is shown, so nobody hits a revert.
  const paused = useQuery({ queryKey: ["paused", "vault"], enabled: ok && live && !!pc, staleTime: 30_000,
    queryFn: () => pc!.readContract({ address: ADDR.streakVault, abi: streakVaultAbi, functionName: "paused" }) });

  // Days are counted on the learner's own calendar, the one their streak uses.
  const tz = me?.timezone || "UTC";
  const localToday = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const shown = data && start ? stakeView(data.cohorts, Date.now() / 1000, localToday, start.seen) : null;
  const lostId = shown?.view.kind === "missed" && shown.view.over ? shown.view.c.id : null;
  useEffect(() => {
    if (lostId === null) return;
    try { localStorage.setItem(SEEN_MISSED_KEY, JSON.stringify([...new Set([...readSeenMissed(), lostId])].slice(-20))); } catch { /* it shows again next visit */ }
  }, [lostId]);

  if (!data && isError) return (
    <AppShell width="narrow">
      <SubHeader title="Stake" />
      <Notice tone="warning" className="mt-6" title="We could not load your challenges"
        action={<Button variant="outline" size="sm" loading={isFetching} onClick={() => void refetch()}>Try again</Button>}>
        Your stake is safe. This is a loading problem, not a problem with your account.
      </Notice>
    </AppShell>
  );
  if (!shown || !me) return <StakeSkeleton />;
  const { view, owed } = shown;

  /** Why this person cannot stake, in the order they would fix it. */
  const blocker = (c: StakeCohort) => {
    const until = me.verifiedUntil ? Date.parse(me.verifiedUntil) / 1000 : null;
    if (!live) return { text: "Staking is not live yet." };
    if (!me.verified) return { text: "Staking needs a GoodDollar face check.", href: "/home", label: "Verify with GoodDollar" };
    if (until !== null && until < c.end) return { text: `Your verification expires ${new Date(until * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, before this challenge ends. Renew it to join.` };
    if (address && address.toLowerCase() !== me.wallet.toLowerCase()) return { text: `Connect the wallet you signed in with (${me.wallet.slice(0, 6)}…${me.wallet.slice(-4)}) to stake. A stake from another wallet would not show on your account.` };
    return null;
  };

  async function run(fn: () => Promise<void>) {
    setErr(null); setDone(null);
    try { await fn(); }
    catch (e) { setErr(friendlyError(e)); }
    finally {
      await Promise.all([qc.invalidateQueries({ queryKey: ["cohorts"] }), qc.invalidateQueries({ queryKey: ["balances"] })]);
      setStep(null); setPaying(null);
    }
  }

  const stake = (c: StakeCohort, wei: bigint) => run(async () => {
    if (!pc || !address) throw new Error("Connect your wallet first.");
    const why = blocker(c);
    if (why) throw new Error(why.text);
    if (wei < BigInt(c.min) || wei > BigInt(c.max)) throw new Error(`Stake between ${fmtGD(c.min)} and ${fmtGD(c.max)} G$.`);
    setStep("checking");
    // Approve only when the current allowance is too small. Two prompts, two receipts.
    const allowance = await pc.readContract({ address: ADDR.gd, abi: erc20Abi, functionName: "allowance", args: [address, ADDR.streakVault] });
    if (allowance < wei) {
      setStep("approve");
      const h = await writeContractAsync({ address: ADDR.gd, abi: erc20Abi, functionName: "approve", args: [ADDR.streakVault, wei] });
      const r = await pc.waitForTransactionReceipt({ hash: h });
      if (r.status !== "success") throw new Error("The approval did not go through. Nothing was staked.");
    }
    setStep("checking");
    const { request } = await pc.simulateContract({ account: address, address: ADDR.streakVault, abi: streakVaultAbi, functionName: "stake", args: [BigInt(c.id), wei] });
    setStep("stake");
    const h2 = await writeContractAsync(request);
    const r2 = await pc.waitForTransactionReceipt({ hash: h2 });
    if (r2.status !== "success") throw new Error("The stake did not go through. Your G$ stayed in your wallet.");
    setDone(`You staked ${fmtGD(wei)} G$.`);
  });

  async function sendWithdraw(id: number) {
    setStep("checking");
    const { request } = await pc!.simulateContract({ account: address!, address: ADDR.streakVault, abi: streakVaultAbi, functionName: "withdraw", args: [BigInt(id)] });
    setStep("withdraw");
    const h = await writeContractAsync(request);
    const r = await pc!.waitForTransactionReceipt({ hash: h });
    if (r.status !== "success") throw new Error("The withdrawal did not go through. Your payout is still waiting for you.");
  }

  const withdraw = (id: number) => run(async () => {
    if (!pc || !address) throw new Error("Connect your wallet first.");
    setPaying(id);
    await sendWithdraw(id);
    setDone("Your G$ is in your wallet.");
  });

  // Results were not confirmed in time. The contract lets anyone cancel the challenge then, after which every
  // staker takes their own stake back. Two transactions: cancel, then withdraw.
  const refund = (id: number) => run(async () => {
    if (!pc || !address) throw new Error("Connect your wallet first.");
    setPaying(id);
    setStep("checking");
    const { request } = await pc.simulateContract({ account: address, address: ADDR.streakVault, abi: streakVaultAbi, functionName: "voidCohort", args: [BigInt(id)] });
    setStep("cancel");
    const h = await writeContractAsync(request);
    const r = await pc.waitForTransactionReceipt({ hash: h });
    if (r.status !== "success") throw new Error("The cancellation did not go through. Your stake is still in the challenge.");
    await sendWithdraw(id);
    setDone("Your stake is back in your wallet.");
  });

  const stepLabel = step ? STEP_LABEL[step] : null;
  const onMain = paying === null || (view.kind !== "join" && view.kind !== "none" && view.c.id === paying);
  return (
    <AppShell width="narrow">
      <SubHeader title={view.kind === "join" ? "Stake on your streak" : "Stake"} />
      <div className="mt-5 grid gap-3 empty:hidden" aria-live="polite">
        {done && !err && <Notice tone="success">{done}</Notice>}
        {err && <Notice tone="danger">{err}</Notice>}
      </div>

      {/* Payouts from other challenges, so none is hidden behind the one on screen. */}
      {owed.length > 0 && (
        <section aria-labelledby="owed-title" className="mt-5 rounded-card bg-sage-50 p-5">
          <h2 id="owed-title" className="text-[15px] font-semibold text-ink">G$ waiting for you</h2>
          <ul className="mt-2 grid gap-3">
            {owed.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-ink-2"><span className="tabular block text-lg font-semibold text-ink">{fmtGD(o.mine!.payout)} G$</span>{stakeDays(o)} day challenge</p>
                <Button variant="outline" loading={paying === o.id} disabled={busy} onClick={() => void withdraw(o.id)}>{paying === o.id && stepLabel ? stepLabel : "Withdraw"}</Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {view.kind === "join" && paused.data === true
        ? <Notice tone="paused" className="mt-6" title="Staking is paused">You cannot add a new stake for now. Stakes you have already made are not affected.</Notice>
        : <StakeBody view={view} today={localToday} tz={tz} gd={balances?.gd} freezes={today?.freezesRemaining} lessonHref={today?.nextLessonId ? `/learn/${today.nextLessonId}` : "/learn"}
            a={{ busy, stepLabel: onMain ? stepLabel : null, stake: (c, wei) => void stake(c, wei), withdraw: (id) => void withdraw(id), refund: (id) => void refund(id) }}
            blocker={blocker} initialDays={start?.days} initialAmount={start?.amount} />}
      <p role="status" className="sr-only">{step && step !== "checking" ? STEP_LABEL[step] : ""}</p>
    </AppShell>
  );
}
