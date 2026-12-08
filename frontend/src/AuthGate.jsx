import { useEffect, useState, useRef } from "react";
import { request, accountClient } from "./api";
import "./AuthGate.css";
import { ThemeToggle } from "./theme";

function AuthForm({ onLogin, theme, onThemeToggle }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const register = mode === "register";
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const normalized = email.trim().toLowerCase();
    try {
      if (register) {
        if (new TextEncoder().encode(password).length > 72) throw new Error("Password must be at most 72 UTF-8 bytes.");
        const res = await request("/api/auth/register", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({email:normalized,password}) });
        if (!res.ok) throw new Error(res.status === 409 ? "Could not create account. Try signing in." : `Registration failed (${res.status}). Check the email and password.`);
        setMode("login"); setPassword(""); setNotice("Account created. Sign in to continue."); return;
      }
      const res = await request("/api/auth/login", { method:"POST", body:new URLSearchParams({email:normalized,password}) });
      if (!res.ok) throw new Error(res.status === 401 ? "Incorrect email or password." : `Sign-in failed (${res.status}). Try again.`);
      setPassword(""); await onLogin();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  return <div className="auth-shell"><section className="panel auth-card">
    <div className="auth-brand-row"><div className="logo"><div className="logo-icon" aria-hidden="true">✦</div><span>SpendWise</span></div><ThemeToggle theme={theme} onToggle={onThemeToggle}/></div>
    <h1>{register ? "Create an account" : "Welcome back"}</h1>
    <p>Manage your own transactions and budgets.</p>
    <form onSubmit={submit}>
      <label>Email<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} maxLength={254} required disabled={busy}/></label>
      <label>Password<input type="password" autoComplete={register?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)} minLength={register?12:undefined} maxLength={72} required disabled={busy}/></label>
      {register && <p>Use at least 12 characters, up to 72 UTF-8 bytes. This local demo does not verify email addresses.</p>}
      {error && <p role="alert" className="auth-error">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <button className="add-button" disabled={busy} type="submit">{busy?"Working…":register?"Create account":"Sign in"}</button>
    </form>
    <button className="small-button" disabled={busy} type="button" onClick={()=>{setMode(register?"login":"register");setPassword("");setError("");setNotice("");}}>{register?"Already registered? Sign in":"New here? Create an account"}</button>
  </section></div>;
}
export default function AuthGate({ Dashboard, theme, onThemeToggle }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [logoutBusy, setLogoutBusy] = useState(false);
  const current = useRef(null);
  function clearSession() { current.current?.abort(); current.current=null; setSession(null); }
  async function loadSession() {
    const res = await request("/api/auth/me");
    if(res.status===401) { clearSession(); return; }
    if(!res.ok) throw new Error(`Session check failed (${res.status}).`);
    const account = await res.json();
    if(!account.id || !account.email) throw new Error("Unexpected account response.");
    current.current?.abort();
    const controller = new AbortController(); current.current=controller;
    setSession({account, apiFetch: accountClient(account, controller.signal, clearSession)});
  }
  async function check() {
    setLoading(true);setError("");
    try {await loadSession();} catch(e){setError(e.message);} finally{setLoading(false);}
  }
  useEffect(()=>{check(); return ()=>current.current?.abort();},[]);
  async function logout() {
    setLogoutBusy(true); setError("");
    try {const res=await request("/api/auth/logout",{method:"POST"}); if(!res.ok && res.status!==401) throw new Error(`Logout failed (${res.status}).`); clearSession();}
    catch(e){setError(e.message);} finally{setLogoutBusy(false);}
  }
  if (loading) return <div className="auth-shell"><p>Checking session…</p></div>;
  if (!session && error) return <div className="auth-shell"><section className="panel auth-card"><p role="alert">{error}</p><button className="add-button" onClick={check}>Retry</button></section></div>;
  if (!session) return <AuthForm onLogin={loadSession} theme={theme} onThemeToggle={onThemeToggle}/>;
  return <Dashboard key={session.account.id} account={session.account} apiFetch={session.apiFetch} onLogout={logout} logoutBusy={logoutBusy} authError={error} theme={theme} onThemeToggle={onThemeToggle}/>;
}
