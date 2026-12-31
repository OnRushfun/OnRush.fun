// This module is used only in a short-lived local signer (and offline tests).
import { randomBytes,scryptSync,pbkdf2Sync,createCipheriv,createDecipheriv } from 'node:crypto';
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { decrypt } from 'ox/Keystore';
import { privateKeyToAccount } from 'viem/accounts';
import { bytesToHex,hexToBytes,isAddressEqual } from 'viem';
import * as ml from 'xlayer-pqc/ml-dsa';
import { keyHashOf } from './lib.js';
import { need } from './upgrade.js';

export async function readFileJSON(path){
  const f=await open(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
  try{
    const stat=await f.stat();
    need(stat.isFile()&&stat.size>0&&stat.size<65536,'file');
    return JSON.parse(await f.readFile('utf8'));
  }finally{await f.close();}
}
const hex=(s,n)=>typeof s==='string'&&s.length===n*2&&/^[0-9a-f]+$/i.test(s);
// Only called by the network-denied signer after an explicit native choice.
export function unlockTemporary(value,address){
  let account;
  const input=typeof value==='string'?value.trim():'';
  need(/^(?:0x)?[a-fA-F0-9]{64}$/.test(input),'key');
  try{account=privateKeyToAccount('0x'+input.slice(-64));}
  catch{throw Error('key');}
  need(isAddressEqual(account.address,address),'account');
  return account;
}
export function unlockV3(file,pass,address){
  const c=file.crypto??file.Crypto;
  need(file.version===3&&c?.cipher==='aes-128-ctr'&&hex(c.cipherparams?.iv,16)&&
    hex(c.ciphertext,32)&&hex(c.mac,32)&&pass.length>0,'keystore');
  const p=c.kdfparams;
  need(p?.dklen===32&&[16,32].some(n=>hex(p.salt,n)),'keystore');
  const salt=Buffer.from(p.salt,'hex');
  let derived;
  if(c.kdf==='scrypt'){
    need([p.n,p.r,p.p].every(Number.isSafeInteger)&&p.n>=2**12&&p.n<=2**19&&(p.n&(p.n-1))===0&&
      p.r>=1&&p.r<=8&&p.p>=1&&p.p<=8&&p.n*p.r*p.p<=2**23,'keystore');
    derived=scryptSync(pass,salt,32,{N:p.n,r:p.r,p:p.p,maxmem:768*1024*1024});
  }else{
    need(c.kdf==='pbkdf2'&&p.prf==='hmac-sha256'&&Number.isSafeInteger(p.c)&&p.c>=10000&&p.c<=2500000,'keystore');
    derived=pbkdf2Sync(pass,salt,p.c,32,'sha256');
  }
  let old;
  try{old=privateKeyToAccount(decrypt({...file,crypto:c},bytesToHex(derived)));}
  catch{throw Error('keystore');}
  finally{derived.fill(0);}
  need(isAddressEqual(old.address,address),'account');
  return old;
}
const kdf={N:2**17,r:8,p:1};
const derive=(password,salt)=>scryptSync(password,salt,32,{...kdf,maxmem:512*1024*1024});
function getPublic(seed){
  const pair=ml.keygenFromSeed(new Uint8Array(seed));
  pair.secretKey.fill(0);
  const publicKey=bytesToHex(pair.publicKey);
  return {publicKey,keyHash:keyHashOf(publicKey)};
}
// Grok-compatible AES-256-GCM backup. Only the encrypted seed is written to disk.
export async function newBackup(path,account,password){
  need(password.trim().length>=14&&password.length<1024,'passphrase');
  const salt=randomBytes(16),iv=randomBytes(12),key=derive(password,salt),seed=randomBytes(32);
  try{
    const meta=getPublic(seed);
    const c=createCipheriv('aes-256-gcm',key,iv);
    const ct=Buffer.concat([c.update(seed),c.final()]);
    const file={alg:'ML-DSA-65',account,...meta,createdAt:new Date().toISOString(),
      seedEncrypted:{kdf:'scrypt',...kdf,salt:salt.toString('hex'),iv:iv.toString('hex'),
        tag:c.getAuthTag().toString('hex'),ct:ct.toString('hex')}};
    const target=typeof path==='function'?path(meta.keyHash):path;
    const f=await open(target,'wx',0o600);
    try{await f.writeFile(JSON.stringify(file,null,2));await f.sync();}finally{await f.close();}
    return meta.keyHash;
  }finally{key.fill(0);seed.fill(0);}
}
export function unlockPQ(file,pass,address,expected){
  const e=file.seedEncrypted;
  need(file.alg==='ML-DSA-65'&&file.account&&isAddressEqual(file.account,address)&&!('seed' in file)&&
    e?.kdf==='scrypt'&&e.N===kdf.N&&e.r===8&&e.p===1&&hex(e.iv,12)&&hex(e.tag,16)&&hex(e.salt,16)&&hex(e.ct,32),'backup');
  const key=derive(pass,Buffer.from(e.salt,'hex'));
  let seed,body;
  try{
    const d=createDecipheriv('aes-256-gcm',key,Buffer.from(e.iv,'hex'));
    d.setAuthTag(Buffer.from(e.tag,'hex'));
    body=d.update(Buffer.from(e.ct,'hex'));
    seed=Buffer.concat([body,d.final()]);
    const meta=getPublic(seed);
    need(meta.publicKey===file.publicKey&&meta.keyHash===file.keyHash&&(!expected||expected===meta.keyHash),'backup');
    const pair=ml.keygenFromSeed(new Uint8Array(seed));
    return {...meta,sign:m=>bytesToHex(ml.sign(pair.secretKey,hexToBytes(m))),clear:()=>pair.secretKey.fill(0)};
  }catch{throw Error('backup');}
  finally{key.fill(0);body?.fill(0);seed?.fill(0);}
}
