# sample-api

**この文書の読み手:** gekko のデモで、このリポジトリを変える開発者と承認者。備品の貸し出しを扱う小さな API で、gekko がつなぐ対象のリポジトリの見本である。

## 要旨
- **何か:** 備品を貸し、1 回だけ延長し、返す API。決まりは [api/rules.ts](api/rules.ts) にある。
- **テスト:** [gekko.yml](gekko.yml) の test が、型の検査、単体テスト、テスト用の本物のテーブルに対する結合テストを走らせる。
- **テスト用の資源:** [infra/test-resources.yaml](infra/test-resources.yaml) の DynamoDB のテーブル。結合テストは、環境変数 `TEST_TABLE_NAME` でテーブルを受け取る。
- **デプロイ:** gekko.yml の deploy、verify、running_version が、[scripts/](scripts/) のスクリプトを起動する。スタックは 2 つで、どちらも使った分だけの課金である。

## 手元で走らせる
Node.js 24 以上で、`npm ci` の後に `npm run test:unit` を走らせる。結合テストは、テスト用のテーブルと AWS の資格情報が要る。

## デプロイと確かめ
ふだんは gekko のリリースが、gekko.yml のコマンドで行う。手元から流すときは、AWS の資格情報を有効にして、次を走らせる。

| コマンド | すること |
|---|---|
| `scripts/deploy.sh` | 今のコミットをバンドルし、[infra/artifacts.yaml](infra/artifacts.yaml)（バンドルのバケット）と [infra/app.yaml](infra/app.yaml)（テーブル、Lambda、HTTP API）をデプロイする |
| `scripts/smoke.sh` | 動いているコミットがデプロイしたものかと、貸して返す流れを確かめる |
| `scripts/running-version.sh` | 動いている API に尋ね、そのコミットの ID を出す |

スタックの名前は既定で `sample-api` と `sample-api-artifacts` で、`SAMPLE_API_STACK` で変えられる。片付けるときは、バケットを空にしてから、2 つのスタックを消す。
