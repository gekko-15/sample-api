#!/usr/bin/env bash
# gekko.yml の test から起動する。結合テストは、環境変数 TEST_TABLE_NAME のテーブルを使う。
set -euo pipefail
cd "$(dirname "$0")/.."
npm ci --no-audit --no-fund
npm test
