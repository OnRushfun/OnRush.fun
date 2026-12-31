// X Layer 主网常量（来自原脚本，未获官方逐项确认）
export const CHAIN_ID = 196;
export const RPC_URL = "https://rpc.xlayer.tech";

export const REGISTRY = "0x21061783e45483fdbffe3a59793a19605a38897d"; // 抗量子账户登记合约（代理）
export const DELEGATE = "0x7b56bedb1ddc9ff2e78e4d304c77650d2f1f1f72"; // EIP-7702 委托合约（代理）
export const IMPL = "0x43a76c37d4f3fec4103d501d35debaca011dd3b5"; // 委托合约当前实现（XLayerPQCWallet 1.0.0）
export const VALIDATOR = "0x8378318511eeefd44f5c63c99db7a970f94095a2"; // ML-DSA-65 验签模块
export const KEYSTORE = "0x417a314885b7028cceafc5627d82757d4ffb12fb"; // 抗量子公钥存储（register(bytes)）
export const EOA_POLICY = "0x97cfa1f04861fec1d3093caae908261fbe4e61ae"; // EOA 签名策略（关/开旧 ECDSA 私钥）
export const ENTRYPOINT = "0x0000000071727de22e5e9d8baf0edac6f37da032"; // ERC-4337 EntryPoint v0.7
export const PQSBT = "0xb6cfcef7bfa347e9976d2a22eec6b8e48002db04"; // 抗量子身份 SBT
export const MULTICALL3 = "0xcA11bde05977b3631167028862bE2a173976CA11"; // 标准 Multicall3（aggregate3，任一失败整笔回滚）
export const ML_DSA_PRECOMPILE = "0x786c617965720000000000000000000000000100";

// 链上合约里的 EIP-712 常量（从实现合约字节码 + 交易 keccak 追踪中取得）
export const EIP712_NAME = "XLayerPQCWallet";
export const EIP712_VERSION = "1.0.0";
export const INIT_TYPEHASH = "0xb5ed6a3962ca10906859efb8ce5281082efe3ba324d2ded4aff03443e704af18";
export const NAME_HASH = "0x517578d55e040dde73433ff06b294607006a05df67e965ed043afca35cbab493";
export const VERSION_HASH = "0x06c015bd22b4c69690933c1058878ebdfef31f9aaae40bbe86d8a09fe1b2972c";
export const DOMAIN_TYPEHASH = "0x8b73c3c69bb8fe3d512ecc4cf759cc79239f7b179b0ffacaa9a75d522b39400f";


// UserOp gas 参数（与参考交易一致；gasFees=0，账户本身不向 EntryPoint 付费，由发交易的人付 gas）
export const VERIFICATION_GAS = 1_200_000n;
export const CALL_GAS = 650_000n;
export const PRE_VERIFICATION_GAS = 160_000n;
export const VALID_FOR_SECONDS = 600; // UserOp 签名有效期（参考交易 ≈ 600 秒）
