import { useEffect, useState, useRef } from "react";
import { request, accountClient } from "./api";
import "./AuthGate.css";
import { ThemeToggle } from "./theme";

function readAction() {
  const match = window.location.hash.match(/^#(verify|reset)=([A-Za-z0-9_-]{43})$/);
  return match ? { mode: match[1], token: match[2] } : null;
}
function AuthForm({ onLogin, theme, onThemeToggle, initialAction, onLinkDone }) {
  const [mode, setMode] = useState(initialAction?.mode || "login");
  const [token, setToken] = useState(initialAction?.token || "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const finishing = mode === "verify" || mode === "reset";
  const titles = { login:"Welcome back", register:"Create an account", resend:"Resend verification", forgot:"Reset your password", verify:"Verify your email", reset:"Choose a new password" };
  const actions = { login:"Sign in", register:"Send verification link", resend:"Send verification link", forgot:"Send reset link", verify:"Verify and create password", reset:"Save new password" };
  function changeMode(next) {
    if (finishing) { window.history.replaceState(null, "", window.location.pathname + window.location.search); onLinkDone(); }
    setMode(next); setToken(""); setPassword(""); setConfirm(""); setError(""); setNotice("");
  }
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const normalized = email.trim().toLowerCase();
    try {
      if (mode === "login") {
        const res = await request("/api/auth/login", { method:"POST", body:new URLSearchParams({email:normalized,password}) });
        if (!res.ok) throw new Error(res.status === 401 ? "Unable to sign in. Check your credentials and verify your email." : res.status === 429 ? "Too many attempts. Try again in a minute." : `Sign-in failed (${res.status}). Try again.`);
        setPassword(""); await onLogin(); return;
      }
      if (finishing) {
        if (password !== confirm) throw new Error("Passwords do not match.");
        if (password.length < 12 || new TextEncoder().encode(password).length > 72) throw new Error("Use at least 12 characters and at most 72 UTF-8 bytes.");
      }
      const endpoints = { register:"register", resend:"resend-verification", forgot:"forgot-password", verify:"verify", reset:"reset-password" };
      const res = await request(`/api/auth/${endpoints[mode]}`, {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(finishing ? {token,password} : {email:normalized})});
      if (!res.ok) {
        if (res.status === 429) throw new Error("Too many attempts. Try again in a minute.");
        if (res.status === 503) throw new Error("Email delivery is temporarily unavailable. Please try again later.");
        if (finishing && res.status === 400) throw new Error("This link is invalid or expired. Request a new link and try again.");
        throw new Error(`Request failed (${res.status}). Please try again.`);
      }
      const message = finishing ? (mode === "verify" ? "Email verified. Your account is ready. Sign in to continue." : "Password updated. Sign in with your new password.") : mode === "forgot" ? "If a verified account exists, a reset link will be sent. Check your inbox and spam folder." : "If your email is eligible, a verification link will be sent. Check your inbox and spam folder to finish setting up your account.";
      changeMode("login"); setNotice(message);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  return <div className="auth-shell"><section className="panel auth-card">
    <div className="auth-brand-row"><div className="logo"><div className="logo-icon" aria-hidden="true">✦</div><span>SpendIndex</span></div><ThemeToggle theme={theme} onToggle={onThemeToggle}/></div>
    <h1>{titles[mode]}</h1>
    <p>{finishing ? "Choose a strong, unique password to secure your account." : mode === "register" ? "Enter your email. We’ll send you a secure link to create your password." : "Manage your own transactions and budgets."}</p>
    <form onSubmit={submit}>
      {!finishing && <label>Email<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} maxLength={254} required disabled={busy}/></label>}
      {(mode === "login" || finishing) && <label>{finishing?"New password":"Password"}<input type="password" autoComplete={finishing?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)} minLength={finishing?12:undefined} maxLength={72} required disabled={busy}/></label>}
      {finishing && <><label>Confirm password<input type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} minLength={12} maxLength={72} required disabled={busy}/></label><p>At least 12 characters, up to 72 UTF-8 bytes.</p></>}
      {error && <p role="alert" className="auth-error">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <button className="add-button" disabled={busy} type="submit">{busy?"Working…":actions[mode]}</button>
    </form>
    <div className="auth-links">
      {mode === "login" ? <><button className="small-button" disabled={busy} type="button" onClick={()=>changeMode("register")}>New here? Create an account</button><button className="text-button" disabled={busy} type="button" onClick={()=>changeMode("forgot")}>Forgot password?</button><button className="text-button" disabled={busy} type="button" onClick={()=>changeMode("resend")}>Resend verification email</button></> : <button className="small-button" disabled={busy} type="button" onClick={()=>changeMode("login")}>Back to sign in</button>}
    </div>
    {mode === "login" && <div className="auth-demo-entry">
      <p className="eyebrow">Explore before you sign up</p>
      <p>Discover six months of sample financial activity. No account required.</p>
      <a className="add-button demo-link" href="/demo">Explore Demo Mode ↗</a>
    </div>}
    <small className="auth-disclaimer">Portfolio project. Use sample financial data; do not enter bank credentials or sensitive financial information.</small>
  </section></div>;
}
export default function AuthGate({ Dashboard, theme, onThemeToggle }) {
  const [session, setSession] = useState(null);
  const [linkAction, setLinkAction] = useState(readAction);
  const [loading, setLoading] = useState(!linkAction);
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
  useEffect(()=>{if (!linkAction) check(); return ()=>current.current?.abort();},[]);
  async function logout() {
    setLogoutBusy(true); setError("");
    try {const res=await request("/api/auth/logout",{method:"POST"}); if(!res.ok && res.status!==401) throw new Error(`Logout failed (${res.status}).`); clearSession();}
    catch(e){setError(e.message);} finally{setLogoutBusy(false);}
  }
  if (loading) return <div className="auth-shell"><p>Checking session…</p></div>;
  if (!session && error) return <div className="auth-shell"><section className="panel auth-card"><p role="alert">{error}</p><button className="add-button" onClick={check}>Retry</button></section></div>;
  if (linkAction || !session) return <AuthForm onLogin={loadSession} theme={theme} onThemeToggle={onThemeToggle} initialAction={linkAction} onLinkDone={()=>{clearSession();setLinkAction(null);}}/>;
  return <Dashboard key={session.account.id} account={session.account} apiFetch={session.apiFetch} onLogout={logout} logoutBusy={logoutBusy} authError={error} theme={theme} onThemeToggle={onThemeToggle}/>;
}
