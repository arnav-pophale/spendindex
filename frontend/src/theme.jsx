import { useEffect, useState } from 'react';
const KEY = 'spendindex-heritage-theme';
export function useTheme() {
  const [theme,setTheme] = useState(()=>{try {return (localStorage.getItem(KEY) ?? localStorage.getItem('spendwise-heritage-theme'))==='light'?'light':'dark';}catch{return 'dark';}});
  useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem(KEY,theme);}catch{/* Theme still works in memory. */}},[theme]);
  return [theme,()=>setTheme(previous=>previous==='dark'?'light':'dark')];
}
export function ThemeToggle({theme,onToggle}) {
  return <button type="button" className="theme-toggle" aria-label={`Switch to ${theme==='dark'?'light':'dark'} mode`} onClick={onToggle}><span aria-hidden="true">{theme==='dark'?'☀':'☾'}</span><span>{theme==='dark'?'Light':'Dark'}</span></button>;
}
