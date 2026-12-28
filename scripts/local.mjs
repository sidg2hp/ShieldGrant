import { spawn } from "node:child_process";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { createServer } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";
import { client, deploy } from "../lib/evm.mjs";
import { parseEther, toHex } from "viem";
const addr = () => privateKeyToAccount(generatePrivateKey()).address;
export async function local({
  chainId = 31337,
  beneficiary = addr(),
  goal = "10",
  bonus = "5",
  timestamp,
} = {}) {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  const rpc = "http://127.0.0.1:" + port;
  const exe =
    process.platform === "win32"
      ? "node_modules/@foundry-rs/anvil-win32-amd64/bin/anvil.exe"
      : "anvil";
  const node = spawn(
    exe,
    [
      "--silent",
      "--no-cors",
      "--port",
      String(port),
      "--chain-id",
      String(chainId),
      ...(timestamp ? ["--timestamp", String(timestamp)] : []),
    ],
    {
      windowsHide: true,
      stdio: ["ignore", "ignore", "inherit"],
    },
  );
  const stop = () => node.kill();
  process.once("exit", stop);
  const relay = generatePrivateKey(),
    sign = generatePrivateKey();
  const c = client(rpc, chainId, relay);
  for (let i = 0; i < 50; i++) {
    try {
      await c.pub.request({
        method: "anvil_setBalance",
        params: [c.wallet.account.address, toHex(parseEther("100"))],
      });
      break;
    } catch (e) {
      if (i === 49) throw e;
      await sleep(100);
    }
  }
  const signer = privateKeyToAccount(sign);
  const config = await deploy(
    c,
    signer.address,
    beneficiary,
    addr(),
    goal,
    bonus,
  );
  return {
    env: { ...config, sign, relay, rpc, chainId },
    c,
    signer,
    stop,
  };
}
