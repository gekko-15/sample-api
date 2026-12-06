// 貸し出しを DynamoDB に置く。キーに接頭辞を付け、テストどうしが干渉しないようにする。
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import type { Loan } from './rules.ts';

export class ConflictError extends Error {}

export type LoanStore = {
  get(itemId: string): Promise<Loan | undefined>;
  create(loan: Loan): Promise<void>;
  replace(before: Loan, after: Loan): Promise<void>;
  remove(itemId: string): Promise<void>;
};

export type DynamoStoreOptions = {
  tableName: string;
  keyPrefix?: string;
  ttlSeconds?: number; // テストのデータを TTL で消すときに付ける
  client?: DynamoDBDocumentClient;
};

export function dynamoStore(opts: DynamoStoreOptions): LoanStore {
  const db = opts.client ?? DynamoDBDocumentClient.from(new DynamoDBClient({}));
  const TableName = opts.tableName;
  const pk = (itemId: string) => `${opts.keyPrefix ?? ''}item#${itemId}`;
  const ttl = () => (opts.ttlSeconds ? { expiresAt: Math.floor(Date.now() / 1000) + opts.ttlSeconds } : {});
  const conflict = (e: unknown, msg: string): never => {
    if ((e as { name?: string }).name === 'ConditionalCheckFailedException') throw new ConflictError(msg);
    throw e;
  };

  return {
    async get(itemId) {
      const r = await db.send(new GetCommand({ TableName, Key: { pk: pk(itemId) }, ConsistentRead: true }));
      if (!r.Item) return undefined;
      const { itemId: id, borrower, start, due, extended } = r.Item as Loan;
      return { itemId: id, borrower, start, due, extended };
    },
    async create(loan) {
      try {
        await db.send(new PutCommand({
          TableName, Item: { pk: pk(loan.itemId), ...loan, ...ttl() },
          ConditionExpression: 'attribute_not_exists(pk)',
        }));
      } catch (e) { conflict(e, `備品 ${loan.itemId} は貸し出し中`); }
    },
    async replace(before, after) {
      try {
        await db.send(new PutCommand({
          TableName, Item: { pk: pk(after.itemId), ...after, ...ttl() },
          ConditionExpression: '#due = :due AND #ext = :ext',
          ExpressionAttributeNames: { '#due': 'due', '#ext': 'extended' },
          ExpressionAttributeValues: { ':due': before.due, ':ext': before.extended },
        }));
      } catch (e) { conflict(e, `備品 ${before.itemId} の貸し出しは、ほかの操作で変わった`); }
    },
    async remove(itemId) {
      try {
        await db.send(new DeleteCommand({ TableName, Key: { pk: pk(itemId) }, ConditionExpression: 'attribute_exists(pk)' }));
      } catch (e) { conflict(e, `備品 ${itemId} は貸し出されていない`); }
    },
  };
}
