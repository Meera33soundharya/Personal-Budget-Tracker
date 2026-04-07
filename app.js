/**
 * Budgetly - Premium Personal Finance Tracker
 * Core Logic & State Management
 */

// Configuration & Constants
const CAT_ICONS = { Food: '🍔', Travel: '✈️', Bills: '💡', Shopping: '🛍️', Entertainment: '🎬', Others: '📦', Income: '💰' };
const CAT_COLORS = { Food: '#f97316', Travel: '#3b82f6', Bills: '#ef4444', Shopping: '#8b5cf6', Entertainment: '#10b981', Others: '#94a3b8', Income: '#10b981' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Initial Data (Seed)
const INITIAL_DB = {
    users: [{ id: 1, name: 'Alex Morgan', email: 'alex@demo.com', pass: 'demo123', budget_limit: 5000 }],
    income: [
        { id: 1, user_id: 1, amount: 7500, description: 'Monthly Salary', date: '2026-04-01', category: 'Income' },
        { id: 2, user_id: 1, amount: 1200, description: 'Freelance project', date: '2026-04-05', category: 'Income' }
    ],
    expenses: [
        { id: 1, user_id: 1, amount: 1200, category: 'Bills', description: 'Rent', date: '2026-04-02' },
        { id: 2, user_id: 1, amount: 450, category: 'Food', description: 'Groceries & dining', date: '2026-04-03' },
        { id: 3, user_id: 1, amount: 320, category: 'Travel', description: 'Monthly commute', date: '2026-04-04' },
        { id: 4, user_id: 1, amount: 180, category: 'Entertainment', description: 'Netflix + Spotify', date: '2026-04-06' }
    ]
};

// Application State
let state = {
    user: null,
    page: 'login',
    authTab: 'login',
    filterMonth: new Date().getMonth() + 1,
    filterYear: new Date().getFullYear(),
    charts: {}
};

// Load Database from LocalStorage or use seed data
let DB = JSON.parse(localStorage.getItem('budgetly_db')) || INITIAL_DB;

function saveDB() {
    localStorage.setItem('budgetly_db', JSON.stringify(DB));
}

// Utility Functions
function showToast(msg, type = 'success') {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = `toast show ${type}`;
    setTimeout(() => { t.className = 'toast'; }, 3000);
}

function nav(page) {
    state.page = page;
    render();
    window.scrollTo(0, 0);
}

function formatCurrency(n) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
    }).format(n);
}

