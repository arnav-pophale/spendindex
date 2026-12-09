import {useState, useMemo, useRef} from 'react';
import {previewCSV, CATEGORIES, MAX_ROWS} from './csvImport.mjs';
import './CsvImportPanel.css';
const API = '/api/transactions';
const template = 'merchant,amount,category,transactionDate\nExample Cafe,6.50,Food,2026-12-07\nExample Market,25.00,Groceries,2026-12-07\n';
const money = n => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n);
export default function CsvImportPanel({apiFetch, transactions, loading, error, onReload}) {
  const [source,setSource] = useState('');
  const [filename,setFilename] = useState('');
  const [fileError,setFileError] = useState('');
  const [allowDuplicates,setAllowDuplicates] = useState(false);
  const [busy,setBusy] = useState(false);
  const [reading,setReading] = useState(false);
  const [finished,setFinished] = useState(false);
  const [results,setResults] = useState({});
  const [message,setMessage] = useState('');
  const lock = useRef(false);
  const preview = useMemo(()=>{
    if (!source) return {rows:[],error:''};
    try { return {rows:previewCSV(source,transactions),error:''}; }
    catch(e) {return {rows:[],error:e.message};}
  },[source,transactions]);
  const eligible = preview.rows.filter(r=>!r.error && (!r.duplicate || allowDuplicates));
  const invalid = preview.rows.filter(r=>r.error).length;
  const duplicates = preview.rows.filter(r=>r.duplicate).length;
  async function chooseFile(event) {
    const file=event.target.files?.[0];
    event.target.value='';
    if (!file || lock.current) return;
    setSource(''); setFilename(file.name); setFileError(''); setMessage(''); setFinished(false); setResults({}); setAllowDuplicates(false);
    if (file.size>1024*1024) {setFileError('Choose a CSV under 1 MB.'); return;}
    setReading(true);
    try {const contents=await file.text(); if (!contents.trim()) throw new Error('CSV is empty.'); setSource(contents);}
    catch(e) {setFileError(e.message || 'Could not read file.');}
    finally {setReading(false);}
  }
  async function importRows() {
    if (lock.current || busy || finished || reading || loading || error || !eligible.length || invalid) return;
    if (!window.confirm(`Import ${eligible.length} transaction(s)?`)) return;
    lock.current=true; setBusy(true); setResults({}); setMessage('');
    let saved=0, failure='';
    try {
      for (const entry of eligible) {
        try {
          const response=await apiFetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(entry.data)});
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          saved++; setResults(old=>({...old,[entry.row]:'Saved'}));
        } catch(e) {
          failure=`Stopped at record ${entry.row}: ${e.message}. The server may have saved this record. Check Transactions before retrying.`;
          setResults(old=>({...old,[entry.row]:'Check server'})); break;
        }
      }
      setMessage(`${saved} of ${eligible.length} transactions confirmed saved. ${failure}`);
      setFinished(true);
      await onReload();
    } finally {lock.current=false; setBusy(false);}
  }
  function downloadTemplate() {
    const url=URL.createObjectURL(new Blob([template],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a'); a.href=url; a.download='spendindex-example.csv'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <div className="csv-import">
    <section className="panel">
      <p className="eyebrow">UPLOAD</p><h3>Import transactions</h3>
      <p>Use a CSV with merchant, amount, category and transactionDate columns. Amounts must be positive USD expenses and dates must use YYYY-MM-DD. Maximum {MAX_ROWS} records.</p>
      <p>Supported categories: {CATEGORIES.join(', ')}.</p>
      <div className="csv-controls"><button className="small-button" onClick={downloadTemplate}>Download example CSV</button><label>Choose CSV<input type="file" accept=".csv,text/csv" disabled={busy||reading} onChange={chooseFile}/></label></div>
      {filename && <p>File: {filename}</p>}{reading && <p>Reading file…</p>}
      {(fileError||preview.error||error) && <p role="alert" className="csv-error">{fileError||preview.error||error}</p>}
      {loading && <p>Loading existing transactions…</p>}
      {error && <button className="small-button" onClick={onReload} disabled={busy}>Retry loading transactions</button>}
    </section>
    {preview.rows.length>0 && <section className="panel">
      <p className="eyebrow">REVIEW</p><h3>Import preview</h3>
      <p>{preview.rows.length} records · {invalid} invalid · {duplicates} possible duplicates</p>
      {invalid>0 && <p role="alert" className="csv-error">Fix invalid records in your CSV and select it again before importing.</p>}
      <label className="csv-check"><input type="checkbox" checked={allowDuplicates} disabled={busy||finished} onChange={e=>setAllowDuplicates(e.target.checked)}/>Include possible duplicates (same merchant, date, category and amount)</label>
      <div className="csv-scroll"><table><thead><tr>{['Record','Merchant','Amount','Category','Date','Status'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>
        {preview.rows.map(r=><tr key={r.row}><td>{r.row}</td><td>{r.data.merchant}</td><td>{r.error?r.rawAmount:money(r.data.amount)}</td><td>{r.data.category}</td><td>{r.data.transactionDate}</td><td>{results[r.row] || (r.error || (r.duplicate && !allowDuplicates?'Possible duplicate — skipped':finished?'Not confirmed':'Ready'))}</td></tr>)}
      </tbody></table></div>
      <div className="csv-controls"><button className="add-button" disabled={busy||reading||loading||!!error||!!invalid||!eligible.length||finished} onClick={importRows}>{busy?'Importing…':finished?'Import finished':`Import ${eligible.length} transactions`}</button></div>
      {message && <p role="status">{message}</p>}{finished && <p>Choose another CSV to start a new import. Check your transactions before retrying any incomplete import.</p>}
    </section>}
  </div>;
}
