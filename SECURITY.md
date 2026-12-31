# 安全说明 / Security

**仅限独立测试钱包。** 本工具尚未经过独立安全审计。不要在网页、GitHub、客服对话或远程协助中提供任何私钥、助记词、备份、口令、授权签名或已签交易。若看到非本人主动触发的签名窗口，立即取消。旧私钥可能泄露时请勿退出。

**Test wallets only.** This software is unaudited. Never share a key, seed phrase, password, backup, signed authorization or signed transaction in a browser, issue, chat or support session. Cancel unexpected prompts. If the original key may be exposed, do not exit.

## Trust and recovery

- The browser can request fixed operations from the loopback service. Your original key and backup password are handled by a separate local signer launched under a macOS network restriction. Your OS, dependencies and installed software remain part of the trust boundary. Screen recording, clipboard history and malware can expose secrets.
- The upgrade can disable the old signing key on chain 196. Recovery depends on the independent new key. For automatic backups keep both the file and Mac Keychain entry. Back up manually before upgrading if you require portability.
- The service sends public addresses, contract queries, simulations and signed call data to `rpc.xlayer.tech` and `xlayerrpc.okx.com`. Signed exit data can be relayed during its validity window. The upgrade coordinator attempts a single broadcast through `rpc.xlayer.tech` after local confirmation. The extension handles gas payment and optional tests.
- Check the source and the release checksum. No prebuilt signing helper is included. This beta is distributed without Apple Developer ID signing or notarization. Never disable macOS security checks to run it.
- If a submission is uncertain, preserve all files, check the receipt and current permissions, and avoid duplicate submissions. Registration, delegation or PQSBT alone cannot establish active post-quantum protection.

## Reporting

如需报告安全问题，请通过仓库的 **Security** 页面查看是否开放私密报告。若未开放，请先联系维护者确认私密渠道。不要在公开 Issue 披露可利用细节或个人钱包信息。

Check the repository’s **Security** tab for private reporting. If unavailable, ask a maintainer for a private channel. Do not publish exploitable details or wallet information in a public issue. Use synthetic accounts and redact logs.