function formatDate(d) {
    return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function getMonthlyStats(m, y, uid) {
    const inc = DB.income.filter(i => i.user_id === uid && new Date(i.date).getMonth() + 1 === m && new Date(i.date).getFullYear() === y);
    const exp = DB.expenses.filter(e => e.user_id === uid && new Date(e.date).getMonth() + 1 === m && new Date(e.date).getFullYear() === y);
    const totalInc = inc.reduce((sum, item) => sum + item.amount, 0);
    const totalExp = exp.reduce((sum, item) => sum + item.amount, 0);
    return { inc, exp, totalInc, totalExp, balance: totalInc - totalExp };
}

function destroyCharts() {
    Object.values(state.charts).forEach(chart => {
        if (chart && typeof chart.destroy === 'function') chart.destroy();
    });
    state.charts = {};
}

// Rendering Engine
function render() {
    const root = document.getElementById('root');
    if (!root) return;

    if (!state.user && state.page !== 'login') {
        state.page = 'login';
    }

    if (state.page === 'login') {
        root.innerHTML = renderAuth();
        bindAuth();
    } else {
        const pages = {
            dashboard: { title: 'Dashboard', render: renderDashboard, bind: bindDashboard },
            'add-income': { title: 'Add Income', render: renderAddIncome, bind: bindAddIncome },
            'add-expense': { title: 'Add Expense', render: renderAddExpense, bind: bindAddExpense },
            transactions: { title: 'Transactions', render: renderTransactions, bind: bindTransactions },
            analytics: { title: 'Analytics', render: renderAnalytics, bind: bindAnalytics },
            settings: { title: 'Settings', render: renderSettings, bind: bindSettings }
        };

        const currentPage = pages[state.page] || pages.dashboard;
        root.innerHTML = renderLayout(currentPage.title, currentPage.render());
        currentPage.bind();
    }
}

function renderLayout(title, content) {
    const u = state.user;
    const navItems = [
        { id: 'dashboard', icon: '📊', label: 'Dashboard' },
        { id: 'add-income', icon: '💰', label: 'Add Income' },
        { id: 'add-expense', icon: '💸', label: 'Add Expense' },
        { id: 'transactions', icon: '📋', label: 'Transactions' },
        { id: 'analytics', icon: '📈', label: 'Analytics' },
        { id: 'settings', icon: '⚙️', label: 'Settings' }
    ];

    return `
    <div class="app">
        <aside class="sidebar" id="sidebar">
            <div class="sidebar-header">
                <div class="sidebar-logo">💰 <span>BUDGETLY</span></div>
            </div>
            <nav class="sidebar-nav">
                ${navItems.map(n => `
                    <div class="nav-item ${state.page === n.id ? 'active' : ''}" onclick="nav('${n.id}')">
                        <span class="nav-icon">${n.icon}</span>
                        <span class="nav-label">${n.label}</span>
                    </div>
                `).join('')}
            </nav>
            <div class="nav-footer">
                <div class="nav-item" onclick="logout()">
                    <span class="nav-icon">🚪</span>
                    <span class="nav-label">Sign Out</span>
                </div>
            </div>
        </aside>
        <main class="main">
            <header class="topbar">
                <div class="topbar-left">
                    <h1 class="topbar-title">${title}</h1>
                </div>
                <div class="user-profile">
                    <span class="user-name">${u.name}</span>
                    <div class="avatar">${u.name.split(' ').map(n => n[0]).join('')}</div>
                </div>
            </header>
            <div class="content animate-in">
                ${content}
            </div>
        </main>
    </div>`;
}

// Authentication Views
function renderAuth() {
    const isLogin = state.authTab === 'login';
    return `
    <div class="auth-container">
        <div class="card auth-card animate-in">
            <div style="text-align: center; margin-bottom: 32px;">
                <h2 style="font-family: 'Space Mono', monospace; color: var(--green); letter-spacing: 4px; margin-bottom: 8px;">BUDGETLY</h2>
                <p style="color: var(--text-muted); font-size: 14px;">Master your finances with precision.</p>
            </div>
            <div style="display: flex; background: var(--bg-tertiary); padding: 4px; border-radius: var(--radius-md); margin-bottom: 24px;">
                <button class="btn ${isLogin ? 'btn-primary' : 'btn-outline'}" style="flex: 1; padding: 8px;" onclick="setAuthTab('login')">Sign In</button>
                <button class="btn ${!isLogin ? 'btn-primary' : 'btn-outline'}" style="flex: 1; padding: 8px;" onclick="setAuthTab('signup')">Sign Up</button>
            </div>
            ${isLogin ? `
                <div class="field"><label>Email Address</label><input type="email" id="loginEmail" value="alex@demo.com"></div>
                <div class="field"><label>Password</label><input type="password" id="loginPass" value="demo123"></div>
                <button class="btn btn-primary" id="loginBtn" style="width: 100%; margin-top: 12px;">Sign In to Budgetly</button>
            ` : `
                <div class="field"><label>Full Name</label><input type="text" id="signupName" placeholder="Alex Morgan"></div>
                <div class="field"><label>Email Address</label><input type="email" id="signupEmail" placeholder="alex@example.com"></div>
                <div class="field"><label>Password</label><input type="password" id="signupPass" placeholder="••••••••"></div>
                <div class="field"><label>Monthly Budget Limit (₹)</label><input type="number" id="signupLimit" value="5000"></div>
                <button class="btn btn-primary" id="signupBtn" style="width: 100%; margin-top: 12px;">Create My Account</button>
            `}
        </div>
    </div>`;
}

function setAuthTab(tab) {
    state.authTab = tab;
    render();
}

function bindAuth() {
    const lb = document.getElementById('loginBtn');
    if (lb) lb.onclick = () => {
        const email = document.getElementById('loginEmail').value;
        const pass = document.getElementById('loginPass').value;
        const user = DB.users.find(u => u.email === email && u.pass === pass);
        if (user) {
            state.user = user;
            state.page = 'dashboard';
            showToast(`Welcome back, ${user.name.split(' ')[0]}!`);
            render();
        } else {
            showToast('Invalid email or password', 'error');
        }
    };

    const sb = document.getElementById('signupBtn');
    if (sb) sb.onclick = () => {
        const name = document.getElementById('signupName').value;
        const email = document.getElementById('signupEmail').value;
        const pass = document.getElementById('signupPass').value;
        const limit = parseFloat(document.getElementById('signupLimit').value) || 5000;
        
        if (!name || !email || !pass) return showToast('Please fill all fields', 'error');
        if (DB.users.find(u => u.email === email)) return showToast('Email already registered', 'error');
        
        const newUser = { id: Date.now(), name, email, pass, budget_limit: limit };
        DB.users.push(newUser);
        saveDB();
        state.user = newUser;
        state.page = 'dashboard';
        showToast('Account created successfully!');
        render();
    };
}

function logout() {
    state.user = null;
    state.page = 'login';
    render();
}

// Dashboard Page
function renderDashboard() {
    const { totalInc, totalExp, balance } = getMonthlyStats(state.filterMonth, state.filterYear, state.user.id);
    const limit = state.user.budget_limit;
    const usagePct = limit > 0 ? Math.round((totalExp / limit) * 100) : 0;
    
    let alertHtml = '';
    if (usagePct >= 100) {
        alertHtml = `<div class="alert-banner alert-danger">🚨 <strong>Budget Exceeded!</strong> You have spent ${formatCurrency(totalExp)}, which is ${usagePct}% of your ${formatCurrency(limit)} limit.</div>`;
    } else if (usagePct >= 80) {
        alertHtml = `<div class="alert-banner alert-warning">⚠️ <strong>Budget Warning:</strong> You have used ${usagePct}% of your monthly limit. ${formatCurrency(limit - totalExp)} remaining.</div>`;
    }

    return `
    ${alertHtml}
    <div class="stats-grid">
        <div class="card stat-card green">
            <span class="stat-label">Total Income</span>
            <span class="stat-value">${formatCurrency(totalInc)}</span>
            <div class="stat-change" style="color: var(--green);">Active Revenue</div>
        </div>
        <div class="card stat-card red">
            <span class="stat-label">Total Expenses</span>
            <span class="stat-value">${formatCurrency(totalExp)}</span>
            <div class="stat-change" style="color: var(--red);">Monthly Spend</div>
        </div>
        <div class="card stat-card blue">
            <span class="stat-label">Net Balance</span>
            <span class="stat-value">${formatCurrency(balance)}</span>
            <div class="stat-change" style="color: var(--blue);">Remaining Funds</div>
        </div>
        <div class="card stat-card amber">
            <span class="stat-label">Budget Used</span>
            <div style="display: flex; align-items: baseline; gap: 8px;">
                <span class="stat-value">${usagePct}%</span>
                <span style="font-size: 11px; color: var(--text-muted); font-family: 'Space Mono';">/ ${usagePct >= 100 ? 'EXCEEDED' : 'REMAINING'}</span>
            </div>
            <div style="height: 6px; background: var(--bg-accent); border-radius: 3px; margin-top: 8px; overflow: hidden;">
                <div style="height: 100%; width: ${usagePct}%; background: ${usagePct >= 100 ? 'var(--red)' : usagePct >= 80 ? 'var(--amber)' : 'var(--green)'}; transition: width 0.5s ease;"></div>
            </div>
            <div class="stat-change" style="color: var(--text-muted); margin-top: 4px;">Limit: ${formatCurrency(limit)}</div>
        </div>
    </div>
    
    <div class="charts-grid">
        <div class="card">
            <div class="section-header"><h3 class="section-title">Spending Breakdown</h3></div>
            <div style="height: 300px;"><canvas id="spendChart"></canvas></div>
        </div>
        <div class="card">
            <div class="section-header"><h3 class="section-title">Income vs Expenses</h3></div>
            <div style="height: 300px;"><canvas id="trendChart"></canvas></div>
        </div>
    </div>
    
    <div class="section-header">
        <h3 class="section-title">Recent Transactions</h3>
        <button class="btn btn-outline" style="padding: 6px 12px; font-size: 12px;" onclick="nav('transactions')">View All</button>
    </div>
    <div class="txn-list">
        ${renderTxnList(8)}
    </div>`;
}

function bindDashboard() {
    setTimeout(() => {
        const { exp } = getMonthlyStats(state.filterMonth, state.filterYear, state.user.id);
        const categories = Object.keys(CAT_ICONS).filter(k => k !== 'Income');
        const catData = categories.map(c => exp.filter(e => e.category === c).reduce((s, i) => s + i.amount, 0));
        
        const spendCtx = document.getElementById('spendChart');
        if (spendCtx) {
            state.charts.spend = new Chart(spendCtx, {
                type: 'doughnut',
                data: {
                    labels: categories,
                    datasets: [{
                        data: catData,
                        backgroundColor: Object.values(CAT_COLORS).filter((v, i) => i < 6),
                        borderWidth: 0,
                        hoverOffset: 15
                    }]
                },
                options: {
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'bottom', labels: { color: '#94a3b8', font: { family: 'Inter', size: 11 } } }
                    },
                    cutout: '70%'
                }
            });
        }

        const trendCtx = document.getElementById('trendChart');
        if (trendCtx) {
            const monthsShort = MONTHS.slice(0, new Date().getMonth() + 1);
            const incHistory = monthsShort.map((_, i) => getMonthlyStats(i + 1, state.filterYear, state.user.id).totalInc);
            const expHistory = monthsShort.map((_, i) => getMonthlyStats(i + 1, state.filterYear, state.user.id).totalExp);

            state.charts.trend = new Chart(trendCtx, {
                type: 'bar',
                data: {
                    labels: monthsShort,
                    datasets: [
                        { label: 'Income', data: incHistory, backgroundColor: '#10b981', borderRadius: 6 },
                        { label: 'Expense', data: expHistory, backgroundColor: '#ef4444', borderRadius: 6 }
                    ]
                },
                options: {
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748b' } },
                        x: { grid: { display: false }, ticks: { color: '#64748b' } }
                    }
                }
            });
        }
    }, 100);
}

