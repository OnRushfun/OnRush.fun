// Offline checks on disposable identities. No RPC calls, interactive dialogs or real accounts.
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {generatePrivateKey,privateKeyToAccount} from 'viem/accounts';
import {bytesToHex} from 'viem';
import {randomBytes} from 'node:crypto';
const work=await mkdtemp(join(tmpdir(),'OnRush check '));
process.env.ONRUSH_HOME=work;
const now=()=>Math.floor(Date.now()/1000);
try{
  const net=spawnSync(process.execPath,['--permission','--allow-fs-read=*','--allow-fs-write=*','--allow-child-process','--input-type=module','-e',
    "import {restricted} from './src/platform.js';restricted();import {connect} from 'node:net';try {connect(9,'127.0.0.1').on('error',e=>process.exit(e.code==='ERR_ACCESS_DENIED'?0:1));}catch(e){process.exit(e.code==='ERR_ACCESS_DENIED'?0:1)}"],
    {timeout:8000});
  assert.equal(net.status,0,'network permission must be denied');
  await mkdir(join(work,'keys'));
  const {prepareLocal,confirmLocal,checkedQuote,signFixedUpgrade}=await import('./src/authorize.js');
  const {restoreExit,signExit,verifySignedExit,confirmExit}=await import('./src/exit-operation.js');
  const {record,ensureNoRecord}=await import('./src/execute.js');
  const {checkEnvelope}=await import('./src/upgrade.js');
  const original=generatePrivateKey(),address=privateKeyToAccount(original).address;
  const payer=privateKeyToAccount(generatePrivateKey()).address;
  const q=checkedQuote({address,nonce:0,fee:1234567n});
  const vault=new Map();
  const auto={vault:{
    add:async(id,pwd)=>{assert.ok(!vault.has(id));vault.set(id,Buffer.from(pwd));},
    read:async id=>Buffer.from(vault.get(id))
  }};
  const keys=await prepareLocal(address,async kind=>{assert.equal(kind,'temporary');return original;},()=>{},auto,true);
  const owner=keys.pq.keyHash;
  const files=await readdir(join(work,'keys'));
  assert.equal(files.length,1);
  const backup=await readFile(join(work,'keys',files[0]),'utf8');
  assert.ok(!backup.includes(original.slice(2))&&!backup.includes([...vault.values()][0].toString('ascii')));
  assert.equal(await confirmLocal(q,owner,async()=>'',true,true),false);
  assert.equal(await confirmLocal(q,owner,async(kind,text)=>{
    assert.equal(kind,'quickConfirm');assert.ok(text.includes('DPAPI')&&text.includes(address));
    return 'Upgrade and submit';
  },true,true),true);
  const {plan,raw}=await signFixedUpgrade(q,keys,now());
  const hash=await checkEnvelope(raw,plan);
  assert.ok(/^0x[0-9a-f]{64}$/i.test(hash));
  await ensureNoRecord(q);await record(plan,hash);
  await assert.rejects(ensureNoRecord(q),/locked/);
  await assert.rejects(record(plan,hash),/locked/);
  keys.pq.clear();
  const exit={address,payer,owner,fee:q.fee,nonce:1n};
  const recovered=await restoreExit(exit,async()=>assert.fail('Unexpected prompt'),auto,false);
  assert.equal(await confirmExit(exit,async()=>'',false),false);
  assert.equal(await confirmExit(exit,async()=>('退出 '+address.slice(-6)),false),true);
  verifySignedExit(exit,await signExit(exit,recovered,now()));
  recovered.clear();
  for(const secret of vault.values())secret.fill(0);
  const pass=randomBytes(24).toString('hex');
  const manual=join(work,'手动备份 test.json');
  const answers=['Use private key',original,'Create backup',pass,manual,pass];
  const portable=await prepareLocal(address,async()=>answers.shift(),()=>{},undefined,true);
  const restore=[manual,pass];
  const again=await restoreExit({...exit,owner:portable.pq.keyHash},async()=>restore.shift(),null,true);
  assert.equal(again.keyHash,portable.pq.keyHash);
  portable.pq.clear();again.clear();
  console.log('Passed offline upgrade, auto/manual backup, restore, exit, network denial, duplicate and cancellation checks.');
}finally{await rm(work,{recursive:true,force:true});}
