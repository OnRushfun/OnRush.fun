"""Build the portable Windows x64 distribution from the reviewed OnRush sources.
The build only writes to windows/out. npm ci must already have installed the locked packages.
"""
import base64, hashlib, io, json, os, re, shutil, stat, subprocess, sys, tarfile, time, urllib.request, zipfile
from pathlib import Path

WIN = Path(__file__).resolve().parent
ROOT = WIN.parent
OUT = WIN / 'out'
SRC = OUT / 'work'
NAME = 'OnRush-Windows-x64-v2.0.0-beta.1'
APP = OUT / NAME
RUNTIME = APP / 'runtime'
NODE = RUNTIME / 'node.exe'
WEB = ('app.js','art.js','flow.js','i18n.js','index.html','logo.svg','mark.svg','return.js','ui.css')
MODULES = ('authorize','automatic','config','demo','execute','exit-operation','isolated','jobs',
           'keys','lib','network','offline','return','signer','status','upgrade')
ESBUILD = {
  'win32-x64': '5ebpxr3nWMzrL/rnUI755Jkuee0bHL/Gq0WTF9lvcpv73wAp5eu8MfBUgWK9bhWvZjj7yX8etf/8tI8Ney695g==',
  'darwin-arm64': 'n4KqkOQrraxHJcgjM1RvwbigfQKIKJVpM7xp+KsxiyUSrRdIXnt73VhrPAx0fV44hgfmIVKjxMN9J1t5jySVkw=='
}

def require(ok,why):
    if not ok: raise ValueError(why)

def text(p): return p.read_text(encoding='utf-8')
def write(p,s): p.write_bytes(s.encode('utf-8'))
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()

def download(url,cache,expected):
    target=OUT/cache
    for i in range(3):
        try:
            if not target.exists():
                with urllib.request.urlopen(url,timeout=90) as res: data=res.read()
            else: data=target.read_bytes()
            actual=hashlib.sha256(data).hexdigest() if len(expected)==64 else base64.b64encode(hashlib.sha512(data).digest()).decode()
            require(actual==expected,'Unexpected hash for '+cache)
            if not target.exists(): target.write_bytes(data)
            return data
        except OSError:
            if i==2: raise
            time.sleep(1+i)

def tools():
    arch={'win32':'win32-x64','darwin':'darwin-arm64'}[sys.platform]
    package=download('https://registry.npmjs.org/@esbuild/'+arch+'/-/'+arch+'-0.28.2.tgz',arch+'.tgz',ESBUILD[arch])
    compiler=OUT/('esbuild.exe' if os.name=='nt' else 'esbuild')
    with tarfile.open(fileobj=io.BytesIO(package),mode='r:gz') as t:
        compiler.write_bytes(t.extractfile('package/esbuild.exe' if os.name=='nt' else 'package/bin/esbuild').read())
    compiler.chmod(0o755)
    require(subprocess.check_output([compiler,'--version']).strip()==b'0.28.2','esbuild version')
    runtime=download('https://nodejs.org/dist/v26.15.1/node-v26.15.1-win-x64.zip','node-windows.zip',
                     'd2547f11d5f9b9d227c73ae32ce7c47ea9acfdf1fe77421268909c5e0c37de1e')
    with zipfile.ZipFile(io.BytesIO(runtime)) as z:
        NODE.write_bytes(z.read('node-v26.15.1-win-x64/node.exe'))
        (RUNTIME/'NODE-LICENSE.txt').write_bytes(z.read('node-v26.15.1-win-x64/LICENSE'))
    require(digest(NODE)=='b1ace379282a421fdd144e7b4b6870bec23daba268f8919e3405b307d7c5500e','node.exe integrity')
    return compiler

