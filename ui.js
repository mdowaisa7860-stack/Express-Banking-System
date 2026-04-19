// ═══════════════════════════════════════════════════════════
//  EXPRESS BANKING SYSTEM — UI CONTROLLER
//  Handles: Login, Navigation, All CRUD operations,
//           Table rendering, DS Visualizer, Toast, Modal
// ═══════════════════════════════════════════════════════════

'use strict';

/* ─── AUTH ─── */
const CREDENTIALS = {
    admin: { pass: 'admin123', role: 'admin', label: 'Administrator' },
    customer: { pass: 'cust123', role: 'customer', label: 'Customer' }
};

let currentUser = null;
let currentRole = 'admin';
let sortAscTxn = false;
let accSortKey = null;
let accSortDir = 'asc';

function setRole(role) {
    currentRole = role;
    document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('active'));
    event.target.classList.add('active');
    const hints = { admin: 'admin / admin123', customer: 'customer / cust123' };
    document.getElementById('login-hint').textContent = '';
    document.getElementById('login-user').placeholder = role === 'admin' ? 'admin' : 'customer';
}

function handleLogin() {
    const user = document.getElementById('login-user').value.trim();
    const pass = document.getElementById('login-pass').value;
    const cred = CREDENTIALS[user];
    if (!cred || cred.pass !== pass) {
        document.getElementById('login-hint').textContent = '✕ Invalid username or password.';
        return;
    }
    currentUser = { username: user, role: cred.role, label: cred.label };
    document.getElementById('splash-screen').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    initUI();
}

function logout() {
    document.getElementById('splash-screen').classList.remove('hidden');
    document.getElementById('app').classList.add('hidden');
    document.getElementById('login-user').value = '';
    document.getElementById('login-pass').value = '';
    document.getElementById('login-hint').textContent = '';
    currentUser = null;
}

/* ─── INIT ─── */
function initUI() {
    // User info in sidebar
    document.getElementById('s-avatar').textContent = currentUser.username[0].toUpperCase();
    document.getElementById('s-name').textContent = currentUser.username;
    document.getElementById('s-role').textContent = currentUser.label;
    document.getElementById('topbar-user').textContent = currentUser.username;

    // Seed data only once
    if (Object.keys(Bank.accounts).length === 0) seedData();

    showPage('dashboard');
    setInterval(refreshDashboard, 5000);
}

/* ─── NAVIGATION ─── */
function showPage(name) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

    const page = document.getElementById('page-' + name);
    if (page) page.classList.add('active');
    const nav = document.getElementById('nav-' + name);
    if (nav) nav.classList.add('active');

    const titles = {
        dashboard: 'Dashboard', accounts: 'Account Management',
        transfer: 'Money Transfer', transactions: 'Transaction History',
        search: 'Search & Analytics', 'ds-info': 'Data Structure Explorer'
    };
    document.getElementById('page-title').textContent = titles[name] || name;

    if (name === 'dashboard') refreshDashboard();
    if (name === 'accounts') renderAccountsTable();
    if (name === 'transfer') { renderQueue(); renderTransferHistory(); }
    if (name === 'transactions') renderTransactions();
    if (name === 'search') renderAnalytics();
    if (name === 'ds-info') renderDSVisuals();

    // Close sidebar on mobile tap
    document.getElementById('sidebar').classList.remove('open');
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
}

