import { language, localized, setText, setupLanguages } from './i18n.js';
import { draw } from './art.js';
const $=id=>document.getElementById(id);
const show=(id,on)=>{ $(id).hidden=!on; };
const text=(id,value)=>{ setText($(id),value); };
const notice=message=>{text('notice',message||'');show('notice',!!message);};
const short=s=>s.slice(0,8)+'…'+s.slice(-6);

const isHex=(v,n)=>typeof v==='string' && new RegExp('^0x[0-9a-fA-F]{'+n+'}$').test(v);
const chainId='0xc4';
const endpoint='https://rpc.xlayer.tech';
const explorer='https://www.okx.com/web3/explorer/xlayer';
const okxRdns=new Set(['com.okex.wallet','com.okx.wallet','com.okx','com.okex']);
let announced;
window.addEventListener('eip6963:announceProvider', event=>{
  const { info, provider:p }=event.detail||{};
  if (okxRdns.has(info?.rdns?.toLowerCase()) && typeof p?.request==='function') announced=p;
});
function discover(){
  window.dispatchEvent(new Event('eip6963:requestProvider'));
  const injected=window.okxwallet;
  if(typeof injected?.request==='function') return injected;
  if(typeof injected?.ethereum?.request==='function') return injected.ethereum;
  return announced;
}
discover();
let provider, address, state, epoch=0, onChanged, onGone;
let checking=false,flow=null;
function progress(position){
  for(let i=1;i<=4;i++){
    const el=$('step'+i),done=i<position;
    el.className=done?'done':i===position?'active':'';
    el.querySelector('i').textContent=done?'✓':i;
    if(i===position)el.setAttribute('aria-current','step');
    else el.removeAttribute('aria-current');
  }
}
function headline(title,desc){
  text('upgradeTitle',title);text('upgradeDesc',desc);
}
function badge(msg,online=false){
  text('badge',msg); $('badge').classList.toggle('online',online);
}
function fields(id,entries){
  const nodes=[];
  for(const [label,value] of entries){
    const dt=document.createElement('dt'),dd=document.createElement('dd');
    setText(dt,label); setText(dd,value);nodes.push(dt,dd);
  }
  $(id).replaceChildren(...nodes);
}
function failMessage(e){
  if(Number(e?.code)===4001) return '已取消钱包请求。';
  if(Number(e?.code)===-32002) return '钱包中已有待处理的请求，请先打开 OKX 插件查看。';
  if(e?.message==='stale') return '账户或网络发生变化，请重新检查。';
  if(e?.message==='timeout') return 'OKX 插件响应超时。请打开插件核对连接。';
  if(e?.message==='local') return '无法连接本机服务。请重新打开「打开抗量子升级.command」并保留终端窗口。';
  if(e?.message==='rpc') return '未能读取 X Layer 主网数据。请稍后点「重新检查」。';
  if(e?.message==='network') return '节点返回的网络或区块不符合 X Layer 主网要求。已停止查询。';
  if(e?.message==='service') return '本机服务未返回有效结果。请从本机启动器重新打开页面。';
  if(e?.message==='readTimeout') return '链上查询超时。请检查网络后点「重新检查」。';
  return '无法确认 OKX 插件中的账户或网络。请检查插件是否已解锁并连接本站。';
}
async function timed(p,ms=18000){
  let timer;
  try { return await Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),ms);})]); }
  finally{clearTimeout(timer);}
}
async function api(path,data={}){
  let r,obj;
  try {
    r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Onrush':'local','X-Onrush-Language':language()},
      body:JSON.stringify(data),keepalive:path==='cancel',cache:'no-store',signal:AbortSignal.timeout(path==='demo'?65000:35000)});
    obj=await r.json();
  } catch(e) {
    throw Error(e.name==='TimeoutError'?'readTimeout':r?'service':'local');
  }
  if(!r.ok) throw Error(r.status===502&&typeof obj?.error==='string'?obj.error:'service');
  return obj;
}
// Retry only a read. Revalidate the account and chain before another request.
async function readStatus(v){
  await sameWallet(v);
  try {return await api('status',{address});}
  catch(e){
    if(v!==epoch||!['rpc','local','readTimeout'].includes(e.message))throw e;
    badge('正在重查');
    await new Promise(resolve=>setTimeout(resolve,1200));
    await sameWallet(v);
    return api('status',{address});
  }
}
function sanitize(list){
  if(!Array.isArray(list)||!isHex(list[0],40)) return '';
  return list[0].toLowerCase();
}
async function sameWallet(v){
  const p=provider;
  if(!p||epoch!==v) throw Error('stale');
  const [chain,accounts]=await Promise.all(['eth_chainId','eth_accounts'].map(method=>timed(p.request({method}))));
  if(epoch!==v||p!==provider||Number(chain)!==196||address!==sanitize(accounts)) throw Error('stale');
}
function resetView(){
  returns.reset();abandon();
  state=null;checking=false;notice('');
  for(const id of ['disconnect','install','identity','switch','upgradeActions','tx','report'])show(id,false);
  $('tx').removeAttribute('href');$('refresh').disabled=false;$('report').open=false;
  text('walletRole','当前钱包');text('copy','复制');
  const target=returns.source();
  if(target){
    headline('连接 Gas 钱包',['已保留原钱包 ',short(target.address),'。请在 OKX 选择另一个有少量 OKB 的普通账户。']);
    show('returnBox',true);show('clearTarget',true);
  }else headline('抗量子钱包升级','保留原来的 X Layer 地址，启用抗量子签名。\n升级后，可用另一个钱包支付 Gas 并退出。');
  text('connectLabel',target?'连接 Gas 钱包':'连接 OKX 钱包');
  progress(target?3:1);show('connect',true);
  badge('未连接');text('address','');fields('fields',[]);
}
function disconnect(){
  epoch++;
  provider?.removeListener?.('accountsChanged',onChanged);
  provider?.removeListener?.('chainChanged',onChanged);
  provider?.removeListener?.('disconnect',onGone);
  provider=null;address='';
  resetView();
}
function showNetwork(){
  show('switch',true);headline('切换网络','请先将 OKX 钱包切换到 X Layer 主网。');badge('需要切换网络');
}
async function sync(p){
  if(p!==provider) return;
  const v=++epoch;resetView();show('connect',false);badge('检查网络');
  try{
    const [accounts,chain]=await Promise.all(['eth_accounts','eth_chainId'].map(method=>timed(p.request({method}))));
    if(v!==epoch) return;
    address=sanitize(accounts);
    if(!address){disconnect();return;}
    show('identity',true);show('disconnect',true);show('returnBox',false);
    text('address',short(address)); $('address').title=address;
    if(Number(chain)!==196){showNetwork();return;}
    progress(returns.source()?3:2);
    await refresh(v);
  } catch(e) {if(v===epoch){disconnect();notice(failMessage(e));}}
}
$('connect').onclick=async()=>{
  if(checking||flow||returns.busy()||provider)return;
  const v=++epoch;notice('');show('install',false);
  const p=discover();
  if(!p){
    notice('没有检测到 OKX 插件。请在安装了 OKX Wallet 的 Chrome 窗口打开本页，允许插件访问本站，然后刷新。');
    show('install',true);return;
  }
  $('connect').disabled=true;badge('等待确认');
  try{
    const accounts=await timed(p.request({method:'eth_requestAccounts'}),90000);
    if(v!==epoch)return;
    if(!sanitize(accounts))throw Error('account');
    provider=p;
    onChanged=()=>{if(p===provider)sync(p);};
    onGone=()=>{if(p===provider)disconnect();};
    p.on?.('accountsChanged',onChanged);p.on?.('chainChanged',onChanged);p.on?.('disconnect',onGone);
    await sync(p);
  }catch(e){if(v===epoch){disconnect();notice(failMessage(e));}}
  finally{$('connect').disabled=false;}
};
$('disconnect').onclick=disconnect;
$('copy').onclick=async()=>{
  try {await navigator.clipboard.writeText(address);text('copy','已复制');setTimeout(()=>text('copy','复制'),1500);}
  catch {text('address',address);}
};
$('switch').onclick=async()=>{
  const p=provider,v=epoch;
  $('switch').disabled=true;notice('');
  try{
    try{await p.request({method:'wallet_switchEthereumChain',params:[{chainId}]});}
    catch(e){
      if(Number(e.code)!==4902 || v!==epoch)throw e;
      await p.request({method:'wallet_addEthereumChain',params:[{chainId,chainName:'X Layer',nativeCurrency:{name:'OKB',symbol:'OKB',decimals:18},rpcUrls:[endpoint],blockExplorerUrls:[explorer]}]});
    }
    if(v===epoch)await sync(p);
  }catch(e){if(v===epoch)notice(failMessage(e));}
  finally{$('switch').disabled=false;}
};
function render(s){
  const ready=s.kind==='registered',normal=s.kind==='ordinary';
  const last=recall(address);
  const pending=!!last&&normal;
  text('walletRole','当前钱包');
  badge(s.exited?'旧签名已恢复':ready?'已登记':pending?'待核实':normal?'普通账户':s.kind==='eligible'?'待登记':'需核对',ready||s.exited||normal&&!last);
  progress(s.exited?5:ready?3:2);
  if(normal&&!last){
    headline('升级抗量子钱包','升级会关闭原私钥的交易权限，仅限测试小号。\n本机会自动备份，请在 Mac 核对费用后确认提交。');
  }else if(pending){
    headline('升级结果待核实','请先查看升级交易，核对状态后再操作。');
  }else if(s.exited){
    headline('已退出抗量子模式','原私钥签名已恢复。链上登记和委托仍保留，当前没有抗量子保护。');
  }else if(ready){
    headline('升级已完成','抗量子签名已启用。若需恢复原私钥，\n请连接另一个有 OKB 的普通钱包支付退出 Gas。');
  }else{
    headline('请核对账户','当前地址有委托、登记或签名状态异常。请先查看链上状态，勿重复提交。');
  }
  show('upgradeActions',normal&&!last&&!returns.source());
  show('tx',isHex(last?.hash,64));
  if(isHex(last?.hash,64))$('tx').href=explorer+'/tx/'+last.hash;
  fields('fields',[
    ['查询地址',s.address],['主网登记',s.registered?'已登记':'未登记'],
    ['旧 ECDSA 签名',s.disabled?'已关闭':'已启用'],
    ['PQSBT',s.claimed?'已领取':'未领取'],
    ...(s.owner?[['公钥哈希',s.owner]]:[]),
    ...(Number.isInteger(s.ownerCount)?[['抗量子所有者',[s.ownerCount,' 个']]]:[])
  ]);
  text('block',['区块 ',s.block.toLocaleString('en-US')]);
  show('report',true);
  returns.render(s);
}
async function refresh(v=epoch){
  if(!provider||!address||checking||flow||returns.busy()||v!==epoch)return;
  show('returnBox',false);show('report',false);show('tx',false);
  checking=true;$('refresh').disabled=true;show('upgradeActions',false);notice('');badge('正在核对');
  headline('正在核对钱包','正在读取 X Layer 主网的登记和签名状态…');
  try {
    const result=await readStatus(v);
    await sameWallet(v);
    if(v!==epoch)return;
    if(!Number.isSafeInteger(result?.block)||!['registered','ordinary','eligible','other','review'].includes(result.kind)||
       !['registered','disabled','claimed'].every(k=>typeof result[k]==='boolean'))throw Error('service');
    if(result.address?.toLowerCase()!==address||result.chainId!==196)throw Error('stale');
    state=result;render(state);
  }catch(err){
    if(v!==epoch)return;
    state=null;badge('查询失败');headline('账户状态未知','请点地址旁的刷新按钮重新检查。本次查询没有发起交易。');
    notice(failMessage(err));show('report',true);fields('fields',[]);text('block','未获取区块');
  }finally{if(v===epoch){checking=false;$('refresh').disabled=false;}}
}
$('refresh').onclick=()=>refresh();
import {attach} from './flow.js';
import {returnTools} from './return.js';
const returns=returnTools({$,show,text,fields,notice,refresh,sameWallet,explorer,progress,headline,badge,sync,disconnect,
  snapshot:()=>({address,epoch,provider,state,checking,flow})});
