// OnRush Windows launcher, trusted dialogs and per-user DPAPI vault.
// Build with the .NET Framework compiler. Never put a secret on the command line.
using System;
using System.IO;
using System.Text;
using System.Drawing;
using System.Diagnostics;
using System.Globalization;
using System.Windows.Forms;
using System.Security.Cryptography;
using System.Security.Principal;
using System.Security.AccessControl;
using System.Text.RegularExpressions;
using System.Collections.Generic;
using System.Linq;
using System.Runtime.InteropServices;

internal static class OnRush {
    static readonly string Here = AppDomain.CurrentDomain.BaseDirectory;
    static readonly string Home = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "OnRush", "XLayer-196");
    static readonly UTF8Encoding Utf = new UTF8Encoding(false,true);
    static bool en = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName != "zh";
    static string L(string zh,string english) { return en ? english : zh; }
    static string Title {get {return L("OnRush · 本机签名器 · X Layer 196","OnRush · Local signer · X Layer 196");}}
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();

    static void Check(bool ok) { if (!ok) throw new InvalidOperationException(); }
    static void LocalPath(string path) {
        Check(Regex.IsMatch(path,@"^[A-Za-z]:\\") && !path.Substring(2).Contains(":"));
        var disk = new DriveInfo(Path.GetPathRoot(path));
        Check(disk.DriveType == DriveType.Fixed || disk.DriveType == DriveType.Removable);
        for (string p=path; !String.IsNullOrEmpty(p); p=Path.GetDirectoryName(p)) {
            if (Directory.Exists(p) || File.Exists(p))
                Check((File.GetAttributes(p) & FileAttributes.ReparsePoint)==0);
        }
    }
    static void PrivateDir(string path) {
        LocalPath(path);
        var user = WindowsIdentity.GetCurrent().User;
        if (!Directory.Exists(path)) {
            var acl = new DirectorySecurity();
            acl.SetAccessRuleProtection(true,false);
            acl.SetOwner(user);
            acl.AddAccessRule(new FileSystemAccessRule(user, FileSystemRights.FullControl,
                InheritanceFlags.ContainerInherit | InheritanceFlags.ObjectInherit,
                PropagationFlags.None, AccessControlType.Allow));
            Directory.CreateDirectory(path,acl);
        }
        LocalPath(path);
        var actual = Directory.GetAccessControl(path);
        Check(actual.AreAccessRulesProtected && actual.GetOwner(typeof(SecurityIdentifier)).Equals(user));
        foreach (FileSystemAccessRule rule in actual.GetAccessRules(true,true,typeof(SecurityIdentifier)))
            if (rule.AccessControlType==AccessControlType.Allow) Check(rule.IdentityReference.Equals(user));
    }
    static void Setup() {
        Check(Environment.Is64BitProcess);
        PrivateDir(Path.GetDirectoryName(Home));
        PrivateDir(Home);
        PrivateDir(Path.Combine(Home,"keys"));
        PrivateDir(Path.Combine(Home,"vault"));
    }
    static string StorePath(string id) {
        Check(Regex.IsMatch(id,@"\A0x[0-9a-f]{40}/0x[0-9a-f]{64}\z"));
        var path=Path.Combine(Home,"vault",id.Replace('/','-')+".dpapi");
        LocalPath(path);
        return path;
    }
    static byte[] ReadProtected(string id) {
        var file=new FileInfo(StorePath(id));
        Check(file.Length>0 && file.Length<8192);
        byte[] secret=ProtectedData.Unprotect(File.ReadAllBytes(file.FullName),Utf.GetBytes("OnRush-196/"+id),DataProtectionScope.CurrentUser);
        Check(secret.Length==64);
        return secret;
    }
    static void Store(string id,byte[] secret) {
        Check(secret.Length==64 && secret.All(c=>(c>=48 && c<=57)||(c>=97 && c<=102)));
        byte[] blob=ProtectedData.Protect(secret,Utf.GetBytes("OnRush-196/"+id),DataProtectionScope.CurrentUser);
        using (var f=new FileStream(StorePath(id), FileMode.CreateNew, FileAccess.Write,FileShare.None)) {
            f.Write(blob,0,blob.Length); f.Flush(true);
        }
        byte[] recovered=ReadProtected(id);
        try { Check(secret.SequenceEqual(recovered)); } finally { Array.Clear(recovered,0,recovered.Length); }
    }
    static byte[] Input(int max) {
        using(var stream=Console.OpenStandardInput())
        using(var mem=new MemoryStream()) {
            int ch;
            while((ch=stream.ReadByte())!=-1){Check(mem.Length<max);mem.WriteByte((byte)ch);}
            byte[] result=mem.ToArray();
            Array.Clear(mem.GetBuffer(),0,(int)mem.Length);
            return result;
        }
    }
    static void Reply(byte[] data) {
        try {using(var stream=Console.OpenStandardOutput()){stream.Write(data,0,data.Length);stream.Flush();}}
        finally {Array.Clear(data,0,data.Length);}
    }
    static string FileChoice(bool save,string text,string name) {
        using(FileDialog dlg=save?(FileDialog)new SaveFileDialog():new OpenFileDialog()) {
            dlg.Title=text.Replace("\n"," ").Replace("\r"," ");
            dlg.Filter=L("加密 JSON 文件|*.json|所有文件|*.*","Encrypted JSON|*.json|All files|*.*");
            dlg.RestoreDirectory=true;dlg.DereferenceLinks=false;dlg.AddExtension=save;
            if(save){Check(Regex.IsMatch(name,@"^pq-key-[a-fA-F0-9]{8}\.json$"));dlg.FileName=name;}
            if(dlg.ShowDialog()!=DialogResult.OK) return null;
            var file=Path.GetFullPath(dlg.FileName);LocalPath(file);
            if(save)Check(!File.Exists(file));
            return file;
        }
    }
    static string Dialog(string kind, string text, string option) {
        if(kind=="pick"||kind=="save")return FileChoice(kind=="save",text,option);
        bool masked=kind=="secret" || kind=="temporary";
        bool input=masked || kind=="confirm" || kind=="exit";
        string[] choices;
        switch(kind){
            case "source":choices=new[]{"Keystore V3",L("临时使用私钥","Use private key")};break;
            case "mode":choices=new[]{L("使用已有备份","Restore backup"),L("创建加密备份","Create backup")};break;
            case "temporary":choices=new[]{L("核对地址","Check address")};break;
            case "secret":choices=new[]{L("下一步","Next")};break;
            case "quickConfirm":choices=new[]{L("确认升级并提交","Upgrade and submit")};break;
            case "confirm":choices=new[]{L("签名并提交主网","Sign and send")};break;
            case "exit":choices=new[]{L("签署真实退出","Sign exit")};break;
            case "unlock":choices=new[]{L("解锁备份","Unlock backup")};break;
            default:throw new InvalidOperationException();
        }
        using(var form=new Form())
        using(var font=new Font("Segoe UI",10f))
        using(var timer=new System.Windows.Forms.Timer()){
            form.Font=font;form.Text=Title;
            var area=Screen.PrimaryScreen.WorkingArea;
            int width=Math.Min(650,area.Width-54);
            int h=Math.Min(area.Height-92,Math.Max(input?316:252,128+text.Length/54*29+text.Count(c=>c=='\n')*24));
            form.ClientSize=new Size(width,h);
            form.StartPosition=FormStartPosition.CenterScreen;
            form.MinimizeBox=false;form.MaximizeBox=false;form.FormBorderStyle=FormBorderStyle.FixedDialog;
            form.TopMost=true;
            var body=new TextBox { Multiline=true, ReadOnly=true, BorderStyle=BorderStyle.None, ScrollBars=ScrollBars.Vertical,
                WordWrap=true, TabStop=false, Text=text.Replace("\n","\r\n"), Left=20, Top=18, Width=width-40, Height=h-(input?134:88)};
            form.Controls.Add(body);
            var box=new TextBox { UseSystemPasswordChar=masked, MaxLength=kind=="temporary"?66:1024, Left=20,Top=h-101,Width=width-40,ShortcutsEnabled=true };
            if(input)form.Controls.Add(box);else box.Dispose();
            var controls=new FlowLayoutPanel {Left=16,Top=h-60,Width=width-32,Height=55,FlowDirection=FlowDirection.RightToLeft,WrapContents=false};
            string result=null;
            foreach(var choice in choices){
                var label=choice;
                var b=new Button {Text=label, AutoSize=true, MinimumSize=new Size(125,38), Padding=new Padding(7,1,7,1)};
                b.Click+=(s,e)=>{ if(input&&box.TextLength==0)return; result=input?box.Text:label; form.Close(); };
                controls.Controls.Add(b);
            }
            var cancel=new Button { Text=L("取消","Cancel"),DialogResult=DialogResult.Cancel,AutoSize=true,MinimumSize=new Size(98,38)};
            controls.Controls.Add(cancel);form.Controls.Add(controls);
            form.CancelButton=cancel;
            form.Shown+=(s,e)=>{form.Activate();if(input)box.Focus();else cancel.Focus();};
            timer.Interval=180000;timer.Tick+=(s,e)=>form.Close();timer.Start();
            form.ShowDialog();timer.Stop();
            if(input)box.Clear();
            return result;
        }
    }
    static void CheckPayload(){
        // The build emits a digest for each executable input, including the runtime.
        foreach(string entry in Payload.Files){
            string name=entry.Substring(65);
            string path=Path.Combine(Here,name);
            LocalPath(path);
            using(var sha=SHA256.Create())
            using(var file=File.OpenRead(path)){
                Check(BitConverter.ToString(sha.ComputeHash(file)).Replace("-","").ToLowerInvariant()==entry.Substring(0,64));
            }
        }
    }
    static int Start(bool probe){
        CheckPayload();
        Setup();
        string runtime=Path.Combine(Here,"runtime");
        var info=new ProcessStartInfo(Path.Combine(runtime,"node.exe"),probe?"server.mjs --check":"server.mjs --open");
        info.WorkingDirectory=runtime;info.UseShellExecute=false;
        info.EnvironmentVariables.Clear();
        foreach(string key in new[]{"SystemRoot","WINDIR","USERPROFILE","LOCALAPPDATA","TEMP","TMP","ProgramFiles","ProgramFiles(x86)"}){
            var val=Environment.GetEnvironmentVariable(key);
            if(!String.IsNullOrEmpty(val))info.EnvironmentVariables[key]=val;
        }
        info.EnvironmentVariables["PATH"]=Environment.SystemDirectory;
        info.EnvironmentVariables["ONRUSH_HOME"]=Home;
        info.EnvironmentVariables["ONRUSH_LANG"]=en?"en":"zh";
        using(var child=Process.Start(info)){child.WaitForExit();return child.ExitCode;}
    }
    static void SelfTest(){
        CheckPayload();Setup();
        var id="0x"+Guid.NewGuid().ToString("N")+"00000000/0x"+Guid.NewGuid().ToString("N")+Guid.NewGuid().ToString("N");
        var sample=Utf.GetBytes(Guid.NewGuid().ToString("N")+Guid.NewGuid().ToString("N"));
        Store(id,sample);
        try {
            bool refused=false;
            try{Store(id,sample);}catch(IOException){refused=true;}
            Check(refused && ReadProtected(id).SequenceEqual(sample));
        } finally{File.Delete(StorePath(id));Array.Clear(sample,0,sample.Length);}
        Console.WriteLine("Windows ACL, DPAPI, duplicate refusal and payload integrity passed.");
    }
    [STAThread] static int Main(string[] args) {
        try {
            SetProcessDPIAware();
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            if(args.Length==0)return Start(false);
            if(args.Length==1&&args[0]=="--check"){SelfTest();return Start(true);}
            Check(args.Length>=3 && (args[1]=="en"||args[1]=="zh"));
            en=args[1]=="en";
            if(args[0]=="ask"){
                var text=Utf.GetString(Input(10000));
                var value=Dialog(args[2],text,args.Length==4?args[3]:"");
                if(String.IsNullOrEmpty(value))return 5;
                Reply(Utf.GetBytes(value));return 0;
            }
            string id=args[2];
            Setup();StorePath(id);
            if(args[0]=="add"){
                var secret=Input(64);
                try{Store(id,secret);}finally{Array.Clear(secret,0,secret.Length);}
                return 0;
            }
            if(args[0]=="read"){
                string prompt=L("仅在你主动发起退出时解锁这份抗量子备份。请核对原地址和公钥哈希。","Unlock this backup only for an exit you initiated. Check the original address and public key hash.");
                if(Dialog("unlock",prompt+"\n"+id.Replace("/","\n"),"")==null)return 5;
                Reply(ReadProtected(id));return 0;
            }
            return 2;
        }catch(Exception e){
            if(args.Length==0)MessageBox.Show(L("启动失败，请检查完整解压、文件校验和本机账户权限。请勿关闭系统安全防护。","Startup failed. Check extraction, package integrity and user permissions. Keep Windows protection enabled."),Title,MessageBoxButtons.OK,MessageBoxIcon.Warning);
            if(args.Length==1)Console.Error.WriteLine("Windows check failed: "+e.GetType().Name+" "+e.StackTrace);
            return 2;
        }
    }
}