/* ─── DASHBOARD ─── */
function refreshDashboard() {
    const allAcc = Bank.getAllAccountsArray();
    const active = allAcc.filter(a => a.status === 'Active');
    const allTxns = Bank.txnList.toArray();

    document.getElementById('stat-accounts').textContent = allAcc.length;
    document.getElementById('stat-balance').textContent = '₹' + fmt(Bank.getTotalBalance());
    document.getElementById('stat-transfers').textContent = Bank.totalTransfers;
    document.getElementById('stat-txns').textContent = allTxns.length;
    document.getElementById('dash-date').textContent = new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    // Recent 5 transactions
    const recentEl = document.getElementById('dash-recent-txns');
    const recent = allTxns.slice(0, 5);
    if (!recent.length) { recentEl.innerHTML = '<p class="empty-msg">No transactions yet.</p>'; }
    else {
        recentEl.innerHTML = recent.map(t => txnRow(t)).join('');
    }

    // Account overview
    const accEl = document.getElementById('dash-accounts');
    if (!active.length) { accEl.innerHTML = '<p class="empty-msg">No accounts.</p>'; }
    else {
        accEl.innerHTML = `<div class="table-wrap"><table>
      <thead><tr><th>Acc No</th><th>Name</th><th>Type</th><th>Balance</th><th>Status</th></tr></thead>
      <tbody>${active.slice(0, 6).map(a => `<tr>
        <td><b>${a.accNo}</b></td>
        <td>${a.name}</td>
        <td><span class="badge-pill badge-blue">${a.type}</span></td>
        <td class="amount-pos">₹${fmt(a.balance)}</td>
        <td><span class="badge-pill badge-green">Active</span></td>
      </tr>`).join('')}</tbody>
    </table></div>`;
    }
}

function txnRow(t) {
    const sign = t.amount > 0;
    const iconCls = t.type === 'Deposit' ? 'dep' : t.type === 'Withdrawal' ? 'with' : 'trf';
    const icon = t.type === 'Deposit' ? '⬆' : t.type === 'Withdrawal' ? '⬇' : '🔄';
    return `<div class="txn-row">
    <div class="txn-icon ${iconCls}">${icon}</div>
    <div class="txn-info">
      <div class="txn-title">${t.remark || t.type}</div>
      <div class="txn-sub">${t.accNo} · ${t.timestamp}</div>
    </div>
    <div class="txn-amount">
      <div class="${sign ? 'amount-pos' : 'amount-neg'}">${sign ? '+' : '-'}₹${fmt(Math.abs(t.amount))}</div>
      <div style="font-size:0.76rem;color:var(--dim)">Bal: ₹${fmt(t.balanceAfter)}</div>
    </div>
  </div>`;
}

/* ─── ACCOUNTS ─── */
function createAccount() {
    const name = document.getElementById('acc-name').value.trim();
    const type = document.getElementById('acc-type').value;
    const balance = parseFloat(document.getElementById('acc-deposit').value);
    const mobile = document.getElementById('acc-mobile').value.trim();
    const email = document.getElementById('acc-email').value.trim();
    const city = document.getElementById('acc-city').value.trim();

    const result = Bank.createAccount({ name, type, balance, mobile, email, city });
    const msgEl = document.getElementById('acc-msg');
    setMsg(msgEl, result.ok, result.msg);

    if (result.ok) {
        toast(result.msg, 'success');
        // Clear form
        ['acc-name', 'acc-deposit', 'acc-mobile', 'acc-email', 'acc-city'].forEach(id => document.getElementById(id).value = '');
        renderAccountsTable();
        refreshDashboard();
        renderDSVisuals();
    }
}

function depositWithdraw(action) {
    const accNo = document.getElementById('dw-accno').value.trim().toUpperCase();
    const amount = parseFloat(document.getElementById('dw-amount').value);
    const note = document.getElementById('dw-note').value.trim();
    const msgEl = document.getElementById('dw-msg');

    const result = action === 'deposit'
        ? Bank.deposit(accNo, amount, note || 'Cash Deposit')
        : Bank.withdraw(accNo, amount, note || 'Cash Withdrawal');

    setMsg(msgEl, result.ok, result.msg);
    if (result.ok) {
        toast(result.msg, 'success');
        ['dw-accno', 'dw-amount', 'dw-note'].forEach(id => document.getElementById(id).value = '');
        renderAccountsTable();
        refreshDashboard();
        renderDSVisuals();
        renderTransactions();
    }
}

function closeAccount() {
    const accNo = document.getElementById('close-accno').value.trim().toUpperCase();
    const result = Bank.closeAccount(accNo);
    setMsg(document.getElementById('close-msg'), result.ok, result.msg);
    if (result.ok) {
        toast(result.msg, 'info');
        document.getElementById('close-accno').value = '';
        renderAccountsTable();
        refreshDashboard();
    }
}

