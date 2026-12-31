// Public interface strings only. No HTML or wallet values are interpreted as markup.
export const english = Object.freeze({
  "抗量子钱包 · OnRush": "Post-quantum wallet · OnRush",
  "X Layer 主网": "X Layer Mainnet",
  "切换至浅色模式": "Switch to light mode",
  "使用说明": "User guide",
  "未连接": "Disconnected",
  "断开连接": "Disconnect",
  "抗量子钱包升级": "Post-quantum wallet upgrade",
  "保留原来的 X Layer 地址，启用抗量子签名。": "Enable post‑quantum signing on your X Layer address.",
  "升级后，可用另一个钱包支付 Gas 并退出。": "A second wallet can pay gas when you exit.",
  "当前钱包": "Current wallet",
  "复制": "Copy",
  "重新检查": "Check again",
  "原钱包": "Original wallet",
  "连接 Gas 钱包": "Connect gas wallet",
  "重新核对回执": "Check receipt again",
  "取消代付": "Cancel sponsorship",
  "查看交易 ↗": "View transaction ↗",
  "连接 OKX 钱包": "Connect OKX Wallet",
  "下载 OKX 插件 ↗": "Get the OKX extension ↗",
  "切换到 X Layer 主网": "Switch to X Layer Mainnet",
  "升级钱包": "Upgrade wallet",
  "手动备份 / Keystore V3": "Manual backup / Keystore V3",
  "查看升级交易 ↗": "View upgrade transaction ↗",
  "本机签名 · 网页不接收私钥": "Signed locally · No private keys in the browser",
  "操作进度": "Progress",
  "连接钱包": "Connect",
  "退出抗量子模式": "Exit PQ mode",
  "链上状态": "On-chain status",
  "常见问题": "FAQ",
  "模拟演练": "Try a simulation",
  "升级之前需要准备什么？": "What do I need before upgrading?",
  "请用安装了 OKX 插件的 Mac，准备两个仅有少量 OKB 的测试钱包。原钱包负责升级，另一个普通钱包在退出时付 Gas。全程不要向网页或他人提供私钥、助记词或口令。": "Use a Mac with the OKX extension and two test wallets holding only a little OKB. The first pays for the upgrade and the second pays for the exit. Never share keys, seed phrases or passwords with any website or person.",
  "升级后还能用 OKX 钱包交易吗？": "Can I trade with OKX Wallet after upgrading?",
  "升级会关闭原地址在 X Layer 的旧签名。插件可以显示该地址，普通签名交易会受限。要恢复旧签名，请主动退出抗量子模式。退出后仍可能保留委托、登记和 PQSBT。": "The upgrade disables signing with your original key on X Layer. The address can still appear in OKX, but normal transactions are restricted. Exit to restore the old key. Delegation, registration and the PQSBT may remain.",
  "为什么退出需要另一个钱包？": "Why does exiting require a second wallet?",
  "本工具用升级时生成的抗量子密钥授权退出，再由另一个普通钱包提交交易并支付 Gas。代付钱包只在 OKX 插件里确认，无需导出私钥。退出会恢复原私钥权限，旧私钥可能泄露时请勿退出。": "The new post-quantum key authorizes the exit. A second wallet submits it and pays gas in OKX. Never export the second key. Exiting restores the original key’s control. Cancel if it may be compromised.",
  "独立本机工具 · 非 OKX 官方升级": "Independent local tool · Unaffiliated with OKX",
  "模拟升级与退出": "Simulate an upgrade and exit",
  "关闭": "Close",
  "使用临时地址进行只读模拟，不连接钱包，不消耗 OKB。": "Run a read-only simulation with a temporary address. No wallet connection or OKB required.",
  "核对项": "Check",
  "升级后": "After upgrade",
  "退出后": "After exit",
  "开始模拟": "Start simulation",
  "请在 OKX 插件中切换到另一个有 OKB 的普通账户。切换后本页会自动更新。": "Switch to another standard account with OKB in the OKX extension. This page will update automatically.",
  "第二个账户只支付退出手续费。请勿输入它的私钥。": "The second account only pays the exit fee. Never enter its private key.",
  "已切换，重新连接": "I’ve switched · Reconnect",
  "升级": "Upgrade",
  "连接原钱包，点击「升级钱包」。本机核对余额和合约后会打开独立的 Mac 签名窗口。输入原地址的 EVM 私钥，核对地址、权限和费用，再确认提交。只有在你主动发起升级时才应看到此窗口。": "Connect the original wallet and choose Upgrade wallet. Once the balance and contracts are checked, a separate Mac dialog will open. Only proceed if you started the upgrade. Review the address, permissions and fees before confirming with the local signer.",
  "备份": "Back up your key",
  "加密文件自动保存在 ~/.onrush-upgrade/keys/，随机口令保存在本机钥匙串，两者缺一不可。原助记词无法恢复新密钥。需跨设备恢复时，升级前请选择手动备份。": "The encrypted file is saved in ~/.onrush-upgrade/keys/ and its random password in Mac Keychain. You need both. Your original seed phrase cannot restore the new key. For a portable backup, select manual backup before upgrading.",
  "退出": "Exit",
  "抗量子": " PQ",
  "模式": " mode",
  "升级完成后可以继续保持保护。若要退出，在原标签页连接另一个 Gas 钱包。核实两个地址，解锁原钱包的抗量子备份，签署退出，再由代付钱包在 OKX 确认。签名约五分钟内有效，取消代付无法撤销已签授权。": "You can stay in post-quantum mode. To exit, connect a separate gas wallet in this tab. Verify both addresses, unlock the original wallet’s post-quantum backup, sign the exit and confirm gas payment in OKX. The signature remains valid for about five minutes even if you cancel payment.",
  "使用范围": "Limitations",
  "这是未独立审计的主网工具，仅建议用测试小号。交易失败时委托也可能保留。结果未确认时请先检查回执，勿重复发送。": "This unaudited tool can send mainnet transactions. Use test accounts only. Delegation may persist after a failed transaction. If the outcome is unclear, check the receipt before doing anything else.",
  "升级会停用原私钥在 X Layer 的签名权限。请保留加密文件和本机钥匙串。即使交易失败，委托也可能保留。": "Upgrading disables your original signing key on X Layer. Keep both your encrypted backup and Mac Keychain. Delegation may remain even if the transaction fails.",
  "合约地址和调用": "Contracts and calls",
  "仅限账户初始化、公钥写入、登记、领取 PQSBT 和结果读取。合约来自原程序，未独立审计。": "Only initializes the account, stores the public key, registers, claims the PQSBT and checks the result. The contracts have not been independently audited by OnRush.",
  "我已离线备份新密钥和独立口令，核对了地址、合约和费用，了解本次操作将改变账户控制权。": "I backed up the new key and password offline, checked the address, contracts and fees, and understand that account control will change.",
  "前往 Mac 确认主网交易": "Review mainnet transaction on Mac",
  "查看主网交易 ↗": "View mainnet transaction ↗",
  "取消": "Cancel",
  "在区块浏览器查看 ↗": "View in explorer ↗",
  "已取消钱包请求。": "Wallet request cancelled.",
  "钱包中已有待处理的请求，请先打开 OKX 插件查看。": "A request is pending. Open OKX Wallet to review it.",
  "账户或网络发生变化，请重新检查。": "Your account or network changed. Check again.",
  "OKX 插件响应超时。请打开插件核对连接。": "OKX Wallet timed out. Open the extension and check your connection.",
  "无法连接本机服务。请重新打开「打开抗量子升级.command」并保留终端窗口。": "Cannot reach the local service. Relaunch Start OnRush.command and keep Terminal open.",
  "未能读取 X Layer 主网数据。请稍后点「重新检查」。": "Cannot read X Layer Mainnet. Try Check again in a moment.",
  "节点返回的网络或区块不符合 X Layer 主网要求。已停止查询。": "The node returned an unexpected network or block. The check stopped.",
  "本机服务未返回有效结果。请从本机启动器重新打开页面。": "The local service returned an invalid response. Restart the launcher.",
  "链上查询超时。请检查网络后点「重新检查」。": "The on-chain check timed out. Check your network and try again.",
  "无法确认 OKX 插件中的账户或网络。请检查插件是否已解锁并连接本站。": "Cannot verify the account or network. Unlock OKX Wallet and connect to this page.",
  "正在重查": "Checking again",
  "已保留原钱包 ": "Original wallet ",
  "。请在 OKX 选择另一个有少量 OKB 的普通账户。": ". Select another standard account with a little OKB in OKX.",
  "保留原来的 X Layer 地址，启用抗量子签名。\n升级后，可用另一个钱包支付 Gas 并退出。": "Enable post‑quantum signing on your X Layer address.\nA second wallet can pay gas when you exit.",
  "切换网络": "Switch networks",
  "请先将 OKX 钱包切换到 X Layer 主网。": "Switch OKX Wallet to X Layer Mainnet to continue.",
  "需要切换网络": "Network change needed",
  "检查网络": "Checking network",
  "没有检测到 OKX 插件。请在安装了 OKX Wallet 的 Chrome 窗口打开本页，允许插件访问本站，然后刷新。": "OKX Wallet was not detected. Open this page in Chrome with the OKX extension, allow it to access this site and refresh.",
  "等待确认": "Awaiting approval",
  "已复制": "Copied",
  "旧签名已恢复": "Original key restored",
  "已登记": "Registered",
  "待核实": "Unverified",
  "普通账户": "Standard account",
  "待登记": "Registration pending",
  "需核对": "Review needed",
  "升级抗量子钱包": "Upgrade your wallet",
  "升级会关闭原私钥的交易权限，仅限测试小号。\n本机会自动备份，请在 Mac 核对费用后确认提交。": "Use a test account only. Upgrading disables the original key. Your Mac will create a backup. Review fees before confirming.",
  "升级结果待核实": "Check upgrade status",
  "请先查看升级交易，核对状态后再操作。": "Check the upgrade transaction and verify its status before continuing.",
  "已退出抗量子模式": "PQ mode is off",
  "原私钥签名已恢复。链上登记和委托仍保留，当前没有抗量子保护。": "Your original key can sign again. Registration and delegation remain. Post-quantum protection is off.",
  "升级已完成": "Upgrade complete",
  "抗量子签名已启用。若需恢复原私钥，\n请连接另一个有 OKB 的普通钱包支付退出 Gas。": "Post-quantum signing is on. To restore the original key, connect another standard wallet with OKB to pay the exit fee.",
  "请核对账户": "Review this account",
  "当前地址有委托、登记或签名状态异常。请先查看链上状态，勿重复提交。": "The delegation, registration or signing status is unexpected. Review the on-chain details. Do not resubmit.",
  "查询地址": "Address",
  "主网登记": "Mainnet registration",
  "未登记": "Unregistered",
  "旧 ECDSA 签名": "Original ECDSA key",
  "已关闭": "Disabled",
  "已启用": "Enabled",
  "已领取": "Claimed",
  "未领取": "Unclaimed",
  "公钥哈希": "Public key hash",
  "抗量子所有者": "PQ owners",
  " 个": "",
  "区块 ": "Block ",
  "正在核对": "Checking",
  "正在核对钱包": "Checking wallet",
  "正在读取 X Layer 主网的登记和签名状态…": "Reading registration and signing permissions on X Layer Mainnet…",
  "查询失败": "Check failed",
  "账户状态未知": "Wallet status unknown",
  "请点地址旁的刷新按钮重新检查。本次查询没有发起交易。": "Click the refresh icon next to the address to check again. No transaction was initiated.",
  "未获取区块": "Block unavailable",
  "正在用一次性账号执行主网只读模拟…": "Running a read-only mainnet simulation with a temporary account…",
  "旧私钥签名": "Original key",
  "抗量子所有者数量": "PQ owner count",
  "链上登记": "On-chain registration",
  "PQSBT 数量": "PQSBT balance",
  "模拟通过 · 主网区块 ": "Simulation passed · Mainnet block ",
  " · 两个节点结果一致。在一次只读模拟中先升级再退出，未广播。真实升级不会自动退出。": " · Both nodes agree. An upgrade and exit were simulated together. Nothing was broadcast. A real upgrade will not exit automatically.",
  "模拟未完成。请检查本机服务、Node 版本和公共节点连接后重试。没有广播交易。": "Simulation incomplete. Check the local service, Node version and public RPC connections. Nothing was broadcast.",
  "切换至深色模式": "Switch to dark mode",
  "正在复核主网合约和地址，请稍候。": "Rechecking mainnet contracts and your address…",
  "在 Mac 系统窗口选择「临时使用私钥」即可跳过文件选择。原私钥只用于本次签名。请勿输入助记词。": "In the Mac dialog, select “Use private key” to skip file selection. The original key is used for this operation only. Never enter a seed phrase.",
  "请按 Mac 窗口提示创建或恢复加密的抗量子备份，并验证口令。请保留两份离线副本。": "Follow the Mac prompts to create or restore your encrypted post-quantum backup and verify its password. Keep two offline copies.",
  "备份已重新打开，密钥匹配。请再次核对地址和费用。最后一次确认在 Mac 系统窗口完成。": "Backup reopened and key verified. Recheck the address and fees. Final confirmation takes place on your Mac.",
  "请核对 Mac 窗口的地址、公钥哈希和费用。输入确认文字后会签名、模拟并尝试广播一次。可以在该窗口取消。": "Check the address, public key hash and fees on your Mac. Entering the confirmation text signs, simulates and attempts one submission. Cancel in the Mac dialog if needed.",
  "已确认，正在签名、模拟和复核。请勿切换账户或重复提交。": "Confirmed. Signing, simulating and checking the transaction. Do not change accounts or resubmit.",
  "正在发送，已生成交易哈希。请勿重复操作。": "Transaction hash created. Sending now. Do not resubmit.",
  "已提交，正在核对主网回执和账户权限。请勿重复操作。": "Submitted. Checking the mainnet receipt and permissions. Do not resubmit.",
  "两个节点均已确认交易、登记、密钥、旧签名关闭及 PQSBT。请妥善保管备份。": "Both nodes verified the transaction, registration, new key, disabled original key and PQSBT. Protect your backup.",
  "交易或账户状态不完整。委托可能仍然生效。请保留备份，核对交易和签名权限，切勿重试。": "Transaction or account state incomplete. Delegation may remain. Keep your backup and check the transaction and permissions. Do not retry.",
  "尚未确认结果。请保留备份，通过交易哈希核对主网记录，切勿重复提交。": "Outcome unknown. Keep your backup and look up the transaction hash on mainnet. Do not resubmit.",
  "已取消。若已创建备份请自行保管。": "Cancelled. Keep any backup you created.",
  "仅在 Mac 隐藏输入框中输入当前地址的私钥。不要输入助记词。": "Only use the masked Mac dialog for this address’s private key. Never enter a seed phrase.",
  "正在保存加密备份、写入 Mac 钥匙串并验证恢复。无需设置口令。": "Saving the encrypted backup and its password in separate locations on your Mac, then checking recovery. No password setup needed.",
  "自动备份已验证。正在复核原地址和费用…": "Automatic backup verified. Rechecking the address and fees…",
  "请在 Mac 核对原地址和费用，点击「确认升级并提交」后才会签名。可在 Mac 窗口取消。": "Check the original address and fees on your Mac. Signing requires “Upgrade and submit”. You can cancel in that dialog.",
  "主网升级已核实。请保留 ~/.onrush-upgrade/keys/ 下的加密文件和本机钥匙串。退出时将自动查找。": "Mainnet upgrade verified. Keep the encrypted file in ~/.onrush-upgrade/keys/ and your Mac Keychain. The signer looks for both when exiting.",
  "本机钥匙串写入或验证失败，未签名。请解锁钥匙串并从启动器重开，或选择手动备份。": "Could not save or verify the Keychain item. Nothing signed. Unlock Keychain and relaunch, or choose manual backup.",
  "无法安全保存加密备份，未签名。请检查本机磁盘及备份目录权限。": "Could not save a secure backup. Nothing signed. Check storage and folder permissions.",
  "私钥格式无效。仅接受当前地址的 64 位十六进制 EVM 私钥，可带 0x 前缀。请勿输入助记词。": "Invalid private key. Use only the current account’s 64-digit hexadecimal EVM private key, optionally prefixed with 0x. Never enter a seed phrase.",
  "无法启动隔离签名器，已停止。请核对本机环境。": "Isolated signer unavailable. Check your Mac configuration.",
  "此地址的 OKB 不足以支付预估执行费用。": "Insufficient OKB for the estimated execution fee.",
  "加密文件或口令不匹配。仅支持标准以太坊 V3 文件。": "File or password mismatch. Use a standard Ethereum V3 Keystore.",
  "无法安全读取文件，请检查格式。": "Could not read the file safely. Check its format.",
  "已存在同名文件，未覆盖。请选择新名称或恢复已有备份。": "File already exists. Nothing was overwritten. Pick another name or restore the existing backup.",
  "本机签名地址与 OKX 地址不一致。": "The local signing address differs from the OKX address.",
  "备份、口令或绑定地址不匹配，无法继续。": "Backup, password or associated address does not match.",
  "请使用至少 14 个字符的独立强口令。勿使用原私钥、助记词或旧文件口令。": "Choose a separate strong password of at least 14 characters. Never reuse a private key, seed phrase or old file password.",
  "已存在同地址、同序号的提交记录。请查看 ~/.onrush-upgrade 核对交易，切勿重复发送。": "This address and nonce already have a submission record. Check ~/.onrush-upgrade and the transaction. Do not resubmit.",
  "本机签名器已停止。若曾确认发送，请先检查本机记录与链上状态。": "Local signer stopped. If you confirmed submission, check your records and on-chain status first.",
  "主网合约版本发生变化，已停止。": "Mainnet contract version changed. Operation stopped.",
  "账户有待处理的交易或序号异常。": "There is a pending transaction or an unexpected account nonce.",
  "此地址不符合首次升级条件。": "This address is ineligible for a first upgrade.",
  "此公钥已有登记。": "The public key is already registered.",
  "节点费用异常，已停止。": "Unexpected network fee. Operation stopped.",
  "账户、余额、费用或交易序号发生变化，已停止。": "Account, balance, fee or nonce changed. Operation stopped.",
  "节点模拟或读取未通过，已停止。": "The node check or simulation failed. Operation stopped.",
  "模拟后未满足全部升级条件，已停止。": "The simulation did not meet all upgrade requirements. Operation stopped.",
  "区块或本机时间异常，请检查时钟。": "Unexpected block or system time. Check your clock.",
  "两个节点返回的状态不同，已停止。": "The two nodes disagree. Operation stopped.",
  "已有签名任务，请先在原页面完成或取消。": "Another signing task is open. Finish or cancel it in the original tab.",
  "主网节点查询失败，已停止。": "Mainnet RPC check failed. Operation stopped.",
  "本机任务已结束或服务已重启。若曾确认发送，先核对本机记录。": "Session ended or service restarted. If you confirmed submission, check local records first.",
  "网络不符，已停止。": "Wrong network. Operation stopped.",
  "操作已暂停": "Operation paused",
  "无法确认钱包或本机服务。请取消系统弹窗并核对账户状态。": "Cannot verify the wallet or local service. Cancel any system prompt and check your account.",
  "返回并检查": "Back and recheck",
  "原地址": "Original address",
  "网络": "Network",
  "转账金额": "Transfer",
  "执行费上限": "Max execution fee",
  " OKB（另计可能的 L1 费用）": " OKB (L1 fees may apply)",
  "交易序号": "Nonce",
  "操作": "Action",
  "委托、初始化、登记及领取 PQSBT": "Delegate, initialize, register and claim PQSBT",
  "新公钥哈希": "New public key hash",
  "委托": "Delegate",
  "实现": "Implementation",
  "验签": "Validator",
  "公钥库": "Key store",
  "登记": "Registry",
  "交易目标": "Destination",
  "主网升级已核实": "Mainnet upgrade verified",
  "核对结果": "Review result",
  "核对新密钥": "Review new key",
  "主网升级": "Mainnet upgrade",
  "本机签名器": "Local signer",
  "签名或预检未通过。请保留备份，并核对提交记录。": "Signing or preflight failed. Keep your backup and check the submission record.",
  "等待链上核对…": "Checking on-chain status…",
  "取消操作": "Cancel operation",
  "正在核对主网合约、余额与费用。通过后将在 Mac 打开独立签名窗口。": "Checking mainnet contracts, balance and fees. A separate Mac dialog will open if the checks pass.",
  "返回": "Back",
  "无法启动本机隔离签名器。": "Could not start the isolated local signer.",
  "无法读取本机钥匙串，请使用升级时的 Mac 和登录账户，并核对钥匙串授权。": "Cannot read Keychain. Use the same Mac and login as during the upgrade and check access permissions.",
  "无法安全读取本机备份。请保留原文件并核对权限。": "Could not read the local backup safely. Keep the original file and check permissions.",
  "请选择升级时保存的抗量子加密备份，核对所属地址和口令。": "Select your encrypted post-quantum backup from the upgrade. Verify the address and password.",
  "请切换到另一个未委托、可用普通签名且有 OKB 的代付地址。": "Select another standard wallet with OKB, no delegation and an active original key.",
  "原地址不满足退出条件。请切回此地址重新检查。": "The original wallet cannot exit now. Switch to it and check again.",
  "未确认旧签名恢复，已停止测试。": "The original key could not be verified. Test stopped.",
  "已取消本机操作。": "Local operation cancelled.",
  "链上回执、实际调用或账户权限未通过验证。请核对交易，勿重复提交。": "Receipt, call or account permissions failed verification. Check the transaction. Do not resubmit.",
  "合约版本发生变化，已停止。": "Contract version changed. Operation stopped.",
  "两个节点结果不一致，已停止。": "The two nodes disagree. Operation stopped.",
  "账户、网络、费用或交易状态发生变化，已停止。": "Account, network, fees or transaction status changed. Operation stopped.",
  "授权剩余时间不足，已停止。": "Too little authorization time remains. Operation stopped.",
  "有待处理交易或账户序号异常。": "Pending transaction or unexpected nonce.",
  "付费账户的 OKB 余额不足。": "Insufficient OKB in the gas wallet.",
  "已有操作正在进行。": "Another operation is in progress.",
  "节点读取或模拟失败，未请求 OKX 发送。": "RPC check or simulation failed. No send request was made to OKX.",
  "未能在模拟中确认退出结果，未请求 OKX 发送。": "Exit simulation could not be verified. No send request was made to OKX.",
  "节点费用超出范围。": "Network fee outside the allowed range.",
  "本机时间与区块时间不一致。": "Your Mac’s clock differs from block time.",
  "无法清除会话记录。请关闭本标签页后重开。": "Could not clear the session. Close and reopen this tab.",
  "Gas 钱包": "Gas wallet",
  "退出已核实": "Exit verified",
  "原钱包已恢复旧签名。如需测试交易，请在 OKX 插件中切回原钱包。": "Your original key can sign again. Switch back to the original account in OKX to test a transaction.",
  "结束流程": "Finish",
  "原钱包状态已变化": "Original wallet changed",
  "请重新检查钱包。核对通过前无法退出。": "Check the wallet again. You can only exit after verification.",
  "退出结果待核实": "Exit unverified",
  "请切回代付钱包核对退出状态，切勿重复发送。": "Switch to the gas wallet and check the exit status. Do not resubmit.",
  "暂不退出": "Stay protected",
  "请更换账户": "Select another account",
  "更换 Gas 钱包": "Change gas wallet",
  "Gas 钱包已连接": "Gas wallet connected",
  "原钱包将恢复旧签名，抗量子保护会关闭。\n当前钱包只负责支付退出 Gas。": "The original key will regain control and post-quantum protection will end. This wallet only pays the gas fee.",
  "可选测试会发送 0 OKB 的合约查询交易，需另付 Gas。": "The optional test sends a 0 OKB contract query and costs gas.",
  "原钱包的测试交易已成功，尚未测试代币买卖。": "The test transaction succeeded. Token trading was not tested.",
  "已有待核实交易。请先查回执，不要重复发送。": "A transaction is awaiting verification. Check its receipt before proceeding. Do not resubmit.",
  "上次提交结果不明，请先查看 OKX 交易记录并重新检查地址。": "Last submission status unknown. Review your OKX history and check the address again.",
  "已签署的退出授权可能仍有效，请等约 5 分钟再重新检查。": "Your signed exit may still be valid. Wait about five minutes before rechecking.",
  "测试原钱包交易": "Test original wallet",
  "OKX 仍连接当前账户。请在插件中切换到另一个有 OKB 的普通账户，本页会自动更新。": "OKX is still connected to this account. Switch to a different standard account with OKB. This page will update automatically.",
  "已取消连接。你仍可在插件中切换账户。": "Connection cancelled. You can still switch accounts in the extension.",
  "请先在 OKX 插件中切换账户并允许当前站点连接，再重新连接。": "Switch accounts in OKX, allow this site to connect and reconnect.",
  "请在 OKX 插件中选择另一个有 OKB 的普通账户，切换后本页会自动更新。": "Choose a different standard account with OKB in OKX. This page will update automatically.",
  "返回并刷新": "Back and refresh",
  "结果暂未核实，请查看 OKX 交易记录并核对回执，勿重复发送。": "Outcome unverified. Check OKX history and the receipt. Do not resubmit.",
  "请求未完成，请检查网络和本机服务。": "Request incomplete. Check the network and local service.",
  " 若已在 Mac 签署退出，授权可能仍在有效期内。": " If you signed an exit on your Mac, it may still be valid.",
  "交易仍待确认，请稍后核对回执。不要重复发送。": "Transaction pending. Check the receipt later. Do not resubmit.",
  "退出已核实。旧签名已恢复，抗量子所有者已清空。关闭窗口，在 OKX 切回原地址，可选「测试原钱包交易」。": "Exit verified. The old key is active and post-quantum owners have been removed. Close this dialog and switch back in OKX to test your original wallet.",
  "测试交易已上链。两个节点已确认原地址通过 OKX 成功发出合约查询。未测试代币买卖。": "Both nodes confirmed that your original address sent the contract query via OKX. Token trading was not tested.",
  "退出成功": "Exit complete",
  "插件交易成功": "OKX test succeeded",
  "确认退出抗量子模式": "Confirm exit from PQ mode",
  "OKX 原地址交易测试": "Test original wallet via OKX",
  "原私钥将重新获得控制权。如果旧私钥可能泄露，请取消。退出不保证清除 7702 委托。签名后两处节点将收到约 5 分钟内可执行的授权，即使在 OKX 取消代付也无法撤销该签名。": "The original key will regain control. Cancel if it may be compromised. The 7702 delegation may remain. Both RPC nodes will receive an exit authorization valid for about five minutes. Cancelling payment in OKX cannot revoke it.",
  "这是一笔真实主网交易，转账金额为 0 OKB，仍会扣除 Gas。只调用 PQSBT 的 hasClaimed 查询。": "This is a real mainnet transaction. It transfers 0 OKB and costs gas. It only calls hasClaimed on the PQSBT contract.",
  "正在核对两个节点的合约、签名权限和手续费…": "Checking contracts, signing permissions and fees with two nodes…",
  "支付 Gas": "Gas payer",
  "调用": "Call",
  "hasClaimed(原地址)": "hasClaimed(original address)",
  "执行费预算": "Execution budget",
  " OKB，另计可能的 L1 费用": " OKB plus possible L1 fees",
  "抗量子公钥哈希": "PQ public key hash",
  "快速升级会自动查找备份，请按 Mac 提示验证身份。手动升级请选择原文件并输入备份口令。退出无需私钥，签署后在 OKX 确认代付。": "Automatic backups are located on this Mac. Verify your identity when prompted. For manual backups, select the original file and enter its password. No original private key is needed. After signing, confirm gas payment in OKX.",
  "请核对 OKX 插件中的发送地址、目标与费用。出现额外授权或转账时请拒绝。": "Verify the sender, destination and fee in OKX. Reject any extra approvals or transfers.",
  "我仍安全持有原私钥，确认退出抗量子模式并请求另一地址代付。": "I still control the original key securely. I want to exit PQ mode and ask another address to pay gas.",
  "我确认由原地址发送这笔主网查询交易并支付 Gas。": "I authorize the original address to send this mainnet query and pay gas.",
  "在 Mac 签署退出": "Sign exit on Mac",
  "请求 OKX 发送测试交易": "Request test in OKX",
  "请按 Mac 窗口提示解锁抗量子备份并签署退出。": "Unlock the post-quantum backup and sign the exit on your Mac.",
  "正在模拟本次查询交易…": "Simulating this query transaction…",
  "等待 OKX 插件确认。只核对这一笔交易，请勿重复操作。": "Awaiting OKX approval. Review this single transaction. Do not submit again.",
  "已取消 OKX 代付。已签署的退出授权仍可能生效，请在有效期后复查原地址。": "OKX payment cancelled. The signed exit may still take effect. Recheck the original address after expiry.",
  "已取消测试交易。": "Test transaction cancelled.",
  "稍后核对": "Check later",
  "交易已提交。正在核对链上实际调用、回执及签名权限…": "Transaction submitted. Checking the actual call, receipt and signing permissions…"
});

