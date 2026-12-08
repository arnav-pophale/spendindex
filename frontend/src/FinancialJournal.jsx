import { useId } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CATEGORY_COLORS, demoSeries, demoTotal, money, monthSeries } from './heritageData.mjs';
import { currentMonthKey } from './BudgetPanel';

function formatAxis(value) { return value >= 1000 ? `$${Number((value/1000).toFixed(1))}k` : `$${value}`; }
function SpendingChart({ data, sample, month }) {
  const gradientId = `journal-${useId().replace(/[^a-zA-Z0-9_-]/g,'')}`;
  const maxDay = data.at(-1)?.day || 1;
  const ticks = [...new Set([0, Math.round(maxDay/4), Math.round(maxDay/2), Math.round(maxDay*3/4), maxDay])];
  const label = day => day===0 ? 'Start' : sample ? `Day ${day}` : `${month} ${day}`;
  return <div className="journal-chart" aria-label={sample?'Illustrative cumulative spending chart':'Cumulative spending chart'}>
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{top:16,right:20,bottom:8,left:0}}>
        <defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--accent)" stopOpacity={0.23}/><stop offset="100%" stopColor="var(--accent)" stopOpacity={0.015}/></linearGradient></defs>
        <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 5"/>
        <XAxis type="number" dataKey="day" domain={[0,maxDay]} ticks={ticks} tickFormatter={label} tick={{fill:'var(--muted)',fontSize:12}} axisLine={false} tickLine={false} tickMargin={14}/>
        <YAxis domain={[0,'auto']} tickFormatter={formatAxis} tick={{fill:'var(--muted)',fontSize:12}} tickLine={false} axisLine={false} width={61} tickMargin={8}/>
        <Tooltip labelFormatter={label} formatter={v=>[money(v),sample?'Sample spending':'Total spent to date']} contentStyle={{background:'var(--surface)',border:'1px solid var(--line)',borderRadius:6,color:'var(--text)'}} labelStyle={{color:'var(--muted)'}} itemStyle={{color:'var(--text)'}} cursor={{stroke:'var(--accent)',strokeDasharray:'3 4'}}/>
        <Area type="linear" dataKey="amount" stroke="var(--accent)" strokeWidth={2.5} fill={`url(#${gradientId})`} activeDot={{r:5,fill:'var(--accent)',stroke:'var(--bg)',strokeWidth:2}} isAnimationActive={false}/>
      </AreaChart>
    </ResponsiveContainer>
  </div>;
}