let currentAccSort = { key: 'accNo', dir: 'asc' };

function sortAccounts(key) {
    if (currentAccSort.key === key) currentAccSort.dir = currentAccSort.dir === 'asc' ? 'desc' : 'asc';
    else { currentAccSort.key = key; currentAccSort.dir = 'asc'; }
    renderAccountsTable();
}

function renderAccountsTable() {
    const filter = (document.getElementById('acc-filter')?.value || '').toLowerCase();
    let accounts = Bank.getAllAccountsArray();

    if (filter) {
        accounts = accounts.filter(a =>
            a.name.toLowerCase().includes(filter) || a.accNo.toLowerCase().includes(filter)
        );
    }

    // Sort using merge sort
    accounts = mergeSort(accounts, (a, b) => {
        const av = currentAccSort.key === 'balance' ? a.balance : a[currentAccSort.key]?.toString().toLowerCase();
        const bv = currentAccSort.key === 'balance' ? b.balance : b[currentAccSort.key]?.toString().toLowerCase();
        const cmp = av < bv ? -1 : av > bv ? 1 : 0;
        return currentAccSort.dir === 'asc' ? cmp : -cmp;
    });

    const tbody = document.getElementById('accounts-tbody');
    if (!accounts.length) { tbody.innerHTML = '<tr><td colspan="8" class="empty-msg">No accounts found.</td></tr>'; return; }

    tbody.innerHTML = accounts.map(a => `<tr>
    <td><b>${a.accNo}</b></td>
    <td>${a.name}</td>
    <td><span class="badge-pill badge-blue">${a.type}</span></td>
    <td class="${a.status === 'Active' ? 'amount-pos' : 'amount-neg'}">₹${fmt(a.balance)}</td>
    <td>${a.mobile}</td>
    <td>${a.city}</td>
    <td><span class="badge-pill ${a.status === 'Active' ? 'badge-green' : 'badge-red'}">${a.status}</span></td>
    <td>
      <button class="tbl-btn" onclick="viewAccountModal('${a.accNo}')">View</button>
      ${a.status === 'Active' ? `<button class="tbl-btn danger" onclick="quickClose('${a.accNo}')">Close</button>` : ''}
    </td>
  </tr>`).join('');
}

function quickClose(accNo) {
    const result = Bank.closeAccount(accNo);
    toast(result.msg, result.ok ? 'info' : 'error');
    renderAccountsTable();
    refreshDashboard();
}

function previewAccount(inputId, previewId) {
    const accNo = document.getElementById(inputId).value.trim().toUpperCase();
    const prev = document.getElementById(previewId);
    const acc = Bank.getAccount(accNo);
    prev.textContent = acc ? `✓ ${acc.name} | Bal: ₹${fmt(acc.balance)}` : '';
}

