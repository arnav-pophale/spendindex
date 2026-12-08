import { useMemo, useState } from "react";
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { buildInsights, monthKey, monthLabel, shiftMonth } from "./insights.mjs";
import "./InsightsPanel.css";

const money = n => new Intl.NumberFormat("en-US", {style: "currency", currency: "USD"}).format(n);
const signedMoney = n => `${n > 0 ? "+" : ""}${money(n)}`;
const tooltip = {background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 8, color: "var(--text)"};

function SpendingChart({data, xKey, label}) {
  return <div className="insights-chart" role="img" aria-label={label}>
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{top: 12, right: 12, left: 6, bottom: 8}}>
        <CartesianGrid vertical={false} stroke="var(--line)" />
        <XAxis dataKey={xKey} tick={{fill: "var(--muted)", fontSize: 11}} tickLine={false} axisLine={false} minTickGap={12} />
        <YAxis tick={{fill: "var(--muted)", fontSize: 11}} tickLine={false} axisLine={false} tickFormatter={n => `$${n}`} width={65} />
        <Tooltip contentStyle={tooltip} itemStyle={{color:"var(--text)"}} formatter={value => [money(Number(value)), "Spent"]} cursor={{fill: "var(--track)"}} />
        <Bar dataKey="amount" fill="var(--accent)" radius={[4,4,0,0]} maxBarSize={44} />
      </BarChart>
    </ResponsiveContainer>
  </div>;
}

export default function InsightsPanel({transactions, loading, error, onRetry}) {
  const [month, setMonth] = useState(() => monthKey());
  const report = useMemo(() => buildInsights(transactions, month), [transactions, month]);
  const selectedLabel = monthLabel(month);
  const previousLabel = monthLabel(shiftMonth(month,-1));
  return <div className="insights-page">
    <section className="panel insights-controls">
      <div><p className="eyebrow">ANALYSIS PERIOD</p><h3>Spending insights</h3></div>
      <label>Month <input aria-label="Insights month" type="month" min="1900-01" max="9999-12" value={month} onChange={e => {if (/^(?:19\d{2}|[2-9]\d{3})-(0[1-9]|1[0-2])$/.test(e.target.value)) setMonth(e.target.value);}} /></label>
    </section>
    {loading ? <section className="panel" role="status">Loading transactions…</section> : error ? <section className="panel" role="alert">{error} <button className="small-button" onClick={onRetry}>Retry</button></section> : <>
      {report.excluded > 0 && <p role="status">{report.excluded} transaction(s) with invalid dates or amounts excluded from analytics.</p>}
      {report.count === 0 && <section className="panel">No dated spending recorded for {selectedLabel}. Select another month or add a transaction.</section>}
      <section className="stats-grid">
        <div className="stat-card"><p>Total spent</p><h2>{money(report.total)}</h2><span>{selectedLabel}</span></div>
        <div className="stat-card"><p>Previous month</p><h2>{money(report.previous)}</h2><span>{previousLabel}</span></div>
        <div className="stat-card"><p>Change vs previous</p><h2>{signedMoney(report.difference)}</h2><span>{report.percentChange === null ? "No prior spending to compare" : `${report.percentChange > 0 ? "+" : ""}${report.percentChange.toFixed(1)}%`}</span></div>
        <div className="stat-card"><p>Daily average</p><h2>{money(report.dailyAverage)}</h2><span>Per calendar day in full month</span></div>
      </section>
      <p className="insights-note">Monthly comparisons use recorded totals for the entire selected and previous months. An unfinished month may have less recorded spending.</p>
      <div className="insights-grid">
        <section className="panel"><p className="eyebrow">SIX MONTHS</p><h3>Monthly spending trend</h3><SpendingChart data={report.history} xKey="month" label="Spending by month" /></section>
        <section className="panel"><p className="eyebrow">DAILY ACTIVITY</p><h3>Daily spending — {selectedLabel}</h3><SpendingChart data={report.daily} xKey="day" label="Spending by day" /></section>
      </div>
      <div className="insights-grid">
        <section className="panel"><p className="eyebrow">CATEGORY MIX</p><h3>Where your money goes</h3>
          {report.categories.length ? report.categories.map(c => <div className="insights-category" key={c.category}>
            <div><strong>{c.category}</strong><span>{money(c.amount)} · {c.share.toFixed(1)}%</span></div>
            <div className="insights-track" role="progressbar" aria-label={`${c.category} share of spending`} aria-valuenow={c.share} aria-valuemin={0} aria-valuemax={100}><div style={{width: `${c.share}%`}} /></div>
          </div>) : <p className="insights-note">No category data for this month.</p>}
        </section>
        <section className="panel"><p className="eyebrow">TOP EXPENSES</p><h3>Largest transactions</h3>
          <p className="insights-note">{report.count} transaction{report.count === 1 ? "" : "s"} recorded this month.</p>
          {report.largest.length ? report.largest.map(t => <div className="insights-expense" key={t.id}><div><strong>{t.merchant}</strong><small>{t.category} · {t.date}</small></div><strong>{money(t.cents/100)}</strong></div>) : <p className="insights-note">No expenses for this month.</p>}
        </section>
      </div>
    </>}
  </div>;
}
