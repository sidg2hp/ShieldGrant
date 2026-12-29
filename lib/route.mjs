export const origin = "nep141:zec.omft.near";
export const token = "0x55d398326f99059ff775485246999027b3197955";
export const destination = "nep141:bnb-" + token + ".omdep.near";
export function assertLiveClock(serverTime, now = Date.now()) {
  if (
    !Number.isFinite(serverTime) ||
    !Number.isFinite(now) ||
    Math.abs(serverTime - now) > 90000
  )
    throw Error("Cannot verify clock alignment with 1Click.");
}
export async function call(path, body, verifiedTime) {
  if (path === "quote" && body?.dry !== true) {
    if (!Number.isFinite(verifiedTime))
      throw Error("Missing verified network time");
    const response = await exchange(path, body);
    assertLiveClock(response.serverTime, verifiedTime);
    return response.data;
  }
  return (await exchange(path, body)).data;
}
export function catalog() {
  return exchange("tokens");
}
async function exchange(path, body) {
  const key = process.env.ONECLICK_JWT?.trim();
  if (path === "quote") routeMode(body?.confidentiality, key);
  const res = await fetch("https://1click.chaindefuser.com/v0/" + path, {
    method: body ? "POST" : "GET",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(22000),
    headers: {
      "Content-Type": "application/json",
      ...(key ? { "X-API-Key": key } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw Error("1Click HTTP " + res.status);
  const data = await res.json();
  return { data, serverTime: Date.parse(res.headers.get("date") || "") };
}
export function routeMode(mode = "public", key) {
  if (!["public", "basic", "advanced"].includes(mode))
    throw Error("Invalid NEAR mode");
  if (mode !== "public" && !key?.trim())
    throw Error("NEAR partner key required");
  return mode;
}
export function request(amount, refundTo, recipient, dry = true) {
  return {
    dry,
    swapType: "EXACT_INPUT",
    slippageTolerance: 100,
    originAsset: origin,
    destinationAsset: destination,
    depositType: "ORIGIN_CHAIN",
    recipientType: "DESTINATION_CHAIN",
    refundType: "ORIGIN_CHAIN",
    refundTo,
    recipient,
    amount,
    deadline: new Date(Date.now() + 1800000).toISOString(),
  };
}
