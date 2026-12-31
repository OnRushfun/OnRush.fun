// Short-lived macOS signing process. Parent launches it with network access denied.
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import {prepareLocal,confirmLocal,checkedQuote,signFixedUpgrade} from './authorize.js';
import {macVault} from './automatic.js';
import {need} from './upgrade.js';
import {checkedExit,restoreExit,confirmExit,signExit} from './exit-operation.js';
if(!process.send||process.argv.length!==2||process.platform!=='darwin') process.exit(1);
process.umask(0o077);
const en=process.env.ONRUSH_LANG==='en';
const dialog=fileURLToPath(new URL(en?'./prompt-en.applescript':'./prompt.applescript',import.meta.url));
const run=promisify(execFile);
const controller=new AbortController();
async function ask(kind,message,...options){
  try{
    const {stdout}=await run('/usr/bin/osascript',[dialog,kind,message,...options],
      {signal:controller.signal,timeout:200000,maxBuffer:16384,env:{HOME:process.env.HOME,PATH:'/usr/bin:/bin',LANG:'en_US.UTF-8'}});
    const reply=stdout.replace(/\r?\n$/,'');
    need(reply.length>0&&reply!=='missing value','cancelled');
    return reply;
  }catch{throw Error('cancelled');}
}
function abort(){controller.abort();process.exit(1);}
process.on('disconnect',abort);
process.on('SIGTERM',abort);
const tell=data=>new Promise((ok,fail)=>process.send(data,error=>error?fail(Error('cancelled')):ok()));
let next;
process.on('message',m=>{
  if(!next||m?.action==='cancel')abort();
  const resolve=next;next=null;resolve(m);
});
async function waitFor(action,out){
  const reply=new Promise(resolve=>{next=resolve;});
  const timer=setTimeout(abort,300000);
  await tell(out);
  const m=await reply;
  clearTimeout(timer);
  need(m?.action===action,'cancelled');
  return m;
}
async function runOnce(){
  const automatic={vault:macVault(controller.signal)};
  const initial=await waitFor('prepare',{stage:'boot'});
  if(initial.mode==='exit'){
    const q=checkedExit(initial);
    const pq=await restoreExit(q,ask,automatic,en);
    try{
      await waitFor('confirm',{stage:'ready',keyHash:pq.keyHash});
      need(await confirmExit(q,ask,en),'cancelled');
      const {time}=await waitFor('sign',{stage:'confirmed'});
      const authorization=await signExit(q,pq,time);
      await tell({stage:'sealed',authorization});
    }finally{pq.clear();}
    return;
  }
  const quick=initial.mode==='quick';
  need(initial.mode===undefined||quick,'cancelled');
  const quote=checkedQuote(initial);
  const keys=await prepareLocal(quote.address,ask,stage=>process.send({stage}),quick?automatic:undefined,en);
  try{
    const {keyHash}=keys.pq;
    await waitFor('confirm',{stage:'ready',keyHash});
    need(await confirmLocal(quote,keyHash,ask,quick,en),'cancelled');
    const {time}=await waitFor('sign',{stage:'confirmed'});
    const result=await signFixedUpgrade(quote,keys,time);
    await tell({stage:'sealed',...result});
  }finally{keys.pq.clear();}
}
try{await runOnce();process.exit(0);}
catch(e){
  const allowed=['cancelled','keychain','storage','account','backup','keystore','key','file','passphrase','fee','authorization','init','clock','nonce'];
  const error=allowed.includes(e.message)?e.message:e.code==='EEXIST'?'exists':'failed';
  await tell({stage:'failed',error});process.exit(1);
}
