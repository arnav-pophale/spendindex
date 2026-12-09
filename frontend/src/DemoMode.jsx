import { useState } from 'react';
import { createDemoClient } from './demoClient.mjs';
import './DemoMode.css';

const DEMO_ACCOUNT = { id: 'demo', email: 'Sample portfolio' };
export default function DemoMode({ Dashboard, theme, onThemeToggle }) {
  const [session, setSession] = useState(() => ({ revision: 0, client: createDemoClient() }));
  function reset() {
    if (!window.confirm('Restore the original sample transactions and budgets?')) return;
    setSession(previous => ({ revision: previous.revision + 1, client: createDemoClient() }));
    window.scrollTo(0, 0);
  }
  return <Dashboard key={session.revision} account={DEMO_ACCOUNT} apiFetch={session.client} theme={theme}
    onThemeToggle={onThemeToggle} demoMode onDemoReset={reset} />;
}
