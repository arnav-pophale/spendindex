export const CATEGORIES = ['Food','Groceries','Shopping','Transportation','Entertainment','Bills','Other'];
export const MAX_ROWS = 500;
export function parseCSV(input) {
  const text = input.replace(/^\uFEFF/, '');
  let rows = [], row = [], field = '', state = 'start';
  const endField = () => { row.push(field); field = ''; state = 'start'; };
  const endRow = () => { endField(); if (row.some(v => v.trim())) rows.push(row); row = []; if (rows.length > MAX_ROWS + 1) throw new Error(`Maximum ${MAX_ROWS} transactions per file.`); };
  for (let i=0; i<text.length; i++) {
    const c = text[i];
    if (state === 'quoted') {
      if (c === '"') { if (text[i+1] === '"') {field += '"'; i++;} else state = 'closed'; }
      else field += c;
      continue;
    }
    if (c === ',') { endField(); continue; }
    if (c === '\n' || c === '\r') { if (c === '\r' && text[i+1] === '\n') i++; endRow(); continue; }
    if (state === 'closed') throw new Error('Unexpected character after a quoted field. Check CSV formatting.');
    if (c === '"') { if (state !== 'start') throw new Error('Unexpected quote in an unquoted field.'); state = 'quoted'; }
    else { field += c; state = 'plain'; }
  }
  if (state === 'quoted') throw new Error('Unclosed quoted field.');
  if (field || row.length || state !== 'start') endRow();
  return rows;
}
function validDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || s.startsWith('0000')) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0,10) === s;
}
export function transactionKey(t) {
  return JSON.stringify([String(t.merchant ?? '').trim().toLowerCase(), Math.round(Number(t.amount)*100), String(t.category ?? '').trim().toLowerCase(), t.transactionDate]);
}
export function previewCSV(text, existing = []) {
  const [header,...records] = parseCSV(text);
  if (!header) throw new Error('CSV is empty.');
  const names = header.map(v => v.trim().toLowerCase());
  const required = ['merchant','amount','category','transactiondate'];
  if (names.length !== 4 || new Set(names).size !== 4 || !required.every(v=>names.includes(v))) throw new Error('Use exactly these headers: merchant,amount,category,transactionDate (any order).');
  if (!records.length) throw new Error('No transaction rows found.');
  const seen = new Set(existing.map(transactionKey));
  return records.map((record,i) => {
    const row = i+1;
    const get = n => (record[names.indexOf(n)] ?? '').trim();
    const merchant = get('merchant'), rawAmount = get('amount'), date = get('transactiondate');
    const category = CATEGORIES.find(c=>c.toLowerCase() === get('category').toLowerCase());
    const amount = Number(rawAmount);
    const errors = [];
    if (record.length !== 4) errors.push('Expected four fields');
    if (!merchant || merchant.length > 100) errors.push('Merchant must be 1–100 characters');
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(rawAmount) || !(amount > 0)) errors.push('Amount must be positive, at most 8 whole digits and 2 decimals');
    if (!category) errors.push('Unknown category');
    if (!validDate(date)) errors.push('Use a valid YYYY-MM-DD date');
    const data = {merchant, amount, category: category || get('category'), transactionDate: date};
    const key = transactionKey(data);
    const duplicate = !errors.length && seen.has(key);
    if (!errors.length) seen.add(key);
    return {row, data, rawAmount, error: errors.join('; '), duplicate};
  });
}
