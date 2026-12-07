#!/usr/bin/env bash
# gekko.yml の deploy から起動する。今のコミットを、成果物のバケットと、アプリのスタックにデプロイする。
# コミットは GEKKO_COMMIT（gekko のデプロイが渡す）か、git の HEAD を使う。
set -euo pipefail
cd "$(dirname "$0")/.."
. scripts/lib.sh
COMMIT=${GEKKO_COMMIT:-$(git rev-parse HEAD)}

npm ci --no-audit --no-fund
rm -rf dist && mkdir dist
npx esbuild api/handler.ts --bundle --platform=node --target=node24 --format=cjs --outfile=dist/handler.cjs --log-level=warning
(cd dist && python3 -m zipfile -c bundle.zip handler.cjs)

aws cloudformation deploy --stack-name "$STACK-artifacts" --template-file infra/artifacts.yaml --no-fail-on-empty-changeset
BUCKET=$(stack_output "$STACK-artifacts" BucketName)
KEY="lambda/$COMMIT-$(sha256sum dist/bundle.zip | cut -c1-12).zip"
aws s3 cp --only-show-errors dist/bundle.zip "s3://$BUCKET/$KEY"

aws cloudformation deploy --stack-name "$STACK" --template-file infra/app.yaml --capabilities CAPABILITY_IAM \
  --no-fail-on-empty-changeset --parameter-overrides "ArtifactBucket=$BUCKET" "CodeKey=$KEY" "Commit=$COMMIT"
echo "デプロイした: $COMMIT → $(stack_output "$STACK" ApiUrl)"
