// HTTP API（ペイロードの形式 2.0）の Lambda のハンドラー。
import { lend, extend, RuleError } from './rules.ts';
import { dynamoStore, ConflictError, type LoanStore } from './store.ts';

type Event = { routeKey: string; pathParameters?: Record<string, string | undefined>; body?: string };
type Result = { statusCode: number; headers: Record<string, string>; body: string };

const json = (statusCode: number, body: unknown): Result =>
  ({ statusCode, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

export function makeHandler(store: LoanStore, clock: () => Date = () => new Date(), commit = 'unknown') {
  return async (event: Event): Promise<Result> => {
    // 動いているコミット。gekko の running_version と、リリースの確かめが読む
    if (event.routeKey === 'GET /version') return json(200, { commit });
    const itemId = event.pathParameters?.itemId;
    if (!itemId) return json(400, { error: 'itemId がない' });
    const body = event.body ? JSON.parse(event.body) : {};
    try {
      switch (event.routeKey) {
        case 'GET /items/{itemId}/loan': {
          const loan = await store.get(itemId);
          return loan ? json(200, loan) : json(404, { error: '貸し出されていない' });
        }
        case 'POST /items/{itemId}/loan': {
          const loan = lend(itemId, String(body.borrower ?? ''), clock(), Number(body.days));
          await store.create(loan);
          return json(201, loan);
        }
        case 'POST /items/{itemId}/loan/extend': {
          const before = await store.get(itemId);
          if (!before) return json(404, { error: '貸し出されていない' });
          const after = extend(before, clock(), Number(body.days));
          await store.replace(before, after);
          return json(200, after);
        }
        case 'DELETE /items/{itemId}/loan':
          await store.remove(itemId);
          return json(204, {});
        default:
          return json(404, { error: `知らない経路: ${event.routeKey}` });
      }
    } catch (e) {
      if (e instanceof RuleError) return json(400, { error: e.message });
      if (e instanceof ConflictError) return json(409, { error: e.message });
      throw e;
    }
  };
}

let cached: ReturnType<typeof makeHandler> | undefined;
export const handler = (event: Event) => {
  cached ??= makeHandler(dynamoStore({ tableName: process.env.TABLE_NAME ?? '' }), undefined, process.env.GIT_COMMIT);
  return cached(event);
};
