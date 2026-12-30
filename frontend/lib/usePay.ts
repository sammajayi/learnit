"use client";
import { useSendTransaction, useWallets } from "@privy-io/react-auth";
import { useAccount, usePublicClient, useWriteContract } from "wagmi";
import { encodeFunctionData } from "viem";
import { CHAIN } from "@learnit/backend/chain";
import { cannotPayFee, isLowCelo } from "@learnit/backend/networkFee";

/** Thrown before the wallet opens, when there is too little CELO for the fee. `friendlyError` turns it into the "low on CELO" popup. */
export class LowCeloError extends Error {
  constructor() { super("insufficient funds"); this.name = "LowCeloError"; }
}

/**
 * Every payment goes through here. A LearnIt (built-in) wallet is checked for the network fee first: with too little CELO, its approval window shows the
 * contract's address with a Copy button, and people pasted that into Telegram as their own. Other wallets can pay the fee in other coins, so they are left alone.
 */
export function usePay() {
  const pc = usePublicClient();
  const { address } = useAccount();
  const { writeContractAsync } = useWriteContract();
  const { sendTransaction } = useSendTransaction();
  const { wallets, ready } = useWallets();
  const builtIn = !!address && wallets.some((w) => w.walletClientType === "privy" && w.address.toLowerCase() === address.toLowerCase());

  async function checkFee(call: unknown) {
    if (!builtIn || !pc || !address) return;
    let short = false;
    try {
      const c = call as { address: `0x${string}`; abi: readonly unknown[]; functionName: string; args?: readonly unknown[] };
      const [balance, gas, fees] = await Promise.all([
        pc.getBalance({ address }),
        pc.estimateContractGas({ account: address, address: c.address, abi: c.abi, functionName: c.functionName, args: c.args } as never),
        pc.estimateFeesPerGas(),
      ]);
      short = cannotPayFee({ balance, gas, maxFeePerGas: fees.maxFeePerGas });
    } catch (e) { short = isLowCelo(e instanceof Error ? e.message : String(e)); } // the check could not run: carry on, the wallet has its own
    if (short) throw new LowCeloError();
  }

  /** Asks in the wallet's own window. */
  const pay: typeof writeContractAsync = (async (call: never) => { await checkFee(call); return writeContractAsync(call); }) as never;

  /** For a built-in wallet, after our own sheet has asked. The wallet's window never opens, even when this fails. */
  async function payQuietly(call: unknown): Promise<`0x${string}`> {
    if (!address) throw new Error("Connect your wallet first.");
    await checkFee(call);
    const c = call as { address: `0x${string}` };
    const { hash } = await sendTransaction({ to: c.address, data: encodeFunctionData(call as never), chainId: CHAIN.id }, { address, uiOptions: { showWalletUIs: false } });
    return hash;
  }

  return { pay, payQuietly, builtIn, walletsReady: ready };
}