export default function FinancialJournal({transactions,currentMonthTransactions,totalSpent,categoryTotals,budgets,monthlyBudget,remaining,loading,error,budgetLoading,budgetError,onRetry,onAdd,onNavigate}) {
  const now = new Date();
  const month = now.toLocaleDateString('en-US',{month:'long'});
  const period = now.toLocaleDateString('en-US',{month:'long',year:'numeric'});
  const sample = !loading && !error && transactions.length===0;
  const data = sample ? demoSeries : monthSeries(currentMonthTransactions,now);
  const categories = Object.entries(categoryTotals).sort((a,b)=>b[1]-a[1]);
  const monthBudgets = budgets.filter(b=>b.month===currentMonthKey());
  return <>
    <section className="journal-hero" aria-labelledby="journal-heading">
      <div className="journal-period"><span className="ornament" aria-hidden="true">✦</span><span>{sample?'Illustrative preview':period}</span><span className="ornament" aria-hidden="true">✦</span></div>
      <h1 id="journal-heading">Your month in review.</h1>
      <p className="journal-caption">{sample?'Example monthly spending':'Total recorded spending this month'}</p>
      <div className="journal-total">{loading?'—':error?'—':money(sample?demoTotal:totalSpent)}</div>
      {sample ? <div className="demo-notice">Sample data only · Your account is empty. <button className="text-button" onClick={onAdd}>Add your first transaction <span aria-hidden="true">↗</span></button></div> : <p className="journal-caption">{loading?'Loading your transactions…':error?'Spending data unavailable.':`${currentMonthTransactions.length} recorded transaction${currentMonthTransactions.length===1?'':'s'} in ${month}`}</p>}
      {error ? <div className="chart-message" role="alert">{error} <button className="small-button" onClick={onRetry}>Retry</button></div> : loading ? <div className="chart-message" role="status">Loading your spending history…</div> : <>
        <div className="chart-label"><span>{sample?'Example cumulative spending':'Cumulative spending'}</span><span>{sample?'Illustrative 30-day period':period}</span></div>
        <SpendingChart data={data} sample={sample} month={month.slice(0,3)}/>
      </>}
    </section>
    <section className="journal-summary" aria-label="Your actual account summary">
      <p className="eyebrow">{sample?'YOUR ACTUAL ACCOUNT · NO SAMPLE VALUES':'MONTHLY POSITION'}</p>
      <div className="journal-metrics">
        <div><span>Monthly budget</span><strong>{budgetLoading?'Loading…':budgetError?'Unavailable':monthlyBudget===null?'Not set':money(monthlyBudget)}</strong><button className="text-button" onClick={()=>onNavigate('Budgets')}>Manage budget ↗</button></div>
        <div><span>Budget remaining</span><strong className={remaining<0?'negative':''}>{loading||error||remaining===null?'—':money(remaining)}</strong><small>{loading||error?'Spending unavailable':remaining===null?'Set your monthly limit':remaining<0?'Over budget':'Available within your limit'}</small></div>
        <div><span>{sample?'Actual spending':'Transactions this month'}</span><strong>{loading||error?'—':sample?money(totalSpent):currentMonthTransactions.length}</strong><small>{sample?'No transactions recorded':'Recorded expenses'}</small></div>
      </div>
    </section>
    <section className="journal-section" aria-labelledby="allocation-heading">
      <div className="section-heading"><div><p className="eyebrow">01 / SPENDING</p><h2 id="allocation-heading">Where your money goes.</h2></div><span className="muted">{period}</span></div>
      {loading||error ? <p className="muted">Spending breakdown unavailable.</p> : categories.length ? <div className="allocation-list">{categories.map(([name,value])=>{const share=totalSpent>0?value/totalSpent*100:0;return <div className="allocation-row" key={name}><div><span className="category-dot" style={{background:CATEGORY_COLORS[name]||CATEGORY_COLORS.Other}}/>{name}</div><div className="allocation-track"><i style={{width:`${share}%`,background:CATEGORY_COLORS[name]||CATEGORY_COLORS.Other}}/></div><span className="allocation-percent">{share.toFixed(1)}%</span><strong>{money(value)}</strong></div>;})}</div> : <div className="empty-state"><p>Your spending breakdown will appear here as you record expenses.</p><button className="small-button" onClick={onAdd}>Add a transaction</button></div>}
    </section>
    <section className="journal-section" aria-labelledby="planning-heading">
      <div className="section-heading"><div><p className="eyebrow">02 / PLANNING</p><h2 id="planning-heading">Stay within your means.</h2></div><button className="small-button" onClick={()=>onNavigate('Budgets')}>View budgets ↗</button></div>
      {budgetLoading||budgetError||loading||error ? <p className="muted">Budget progress unavailable.</p> : monthBudgets.length ? <div className="budget-overview">{monthBudgets.map(b=>{const used=b.category==='Overall'?totalSpent:(categoryTotals[b.category]||0);const limit=Number(b.amount);const percent=limit>0?used/limit*100:0;return <div className="budget-overview-item" key={b.id}><div><strong>{b.category==='Overall'?'Overall budget':b.category}</strong><span>{money(used)} / {money(limit)}</span></div><div className="allocation-track"><i style={{width:`${Math.min(100,Math.max(0,percent))}%`,background:percent>100?'var(--danger)':percent>=80?'var(--accent)':'var(--positive)'}}/></div><small className="muted">{percent.toFixed(0)}% used</small></div>;})}</div> : <div className="empty-state"><p>Set a monthly spending limit to see your progress here.</p><button className="small-button" onClick={()=>onNavigate('Budgets')}>Set a budget</button></div>}
    </section>
    <section className="journal-section journal-insight"><div><p className="eyebrow">03 / PERSPECTIVE</p><h2>Understand the bigger picture.</h2><p className="muted">{!loading&&!error&&categories.length?`${categories[0][0]} accounts for ${(categories[0][1]/totalSpent*100).toFixed(0)}% of your recorded spending this month.`:'Explore your spending trends and monthly comparisons in Insights.'}</p></div><button className="small-button" onClick={()=>onNavigate('Insights')}>Explore insights ↗</button></section>
  </>;
}
