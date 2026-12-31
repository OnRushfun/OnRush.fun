import {checkEnvelope,need,GAS} from './upgrade.js';
import {review,dryRun,confirmResult} from './network.js';
import {RPC_URL,CHAIN_ID,MULTICALL3,DELEGATE} from './config.js';
import {open,mkdir,lstat} from 'node:fs/promises';
import {homedir} from 'node:os';
import {join} from 'node:path';

// No RPC relay is exposed on HTTP. The coordinator submits only the sealed, verified transaction once.
async function broadcast(raw,expected){
  const r=await fetch(RPC_URL,{method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),
    headers:{'content-type':'application/json'},
    body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_sendRawTransaction',params:[raw]})});
  const obj=await r.json();
  need(r.ok&&obj.id===1&&!obj.error&&obj.result===expected,'uncertain');
}
export async function ensureNoRecord(quote,base=join(homedir(),'.onrush-upgrade')){
  const file=join(base,quote.address.toLowerCase()+'-'+quote.nonce+'.json');
  try{await lstat(file);}catch(e){if(e.code==='ENOENT')return;throw Error('locked');}
  throw Error('locked');
}
export async function record(plan,hash,base=join(homedir(),'.onrush-upgrade')){
  await mkdir(base,{recursive:true,mode:0o700});
  const dir=await lstat(base);
  need(dir.isDirectory()&&dir.uid===process.getuid()&&(dir.mode&0o077)===0,'locked');
  const key=plan.sender.toLowerCase()+'-'+plan.tx.nonce;
  const file=await open(join(base,key+'.json'),'wx',0o600).catch(()=>{throw Error('locked');});
  try{
    await file.writeFile(JSON.stringify({chainId:196,address:plan.sender,hash,opHash:plan.opHash,
      keyHash:plan.keyHash,nonce:plan.tx.nonce,time:new Date().toISOString()}));
    await file.sync();
  }finally{await file.close();}
}
export function stillValid(quote,current,deadline){
  need(quote.address===current.address&&quote.nonce===current.nonce&&quote.fee>=current.fee&&
    current.balance>=quote.cost&&current.affordable,'stale');
  if(deadline)need(deadline-current.time>=180,'expired');
}
// The browser requests the fixed operation. A separate Mac confirmation is required before signing.
export async function execute({quote,session,report,active},io={review,dryRun,broadcast,record,confirmResult}){
  need(active()&&quote.affordable&&quote.address===session.address,'account');
  const before=await io.review(quote.address,session.keyHash);
  stillValid(quote,before);
  need(active()&&await session.approve()&&active(),'cancelled');
  report({stage:'signing'});
  const live=await io.review(quote.address,session.keyHash);
  stillValid(quote,live);
  need(active(),'cancelled');
  const {plan,raw}=await session.sign(live.time);
  need(active(),'cancelled');
  const {tx}=plan;
  need(plan.sender===quote.address&&plan.keyHash===session.keyHash&&plan.deadline===live.time+600&&
    tx.to===MULTICALL3&&tx.chainId===CHAIN_ID&&tx.nonce===quote.nonce&&tx.value===0n&&tx.gas===GAS&&
    tx.maxFeePerGas===quote.fee&&tx.authorizationList.length===1&&
    tx.authorizationList[0].address.toLowerCase()===DELEGATE&&tx.authorizationList[0].chainId===CHAIN_ID&&
    tx.authorizationList[0].nonce===quote.nonce+1,'envelope');
  const hash=await checkEnvelope(raw,plan);
  await io.dryRun(plan,live.blocks);
  const after=await io.review(plan.sender,plan.keyHash);
  stillValid(quote,after,plan.deadline);
  need(active(),'cancelled');
  await io.record(plan,hash);
  need(active(),'locked');
  report({stage:'sending',hash});
  try{
    await io.broadcast(raw,hash);
    report({stage:'submitted',hash});
    const until=Date.now()+90000;
    do{
      const result=await io.confirmResult(plan,hash);
      if(result==='verified')return {stage:'verified',hash};
      await new Promise(done=>setTimeout(done,3500));
    }while(Date.now()<until);
  }catch(e){return {stage:e.message==='partial'?'partial':'uncertain',hash};}
  return {stage:'uncertain',hash};
}
