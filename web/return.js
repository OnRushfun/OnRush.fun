import { language } from './i18n.js';
// The extension sends only a fixed EntryPoint call or a zero-value hasClaimed query.
const ENTRY='0x0000000071727de22e5e9d8baf0edac6f37da032';
const SBT='0xb6cfcef7bfa347e9976d2a22eec6b8e48002db04';
const addr=s=>/^0x[0-9a-f]{40}$/i.test(s);
const hash=s=>/^0x[0-9a-f]{64}$/i.test(s);
const lower=s=>typeof s==='string'?s.toLowerCase():'';
const query=a=>'0x73b2e80e'+a.slice(2).padStart(64,'0');
const need=(ok,key='stale')=>{if(!ok)throw Error(key);};
const errors={
  offline:'无法启动本机隔离签名器。',keychain:'无法读取本机钥匙串，请使用升级时的 Mac 和登录账户，并核对钥匙串授权。',storage:'无法安全读取本机备份。请保留原文件并核对权限。',backup:'请选择升级时保存的抗量子加密备份，核对所属地址和口令。',
  payer:'请切换到另一个未委托、可用普通签名且有 OKB 的代付地址。',
  notActive:'原地址不满足退出条件。请切回此地址重新检查。',notExited:'未确认旧签名恢复，已停止测试。',
  cancelled:'已取消本机操作。',partial:'链上回执、实际调用或账户权限未通过验证。请核对交易，勿重复提交。',
  changed:'合约版本发生变化，已停止。',disagree:'两个节点结果不一致，已停止。',
  stale:'账户、网络、费用或交易状态发生变化，已停止。',expired:'授权剩余时间不足，已停止。',
  nonce:'有待处理交易或账户序号异常。',funds:'付费账户的 OKB 余额不足。',busy:'已有操作正在进行。',
  simulation:'节点读取或模拟失败，未请求 OKX 发送。',postcondition:'未能在模拟中确认退出结果，未请求 OKX 发送。',
  fee:'节点费用超出范围。',clock:'本机时间与区块时间不一致。'
};
async function api(action,body,signal){
  const r=await fetch('/api/return-'+action,{method:'POST',headers:{'Content-Type':'application/json','X-Onrush':'local','X-Onrush-Language':language()},
    body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.any([signal,AbortSignal.timeout(action==='prepare'?540000:45000)])});
  const result=await r.json();
  if(!r.ok)throw Error(result.error||'rpc');
  return result;
}
function saved(key){
  try{return JSON.parse(sessionStorage.getItem(key));}catch{return null;}
}
function store(key,value){
  if(!value)sessionStorage.removeItem(key);
  else sessionStorage.setItem(key,JSON.stringify(value));
}
const pending=(mode,address)=>'pending-'+mode+'-196-'+address;
const pin='exit-source-196';
export function returnTools({$,show,text,fields,notice,refresh,sameWallet,explorer,snapshot,headline,progress,badge,sync,disconnect}){
  let current,choice;
  const modal=$('returnModal');
  const active=f=>f===current&&f.epoch===snapshot().epoch;
  const link=(id,tx)=>{
    show(id,hash(tx));
    if(hash(tx))$(id).href=explorer+'/tx/'+tx;
    else $(id).removeAttribute('href');
  };
  let fallback;
  function source(){
    const target=fallback||saved(pin);
    return addr(target?.address)&&hash(target?.owner)?target:null;
  }
  function remember(address,owner){
    fallback=address?{address:lower(address),owner}:null;
    try{store(pin,fallback);}catch{if(!address)notice('无法清除会话记录。请关闭本标签页后重开。');}
  }
  function hideControls(){
    for(const k of ['returnBox','sourceLine','selectExit','clearTarget','doReturn','checkReturn','historyLink'])show(k,false);
    text('returnText','');
  }
  function reset(){
    if(current){current.abort.abort();clearTimeout(current.timer);current=null;}
    if(modal.open)modal.close();
    if($('payerModal').open)$('payerModal').close();
    choice=null;hideControls();
  }
  function render(s){
    const a=lower(s.address);
    let target=source();
    if(target?.address===a&&s.exited){remember(null);target=null;}
    choice=null;hideControls();
    text('clearTarget','取消代付');
    if(target){
      show('upgradeActions',false);show('returnBox',true);show('clearTarget',true);
      text('returnAddress',target.address);
      const receipt=saved(pending('exit',target.address));
      if(target.address!==a){
        show('sourceLine',true);text('walletRole','Gas 钱包');show('tx',false);
      }
      if(receipt?.verified&&hash(receipt.hash)){
        badge('退出已核实',true);progress(5);
        headline('已退出抗量子模式','原钱包已恢复旧签名。如需测试交易，请在 OKX 插件中切回原钱包。');
        text('clearTarget','结束流程');link('historyLink',receipt.hash);return;
      }
      progress(3);
      if(target.address===a){
        if(s.kind!=='registered'||!s.disabled||s.owner!==target.owner){
          headline('原钱包状态已变化','请重新检查钱包。核对通过前无法退出。');return;
        }
        if(receipt?.hash||receipt?.unknown||receipt?.until>Date.now()){
          headline('退出结果待核实','请切回代付钱包核对退出状态，切勿重复发送。');
          link('historyLink',receipt.hash);
        }
        show('selectExit',true);text('clearTarget','暂不退出');return;
      }
      if(s.kind!=='ordinary'){
        badge('请更换账户');headline('更换 Gas 钱包',errors.payer);show('selectExit',true);return;
      }
      progress(4);badge('Gas 钱包已连接',true);
      headline('退出抗量子模式','原钱包将恢复旧签名，抗量子保护会关闭。\n当前钱包只负责支付退出 Gas。');
      choice={mode:'exit',address:target.address,payer:a,owner:target.owner};
    }else if(s.exited){
      show('returnBox',true);choice={mode:'test',address:a,payer:a};
      text('returnText','可选测试会发送 0 OKB 的合约查询交易，需另付 Gas。');
    }else if(s.kind==='registered'&&s.disabled&&hash(s.owner)){
      show('returnBox',true);show('selectExit',true);return;
    }
    if(!choice)return;
    const m=saved(pending(choice.mode,choice.address));
    if(m?.hash&&hash(m.hash)){
      text('returnText',m.verified?'原钱包的测试交易已成功，尚未测试代币买卖。':'已有待核实交易。请先查回执，不要重复发送。');
      link('historyLink',m.hash);show('checkReturn',!m.verified);return;
    }
    if(m?.unknown||m?.until>Date.now()){
      text('returnText',m.unknown?'上次提交结果不明，请先查看 OKX 交易记录并重新检查地址。':'已签署的退出授权可能仍有效，请等约 5 分钟再重新检查。');return;
    }
    text('doReturn',choice.mode==='exit'?'退出抗量子模式':'测试原钱包交易');show('doReturn',true);
  }
  const payerModal=$('payerModal');
  async function requestPayer(){
    const s=snapshot(),target=source(),p=s.provider;
    if(!target||!p||s.flow||s.checking||current||!payerModal.open)return;
    $('payerRetry').disabled=true;
    try{
      const accounts=await p.request({method:'eth_requestAccounts'});
      if(s.epoch!==snapshot().epoch||!payerModal.open)return;
      if(!addr(accounts?.[0])||lower(accounts[0])===s.address){
        text('payerHint','OKX 仍连接当前账户。请在插件中切换到另一个有 OKB 的普通账户，本页会自动更新。');return;
      }
      await sync(p);
    }catch(e){
      if(s.epoch!==snapshot().epoch)return;
      text('payerHint',Number(e.code)===4001?'已取消连接。你仍可在插件中切换账户。':'请先在 OKX 插件中切换账户并允许当前站点连接，再重新连接。');
    }finally{$('payerRetry').disabled=false;}
  }
  $('payerRetry').onclick=requestPayer;
  $('selectExit').onclick=()=>{
    const {address,state,checking,flow}=snapshot();
    if(current||flow||checking||!state)return;
    if(!source()){
      if(state.kind!=='registered'||!state.disabled||!hash(state.owner))return;
      remember(address,state.owner);
    }
    render(state);
    text('payerOriginal',source().address);
    text('payerHint','请在 OKX 插件中选择另一个有 OKB 的普通账户，切换后本页会自动更新。');
    payerModal.showModal();requestPayer();
  };
  $('clearTarget').onclick=()=>{
    if(current||snapshot().checking||snapshot().flow)return;
    remember(null);reset();
    if(snapshot().address)refresh();else disconnect();
  };
  function end(){
    if(current?.sending)return;
    reset();refresh();
  }
  $('returnClose').onclick=$('returnCancel').onclick=end;
  modal.oncancel=e=>{e.preventDefault();end();};
  window.addEventListener('pagehide',reset);
  function status(f,msg,done=false){
    if(!active(f))return;
    text('returnProgress',msg);
    if(done){
      f.sending=false;show('returnControls',false);
      $('returnClose').disabled=$('returnCancel').disabled=false;text('returnCancel','返回并刷新');
    }
  }
  function fail(f,e){
    const uncertain=f.sent?'结果暂未核实，请查看 OKX 交易记录并核对回执，勿重复发送。':'请求未完成，请检查网络和本机服务。';
    const note=f.exit&&f.authorizing&&!f.sent?' 若已在 Mac 签署退出，授权可能仍在有效期内。':'';
    status(f,[errors[e.message]||uncertain,note],true);
  }
  async function poll(f,record){
    if(!active(f))return;
    const {mode,address,payer,hash,opHash}=record;
    try{
      const r=await api('receipt',{mode,address,payer,hash,opHash},f.abort.signal);
      if(!active(f))return;
      if(r.stage==='pending'){
        if(++f.checks>=24){status(f,'交易仍待确认，请稍后核对回执。不要重复发送。',true);return;}
        f.timer=setTimeout(()=>poll(f,record),3500);return;
      }
      need(r.stage==='verified','partial');
      store(f.key,{...record,verified:true});
      // Keep the payer in exit mode until the user switches back to the original account.
      status(f,f.exit?'退出已核实。旧签名已恢复，抗量子所有者已清空。关闭窗口，在 OKX 切回原地址，可选「测试原钱包交易」。':
        '测试交易已上链。两个节点已确认原地址通过 OKX 成功发出合约查询。未测试代币买卖。',true);
      text('returnTitle',f.exit?'退出成功':'插件交易成功');
    }catch(e){fail(f,e);}
  }
  async function open(recheck=false){
    const s=snapshot();
    if(!choice||current||s.flow||s.checking||s.address!==choice.payer)return;
    const {mode,address,payer,owner}=choice;
    const f=current={body:{mode,address,payer},epoch:s.epoch,exit:mode==='exit',abort:new AbortController(),key:pending(mode,address),checks:0};
    text('returnTitle',f.exit?'确认退出抗量子模式':'OKX 原地址交易测试');
    text('returnRisk',f.exit?'原私钥将重新获得控制权。如果旧私钥可能泄露，请取消。退出不保证清除 7702 委托。签名后两处节点将收到约 5 分钟内可执行的授权，即使在 OKX 取消代付也无法撤销该签名。':
      '这是一笔真实主网交易，转账金额为 0 OKB，仍会扣除 Gas。只调用 PQSBT 的 hasClaimed 查询。');
    show('returnControls',false);show('returnDetails',false);link('returnLink',null);
    $('returnClose').disabled=$('returnCancel').disabled=false;text('returnCancel','取消');
    $('returnAck').checked=false;$('returnSubmit').disabled=true;
    status(f,'正在核对两个节点的合约、签名权限和手续费…');modal.showModal();
    try{
      await sameWallet(f.epoch);if(!active(f))return;
      const record=saved(f.key);
      if(recheck&&hash(record?.hash)){
        link('returnLink',record.hash);f.sent=true;await poll(f,record);return;
      }
      need(!record?.hash&&!record?.unknown&&!(record?.until>Date.now()),'busy');
      const q=await api('quote',f.body,f.abort.signal);if(!active(f))return;
      need(q.chainId===196&&q.mode===mode&&lower(q.address)===address&&lower(q.payer)===payer&&
        lower(q.target)===(f.exit?ENTRY:SBT)&&(f.exit?q.owner===owner:q.data===query(address)));
      f.quote=q;
      fields('returnDetails',[['原地址',address],['支付 Gas',payer],['交易目标',q.target],['调用',f.exit?'handleOps → exit()':'hasClaimed(原地址)'],
        ['转账金额','0 OKB'],['执行费预算',[q.budget,' OKB，另计可能的 L1 费用']],...(f.exit?[['抗量子公钥哈希',owner]]:[])]);
      show('returnDetails',true);
      if(!q.affordable){status(f,errors.funds,true);return;}
      status(f,f.exit?'快速升级会自动查找备份，请按 Mac 提示验证身份。手动升级请选择原文件并输入备份口令。退出无需私钥，签署后在 OKX 确认代付。':'请核对 OKX 插件中的发送地址、目标与费用。出现额外授权或转账时请拒绝。');
      text('returnConsent',f.exit?'我仍安全持有原私钥，确认退出抗量子模式并请求另一地址代付。':'我确认由原地址发送这笔主网查询交易并支付 Gas。');
      text('returnSubmit',f.exit?'在 Mac 签署退出':'请求 OKX 发送测试交易');
      show('returnControls',true);
    }catch(e){fail(f,e);}
  }
  $('doReturn').onclick=()=>open();
  $('checkReturn').onclick=()=>open(true);
  $('returnAck').onchange=()=>{$('returnSubmit').disabled=!$('returnAck').checked;};
  $('returnSubmit').onclick=async()=>{
    const f=current;
    if(!f?.quote||!$('returnAck').checked||f.authorizing||f.sent)return;
    f.authorizing=true;show('returnControls',false);
    const {address,payer}=f.body;
    const {provider}=snapshot();
    try{
      await sameWallet(f.epoch);if(!active(f))return;
      status(f,f.exit?'请按 Mac 窗口提示解锁抗量子备份并签署退出。':'正在模拟本次查询交易…');
      const plan=await api('prepare',f.body,f.abort.signal);
      if(f.exit&&Number.isSafeInteger(plan.deadline))store(f.key,{until:plan.deadline*1000});
      if(!active(f))return;
      const tx=plan.tx,q=f.quote;
      need(plan.mode===f.body.mode&&lower(plan.address)===address&&lower(tx.from)===payer&&
        lower(tx.to)===(f.exit?ENTRY:SBT)&&tx.value==='0x0'&&tx.chainId==='0xc4'&&tx.gas===q.gas&&
        tx.maxPriorityFeePerGas==='0x1'&&BigInt(tx.maxFeePerGas)<=BigInt(q.fee)&&
        (f.exit?hash(plan.opHash)&&tx.data.startsWith('0x765e827f')&&plan.deadline*1000>Date.now()+60000:
          tx.data===query(address)));
      await sameWallet(f.epoch);if(!active(f))return;
      need(!f.exit||plan.deadline*1000>Date.now()+60000,'expired');
      const record={...f.body,opHash:plan.opHash};
      const until=f.exit?plan.deadline*1000:0;
      store(f.key,{...record,unknown:true,until});
      f.sending=true;f.sent=true;
      $('returnClose').disabled=$('returnCancel').disabled=true;
      status(f,'等待 OKX 插件确认。只核对这一笔交易，请勿重复操作。');
      let id;
      try{
        const {from,to,gas,chainId,data,value,maxFeePerGas,maxPriorityFeePerGas}=tx;
        id=await provider.request({method:'eth_sendTransaction',params:[{from,to,gas,chainId,data,value,maxFeePerGas,maxPriorityFeePerGas}]});
      }catch(e){
        if(Number(e.code)!==4001)throw e;
        store(f.key,f.exit?{until}:null);
        status(f,f.exit?'已取消 OKX 代付。已签署的退出授权仍可能生效，请在有效期后复查原地址。':'已取消测试交易。',true);
        return;
      }
      need(hash(id),'partial');
      record.hash=lower(id);store(f.key,record);
      if(!active(f))return;
      f.sending=false;$('returnClose').disabled=$('returnCancel').disabled=false;text('returnCancel','稍后核对');
      link('returnLink',id);status(f,'交易已提交。正在核对链上实际调用、回执及签名权限…');
      await poll(f,record);
    }catch(e){fail(f,e);}
  };
  return {reset,render,source,remember,busy:()=>!!current};
}
