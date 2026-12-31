// Disposable test only. No wallet input and no broadcast API.
import {privateKeyToAccount,generatePrivateKey} from 'viem/accounts';
import {numberToHex,parseEther,bytesToHex,hexToBytes,encodeFunctionData,decodeFunctionData,decodeFunctionResult,parseAbi} from 'viem';
import {randomBytes} from 'node:crypto';
import * as ml from 'xlayer-pqc/ml-dsa';
import * as L from './lib.js';
import * as C from './config.js';
import {nodes} from './network.js';
import {buildUpgrade,callParams,encode,need} from './upgrade.js';
import {inspect} from './status.js';
import {signExit,verifySignedExit} from './exit-operation.js';
import {afterExitCalls,verifyAfterExit} from './return.js';

const abi=parseAbi(['function exit()','function balanceOf(address) view returns (uint256)']);
export function checkRoundtrip(out,hash){
  const rows=decodeFunctionResult({abi:L.ABI,functionName:'aggregate3',data:out});
  need(rows.length===16&&rows.every(r=>r.success),'simulation');
  function state(i){
    const read=(n,j)=>decodeFunctionResult({abi:L.ABI,functionName:n,data:rows[i+j].returnData});
    const owners=read('getOwnerKeys',5);
    const flag=BigInt(rows[i+1].returnData);
    need(flag===0n||flag===1n,'simulation');
    need(!owners.length||(owners.length===1&&owners[0]===hash),'postcondition');
    return {registered:read('registeredAccounts',0),disabled:flag===1n,claimed:read('hasClaimed',2),
      nonce:Number(read('getNonce',3)),balance:Number(BigInt(rows[i+4].returnData)),owners:owners.length};
  }
  verifyAfterExit([rows[9],rows[11],rows[15],rows[13]],1n);
  const upgraded=state(3),exited=state(10);
  need(upgraded.registered&&upgraded.disabled&&upgraded.claimed&&upgraded.nonce===1&&upgraded.balance===1&&upgraded.owners===1,'postcondition');
  need(!exited.disabled&&exited.nonce===2&&exited.owners===0,'postcondition');
  return {upgraded,exited};
}
export async function demo(){
  const signer=privateKeyToAccount(generatePrivateKey()),address=signer.address;
  const beneficiary=privateKeyToAccount(generatePrivateKey()).address;
  const heads=await Promise.all(nodes.map(async rpc=>{
    need(Number(await rpc('eth_chainId'))===196,'network');
    return rpc('eth_getBlockByNumber',['latest',false]);
  }));
  const {number,timestamp}=heads.sort((a,b)=>Number(a.number)-Number(b.number))[0];
  need(Number.isSafeInteger(Number(number))&&Number(heads[1].number)-Number(number)<=10,'network');
  const pair=ml.keygenFromSeed(new Uint8Array(randomBytes(32)));
  const publicKey=bytesToHex(pair.publicKey);
  try{
    const pq={publicKey,keyHash:L.keyHashOf(publicKey),sign:m=>bytesToHex(ml.sign(pair.secretKey,hexToBytes(m)))};
    const deadline=Number(timestamp)+600;
    const plan=await buildUpgrade({address,nonce:0,fee:40000003n,deadline,pq,signer});
    const payload=callParams(plan);
    const [original]=decodeFunctionData({abi:L.ABI,data:payload.data}).args;
    const quote={address,payer:beneficiary,nonce:1n,owner:pq.keyHash,fee:40000003n};
    const auth=await signExit(quote,pq,Number(timestamp));
    verifySignedExit(quote,auth);
    const [exit]=afterExitCalls(address,auth.data);
    const balance={target:C.PQSBT,allowFailure:false,callData:encodeFunctionData({abi,functionName:'balanceOf',args:[address]})};
    const reads=[original[3],original[5],original[6],original[7],balance,original[4]];
    payload.data=encode('aggregate3',[[...original.slice(0,3),...reads,exit,...reads]]);
    payload.gas=numberToHex(8000000n);
    const override={[address]:{balance:numberToHex(parseEther('1'))}};
    const results=await Promise.all(nodes.map(async rpc=>{
      const out=await rpc('eth_call',[payload,number,override]);
      const result=checkRoundtrip(out,pq.keyHash);
      need((await inspect(address,rpc)).kind==='ordinary','postcondition');
      return result;
    }));
    need(JSON.stringify(results[0])===JSON.stringify(results[1]),'disagree');
    return {block:Number(number),simulation:true,...results[0]};
  }finally{pair.secretKey.fill(0);}
}
