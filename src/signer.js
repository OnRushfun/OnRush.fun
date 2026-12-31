// Online coordinator. The old key and PQ backup stay inside the offline signer.
import {getAddress} from 'viem';
import {review,publicReview} from './network.js';
import {execute,ensureNoRecord} from './execute.js';
import {need} from './upgrade.js';
import {isolated} from './isolated.js';
let local;
const send=m=>process.connected&&process.send(m);
let active=true;
let resume;
const abort=()=>{active=false;local?.stop();resume?.(false);};
process.on('disconnect',()=>{abort();process.exit(1);});
process.on('SIGTERM',()=>{abort();process.exit(1);});
process.on('message',m=>{
  if(m?.action==='cancel')abort();
  if(m?.action==='approve'&&resume)resume(true);
});
async function main(address){
  const quote=await review(getAddress(address));
  await ensureNoRecord(quote);
  need(quote.affordable,'funds');
  need(active,'cancelled');
  local=isolated(quote,send);
  try{
    const session=await local.prepare(process.argv[3]==='quick');
    need(active,'cancelled');
    const ready=new Promise(resolve=>{resume=resolve;});
    send({stage:'ready',keyHash:session.keyHash,quote:publicReview(quote)});
    const timeout=setTimeout(()=>resume?.(false),300000);
    const accepted=await ready;
    clearTimeout(timeout);resume=null;
    need(active&&accepted,'cancelled');
    send({stage:'confirming'});
    return await execute({quote,session,report:send,active:()=>active&&process.connected});
  }finally{local.stop();}
}
if(!process.send||!(process.argv.length===3||(process.argv.length===4&&process.argv[3]==='quick'))||process.platform!=='darwin') process.exit(1);
process.umask(0o077);
const allowed=['keychain','storage','exists','key','offline','cancelled','account','backup','keystore','file','passphrase','changed','ineligible','bound','fee','stale',
  'authorization','init','clock','funds','locked','nonce','postcondition','simulation','network','expired','disagree','rpc'];
try{
  const result=await main(process.argv[2]);
  process.send(result,()=>process.exit(0));
}catch(e){
  const error=allowed.includes(e.message)?e.message:e.code==='EEXIST'?'exists':'failed';
  process.send({stage:'failed',error},()=>process.exit(1));
}
