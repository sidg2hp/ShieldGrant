import { readFileSync } from "node:fs";
export function partnerKey() {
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
export function configurePartner(env) {
  if (
    env.SG_MODE === "live" &&
    ["basic", "advanced"].includes(env.SG_CONFIDENTIALITY)
  )
    env.ONECLICK_JWT = partnerKey();
}
