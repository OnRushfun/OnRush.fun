export function attach({$,api,sameWallet,fields,text,show,snapshot,refresh,explorer,remember,blocked}){
 const modal=$('flow');
 const stages={
   checking:'正在复核主网合约和地址，请稍候。',
   unlock:'在 Mac 系统窗口选择「临时使用私钥」即可跳过文件选择。原私钥只用于本次签名。请勿输入助记词。',
   backup:'请按 Mac 窗口提示创建或恢复加密的抗量子备份，并验证口令。请保留两份离线副本。',
   ready:'备份已重新打开，密钥匹配。请再次核对地址和费用。最后一次确认在 Mac 系统窗口完成。',
   confirming:'请核对 Mac 窗口的地址、公钥哈希和费用。输入确认文字后会签名、模拟并尝试广播一次。可以在该窗口取消。',
   signing:'已确认，正在签名、模拟和复核。请勿切换账户或重复提交。',
   sending:'正在发送，已生成交易哈希。请勿重复操作。',
   submitted:'已提交，正在核对主网回执和账户权限。请勿重复操作。',
   verified:'两个节点均已确认交易、登记、密钥、旧签名关闭及 PQSBT。请妥善保管备份。',
   partial:'交易或账户状态不完整。委托可能仍然生效。请保留备份，核对交易和签名权限，切勿重试。',
   uncertain:'尚未确认结果。请保留备份，通过交易哈希核对主网记录，切勿重复提交。',
   cancelled:'已取消。若已创建备份请自行保管。'
 };
 const quickSteps={
   unlock:'仅在 Mac 隐藏输入框中输入当前地址的私钥。不要输入助记词。',
   backup:'正在保存加密备份、写入 Mac 钥匙串并验证恢复。无需设置口令。',
   ready:'自动备份已验证。正在复核原地址和费用…',
   confirming:'请在 Mac 核对原地址和费用，点击「确认升级并提交」后才会签名。可在 Mac 窗口取消。',
   verified:'主网升级已核实。请保留 ~/.onrush-upgrade/keys/ 下的加密文件和本机钥匙串。退出时将自动查找。'
 };
 const reasons={
   keychain:'本机钥匙串写入或验证失败，未签名。请解锁钥匙串并从启动器重开，或选择手动备份。',
   storage:'无法安全保存加密备份，未签名。请检查本机磁盘及备份目录权限。',
   key:'私钥格式无效。仅接受当前地址的 64 位十六进制 EVM 私钥，可带 0x 前缀。请勿输入助记词。',
   offline:'无法启动隔离签名器，已停止。请核对本机环境。',
   funds:'此地址的 OKB 不足以支付预估执行费用。',keystore:'加密文件或口令不匹配。仅支持标准以太坊 V3 文件。',
   file:'无法安全读取文件，请检查格式。',exists:'已存在同名文件，未覆盖。请选择新名称或恢复已有备份。',
   account:'本机签名地址与 OKX 地址不一致。',backup:'备份、口令或绑定地址不匹配，无法继续。',
   passphrase:'请使用至少 14 个字符的独立强口令。勿使用原私钥、助记词或旧文件口令。',
   cancelled:stages.cancelled,locked:'已存在同地址、同序号的提交记录。请查看 ~/.onrush-upgrade 核对交易，切勿重复发送。',
   interrupted:'本机签名器已停止。若曾确认发送，请先检查本机记录与链上状态。',
   changed:'主网合约版本发生变化，已停止。',nonce:'账户有待处理的交易或序号异常。',ineligible:'此地址不符合首次升级条件。',
   bound:'此公钥已有登记。',fee:'节点费用异常，已停止。',stale:'账户、余额、费用或交易序号发生变化，已停止。',
   simulation:'节点模拟或读取未通过，已停止。',postcondition:'模拟后未满足全部升级条件，已停止。',
   clock:'区块或本机时间异常，请检查时钟。',disagree:'两个节点返回的状态不同，已停止。',
   busy:'已有签名任务，请先在原页面完成或取消。',rpc:'主网节点查询失败，已停止。',
   session:'本机任务已结束或服务已重启。若曾确认发送，先核对本机记录。',network:'网络不符，已停止。',
 };
 const recall=addr=>{try{return JSON.parse(sessionStorage.getItem('upgrade196-'+addr));}catch{return null;}};
 const current=f=>snapshot().flow===f;
 const payload=f=>({address:f.address,id:f.id});
 const stop=f=>{if(f.id&&!f.done&&!['sending','submitted'].includes(f.stage))api('cancel',payload(f)).catch(()=>{});};
 function abandon(){
   const {flow:f,set}=snapshot();
   if(!f)return;
   clearTimeout(f.timer);stop(f);set(null);modal.close();
 }
 function end(f){
   if(!current(f))return;
   if(!f.done&&f.committed)return;
   const follow=f.id||f.committed;
   abandon();
   if(follow)refresh();
 }
 function problem(f,error){
   if(!current(f))return;
   clearTimeout(f.timer);stop(f);f.done=true;
   $('closeFlow').disabled=$('cancelFlow').disabled=false;
   text('flowTitle','操作已暂停');
   text('phase',f.approved?stages.uncertain:reasons[error.message]||'无法确认钱包或本机服务。请取消系统弹窗并核对账户状态。');
   show('last',false);text('cancelFlow','返回并检查');
 }
 function summary(f,q,hash){
   if(q?.address?.toLowerCase()!==f.address||q.chainId!==196)throw Error('stale');
   fields('quote',[['原地址',q.address],['网络','X Layer · 196'],['转账金额','0 OKB'],['执行费上限',[q.maxGas,' OKB（另计可能的 L1 费用）']],
     ['交易序号',String(q.nonce)],['操作','委托、初始化、登记及领取 PQSBT'],...(hash?[['新公钥哈希',hash]]:[])]);
   fields('targets',[['委托',q.delegate],['实现',q.implementation],['验签',q.validator],['公钥库',q.keystore],
     ['登记',q.registry],['PQSBT',q.pqsbt],['EntryPoint',q.entry],['交易目标',q.target]]);
   show('quote',true);show('contracts',true);
 }
 function render(f,data){
   if(!current(f))return;
   const {stage,hash,keyHash,quote}=data;
   if(!stages[stage]&&stage!=='failed')throw Error('session');
   f.stage=stage;
   f.done=['verified','uncertain','partial','failed','cancelled'].includes(stage);
   f.committed=['signing','sending','submitted','verified','uncertain','partial'].includes(stage);
   if(hash&&/^0x[a-f0-9]{64}$/i.test(hash)){
     try{sessionStorage.setItem('upgrade196-'+f.address,JSON.stringify({hash,keyHash}));}catch{}
     $('resultLink').href=explorer+'/tx/'+hash;show('resultLink',true);
   }
   if(stage==='verified'){
     if(!/^0x[a-f0-9]{64}$/i.test(keyHash)||!/^0x[a-f0-9]{64}$/i.test(hash))throw Error('session');
     remember(f.address,keyHash);
     end(f);
     return;
   }
   if(stage==='ready'){
     if(!/^0x[a-f0-9]{64}$/i.test(keyHash)||!quote?.affordable)throw Error('stale');
     summary(f,quote,keyHash);
   }
   show('last',stage==='ready'&&!f.quick);
   text('flowTitle',f.done?(stage==='verified'?'主网升级已核实':'核对结果'):stage==='ready'?'核对新密钥':f.committed?'主网升级':'本机签名器');
   text('phase',stage==='failed'?reasons[data.error]||'签名或预检未通过。请保留备份，并核对提交记录。':(f.quick&&quickSteps[stage])||stages[stage]);
   $('closeFlow').disabled=$('cancelFlow').disabled=f.committed&&!f.done;
   text('cancelFlow',f.done?'返回并检查':f.committed?'等待链上核对…':'取消操作');
   if(f.quick&&stage==='ready'){
     // Recheck the selected OKX account before opening the final Mac confirmation.
     if(f.approved)throw Error('session');
     const original=f.quote;
     const amount=v=>{
       if(typeof v!=='string'||!/^\d{1,5}(?:\.\d{1,18})?$/.test(v))throw Error('stale');
       const [whole,frac='']=v.split('.');
       return BigInt(whole+frac.padEnd(18,'0'));
     };
     if(!original||quote.nonce!==original.nonce||quote.target!==original.target||
       quote.delegate!==original.delegate||amount(quote.maxGas)>amount(original.maxGas))throw Error('stale');
     queueMicrotask(()=>requestConfirmation(f));
   }else if(!f.done)f.timer=setTimeout(()=>poll(f),1200);
 }
 async function poll(f){
   if(!current(f)||f.done||f.busy)return;

   try{
     const data=await api('poll',payload(f));
     if(!f.busy)render(f,data);
   }catch(e){problem(f,e);}

 }
 $('prepare').onclick=()=>openUpgrade(true);
 $('manual').onclick=()=>openUpgrade(false);
 async function openUpgrade(quick){
   const s=snapshot();
   if(s.flow||s.checking||blocked()||s.state?.kind!=='ordinary'||recall(s.address))return;
   const f={address:s.address,v:s.epoch,quick,busy:true};
   s.set(f);
   for(const id of ['quote','contracts','last','resultLink'])show(id,false);
   $('closeFlow').disabled=$('cancelFlow').disabled=false;
   $('ack').checked=$('contracts').open=false;
   $('approve').disabled=true;
   text('cancelFlow','取消');text('flowTitle','升级钱包');
   text('phase','正在核对主网合约、余额与费用。通过后将在 Mac 打开独立签名窗口。');
   modal.showModal();
   try{
     await sameWallet(f.v);
     if(!current(f))return;
     const q=await api('quote',{address:f.address});
     await sameWallet(f.v);
     if(!current(f))return;
     summary(f,q);
     if(q.affordable!==true){
       f.done=true;text('phase',reasons.funds);text('cancelFlow','返回');return;
     }
     f.quote=q;
     text('phase',stages.checking);
     const data=await api(quick?'quick':'start',{address:f.address});
     f.id=data.id;
     if(!current(f)){stop(f);return;}
     render(f,data);
   }catch(e){problem(f,e);}
   finally{f.busy=false;}
 }
 $('ack').onchange=()=>{$('approve').disabled=!$('ack').checked;};
 $('approve').onclick=()=>requestConfirmation(snapshot().flow);
 async function requestConfirmation(f){
   if(!f||!current(f)||f.busy||f.approved||f.stage!=='ready'||(!f.quick&&!$('ack').checked)||f.done)return;
   f.busy=true;clearTimeout(f.timer);show('last',false);
   try{
     await sameWallet(f.v);
     if(!current(f))return;
     f.approved=true;
     render(f,await api('approve',payload(f)));
   }catch(e){problem(f,e);}
   finally{f.busy=false;}
 };
 $('closeFlow').onclick=$('cancelFlow').onclick=()=>{const f=snapshot().flow;if(f)end(f);};
 modal.oncancel=e=>{e.preventDefault();$('cancelFlow').click();};
 window.addEventListener('pagehide',abandon);
 return {abandon,recall};
}
