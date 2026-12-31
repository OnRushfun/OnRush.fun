import {
  decodeFunctionResult, encodeFunctionData, isAddress, keccak256, pad,
  parseAbi, size, zeroAddress, getAddress,
} from 'viem';
import * as C from './config.js';
import { ABI, REG_ABI } from './lib.js';

const abi = [...ABI, ...parseAbi([
  'function accountOf(bytes32) view returns (address)',
  'function getPublicKey(bytes32) view returns (bytes)',
])];
export const slot = '0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc';
export const registryImpl = '0xb7ac480da51d8c87f65cbea0a05606b8df0029b6';
// Snapshot of the deployment used by the supplied script. Fail closed on changes.
export const codeHashes = new Map([
  [C.REGISTRY, '0x8b41bf6f2c4394b4b001e4aefda94129b1ff938da72f9261bdf62059d43674a7'],
  [registryImpl, '0x81cfec63f3c3e1275b45bedee7a6d299e3b58f69a157d8b963a213817387fa53'],
  [C.DELEGATE, '0x2e8a602b95d014cef2bdebe3418ae39819ce8d5fdd34ce787cc8610d4c06b194'],
  [C.IMPL, '0x0d69d6208608c65c268b552c8a1588196a4307a2649b9cb51b9a54b5942acb86'],
  [C.KEYSTORE, '0x364aa3859b31cf1a6375ac9868be54b11c12ac19150363388ef79acf11fd80ba'],
]);
const allowed = new Set(['eth_chainId','eth_blockNumber','eth_getCode','eth_call','eth_getStorageAt']);
function reader(endpoint) {
  return async (method, params = []) => {
    if (!allowed.has(method)) throw Error('read_only');
    const r = await fetch(endpoint, {
      method:'POST', redirect:'error', signal:AbortSignal.timeout(11000),
      headers:{'content-type':'application/json'},
      body: JSON.stringify({ jsonrpc:'2.0', id:1, method, params }),
    });
    if (!r.ok) throw Error('rpc');
    const j = await r.json();
    if (j.error || j.id !== 1 || !/^0x[0-9a-f]*$/i.test(j.result)) throw Error('rpc');
    return j.result;
  };
}

export function classify(s) {
  if (s.delegation === 'none' && !s.registered && !s.disabled && !s.claimed) return 'ordinary';
  if (s.delegation === 'other') return 'other';
  if (s.delegation !== 'expected' || !s.disabled || !s.owner || !s.keyMatches || !s.implMatches)
    return 'review';
  if (s.registered && s.bound) return 'registered';
  if (!s.registered && s.unused && !s.claimed) return 'eligible';
  return 'review';
}

export async function inspect(address, rpc=reader(C.RPC_URL), prepare=false) {
  if (!isAddress(address)) throw Error('address');
  address = getAddress(address);
  const [chain, at] = await Promise.all([rpc('eth_chainId'), rpc('eth_blockNumber')]);
  if (Number(chain) !== C.CHAIN_ID || !Number.isSafeInteger(Number(at))) throw Error('network');
  const call = (to, data) => rpc('eth_call', [{ to, data }, at]);
  const read = async (to, functionName, args = []) => decodeFunctionResult({
    abi, functionName, data:await call(to, encodeFunctionData({abi,functionName,args})),
  });
  const [code, registered, claimed, flag] = await Promise.all([
    rpc('eth_getCode', [address, at]), read(C.REGISTRY, 'registeredAccounts', [address]),
    read(C.PQSBT, 'hasClaimed', [address]),
    call(C.EOA_POLICY, '0x38729d14' + pad(address, {size:32}).slice(2)),
  ]);
  if (!/^0x0{63}[01]$/.test(flag)) throw Error('policy');
  const state = {
    address, chainId:C.CHAIN_ID, block:Number(at), registered, claimed, disabled:BigInt(flag) === 1n,
    delegation: code === '0x' ? 'none' : code.toLowerCase() === '0xef0100'+C.DELEGATE.slice(2) ? 'expected' : 'other',
    owner:null, bound:false, unused:false, implMatches:false, keyMatches:false,
  };
  state.ownerCount = null;
  if (state.delegation === 'expected') {
    const [impl, owners] = await Promise.all([call(address, '0x3a4741bd'), read(address,'getOwnerKeys')]);
    state.implMatches = impl.toLowerCase() === pad(C.IMPL, {size:32});
    state.ownerCount = owners.length;
    if (owners.length === 1) {
      const [hash] = owners;
      const [key, who] = await Promise.all([
        read(C.KEYSTORE,'getPublicKey',[hash]),read(C.REGISTRY,'accountOf',[hash]),
      ]);
      state.owner = hash;
      state.keyMatches = size(key) === 1952 && keccak256(key) === hash;
      state.bound = who.toLowerCase() === address.toLowerCase();
      state.unused = who.toLowerCase() === zeroAddress;
    }
  }
  state.exited = !state.disabled && state.registered && state.delegation === 'expected'
    && state.implMatches && state.ownerCount === 0;
  state.kind = classify(state);
  if (prepare) {
    if (state.kind !== 'eligible') throw Error('ineligible');
    const [proxy, impl, ...hashes] = await Promise.all([
      rpc('eth_getStorageAt',[C.REGISTRY,slot,at]), read(C.DELEGATE,'implementation'),
      ...[...codeHashes.keys()].map(async a=>keccak256(await rpc('eth_getCode',[a,at]))),
    ]);
    if (proxy.toLowerCase() !== pad(registryImpl,{size:32}) || impl.toLowerCase() !== C.IMPL ||
        [...codeHashes.values()].some((hash,i)=>hash!==hashes[i])) throw Error('changed');
    const data = encodeFunctionData({abi:REG_ABI,functionName:'register',args:[state.owner]});
    await rpc('eth_call',[{from:address,to:C.REGISTRY,value:'0x0',data},at]);
  }
  return state;
}

export async function preflight(address) {
  const [s,t] = await Promise.all([C.RPC_URL, 'https://xlayerrpc.okx.com'].map(url=>inspect(address, reader(url), true)));
  if (s.owner !== t.owner || Math.abs(s.block-t.block)>8) throw Error('disagree');
  return s;
}
