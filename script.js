// ====== Basic State ======
const DB_KEYS = {
  owners: 'ml_owners',
  expenses: 'ml_expenses',
  receipts: 'ml_receipts',
  announcements: 'ml_announcements',
  role: 'ml_role'
};

const society = {
  name: "Mangla Landmark",
  address: "Plot No 7, Karol Bagh Rd, Kalyan Sampat Orchid, Bharwsala, Indore, MP - 453555"
};

// Utility
const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));
const read = key => JSON.parse(localStorage.getItem(key) || '[]');
const write = (key, val) => localStorage.setItem(key, JSON.stringify(val));
const fmtINR = n => '₹' + (Number(n||0)).toLocaleString('en-IN');

function uid(prefix='R'){
  const t = Date.now().toString(36);
  const r = Math.floor(Math.random()*1e6).toString(36);
  return prefix + '-' + t + r;
}

function setRole(role) {
  localStorage.setItem(DB_KEYS.role, role);
  $('#roleBadge').textContent = role || 'Guest';
  const isAdmin = role === 'Admin';
  $$('.admin-only').forEach(el => el.style.display = isAdmin ? '' : 'none');
  $('#loginBtn').classList.toggle('hidden', isAdmin);
  $('#logoutBtn').classList.toggle('hidden', !isAdmin);
}

function getRole() {
  return localStorage.getItem(DB_KEYS.role) || 'Guest';
}

// ====== Tabs ======
$$('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('.tab').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.dataset.tab;
    $$('.tab-panel').forEach(p=>p.classList.remove('active'));
    $('#' + tab).classList.add('active');
  });
});

// ====== Login Modal ======
const loginModal = $('#loginModal');
$('#loginBtn').addEventListener('click', ()=> loginModal.showModal());
$('#logoutBtn').addEventListener('click', ()=> setRole('Guest'));
$('#loginSubmit').addEventListener('click', (e)=>{
  e.preventDefault();
  const u = $('#username').value.trim();
  const p = $('#password').value.trim();
  if(u==='admin' && p==='admin') {
    setRole('Admin');
    loginModal.close();
  } else {
    alert('Invalid credentials');
  }
});

// ====== Owners ======
function renderOwners() {
  const q = $('#ownerSearch').value.trim().toLowerCase();
  const data = read(DB_KEYS.owners);
  const body = $('#ownerTable tbody');
  body.innerHTML = '';
  data
    .filter(o => !q || [o.flatNo,o.name,o.contact].some(v=> String(v).toLowerCase().includes(q)))
    .forEach((o, idx) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${o.flatNo}</td>
        <td>${o.name}</td>
        <td>${o.contact}</td>
        <td>${o.sqft}</td>
        <td>${o.parking}</td>
        <td class="admin-only">
          <div class="table-actions">
            <button class="action" data-edit="${idx}">Edit</button>
            <button class="action danger" data-del="${idx}">Delete</button>
          </div>
        </td>`;
      body.appendChild(tr);
    });
  // toggle actions visibility based on role
  const isAdmin = getRole()==='Admin';
  $$('#ownerTable .admin-only').forEach(el => el.style.display = isAdmin ? '' : 'none');
  // stats
  $('#statFlats').textContent = data.length;
}

$('#ownerSearch').addEventListener('input', renderOwners);
$('#ownerTable').addEventListener('click', (e)=>{
  const data = read(DB_KEYS.owners);
  if(e.target.dataset.edit !== undefined) {
    const i = Number(e.target.dataset.edit);
    const o = data[i];
    const f = $('#ownerForm');
    f.flatNo.value = o.flatNo;
    f.name.value = o.name;
    f.contact.value = o.contact;
    f.sqft.value = o.sqft;
    f.parking.value = o.parking;
    f.dataset.editing = i;
  }
  if(e.target.dataset.del !== undefined) {
    if(confirm('Delete this owner?')) {
      data.splice(Number(e.target.dataset.del),1);
      write(DB_KEYS.owners, data);
      renderOwners();
    }
  }
});

$('#ownerForm').addEventListener('submit', (e)=>{
  e.preventDefault();
  const f = e.target;
  const item = {
    flatNo: f.flatNo.value.trim(),
    name: f.name.value.trim(),
    contact: f.contact.value.trim(),
    sqft: Number(f.sqft.value||0),
    parking: f.parking.value.trim()
  };
  const data = read(DB_KEYS.owners);
  const editIdx = f.dataset.editing;
  if(editIdx !== undefined) {
    data[Number(editIdx)] = item;
    delete f.dataset.editing;
  } else {
    data.push(item);
  }
  write(DB_KEYS.owners, data);
  f.reset();
  renderOwners();
});

// ====== Expenses ======
function monthOptions(sel) {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  sel.innerHTML = '<option value="">All Months</option>' + months.map((m,i)=>`<option value="${i+1}">${m}</option>`).join('');
}
function yearOptions(sel) {
  const now = new Date().getFullYear();
  let opts = '<option value="">All Years</option>';
  for(let y=now-4;y<=now+1;y++) opts += `<option value="${y}">${y}</option>`;
  sel.innerHTML = opts;
}
function renderExpenses() {
  const data = read(DB_KEYS.expenses);
  const m = Number($('#expenseMonth').value || 0);
  const y = Number($('#expenseYear').value || 0);
  const body = $('#expenseTable tbody');
  body.innerHTML = '';
  let sumSalary=0,sumFuel=0,sumMisc=0,sumAll=0;
  data
    .filter(e=> {
      const d = new Date(e.date);
      return (!m || (d.getMonth()+1)==m) && (!y || d.getFullYear()==y);
    })
    .sort((a,b)=> new Date(b.date)-new Date(a.date))
    .forEach((e, idx)=> {
      sumAll += Number(e.amount||0);
      if(e.category==='Salary') sumSalary += Number(e.amount||0);
      if(e.category==='Fuel') sumFuel += Number(e.amount||0);
      if(e.category==='Miscellaneous') sumMisc += Number(e.amount||0);
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${e.date}</td>
        <td>${e.category}</td>
        <td>${e.note||''}</td>
        <td>${fmtINR(e.amount)}</td>
        <td class="admin-only">
          <div class="table-actions">
            <button class="action" data-edit="${idx}">Edit</button>
            <button class="action danger" data-del="${idx}">Delete</button>
          </div>
        </td>`;
      body.appendChild(tr);
    });
  $('#totalSalary').textContent = fmtINR(sumSalary);
  $('#totalFuel').textContent = fmtINR(sumFuel);
  $('#totalMisc').textContent = fmtINR(sumMisc);
  $('#totalExpenses').textContent = fmtINR(sumAll);
  // role toggle
  const isAdmin = getRole()==='Admin';
  $$('#expenseTable .admin-only').forEach(el => el.style.display = isAdmin ? '' : 'none');
}

