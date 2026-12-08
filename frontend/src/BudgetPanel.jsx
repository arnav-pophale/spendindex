import { useState } from "react";

const CATEGORIES = ["Overall", "Food", "Groceries", "Shopping", "Transportation", "Entertainment", "Bills", "Other"];
const money = value => Number(value).toLocaleString("en-US", { style: "currency", currency: "USD" });
const field = { padding: "10px", borderRadius: "8px", border: "1px solid var(--line)", background: "var(--surface)", color: "var(--text)", minWidth: 0 };
export function currentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export default function BudgetPanel({ budgets, transactions, loading, error, onRetry, onSave, onDelete }) {
  const [month, setMonth] = useState(currentMonthKey);
  const [category, setCategory] = useState("Overall");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const monthBudgets = budgets.filter(b => b.month === month).sort((a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category));
  const monthTransactions = transactions.filter(t => (t.transactionDate || "").slice(0, 7) === month);
  // Sum integer cents to avoid floating-point rounding in displayed budget totals.
  const spent = name => monthTransactions.filter(t => name === "Overall" || t.category === name)
    .reduce((sum, t) => sum + Math.round(Number(t.amount) * 100), 0) / 100;
  const existing = monthBudgets.find(b => b.category === category);
  function selectCategory(name, selectedMonth = month) {
    setCategory(name);
    setAmount(String(budgets.find(b => b.month === selectedMonth && b.category === name)?.amount ?? ""));
    setMessage("");
  }
  async function submit(event) {
    event.preventDefault();
    if (busy || loading || error) return;
    setFailed(false);
    setMessage("");
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !/^\d{1,8}(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) {
      setFailed(true); setMessage("Enter a valid month and a positive amount with at most two decimal places."); return;
    }
    setBusy(true);
    try { await onSave({ month, category, amount: Number(amount) }); setMessage("Budget saved."); }
    catch (e) { setFailed(true); setMessage(e.message); }
    finally { setBusy(false); }
  }
  async function remove(budget) {
    if (busy || !window.confirm(`Remove the ${budget.category} budget for ${budget.month}?`)) return;
    setBusy(true); setFailed(false); setMessage("");
    try { await onDelete(budget.id); if (category === budget.category) setAmount(""); setMessage("Budget removed."); }
    catch (e) { setFailed(true); setMessage(e.message); }
    finally { setBusy(false); }
  }
  return (
    <div style={{ display: "grid", gap: "18px" }}>
      <section className="panel">
        <div className="panel-heading"><div><p className="eyebrow">PLANNING</p><h3>Monthly spending limits</h3></div></div>
        <form onSubmit={submit} style={{ display: "flex", flexWrap: "wrap", gap: "14px", alignItems: "end" }}>
          <label style={{ display: "grid", gap: 6 }}>Month<input style={field} type="month" value={month} required disabled={busy} onChange={e => { setMonth(e.target.value); selectCategory(category, e.target.value); }} /></label>
          <label style={{ display: "grid", gap: 6 }}>Category<select style={field} value={category} disabled={busy} onChange={e => selectCategory(e.target.value)}>{CATEGORIES.map(name => <option key={name}>{name}</option>)}</select></label>
          <label style={{ display: "grid", gap: 6 }}>Budget (USD)<input style={field} type="number" min="0.01" max="99999999.99" step="0.01" required placeholder="400.00" value={amount} disabled={busy} onChange={e => setAmount(e.target.value)} /></label>
          <button className="add-button" type="submit" disabled={busy || loading || !!error}>{busy ? "Saving…" : existing ? "Update budget" : "Add budget"}</button>
        </form>
        <p style={{ marginTop: 12, opacity: .75 }}>Overall is the total spending limit for the month. Category limits are tracked separately, not added to the overall limit.</p>
        {message && <p role={failed ? "alert" : "status"} style={{ marginTop: 12, color: failed ? "var(--danger)" : "var(--positive)" }}>{message}</p>}
        {error && <p role="alert" style={{ marginTop: 12, color: "var(--danger)" }}>{error} <button type="button" className="small-button" onClick={onRetry}>Retry</button></p>}
      </section>
      <section className="panel">
        <div className="panel-heading"><div><p className="eyebrow">TRACKING</p><h3>Budget progress — {month || "Select month"}</h3></div><span>{money(spent("Overall"))} spent</span></div>
        {loading ? <p>Loading budgets…</p> : error ? <p>Budget data unavailable.</p> : monthBudgets.length === 0 ? <p>No budgets set for this month. Add an overall or category limit above.</p> : (
          <div style={{ display: "grid", gap: 14 }}>
            {monthBudgets.map(budget => {
              const limit = Number(budget.amount);
              const used = spent(budget.category);
              const percent = limit > 0 ? used / limit * 100 : 0;
              const over = used > limit;
              const color = over ? "var(--danger)" : percent >= 80 ? "var(--accent)" : "var(--positive)";
              return <div key={budget.id} style={{ border: "1px solid var(--line)", borderRadius: 10, padding: 16 }}>
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 8 }}><strong>{budget.category === "Overall" ? "Overall monthly budget" : budget.category}</strong><span>{money(used)} / {money(limit)}</span></div>
                <div role="progressbar" aria-label={`${budget.category} budget usage`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.max(0, Math.round(percent)))} style={{ height: 9, background: "var(--track)", borderRadius: 5, margin: "12px 0", overflow: "hidden" }}><div style={{ width: `${Math.min(100, Math.max(0, percent))}%`, height: "100%", background: color }} /></div>
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}><span style={{ color }}>{over ? `${money(used - limit)} over budget` : `${money(limit - used)} remaining${percent >= 80 ? " · Near limit" : ""}`} · {percent.toFixed(0)}% used</span><div className="transaction-actions"><button type="button" className="edit-button" disabled={busy} onClick={() => selectCategory(budget.category)}>Edit</button><button type="button" className="delete-button" disabled={busy} onClick={() => remove(budget)}>Delete</button></div></div>
              </div>;
            })}
          </div>
        )}
      </section>
    </div>
  );
}
