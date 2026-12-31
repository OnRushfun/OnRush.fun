// The only protocol is add+readback or a locally authenticated read.
// The item ID is public. Secrets travel through anonymous pipes, never argv.
#import <Foundation/Foundation.h>
#import <LocalAuthentication/LocalAuthentication.h>
#import <Security/Security.h>
#import <unistd.h>
#import <sys/resource.h>

static NSString *const service = @"ONRUSH X Layer 196 · 自动备份";
static BOOL validID(NSString *item) {
    NSPredicate *predicate = [NSPredicate predicateWithFormat:@"SELF MATCHES %@",@"^0x[0-9a-f]{40}/0x[0-9a-f]{64}$"];
    return item.length==109 && [predicate evaluateWithObject:item];
}
static BOOL validSecret(NSData *secret){
    if(secret.length!=64)return NO;
    const unsigned char *p=secret.bytes;
    for(NSUInteger i=0;i<64;i++){
        if(!(('0'<=p[i]&&p[i]<='9')||('a'<=p[i]&&p[i]<='f')))return NO;
    }
    return YES;
}
static BOOL allowRead(NSString *item){
    LAContext *ctx = [[LAContext alloc] init];
    if (![ctx canEvaluatePolicy:LAPolicyDeviceOwnerAuthentication error:nil]) return NO;
    dispatch_semaphore_t signal = dispatch_semaphore_create(0);
    __block BOOL approved = NO;
    BOOL en = [[[NSProcessInfo processInfo] environment][@"ONRUSH_LANG"] isEqualToString:@"en"];
    NSString *message = en ? @"Unlock the ONRUSH post-quantum backup for %@. Only approve if you requested an exit." : @"ONRUSH 请求解锁 %@ 的抗量子备份。仅在你主动发起退出时允许。";
    NSString *reason = [NSString stringWithFormat:message,[item substringToIndex:42]];
    [ctx evaluatePolicy:LAPolicyDeviceOwnerAuthentication localizedReason:reason reply:^(BOOL success,NSError *error) {
        approved=success;
        dispatch_semaphore_signal(signal);
    }];
    long timedOut=dispatch_semaphore_wait(signal,dispatch_time(DISPATCH_TIME_NOW,120LL*NSEC_PER_SEC));
    [ctx invalidate];
    return !timedOut && approved;
}
static NSData *copySecret(NSDictionary *query) {
    NSMutableDictionary *lookup = [query mutableCopy];
    lookup[(__bridge id)kSecReturnData]=@YES;
    lookup[(__bridge id)kSecMatchLimit]=(__bridge id)kSecMatchLimitOne;
    CFTypeRef value = NULL;
    OSStatus status = SecItemCopyMatching((__bridge CFDictionaryRef)lookup,&value);
    if (status!=errSecSuccess || value==NULL) return nil;
    return CFBridgingRelease(value);
}
static BOOL addAndCheck(NSDictionary *query,NSData *secret,NSString *label) {
    if(!validSecret(secret))return NO;
    NSMutableDictionary *add=[query mutableCopy];
    add[(__bridge id)kSecAttrLabel]=label;
    add[(__bridge id)kSecValueData]=secret;
    // Add only. A duplicate cannot be used to read or replace the old secret.
    if(SecItemAdd((__bridge CFDictionaryRef)add,NULL)!=errSecSuccess)return NO;
    return [secret isEqualToData:copySecret(query)];
}
int main(int argc,const char *argv[]){
    struct rlimit zero={0,0};
    setrlimit(RLIMIT_CORE,&zero);
    @autoreleasepool {
        if(argc==2 && !strcmp(argv[1],"selftest")){
            // Only a fresh diagnostic item, distinct service, no wallet data, no auth dialog.
            NSString *identifier = [[NSUUID UUID] UUIDString];
            NSDictionary *query=@{(__bridge id)kSecClass:(__bridge id)kSecClassGenericPassword,
                (__bridge id)kSecAttrService:@"ONRUSH diagnostic · temporary",
                (__bridge id)kSecAttrAccount:identifier};
            NSData *secret=[[@"0123456789abcdef" stringByPaddingToLength:64 withString:@"89abcdef" startingAtIndex:0] dataUsingEncoding:NSASCIIStringEncoding];
            if(!addAndCheck(query,secret,@"ONRUSH · temporary test"))return 21;
            BOOL refused=!addAndCheck(query,secret,@"ONRUSH · temporary test");
            if(SecItemDelete((__bridge CFDictionaryRef)query)!=errSecSuccess)return 22;
            if(!refused || copySecret(query))return 23;
            LAContext *ctx=[[LAContext alloc] init];
            if(![ctx canEvaluatePolicy:LAPolicyDeviceOwnerAuthentication error:nil])return 24;
            return 0;
        }
        if(argc!=3)return 1;
        NSString *item=[NSString stringWithUTF8String:argv[2]];
        if(!validID(item))return 2;
        NSDictionary *query=@{(__bridge id)kSecClass:(__bridge id)kSecClassGenericPassword,
            (__bridge id)kSecAttrService:service,(__bridge id)kSecAttrAccount:item};
        if(!strcmp(argv[1],"add")){
            LAContext *ctx=[[LAContext alloc] init];
            if(![ctx canEvaluatePolicy:LAPolicyDeviceOwnerAuthentication error:nil])return 6;
            NSMutableData *secret=[NSMutableData dataWithLength:64];
            if(fread(secret.mutableBytes,1,64,stdin)!=64 || fgetc(stdin)!=EOF)return 3;
            NSString *label=[NSString stringWithFormat:@"%@ · %@ · %@",service,[item substringWithRange:NSMakeRange(2,8)],[item substringFromIndex:101]];
            BOOL ok=addAndCheck(query,secret,label);
            [secret resetBytesInRange:NSMakeRange(0,64)];
            return ok?0:4;
        }
        if(!strcmp(argv[1],"read")){
            if(isatty(STDOUT_FILENO)||!allowRead(item))return 5;
            NSData *data=copySecret(query);
            if(!validSecret(data))return 4;
            return fwrite(data.bytes,1,64,stdout)==64 ? 0:7;
        }
        return 1;
    }
}
