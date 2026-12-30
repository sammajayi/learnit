import { describe, expect, it } from "vitest";
import { cannotPayFee, isLowCelo } from "../src/networkFee";

describe("cannotPayFee", () => {
  const o = { gas: 200_000n, maxFeePerGas: 50_000_000_000n }; // costs 0.01 CELO, 0.011 with the margin
  it("stops an empty wallet and one just short", () => {
    expect(cannotPayFee({ ...o, balance: 0n })).toBe(true);
    expect(cannotPayFee({ ...o, balance: 10_999_999_999_999_999n })).toBe(true);
  });
  it("lets through a wallet with exactly enough, or more", () => {
    expect(cannotPayFee({ ...o, balance: 11_000_000_000_000_000n })).toBe(false);
    expect(cannotPayFee({ ...o, balance: 10n ** 18n })).toBe(false);
  });
});

describe("isLowCelo", () => {
  it("knows the ways a wallet says it", () => {
    for (const t of ["insufficient funds for gas * price + value", "Claim failed: The total cost (gas * gas fee + value) of executing this transaction exceeds the balance of the account.", "Failed to meet balance threshold after faucet request.", "Faucet request failed"]) expect(isLowCelo(t)).toBe(true);
  });
  it("does not confuse it with too little G$, or with a cancelled request", () => {
    for (const t of ["ERC20: transfer amount exceeds balance", "insufficient balance", "User rejected the request."]) expect(isLowCelo(t)).toBe(false);
  });
});