function renderTxnList(limit = 0) {
    let txns = [
        ...DB.income.filter(i => i.user_id === state.user.id).map(i => ({ ...i, type: 'income' })),
        ...DB.expenses.filter(e => e.user_id === state.user.id).map(e => ({ ...e, type: 'expense' }))
    ].sort((a, b) => new Date(b.date) - new Date(a.date));

    if (limit > 0) txns = txns.slice(0, limit);

    if (txns.length === 0) return `<div style="padding: 40px; text-align: center; color: var(--text-muted);">No transactions recorded yet.</div>`;

    return txns.map(t => `
        <div class="txn-item">
            <div class="txn-icon" style="background: ${getCatColorBg(t.category, t.type)}; color: ${getCatColor(t.category, t.type)}">
                ${CAT_ICONS[t.category] || '📦'}
            </div>
            <div class="txn-details">
                <div class="txn-desc">${t.description}</div>
                <div class="txn-meta">${formatDate(t.date)} • ${t.category}</div>
            </div>
            <div class="txn-amount ${t.type === 'income' ? 'inc' : 'exp'}">
                ${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}
            </div>
            <button class="btn" style="padding: 4px; margin-left: 12px; font-size: 10px; color: var(--text-muted); opacity: 0.5;" onclick="deleteTxn(${t.id}, '${t.type}')" title="Delete">✕</button>
        </div>
    `).join('');
}