const {abandon,recall}=attach({$,api,sameWallet,fields,text,show,refresh,explorer,remember:returns.remember,blocked:()=>returns.busy()||!!returns.source(),
  snapshot:()=>({epoch,address,state,flow,checking,set:f=>{flow=f;}})});
$('simulate').onclick=async()=>{
  const btn=$('simulate');btn.disabled=true;
  show('difference',false);show('labResult',true);text('labResult','正在用一次性账号执行主网只读模拟…');
  try{
    const result=await api('demo');
    if(!result.simulation||!Number.isSafeInteger(result.block))throw Error();
    const rows=[
      ['旧私钥签名',s=>s.disabled?'已关闭':'已启用'],
      ['抗量子所有者数量',s=>s.owners],
      ['链上登记',s=>s.registered?'已登记':'未登记'],
      ['PQSBT 数量',s=>s.balance],
    ].map(([label,read])=>{
      const row=document.createElement('tr');
      for(const value of [label,read(result.upgraded),read(result.exited)]){
        const cell=document.createElement('td');setText(cell,value);row.appendChild(cell);
      }
      return row;
    });
    $('compare').replaceChildren(...rows);
    show('difference',true);
    text('labResult',['模拟通过 · 主网区块 ',result.block.toLocaleString('en-US'),' · 两个节点结果一致。在一次只读模拟中先升级再退出，未广播。真实升级不会自动退出。']);
  }catch{text('labResult','模拟未完成。请检查本机服务、Node 版本和公共节点连接后重试。没有广播交易。');}
  finally{btn.disabled=false;}
};
$('help').onclick=()=>$('helpModal').showModal();
$('preview').onclick=()=>$('lab').showModal();
const root=document.documentElement;
function theme(mode){
  root.dataset.mode=mode;
  const label=localized(mode==='dark'?'切换至浅色模式':'切换至深色模式');
  $('theme').title=label;$('theme').setAttribute('aria-label',label);
}
try{theme(localStorage.getItem('onrush-mode')==='light'?'light':'dark');}catch{theme('dark');}
$('theme').onclick=()=>{
  theme(root.dataset.mode==='dark'?'light':'dark');
  try{localStorage.setItem('onrush-mode',root.dataset.mode);}catch{}
};
setupLanguages(theme);
if(returns.source())resetView();
document.querySelectorAll('#helpModal .close,#lab .close,#payerModal .close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
draw($('shield'));
