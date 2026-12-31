on run argv
  set stepKind to item 1 of argv
  set promptText to item 2 of argv
  set windowTitle to "ONRUSH · Local signer · X Layer 196"
  activate
  if stepKind is "source" then
    return button returned of (display dialog promptText buttons {"Cancel", "Keystore V3", "Use private key"} default button 1 cancel button 1 with title windowTitle giving up after 120)
  else if stepKind is "temporary" then
    return text returned of (display dialog promptText default answer "" with hidden answer buttons {"Cancel", "Check address"} default button 1 cancel button 1 with title windowTitle with icon caution giving up after 180)
  else if stepKind is "pick" then
    return POSIX path of (choose file with prompt promptText)
  else if stepKind is "save" then
    set fileName to item 3 of argv
    return POSIX path of (choose file name with prompt promptText default name fileName)
  else if stepKind is "secret" then
    return text returned of (display dialog promptText default answer "" with hidden answer buttons {"Cancel", "Next"} default button 2 cancel button 1 with title windowTitle giving up after 180)
  else if stepKind is "exit" then
    return text returned of (display dialog promptText default answer "" buttons {"Cancel", "Sign exit"} default button 1 cancel button 1 with title windowTitle with icon caution giving up after 120)
  else if stepKind is "quickConfirm" then
    return button returned of (display dialog promptText buttons {"Cancel", "Upgrade and submit"} default button 1 cancel button 1 with title windowTitle with icon caution giving up after 120)
  else if stepKind is "confirm" then
    return text returned of (display dialog promptText default answer "" buttons {"Cancel", "Sign and send"} default button 1 cancel button 1 with title windowTitle with icon caution giving up after 120)
  else if stepKind is "mode" then
    return button returned of (display dialog promptText buttons {"Cancel", "Restore backup", "Create backup"} default button 1 cancel button 1 with title windowTitle giving up after 120)
  end if
  error "Unknown action"
end run
