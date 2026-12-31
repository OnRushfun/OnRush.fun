#!/bin/zsh -f
set -eu
umask 077
open_flag=--open
if [[ "${1:-}" == --english ]]; then open_flag=--open-en; fi
cd "${0:A:h}"
export PATH=/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin:/usr/local/bin
if [[ "$(/usr/bin/uname -s)" != Darwin || ! -x /usr/bin/sandbox-exec ]]; then
  echo 'This release requires macOS with sandbox-exec. · 本版本需要支持 sandbox-exec 的 macOS。已停止启动。'
  exit 1
fi
node_dir=''
for dir in /opt/homebrew/opt/node@24/bin /usr/local/opt/node@24/bin /opt/homebrew/bin /usr/local/bin "$HOME"/.nvm/versions/node/v*/bin(NOn); do
  if [[ -x "$dir/node" && -x "$dir/npm" ]] && /usr/bin/env -i PATH="$dir:$PATH" HOME="$HOME" "$dir/node" -e 'const [m,n]=process.versions.node.split(".").map(Number);process.exit(m>24||m===24&&n>=8?0:1)'; then
    node_dir="$dir"
    break
  fi
done
if [[ -z "$node_dir" ]]; then
  echo 'Install Node.js 24.8 or later. · 请先从 https://nodejs.org/ 安装 Node.js 24.8 或更高版本。'
  exit 1
fi
export PATH="$node_dir:$PATH"
if ! /usr/bin/env -i PATH=/usr/bin:/bin:/usr/sbin:/sbin HOME="$HOME" /bin/sh native/build.sh; then
  echo 'Keychain build failed. Check Apple Command Line Tools. · 钥匙串组件编译失败。请确认已安装 Apple Command Line Tools。'
  exit 1
fi
if [[ ! -d node_modules/viem || ! -d node_modules/ox || ! -d node_modules/xlayer-pqc || ! -f node_modules/.onrush-lock ]] || ! /usr/bin/cmp -s package-lock.json node_modules/.onrush-lock; then
  echo 'Installing locked dependencies with scripts disabled. · 正在按锁文件安装依赖，已禁用安装脚本…'
  /usr/bin/env -i PATH="$PATH" HOME="$HOME" npm ci --omit=dev --no-audit --ignore-scripts --no-fund --userconfig=/dev/null --registry=https://registry.npmjs.org
  /bin/cp package-lock.json node_modules/.onrush-lock
fi
echo 'Keep Terminal open. Press Control+C to stop. · 请保留此窗口。按 Control+C 停止服务。仅在你主动发起操作后核对本机签名窗口。'
exec /usr/bin/env -i PATH="$PATH" HOME="$HOME" node server.js "$open_flag"
