# OnRush · X Layer 钱包自主升级

[下载 macOS 测试版 / Download for Mac](https://github.com/OnRushfun/OnRush.fun/releases/tag/v2.0.0-beta.1)　·　[中文指南](docs/guide.zh-CN.md)　·　[English guide](docs/guide.en.md)　·　[安全说明 / Security](SECURITY.md)

**X Layer 主网 196 · macOS · Beta**

OnRush 的本机工具可保留原地址，启用 ML-DSA-65 签名，也可以主动退出。右上角点 **EN** 或 **中文** 即可切换语言。

> **只用独立测试钱包。** 本工具能提交真实主网交易，尚未经过独立安全审计。升级会停用旧私钥在 X Layer 的签名权限。原助记词无法恢复新密钥，丢失备份可能永久失去控制权。请先用「模拟演练」体验全流程。

## 在 Mac 上使用

1. 准备 [Node.js](https://nodejs.org/) 24.8 或更高版本、Apple Command Line Tools，以及装有 [OKX Wallet](https://web3.okx.com/zh-hans/download) 的 Chrome。当前仅支持 macOS。本工具由 OnRush 提供，独立于 OKX 官方升级流程。
2. 从本仓库的 [Releases](https://github.com/OnRushfun/OnRush.fun/releases/tag/v2.0.0-beta.1) 下载 `OnRush-macOS-v2.0.0-beta.1.zip` 和 `SHA256SUMS`。将两份文件放在同一目录，按下方命令校验。校验失败请停止。
3. 解压到独立文件夹，打开 `打开抗量子升级.command`。首次启动会按锁文件安装依赖并编译本机钥匙串组件。保留终端窗口，检查 Chrome 地址为 `http://127.0.0.1:4177/`。先点「模拟演练」，无需连接钱包或支付 Gas。
4. 需要实测时，阅读[完整指南](docs/guide.zh-CN.md)，准备两个只有少量 OKB 的测试账户。账户 A 支付升级费用。退出时用新密钥签署授权，账户 B 在 OKX 插件里代付 Gas。**网页和客服都不应索要私钥、助记词或备份口令。**

```sh
shasum -a 256 -c SHA256SUMS
```

## English

**Mainnet beta for macOS. Use disposable test accounts only.** This independent OnRush utility enables post-quantum signing on an existing X Layer address. It can broadcast real transactions. It has no independent security audit or OKX endorsement. The upgrade disables your original signing key on X Layer. Losing your new key may permanently lock the account.

1. Install Node.js 24.8+, Apple Command Line Tools and [OKX Wallet for Chrome](https://web3.okx.com/download). Download the macOS ZIP and checksum from [Releases](https://github.com/OnRushfun/OnRush.fun/releases/tag/v2.0.0-beta.1). Verify both in the same folder using the command above.
2. Extract into a new folder and open `Start OnRush.command`. Keep Terminal open. In Chrome, check `http://127.0.0.1:4177/`. Click **EN** or **中文** in the upper right to switch languages.
3. Start with **Try a simulation**. It uses a temporary account without broadcasting. Before using real funds, read the [English guide](docs/guide.en.md). Never enter a private key or seed phrase on a website or send it to support.

[MIT](LICENSE) · [Third-party notices](THIRD_PARTY.md)
