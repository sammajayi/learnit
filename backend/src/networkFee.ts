/** CELO pays the network fee. A little extra is asked for, because the price can rise between this check and the payment. */
export function cannotPayFee(o: { balance: bigint; gas: bigint; maxFeePerGas: bigint }) {
  return o.balance < (o.gas * o.maxFeePerGas * 110n) / 100n;
}

/** Does this failure mean the wallet has too little CELO for the fee? Wallets and libraries each word it their own way. */
export const isLowCelo = (text: string) =>
  /insufficient funds|exceeds the balance of the account|failed to meet balance threshold|faucet request failed/i.test(text);