/* ─── MODAL: Account Detail ─── */
function viewAccountModal(accNo) {
    const acc = Bank.getAccount(accNo);
    if (!acc) return;
    document.getElementById('modal-title').textContent = `Account: ${accNo}`;
    const txns = Bank.txnList.toArray().filter(t => t.accNo === accNo).slice(0, 5);
    document.getElementById('modal-body').innerHTML = `
    <div class="modal-acc-detail">
      <div class="mad-item"><div class="mad-label">Name</div><div class="mad-value">${acc.name}</div></div>
      <div class="mad-item"><div class="mad-label">Account No</div><div class="mad-value">${acc.accNo}</div></div>
      <div class="mad-item"><div class="mad-label">Type</div><div class="mad-value">${acc.type}</div></div>
      <div class="mad-item"><div class="mad-label">Balance</div><div class="mad-value amount-pos">₹${fmt(acc.balance)}</div></div>
      <div class="mad-item"><div class="mad-label">Mobile</div><div class="mad-value">${acc.mobile}</div></div>
      <div class="mad-item"><div class="mad-label">Email</div><div class="mad-value">${acc.email || '—'}</div></div>
      <div class="mad-item"><div class="mad-label">City</div><div class="mad-value">${acc.city}</div></div>
      <div class="mad-item"><div class="mad-label">Status</div><div class="mad-value"><span class="badge-pill ${acc.status === 'Active' ? 'badge-green' : 'badge-red'}">${acc.status}</span></div></div>
      <div class="mad-item" style="grid-column:1/-1"><div class="mad-label">Opened</div><div class="mad-value">${acc.createdAt}</div></div>
    </div>
    <hr class="divider"/>
    <h4 style="margin-bottom:12px;font-size:0.95rem">Recent Transactions</h4>
    ${txns.length ? txns.map(t => txnRow(t)).join('') : '<p class="empty-msg">No transactions.</p>'}
  `;
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeModal() { document.getElementById('modal-overlay').classList.add('hidden'); }

/* ─── TRANSFER ─── */
function initiateTransfer() {
    const from = document.getElementById('tr-from').value.trim().toUpperCase();
    const to = document.getElementById('tr-to').value.trim().toUpperCase();
    const amount = parseFloat(document.getElementById('tr-amount').value);
    const note = document.getElementById('tr-note').value.trim();
    const msgEl = document.getElementById('tr-msg');

    // Add to queue first, then process immediately
    const qResult = Bank.enqueueTransfer(from, to, amount, note);
    if (!qResult.ok) { setMsg(msgEl, false, qResult.msg); return; }

    const result = Bank.processNextInQueue();
    setMsg(msgEl, result.ok, result.msg);
    if (result.ok) {
        toast(result.msg, 'success');
        ['tr-from', 'tr-to', 'tr-amount', 'tr-note'].forEach(id => document.getElementById(id).value = '');
        ['tr-from-preview', 'tr-to-preview'].forEach(id => document.getElementById(id).textContent = '');
        renderTransferHistory();
        renderQueue();
        refreshDashboard();
        renderDSVisuals();
        renderTransactions();
    }
}

function processQueue() {
    const result = Bank.processNextInQueue();
    setMsg(document.getElementById('queue-msg'), result.ok, result.msg);
    if (result.ok) {
        toast(result.msg, 'success');
        renderQueue();
        renderTransferHistory();
        refreshDashboard();
        renderDSVisuals();
    }
}

function undoLastTransaction() {
    const result = Bank.undoLast();
    setMsg(document.getElementById('undo-msg'), result.ok, result.msg);
    if (result.ok) {
        toast(result.msg, 'info');
        renderTransferHistory();
        renderTransactions();
        renderDSVisuals();
        refreshDashboard();
        renderAccountsTable();
    }
}

function renderQueue() {
    const qEl = document.getElementById('pending-queue');
    const items = Bank.transferQueue.toArray();
    if (!items.length) { qEl.innerHTML = '<p class="empty-msg">Queue is empty.</p>'; return; }
    qEl.innerHTML = items.map((q, i) => `<div class="queue-item">
    <div>
      <div class="q-position">#${i + 1}</div>
      <div class="q-from-to">${q.fromAccNo} → ${q.toAccNo}</div>
      <div style="font-size:0.8rem;color:var(--muted)">${q.remark || 'Transfer'}</div>
    </div>
    <div class="queue-amt">₹${fmt(q.amount)}</div>
  </div>`).join('');
    renderDSVisuals();
}

function renderTransferHistory() {
    const el = document.getElementById('transfer-history');
    const txns = Bank.txnList.toArray().filter(t => t.type === 'Transfer').slice(0, 10);
    if (!txns.length) { el.innerHTML = '<p class="empty-msg">No transfers yet.</p>'; return; }
    el.innerHTML = txns.map(t => txnRow(t)).join('');
}

/* ─── TRANSACTIONS ─── */
function renderTransactions() {
    const filterAcc = (document.getElementById('txn-filter-acc')?.value || '').toLowerCase();
    const filterType = document.getElementById('txn-filter-type')?.value || '';

    let txns = Bank.txnList.toArray();

    if (filterAcc) txns = txns.filter(t => t.accNo.toLowerCase().includes(filterAcc));
    if (filterType) txns = txns.filter(t => t.type === filterType);

    const tbody = document.getElementById('txn-tbody');
    if (!txns.length) { tbody.innerHTML = '<tr><td colspan="7" class="empty-msg">No transactions found.</td></tr>'; return; }

    tbody.innerHTML = txns.map((t, i) => `<tr>
    <td>${i + 1}</td>
    <td style="font-size:0.82rem">${t.timestamp}</td>
    <td><b>${t.accNo}</b><br><span style="font-size:0.78rem;color:var(--muted)">${Bank.accounts[t.accNo]?.name || ''}</span></td>
    <td><span class="badge-pill ${t.type === 'Deposit' ? 'badge-green' : t.type === 'Withdrawal' ? 'badge-red' : 'badge-blue'}">${t.type}</span></td>
    <td class="${t.amount > 0 ? 'amount-pos' : 'amount-neg'}">${t.amount > 0 ? '+' : '-'}₹${fmt(Math.abs(t.amount))}</td>
    <td>₹${fmt(t.balanceAfter)}</td>
    <td style="color:var(--muted);font-size:0.83rem">${t.remark || '—'}</td>
  </tr>`).join('');
}

function sortTransactions() {
    sortAscTxn = !sortAscTxn;
    const txns = Bank.txnList.toArray();
    // Merge sort by timestamp manually reversed by re-ordering LL
    // For display, we just reverse the array
    const tbody = document.getElementById('txn-tbody');
    const rows = Array.from(tbody.querySelectorAll('tr'));
    rows.reverse();
    rows.forEach(r => tbody.appendChild(r));
}

/* ─── SEARCH ─── */
function searchAccount() {
    const accNo = document.getElementById('search-accno').value.trim().toUpperCase();
    const result = document.getElementById('search-result');
    result.classList.remove('hidden');

    // Use BST search
    const found = Bank.bst.search(accNo);
    if (!found) {
        result.innerHTML = `<div class="not-found">✕ Account "${accNo}" not found in BST.</div>`;
        return;
    }
    const acc = Bank.getAccount(accNo);
    const txnCount = Bank.txnList.toArray().filter(t => t.accNo === accNo).length;
    result.innerHTML = `
    <div class="modal-acc-detail">
      <div class="mad-item"><div class="sr-label">Account No</div><div class="sr-value">${acc.accNo}</div></div>
      <div class="mad-item"><div class="sr-label">Name</div><div class="sr-value">${acc.name}</div></div>
      <div class="mad-item"><div class="sr-label">Type</div><div class="sr-value">${acc.type}</div></div>
      <div class="mad-item"><div class="sr-label">Balance</div><div class="sr-value amount-pos">₹${fmt(acc.balance)}</div></div>
      <div class="mad-item"><div class="sr-label">Mobile</div><div class="sr-value">${acc.mobile}</div></div>
      <div class="mad-item"><div class="sr-label">City</div><div class="sr-value">${acc.city}</div></div>
      <div class="mad-item"><div class="sr-label">Status</div><div class="sr-value"><span class="badge-pill ${acc.status === 'Active' ? 'badge-green' : 'badge-red'}">${acc.status}</span></div></div>
      <div class="mad-item"><div class="sr-label">Transactions</div><div class="sr-value">${txnCount}</div></div>
    </div>
    <p style="margin-top:10px;font-size:0.82rem;color:var(--green)">✔ Found via BST Binary Search in O(log n) time</p>
  `;
}

function sortAndShowAccounts(key, dir) {
    const accounts = Bank.getAllAccountsArray();
    const sorted = mergeSort(accounts, (a, b) => {
        const av = key === 'balance' ? a.balance : a[key]?.toString().toLowerCase();
        const bv = key === 'balance' ? b.balance : b[key]?.toString().toLowerCase();
        const cmp = av < bv ? -1 : av > bv ? 1 : 0;
        return dir === 'asc' ? cmp : -cmp;
    });

    const el = document.getElementById('sorted-accounts');
    if (!sorted.length) { el.innerHTML = '<p class="empty-msg">No accounts.</p>'; return; }
    el.innerHTML = `<p class="dim" style="margin-bottom:8px">Sorted by <b>${key}</b> (${dir}) using Merge Sort</p>` +
        sorted.map((a, i) => `<div class="sort-item">
      <div><span class="sort-rank">#${i + 1}</span>${a.name} <span style="color:var(--muted);font-size:0.82rem">(${a.accNo})</span></div>
      <div class="amount-pos">₹${fmt(a.balance)}</div>
    </div>`).join('');
}

function renderAnalytics() {
    const accounts = Bank.getAllAccountsArray();
    const txns = Bank.txnList.toArray();
    const active = accounts.filter(a => a.status === 'Active');
    const totalBal = active.reduce((s, a) => s + a.balance, 0);
    const avgBal = active.length ? totalBal / active.length : 0;
    const maxAcc = active.reduce((max, a) => a.balance > (max?.balance || 0) ? a : max, null);
    const minAcc = active.reduce((min, a) => a.balance < (min?.balance || Infinity) ? a : min, null);
    const deposits = txns.filter(t => t.type === 'Deposit').reduce((s, t) => s + Math.abs(t.amount), 0);
    const withdraws = txns.filter(t => t.type === 'Withdrawal').reduce((s, t) => s + Math.abs(t.amount), 0);
    const transfers = txns.filter(t => t.type === 'Transfer').length;

    const el = document.getElementById('analytics-panel');
    el.innerHTML = [
        { label: 'Total Accounts', value: accounts.length, color: 'var(--gold)' },
        { label: 'Active Accounts', value: active.length, color: 'var(--green)' },
        { label: 'Total Balance', value: '₹' + fmt(totalBal), color: 'var(--green)' },
        { label: 'Avg Balance', value: '₹' + fmt(avgBal), color: 'var(--blue)' },
        { label: 'Max Balance', value: maxAcc ? `₹${fmt(maxAcc.balance)} (${maxAcc.name})` : '—', color: 'var(--gold)' },
        { label: 'Min Balance', value: minAcc ? `₹${fmt(minAcc.balance)} (${minAcc.name})` : '—', color: 'var(--red)' },
        { label: 'Total Deposits', value: '₹' + fmt(deposits), color: 'var(--green)' },
        { label: 'Total Withdrawals', value: '₹' + fmt(withdraws), color: 'var(--red)' },
        { label: 'Transfer Txns', value: transfers, color: 'var(--purple)' },
    ].map(item => `<div class="analytic-card">
    <div class="analytic-label">${item.label}</div>
    <div class="analytic-value" style="color:${item.color}">${item.value}</div>
  </div>`).join('');
}

/* ─── DS VISUALS ─── */
function renderDSVisuals() {
    renderLLVisual();
    renderStackVisual();
    renderQueueVisual();
    renderBSTVisual();
    renderHashVisual();
    renderMergeVisual();
}

function renderLLVisual() {
    const el = document.getElementById('ll-visual');
    const txns = Bank.txnList.toArray().slice(0, 5);
    if (!txns.length) { el.innerHTML = '<span class="dim">Empty</span>'; return; }
    el.innerHTML = txns.map((t, i) => `
    <div class="ll-node">
      <div class="ll-box" title="${t.remark}">${t.accNo}<br><span style="font-size:0.68rem">${t.type}</span></div>
      ${i < txns.length - 1 ? '<span class="ll-arrow">→</span>' : '<span class="ll-arrow">→ null</span>'}
    </div>
  `).join('');
}

function renderStackVisual() {
    const el = document.getElementById('stack-visual');
    const items = Bank.undoStack.toArray().slice(0, 5);
    el.style.flexDirection = 'column';
    el.style.gap = '4px';
    if (!items.length) { el.innerHTML = '<span class="dim">Stack empty</span>'; return; }
    el.innerHTML = `<span class="dim" style="font-size:0.72rem">↑ TOP</span>` +
        items.map(item => `<div class="stack-node">${item.action} · ${item.accNo || item.fromAccNo}</div>`).join('') +
        `<span class="dim" style="font-size:0.72rem">↓ BOTTOM</span>`;
}

function renderQueueVisual() {
    const el = document.getElementById('queue-visual');
    const items = Bank.transferQueue.toArray().slice(0, 5);
    if (!items.length) { el.innerHTML = '<span class="dim">Queue empty</span>'; return; }
    el.innerHTML = `<span class="dim" style="font-size:0.72rem">FRONT→</span>` +
        items.map(q => `<div class="queue-node">${q.fromAccNo}→${q.toAccNo}</div>`).join('<span class="ll-arrow">→</span>') +
        `<span class="dim" style="font-size:0.72rem">→REAR</span>`;
}

function renderBSTVisual() {
    const el = document.getElementById('bst-visual');
    const root = Bank.bst.toVisualJSON();
    if (!root) { el.innerHTML = '<span class="dim">BST empty</span>'; return; }
    el.innerHTML = renderBSTNode(root, 0);
}

function renderBSTNode(node, depth) {
    if (!node || depth > 2) return '';
    return `<div class="bst-node-wrap">
    <div class="bst-node">${node.key}</div>
    ${(node.left || node.right) ? `<div class="bst-children">
      ${node.left ? renderBSTNode(node.left, depth + 1) : '<div></div>'}
      ${node.right ? renderBSTNode(node.right, depth + 1) : '<div></div>'}
    </div>` : ''}
  </div>`;
}

function renderHashVisual() {
    const el = document.getElementById('hash-visual');
    const accounts = Bank.getAllAccountsArray().slice(0, 4);
    el.style.flexDirection = 'column';
    el.style.gap = '4px';
    if (!accounts.length) { el.innerHTML = '<span class="dim">Hash map empty</span>'; return; }
    el.innerHTML = accounts.map(a =>
        `<div class="hash-row"><span class="hash-key">${a.accNo}</span><span class="hash-val">→ ${a.name} (₹${fmt(a.balance)})</span></div>`
    ).join('');
}

function renderMergeVisual() {
    const el = document.getElementById('merge-anim');
    const accounts = Bank.getAllAccountsArray();
    if (!accounts.length) { el.innerHTML = ''; return; }

    const vals = mergeSort(accounts, (a, b) => a.balance - b.balance).map(a => a.balance);
    const max = Math.max(...vals);
    el.innerHTML = vals.slice(0, 8).map((v, i) => {
        const h = Math.max(8, Math.round((v / max) * 36));
        const hue = 260 + i * 10;
        return `<div class="merge-bar" style="height:${h}px;background:hsl(${hue},80%,65%)"></div>`;
    }).join('');
}

/* ─── NOTIFICATIONS PANEL ─── */
function toggleNotifications() {
    const panel = document.getElementById('notif-panel');
    panel.classList.toggle('hidden');

    const list = document.getElementById('notif-list');
    if (!notifications.length) { list.innerHTML = '<p class="empty-msg">No notifications.</p>'; return; }
    list.innerHTML = notifications.map(n => `<div class="notif-item">
    <div>${n.msg}</div><div class="notif-time">${n.time}</div>
  </div>`).join('');
}

document.addEventListener('click', e => {
    const panel = document.getElementById('notif-panel');
    if (!panel.classList.contains('hidden') &&
        !panel.contains(e.target) &&
        !e.target.closest('.notif-bell')) {
        panel.classList.add('hidden');
    }
});

/* ─── TOAST ─── */
function toast(msg, type = 'info') {
    const icons = { success: '✅', error: '❌', info: 'ℹ️' };
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${msg}</span>`;
    document.getElementById('toast-container').appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(30px)'; setTimeout(() => el.remove(), 400); }, 3500);
}

/* ─── HELPERS ─── */
function setMsg(el, ok, msg) {
    el.textContent = msg;
    el.className = 'form-msg ' + (ok ? 'success' : 'error');
}

/* ─── KEYBOARD SHORTCUTS ─── */
document.addEventListener('keydown', e => {
    if (e.altKey) {
        const map = { '1': 'dashboard', '2': 'accounts', '3': 'transfer', '4': 'transactions', '5': 'search', '6': 'ds-info' };
        if (map[e.key]) { showPage(map[e.key]); e.preventDefault(); }
    }
    if (e.key === 'Escape') closeModal();
});
