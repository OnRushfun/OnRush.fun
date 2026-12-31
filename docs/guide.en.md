# OnRush · Mac user guide

[中文](guide.zh-CN.md) · [Home](../README.md) · [Security](../SECURITY.md)

**This beta can change control of a real X Layer Mainnet account.** Use a test wallet holding only a small gas allowance. Keep valuable wallets, deployment keys and treasury accounts away from this utility. It has not undergone an independent audit. OnRush provides the local software. OKX Wallet selects accounts and submits the gas payment or optional test transaction.

## Before you start

- Use your own trusted Mac with `sandbox-exec`, Apple Command Line Tools, [Node.js](https://nodejs.org/) 24.8 or later and Chrome with the [OKX extension](https://web3.okx.com/download). Windows and browser-only use are unsupported.
- Use test account A for the upgrade. It must have no delegation, pending transactions, previous registration or PQSBT claim. Set aside a separate standard, unregistered account B with OKB for the exit. B must have no delegation and must still support ordinary signing.
- A successful upgrade disables A’s original ECDSA signing permission on X Layer. Seeing the account in OKX does not establish that it can trade. The new ML-DSA-65 key is generated independently. Your original private key or seed phrase cannot restore it.
- The software checks fixed contracts and implementation snapshots against two public nodes. These checks cannot rule out contract defects, administration risk or future upgrades. A failed execution may leave a delegation in place under [EIP-7702](https://eips.ethereum.org/EIPS/eip-7702).

## Download and open

1. Use the [OnRush repository](https://github.com/OnRushfun/OnRush.fun/releases). Download the macOS ZIP and `SHA256SUMS` into the same folder. In Terminal, run `shasum -a 256 -c SHA256SUMS` from that folder and confirm the file says `OK`. This detects changes relative to the checksum. It cannot authenticate a compromised release page.
2. Extract to a new local folder outside cloud sync. Double-click `Start OnRush.command`. The launcher compiles a Keychain helper locally and installs dependencies pinned by the lockfile with npm install scripts disabled. This is a source distribution without Apple Developer ID signing or notarization. If macOS blocks execution, stop and verify the source. Do not disable Gatekeeper.
3. Keep Terminal open. Check that the address in Chrome is `http://127.0.0.1:4177/`. If the port is occupied, the launcher stops. Close the previous instance you started after any operation is settled. Press Control+C in its terminal to stop it.
4. Click **EN** or **中文** at the top right. The page saves the choice locally. This does not switch accounts or resubmit a transaction. Select **Try a simulation** and **Start simulation** for a read-only rehearsal with a temporary address and two public nodes. A real upgrade never exits automatically.

## Upgrade and back up

1. Connect account A and switch to X Layer Mainnet, chain ID 196. The tool checks registration, nonce, balance, fees and contracts. It supports first upgrades only.
2. Choose **Upgrade wallet** for automatic backup or **Manual backup / Keystore V3** for a portable backup. Use a private key only in the separate masked Mac signer dialog you initiated. The local signer handles the credential. Never put it in the browser or send it to anyone. Never enter a seed phrase.
3. Automatic backup stores an encrypted file in `~/.onrush-upgrade/keys/` and a separate random password in Mac Keychain under `ONRUSH X Layer 196 · 自动备份`. Both are checked before signing. You need both, on the same Mac and login, to exit automatically. Do not assume cloud recovery. A cancelled upgrade may leave a backup. Keep it until you have verified the result.
4. For a manual backup, the signer accepts A’s temporary private key or its Ethereum V3 Keystore and file password. Save the new encrypted file separately with a distinct password of at least 14 characters. Reopen it as prompted. Keep two offline copies and store the password separately.
5. Check A’s address, new public key hash, delegation, destination and fee in the final Mac prompt. The transfer is 0 OKB plus gas and possible L1 fees. Confirm only if everything matches. The tool checks the signed envelope, simulates on both nodes and attempts one broadcast.
6. Wait for **Upgrade complete**. A transaction hash alone does not establish success. If uncertain, keep the backups and inspect the receipt, delegation and account permissions. Never delete a local submission record in `~/.onrush-upgrade/` to force a retry.

## Exit and test

1. Keep A selected and click **Connect gas wallet**. Switch to B in OKX in the same tab. Check the original address A and gas payer B. Choose **Exit PQ mode**.
2. Confirm only if the original key remains secure. Exit restores its control. Unlock the matching backup on the original Mac or use your manual file and password. Neither A’s nor B’s original private key is required for exit.
3. Review both addresses, the EntryPoint and fee. Type the requested exit text in the Mac dialog. Two public nodes then receive a signed exit for simulation. **Anyone holding this authorization can submit the same exit for about five minutes. Cancelling gas payment in OKX does not revoke it.**
4. In OKX check that B sends 0 OKB to the specified EntryPoint and pays gas. Reject extra approvals or transfers. If the result is uncertain, wait for expiry, check the receipt and verify A’s state. Do not resubmit.
5. After **Exit complete**, the original signing key is active again. Delegation, registry entries and PQSBT may remain. The account no longer has active post-quantum protection. A prior registration can prevent a second upgrade with this release.
6. Optionally switch back to A and choose **Test original wallet**. This sends a real 0 OKB mainnet transaction calling `hasClaimed(A)` on the PQSBT contract. A pays gas. Success only confirms that specific contract call. Token trading and launchpad access are separate checks.
