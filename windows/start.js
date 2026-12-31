// This module runs in the launcher process and never receives key material.
import {app,listenLocal} from './server.js';
import {execFile} from 'node:child_process';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {once} from 'node:events';
import {launchOffline,privateDir,storage} from './src/platform.js';

async function openChrome(url){
  const bases=[process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA].filter(Boolean);
  for(const folder of ['Google/Chrome/Application/chrome.exe','Microsoft/Edge/Application/msedge.exe']){
    const browser=bases.map(base=>join(base,folder)).find(existsSync);
    if(!browser)continue;
    const child=execFile(browser,[url],{windowsHide:false},()=>{});
    child.unref();
    return;
  }
  console.log('Open the address above in Chrome with OKX Wallet. 请在安装了 OKX 钱包的 Chrome 中打开上方地址。');
}
async function smoke(server,url){
  try{
    for(const name of ['','i18n.js','flow.js','return.js','app.js','art.js','ui.css','mark.svg','logo.svg']){
      const r=await fetch(url+name);
      if(!r.ok||!(await r.text()).length)throw Error('asset');
    }
    if((await fetch(url+'../OnRush.exe')).status!==404)throw Error('static allowlist');
    const test=await fetch(url+'api/quick',{method:'POST',headers:{origin:new URL(url).origin,
       'content-type':'application/json','x-onrush':'local'},
       body:JSON.stringify({address:'0x'+'11'.repeat(20),privateKey:'forbidden'})});
    if(test.status!==400)throw Error('web fields');
    for(const lang of ['en','zh']){
      const child=launchOffline(lang);
      const timer=setTimeout(()=>child.kill(),12000);
      try{
        const boot=await Promise.race([once(child,'message'),once(child,'exit').then(()=>{throw Error('signer boot');})]);
        if(boot[0].stage!=='boot')throw Error('signer handshake');
        const ended=once(child,'exit');
        child.send({action:'cancel'});
        if((await ended)[0]!==1)throw Error('signer cancellation');
      }finally{clearTimeout(timer);if(child.exitCode===null)child.kill();}
    }
    console.log('Loopback, browser input rejection and restricted signer handshakes passed.');
  }finally{server.close();server.closeAllConnections();}
}
async function main(){
  const check=process.argv[2]==='--check';
  if(process.platform!=='win32'||process.versions.node!=='26.15.1'||(!check&&process.argv[2]!=='--open'))throw Error('platform');
  await privateDir(storage);
  const server=app();
  const url=await new Promise((resolve,reject)=>{
    server.once('error',reject);
    listenLocal(server,check?0:4177,resolve);
  });
  if(check)return smoke(server,url);
  console.log('OnRush · X Layer 196    '+url);
  console.log('Keep this window open. Ctrl+C stops OnRush.  请保留此窗口。按 Ctrl+C 停止。');
  await openChrome(url);
}
main().catch(e=>{
  if(process.argv[2]==='--check')console.error(e.message);
  else console.error('Cannot start. Check port 4177 and extract to a local folder. 启动失败，请检查端口 4177 与解压目录。');
  process.exitCode=1;
});