function getCatColor(cat, type) {
    if (type === 'income') return varToColor('--green');
    return CAT_COLORS[cat] || '#94a3b8';
}

function getCatColorBg(cat, type) {
    if (type === 'income') return 'rgba(16, 185, 129, 0.1)';
    const color = CAT_COLORS[cat] || '#94a3b8';
    return `${color}20`;
}

function varToColor(v) {
    return v === '--green' ? '#10b981' : '#ef4444';
}

// Add Income & Expense
function renderAddIncome() {
    return `
    <div style="max-width: 600px; margin: 0 auto;">
        <div class="card animate-in">
            <h2 style="margin-bottom: 24px;">Record Income</h2>
            <div class="field"><label>Amount (₹)</label><input type="number" id="incAmount" placeholder="e.g. 5000"></div>
            <div class="field"><label>Description</label><input type="text" id="incDesc" placeholder="e.g. Web Design Freelance"></div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
                <div class="field"><label>Category</label>
                    <select id="incCat">
                        <option>Salary</option>
                        <option>Freelance</option>
                        <option>Investment</option>
                        <option>Gift</option>
                        <option selected>Income</option>
                    </select>
                </div>
                <div class="field"><label>Date</label><input type="date" id="incDate" value="${new Date().toISOString().split('T')[0]}"></div>
            </div>
            <button class="btn btn-primary" id="saveInc" style="width: 100%;">Add Income Receipt</button>
        </div>
    </div>`;
}

