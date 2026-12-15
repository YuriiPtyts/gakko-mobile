#!/bin/bash
# EAS custom build: create a device release without an Apple distribution identity.
set -euo pipefail
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
workspace=(ios/*.xcworkspace)
scheme=$(basename "${workspace[0]}" .xcworkspace)
export NODE_ENV=production
xcodebuild -quiet -workspace "${workspace[0]}" -scheme "$scheme" \
  -configuration Release -destination 'generic/platform=iOS' -sdk iphoneos \
  -derivedDataPath "$work/DerivedData" CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO \
  CODE_SIGN_IDENTITY='' COMPILER_INDEX_STORE_ENABLE=NO build
apps=("$work"/DerivedData/Build/Products/Release-iphoneos/*.app)
app=${apps[0]}
test "${#apps[@]}" = 1
test -s "$app/main.jsbundle"
binary=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "$app/Info.plist")
xcrun lipo -verify_arch arm64 "$app/$binary"
mkdir "$work/Payload"
ditto "$app" "$work/Payload/$(basename "$app")"
ditto -c -k --norsrc --keepParent "$work/Payload" GAKKO-unsigned.ipa
unzip -tq GAKKO-unsigned.ipa
