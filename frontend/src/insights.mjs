export function monthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}
export function shiftMonth(month, offset) {
  const [year, m] = month.split('-').map(Number);
  return monthKey(new Date(year, m - 1 + offset, 1));
}
export function monthLabel(month) {
  const [year, m] = month.split('-').map(Number);
  return new Date(year, m - 1, 1).toLocaleDateString('en-US', {month: 'short', year: 'numeric'});
}
export function buildInsights(transactions, month) {
  const [year, m] = month.split('-').map(Number);
  const days = new Date(year, m, 0).getDate();
  const valid = transactions.flatMap(t => {
    const date = t.transactionDate;
    const amount = Math.round(Number(t.amount) * 100);
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isSafeInteger(amount) || amount <= 0) return [];
    const parsed = new Date(`${date}T00:00:00Z`);
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return [];
    return [{...t, cents: amount, date}];
  });
  const selected = valid.filter(t => t.date.startsWith(`${month}-`));
  const totals = new Map();
  for (const t of valid) {
    const key = t.date.slice(0, 7);
    totals.set(key, (totals.get(key) || 0) + t.cents);
  }
  const total = totals.get(month) || 0;
  const previous = totals.get(shiftMonth(month, -1)) || 0;
  const categoryTotals = new Map();
  const daily = Array(days).fill(0);
  for (const t of selected) {
    const category = t.category || 'Uncategorized';
    categoryTotals.set(category, (categoryTotals.get(category) || 0) + t.cents);
    daily[Number(t.date.slice(-2)) - 1] += t.cents;
  }
  return {
    total: total / 100,
    previous: previous / 100,
    difference: (total - previous) / 100,
    percentChange: previous ? (total - previous) / previous * 100 : null,
    dailyAverage: total / days / 100,
    count: selected.length,
    excluded: transactions.length - valid.length,
    categories: [...categoryTotals].map(([category, cents]) => ({category, amount: cents / 100, share: total ? cents / total * 100 : 0})).sort((a,b) => b.amount - a.amount),
    daily: daily.map((cents, i) => ({day: String(i + 1), amount: cents / 100})),
    history: Array.from({length: 6}, (_, i) => {
      const key = shiftMonth(month, i - 5);
      return {month: monthLabel(key), amount: (totals.get(key) || 0) / 100};
    }),
    largest: [...selected].sort((a,b) => b.cents - a.cents || b.date.localeCompare(a.date)).slice(0,5),
  };
}
