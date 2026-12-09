import { monthKey, shiftMonth } from './insights.mjs';

const CATEGORIES = ['Food', 'Groceries', 'Shopping', 'Transportation', 'Entertainment', 'Bills', 'Other'];
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;
const pad = n => String(n).padStart(2, '0');
const validDate = s => typeof s === 'string' && datePattern.test(s) && Number.isFinite(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
const validAmount = n => typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= 99999999.99 && Math.abs(n * 100 - Math.round(n * 100)) < 0.00001;
const goodText = s => typeof s === 'string' && s.trim().length > 0 && s.length <= 100;
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
const fail = (status, message) => json({ message }, status);

// Fictional merchants, amounts and dates; no real account or network is involved.
const expenses = [
  [1, 'Harbor Apartments', 'Bills', 980], [1, 'Juniper Cafe', 'Food', 8.75],
  [2, 'Cedar Market', 'Groceries', 72.34], [3, 'City Transit', 'Transportation', 24],
  [4, 'Olive & Rye', 'Food', 24.80], [5, 'Paper & Pine', 'Shopping', 48.50],
  [6, 'Northstar Mobile', 'Bills', 42], [7, 'Willow Cinema', 'Entertainment', 29.50],
  [8, 'Cedar Market', 'Groceries', 63.12], [9, 'Juniper Cafe', 'Food', 12.25],
  [10, 'Harbor Energy', 'Bills', 65], [11, 'City Transit', 'Transportation', 36],
  [12, 'Olive & Rye', 'Food', 32.40], [13, 'Cedar Market', 'Groceries', 84.73],
  [14, 'Atlas Books', 'Shopping', 38.95], [15, 'Studio Fitness', 'Other', 35],
  [16, 'Juniper Cafe', 'Food', 9.50], [17, 'Evergreen Cinema', 'Entertainment', 35],
  [18, 'Cedar Market', 'Groceries', 91.22], [19, 'Bay Fuel', 'Transportation', 46],
  [20, 'Maple Kitchen', 'Food', 54.80], [21, 'Northstar Internet', 'Bills', 55],
  [22, 'Paper & Pine', 'Shopping', 73.20], [23, 'Juniper Cafe', 'Food', 11.25],
  [24, 'Cedar Market', 'Groceries', 68.12], [25, 'Willow Cinema', 'Entertainment', 25],
  [26, 'Maple Kitchen', 'Food', 38.50], [27, 'City Transit', 'Transportation', 24],
  [28, 'Cedar Market', 'Groceries', 44.72], [28, 'Harbor Home', 'Other', 32],
];

export function createDemoClient(now = new Date()) {
  let nextId = 1;
  const transactions = [];
  const budgets = [];
  const current = monthKey(now);
  const factors = [1.06, .94, 1.12, .98, 1.03, 1];
  for (let offset = -5; offset <= 0; offset++) {
    const month = shiftMonth(current, offset);
    // Compress current-month sample activity into elapsed days. Never seed future dates.
    for (const [day, merchant, category, base] of expenses) {
      const elapsedDay = offset === 0 ? Math.max(1, Math.ceil(day * now.getDate() / 28)) : day;
      transactions.push({id: nextId++, merchant, category, amount: Math.round(base * (merchant === 'Harbor Apartments' ? 1 : factors[offset + 5]) * 100) / 100, transactionDate: `${month}-${pad(elapsedDay)}`});
    }
    for (const [category, amount] of [['Overall', 2400], ['Food', 230], ['Groceries', 450], ['Shopping', 190], ['Transportation', 175], ['Entertainment', 110], ['Bills', 1300], ['Other', 100]]) {
      budgets.push({id: nextId++, month, category, amount});
    }
  }
  // A closed, explicit API adapter. Unknown endpoints fail locally; there is no fetch fallback.
  return async function demoFetch(path, options = {}) {
    if (options.signal?.aborted) throw new DOMException('Request cancelled', 'AbortError');
    const method = (options.method || 'GET').toUpperCase();
    if (path === '/api/transactions' && method === 'GET') return json(transactions);
    if (path === '/api/budgets' && method === 'GET') return json(budgets);
    const tx = typeof path === 'string' && path.match(/^\/api\/transactions(?:\/(\d+))?$/);
    const budget = typeof path === 'string' && path.match(/^\/api\/budgets(?:\/(\d+))?$/);
    if (!tx && !budget) return fail(404, 'This operation is not available in Demo Mode.');
    const match = tx || budget;
    const collection = tx ? transactions : budgets;
    const id = match[1] === undefined ? null : Number(match[1]);
    if (method === 'DELETE' && id !== null) {
      const index = collection.findIndex(item => item.id === id);
      if (index < 0) return fail(404, 'Record not found.');
      collection.splice(index, 1);
      return new Response(null, { status: 204 });
    }
    if (!((tx && ((method === 'POST' && id === null) || (method === 'PUT' && id !== null))) || (budget && method === 'PUT' && id === null))) return fail(405, 'Method not allowed.');
    let input;
    try { input = JSON.parse(options.body); } catch { return fail(400, 'Invalid JSON.'); }
    if (!input || typeof input !== 'object' || !validAmount(input.amount)) return fail(400, 'Invalid amount.');
    if (tx) {
      if (!goodText(input.merchant) || !goodText(input.category) || !validDate(input.transactionDate)) return fail(400, 'Invalid transaction.');
      const record = {id: id ?? nextId++, merchant: input.merchant.trim(), category: input.category.trim(), amount: input.amount, transactionDate: input.transactionDate};
      if (id === null) transactions.push(record);
      else {
        const index = transactions.findIndex(t => t.id === id);
        if (index < 0) return fail(404, 'Transaction not found.');
        transactions[index] = record;
      }
      return json(record, id === null ? 201 : 200);
    }
    if (!monthPattern.test(input.month) || !['Overall', ...CATEGORIES].includes(input.category)) return fail(400, 'Invalid budget.');
    const index = budgets.findIndex(b => b.month === input.month && b.category === input.category);
    const record = {id: index < 0 ? nextId++ : budgets[index].id, month: input.month, category: input.category, amount: input.amount};
    if (index < 0) budgets.push(record); else budgets[index] = record;
    return json(record);
  };
}
