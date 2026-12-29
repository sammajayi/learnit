"use client";
import { useCallback, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAccount, usePublicClient, useWriteContract } from "wagmi";
import { erc20Abi, parseUnits } from "viem";
import type { ShopItemId } from "@learnit/backend/shopRules";
import type { LivesInfo } from "@/components/Lives";
import { useApi, ApiError } from "./useApi";
import { useBalances } from "./useBalances";
import { friendlyError } from "./txErrors";

/** Shop items, and hard mode, which is sold for one lesson on its result screen. */
export type BuyId = ShopItemId | "hard";
export type ShopItem = { id: BuyId; priceG: string; blocked: "full" | "challenge" | null };
export type ShopData = { items: ShopItem[]; lives: LivesInfo; freezes: number; freezeCap: number; treasury: `0x${string}`; token: `0x${string}` };
export type ShopStep = null | "wallet" | "network" | "adding";
export const SHOP_STEP: Record<Exclude<ShopStep, null>, string> = { wallet: "Confirm in your wallet", network: "Sending your payment", adding: "Adding it now" };
export const BOUGHT: Record<BuyId, string> = { hard: "Hard mode is unlocked.", lives: "Your 5 lives are back.", freeze: "Your streak freeze is ready." };

/** A payment that was sent but not handed over yet. Kept on the device, so closing the app mid-purchase never loses it. */
type Pending = { item: BuyId; /** For hard mode. */ lessonId?: string; hash: `0x${string}`; /** Who paid: another account on this device must not pick it up. */ wallet: string };
const KEY = "learnit.shop-pending";
const readPending = (): Pending | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? "null") as Pending | null; } catch { return null; } };
const writePending = (p: Pending | null) => { try { if (p) localStorage.setItem(KEY, JSON.stringify(p)); else localStorage.removeItem(KEY); } catch { /* private mode: it stays in memory for this visit */ } };

/**
 * The shop: what is on sale to this person, and buying it. One G$ payment to LearnIt, then the server checks it on-chain and hands the item over.
 * `enabled` false holds back the request until it is needed.
 */
export function useShop(enabled = true) {
  const api = useApi();
  const qc = useQueryClient();
  const pc = usePublicClient();
  const { address } = useAccount();
  const { writeContractAsync } = useWriteContract();
  const balances = useBalances();
  const gd = balances.data?.gd;
  const [step, setStep] = useState<ShopStep>(null);
  const [buying, setBuying] = useState<BuyId | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<BuyId | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const { data, isError, refetch } = useQuery({ queryKey: ["shop"], queryFn: () => api<ShopData>("/api/shop"), enabled, refetchOnWindowFocus: true });

  const keep = useCallback((p: Pending | null) => { writePending(p); setPending(p); }, []);

  /** Asks the server for the item, waiting a little while the network catches up. */
  const collect = useCallback(async (p: Pending) => {
    setStep("adding"); setErr(null);
    try {
      for (let i = 0; ; i++) {
        try { await api("/api/shop", { method: "POST", body: JSON.stringify({ item: p.item, txHash: p.hash, lessonId: p.lessonId }) }); break; }
        catch (e) {
          if (!(e instanceof ApiError && e.status === 404) || i >= 5) throw e;
          await new Promise((ok) => setTimeout(ok, 2000));
        }
      }
      keep(null); setDone(p.item);
      await Promise.all(["shop", "today", "balances", "hard"].map((k) => qc.invalidateQueries({ queryKey: [k] })));
      return true;
    } catch (e) {
      // 400: the chain says this is not a payment for the item, so asking again will not help. Anything else may work later.
      if (e instanceof ApiError && e.status === 400) keep(null);
      setErr(e instanceof ApiError ? e.message : friendlyError(e));
      return false;
    } finally { setStep(null); }
  }, [api, keep, qc]);

  // A purchase left unfinished on an earlier visit: finish it now.
  useEffect(() => { const p = readPending(); if (p && address && p.wallet === address) { setPending(p); void collect(p); } }, [collect, address]);

  const cannotPay = (item: ShopItem) => gd !== undefined && gd < parseUnits(item.priceG, 18);

  async function buy(item: ShopItem, lessonId?: string): Promise<boolean> {
    if (step || pending) return false;
    if (!pc || !address || !data) { setErr("Connect your wallet first."); return false; }
    setErr(null); setDone(null); setBuying(item.id); setStep("wallet");
    try {
      // Simulated first, so a payment that would fail says why and costs nothing.
      const { request } = await pc.simulateContract({ account: address, address: data.token, abi: erc20Abi, functionName: "transfer", args: [data.treasury, parseUnits(item.priceG, 18)] });
      const hash = await writeContractAsync(request);
      const p = { item: item.id, lessonId, hash, wallet: address };
      keep(p); setStep("network");
      const r = await pc.waitForTransactionReceipt({ hash });
      if (r.status !== "success") { keep(null); throw new Error("The payment did not go through. Your G$ stayed in your wallet."); }
      return await collect(p);
    } catch (e) { setErr(friendlyError(e)); return false; }
    finally { setStep(null); setBuying(null); }
  }

  return { data, isError, refetch, gd, step, buying, err, done, pending, cannotPay, buy, retry: () => { if (pending) void collect(pending); } };
}
export type Shop = ReturnType<typeof useShop>;
