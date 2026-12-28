import solc from "solc";
import fs from "node:fs";
const file = "ShieldGrant.sol";
const input = {
  language: "Solidity",
  sources: {
    [file]: { content: fs.readFileSync("contracts/" + file, "utf8") },
  },
  settings: {
    optimizer: { enabled: true, runs: 200 },
    evmVersion: "cancun",
    outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
  },
};
const result = JSON.parse(
  solc.compile(JSON.stringify(input), {
    import: (path) => ({
      contents: fs.readFileSync("node_modules/" + path, "utf8"),
    }),
  }),
);
for (const issue of result.errors || []) console.error(issue.formattedMessage);
if (result.errors?.some((i) => i.severity === "error")) process.exit(1);
fs.mkdirSync("artifacts", { recursive: true });
for (const [name, c] of Object.entries(result.contracts[file])) {
  fs.writeFileSync(
    "artifacts/" + name + ".json",
    JSON.stringify({ abi: c.abi, bytecode: "0x" + c.evm.bytecode.object }),
  );
  console.log(name, c.evm.bytecode.object.length / 2, "bytes");
}
