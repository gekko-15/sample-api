// 貸し出しの決まり。延長は 1 回まで、貸し出しも延長も 1 回あたり 7 日まで。
export const MAX_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

export type Loan = {
  itemId: string;
  borrower: string;
  start: string; // UTC の ISO 8601
  due: string;
  extended: boolean;
};

export class RuleError extends Error {}

function checkDays(days: number): void {
  if (!Number.isInteger(days) || days < 1 || days > MAX_DAYS) {
    throw new RuleError(`日数は 1 から ${MAX_DAYS} の整数にする: ${days}`);
  }
}

export function lend(itemId: string, borrower: string, now: Date, days: number): Loan {
  checkDays(days);
  if (borrower.trim() === '') throw new RuleError('借りる人を指定する');
  return {
    itemId,
    borrower,
    start: now.toISOString(),
    due: new Date(now.getTime() + days * DAY_MS).toISOString(),
    extended: false,
  };
}

export function extend(loan: Loan, now: Date, days: number): Loan {
  checkDays(days);
  if (loan.extended) throw new RuleError('延長は 1 回まで');
  if (now.getTime() > Date.parse(loan.due)) throw new RuleError('返却の期限を過ぎた貸し出しは延長できない');
  return { ...loan, due: new Date(Date.parse(loan.due) + days * DAY_MS).toISOString(), extended: true };
}

export function isOverdue(loan: Loan, now: Date): boolean {
  return now.getTime() > Date.parse(loan.due);
}
