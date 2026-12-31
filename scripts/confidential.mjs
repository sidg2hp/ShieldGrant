import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { privateKeyToAccount, generatePrivateKey } from "viem/accounts";
import { previewRequest, inspectPreview } from "../showcase/market.mjs";
const endpoint = "https://1click.chaindefuser.com/v0/";
const timeout = () => AbortSignal.timeout(22000);
import { partnerKey } from "./partner.mjs";
async function post(path, body, key, session) {
  const result = await fetch(endpoint + path, {
    method: "POST",
    signal: timeout(),
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      ...(key ? { "X-API-Key": key } : {}),
      ...(session ? { Authorization: "Bearer " + session } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!result.ok) {
    console.log(path, "HTTP", result.status);
    return null;
  }
  return result.json();
}
async function run() {
  const key = partnerKey();
  if (!key && !process.argv.includes("--session-only")) throw Error("no-key");
  const recordings = {};
  async function login() {
    const { createIntentSignerViem, IntentsSDK, VersionedNonceBuilder } =
      createRequire(new URL("../.local/package.json", import.meta.url))(
        "@defuse-protocol/intents-sdk",
      );
    const signer = createIntentSignerViem({
      signer: privateKeyToAccount(generatePrivateKey()),
    });
    const sdk = new IntentsSDK({ referral: "shieldgrant", env: "production" });
    const { signed } = await sdk
      .intentBuilder()
      .setDeadline(new Date(time + 300000))
      .setNonceRandomBytes(
        VersionedNonceBuilder.createTimestampedNonceBytes(new Date(time)),
      )
      .buildAndSign(signer);
    const payload = JSON.parse(signed.payload);
    if (
      !Array.isArray(payload.intents) ||
      payload.intents.length ||
      payload.verifying_contract !== "intents.near"
    )
      throw Error();
    const auth = await post("auth/authenticate", { signedData: signed });
    if (!auth?.accessToken) throw Error();
    console.log(
      "Disposable session authorized. No funds or wallet connections.",
    );
    return auth.accessToken;
  }
  const clock = await fetch(endpoint + "tokens", {
    redirect: "error",
    signal: timeout(),
  });
  const time = Date.parse(clock.headers.get("date"));
  await clock.body?.cancel();
  if (!clock.ok || !Number.isFinite(time)) throw Error();
  let session;
  for (const mode of ["basic", "advanced"]) {
    const body = { ...previewRequest(time), confidentiality: mode, dry: true };
    console.log("Checking", mode);
    let data = key ? await post("quote", body, key) : null;
    if (!data) {
      session ??= await login();
      data = await post("quote", body, key, session);
    }
    if (!data) {
      process.exitCode = 1;
      continue;
    }
    const { net, minimum } = inspectPreview(data, time, mode);
    if (process.argv.includes("--record")) {
      const quote = {};
      for (const field of [
        "amountIn",
        "amountInFormatted",
        "amountInUsd",
        "minAmountIn",
        "amountOut",
        "amountOutFormatted",
        "amountOutUsd",
        "minAmountOut",
      ]) {
        if (
          !["string", "number"].includes(typeof data.quote[field]) ||
          !/^\d+(\.\d+)?$/.test(data.quote[field])
        )
          throw Error("Unexpected field");
        quote[field] = data.quote[field];
      }
      const clean = {
        quoteRequest: body,
        quote,
        signature: data.signature,
        timestamp: data.timestamp,
      };
      inspectPreview(clean, time, mode);
      recordings[mode] = clean;
    }
    console.log(
      "Provider returned requested mode and verified quote amounts (USDT)",
      net,
      minimum,
    );
  }
  if (recordings.basic && recordings.advanced) {
    const text = JSON.stringify({ time, ...recordings }, null, 2) + "\n";
    if ((key && text.includes(key)) || (session && text.includes(session)))
      throw Error();
    writeFileSync(new URL("../showcase/estimates.json", import.meta.url), text);
  }
}
run().catch((e) => {
  console.error(
    e.message === "no-key"
      ? "Set ONECLICK_JWT or use the ignored .local/near-partner.txt file."
      : e.code === "MODULE_NOT_FOUND"
        ? "Install the optional Intents SDK as documented in guides/NEAR.md."
        : "Check failed. No payment was requested. Credentials and response details withheld.",
  );
  process.exitCode = 1;
});