$('#expenseMonth').addEventListener('change', renderExpenses);
$('#expenseYear').addEventListener('change', renderExpenses);

$('#expenseTable').addEventListener('click',(e)=>{
  const data = read(DB_KEYS.expenses);
  if(e.target.dataset.edit !== undefined) {
    const i = Number(e.target.dataset.edit);
    const item = data[i];
    const f = $('#expenseForm');
    f.category.value = item.category;
    f.amount.value = item.amount;
    f.date.value = item.date;
    f.note.value = item.note||'';
    f.dataset.editing = i;
  }
  if(e.target.dataset.del !== undefined) {
    if(confirm('Delete this expense?')) {
      data.splice(Number(e.target.dataset.del),1);
      write(DB_KEYS.expenses, data);
      renderExpenses();
    }
  }
});

$('#expenseForm').addEventListener('submit',(e)=>{
  e.preventDefault();
  const f = e.target;
  const item = {
    category: f.category.value,
    amount: Number(f.amount.value||0),
    date: f.date.value,
    note: f.note.value.trim()
  };
  const data = read(DB_KEYS.expenses);
  const editIdx = f.dataset.editing;
  if(editIdx !== undefined) {
    data[Number(editIdx)] = item;
    delete f.dataset.editing;
  } else {
    data.push(item);
  }
  write(DB_KEYS.expenses, data);
  f.reset();
  renderExpenses();
});

