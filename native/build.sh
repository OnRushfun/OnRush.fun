#!/bin/sh
set -eu
cd "$(dirname "$0")"
umask 077
if [ -x ONRUSH-Keychain ] && [ ONRUSH-Keychain -nt Keychain.m ] && [ ONRUSH-Keychain -nt build.sh ] && /usr/bin/codesign --verify --strict ONRUSH-Keychain 2>/dev/null; then exit 0; fi
/usr/bin/xcode-select -p >/dev/null 2>&1 || exit 1
tmp=$(/usr/bin/mktemp -d "./build.XXXXXXXX")
/usr/bin/clang -fobjc-arc -O2 -fblocks -framework Foundation -framework Security -framework LocalAuthentication -o "$tmp/ONRUSH-Keychain" Keychain.m
/usr/bin/codesign --force --options runtime --sign - --identifier local.onrush.keychain "$tmp/ONRUSH-Keychain"
/usr/bin/codesign --verify --strict "$tmp/ONRUSH-Keychain"
/bin/mv "$tmp/ONRUSH-Keychain" ONRUSH-Keychain
/bin/rmdir "$tmp"
