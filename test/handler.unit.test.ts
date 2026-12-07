import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeHandler } from '../api/handler.ts';
import { memoryStore } from './memory-store.ts';

const clock = () => new Date('2026-12-01T00:00:00Z');
const call = (h: ReturnType<typeof makeHandler>, routeKey: string, body?: unknown) =>
  h({ routeKey, pathParameters: { itemId: 'cam-1' }, body: body === undefined ? undefined : JSON.stringify(body) });

test('貸して、延長して、返す', async () => {
  const h = makeHandler(memoryStore(), clock);
  assert.equal((await call(h, 'POST /items/{itemId}/loan', { borrower: 'alice', days: 3 })).statusCode, 201);
  assert.equal((await call(h, 'POST /items/{itemId}/loan', { borrower: 'bob', days: 1 })).statusCode, 409);
  assert.equal((await call(h, 'POST /items/{itemId}/loan/extend', { days: 2 })).statusCode, 200);
  assert.equal((await call(h, 'POST /items/{itemId}/loan/extend', { days: 1 })).statusCode, 400);
  assert.equal((await call(h, 'DELETE /items/{itemId}/loan')).statusCode, 204);
  assert.equal((await call(h, 'GET /items/{itemId}/loan')).statusCode, 404);
});

test('GET /version は、デプロイしたコミットを返す', async () => {
  const h = makeHandler(memoryStore(), clock, 'c0ffee');
  const r = await h({ routeKey: 'GET /version' });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(JSON.parse(r.body), { commit: 'c0ffee' });
});