let locale = 'zh';
const originals = new WeakMap();
const attrs = [];
export const language = () => locale;

function translated(value) {
  if (Array.isArray(value)) return value.map(translated).join('');
  return locale === 'en' && Object.hasOwn(english, value) ? english[value] : String(value);
}

// Keep the source on each text node, so changing languages never reconnects
// a wallet, replaces buttons or replays an in-flight operation.
export function setText(element, value) {
  const node = document.createTextNode(translated(value));
  originals.set(node, value);
  element.replaceChildren(node);
}

export function setupLanguages(theme) {
  const button = document.getElementById('language');
  const root = document.documentElement;
  for (const el of document.querySelectorAll('[aria-label],[title]')) {
    if (el.id === 'theme' || el === button) continue;
    for (const attr of ['title', 'aria-label']) {
      const source = el.getAttribute(attr);
      if (source && Object.hasOwn(english, source)) attrs.push([el, attr, source]);
    }
  }
  function render(next) {
    locale = next === 'en' ? 'en' : 'zh';
    const en = locale === 'en';
    root.lang = en ? 'en' : 'zh-Hans';
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.parentNode === button) continue;
      if (!originals.has(n)) {
        const s = n.data.trim();
        if (!Object.hasOwn(english, s)) continue;
        originals.set(n, [n.data.match(/^\s*/)[0], s, n.data.match(/\s*$/)[0]]);
      }
      n.data = translated(originals.get(n));
    }
    for (const [el, attr, source] of attrs) el.setAttribute(attr, translated(source));
    button.textContent = en ? '中文' : 'EN';
    button.lang = en ? 'zh-Hans' : 'en';
    button.title = en ? '切换至中文' : 'Switch to English';
    button.setAttribute('aria-label', button.title);
    document.getElementById('install').href = en ? 'https://web3.okx.com/download' : 'https://web3.okx.com/zh-hans/download';
    theme(root.dataset.mode);
  }
  let saved;
  try { saved = localStorage.getItem('onrush-language'); } catch {}
  if (location.hash === '#en') {
    saved = 'en';
    history.replaceState(null, '', location.pathname);
    try { localStorage.setItem('onrush-language', saved); } catch {}
  }
  render(saved);
  button.onclick = () => {
    render(locale === 'zh' ? 'en' : 'zh');
    try { localStorage.setItem('onrush-language', locale); } catch {}
  };
}

export const localized = translated;