def windows_copy(s):
    phrases=[
        ('~/.onrush-upgrade/keys/','%LOCALAPPDATA%/OnRush/XLayer-196/keys/'),
        ('~/.onrush-upgrade','%LOCALAPPDATA%/OnRush/XLayer-196'),
        ('打开抗量子升级.command','OnRush.exe'),('Start OnRush.command','OnRush.exe'),
        ('请解锁钥匙串并从启动器重开','请使用原 Windows 账户重新启动'),
        ('请按 Mac 提示验证身份','请在 Windows 窗口核对地址并确认解锁'),
        ('请使用升级时的 Mac 和登录账户，并核对钥匙串授权','请使用升级时的电脑和 Windows 登录账户，检查 vault 目录'),
        ('口令由 Mac 钥匙串保管','口令由当前 Windows 账户的 DPAPI 保护'),
        ('随机口令保存在本机钥匙串','随机口令由本机 Windows 账户加密，保存在同级 vault 目录'),
        ('写入 Mac 钥匙串','写入 Windows 加密口令文件'),
        ('本机钥匙串','Windows 加密口令文件'),('隔离签名器','受限签名器'),
        ('The password is in Mac Keychain.','The password is protected by Windows DPAPI.'),
        ('its random password in Mac Keychain','its random password in the adjacent vault folder, protected by Windows DPAPI'),
        ('Cannot read Keychain. Use the same Mac and login as during the upgrade and check access permissions.',
         'Cannot read the protected password. Use the original Windows account and check the vault folder.'),
        ('Could not save or verify the Keychain item. Nothing signed. Unlock Keychain and relaunch, or choose manual backup.',
         'Windows could not protect or verify the password. Nothing was signed. Check your login or choose manual backup.'),
        ('Verify your identity when prompted.','Confirm the original address in the local unlock dialog.'),
        ('your Mac Keychain','the DPAPI password file'),('Mac Keychain','the DPAPI password file'),('Use a Mac','Use a Windows PC'),
        ('your Mac','your PC'),('Your Mac','Your PC'),('this Mac','this PC'),
        ('Isolated signer','Restricted signer'),('Mac','Windows'),('Grok 加密抗量子备份','加密抗量子备份')
    ]
    for old,new in phrases: s=s.replace(old,new)
    return s

def change(s,a,b):
    require(a in s,'Review platform adapter for '+a[:60])
    return s.replace(a,b)

def replace_part(s,a,b,replacement):
    start=s.index(a)
    return s[:start]+replacement+s[s.index(b,start):]

def adapt():
    # All cryptography, chain checks, self-funded envelope and receipt validation
    # stay in the shared modules. Only the platform boundary changes for Windows.
    for name in MODULES:
        s=text(ROOT/'src'/(name+'.js'))
        if name=='jobs':
            s=change(s,"'./signer.js'","'./signer.mjs'")
            s=replace_part(s,"env:{PATH:",'\n}))','env:envFor(language),windowsHide:true,')
            s="import {envFor} from './platform.js';\n"+s
        elif name=='signer':
            s=change(s,"process.platform!=='darwin'","process.platform!=='win32'")
            s=change(s,'process.umask(0o077);','')
        elif name=='isolated':
            s="import {launchOffline} from './platform.js';\nexport {launchOffline};\nimport {need} from './upgrade.js';\n"+s[s.index('export function isolated'):]
        elif name=='offline':
            s=s[s.index("import {prepareLocal"):]
            s=change(s,"import {macVault} from './automatic.js';","import {vault,promptLocal,restricted} from './platform.js';")
            s=change(s,"process.platform!=='darwin'","process.platform!=='win32'")
            s=replace_part(s,'process.umask(', 'function abort()',"""restricted();
const en=process.env.ONRUSH_LANG==='en';
const controller=new AbortController();
const ask=(...args)=>promptLocal(controller.signal,...args);
""")
            s=change(s,'vault:macVault(controller.signal)','vault:vault(controller.signal)')
        elif name=='automatic':
            s=s[s.index('import {randomBytes}'):]
            s=replace_part(s,"import {execFile}","import {join}","import {lstat} from 'node:fs/promises';\nimport {storage as root,privateDir} from './platform.js';\n")
            s=replace_part(s,'const helper=', 'const item=', '')
            s=replace_part(s,'function keychain(', 'async function readPrivate(', '')
            s=change(s,'s.uid===process.getuid()&&(s.mode&0o077)===0','!s.isSymbolicLink()')
            s=replace_part(s,'    const folder=', '    // add checks','')
        elif name=='execute':
            s=change(s,"import {homedir} from 'node:os';","import {storage,privateDir} from './platform.js';")
            s=change(s,"join(homedir(),'.onrush-upgrade')","storage")
            s=replace_part(s,'  await mkdir(base,','  const key=plan.sender','  await privateDir(base);\n')
        elif name=='keys':
            s=change(s,'import { open }','import { open,lstat }')
            s=change(s,'  const f=await open(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);',
                     "  const info=await lstat(path);\n  need(info.isFile()&&!info.isSymbolicLink(),'file');\n  const f=await open(path,'r');")
        if name in ['execute','authorize','keys','exit-operation']: s=windows_copy(s)
        write(SRC/'src'/(name+'.js'),s)
    write(SRC/'server.js',text(ROOT/'server.js').split('if(process.argv[1]&&')[0])
    write(SRC/'src/platform.js',text(WIN/'platform.js'))
    write(SRC/'start.js',text(WIN/'start.js'))
    write(SRC/'test.mjs',text(WIN/'test.mjs'))
    write(SRC/'package.json','{"type":"module"}\n')
    for name in WEB:
        s=text(ROOT/'web'/name)
        if not name.endswith('.svg'):
            s=windows_copy(s)
            require(not re.search(r'Mac|Keychain|钥匙串|\.command|\.onrush-upgrade',s),name)
        if name=='i18n.js':
            s=change(s,'  render(saved);',"  render(saved ?? (navigator.language.toLowerCase().startsWith('zh')?'zh':'en'));")
        write(RUNTIME/'web'/name,s)

