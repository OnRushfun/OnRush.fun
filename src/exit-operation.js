// Only the current ML-DSA owner can authorize this exact self-call.
import {encodeFunctionData,parseAbi,getAddress,formatEther,decodeFunctionData,numberToHex,isAddressEqual} from 'viem';
import {restoreAutomatic} from './automatic.js';
import * as L from './lib.js';
import * as C from './config.js';
import {encode,need,CAP,TIP} from './upgrade.js';
import {readFileJSON,unlockPQ} from './keys.js';

export const EXIT_GAS=2500000n,TEST_GAS=100000n;
export const EXIT_DATA=encodeFunctionData({abi:parseAbi(['function exit()']),functionName:'exit'});
export function checkedExit(input){
  const address=getAddress(input.address),payer=getAddress(input.payer);
  need(address!==payer&&payer!=='0x'+'0'.repeat(40),'payer');
  need(typeof input.fee==='bigint'&&input.fee>TIP&&input.fee<=CAP,'fee');
  need(typeof input.nonce==='bigint'&&input.nonce>=0n&&input.nonce<2n**64n,'nonce');
  need(/^0x[0-9a-f]{64}$/.test(input.owner),'backup');
  return {address,payer,nonce:input.nonce,fee:input.fee,owner:input.owner};
}
export function exitOp(address,nonce){
  return L.buildUserOp({sender:address,nonce,calls:[{to:address,value:0n,data:EXIT_DATA}]});
}
export async function restoreExit(q,ask,automatic,en=false){
  if(automatic){
    const pq=await restoreAutomatic(q,automatic.vault,automatic.base);
    if(pq)return pq;
  }
  const file=await ask('pick',en?'Exit post-quantum mode on X Layer. Select the encrypted pq-key backup from your upgrade.\nOriginal address '+q.address+'\nNeither private key is required.':'退出 X Layer 抗量子模式 · 选择升级时保存的 pq-key 加密备份。\n原地址 '+q.address+'\n只使用这份备份，不需要原私钥或代付账户私钥。');
  const secret=await ask('secret',en?'Enter only the post-quantum backup password for '+q.address+'.':'仅输入抗量子备份文件的口令。\n'+q.address);
  return unlockPQ(await readFileJSON(file),secret,q.address,q.owner);
}
export async function confirmExit(q,ask,en=false){
  if(en){
    const token='EXIT '+q.address.slice(-6);
    const msg=['Real exit · X Layer Mainnet 196','Original address '+q.address,'Gas payer '+q.payer,
      'Current post-quantum public key hash '+q.owner,'Call handleOps at '+C.ENTRYPOINT+' to execute only exit() on your original address.',
      'Restore the old key and remove post-quantum owners. Cancel if the old key may be compromised. The 7702 delegation remains.',
      'Transfer 0 OKB. Execution budget '+formatEther(q.fee*EXIT_GAS)+' OKB plus possible L1 fees.',
      'RPC nodes receive the signed exit for simulation. It remains valid for about 5 minutes even if you cancel payment in OKX.',
      'Type “'+token+'” to sign the exit.'].join('\n');
    return (await ask('exit',msg))===token;
  }
  const token='退出 '+q.address.slice(-6);
  const msg=['真实退出 · X Layer 主网 196','原地址 '+q.address,'代付 '+q.payer,
    '当前抗量子公钥哈希 '+q.owner,'调用 '+C.ENTRYPOINT+' 的 handleOps，仅执行原地址 exit()。',
    '恢复原私钥签名并移除抗量子所有者。若旧钥匙可能已泄露，请取消。不会自动清除 7702 委托。',
    '代付转账 0 OKB，执行费预算 '+formatEther(q.fee*EXIT_GAS)+' OKB，可能另有 L1 费用。',
    '签名后将向节点模拟。退出授权有效约 5 分钟，在 OKX 取消代付也无法撤销已签授权。',
    '输入「'+token+'」确认签署退出。'].join('\n');
  return (await ask('exit',msg))===token;
}
export async function signExit(input,pq,time){
  const q=checkedExit(input);
  need(pq.keyHash===q.owner,'backup');
  need(Number.isSafeInteger(time)&&Math.abs(Date.now()/1000-time)<90,'clock');
  const op=exitOp(q.address,q.nonce),deadline=time+300;
  op.signature=await L.signUserOp(op,pq,deadline,false);
  return {opHash:L.userOpHash(op),data:encode('handleOps',[[op],q.payer]),deadline};
}
export function verifyExitData(data,address,payer,hash){
  const {functionName,args}=decodeFunctionData({abi:L.ABI,data});
  need(functionName==='handleOps'&&args[0].length===1&&isAddressEqual(args[1],payer),'mismatch');
  const op=args[0][0];
  const expected=exitOp(address,op.nonce);
  need(L.userOpHash(expected)===hash&&op.signature.length===2+3347*2&&
    encode('handleOps',[[{...expected,signature:op.signature}],payer]).toLowerCase()===data.toLowerCase(),'mismatch');
  return op;
}
export function verifySignedExit(q,result){
  const op=verifyExitData(result.data,q.address,q.payer,result.opHash);
  need(op.nonce===q.nonce&&op.signature.slice(0,66)===q.owner&&
    op.signature.slice(66,78)===numberToHex(result.deadline,{size:6}).slice(2),'stale');
}
