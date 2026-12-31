// Self-funded variant of Grok's register. No user-supplied calls, relayer, RPC or recipient.
import { encodeFunctionData, decodeFunctionResult, getAddress, keccak256, pad, numberToHex,
  recoverAddress, parseTransaction, recoverTransactionAddress, isAddressEqual, serializeTransaction } from 'viem';
import { verifyAuthorization } from 'viem/utils';
import * as L from './lib.js';
import * as C from './config.js';
export const encode=(functionName,args=[])=>encodeFunctionData({abi:L.ABI,functionName,args});

export const GAS=3_000_000n;
export const CAP=300_000_000n;
export const TIP=1n;
const call=(target,callData)=>({target,callData,allowFailure:false});
const decode=(functionName,data)=>decodeFunctionResult({abi:L.ABI,functionName,data});
export function need(condition,code='mismatch'){
  if(!condition) throw Error(code);
}
export function intent(sender,keyHash,nonce){
  need(Number.isSafeInteger(nonce)&&nonce>=0&&nonce<Number.MAX_SAFE_INTEGER,'nonce');
  const owners=[{keyHash,validator:C.VALIDATOR}];
  return {sender:getAddress(sender),owners,digest:L.initDigest(sender,owners,0n),
    delegation:{contractAddress:C.DELEGATE,chainId:C.CHAIN_ID,nonce:nonce+1}};
}
export async function buildUpgrade({address,nonce,fee,deadline,pq,signer}){
  const {sender,owners,digest,delegation}=intent(address,pq.keyHash,nonce);
  need(isAddressEqual(signer.address,sender),'account');
  need(Number.isSafeInteger(deadline)&&deadline>0&&fee>TIP&&fee<=CAP,'fee');
  const registration=encodeFunctionData({abi:L.REG_ABI,functionName:'register',args:[pq.keyHash]});
  const op=L.buildUserOp({sender,nonce:0n,callGas:900_000n,calls:[
    {to:C.REGISTRY,data:registration},{to:C.PQSBT,data:encode('claim')},
  ]});
  op.signature=await L.signUserOp(op,pq,deadline,true);
  const signature=await signer.sign({hash:digest});
  need(isAddressEqual(await recoverAddress({hash:digest,signature}),sender),'init');
  const calls=[call(sender,L.encodeInit(owners,signature)),call(C.KEYSTORE,encode('register',[pq.publicKey])),
    call(C.ENTRYPOINT,encode('handleOps',[[op],sender]))];
  // Include the readbacks in the exact same payload for eth_call and the eventual transaction.
  calls.push(call(C.REGISTRY,encode('registeredAccounts',[sender])),
    call(sender,encode('getOwnerKeys')),call(C.EOA_POLICY,'0x38729d14'+pad(sender,{size:32}).slice(2)),
    call(C.PQSBT,encode('hasClaimed',[sender])),call(C.ENTRYPOINT,encode('getNonce',[sender,0n])));
  const auth=await signer.signAuthorization(delegation);
  need(auth.chainId===C.CHAIN_ID&&auth.nonce===nonce+1&&isAddressEqual(auth.address,C.DELEGATE)
    &&await verifyAuthorization({address:sender,authorization:auth}),'authorization');
  const tx={type:'eip7702',chainId:C.CHAIN_ID,to:C.MULTICALL3,nonce,value:0n,gas:GAS,
    maxFeePerGas:fee,maxPriorityFeePerGas:TIP,data:encode('aggregate3',[calls]),authorizationList:[auth]};
  return {tx,sender,deadline,keyHash:pq.keyHash,opHash:L.userOpHash(op)};
}
export function verifyUpgrade(out,keyHash){
  const r=decode('aggregate3',out);
  need(r.length===8&&r.every(c=>c.success),'simulation');
  const read=(name,i)=>decode(name,r[i].returnData);
  const keys=read('getOwnerKeys',4);
  need(keys.length===1&&keys[0]===keyHash&&read('registeredAccounts',3)&&
       r[5].returnData===pad('0x01',{size:32})&&read('hasClaimed',6)&&read('getNonce',7)===1n,'postcondition');
}
export function callParams({tx,sender}){
  const [auth]=tx.authorizationList;
  return {from:sender,to:tx.to,data:tx.data,value:'0x0',type:'0x4',gas:numberToHex(tx.gas),
    maxFeePerGas:'0x0',maxPriorityFeePerGas:'0x0',nonce:numberToHex(tx.nonce),
    authorizationList:[{chainId:numberToHex(auth.chainId),address:auth.address,nonce:numberToHex(auth.nonce),
      r:numberToHex(BigInt(auth.r)),s:numberToHex(BigInt(auth.s)),yParity:numberToHex(auth.yParity)}]};
}
export async function checkEnvelope(raw,{tx,sender}){
  const parsed=parseTransaction(raw);
  const {r,s,v,yParity,...body}=parsed;
  need(parsed.type==='eip7702'&&serializeTransaction(body)===serializeTransaction(tx),'envelope');
  need(isAddressEqual(await recoverTransactionAddress({serializedTransaction:raw}),sender),'account');
  return keccak256(raw);
}
export function receiptMatches(rc,{sender,opHash},hash){
  return rc?.transactionHash===hash&&rc?.status==='0x1'&&rc.from?.toLowerCase()===sender.toLowerCase()&&
    rc.to?.toLowerCase()===C.MULTICALL3.toLowerCase()&&rc.logs?.some(l=>
      l.address.toLowerCase()===C.ENTRYPOINT&&l.topics[0]==='0x49628fd1471006c1482da88028e9ce4dbb080b815c9b0344d39e5a8e6ec1419f'&&
      l.topics[1]===opHash&&l.topics[2]===pad(sender.toLowerCase(),{size:32})&&
      l.data.slice(2,66)===pad('0x00',{size:32}).slice(2)&&l.data.slice(66,130)===pad('0x01',{size:32}).slice(2));
}
