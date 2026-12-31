# OnRush · Windows x64 · X Layer 196

[Windows ZIP](https://github.com/OnRushfun/OnRush.fun/releases/download/v2.0.0-beta.1-windows/OnRush-Windows-x64-v2.0.0-beta.1.zip) · [SHA-256](https://github.com/OnRushfun/OnRush.fun/releases/download/v2.0.0-beta.1-windows/SHA256SUMS-Windows.txt) · [macOS](https://github.com/OnRushfun/OnRush.fun/releases/tag/v2.0.0-beta.1)

## Windows 中文指南

仅限测试钱包。本工具由 OnRush 提供，可以在 X Layer 主网 196 提交真实交易，尚未经过独立安全审计。它与 OKX 官方升级流程相互独立。请勿使用主钱包、部署地址或金库。软件支持 64 位 Intel / AMD Windows 10 和 11，使用 .NET Framework 4.8，内置 Node.js 运行环境。推荐使用已安装安全更新的系统。

1. 下载上方 Windows ZIP 到自己的电脑。核对发布页 SHA-256。可在下载目录使用 PowerShell 运行 `Get-FileHash .\OnRush-Windows-x64-v2.0.0-beta.1.zip -Algorithm SHA256`。校验不符请停止。请保留 Windows 安全保护。本测试版没有企业代码签名，若系统拦截请先核实来源。
2. 右键选择「全部解压」到新的本机目录。保留 runtime 子目录。双击 OnRush.exe，使用普通用户权限即可。保留启动窗口，用装有 OKX Wallet 的 Chrome 打开 http://127.0.0.1:4177/ 。找不到 Chrome 时程序会尝试 Edge。若端口被占用，请在确认先前操作已结束后关闭旧实例再启动。按 Ctrl+C 停止。
3. 右上角可切换 EN / 中文。先选「模拟演练」，无需钱包、不广播。真实升级与退出分别确认。准备两个只有少量 OKB 的测试账户 A 和 B，A 首次升级自付 Gas，B 为退出代付。已登记、委托或有待处理交易的地址可能不符合首次升级条件。
4. 连接 A 并选「升级钱包」或「手动备份 / Keystore V3」。仅在自己主动发起后使用独立的 OnRush Windows 签名窗口。不要在网页、客服对话或 GitHub 输入私钥、口令或助记词。程序只在本次签名中使用 A 的原私钥。任何环节都不需要助记词。核对地址、合约、新公钥哈希和费用后再确认。转账额为 0 OKB，仍有网络费及可能的 L1 费用。
5. 升级会停用 A 在 X Layer 的原 ECDSA 签名权限，插件显示地址不代表可以继续交易。工具会核对两处节点并尝试提交一次。回执不确定时保留本机记录，先检查权限与交易，不要重复提交。即使交易执行失败也可能保留 EIP-7702 委托。

### 备份与退出

- 在资源管理器地址栏输入 `%LOCALAPPDATA%\OnRush\XLayer-196`。keys 子目录保存加密的抗量子密钥文件，vault 子目录保存由 Windows DPAPI 保护的随机口令，根目录保存防止重复提交的公开交易记录。不要删除这三个部分。口令与当前 Windows 用户关联。退出需要原 Windows 用户配置和两个匹配文件。复制文件到另一台电脑、重装系统或重置用户账户可能导致无法恢复。原私钥和助记词无法恢复新的抗量子密钥。
- 需要换电脑时，升级前选择手动备份，安全保管加密文件和独立口令，口令至少 14 个字符。保留两份离线副本，口令单独存放。原钱包的 Keystore V3 和新的抗量子备份用途不同。
- 要恢复旧签名，在同一标签页保持 A 为原钱包，点击「连接 Gas 钱包」，在 OKX 切换到另一个未登记、未委托且有 OKB 的普通账户 B。核对 A、B、目标合约和费用，选择「退出抗量子模式」，在 Windows 弹窗核对并解锁备份，按提示输入退出确认文字。退出不需要 A 或 B 的原私钥。
- **如果旧私钥可能已泄露，请勿退出。** 签署后的退出授权会发给两个节点进行模拟，有效期约五分钟。持有签名者可在有效期内提交相同的退出指令。在 OKX 取消代付无法撤销该签名。B 在插件确认发送到 EntryPoint 的零金额交易并支付 Gas。发现额外转账或授权时请拒绝。
- 退出核实后，A 恢复原签名权限，抗量子保护关闭。委托、登记和 PQSBT 仍可能保留。切回 A 后可选「测试原钱包交易」，这会花费 Gas 并发送一笔真实的合约查询交易，只能验证这笔交易能否成功。

## English guide

**Mainnet beta for disposable test wallets only.** This independent OnRush tool can change control of an X Layer account. It has no independent security audit or OKX endorsement. Use a trusted, updated Windows x64 PC with .NET Framework 4.8 and OKX Wallet in Chrome. The archive includes the runtime. No Node.js installation, administrator privileges or developer tools are required.

1. Compare the ZIP hash with the release using the PowerShell command above. This beta has no publisher code signature. Leave Windows protections enabled. If blocked, stop and verify the source.
2. Select **Extract All** into a new local directory. Keep the runtime folder next to **OnRush.exe** and double-click it. Leave the console open. Visit http://127.0.0.1:4177/ in Chrome with OKX Wallet. The launcher tries Edge if Chrome is unavailable. Use Ctrl+C to stop after pending operations settle.
3. Use the upper-right language switch and **Try a simulation** first. It does not broadcast. For a real upgrade, use two separate test accounts holding only a little OKB. A pays to upgrade. B pays to exit. Only first-time upgrades are supported.
4. Connect A and choose **Upgrade wallet** or **Manual backup / Keystore V3**. Only use the separate Windows signer dialog you initiated. Never enter a key, seed phrase or password on any website or send it to support. A seed phrase is never required. Verify the address, contracts, new public key hash and fees before signing. Value is 0 OKB plus gas and possible L1 fees.
5. The upgrade disables the original signing key on X Layer. Seeing A in OKX does not prove trading works. If the result is uncertain, preserve the local records, check receipts and permissions, and do not resubmit. Delegation can persist even after an execution failure.

Automatic backup saves the encrypted key under `%LOCALAPPDATA%\OnRush\XLayer-196\keys` and the random password protected by Windows DPAPI under `vault` in the same parent folder. Keep both files and the original Windows profile. A new device, account reset or Windows reinstall may prevent recovery. The old key and seed phrase cannot recover the new post-quantum key. For portability choose manual backup before upgrading. Keep two offline copies and a separate, unique password of at least 14 characters.

To exit, connect A and select **Connect gas wallet**. In the same tab, switch OKX to a different standard account B with OKB and no delegation or registration. Verify both addresses and the fee. Select **Exit PQ mode** and review the backup unlock and exit prompts. Never export B’s key. **Cancel if the original key may be compromised.** The signed exit goes to two public nodes for simulation and remains executable for about five minutes. Cancelling payment in OKX cannot revoke it. Check B’s 0 OKB EntryPoint call before paying gas.

Exiting restores the old key and ends active post-quantum protection. Delegation, registration and PQSBT may persist. The optional OKX test sends a real contract query from A and costs gas. It does not test token trading.

## 安全边界 / Trust boundary

DPAPI 不能防止以相同用户身份运行的恶意软件。Node 权限限制会阻止签名进程直接使用网络 API。签名器仍需文件读写和启动本机助手的权限，不能抵御恶意代码。请仅在可信的本机上使用。不要共享剪贴板或录制敏感操作。

DPAPI does not protect against malware running as the same user. The signer uses Node permissions to deny direct network APIs and retains file and child-process access for the native helper. These restrictions cannot contain malicious code. Avoid clipboard history, screen recording and remote access. Public calls, including signed simulation data, use rpc.xlayer.tech and xlayerrpc.okx.com. The extension handles the exit gas payment and optional test transaction.

## Building from source

Use the Windows release tag of OnRushfun/OnRush.fun on a clean x64 Windows machine with npm, Python 3.11+ and .NET Framework 4.8. Run `npm ci --ignore-scripts --no-audit --no-fund` followed by `python windows/build.py`. The build adapts the shared macOS tree in a separate directory, checks the Node and esbuild downloads against pinned digests, compiles the launcher and runs offline tests. Only the explicitly listed runtime files enter the ZIP. End users can use the portable build above.
