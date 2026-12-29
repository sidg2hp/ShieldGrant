import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { privateKeyToAccount, generatePrivateKey } from "viem/accounts";
import { previewRequest, inspectPreview } from "../showcase/market.mjs";
const endpoint = "https://1click.chaindefuser.com/v0/";
const timeout = () => AbortSignal.timeout(22000);
function partnerKey() {
  if (process.env.ONECLICK_JWT) return process.env.ONECLICK_JWT.trim();
  try {
    return readFileSync(
      new URL("../.local/near-partner.txt", import.meta.url),
      "utf8",
    ).trim();
  } catch (error) {
    if (error.code === "ENOENT") return "";
    throw error;
  }
}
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
  const { createIntentSignerViem, IntentsSDK, VersionedNonceBuilder } =
    createRequire(new URL("../.local/package.json", import.meta.url))(
      "@defuse-protocol/intents-sdk",
    );
  const clock = await fetch(endpoint + "tokens", {
    redirect: "error",
    signal: timeout(),
  });
  const time = Date.parse(clock.headers.get("date"));
  await clock.body?.cancel();
  if (!clock.ok || !Number.isFinite(time)) throw Error();
  async function login() {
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
    console.log(
      "Provider returned requested mode and verified quote amounts (USDT)",
      net,
      minimum,
    );
  }
}
run().catch((e) => {
  console.error(
    e.message === "no-key"
      ? "Set ONECLICK_JWT or use the ignored .local/near-partner.txt file."
      : e.code === "MODULE_NOT_FOUND"
        ? "Install the optional Intents SDK as documented in NEAR.md."
        : "Check failed. No payment was requested. Credentials and response details withheld.",
  );
  process.exitCode = 1;
});
