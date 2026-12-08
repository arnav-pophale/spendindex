export const money = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
export const CATEGORY_COLORS = { Bills:'#bfa373', Food:'#c28c73', Groceries:'#8fae88', Shopping:'#a5a3c3', Transportation:'#7d9da8', Entertainment:'#c2a0ac', Other:'#a3aa91' };
export function monthSeries(transactions, now = new Date()) {
  const year = now.getFullYear(), month = now.getMonth();
  const key = `${year}-${String(month+1).padStart(2,'0')}`;
  const days = new Date(year, month+1, 0).getDate();
  const daily = Array(days).fill(0);
  let last = now.getDate();
  for (const t of transactions) {
    if (typeof t.transactionDate !== 'string' || !t.transactionDate.startsWith(key+'-')) continue;
    const day = Number(t.transactionDate.slice(8,10)), cents = Math.round(Number(t.amount)*100);
    if (!Number.isInteger(day) || day<1 || day>days || !Number.isFinite(cents) || cents<=0) continue;
    daily[day-1] += cents; last = Math.max(last,day);
  }
  let sum=0;
  return [{day:0, amount:0}, ...daily.slice(0,last).map((cents,i)=>({day:i+1,amount:(sum+=cents)/100}))];
}
// Illustrative values are never written to the account or passed to API calls.
const example = [0,120,148,212,285,285,440,462,520,713,735,769,820,820,1025,1080,1122,1155,1289,1399,1410,1620,1700,1742,1850,1960,2025,2180,2240,2372,2486.20];
export const demoSeries = example.map((amount,day)=>({day,amount}));
export const demoTotal = example.at(-1);
