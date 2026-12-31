// This module never handles network operations. No generic digest/transaction input.
import {getAddress,formatEther} from 'viem';
import {newBackup,readFileJSON,unlockPQ,unlockTemporary,unlockV3} from './keys.js';
import {need,buildUpgrade,checkEnvelope,GAS,CAP,TIP} from './upgrade.js';
import {createAutomatic} from './automatic.js';
import * as C from './config.js';

function validPassword(value,oldPass){
  return value.trim().length>=14&&value.length<1024&&value!==oldPass&&
    !/^(?:0x)?[a-f0-9]{64}$/i.test(value.trim());
}
export async function prepareLocal(address,ask,stage,automatic,en=false){
  address=getAddress(address);
  stage('unlock');
  const temporary=en?'Use private key':'临时使用私钥';
  const source=automatic?temporary:await ask('source',en?'X Layer Mainnet · '+address+'\nContinue only if you requested an upgrade. Use a test account with no other assets. Never enter a seed phrase.':'X Layer 主网 · '+address+'\n仅在你主动发起升级时继续。使用无其他资产的独立测试账户。请勿输入助记词。');
  let signer,oldPass;
  if(source===temporary){
    signer=unlockTemporary(await ask('temporary',en?
      'EVM private key for this address only (64 hex digits)\n'+address+
      '\nONRUSH local signer. Never enter a seed phrase. The key is used for this operation only. Checking the address does not sign or submit a transaction.':
      '仅限当前地址的 EVM 私钥（64 位十六进制）\n'+address+
      '\n此独立窗口由 ONRUSH 本机签名器打开，不能使用助记词。仅在本次进程内使用，不保存原私钥。核对地址不会签名或发送交易。'),address);
  }else{
    need(source==='Keystore V3','cancelled');
    const path=await ask('pick',en?'Select the encrypted Ethereum V3 Keystore for '+address+'.':'选择与 OKX 地址 '+address+' 一致的以太坊 V3 加密 Keystore。');
    const file=await readFileJSON(path);
    need(file.version===3&&(file.crypto??file.Crypto)?.cipher==='aes-128-ctr','keystore');
    oldPass=await ask('secret',en?'Unlock the V3 file locally with its password.\n'+address:'本机解锁 V3 文件。仅输入该文件口令。\n'+address);
    signer=unlockV3(file,oldPass,address);
  }
  stage('backup');
  if(automatic){
    const pq=await createAutomatic(address,automatic.vault,automatic.base);
    return {signer,pq};
  }
  const mode=await ask('mode',en?'Address verified. Upgrading disables your original key on X Layer. Further operations need the new key and a gas payer.\n'+address+'\nYour OKX seed phrase cannot restore this new key. Keep two offline backups.':'原地址已核对。升级会关闭 X Layer 旧签名。操作此地址需要新密钥及代付工具。\n'+address+
    '\n新密钥与 OKX 助记词无关，请妥善保存两份离线备份。');
  let keyHash,path;
  if(mode===(en?'Create backup':'创建加密备份')){
    const secret=await ask('secret',en?'Choose a separate password of at least 14 characters for your post-quantum backup. Never use a private key or seed phrase.':'为新抗量子密钥设置独立强口令，至少 14 个字符。请勿使用钱包私钥或助记词。');
    need(validPassword(secret,oldPass),'passphrase');
    path=await ask('save',en?'Save to a secure folder with syncing disabled. Existing files will not be overwritten.':'保存新密钥到非同步的安全位置。不会覆盖旧文件。','pq-key-'+address.slice(2,10)+'.json');
    keyHash=await newBackup(path,address,secret);
  }else{
    need(mode===(en?'Restore backup':'使用已有备份'),'cancelled');
    path=await ask('pick',en?'Choose the encrypted post-quantum backup for this address.':'选择与此地址绑定的 Grok 加密抗量子备份。');
  }
  const pwd=await ask('secret',en?(keyHash?'Re-enter your new password to verify that the saved backup opens.':'Enter the separate password for your post-quantum backup.'):keyHash?'再次输入新口令，重新打开刚保存的文件，验证能否恢复。':'请输入抗量子备份文件的独立口令。');
  need(validPassword(pwd,oldPass),'passphrase');
  const pq=unlockPQ(await readFileJSON(path),pwd,address,keyHash);
  return {signer,pq};
}
export function checkedQuote({address,fee,nonce}){
  need(Number.isSafeInteger(nonce)&&nonce>=0&&nonce<Number.MAX_SAFE_INTEGER,'nonce');
  need(typeof fee==='bigint'&&fee>TIP&&fee<=CAP,'fee');
  return {address:getAddress(address),fee,nonce,cost:fee*GAS};
}
export async function confirmLocal(quote,keyHash,ask,quick=false,en=false){
  if(en){
    const token='UPGRADE '+quote.address.slice(-6);
    const msg=['Real mainnet transaction · Your original seed phrase cannot restore the new key.',
      quote.address,'X Layer 196 · nonce '+quote.nonce,
      'Delegate '+C.DELEGATE,'Destination '+C.MULTICALL3,'New public key hash '+keyHash,
      'Disable the old key, register and claim PQSBT. Transfer 0 OKB. Max execution fee '+formatEther(quote.cost)+' OKB plus possible L1 fees.',
      'Two nodes will simulate initialization and registration before one submission attempt. Delegation may remain if execution fails.',
      quick?'Encrypted backup verified. The password is in Mac Keychain. Losing either may prevent exit.':'Type “'+token+'” to sign and submit.'].join('\n');
    if(quick)return (await ask('quickConfirm',msg))==='Upgrade and submit';
    return (await ask('confirm',msg))===token;
  }
  const token='升级 '+quote.address.slice(-6);
  const msg=['真实主网交易 · 新密钥无法通过原助记词恢复',
    quote.address,'X Layer 196 · nonce '+quote.nonce,
    '委托 '+C.DELEGATE,'目标 '+C.MULTICALL3,'新公钥哈希 '+keyHash,
    '停用旧签名、登记并领取 PQSBT。转账 0 OKB。执行费上限 '+formatEther(quote.cost)+' OKB，可能另有 L1 费用。',
    '确认后先向两个节点模拟初始化及登记，再尝试提交一笔主网交易。即使执行失败，委托也可能保留。',
    quick?'本机加密备份已验证。口令由 Mac 钥匙串保管。丢失其中一项可能无法退出。':'输入「'+token+'」确认签名并发送。'].join('\n');
  if(quick)return (await ask('quickConfirm',msg))==='确认升级并提交';
  return (await ask('confirm',msg))===token;
}
export async function signFixedUpgrade(quote,keys,time){
  need(Number.isSafeInteger(time)&&Math.abs(Date.now()/1000-time)<90,'clock');
  const {address,nonce,fee}=checkedQuote(quote);
  const plan=await buildUpgrade({address,nonce,fee,deadline:time+600,pq:keys.pq,signer:keys.signer});
  const raw=await keys.signer.signTransaction(plan.tx);
  await checkEnvelope(raw,plan);
  return {plan,raw};
}