function bindAddIncome() {
    const btn = document.getElementById('saveInc');
    if (btn) btn.onclick = () => {
        const amount = parseFloat(document.getElementById('incAmount').value);
        const description = document.getElementById('incDesc').value;
        const date = document.getElementById('incDate').value;
        if (!amount || !description || !date) return showToast('Fill all fields', 'error');

        DB.income.push({ id: Date.now(), user_id: state.user.id, amount, description, date, category: 'Income' });
        saveDB();
        showToast('Income recorded!');
        nav('dashboard');
    };
}

function renderAddExpense() {
    return `
    <div style="max-width: 600px; margin: 0 auto;">
        <div class="card animate-in">
            <h2 style="margin-bottom: 24px;">Record Expense</h2>
            <div class="field"><label>Amount (₹)</label><input type="number" id="expAmount" placeholder="e.g. 1200"></div>
            <div class="field"><label>Description</label><input type="text" id="expDesc" placeholder="e.g. Monthly Rent"></div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
                <div class="field"><label>Category</label>
                    <select id="expCat">
                        ${Object.keys(CAT_ICONS).filter(k => k !== 'Income').map(k => `<option>${k}</option>`).join('')}
                    </select>
                </div>
                <div class="field"><label>Date</label><input type="date" id="expDate" value="${new Date().toISOString().split('T')[0]}"></div>
            </div>
            <button class="btn btn-primary" id="saveExp" style="width: 100%;">Record Payment</button>
        </div>
    </div>`;
}

function bindAddExpense() {
    const btn = document.getElementById('saveExp');
    if (btn) btn.onclick = () => {
        const amount = parseFloat(document.getElementById('expAmount').value);
        const description = document.getElementById('expDesc').value;
        const category = document.getElementById('expCat').value;
        const date = document.getElementById('expDate').value;
        if (!amount || !description || !date) return showToast('Fill all fields', 'error');

        DB.expenses.push({ id: Date.now(), user_id: state.user.id, amount, description, date, category });
        saveDB();
        
        const { totalExp } = getMonthlyStats(new Date(date).getMonth() + 1, new Date(date).getFullYear(), state.user.id);
        const limit = state.user.budget_limit;
        const usagePct = Math.round((totalExp / limit) * 100);

        if (totalExp > limit) {
            showToast(`🚨 Budget Exceeded! (${usagePct}%)`, 'error');
        } else if (usagePct >= 80) {
            showToast(`⚠️ Budget Warning: ${usagePct}% used`, 'amber');
        } else {
            showToast('Expense recorded!');
        }
        
        nav('dashboard');
    };
}

// Transactions Page
function renderTransactions() {
    return `
    <div class="card" style="margin-bottom: 24px;">
        <div style="display: flex; gap: 16px; flex-wrap: wrap;">
            <div style="flex: 1; min-width: 150px;">
                <label style="font-size: 11px; text-transform: uppercase; color: var(--text-muted);">Search</label>
                <input type="text" id="txnSearch" placeholder="Filter by description...">
            </div>
            <div style="width: 150px;">
                <label style="font-size: 11px; text-transform: uppercase; color: var(--text-muted);">Type</label>
                <select id="txnType"><option value="all">All</option><option value="income">Income</option><option value="expense">Expense</option></select>
            </div>
        </div>
    </div>
    <div class="txn-list" id="txnMainList">
        ${renderTxnList()}
    </div>`;
}

function bindTransactions() {
    const search = document.getElementById('txnSearch');
    const type = document.getElementById('txnType');
    
    function filter() {
        const query = search.value.toLowerCase();
        const t = type.value;
        let txns = [
            ...DB.income.filter(i => i.user_id === state.user.id).map(i => ({ ...i, type: 'income' })),
            ...DB.expenses.filter(e => e.user_id === state.user.id).map(e => ({ ...e, type: 'expense' }))
        ].sort((a, b) => new Date(b.date) - new Date(a.date));

        if (t !== 'all') txns = txns.filter(txn => txn.type === t);
        if (query) txns = txns.filter(txn => txn.description.toLowerCase().includes(query));

        document.getElementById('txnMainList').innerHTML = txns.length > 0 ? txns.map(t => `
            <div class="txn-item">
                <div class="txn-icon" style="background: ${getCatColorBg(t.category, t.type)}; color: ${getCatColor(t.category, t.type)}">
                    ${CAT_ICONS[t.category] || '📦'}
                </div>
                <div class="txn-details">
                    <div class="txn-desc">${t.description}</div>
                    <div class="txn-meta">${formatDate(t.date)} • ${t.category}</div>
                </div>
                <div class="txn-amount ${t.type === 'income' ? 'inc' : 'exp'}">
                    ${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}
                </div>
                <button class="btn" style="padding: 4px 8px; font-size: 11px; color: var(--red);" onclick="deleteTxn(${t.id}, '${t.type}')">✕</button>
            </div>
        `).join('') : '<div style="padding: 40px; text-align: center; color: var(--text-muted);">No matching transactions found.</div>';
    }

    if (search) search.oninput = filter;
    if (type) type.onchange = filter;
}