// ====== Receipts ======
function renderReceipts() {
  const q = $('#receiptSearch').value.trim().toLowerCase();
  const data = read(DB_KEYS.receipts);
  const body = $('#receiptTable tbody');
  body.innerHTML = '';
  data
    .filter(r => !q || [r.flatNo, r.name, r.txnId].some(v=> String(v).toLowerCase().includes(q)))
    .sort((a,b)=> new Date(b.date)-new Date(a.date))
    .forEach((r, idx)=> {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${r.id}</td>
        <td>${r.date}</td>
        <td>${r.flatNo}</td>
        <td>${r.name}</td>
        <td>${r.month}</td>
        <td>${r.mode}</td>
        <td>${r.txnId}</td>
        <td>${fmtINR(r.amount)}</td>
        <td class="table-actions">
          <button class="action" data-print="${idx}">Print</button>
          <button class="action" data-edit="${idx}">Edit</button>
          <button class="action danger admin-only" data-del="${idx}">Delete</button>
        </td>`;
      body.appendChild(tr);
    });
  // stats
  $('#statReceipts').textContent = data.length;
  // role toggle for delete
  const isAdmin = getRole()==='Admin';
  $$('#receiptTable .admin-only').forEach(el => el.style.display = isAdmin ? '' : 'none');
}

$('#receiptSearch').addEventListener('input', renderReceipts);

$('#receiptTable').addEventListener('click', (e)=>{
  const data = read(DB_KEYS.receipts);
  if(e.target.dataset.print !== undefined) {
    const r = data[Number(e.target.dataset.print)];
    openPrintReceipt(r);
  }
  if(e.target.dataset.edit !== undefined) {
    const r = data[Number(e.target.dataset.edit)];
    const f = $('#receiptForm');
    f.flatNo.value = r.flatNo;
    f.name.value = r.name;
    f.month.value = r.month;
    f.amount.value = r.amount;
    f.mode.value = r.mode;
    f.txnId.value = r.txnId;
    f.dataset.editing = Number(e.target.dataset.edit);
  }
  if(e.target.dataset.del !== undefined) {
    if(confirm('Delete this receipt?')) {
      data.splice(Number(e.target.dataset.del),1);
      write(DB_KEYS.receipts, data);
      renderReceipts();
    }
  }
});

$('#receiptForm').addEventListener('submit',(e)=>{
  e.preventDefault();
  const f = e.target;
  const item = {
    id: uid('RCPT'),
    date: new Date().toISOString().slice(0,10),
    flatNo: f.flatNo.value.trim(),
    name: f.name.value.trim(),
    month: f.month.value.trim(),
    mode: f.mode.value,
    txnId: f.txnId.value.trim(),
    amount: Number(f.amount.value||0)
  };
  const data = read(DB_KEYS.receipts);
  const editIdx = f.dataset.editing;
  if(editIdx !== undefined) {
    // preserve old id/date
    item.id = data[Number(editIdx)].id;
    item.date = data[Number(editIdx)].date;
    data[Number(editIdx)] = item;
    delete f.dataset.editing;
  } else {
    data.push(item);
  }
  write(DB_KEYS.receipts, data);
  f.reset();
  renderReceipts();
});

function openPrintReceipt(r) {
  const win = window.open('', '_blank');
  const html = `
    <html><head><title>Receipt ${r.id}</title>
    <style>
      body{font-family:Arial,Helvetica,sans-serif;background:#f8fafc;color:#0f172a;margin:20px}
      .wrap{max-width:700px;margin:0 auto;border:1px solid #cbd5e1;padding:16px;border-radius:10px}
      .print-header{text-align:center;margin-bottom:10px}
      .muted{color:#64748b}
      .grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
      .print-box{border:1px dashed #94a3b8;padding:10px;border-radius:8px;margin-top:10px}
      table{width:100%;border-collapse:collapse}
      td,th{border-bottom:1px solid #e2e8f0;padding:8px;text-align:left}
      .footer{text-align:center;margin-top:12px;color:#64748b;font-size:12px}
      .btn{padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;background:white;cursor:pointer;margin-top:10px}
      @media print{ .btn{display:none} .wrap{border:none} }
    </style>
    </head><body>
      <div class="wrap">
        <div class="print-header">
          <h2 style="margin:4px 0">${society.name}</h2>
          <div class="muted">${society.address}</div>
          <div class="muted">Maintenance Receipt</div>
        </div>
        <div class="grid">
          <div><strong>Receipt ID:</strong> ${r.id}</div>
          <div><strong>Date:</strong> ${r.date}</div>
          <div><strong>Flat No:</strong> ${r.flatNo}</div>
          <div><strong>Owner:</strong> ${r.name}</div>
          <div><strong>Month:</strong> ${r.month}</div>
          <div><strong>Mode:</strong> ${r.mode}</div>
          <div><strong>Txn / Ref:</strong> ${r.txnId}</div>
          <div><strong>Amount:</strong> ${fmtINR(r.amount)}</div>
        </div>
        <div class="print-box">Received with thanks towards monthly maintenance.</div>
        <div class="footer">This is a system generated receipt. No signature required.</div>
        <button class="btn" onclick="window.print()">Print / Save PDF</button>
      </div>
    </body></html>`;
  win.document.write(html);
  win.document.close();
}

// ====== Announcements ======
function renderAnnouncements() {
  const data = read(DB_KEYS.announcements).sort((a,b)=> new Date(b.date)-new Date(a.date));
  const box = $('#announceList');
  box.innerHTML = '';
  data.forEach((a, idx)=>{
    const div = document.createElement('div');
    div.className = 'announcement';
    div.innerHTML = `<strong>${a.title}</strong><div class="muted">${a.date}</div>`;
    if(getRole()==='Admin') {
      const actions = document.createElement('div');
      actions.className='table-actions';
      actions.innerHTML = `<button class="action" data-edit="${idx}">Edit</button>
        <button class="action danger" data-del="${idx}">Delete</button>`;
      div.appendChild(actions);
    }
    box.appendChild(div);
  });
}

$('#announceForm').addEventListener('submit',(e)=>{
  e.preventDefault();
  const f = e.target;
  const item = {
    title: f.title.value.trim(),
    date: f.date.value
  };
  const data = read(DB_KEYS.announcements);
  if(f.dataset.editing) {
    data[Number(f.dataset.editing)] = item;
    delete f.dataset.editing;
  } else {
    data.push(item);
  }
  write(DB_KEYS.announcements, data);
  f.reset();
  renderAnnouncements();
});

$('#announceList').addEventListener('click',(e)=>{
  const data = read(DB_KEYS.announcements);
  if(e.target.dataset.edit !== undefined) {
    const i = Number(e.target.dataset.edit);
    const a = data[i];
    const f = $('#announceForm');
    f.title.value = a.title;
    f.date.value = a.date;
    f.dataset.editing = i;
  }
  if(e.target.dataset.del !== undefined) {
    if(confirm('Delete this announcement?')) {
      data.splice(Number(e.target.dataset.del),1);
      write(DB_KEYS.announcements, data);
      renderAnnouncements();
    }
  }
});

// ====== Export / Import / Demo / Clear ======
$('#exportBtn')?.addEventListener('click', ()=>{
  const blob = new Blob([JSON.stringify({
    owners: read(DB_KEYS.owners),
    expenses: read(DB_KEYS.expenses),
    receipts: read(DB_KEYS.receipts),
    announcements: read(DB_KEYS.announcements),
  }, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'mangla_landmark_backup.json'; a.click();
  setTimeout(()=> URL.revokeObjectURL(url), 1000);
});

$('#importFile')?.addEventListener('change', (e)=>{
  const file = e.target.files[0]; if(!file) return;
  const reader = new FileReader();
  reader.onload = ()=>{
    try{
      const obj = JSON.parse(reader.result);
      if(obj.owners) write(DB_KEYS.owners, obj.owners);
      if(obj.expenses) write(DB_KEYS.expenses, obj.expenses);
      if(obj.receipts) write(DB_KEYS.receipts, obj.receipts);
      if(obj.announcements) write(DB_KEYS.announcements, obj.announcements);
      renderAll();
      alert('Import successful');
    } catch(err){ alert('Invalid JSON'); }
  };
  reader.readAsText(file);
});

$('#clearAllBtn')?.addEventListener('click', ()=>{
  if(confirm('Clear ALL data? This cannot be undone.')) {
    write(DB_KEYS.owners, []);
    write(DB_KEYS.expenses, []);
    write(DB_KEYS.receipts, []);
    write(DB_KEYS.announcements, []);
    renderAll();
  }
});

$('#resetDemoBtn')?.addEventListener('click', ()=>{
  const today = new Date().toISOString().slice(0,10);
  write(DB_KEYS.owners, [
    {flatNo:'A-101', name:'Sanjay Singh', contact:'9876543210', sqft:1200, parking:'P-12'},
    {flatNo:'A-102', name:'Ritika Sharma', contact:'9826012345', sqft:1150, parking:'P-08'}
  ]);
  write(DB_KEYS.expenses, [
    {category:'Salary', amount:25000, date:today, note:'Security + Cleaner'},
    {category:'Fuel', amount:3500, date:today, note:'Generator'},
    {category:'Miscellaneous', amount:1200, date:today, note:'Plumbing repair'},
  ]);
  write(DB_KEYS.receipts, [
    {id:uid('RCPT'), date:today, flatNo:'A-101', name:'Sanjay Singh', month:'Sep-2025', mode:'UPI', txnId:'TXN12345', amount:2000},
    {id:uid('RCPT'), date:today, flatNo:'A-102', name:'Ritika Sharma', month:'Sep-2025', mode:'Bank Transfer', txnId:'NEFT9988', amount:2000}
  ]);
  write(DB_KEYS.announcements, [
    {title:'Society meeting on Sunday 11 AM at Community Hall', date:today},
    {title:'Generator maintenance on Tuesday 2–4 PM', date:today}
  ]);
  renderAll();
});

// ====== Render All & Init ======
function renderAll() {
  renderOwners();
  renderExpenses();
  renderReceipts();
  renderAnnouncements();
  // update About stats totals
  const totalExp = read(DB_KEYS.expenses).reduce((a,b)=>a+Number(b.amount||0),0);
  $('#statExpenses').textContent = fmtINR(totalExp);
}

(function init(){
  setRole(getRole());
  monthOptions($('#expenseMonth'));
  yearOptions($('#expenseYear'));
  $('#year').textContent = new Date().getFullYear();
  renderAll();
})();
