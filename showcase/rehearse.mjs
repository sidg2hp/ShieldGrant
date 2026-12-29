import { scanOutputs } from "../lib/scan.mjs";
export const scenarios = [
  "Two confirmations",
  "Third confirmation",
  "Duplicate output",
  "Changed block",
];
export async function rehearse(index) {
  if (!scenarios[index]) throw Error("Unknown scenario");
  const tip = index === 0 ? 102 : 103;
  const hash = (h) => new Uint8Array(32).fill(h);
  const script = new Uint8Array([
    118,
    169,
    20,
    ...new Uint8Array(20).fill(17),
    136,
    172,
  ]);
  const output = { scriptPubKey: script, value: 150000 };
  const block = (height) => ({
    height,
    time: height * 50,
    hash: hash(height),
    prevHash: hash(height - 1),
    vtx:
      height === 101
        ? [{ txid: hash(42), vout: index === 2 ? [output, output] : [output] }]
        : [],
  });
  const chain = {
    tip: async () => tip,
    block: async (h) =>
      index === 3 && h === 101 ? { ...block(h), hash: hash(9) } : block(h),
    range: async (a, b) =>
      Array.from({ length: b - a + 1 }, (_, i) => block(a + i)),
  };
  return scanOutputs(
    chain,
    { address: "fixture", amount: "150000", start: 5000, end: 6800 },
    script,
  );
}
