import {fork} from 'node:child_process';
import {need} from './upgrade.js';

// Never fall back to a network-enabled process if the macOS sandbox is unavailable.
export function launchOffline(language=process.env.ONRUSH_LANG){
  return fork(new URL('./offline.js',import.meta.url),[],{
    execPath:'/usr/bin/sandbox-exec',
    execArgv:['-p','(version 1) (allow default) (deny network*)',process.execPath],
    serialization:'advanced',stdio:['ignore','ignore','ignore','ipc'],
    env:{ONRUSH_LANG:language==='en'?'en':'zh',HOME:process.env.HOME,PATH:'/usr/bin:/bin',LANG:'en_US.UTF-8'}
  });
}
export function isolated(quote,report,child=launchOffline()){
  let pending,closed=false;
  function fail(error='offline'){
    closed=true;
    if(pending){pending.reject(Error(error));pending=undefined;}
  }
  child.once('error',()=>fail());
  child.once('exit',()=>fail());
  child.on('message',data=>{
    if(closed||!pending)return;
    if(data.stage==='failed'){fail(data.error);return;}
    if(pending.stage==='ready'&&['unlock','backup'].includes(data.stage)){
      report({stage:data.stage});return;
    }
    if(data.stage!==pending.stage){fail();return;}
    const waiter=pending;
    pending=undefined;
    waiter.resolve(data);
  });
  function wait(stage,msg){
    need(!closed&&!pending&&child.connected,'offline');
    return new Promise((resolve,reject)=>{
      pending={stage,resolve,reject};
      if(msg)child.send(msg,err=>{if(err)fail();});
    });
  }
  return {
    async authorizeExit(beforeSigning){
      await wait('boot');
      const {address,payer,fee,nonce,owner}=quote;
      const {keyHash}=await wait('ready',{action:'prepare',mode:'exit',address,payer,fee,nonce,owner});
      need(keyHash===owner,'backup');
      await wait('confirmed',{action:'confirm'});
      const time=await beforeSigning();
      const {authorization}=await wait('sealed',{action:'sign',time});
      return authorization;
    },
    async prepare(quick=false){
      await wait('boot');
      const {address,fee,nonce}=quote;
      const {keyHash}=await wait('ready',{action:'prepare',address,fee,nonce,...(quick?{mode:'quick'}:{})});
      need(/^0x[0-9a-f]{64}$/i.test(keyHash),'backup');
      return {
        address,keyHash,
        async approve(){await wait('confirmed',{action:'confirm'});return true;},
        async sign(time){
          const {plan,raw}=await wait('sealed',{action:'sign',time});
          return {plan,raw};
        }
      };
    },
    stop(){
      fail('cancelled');
      if(child.exitCode===null&&!child.killed)child.kill('SIGTERM');
    }
  };
}
