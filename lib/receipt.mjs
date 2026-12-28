import {
  keccak256,
  encodeAbiParameters,
  parseAbiParameters,
  stringToHex,
} from "viem";
export const campaign = keccak256(stringToHex("shieldgrant/veil-wallet/v1"));
export const types = {
  Receipt: Object.entries({
    campaign: "bytes32",
    sourceChain: "uint256",
    token: "address",
    beneficiary: "address",
    amount: "uint256",
    paymentId: "bytes32",
    settledAt: "uint256",
    expiry: "uint256",
  }).map(([name, type]) => ({ name, type })),
};
export const paymentId = (hash, index, source = 56n) =>
  keccak256(
    encodeAbiParameters(parseAbiParameters("uint256,bytes32,uint256"), [
      source,
      hash,
      BigInt(index),
    ]),
  );
export const typed = (chainId, verifyingContract, message) => ({
  domain: { name: "ShieldGrant", version: "1", chainId, verifyingContract },
  types,
  primaryType: "Receipt",
  message,
});