window.deleteTxn = (id, type) => {
    if (type === 'income') DB.income = DB.income.filter(i => i.id !== id);
    else DB.expenses = DB.expenses.filter(e => e.id !== id);
    saveDB();
    showToast('Transaction deleted');
    render();
};

// Analytics Page
function renderAnalytics() {
    const { totalInc, totalExp, balance } = getMonthlyStats(state.filterMonth, state.filterYear, state.user.id);
    return `
    <div class="card animate-in">
        <div class="section-header">
            <h2 class="section-title">Financial Performance</h2>
            <div style="display: flex; gap: 8px;">
                <select id="anaMonth" style="padding: 6px;">${MONTHS.map((m, i) => `<option value="${i+1}" ${state.filterMonth === i+1 ? 'selected' : ''}>${m}</option>`).join('')}</select>
                <select id="anaYear" style="padding: 6px;"><option>2026</option><option>2025</option></select>
            </div>
        </div>
        <div style="height: 400px; margin-top: 24px;"><canvas id="anaMainChart"></canvas></div>
    </div>`;
}

function bindAnalytics() {
    const mon = document.getElementById('anaMonth');
    const yer = document.getElementById('anaYear');
    if (mon) mon.onchange = (e) => { state.filterMonth = parseInt(e.target.value); render(); };
    if (yer) yer.onchange = (e) => { state.filterYear = parseInt(e.target.value); render(); };

    setTimeout(() => {
        const ctx = document.getElementById('anaMainChart');
        if (ctx) {
            const { exp } = getMonthlyStats(state.filterMonth, state.filterYear, state.user.id);
            const categories = Object.keys(CAT_ICONS).filter(k => k !== 'Income');
            const data = categories.map(c => exp.filter(e => e.category === c).reduce((s, i) => s + i.amount, 0));

            state.charts.ana = new Chart(ctx, {
                type: 'polarArea',
                data: {
                    labels: categories,
                    datasets: [{
                        data: data,
                        backgroundColor: Object.values(CAT_COLORS).map(c => c + '80'),
                        borderColor: 'transparent'
                    }]
                },
                options: {
                    maintainAspectRatio: false,
                    scales: { r: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { display: false } } },
                    plugins: { legend: { position: 'right', labels: { color: '#94a3b8' } } }
                }
            });
        }
    }, 100);
}

// Settings Page
function renderSettings() {
    return `
    <div style="max-width: 600px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px;">
        <div class="card animate-in">
            <h3 style="margin-bottom: 16px;">General Settings</h3>
            <div class="field"><label>Display Name</label><input type="text" id="setName" value="${state.user.name}"></div>
            <div class="field"><label>Email Address</label><input type="email" id="setEmail" value="${state.user.email}"></div>
            <div class="field"><label>Monthly Budget Limit (₹)</label><input type="number" id="setLimit" value="${state.user.budget_limit}"></div>
            <button class="btn btn-primary" id="saveGeneral">Update Profile</button>
        </div>
        <div class="card animate-in">
            <h3 style="margin-bottom: 16px;">Security</h3>
            <div class="field"><label>New Password</label><input type="password" id="setPass" placeholder="Leave blank to keep current"></div>
            <button class="btn btn-outline" id="saveSecurity">Update Password</button>
        </div>
    </div>`;
}

function bindSettings() {
    document.getElementById('saveGeneral').onclick = () => {
        const u = DB.users.find(x => x.id === state.user.id);
        u.name = document.getElementById('setName').value;
        u.email = document.getElementById('setEmail').value;
        u.budget_limit = parseFloat(document.getElementById('setLimit').value) || 0;
        state.user = { ...u };
        saveDB();
        showToast('Settings updated');
        render();
    };
    
    document.getElementById('saveSecurity').onclick = () => {
        const pass = document.getElementById('setPass').value;
        if (!pass) return;
        const u = DB.users.find(x => x.id === state.user.id);
        u.pass = pass;
        saveDB();
        showToast('Password updated');
        document.getElementById('setPass').value = '';
    };
}

// Initialize App
render();
