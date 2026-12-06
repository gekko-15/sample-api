// 単体テスト用の、メモリーに置く LoanStore。
import { ConflictError, type LoanStore } from '../api/store.ts';
import type { Loan } from '../api/rules.ts';

export function memoryStore(): LoanStore {
  const m = new Map<string, Loan>();
  return {
    async get(id) { return m.get(id); },
    async create(l) { if (m.has(l.itemId)) throw new ConflictError('貸し出し中'); m.set(l.itemId, l); },
    async replace(b, a) {
      const cur = m.get(b.itemId);
      if (!cur || cur.due !== b.due || cur.extended !== b.extended) throw new ConflictError('変わった');
      m.set(a.itemId, a);
    },
    async remove(id) { if (!m.delete(id)) throw new ConflictError('貸し出されていない'); },
  };
}
