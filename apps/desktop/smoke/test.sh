#!/bin/bash
set -eo pipefail
cd "$(dirname "$0")"/..
(cd ../.. && node scripts/assets.mjs)
pnpm exec vite build smoke --base ./
cp -R ../web/public/python smoke/dist/
pnpm exec tauri build --no-bundle --config '{"identifier":"org.indent.smoke","build":{"beforeBuildCommand":null,"frontendDist":"../smoke/dist"}}'
db="$HOME/Library/Application Support/org.indent.smoke/indent.sqlite"
stamp=$(node -p 'Date.now()')
src-tauri/target/release/indent &
pid=$!
trap 'kill "$pid" || true' EXIT
for i in {1..50}; do
    sleep 1
    if [[ -e "$db" ]]; then
        data=$(sqlite3 "$db" 'select data from profile')
        echo "$data"
        if [[ "$data" == *'"done":true'* ]] && node -e 'process.exit(JSON.parse(process.argv[1]).stamp >= Number(process.argv[2]) ? 0 : 1)' "$data" "$stamp"; then
            node -e 'const {py,boundary,timeout,recover}=JSON.parse(process.argv[1]);require("node:assert")(py.out.trim()==="42" && boundary.out.trim()==="False False False" && timeout.error==="TimeoutError" && recover.out.trim()==="123")' "$data"
            exit 0
        fi
    fi
done
exit 1
