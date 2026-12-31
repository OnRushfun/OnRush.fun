// Read-only RPCs here. Only the connected OKX extension can submit the outer transaction.
import {getAddress,formatEther,numberToHex,pad,decodeFunctionResult,isAddressEqual} from 'viem';
import {inspect} from './status.js';
import {nodes,checkDeployments} from './network.js';
import {need,CAP,TIP,encode} from './upgrade.js';
import {EXIT_GAS,TEST_GAS,verifyExitData,verifySignedExit} from './exit-operation.js';
import {isolated,launchOffline} from './isolated.js';
import * as C from './config.js';
import {ABI} from './lib.js';

const event='0x49628fd1471006c1482da88028e9ce4dbb080b815c9b0344d39e5a8e6ec1419f';
export function policyRead(address){return '0x38729d14'+pad(address.toLowerCase(),{size:32}).slice(2);}
export const testCall=address=>encode('hasClaimed',[address]);
export function checkAccounts(s,payer,mode){
  if(mode==='test'){
    need(s.exited&&s.disabled===false&&s.ownerCount===0&&s.implMatches&&s.delegation==='expected','notExited');
    return;
  }
  need(mode==='exit'&&s.kind==='registered'&&s.disabled&&s.owner&&s.keyMatches&&s.implMatches&&s.bound&&
    s.ownerCount===1&&s.delegation==='expected','notActive');
  need(payer&&!isAddressEqual(s.address,payer.address)&&payer.kind==='ordinary'&&!payer.disabled&&payer.delegation==='none','payer');
}
async function readOne(mode,address,payer,rpc){
  const [chain,block]=await Promise.all([rpc('eth_chainId'),rpc('eth_getBlockByNumber',['latest',false])]);
  const at=block.number,time=Number(block.timestamp);
  need(Number(chain)===196&&Number.isSafeInteger(Number(at))&&Number(at)>79227000,'network');
  need(Number.isSafeInteger(time)&&Math.abs(Date.now()/1000-time)<90,'clock');
  const fixed=(m,p)=>m==='eth_blockNumber'?at:m==='eth_chainId'?chain:rpc(m,p);
  const [s,other]=await Promise.all([inspect(address,fixed),mode==='exit'?inspect(payer,fixed):null]);
  checkAccounts(s,other,mode);
  const [nonce,gas,balance,n,pending]=await Promise.all([
    rpc('eth_call',[{to:C.ENTRYPOINT,data:encode('getNonce',[address,0n])},at]),rpc('eth_gasPrice'),
    rpc('eth_getBalance',[payer,at]),rpc('eth_getTransactionCount',[payer,at]),rpc('eth_getTransactionCount',[payer,'pending'])
  ]);
  need(BigInt(n)===BigInt(pending)&&Number.isSafeInteger(Number(n)),'nonce');
  need(BigInt(gas)>=BigInt(block.baseFeePerGas)&&BigInt(gas)>0n,'fee');
  await checkDeployments(rpc,at);
  return {address,payer,mode,owner:s.owner,time,at,nonce:BigInt(nonce),balance:BigInt(balance),gas:BigInt(gas),payerNonce:Number(n)};
}
export async function returnQuote(mode,address,payer,readers=nodes){
  address=getAddress(address);payer=getAddress(payer);
  need(mode==='exit'?address!==payer:mode==='test'&&address===payer,'payer');
  const [a,b]=await Promise.all(readers.map(r=>readOne(mode,address,payer,r)));
  need(Math.abs(Number(a.at)-Number(b.at))<=10&&a.owner===b.owner&&a.nonce===b.nonce&&
    a.payerNonce===b.payerNonce&&a.balance===b.balance,'disagree');
  const fee=(a.gas>b.gas?a.gas:b.gas)*2n+TIP;
  need(fee<=CAP,'fee');
  const gasLimit=mode==='test'?TEST_GAS:EXIT_GAS;
  return {...a,fee,gasLimit,cost:gasLimit*fee,blocks:[a.at,b.at]};
}
export function displayQuote(q){
  return {address:q.address,payer:q.payer,mode:q.mode,chainId:196,owner:q.owner,
    target:q.mode==='exit'?C.ENTRYPOINT:C.PQSBT,nonce:String(q.nonce),
    fee:numberToHex(q.fee),gas:numberToHex(q.gasLimit),budget:formatEther(q.cost),affordable:q.balance>=q.cost,
    data:q.mode==='test'?testCall(q.address):undefined};
}
export function ensureCurrent(q,newer){
  need(q.mode===newer.mode&&q.address===newer.address&&q.payer===newer.payer&&q.payerNonce===newer.payerNonce&&
    q.owner===newer.owner&&q.nonce===newer.nonce&&q.fee>=newer.fee,'stale');
  need(newer.balance>=q.cost,'funds');
}
export function makeCall(q,authorization){
  const tx={from:q.payer,to:q.mode==='exit'?C.ENTRYPOINT:C.PQSBT,value:'0x0',chainId:'0xc4',
    data:q.mode==='exit'?authorization.data:testCall(q.address),gas:numberToHex(q.gasLimit),
    maxFeePerGas:numberToHex(q.fee),maxPriorityFeePerGas:numberToHex(TIP)};
  return {tx,mode:q.mode,address:q.address,opHash:authorization?.opHash,deadline:authorization?.deadline};
}
export function afterExitCalls(address,data){
  const call=(target,callData)=>({target,callData,allowFailure:false});
  return [call(C.ENTRYPOINT,data),call(C.EOA_POLICY,policyRead(address)),call(address,encode('getOwnerKeys')),
    call(C.ENTRYPOINT,encode('getNonce',[address,0n]))];
}
export function verifyAfterExit(rows,nonce){
  need(rows.length===4&&rows.every(r=>r.success)&&rows[1].returnData===pad('0x00',{size:32}),'postcondition');
  const owners=decodeFunctionResult({abi:ABI,functionName:'getOwnerKeys',data:rows[2].returnData});
  need(!owners.length&&BigInt(rows[3].returnData)===nonce+1n,'postcondition');
}
export async function simulateOuter(q,auth,readers=nodes){
  const call=makeCall(q,auth).tx;
  const tx={from:call.from,to:call.to,data:call.data,value:'0x0',gas:call.gas};
  await Promise.all(readers.map(async(r,i)=>{
    const at=q.blocks[i];
    const out=await r('eth_call',[tx,at]);
    if(q.mode==='test'){
      need(/^0x0{63}[01]$/.test(out),'simulation');
      return;
    }
    need(out==='0x','simulation');
    const data=encode('aggregate3',[afterExitCalls(q.address,call.data)]);
    const v=await r('eth_call',[{...tx,to:C.MULTICALL3,data,gas:numberToHex(q.gasLimit+500000n)},at]);
    verifyAfterExit(decodeFunctionResult({abi:ABI,functionName:'aggregate3',data:v}),q.nonce);
  }));
}
let active=false;
export async function prepareReturn(mode,address,payer,signal,language){
  need(!active,'busy');active=true;
  let local;
  const cancel=()=>local?.stop();
  signal.addEventListener('abort',cancel,{once:true});
  try{
    const quote=()=>returnQuote(mode,address,payer);
    const q=await quote();
    ensureCurrent(q,q);
    need(!signal.aborted,'cancelled');
    let auth;
    if(mode==='exit'){
      local=isolated(q,()=>{},launchOffline(language));
      auth=await local.authorizeExit(async()=>{
        const live=await quote();
        ensureCurrent(q,live);
        need(!signal.aborted,'cancelled');
        q.blocks=live.blocks;
        return live.time;
      });
      verifySignedExit(q,auth);
      local.stop();
    }
    need(!signal.aborted,'cancelled');
    await simulateOuter(q,auth);
    const last=await quote();
    ensureCurrent(q,last);
    need(!signal.aborted&&(!auth||auth.deadline-last.time>120),'expired');
    return makeCall(q,auth);
  }finally{local?.stop();active=false;signal.removeEventListener('abort',cancel);}
}
export function verifyPayment({mode,address,payer,hash,opHash},rc,tx){
  const target=mode==='exit'?C.ENTRYPOINT:C.PQSBT;
  need(rc.transactionHash===hash&&tx.hash===hash&&rc.status==='0x1'&&rc.blockHash===tx.blockHash&&
    [rc,tx].every(v=>v.from?.toLowerCase()===payer.toLowerCase()&&v.to?.toLowerCase()===target.toLowerCase())&&
    BigInt(tx.value)===0n&&Number(tx.chainId)===196&&[0,1,2].includes(Number(tx.type))&&!tx.authorizationList?.length,'partial');
  if(mode==='test'){
    need(isAddressEqual(address,payer)&&tx.input===testCall(address),'partial');return;
  }
  const op=verifyExitData(tx.input,address,payer,opHash);
  need(rc.logs.some(log=>log.address.toLowerCase()===C.ENTRYPOINT&&log.topics[0]===event&&
    log.topics[1]===opHash&&log.topics[2]===pad(address.toLowerCase(),{size:32})&&
    log.data.slice(0,66)===numberToHex(op.nonce,{size:32})&&log.data.slice(66,130)===numberToHex(1n,{size:32}).slice(2)),'partial');
}
export async function checkReturn(data,readers=nodes){
  const {hash,address}=data;
  const pair=await Promise.all(readers.map(async r=>{
    need(Number(await r('eth_chainId'))===196,'network');
    const rc=await r('eth_getTransactionReceipt',[hash]);
    if(!rc)return null;
    const tx=await r('eth_getTransactionByHash',[hash]);
    verifyPayment(data,rc,tx);
    const s=await inspect(address,r);
    need(s.block>=Number(rc.blockNumber)&&s.exited,'partial');
    return rc.blockHash;
  }));
  if(pair.some(v=>v===null))return {stage:'pending'};
  need(pair[0]===pair[1],'disagree');
  return {stage:'verified'};
}
