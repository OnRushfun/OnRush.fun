// 从 xlayer-pq-upgrade 复用账户编码，不保留原版的密钥存储、导出或发送逻辑。
import {
  keccak256, encodeAbiParameters, parseAbi, concat, hexToBytes, hashMessage, pad,
  numberToHex, size,
} from "viem";
import * as mldsa from "xlayer-pqc/ml-dsa";
import * as C from "./config.js";

export const ABI = parseAbi([
  "function register(bytes publicKey) returns (bytes32)", // KEYSTORE 0x82fbdc9c
  "function handleOps((address sender,uint256 nonce,bytes initCode,bytes callData,bytes32 accountGasLimits,uint256 preVerificationGas,bytes32 gasFees,bytes paymasterAndData,bytes signature)[] ops, address beneficiary)",
  "function getUserOpHash((address sender,uint256 nonce,bytes initCode,bytes callData,bytes32 accountGasLimits,uint256 preVerificationGas,bytes32 gasFees,bytes paymasterAndData,bytes signature) op) view returns (bytes32)",
  "function getNonce(address sender, uint192 key) view returns (uint256)",
  "function aggregate3((address target,bool allowFailure,bytes callData)[] calls) payable returns ((bool success,bytes returnData)[] returnData)",
  "function implementation() view returns (address)",
  "function getOwnerKeys() view returns (bytes32[])",
  "function claim()",
  "function hasClaimed(address) view returns (bool)",
  "function registeredAccounts(address) view returns (bool)",
]);
export const REG_ABI = parseAbi(["function register(bytes32 keyHash)"]);
// 账户 executeUserOp(PackedUserOperation,bytes32) 的 callData 格式：selector 0x8dd7712f + abi.encode(Call[])
export const EXECUTE_USEROP_SELECTOR = "0x8dd7712f";

// ---------------- PQ 密钥 ----------------
export function keyHashOf(publicKey) { return keccak256(publicKey); } // 链上 keyHash = keccak256(1952 字节公钥)

// ---------------- 初始化（旧 ECDSA 私钥签一次 EIP-712） ----------------
// 链上逻辑（实现合约 0x72663867，经 keccak 追踪还原）：
//   ownersHash = keccak256(abi.encode(owners))               // owners = (bytes32 keyHash, address validator)[]
//   structHash = keccak256(abi.encode(INIT_TYPEHASH, ownersHash, IMPL, initializationNonce))
//   digest     = keccak256(0x1901 || domainSeparator(name="XLayerPQCWallet", version="1.0.0", chainId=196, verifyingContract=EOA) || structHash)
//   ecrecover(digest, sig) == address(this)
export function domainSeparator(account) {
  return keccak256(encodeAbiParameters(
    [{ type: "bytes32" }, { type: "bytes32" }, { type: "bytes32" }, { type: "uint256" }, { type: "address" }],
    [C.DOMAIN_TYPEHASH, C.NAME_HASH, C.VERSION_HASH, BigInt(C.CHAIN_ID), account]));
}
export function initDigest(account, owners, initNonce = 0n) {
  const ownersHash = keccak256(encodeAbiParameters([{ type: "tuple[]", components: [{ type: "bytes32" }, { type: "address" }] }], [owners.map(o => [o.keyHash, o.validator])]));
  const structHash = keccak256(encodeAbiParameters([{ type: "bytes32" }, { type: "bytes32" }, { type: "address" }, { type: "uint256" }], [C.INIT_TYPEHASH, ownersHash, C.IMPL, initNonce]));
  return keccak256(concat(["0x1901", domainSeparator(account), structHash]));
}

// 委托代理上的初始化入口 selector 0xc40ef40f（函数名未公开），参数 ((bytes32 keyHash,address validator)[] owners, bytes ecdsaSignature)
export const INIT_SELECTOR = "0xc40ef40f";
const INIT_PARAMS = [{ type: "tuple[]", components: [{ type: "bytes32" }, { type: "address" }] }, { type: "bytes" }];
export function encodeInit(owners, ecdsaSig) { return concat([INIT_SELECTOR, encodeAbiParameters(INIT_PARAMS, [owners.map(o => [o.keyHash, o.validator]), ecdsaSig])]); }
// ---------------- UserOp ----------------
export function packGas(hi, lo) { return pad(numberToHex((BigInt(hi) << 128n) | BigInt(lo)), { size: 32 }); }

export function encodeCalls(calls) {
  const enc = encodeAbiParameters([{ type: "tuple[]", components: [{ type: "address" }, { type: "uint256" }, { type: "bytes" }] }], [calls.map(c => [c.to, c.value ?? 0n, c.data])]);
  return concat([EXECUTE_USEROP_SELECTOR, enc]);
}

export function userOpHash(op) { // ERC-4337 v0.7，与 EntryPoint.getUserOpHash 相同
  const inner = keccak256(encodeAbiParameters(
    [{ type: "address" }, { type: "uint256" }, { type: "bytes32" }, { type: "bytes32" }, { type: "bytes32" }, { type: "uint256" }, { type: "bytes32" }, { type: "bytes32" }],
    [op.sender, op.nonce, keccak256(op.initCode), keccak256(op.callData), op.accountGasLimits, op.preVerificationGas, op.gasFees, keccak256(op.paymasterAndData)]));
  return keccak256(encodeAbiParameters([{ type: "bytes32" }, { type: "address" }, { type: "uint256" }], [inner, C.ENTRYPOINT, BigInt(C.CHAIN_ID)]));
}

// PQ 签名消息（实现合约 validateUserOp，经 keccak 追踪还原）：
//   m = toEthSignedMessageHash(keccak256(abi.encode(userOpHash, uint256 validUntil, address IMPL)))
export function pqMessage(uoh, validUntil) {
  const inner = keccak256(encodeAbiParameters([{ type: "bytes32" }, { type: "uint256" }, { type: "address" }], [uoh, BigInt(validUntil), C.IMPL]));
  return hashMessage({ raw: inner });
}

// 签名格式：keyHash(32) || validUntil(uint48, 6 字节) || [公钥 1952 字节，仅首次登记那笔带] || ML-DSA-65 签名(3309)
export async function signUserOp(op, pq, validUntil, includePublicKey) {
  if (size(pq.publicKey) !== mldsa.PK_LEN || pq.keyHash !== keyHashOf(pq.publicKey))
    throw new Error("签名公钥不匹配");
  const uoh = userOpHash(op);
  const message = pqMessage(uoh, validUntil);
  const signature = await pq.sign(message);
  if (size(signature) !== mldsa.SIG_LEN ||
      !mldsa.verify(hexToBytes(pq.publicKey), hexToBytes(message), hexToBytes(signature)))
    throw new Error("SDK 签名未通过独立验证");
  const parts = [pq.keyHash, pad(numberToHex(validUntil), { size: 6 })];
  if (includePublicKey) parts.push(pq.publicKey);
  return concat([...parts, signature]);
}

export function buildUserOp({ sender, nonce, calls, callGas = C.CALL_GAS }) {
  return {
    sender, nonce, initCode: "0x", callData: encodeCalls(calls),
    accountGasLimits: packGas(C.VERIFICATION_GAS, callGas), preVerificationGas: C.PRE_VERIFICATION_GAS,
    gasFees: packGas(0n, 0n), paymasterAndData: "0x", signature: "0x",
  };
}
