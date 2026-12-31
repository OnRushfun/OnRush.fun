import { keccak256, pad, formatEther, encodeFunctionData, parseAbi, zeroAddress } from 'viem';
import { inspect, codeHashes, registryImpl, slot } from './status.js';
import * as C from './config.js';
import { encode, GAS, CAP, TIP, need, verifyUpgrade, callParams, receiptMatches } from './upgrade.js';


const policyImpl='0x5fd3cbf0c72086da6987dbb65480ea2e39198021';
const pins=new Map([...codeHashes,
  [C.PQSBT,'0xf022f54d443d8a4fc28f1b8ffe6894f26de2b0040bf5f83f5ed9619d5acbe2bf'],
  [C.VALIDATOR,'0x50c295184f5a33ac650089f14a310d7642f8d975dcdf1030cac3581e10ca32bd'],
  [C.EOA_POLICY,'0xcdfbd79f3a1abae475101e19e2ce48bfc5bfbc32e31684a5aee54c76e3bdf5c6'],
  [policyImpl,'0x84f34d090df2fc730e986a3929b2579114269ff7b3b5bd711d4962135683e6d8'],
  [C.ENTRYPOINT,'0x8db5ff695839d655407cc8490bb7a5d82337a86a6b39c3f0258aa6c3b582fc58'],
  [C.MULTICALL3,'0xd5c15df687b16f2ff992fc8d767b4216323184a2bbc6ee2f9c398c318e770891'],
]);
const endpoints=[C.RPC_URL,'https://xlayerrpc.okx.com'];
const allowed=new Set(['eth_chainId','eth_getBlockByNumber','eth_blockNumber','eth_gasPrice','eth_getBalance',
  'eth_getCode','eth_getStorageAt','eth_call','eth_getTransactionCount','eth_getTransactionReceipt','eth_getTransactionByHash']);
export function node(i){
  return async(method,params=[])=>{
    need(allowed.has(method),'method');
    const read=()=>fetch(endpoints[i],{method:'POST',headers:{'content-type':'application/json'},
      redirect:'error',signal:AbortSignal.timeout(14000),
      body:JSON.stringify({method,params,id:1,jsonrpc:'2.0'})});
    // Only repeat a failed connection on public reads. Never replay signed inputs.
    const r=await read().catch(async e=>{
      if(method==='eth_call'&&params[0]?.from)throw e;
      await new Promise(done=>setTimeout(done,450));
      return read();
    });
    need(r.ok,'rpc');
    const j=await r.json();
    need(!j.error&&j.id===1&&(j.result!=null||method==='eth_getTransactionReceipt'),method==='eth_call'?'simulation':'rpc');
    return j.result;
  };
}
export const nodes=[node(0),node(1)];
async function snapshot(address,rpc,keyHash){
  const [chain,b]=await Promise.all([rpc('eth_chainId'),rpc('eth_getBlockByNumber',['latest',false])]);
  const at=b.number;
  need(Number(chain)===196&&Number.isSafeInteger(Number(at))&&Number(at)>79227000,'network');
  need(Math.abs(Date.now()/1000-Number(b.timestamp))<90,'clock');
  const fixed=(m,p)=>m==='eth_blockNumber'?at:m==='eth_chainId'?chain:rpc(m,p);
  const call=(to,data)=>rpc('eth_call',[{to,data},at]);
  const [state,n,pending,balance,gas,entry]=await Promise.all([
    inspect(address,fixed),rpc('eth_getTransactionCount',[address,at]),rpc('eth_getTransactionCount',[address,'pending']),
    rpc('eth_getBalance',[address,at]),rpc('eth_gasPrice'),call(C.ENTRYPOINT,encode('getNonce',[address,0n])),
  ]);
  need(state.kind==='ordinary'&&BigInt(entry)===0n,'ineligible');
  need(Number.isSafeInteger(Number(n))&&BigInt(n)===BigInt(pending),'nonce');
  if(keyHash){
    const data=encodeFunctionData({abi:parseAbi(['function accountOf(bytes32) view returns (address)']),functionName:'accountOf',args:[keyHash]});
    need(await call(C.REGISTRY,data)===pad(zeroAddress,{size:32}),'bound');
  }
  await checkDeployments(rpc,at);
  const price=BigInt(gas);
  need(price>=BigInt(b.baseFeePerGas)&&price>0n&&price*2n+TIP<=CAP,'fee');
  return {at,block:Number(at),time:Number(b.timestamp),address:state.address,nonce:Number(n),balance:BigInt(balance),price};
}
export async function review(address,keyHash,readers=nodes){
  const [a,b]=await Promise.all(readers.map(r=>snapshot(address,r,keyHash)));
  need(a.address===b.address&&a.nonce===b.nonce&&a.balance===b.balance&&Math.abs(a.block-b.block)<=10,'disagree');
  const fee=(a.price>b.price?a.price:b.price)*2n+TIP;
  return {...a,fee,cost:fee*GAS,affordable:a.balance>=fee*GAS,blocks:[a.at,b.at]};
}
export function publicReview(plan){
  return {chainId:C.CHAIN_ID,address:plan.address,nonce:plan.nonce,block:plan.block,
    maxGas:formatEther(plan.cost),balance:formatEther(plan.balance),affordable:plan.affordable,
    delegate:C.DELEGATE,implementation:C.IMPL,validator:C.VALIDATOR,registry:C.REGISTRY,
    keystore:C.KEYSTORE,entry:C.ENTRYPOINT,pqsbt:C.PQSBT,target:C.MULTICALL3};
}
export async function dryRun(plan,blocks,readers=nodes){
  await Promise.all(readers.map(async(r,i)=>{
    // The public RPC receives the initialization and operation signatures only after approval.
    // Keep the 7702 delegation signature local until the signed transaction is broadcast.
    const tx=callParams(plan);
    delete tx.type;delete tx.authorizationList;
    const overrides={[plan.sender]:{code:'0xef0100'+C.DELEGATE.slice(2)}};
    const out=await r('eth_call',[tx,blocks[i],overrides]);
    verifyUpgrade(out,plan.keyHash);
  }));
}
export async function confirmResult(plan,hash,readers=nodes){
  const receipts=await Promise.all(readers.map(r=>r('eth_getTransactionReceipt',[hash])));
  if(receipts.some(r=>!r))return 'pending';
  need(receipts[0].blockHash===receipts[1].blockHash&&receipts.every(r=>receiptMatches(r,plan,hash)),'partial');
  const states=await Promise.all(readers.map(r=>inspect(plan.sender,r)));
  need(states.every(s=>s.kind==='registered'&&s.owner===plan.keyHash&&s.claimed&&s.block>=Number(receipts[0].blockNumber)),'partial');
  return 'verified';
}

export async function checkDeployments(rpc,at){
  const call=(to,data)=>rpc('eth_call',[{to,data},at]);
  for(const [proxy,impl] of [[C.DELEGATE,C.IMPL],[C.REGISTRY,registryImpl],[C.EOA_POLICY,policyImpl]])
    need((await rpc('eth_getStorageAt',[proxy,slot,at])).toLowerCase()===pad(impl,{size:32}),'changed');
  need((await call(C.DELEGATE,encode('implementation'))).toLowerCase()===pad(C.IMPL,{size:32}),'changed');
  const pairs=[...pins];
  for(let i=0;i<pairs.length;i+=4)
    await Promise.all(pairs.slice(i,i+4).map(async([a,h])=>need(keccak256(await rpc('eth_getCode',[a,at]))===h,'changed')));
}
