// Platform boundary. No secrets in command-line arguments or environment variables.
import {execFile,fork} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {lstat} from 'node:fs/promises';

const exe=fileURLToPath(new URL('../OnRush.exe',import.meta.url));
export const storage=process.env.ONRUSH_HOME;
export const envFor=(language=process.env.ONRUSH_LANG)=>{
  const env={ONRUSH_LANG:language==='en'?'en':'zh'};
  for(const key of ['SystemRoot','WINDIR','USERPROFILE','LOCALAPPDATA','TEMP','TMP','ONRUSH_HOME'])
    if(process.env[key])env[key]=process.env[key];
  if(env.SystemRoot)env.PATH=join(env.SystemRoot,'System32');
  return env;
};
export async function privateDir(dir){
  if(!storage||![storage,join(storage,'keys')].includes(dir))throw Error('storage');
  const stat=await lstat(dir);
  if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('storage');
}
export function launchOffline(language=process.env.ONRUSH_LANG){
  return fork(new URL('./offline.mjs',import.meta.url),[],{
    execArgv:['--permission','--allow-fs-read=*','--allow-fs-write=*','--allow-child-process'],
    windowsHide:true,serialization:'advanced',stdio:['ignore','ignore','ignore','ipc'],env:envFor(language)
  });
}
export function restricted(){
  if(!process.permission||process.permission.has('net')||process.permission.has('addons')||
     !process.permission.has('child')||process.versions.node!=='26.15.1')throw Error('offline');
}
function helper(action,id,input,signal,options=[]){
  restricted();
  const env=envFor();
  return new Promise((resolve,reject)=>{
    const fail=()=>reject(Error(action==='ask'?'cancelled':'keychain'));
    try{
      const child=execFile(exe,[action,env.ONRUSH_LANG,id,...options],{
        env,windowsHide:true,timeout:200000,maxBuffer:16384,encoding:'buffer',signal
      },(error,buf)=>{
        if(error||!Buffer.isBuffer(buf)||(action==='add'&&buf.length!==0)||(action==='read'&&buf.length!==64)){
          if(Buffer.isBuffer(buf))buf.fill(0);
          reject(Error(error?.code===5?'cancelled':action==='ask'?'offline':'keychain'));
        }else resolve(buf);
      });
      child.stdin.on('error',fail);
      child.stdin.end(input);
    }catch{fail();}
  });
}
export async function promptLocal(signal,kind,message,...options){
  const out=await helper('ask',kind,Buffer.from(message,'utf8'),signal,options);
  try{
    if(!out.length)throw Error('cancelled');
    return out.toString('utf8');
  }finally{out.fill(0);}
}
export function vault(signal){
  return {add:(id,input)=>helper('add',id,input,signal),read:id=>helper('read',id,undefined,signal)};
}
