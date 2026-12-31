on run argv
  set stepKind to item 1 of argv
  set promptText to item 2 of argv
  set windowTitle to "ONRUSH · 本机签名器 · X Layer 196"
  activate
  if stepKind is "source" then
    return button returned of (display dialog promptText buttons {"取消", "Keystore V3", "临时使用私钥"} default button 1 cancel button 1 with title windowTitle giving up after 120)
  else if stepKind is "temporary" then
    return text returned of (display dialog promptText default answer "" with hidden answer buttons {"取消", "核对地址"} default button 1 cancel button 1 with title windowTitle with icon caution giving up after 180)
  else if stepKind is "pick" then
    return POSIX path of (choose file with prompt promptText)
  else if stepKind is "save" then
    set fileName to item 3 of argv
    return POSIX path of (choose file name with prompt promptText default name fileName)
  else if stepKind is "secret" then
    return text returned of (display dialog promptText default answer "" with hidden answer buttons {"取消", "下一步"} default button 2 cancel button 1 with title windowTitle giving up after 180)
  else if stepKind is "exit" then
    return text returned of (display dialog promptText default answer "" buttons {"取消", "签署真实退出"} default button 1 cancel button 1 with title windowTitle with icon caution giving up after 120)
  else if stepKind is "quickConfirm" then
    return button returned of (display dialog promptText buttons {"取消", "确认升级并提交"} default button 1 cancel button 1 with title windowTitle with icon caution giving up after 120)
  else if stepKind is "confirm" then
    return text returned of (display dialog promptText default answer "" buttons {"取消", "签名并提交主网"} default button 1 cancel button 1 with title windowTitle with icon caution giving up after 120)
  else if stepKind is "mode" then
    return button returned of (display dialog promptText buttons {"取消", "使用已有备份", "创建加密备份"} default button 1 cancel button 1 with title windowTitle giving up after 120)
  end if
  error "未知操作"
end run
