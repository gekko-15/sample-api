// テスト用の本物のテーブルに対する結合テスト。テーブルは infra/test-resources.yaml にある。
// TEST_TABLE_NAME がなければ失敗させる。黙って飛ばすと、結合テストを走らせずに合格になるため。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { dynamoStore, ConflictError } from '../api/store.ts';
import { lend, extend } from '../api/rules.ts';

const tableName = process.env.TEST_TABLE_NAME;
// 走らせるごとにキーの接頭辞を分け、並行して走らせても干渉しないようにする。データは 1 時間で TTL により消える。
const store = dynamoStore({ tableName: tableName ?? '', keyPrefix: `test#${randomUUID()}#`, ttlSeconds: 3600 });
const now = new Date();

test('TEST_TABLE_NAME が渡されている', () => {
  assert.ok(tableName, 'TEST_TABLE_NAME がない');
});

test('貸し出しを置いて読み、二重の貸し出しを拒む', async () => {
  const loan = lend('cam-1', 'alice', now, 3);
  await store.create(loan);
  assert.deepEqual(await store.get('cam-1'), loan);
  await assert.rejects(store.create(lend('cam-1', 'bob', now, 1)), ConflictError);
});

test('古い貸し出しを元にした延長は拒む', async () => {
  const loan = lend('cam-2', 'alice', now, 3);
  await store.create(loan);
  const once = extend(loan, now, 2);
  await store.replace(loan, once);
  await assert.rejects(store.replace(loan, extend(loan, now, 1)), ConflictError);
  await store.remove('cam-2');
  assert.equal(await store.get('cam-2'), undefined);
});
