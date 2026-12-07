#!/usr/bin/env bash
# gekko.yml の verify から起動する。動いているコミットがデプロイしたものかと、貸して返す流れを確かめる。
# 1 つでも外れたら、終了コード 1 で終わる。使った備品の貸し出しは、最後に返して消す。
set -euo pipefail
cd "$(dirname "$0")/.."
. scripts/lib.sh
EXPECT=${GEKKO_COMMIT:-$(git rev-parse HEAD)}
URL=$(stack_output "$STACK" ApiUrl)
fail=0
check() { # $1: 名前、$2: 期待、$3: 結果
  if [ "$2" = "$3" ]; then echo "[合格] $1"; else echo "[不合格] $1（期待 $2、結果 $3）"; fail=1; fi
}
code() { curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$@"; }

check "動いているコミット" "$EXPECT" "$(scripts/running-version.sh)"
ITEM="smoke-$(date +%s)-$RANDOM"
check "貸す" 201 "$(code -X POST -H 'content-type: application/json' -d '{"borrower":"smoke","days":1}' "$URL/items/$ITEM/loan")"
check "貸し出しを読む" 200 "$(code "$URL/items/$ITEM/loan")"
check "返す" 204 "$(code -X DELETE "$URL/items/$ITEM/loan")"
check "返した後は貸し出されていない" 404 "$(code "$URL/items/$ITEM/loan")"
exit $fail
