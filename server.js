import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { isAddress } from 'viem';
import { inspect } from './src/status.js';
import {review,publicReview} from './src/network.js';
import {jobs} from './src/jobs.js';
import {checkReturn,returnQuote,displayQuote,prepareReturn} from './src/return.js';

const files = new Map([
  ['/i18n.js',['i18n.js','text/javascript']],
  ['/', ['index.html','text/html']], ['/app.js',['app.js','text/javascript']],
  ['/return.js',['return.js','text/javascript']], ['/flow.js',['flow.js','text/javascript']], ['/ui.css',['ui.css','text/css']], ['/mark.svg',['mark.svg','image/svg+xml']],
  ['/logo.svg',['logo.svg','image/svg+xml']], ['/art.js',['art.js','text/javascript']],
]);
const json = 'application/json';
let running;
import {demo} from './src/demo.js';

export function app(manager=jobs()) {
  const service=createServer(async (req,res)=>{
    const host = '127.0.0.1:' + req.socket.localPort;
    res.setHeader('Content-Security-Policy', "default-src 'self'; frame-src 'none'; worker-src 'none'; script-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'none'; connect-src 'self'; img-src 'self' data:");
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    const send = (code,v,type=json) => {
      res.writeHead(code,{'Content-Type':type+'; charset=utf-8'});
      res.end(type===json ? JSON.stringify(v) : v);
    };
    const fail = (code,error)=>send(code,{error});
    try {
      if (req.headers.host!==host) return fail(403,'host');
      if (req.method==='GET' && files.has(req.url)) {
        const [name,type] = files.get(req.url);
        return send(200, await readFile(new URL('./web/'+name, import.meta.url)),type);
      }
      if (req.method==='GET' && req.url==='/health') return send(200,{service:'onrush-upgrade-v3'});
      if (req.method!=='POST' || !['/api/return-quote','/api/return-prepare','/api/return-receipt','/api/status','/api/demo','/api/quote','/api/start','/api/quick','/api/poll','/api/approve','/api/cancel'].includes(req.url)) return fail(404,'missing');
      if (req.headers.origin!=='http://'+host || req.headers['content-type']!==json ||
          req.headers['x-onrush']!=='local') return fail(403,'origin');
      const language=req.headers['x-onrush-language']??'zh';
      if(!['en','zh'].includes(language))return fail(400,'language');
      let body='';
      for await (const piece of req) {
        body+=piece;
        if(body.length>(req.url.startsWith('/api/return-')?360:128)) return fail(413,'size');
      }
      if (req.url==='/api/demo') {
        if(body!=='{}') return fail(400,'demo');
        if (!running) running=demo().finally(()=>{running=null});
        return send(200, await running);
      }
      let data;
      try {data=JSON.parse(body)} catch {return fail(400,'address')}
      if(!data||typeof data.address!=='string'||!isAddress(data.address))return fail(400,'address');
      const action=req.url.slice(5);
      if(action.startsWith('return-')){
        const {mode,address,payer,hash,opHash}=data;
        if(!['exit','test'].includes(mode)||typeof payer!=='string'||!isAddress(payer)||
            (address.toLowerCase()===payer.toLowerCase())!==(mode==='test'))return fail(400,'payer');
        if(action==='return-receipt'){
          const hex=v=>typeof v==='string'&&/^0x[0-9a-f]{64}$/.test(v);
          if(!hex(hash)||Object.keys(data).length!==(mode==='test'?4:5)||(mode==='exit'&&!hex(opHash)))return fail(400,'hash');
          return send(200,await checkReturn(data));
        }
        if(Object.keys(data).length!==3)return fail(400,'fields');
        if(action==='return-quote')return send(200,displayQuote(await returnQuote(mode,address,payer)));
        const controller=new AbortController();
        res.on('close',()=>controller.abort());
        const plan=await prepareReturn(mode,address,payer,controller.signal,language);
        if(!res.destroyed)send(200,plan);
        return;
      }
      if(['poll','approve','cancel'].includes(action)){
        if(Object.keys(data).length!==2||typeof data.id!=='string'||!/^[0-9a-f]{48}$/.test(data.id))return fail(400,'session');
        return send(200,manager.update(action,data));
      }
      if(Object.keys(data).length!==1)return fail(400,'address');
      if(action==='start'||action==='quick')return send(200,manager.start(data.address,action==='quick',language));
      if(action==='quote')return send(200,publicReview(await review(data.address)));
      return send(200,await inspect(data.address));
    } catch(err) {
      const key=['keychain','storage','offline','backup','cancelled','notExited','notActive','postcondition','partial','expired','stale','payer','funds','stage','session','busy','ineligible','changed','nonce','clock','fee','disagree','network','simulation'].includes(err.message) ? err.message : 'rpc';
      return fail(502,key);
    }
  });
  service.on('close',manager.stop);
  return service;
}

// Only open Chrome after our own process has bound the loopback port.
export function listenLocal(server, port, onReady) {
  return server.listen(port, '127.0.0.1', () => {
    const url = 'http://127.0.0.1:' + server.address().port + '/';
    onReady(url);
  });
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const server=app();
  server.on('error',()=>{ console.error('Port 4177 unavailable. No page was opened. · 启动失败。请检查端口 4177，关闭已运行的旧版后重试。未打开任何网页。'); process.exitCode=1; });
  listenLocal(server,4177,url=>{
    if(process.argv[2]==='--open-en')url+='#en';
    console.log('ONRUSH running locally · 本机助手已启动  '+url);
    if (process.platform==='darwin' && ['--open','--open-en'].includes(process.argv[2])) {
      execFile('/usr/bin/open',['-a','Google Chrome',url],error=>{
        if(error) console.error('Open the URL in Chrome with OKX Wallet. · 请在装有 OKX 钱包的 Chrome 中打开上方地址。');
      });
    }
  });
}
