#!/usr/bin/env bash
# gekko.yml の running_version から起動する。動いている API に尋ね、そのコミットの ID を 1 行で出す。
# スタックの記述でなく、動いているものに尋ねる。デプロイされていなければ、終了コード 3 で終わる。
set -euo pipefail
cd "$(dirname "$0")/.."
. scripts/lib.sh
URL=$(stack_output "$STACK" ApiUrl 2>/dev/null || true)
if [ -z "$URL" ] || [ "$URL" = None ]; then echo "デプロイされていない: $STACK" >&2; exit 3; fi
curl -fsS --max-time 10 "$URL/version" | node -e 'process.stdout.write(JSON.parse(require("fs").readFileSync(0,"utf8")).commit + "\n")'