def bundle(compiler):
    for entry,target in [('start','server'),('src/signer','signer'),('src/offline','offline')]:
        subprocess.run([compiler,entry+'.js','--bundle','--format=esm','--platform=node','--target=node26','--charset=utf8',
          '--banner:js=import {createRequire as onrushRequire} from "node:module";const require=onrushRequire(import.meta.url);',
          '--outfile='+str(RUNTIME/(target+'.mjs'))],cwd=SRC,check=True)
    license_text=[text(ROOT/'THIRD_PARTY.md'),text(ROOT/'vendor/xlayer-pqc/LICENSE-APACHE')]
    for name,p in json.loads(text(ROOT/'package-lock.json'))['packages'].items():
        if name.startswith('node_modules/') and not p.get('link'):
            require(p['resolved'].startswith('https://registry.npmjs.org/') and p['integrity'].startswith('sha512-'),name)
            license_text.extend([name+' '+p['version'],text(ROOT/name/'LICENSE')])
    write(APP/'THIRD-PARTY.txt','\n\n'.join(license_text))
    write(APP/'LICENSE.txt',text(ROOT/'LICENSE'))
    write(APP/'README.txt','\ufeff'+text(WIN/'README.md'))

def compile_launcher():
    # All runtime inputs are pinned in the launcher to detect incomplete or altered extraction.
    inputs=sorted(p for p in RUNTIME.rglob('*') if p.is_file())
    manifest=',\n'.join('"'+digest(p)+' '+p.relative_to(APP).as_posix()+'"' for p in inputs)
    write(OUT/'Payload.cs','internal static class Payload { internal static readonly string[] Files = new string[]{'+manifest+'}; }\n')
    compiler=Path(os.environ['WINDIR'])/'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
    subprocess.run([compiler,'/nologo','/target:exe','/platform:x64','/optimize+','/codepage:65001',
        '/reference:System.Security.dll','/reference:System.Drawing.dll','/reference:System.Windows.Forms.dll',
        '/out:'+str(APP/'OnRush.exe'),WIN/'OnRush.cs',OUT/'Payload.cs'],check=True)
    subprocess.run([APP/'OnRush.exe','--check'],cwd=APP,timeout=65,check=True)

def package():
    files=['OnRush.exe','README.txt','THIRD-PARTY.txt','LICENSE.txt','runtime/node.exe','runtime/NODE-LICENSE.txt',
           'runtime/server.mjs','runtime/signer.mjs','runtime/offline.mjs']+['runtime/web/'+n for n in WEB]
    require(sorted(files)==sorted(p.relative_to(APP).as_posix() for p in APP.rglob('*') if p.is_file()),'Unexpected files')
    target=OUT/(NAME+'.zip')
    with zipfile.ZipFile(target,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        for name in sorted(files):
            path=APP/name
            require(path.resolve()==path and path.is_file(),'Invalid path')
            z.write(path,NAME+'/'+name)
    with zipfile.ZipFile(target) as z:
        require(z.testzip() is None and all(z.read(NAME+'/'+f)==(APP/f).read_bytes() for f in files),'ZIP verification')
    write(OUT/'SHA256SUMS-Windows.txt',digest(target)+'  '+target.name+'\n')
    print('Ready:',len(files),'files',target.name,digest(target))

if __name__=='__main__':
    for d in (SRC/'src',RUNTIME/'web'): d.mkdir(parents=True,exist_ok=True)
    compiler=tools()
    adapt()
    bundle(compiler)
    if os.name=='nt':
        compile_launcher()
        subprocess.run([NODE,SRC/'test.mjs'],cwd=SRC,check=True,timeout=90)
        package()
    else: print('Source bundle only. A Windows runner is required for the final build.')
