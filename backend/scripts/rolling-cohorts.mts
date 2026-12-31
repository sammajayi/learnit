// Builds the Safe batch that keeps the open challenge running: one cohort per day for each length (7, 14, 30 days), with
// the stake limits of the newest challenge unless --min or --max is given. createCohort is admin only, so the backend cannot do this itself; import the JSON file into the
// Safe app (Transaction Builder, "Upload a batch") and sign it.
//   npx tsx --env-file=.env scripts/rolling-cohorts.mts                 (next 30 days, all three lengths)
//   npx tsx --env-file=.env scripts/rolling-cohorts.mts --days 60 --lengths 7,14 --max 5000
//   npx tsx --env-file=.env scripts/rolling-cohorts.mts --from 2027-01-05 --every 3 --lengths 14,30   (a start every 3 days from that date)
//   npx tsx --env-file=.env scripts/rolling-cohorts.mts --fund 5000 --bonus 14=500,30=1500   (also fund the bonus reserve and set bonus rates in bps)
// Days that already have a cohort of that length are skipped, so running it again only fills the gaps.
// The batch funds the reserve, then sets the rates, then creates the challenges, because a challenge locks its rate when it is created:
// ones that already exist keep the rate they have. A stake is refused if the reserve cannot cover its bonus. --fund spends the Safe's own G$.
// The Safe runs a batch all or nothing and a start must be in the future, so use --from to leave time to sign it.
import { writeFileSync } from "node:fs";
import { CHAIN_ID, ADDR } from "../src/chain";
import { cohortSpans, listCohortIds, readCohort } from "../src/cohorts";

const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : undefined; };
const days = Number(arg("days") ?? 30);
const lengths = (arg("lengths") ?? "7,14,30").split(",").map(Number);
const G = 10n ** 18n;
const every = Number(arg("every") ?? 1);
if (!Number.isInteger(every) || every < 1) throw new Error("every must be a whole number of days, 1 or more");
const fund = arg("fund") ? BigInt(arg("fund")!) * G : 0n;
if (!ADDR.streakVault) throw new Error("NEXT_PUBLIC_STREAK_VAULT_ADDRESS is not set");
if (lengths.some((l) => ![7, 14, 30].includes(l))) throw new Error("lengths must be 7, 14 or 30");

const ids = await listCohortIds();
const last = ids.length ? await readCohort(ids[ids.length - 1]) : null;
const min = arg("min") ? BigInt(arg("min")!) * G : last ? BigInt(last.min) : 800n * G;
const max = arg("max") ? BigInt(arg("max")!) * G : last ? BigInt(last.max) : 10_000n * G;
if (min <= 0n || max < min) throw new Error("min must be above 0 and max must be at least min");
const spans = await cohortSpans(ids);
const have = new Set([...spans.values()].map((s) => `${s.start}:${Math.round((s.end - s.start) / 86400)}`));

const tomorrow = Math.floor(Date.now() / 86400_000) * 86400 + 86400; // 00:00 UTC (a start must be in the future)
const day0 = arg("from") ? Date.parse(`${arg("from")}T00:00:00Z`) / 1000 : tomorrow;
if (!(day0 >= tomorrow)) throw new Error("from must be a date like 2027-01-05, tomorrow or later");
const method = (name: string, inputs: { name: string; type: string }[]) => ({ inputs: inputs.map((i) => ({ ...i, internalType: i.type })), name, payable: false });
const txs: object[] = [];

if (fund > 0n) txs.push(
  { to: ADDR.gd, value: "0", data: null, contractMethod: method("approve", [{ name: "spender", type: "address" }, { name: "amount", type: "uint256" }]), contractInputsValues: { spender: ADDR.streakVault, amount: fund.toString() } },
  { to: ADDR.streakVault, value: "0", data: null, contractMethod: method("fundBonusReserve", [{ name: "amount", type: "uint256" }]), contractInputsValues: { amount: fund.toString() } },
);
for (const pair of (arg("bonus") ?? "").split(",").filter(Boolean)) {
  const [len, bps] = pair.split("=");
  if (!["7", "14", "30"].includes(len) || !/^\d+$/.test(bps ?? "") || Number(bps) > 5000) throw new Error(`bonus "${pair}" must be a length of 7, 14 or 30 and a rate of 0 to 5000 bps, like 14=500`);
  txs.push({ to: ADDR.streakVault, value: "0", data: null, contractMethod: method("setBonusBps", [{ name: "lengthDays", type: "uint32" }, { name: "bps", type: "uint16" }]), contractInputsValues: { lengthDays: len, bps } });
}
for (let d = 0; d < days; d += every) for (const len of lengths) {
  const start = day0 + d * 86400;
  if (have.has(`${start}:${len}`)) continue;
  txs.push({ to: ADDR.streakVault, value: "0", data: null, contractMethod: method("createCohort", [{ name: "start", type: "uint64" }, { name: "lengthDays", type: "uint32" }, { name: "min", type: "uint128" }, { name: "max", type: "uint128" }]), contractInputsValues: { start: String(start), lengthDays: String(len), min: min.toString(), max: max.toString() } });
}

const file = `rolling-cohorts-${new Date().toISOString().slice(0, 10)}.json`;
writeFileSync(file, JSON.stringify({ version: "1.0", chainId: String(CHAIN_ID), createdAt: Date.now(), meta: { name: "LearnIt open challenge cohorts", description: `${days} days of cohorts, a start every ${every} day(s), lengths ${lengths.join("/")}, min ${min / G} G$` }, transactions: txs }, null, 2));
console.log(`${txs.length} transaction(s) written to ${file}. Stake limits ${min / G} to ${max / G} G$. Import it in the Safe app (Transaction Builder).`);
