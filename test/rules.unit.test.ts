import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lend, extend, isOverdue, RuleError, MAX_DAYS, MAX_EXTEND_DAYS } from '../api/rules.ts';

const now = new Date('2026-12-01T00:00:00Z');

test('貸し出しの期限は、日数の後になる', () => {
  const loan = lend('cam-1', 'alice', now, 3);
  assert.equal(loan.due, '2026-12-04T00:00:00.000Z');
  assert.equal(loan.extended, false);
});

test('貸し出しは 14 日まで', () => {
  assert.equal(MAX_DAYS, 14);
  assert.doesNotThrow(() => lend('cam-1', 'alice', now, 14));
  assert.throws(() => lend('cam-1', 'alice', now, 15), RuleError);
  assert.doesNotThrow(() => lend('cam-1', 'alice', now, MAX_DAYS));
  assert.throws(() => lend('cam-1', 'alice', now, MAX_DAYS + 1), RuleError);
  assert.throws(() => lend('cam-1', 'alice', now, 0), RuleError);
});

test('延長は 1 回 7 日まで', () => {
  const loan = lend('cam-1', 'alice', now, 3);
  assert.doesNotThrow(() => extend(loan, now, MAX_EXTEND_DAYS));
  assert.throws(() => extend(loan, now, MAX_EXTEND_DAYS + 1), RuleError);
});

test('借りる人がいなければ貸さない', () => {
  assert.throws(() => lend('cam-1', ' ', now, 1), RuleError);
});

test('延長は 1 回まで', () => {
  const once = extend(lend('cam-1', 'alice', now, 3), now, 2);
  assert.equal(once.due, '2026-12-06T00:00:00.000Z');
  assert.throws(() => extend(once, now, 1), RuleError);
});

test('期限を過ぎた貸し出しは延長できない', () => {
  const loan = lend('cam-1', 'alice', now, 1);
  const later = new Date('2026-12-03T00:00:00Z');
  assert.equal(isOverdue(loan, later), true);
  assert.throws(() => extend(loan, later, 1), RuleError);
});
