// Minimal API bridge to keep your DOM & design unchanged.
// 1) Place this file next to index.html
// 2) Add <script src="api-bridge.js"></script> BEFORE your existing script.js
// 3) It will pull data from backend into localStorage so other users see updates.

(function(){
  const API_BASE = ''; // same origin on Render
  const TOKEN_KEY = 'ml_token';
  const DB_KEYS = {
    owners: 'ml_owners',
    expenses: 'ml_expenses',
    receipts: 'ml_receipts',
    announcements: 'ml_announcements'
  };

  function saveLS(key, val){ localStorage.setItem(key, JSON.stringify(val)); }
  function readLS(key){ try { return JSON.parse(localStorage.getItem(key)||'[]'); } catch { return []; } }

  async function api(path, opts={}){
    const token = localStorage.getItem(TOKEN_KEY);
    const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers||{});
    if(token) headers['Authorization'] = 'Bearer ' + token;
    const res = await fetch(API_BASE + path, Object.assign({}, opts, { headers }));
    if(!res.ok) throw new Error(await res.text());
    const ct = res.headers.get('content-type')||'';
    return ct.includes('application/json') ? res.json() : res.text();
  }

  async function login(username, password){
    const data = await api('/api/login', { method:'POST', body: JSON.stringify({username, password}) });
    localStorage.setItem(TOKEN_KEY, data.token);
    return data.token;
  }

  async function pullAll(){
    const [owners, expenses, receipts, announcements] = await Promise.all([
      api('/api/owners'),
      api('/api/expenses'),
      api('/api/receipts'),
      api('/api/announcements')
    ]);
    saveLS(DB_KEYS.owners, owners);
    saveLS(DB_KEYS.expenses, expenses);
    saveLS(DB_KEYS.receipts, receipts);
    saveLS(DB_KEYS.announcements, announcements);
  }

  async function pushAll(){
    const map = Object.entries(DB_KEYS);
    for(const [name, key] of map){
      const items = readLS(key);
      await api(`/api/${name}/bulk`, { method: 'PUT', body: JSON.stringify(items) });
    }
  }

  // Expose a tiny API
  window.ML_API = { login, pullAll, pushAll };

  // Auto-sync on load, then trigger rerender if your script exposes renderAll()
  (async ()=>{
    try {
      await pullAll();
      if(typeof window.renderAll === 'function') window.renderAll();
      document.dispatchEvent(new CustomEvent('ml_synced'));
    } catch(e){ console.warn('Initial sync failed (ok for first run):', e.message); }
  })();
})();
