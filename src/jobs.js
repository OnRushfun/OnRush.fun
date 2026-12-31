import { fork } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { getAddress } from 'viem';
import { need } from './upgrade.js';
const finished=new Set(['failed','partial','uncertain','verified','cancelled']);
export function jobs(spawn=(address,quick,language)=>fork(new URL('./signer.js',import.meta.url),quick?[address,'quick']:[address],{
  execArgv:[],stdio:['ignore','ignore','ignore','ipc'],env:{PATH:'/usr/bin:/bin',HOME:process.env.HOME,ONRUSH_LANG:language==='en'?'en':'zh'},
})){
  let job;
  const workers=new Set();
  function stop(){
    for(const proc of workers)proc.kill('SIGTERM');
  }
  function start(address,quick=false,language='zh'){
    need(!job||finished.has(job.data.stage),'busy');
    const proc=spawn(getAddress(address),quick,language);
    workers.add(proc);
    const id=randomBytes(24).toString('hex');
    const entry={id,address:address.toLowerCase(),proc,data:{stage:'checking'},last:Date.now(),created:Date.now()};
    job=entry;
    const fail=()=>{
      if(finished.has(entry.data.stage))return;
      entry.data=entry.data.hash?{stage:'uncertain',hash:entry.data.hash}:{stage:'failed',error:'interrupted'};
    };
    const timer=setInterval(()=>{
      if(finished.has(entry.data.stage))return;
      const detached=Date.now()-entry.last>45000;
      if((detached&&!['sending','submitted'].includes(entry.data.stage))||Date.now()-entry.created>900000){
        fail();proc.kill('SIGTERM');
      }
    },3000);
    timer.unref();
    proc.on('message',data=>{
      if(finished.has(entry.data.stage))return;
      entry.data={...entry.data,...data};
    });
    proc.once('error',fail);
    proc.once('exit',()=>{clearInterval(timer);workers.delete(proc);fail();});
    return {id,...entry.data};
  }
  function update(action,{address,id}){
    need(job&&job.id===id&&job.address===address.toLowerCase(),'session');
    job.last=Date.now();
    const {proc,data}=job;
    if(action==='approve'){
      need(data.stage==='ready'&&proc.connected,'stage');
      data.stage='confirming';
      proc.send({action});
    }else if(action==='cancel'&&!finished.has(data.stage)){
      need(!['sending','submitted'].includes(data.stage),'stage');
      if(proc.connected)proc.send({action});
      if(data.stage!=='signing')data.stage='cancelled';
    }
    return data;
  }
  return {start,update,stop};
}
