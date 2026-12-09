import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoClient } from '../src/demoClient.mjs';
import { buildInsights } from '../src/insights.mjs';
import { monthSeries } from '../src/heritageData.mjs';
import { previewCSV } from '../src/csvImport.mjs';

const now = new Date(2026, 11, 9, 12);
const call = (client, path, method, body) => client(path, { method, body: JSON.stringify(body) });
const get = async (client, path) => (await client(path)).json();
const sample = {merchant:'Demo test', category:'Food', amount:12.34, transactionDate:'2026-12-09'};

test('six months of valid transactions, budgets, and coherent chart totals', async () => {
  const client = createDemoClient(now);
  const tx = await get(client, '/api/transactions');
  const budgets = await get(client, '/api/budgets');
  assert.equal(tx.length, 180);
  assert.equal(budgets.length, 48);
  assert.equal(new Set(tx.map(t => t.transactionDate.slice(0, 7))).size, 6);
  assert.ok(tx.every(t => t.transactionDate <= '2026-12-09'));
  const report = buildInsights(tx, '2026-12');
  assert.equal(report.excluded, 0);
  assert.equal(report.history.filter(m => m.amount > 0).length, 6);
  assert.equal(report.categories.length, 7);
  assert.equal(monthSeries(tx, now).at(-1).amount, report.total);
});
test('transaction create, edit, delete and CSV import are confined to one demo client', async () => {
  const a = createDemoClient(now), b = createDemoClient(now);
  const before = await get(b, '/api/transactions');
  const created = await call(a, '/api/transactions', 'POST', sample);
  assert.equal(created.status, 201);
  const tx = await created.json();
  assert.equal((await call(a, `/api/transactions/${tx.id}`, 'PUT', {...sample, amount:44})).status, 200);
  assert.equal((await get(a, '/api/transactions')).find(t => t.id === tx.id).amount, 44);
  assert.equal((await call(a, `/api/transactions/${tx.id}`, 'DELETE')).status, 204);
  assert.equal((await call(a, `/api/transactions/${tx.id}`, 'DELETE')).status, 404);
  const [row] = previewCSV('merchant,amount,category,transactionDate\nDemo import,3.21,Food,2026-12-09\n', before);
  assert.ok(!row.error);
  assert.equal((await call(a, '/api/transactions', 'POST', row.data)).status, 201);
  assert.equal((await get(a, '/api/transactions')).length, before.length + 1);
  assert.deepEqual(await get(b, '/api/transactions'), before);
  assert.deepEqual(await get(createDemoClient(now), '/api/transactions'), before);
});
test('budget upsert and deletion preserve isolation and restore on reset', async () => {
  const client = createDemoClient(now);
  const before = await get(client, '/api/budgets');
  const existing = before.find(b => b.month === '2026-12' && b.category === 'Overall');
  const res = await call(client, '/api/budgets', 'PUT', {month:existing.month, category:existing.category, amount:3000});
  assert.equal(res.status, 200);
  assert.equal((await res.json()).id, existing.id);
  assert.equal((await get(client, '/api/budgets')).length, before.length);
  assert.equal((await call(client, `/api/budgets/${existing.id}`, 'DELETE')).status, 204);
  assert.deepEqual(await get(createDemoClient(now), '/api/budgets'), before);
});
test('no network fallback, invalid data rejected, responses cannot mutate internal state', async () => {
  const originalFetch = globalThis.fetch;
  let networkCalls = 0;
  globalThis.fetch = () => { networkCalls++; throw Error('Unexpected real API call'); };
  try {
    const client = createDemoClient(now);
    assert.equal((await client('/api/auth/me')).status, 404);
    assert.equal((await client('/api/auth/logout', {method:'POST'})).status, 404);
    assert.equal((await client('https://example.com/api/transactions')).status, 404);
    assert.equal((await call(client, '/api/transactions', 'POST', {...sample, amount:-1})).status, 400);
    assert.equal((await call(client, '/api/transactions', 'POST', {...sample, transactionDate:'2026-02-30'})).status, 400);
    assert.equal((await call(client, '/api/budgets', 'PUT', {month:'2026-13', category:'Overall', amount:2})).status, 400);
    const data = await get(client, '/api/transactions');
    data[0].merchant = 'Changed outside adapter';
    assert.notEqual((await get(client, '/api/transactions'))[0].merchant, data[0].merchant);
    assert.equal(networkCalls, 0);
  } finally {globalThis.fetch = originalFetch;}
});
