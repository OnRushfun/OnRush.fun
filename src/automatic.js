// Only the network-denied signing process uses the real Mac keychain.
import {randomBytes} from 'node:crypto';
import {execFile} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {mkdir,lstat,open} from 'node:fs/promises';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {getAddress} from 'viem';
import {newBackup,readFileJSON,unlockPQ} from './keys.js';
import {need} from './upgrade.js';

const helper=fileURLToPath(new URL('../native/ONRUSH-Keychain',import.meta.url));
const root=join(homedir(),'.onrush-upgrade');
const item=(address,owner)=>{
  need(/^0x[0-9a-f]{64}$/.test(owner),'backup');
  return getAddress(address).toLowerCase()+'/'+owner;
};
const filename=(base,id)=>join(base,'keys','pq-key-'+id.replace('/','-')+'.json');
function keychain(action,id,input,signal){
  return new Promise((resolve,reject)=>{
    const fail=()=>reject(Error('keychain'));
    try{
      const task=execFile(helper,[action,id],{
        signal,timeout:155000,encoding:'buffer',maxBuffer:1024,
        env:{ONRUSH_LANG:process.env.ONRUSH_LANG==='en'?'en':'zh',HOME:homedir(),PATH:'/usr/bin:/bin',LANG:'en_US.UTF-8'}
      },(error,stdout)=>{
        if(error||!Buffer.isBuffer(stdout)||stdout.length!==(action==='add'?0:64)){
          if(Buffer.isBuffer(stdout))stdout.fill(0);reject(Error(error?.code===5?'cancelled':'keychain'));return;
        }
        resolve(stdout);
      });
      task.stdin.on('error',fail);
      task.stdin.end(input);
    }catch{fail();}
  });
}
export function macVault(signal){
  return {
    add:(id,input)=>keychain('add',id,input,signal),
    read:id=>keychain('read',id,undefined,signal),
  };
}
async function privateDir(dir){
  try{await mkdir(dir,{mode:0o700});}catch(e){if(e.code!=='EEXIST')throw Error('storage');}
  const s=await lstat(dir);
  need(s.isDirectory()&&s.uid===process.getuid()&&(s.mode&0o077)===0,'storage');
}
async function readPrivate(path){
  const s=await lstat(path);
  need(s.isFile()&&s.uid===process.getuid()&&(s.mode&0o077)===0,'storage');
  return readFileJSON(path);
}
// The key hash determines both names. No overwrites, even if a prior run was cancelled.
export async function createAutomatic(address,vault,base=root){
  address=getAddress(address);
  await privateDir(base);
  const dir=join(base,'keys');
  await privateDir(dir);
  const bytes=randomBytes(32);
  const password=Buffer.from(bytes.toString('hex'),'ascii');
  bytes.fill(0);
  let pq;
  try{
    // Encrypt first and create the final filename atomically with O_EXCL.
    let target;
    const owner=await newBackup(hash=>{
      target=filename(base,item(address,hash));
      return target;
    },address,password.toString('ascii'));
    const folder=await open(dir,'r');
    try{await folder.sync();}finally{await folder.close();}
    // add checks the stored secret by reading it back before reporting success.
    await vault.add(item(address,owner),password);
    pq=unlockPQ(await readPrivate(target),password.toString('ascii'),address,owner);
    return pq;
  }catch(e){
    pq?.clear();
    throw Error(['keychain','cancelled','backup'].includes(e.message)?e.message:'storage');
  }finally{password.fill(0);}
}
export async function restoreAutomatic(q,vault,base=root){
  const id=item(q.address,q.owner);
  const path=filename(base,id);
  try{await lstat(path);}catch(e){
    if(e.code==='ENOENT')return null; // A legacy or manually stored backup.
    throw Error('storage');
  }
  const file=await readPrivate(path);
  need(file.keyHash===q.owner&&file.account?.toLowerCase()===q.address.toLowerCase(),'backup');
  const password=await vault.read(id);
  try{
    need(Buffer.isBuffer(password)&&password.length===64,'keychain');
    return unlockPQ(file,password.toString('ascii'),q.address,q.owner);
  }finally{password.fill(0);}
}
