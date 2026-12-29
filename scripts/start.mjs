import { spawn } from "node:child_process";
import { local } from "./local.mjs";
const demo = process.env.SG_MODE !== "live";
const network = demo ? await local() : null;
const env = {
  ...process.env,
  SG_LOCAL: network ? JSON.stringify(network.env) : "",
  NEXT_TELEMETRY_DISABLED: "1",
};
for (const name of ["SPONSOR_TEST_KEY", "RELAY_TEST_KEY", "VERIFIER_TEST_KEY"])
  delete env[name];
import { configurePartner } from "./partner.mjs";
configurePartner(env);
const web = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    process.argv.includes("--dev") ? "dev" : "start",
    "-H",
    "127.0.0.1",
    "-p",
    process.env.PORT || "3100",
  ],
  { env, stdio: "inherit", windowsHide: true },
);
web.on("exit", (code) => {
  network?.stop();
  process.exit(code ?? 1);
});
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    web.kill();
    network?.stop();
  });
