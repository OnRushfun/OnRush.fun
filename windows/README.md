# OnRush · Windows x64 · X Layer 196

> **旧版自主升级教程已下线。** 请勿按旧教程操作。旧版工具无法完成新版 X Layer 抗量子账户登记或领取新版 PQSBT。
>
> **The self-upgrade guide has been retired.** Do not follow the old instructions. This version cannot register an account with the new X Layer registry or claim the new PQSBT.

## 已有备份 / Existing backups

请保留原 Windows 用户配置及 `%LOCALAPPDATA%\OnRush\XLayer-196` 下的全部文件，包括 `keys` 和 `vault`。自动备份与原 Windows 用户绑定。请勿删除或覆盖备份，也不要向任何人提供私钥、助记词或口令。

Keep the original Windows user profile and all files in `%LOCALAPPDATA%\OnRush\XLayer-196`, including `keys` and `vault`. Automatic backups depend on that profile. Do not delete or overwrite your backups. Never share your private key, recovery phrase or password.

## 安全边界 / Trust boundary

DPAPI 不能防止以相同用户身份运行的恶意软件。Node 权限限制会阻止签名进程直接使用网络 API。签名器仍需文件读写和启动本机助手的权限，不能抵御恶意代码。请仅在可信的本机上使用。不要共享剪贴板或录制敏感操作。

DPAPI does not protect against malware running as the same user. The signer uses Node permissions to deny direct network APIs and retains file and child-process access for the native helper. These restrictions cannot contain malicious code. Avoid clipboard history, screen recording and remote access. Public calls, including signed simulation data, use rpc.xlayer.tech and xlayerrpc.okx.com. The extension handles the exit gas payment and optional test transaction.

## Building from source

Use the Windows release tag of OnRushfun/OnRush.fun on a clean x64 Windows machine with npm, Python 3.11+ and .NET Framework 4.8. Run `npm ci --ignore-scripts --no-audit --no-fund` followed by `python windows/build.py`. The build adapts the shared macOS tree in a separate directory, checks the Node and esbuild downloads against pinned digests, compiles the launcher and runs offline tests. Only the explicitly listed runtime files enter the ZIP.
