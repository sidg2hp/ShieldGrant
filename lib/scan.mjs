const check = (v) => {
  if (!v) throw Error("Review required");
};
const bytes32 = (x) => x instanceof Uint8Array && x.length === 32;
const hex = (x) =>
  Array.from(x, (b) => b.toString(16).padStart(2, "0")).join("");
const same = (a, b) =>
  b instanceof Uint8Array &&
  b.length === a.length &&
  a.every((n, i) => b[i] === n);
// A single TLS indexer is trusted for chain data. Only public heights leave this process.
export async function scanOutputs(
  chain,
  { address, amount, start, end },
  expected,
) {
  check(expected instanceof Uint8Array && expected.length > 0);
  check(
    Number.isFinite(start) &&
      Number.isFinite(end) &&
      start > 0 &&
      end > start &&
      end - start <= 1800,
  );
  check(
    typeof amount === "string" &&
      /^[1-9]\d{0,15}$/.test(amount) &&
      Number.isSafeInteger(Number(amount)),
  );
  const tip = await chain.tip();
  check(
    Number.isSafeInteger(tip) && tip > 0 && end > start && end - start <= 1800,
  );
  // Bound the search for delayed workers. Start before the quote to allow for miner timestamp variation.
  let low = Math.max(1, tip - 8192),
    high = tip;
  // Historical read-only replays can be older than the worker retry window.
  if ((await chain.block(low)).time >= start - 600) {
    high = low;
    low = 1;
  }
  while (high - low > 32) {
    const mid = Math.floor((low + high) / 2);
    if ((await chain.block(mid)).time < start - 600) low = mid;
    else high = mid;
  }
  let prev, found;
  for (let first = low; first <= tip; first += 48) {
    const last = Math.min(first + 47, tip);
    const blocks = await chain.range(first, last);
    if (blocks.length !== last - first + 1)
      throw Error("Incomplete Zcash response");
    for (const [i, b] of blocks.entries()) {
      if (
        b.height !== first + i ||
        !Number.isSafeInteger(b.time) ||
        b.time <= 0 ||
        !bytes32(b.hash) ||
        (prev && !same(prev, b.prevHash))
      )
        throw Error("Unstable Zcash block range");
      prev = b.hash;
      if (b.time < start || b.time > end) continue;
      for (const tx of b.vtx ?? [])
        for (const out of tx.vout ?? []) {
          if (!same(expected, out.scriptPubKey)) continue;
          check(!found && String(out.value) === amount && bytes32(tx.txid));
          found = {
            address,
            amount,
            hash: hex(Uint8Array.from(tx.txid).reverse()),
            height: b.height,
            time: b.time,
            confirmations: tip - b.height + 1,
            block: hex(b.hash),
          };
        }
    }
    if (blocks.at(-1).time > end + 600) break;
  }
  if (!found || found.confirmations < 3) return null;
  const anchor = (await chain.block(found.height)).hash;
  if (!bytes32(anchor) || hex(anchor) !== found.block)
    throw Error("Zcash reorg");
  return found;
}
