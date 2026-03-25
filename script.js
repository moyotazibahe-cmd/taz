/* ════════════════════════════════════════════════════════════
   NETDESK — script.js
   Database · Auth · Admin · Employee · User · AI · Utilities
════════════════════════════════════════════════════════════ */

'use strict';

/* ════════════════════════════════════════════════════════════
   DATABASE  (localStorage wrapper)
════════════════════════════════════════════════════════════ */
const DB = {
  get(k)         { try { return JSON.parse(localStorage.getItem('nd_' + k)) || null; } catch (e) { return null; } },
  set(k, v)      { localStorage.setItem('nd_' + k, JSON.stringify(v)); },
  users()        { return this.get('users')   || []; },
  tickets()      { return this.get('tickets') || []; },
  saveUsers(u)   { this.set('users',   u); },
  saveTickets(t) { this.set('tickets', t); },
  session()      { return this.get('session'); },
  setSession(u)  { this.set('session', u); },
  clearSession() { localStorage.removeItem('nd_session'); }
};

/* ── Seed default users & sample tickets on first run ── */
function seedDB() {
  if (DB.get('seeded')) return;

  const users = [
    {
      id: 'ADM001', name: 'Alice Moyo', role: 'admin',
      password: 'admin123', email: 'alice@netdesk.co.zw',
      department: 'IT Administration', phone: '+263771000001',
      createdAt: Date.now() - 86400000 * 30
    },
    {
      id: 'EMP001', name: 'Brian Chikwanda', role: 'employee',
      password: 'emp123', email: 'brian@netdesk.co.zw',
      department: 'Network Engineering', phone: '+263771000002',
      createdAt: Date.now() - 86400000 * 20
    },
    {
      id: 'EMP002', name: 'Clara Dube', role: 'employee',
      password: 'emp123', email: 'clara@netdesk.co.zw',
      department: 'Infrastructure', phone: '+263771000003',
      createdAt: Date.now() - 86400000 * 15
    }
  ];
  DB.saveUsers(users);

  const tickets = [
    {
      id: 'TKT-0001', title: 'Cannot connect to VPN',
      description: 'I am unable to connect to the company VPN from home. Error code 800.',
      category: 'VPN', severity: 'high', status: 'resolved',
      submittedBy: 'EMP001', submittedName: 'Brian Chikwanda',
      assignedTo: null, assignedName: null,
      createdAt: Date.now() - 86400000 * 5,
      updatedAt: Date.now() - 86400000 * 3,
      aiResolved: true,
      aiResponse: 'VPN error 800 typically indicates the VPN server is unreachable. Try: 1) Check internet connection 2) Flush DNS (ipconfig /flushdns) 3) Restart VPN client 4) Ensure UDP 500/4500 ports are not blocked by your firewall.'
    },
    {
      id: 'TKT-0002', title: 'Slow internet speed in Building B',
      description: 'The internet speed in Building B conference rooms is extremely slow, affecting video calls.',
      category: 'Network Speed', severity: 'critical', status: 'in-progress',
      submittedBy: 'ADM001', submittedName: 'Alice Moyo',
      assignedTo: 'EMP002', assignedName: 'Clara Dube',
      createdAt: Date.now() - 86400000 * 2,
      updatedAt: Date.now() - 86400000 * 1,
      aiResolved: false,
      aiResponse: 'Slow speeds in a specific area often indicate: 1) Switch congestion - check port utilization 2) Wireless interference - run a WiFi survey 3) Bandwidth throttling - review QoS policies 4) Physical cable damage.'
    },
    {
      id: 'TKT-0003', title: 'DNS resolution failure',
      description: 'Multiple workstations cannot resolve internal domain names after the server update.',
      category: 'DNS', severity: 'critical', status: 'open',
      submittedBy: 'EMP001', submittedName: 'Brian Chikwanda',
      assignedTo: null, assignedName: null,
      createdAt: Date.now() - 86400000 * 1,
      updatedAt: Date.now() - 86400000 * 1,
      aiResolved: false, aiResponse: ''
    }
  ];
  DB.saveTickets(tickets);
  DB.set('seeded', true);
}

/* ════════════════════════════════════════════════════════════
   UTILITIES
════════════════════════════════════════════════════════════ */
let currentUser = null;

/* Generate next sequential ticket ID */
function genTicketId() {
  return 'TKT-' + String(DB.tickets().length + 1).padStart(4, '0');
}

/* Auto-detect severity from text keywords */
function getSeverity(desc, title) {
  const text = (title + ' ' + desc).toLowerCase();
  if (/critical|down|outage|emergency|breach|security|virus|ransomware/i.test(text)) return 'critical';
  if (/slow|fail|unable|cannot|error|crash|loop/i.test(text))                         return 'high';
  if (/intermittent|sometimes|occasional|degraded/i.test(text))                       return 'medium';
  return 'low';
}

/* HTML badge helpers */
function severityBadge(s) {
  const map    = { critical: 'badge-critical', high: 'badge-high', medium: 'badge-medium', low: 'badge-low' };
  const labels = { critical: '🔴 Critical',    high: '🟠 High',    medium: '🟡 Medium',    low: '🟢 Low' };
  return `<span class="badge ${map[s] || 'badge-low'}">${labels[s] || s}</span>`;
}
function statusBadge(s) {
  const map    = { open: 'badge-open', 'in-progress': 'badge-inprogress', resolved: 'badge-resolved', assigned: 'badge-assigned' };
  const labels = { open: 'Open',       'in-progress': 'In Progress',      resolved: 'Resolved',       assigned: 'Assigned' };
  return `<span class="badge ${map[s] || 'badge-open'}">${labels[s] || s}</span>`;
}

/* Human-readable timestamps */
function fmtDate(ts) {
  if (!ts) return '-';
  const d    = new Date(ts);
  const diff = Math.floor((Date.now() - d) / 1000);
  if (diff < 60)    return 'Just now';
  if (diff < 3600)  return Math.floor(diff / 60) + 'm ago';
  if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
  return d.toLocaleDateString('en-ZW', { month: 'short', day: 'numeric', year: 'numeric' });
}

/* Toast notifications */
function showToast(msg, type = 'info') {
  const container = document.getElementById('toastContainer');
  const el        = document.createElement('div');
  el.className    = `toast ${type}`;
  const icons     = { success: '✅', error: '❌', info: 'ℹ️' };
  el.innerHTML    = `<span>${icons[type] || '•'}</span><span>${msg}</span>`;
  container.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

/* Modal */
function openModal(html) {
  document.getElementById('modalBody').innerHTML = html;
  document.getElementById('modalOverlay').classList.add('open');
}
function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
}

/* Sidebar toggle (mobile) */
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebarOverlay').classList.toggle('show');
}

/* ════════════════════════════════════════════════════════════
   AUTH
════════════════════════════════════════════════════════════ */
function switchAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.auth-panel').forEach(p => p.classList.remove('active'));
  const idx = tab === 'login' ? 0 : 1;
  document.querySelectorAll('.auth-tab')[idx].classList.add('active');
  document.getElementById(tab === 'login' ? 'loginPanel' : 'registerPanel').classList.add('active');
}

function doLogin() {
  const id     = document.getElementById('loginId').value.trim();
  const pass   = document.getElementById('loginPass').value;
  const errEl  = document.getElementById('loginError');
  errEl.style.display = 'none';

  if (!id || !pass) {
    errEl.textContent   = 'Please enter your ID and password.';
    errEl.style.display = 'block';
    return;
  }

  const user = DB.users().find(u => (u.id === id || u.email === id) && u.password === pass);
  if (!user) {
    errEl.textContent   = 'Invalid credentials. Please try again.';
    errEl.style.display = 'block';
    return;
  }

  DB.setSession(user);
  currentUser = user;
  launchApp();
}

function doRegister() {
  const name  = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const phone = document.getElementById('regPhone').value.trim();
  const pass  = document.getElementById('regPass').value;
  const pass2 = document.getElementById('regPass2').value;
  const err   = document.getElementById('regError');
  const suc   = document.getElementById('regSuccess');
  err.style.display = 'none';
  suc.style.display = 'none';

  if (!name || !email || !pass) {
    err.textContent   = 'Name, email and password are required.';
    err.style.display = 'block';
    return;
  }
  if (pass !== pass2) {
    err.textContent   = 'Passwords do not match.';
    err.style.display = 'block';
    return;
  }
  if (pass.length < 6) {
    err.textContent   = 'Password must be at least 6 characters.';
    err.style.display = 'block';
    return;
  }

  const users = DB.users();
  if (users.find(u => u.email === email)) {
    err.textContent   = 'This email is already registered.';
    err.style.display = 'block';
    return;
  }

  const newId   = 'USR' + String(Date.now()).slice(-6);
  const newUser = {
    id: newId, name, role: 'user', password: pass,
    email, phone: phone || '', department: 'External', createdAt: Date.now()
  };
  users.push(newUser);
  DB.saveUsers(users);

  suc.textContent   = `Account created! Your User ID is ${newId}. You can now sign in.`;
  suc.style.display = 'block';
  ['regName', 'regEmail', 'regPhone', 'regPass', 'regPass2'].forEach(id => {
    document.getElementById(id).value = '';
  });
}

function doLogout() {
  DB.clearSession();
  currentUser = null;
  document.getElementById('appShell').style.display = 'none';
  document.getElementById('authScreen').style.display = 'flex';
  document.getElementById('loginId').value   = '';
  document.getElementById('loginPass').value = '';
  showToast('Signed out successfully.', 'info');
}

/* ════════════════════════════════════════════════════════════
   APP LAUNCH
════════════════════════════════════════════════════════════ */
function launchApp() {
  document.getElementById('authScreen').style.display = 'none';
  const app = document.getElementById('appShell');
  app.style.display = 'flex';

  document.getElementById('navRoleBadge').textContent =
    currentUser.role === 'admin'    ? 'Admin' :
    currentUser.role === 'employee' ? 'Employee' : 'User';

  if      (currentUser.role === 'admin')    renderAdminApp();
  else if (currentUser.role === 'employee') renderEmployeeApp();
  else                                      renderUserApp();
}

/* ════════════════════════════════════════════════════════════
   ADMIN DASHBOARD
════════════════════════════════════════════════════════════ */
let adminPage = 'overview';

function renderAdminApp() {
  const openCount = DB.tickets().filter(t => t.status === 'open').length;

  document.getElementById('sidebarContent').innerHTML = `
    <div class="sidebar-section">
      <div class="sidebar-label">Main</div>
      <div class="sidebar-item ${adminPage === 'overview'   ? 'active' : ''}" onclick="adminNav('overview')">
        <span class="si-icon">📊</span>Overview
      </div>
      <div class="sidebar-item ${adminPage === 'tickets'    ? 'active' : ''}" onclick="adminNav('tickets')">
        <span class="si-icon">🎫</span>All Tickets
        <span class="sidebar-badge">${openCount}</span>
      </div>
      <div class="sidebar-item ${adminPage === 'assign'     ? 'active' : ''}" onclick="adminNav('assign')">
        <span class="si-icon">👤</span>Assign Tasks
      </div>
    </div>
    <div class="sidebar-section">
      <div class="sidebar-label">Management</div>
      <div class="sidebar-item ${adminPage === 'employees'  ? 'active' : ''}" onclick="adminNav('employees')">
        <span class="si-icon">👥</span>Employees
      </div>
      <div class="sidebar-item ${adminPage === 'users'      ? 'active' : ''}" onclick="adminNav('users')">
        <span class="si-icon">🙋</span>All Users
      </div>
    </div>`;

  renderAdminPage();
}

function adminNav(page) {
  adminPage = page;
  renderAdminApp();
  if (window.innerWidth <= 768) toggleSidebar();
}

function renderAdminPage() {
  const mc     = document.getElementById('mainContent');
  const titles = {
    overview: 'Admin Overview', tickets: 'All Tickets',
    assign: 'Assign Tasks', employees: 'Employees', users: 'All Users'
  };
  document.getElementById('navContext').textContent = titles[adminPage] || 'Dashboard';

  const pages = {
    overview:  adminOverviewHTML,
    tickets:   adminTicketsHTML,
    assign:    adminAssignHTML,
    employees: adminEmployeesHTML,
    users:     adminUsersHTML
  };
  if (pages[adminPage]) mc.innerHTML = pages[adminPage]();
}

/* ── Admin: Overview ── */
function adminOverviewHTML() {
  const tickets  = DB.tickets();
  const open     = tickets.filter(t => t.status === 'open').length;
  const inprog   = tickets.filter(t => t.status === 'in-progress').length;
  const resolved = tickets.filter(t => t.status === 'resolved').length;
  const critical = tickets.filter(t => t.severity === 'critical').length;
  const users    = DB.users();
  const empCount = users.filter(u => u.role === 'employee').length;
  const usrCount = users.filter(u => u.role === 'user').length;
  const recent   = tickets.slice(-5).reverse();

  const severityRows = [
    ['Critical', critical,                                      'var(--critical)'],
    ['High',     tickets.filter(t => t.severity === 'high').length,   'var(--high)'],
    ['Medium',   tickets.filter(t => t.severity === 'medium').length, 'var(--medium)'],
    ['Low',      tickets.filter(t => t.severity === 'low').length,    'var(--low)']
  ];

  return `
  <div class="page active">
    <div class="page-header">
      <div class="page-title">Network Operations Overview</div>
      <div class="page-subtitle">Welcome back, ${currentUser.name} — here's your system at a glance</div>
    </div>

    <div class="stats-grid">
      <div class="stat-card"><div class="stat-icon blue">🎫</div><div><div class="stat-value">${open}</div><div class="stat-label">Open Tickets</div></div></div>
      <div class="stat-card"><div class="stat-icon orange">⚙️</div><div><div class="stat-value">${inprog}</div><div class="stat-label">In Progress</div></div></div>
      <div class="stat-card"><div class="stat-icon green">✅</div><div><div class="stat-value">${resolved}</div><div class="stat-label">Resolved</div></div></div>
      <div class="stat-card"><div class="stat-icon red">🚨</div><div><div class="stat-value">${critical}</div><div class="stat-label">Critical Issues</div></div></div>
      <div class="stat-card"><div class="stat-icon blue">👥</div><div><div class="stat-value">${empCount}</div><div class="stat-label">Employees</div></div></div>
      <div class="stat-card"><div class="stat-icon green">🙋</div><div><div class="stat-value">${usrCount}</div><div class="stat-label">Registered Users</div></div></div>
    </div>

    <div class="two-col">
      <div class="card">
        <div class="card-header">
          <div class="card-title">Recent Tickets</div>
          <button class="btn btn-outline btn-sm" onclick="adminNav('tickets')">View All</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Title</th><th>Severity</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              ${recent.map(t => `
              <tr>
                <td><span class="ticket-id">${t.id}</span></td>
                <td style="max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${t.title}</td>
                <td>${severityBadge(t.severity)}</td>
                <td>${statusBadge(t.status)}</td>
                <td style="font-size:0.8rem;color:var(--text-muted)">${fmtDate(t.createdAt)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">Ticket Breakdown</div></div>
        <div class="card-body">
          <div style="display:flex;flex-direction:column;gap:16px">
            ${severityRows.map(([label, val, colour]) => `
            <div>
              <div style="display:flex;justify-content:space-between;margin-bottom:6px">
                <span style="font-size:0.85rem;font-weight:600;color:var(--text-secondary)">${label}</span>
                <span style="font-family:var(--font-mono);font-size:0.85rem;color:var(--text-muted)">${val}/${tickets.length || 1}</span>
              </div>
              <div class="progress-bar">
                <div class="progress-fill" style="width:${tickets.length ? Math.round(val / tickets.length * 100) : 0}%;background:${colour}"></div>
              </div>
            </div>`).join('')}
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

/* ── Admin: All Tickets ── */
function adminTicketsHTML() {
  return `
  <div class="page active">
    <div class="page-header">
      <div class="page-title">All Tickets</div>
      <div class="page-subtitle">Total: ${DB.tickets().length} tickets</div>
    </div>
    <div class="card">
      <div class="card-header">
        <div class="card-title">Ticket Registry</div>
        <div class="search-bar">
          <input class="form-input" id="ticketSearch" placeholder="Search tickets…" oninput="filterTickets()">
        </div>
      </div>
      <div class="table-wrap" id="ticketTableWrap">${ticketTableHTML(DB.tickets())}</div>
    </div>
  </div>`;
}

function ticketTableHTML(tickets) {
  if (!tickets.length) {
    return `<div class="empty-state"><div class="empty-icon">🎫</div><div class="empty-title">No tickets found</div></div>`;
  }
  return `
  <table>
    <thead>
      <tr><th>ID</th><th>Title</th><th>Category</th><th>Severity</th><th>Status</th><th>Submitted By</th><th>Assigned To</th><th>Date</th><th>Actions</th></tr>
    </thead>
    <tbody>
      ${tickets.map(t => `
      <tr>
        <td><span class="ticket-id">${t.id}</span></td>
        <td style="max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
          <strong style="font-weight:600;color:var(--text-primary)">${t.title}</strong>
        </td>
        <td style="font-size:0.82rem">${t.category || '-'}</td>
        <td>${severityBadge(t.severity)}</td>
        <td>${statusBadge(t.status)}</td>
        <td style="font-size:0.82rem">${t.submittedName || t.submittedBy}</td>
        <td style="font-size:0.82rem">${t.assignedName || '<span style="color:var(--text-muted)">Unassigned</span>'}</td>
        <td style="font-size:0.8rem;color:var(--text-muted)">${fmtDate(t.createdAt)}</td>
        <td><button class="btn btn-outline btn-sm" onclick="viewTicketAdmin('${t.id}')">View</button></td>
      </tr>`).join('')}
    </tbody>
  </table>`;
}

function filterTickets() {
  const q        = document.getElementById('ticketSearch').value.toLowerCase();
  const filtered = DB.tickets().filter(t =>
    t.id.toLowerCase().includes(q) ||
    t.title.toLowerCase().includes(q) ||
    (t.submittedName || '').toLowerCase().includes(q)
  );
  document.getElementById('ticketTableWrap').innerHTML = ticketTableHTML(filtered);
}

/* ── Admin: Assign Tasks ── */
function adminAssignHTML() {
  const tickets   = DB.tickets().filter(t => t.status === 'open' || t.status === 'in-progress');
  const employees = DB.users().filter(u => u.role === 'employee');

  return `
  <div class="page active">
    <div class="page-header">
      <div class="page-title">Assign Tasks</div>
      <div class="page-subtitle">Assign unresolved tickets to employees</div>
    </div>
    <div class="card">
      <div class="card-header"><div class="card-title">Unresolved Tickets (${tickets.length})</div></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Title</th><th>Severity</th><th>Status</th><th>Assign To</th><th>Action</th></tr></thead>
          <tbody>
            ${tickets.length === 0
              ? `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">🎉</div><div class="empty-title">All tickets resolved!</div></div></td></tr>`
              : tickets.map(t => `
              <tr>
                <td><span class="ticket-id">${t.id}</span></td>
                <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${t.title}</td>
                <td>${severityBadge(t.severity)}</td>
                <td>${statusBadge(t.status)}</td>
                <td>
                  <select class="form-select" id="assign_${t.id}" style="padding:6px 10px;font-size:0.82rem;min-width:160px">
                    <option value="">-- Select Employee --</option>
                    ${employees.map(e => `<option value="${e.id}" ${t.assignedTo === e.id ? 'selected' : ''}>${e.name}</option>`).join('')}
                  </select>
                </td>
                <td><button class="btn btn-primary btn-sm" onclick="assignTicket('${t.id}')">Assign</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
  </div>`;
}

function assignTicket(id) {
  const empId = document.getElementById('assign_' + id).value;
  if (!empId) { showToast('Please select an employee.', 'error'); return; }

  const emp     = DB.users().find(u => u.id === empId);
  const tickets = DB.tickets();
  const idx     = tickets.findIndex(t => t.id === id);
  if (idx < 0) return;

  tickets[idx].assignedTo   = empId;
  tickets[idx].assignedName = emp.name;
  tickets[idx].status       = 'in-progress';
  tickets[idx].updatedAt    = Date.now();
  DB.saveTickets(tickets);

  showToast(`Ticket ${id} assigned to ${emp.name}!`, 'success');
  renderAdminApp();
}

/* ── Admin: Employees ── */
function adminEmployeesHTML() {
  const emps    = DB.users().filter(u => u.role === 'employee');
  const tickets = DB.tickets();

  return `
  <div class="page active">
    <div class="page-header">
      <div class="page-title">Employees</div>
      <div class="page-subtitle">${emps.length} registered employees</div>
    </div>
    <div class="card">
      <div class="card-body">
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px">
          ${emps.map(e => {
            const assigned = tickets.filter(t => t.assignedTo === e.id);
            const resolved = assigned.filter(t => t.status === 'resolved').length;
            return `
            <div style="padding:20px;border:1px solid var(--border);border-radius:12px;background:var(--bg2)">
              <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
                <div style="width:44px;height:44px;background:var(--blue-dim);border:1px solid var(--blue-border);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.2rem">👤</div>
                <div>
                  <div style="font-weight:700;font-size:0.95rem;color:var(--dark)">${e.name}</div>
                  <div style="font-family:var(--font-mono);font-size:0.75rem;color:var(--blue)">${e.id}</div>
                </div>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:0.82rem;color:var(--text-secondary)">
                <div>📧 ${e.email}</div>
                <div>🏢 ${e.department}</div>
                <div>📋 ${assigned.length} assigned</div>
                <div>✅ ${resolved} resolved</div>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>
  </div>`;
}

/* ── Admin: All Users ── */
function adminUsersHTML() {
  const users = DB.users();
  return `
  <div class="page active">
    <div class="page-header">
      <div class="page-title">All Users</div>
      <div class="page-subtitle">${users.length} total users in system</div>
    </div>
    <div class="card">
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Name</th><th>Role</th><th>Email</th><th>Department</th><th>Joined</th></tr></thead>
          <tbody>
            ${users.map(u => `
            <tr>
              <td><span class="ticket-id">${u.id}</span></td>
              <td><strong style="font-weight:600;color:var(--text-primary)">${u.name}</strong></td>
              <td>
                <span class="badge ${u.role === 'admin' ? 'badge-critical' : u.role === 'employee' ? 'badge-assigned' : 'badge-open'}">${u.role}</span>
              </td>
              <td style="font-size:0.85rem">${u.email}</td>
              <td style="font-size:0.85rem">${u.department}</td>
              <td style="font-size:0.8rem;color:var(--text-muted)">${fmtDate(u.createdAt)}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
  </div>`;
}

/* ── Admin: View ticket modal ── */
function viewTicketAdmin(id) {
  const t         = DB.tickets().find(t => t.id === id);
  if (!t) return;
  const employees = DB.users().filter(u => u.role === 'employee');

  openModal(`
    <div class="modal-title">Ticket ${t.id}</div>
    <div class="detail-field"><div class="detail-label">Title</div><div class="detail-value">${t.title}</div></div>
    <div class="detail-field"><div class="detail-label">Description</div><div class="detail-value" style="white-space:pre-wrap">${t.description}</div></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
      <div class="detail-field"><div class="detail-label">Severity</div><div class="detail-value">${severityBadge(t.severity)}</div></div>
      <div class="detail-field"><div class="detail-label">Status</div><div class="detail-value">${statusBadge(t.status)}</div></div>
      <div class="detail-field"><div class="detail-label">Category</div><div class="detail-value">${t.category || '-'}</div></div>
      <div class="detail-field"><div class="detail-label">Submitted By</div><div class="detail-value">${t.submittedName}</div></div>
    </div>
    ${t.aiResponse ? `
    <div class="detail-field">
      <div class="detail-label">🤖 AI Response</div>
      <div class="detail-value" style="white-space:pre-wrap;font-size:0.85rem">${t.aiResponse}</div>
    </div>` : ''}
    ${t.status !== 'resolved' ? `
    <div class="detail-field">
      <div class="detail-label">Assign To Employee</div>
      <div class="assign-row">
        <select class="form-select" id="modalAssign" style="flex:1">
          <option value="">-- Select --</option>
          ${employees.map(e => `<option value="${e.id}" ${t.assignedTo === e.id ? 'selected' : ''}>${e.name} (${e.id})</option>`).join('')}
        </select>
        <button class="btn btn-primary btn-sm" onclick="assignFromModal('${t.id}')">Assign</button>
      </div>
    </div>
    <div style="margin-top:4px">
      <button class="btn btn-success btn-sm" onclick="markResolved('${t.id}')">✅ Mark Resolved</button>
    </div>` : ''}
    <div class="modal-actions">
      <button class="btn btn-outline btn-sm" onclick="closeModal()">Close</button>
    </div>
  `);
}

function assignFromModal(ticketId) {
  const empId = document.getElementById('modalAssign').value;
  if (!empId) { showToast('Select an employee.', 'error'); return; }

  const emp     = DB.users().find(u => u.id === empId);
  const tickets = DB.tickets();
  const idx     = tickets.findIndex(t => t.id === ticketId);

  tickets[idx].assignedTo   = empId;
  tickets[idx].assignedName = emp.name;
  tickets[idx].status       = 'in-progress';
  tickets[idx].updatedAt    = Date.now();
  DB.saveTickets(tickets);

  closeModal();
  showToast(`Assigned to ${emp.name}!`, 'success');
  renderAdminApp();
}

function markResolved(id) {
  const tickets = DB.tickets();
  const idx     = tickets.findIndex(t => t.id === id);
  tickets[idx].status    = 'resolved';
  tickets[idx].updatedAt = Date.now();
  DB.saveTickets(tickets);
  closeModal();
  showToast('Ticket marked as resolved!', 'success');
  renderAdminApp();
}

/* ════════════════════════════════════════════════════════════
   EMPLOYEE DASHBOARD
════════════════════════════════════════════════════════════ */
let empPage = 'tasks';

function renderEmployeeApp() {
  const pendingCount = DB.tickets().filter(t => t.assignedTo === currentUser.id && t.status !== 'resolved').length;

  document.getElementById('sidebarContent').innerHTML = `
    <div class="sidebar-section">
      <div class="sidebar-label">My Work</div>
      <div class="sidebar-item ${empPage === 'tasks'    ? 'active' : ''}" onclick="empNav('tasks')">
        <span class="si-icon">📋</span>My Tasks
        <span class="sidebar-badge">${pendingCount}</span>
      </div>
      <div class="sidebar-item ${empPage === 'resolved' ? 'active' : ''}" onclick="empNav('resolved')">
        <span class="si-icon">✅</span>Resolved
      </div>
    </div>
    <div class="sidebar-section">
      <div class="sidebar-label">Support</div>
      <div class="sidebar-item ${empPage === 'submit'   ? 'active' : ''}" onclick="empNav('submit')">
        <span class="si-icon">➕</span>Submit Ticket
      </div>
    </div>`;

  renderEmpPage();
}

function empNav(page) {
  empPage = page;
  renderEmployeeApp();
  if (window.innerWidth <= 768) toggleSidebar();
}

function renderEmpPage() {
  const mc     = document.getElementById('mainContent');
  const titles = { tasks: 'My Tasks', resolved: 'Resolved Tasks', submit: 'Submit Ticket' };
  document.getElementById('navContext').textContent = titles[empPage] || 'Dashboard';

  if      (empPage === 'tasks')    mc.innerHTML = empTasksHTML(false);
  else if (empPage === 'resolved') mc.innerHTML = empTasksHTML(true);
  else if (empPage === 'submit')   mc.innerHTML = submitTicketHTML();
}

function empTasksHTML(showResolved) {
  const tickets = DB.tickets().filter(t =>
    t.assignedTo === currentUser.id &&
    (showResolved ? t.status === 'resolved' : t.status !== 'resolved')
  );

  return `
  <div class="page active">
    <div class="page-header">
      <div class="page-title">${showResolved ? 'Resolved Tasks' : 'Assigned Tasks'}</div>
      <div class="page-subtitle">${tickets.length} ticket${tickets.length !== 1 ? 's' : ''}</div>
    </div>

    ${tickets.length === 0 ? `
    <div class="card"><div class="card-body">
      <div class="empty-state">
        <div class="empty-icon">${showResolved ? '🏆' : '📭'}</div>
        <div class="empty-title">${showResolved ? 'No resolved tasks yet' : 'No tasks assigned to you'}</div>
        <div class="empty-text">Check back later</div>
      </div>
    </div></div>` : ''}

    ${tickets.map(t => `
    <div class="card">
      <div class="card-header">
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <span class="ticket-id">${t.id}</span>
          <strong style="color:var(--dark);font-size:1rem">${t.title}</strong>
          ${severityBadge(t.severity)}
          ${statusBadge(t.status)}
        </div>
        <div style="display:flex;gap:8px">
          ${t.status !== 'resolved' ? `<button class="btn btn-success btn-sm" onclick="empResolve('${t.id}')">✅ Mark Resolved</button>` : ''}
          <button class="btn btn-outline btn-sm" onclick="viewTicketEmp('${t.id}')">Details</button>
        </div>
      </div>
      <div class="card-body">
        <p style="font-size:0.9rem;color:var(--text-secondary);margin-bottom:12px">${t.description}</p>
        ${t.aiResponse ? `
        <div style="background:rgba(0,112,243,0.05);border:1px solid var(--blue-border);border-radius:8px;padding:12px;font-size:0.85rem">
          <strong style="color:var(--blue)">🤖 AI Suggestion:</strong>
          <p style="margin-top:6px;color:var(--text-secondary);line-height:1.6">${t.aiResponse}</p>
        </div>` : ''}
        <div style="display:flex;gap:20px;margin-top:14px;font-size:0.8rem;color:var(--text-muted)">
          <span>📅 ${fmtDate(t.createdAt)}</span>
          <span>🙋 ${t.submittedName}</span>
          <span>🏷️ ${t.category || 'General'}</span>
        </div>
      </div>
    </div>`).join('')}
  </div>`;
}

function empResolve(id) {
  const tickets = DB.tickets();
  const idx     = tickets.findIndex(t => t.id === id);
  tickets[idx].status    = 'resolved';
  tickets[idx].updatedAt = Date.now();
  DB.saveTickets(tickets);
  showToast('Ticket marked as resolved!', 'success');
  renderEmployeeApp();
}

function viewTicketEmp(id) {
  const t = DB.tickets().find(t => t.id === id);
  openModal(`
    <div class="modal-title">Ticket ${t.id}</div>
    <div class="detail-field"><div class="detail-label">Title</div><div class="detail-value">${t.title}</div></div>
    <div class="detail-field"><div class="detail-label">Description</div><div class="detail-value" style="white-space:pre-wrap">${t.description}</div></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
      <div class="detail-field"><div class="detail-label">Severity</div><div class="detail-value">${severityBadge(t.severity)}</div></div>
      <div class="detail-field"><div class="detail-label">Status</div><div class="detail-value">${statusBadge(t.status)}</div></div>
    </div>
    ${t.aiResponse ? `
    <div class="detail-field">
      <div class="detail-label">🤖 AI Response</div>
      <div class="detail-value" style="white-space:pre-wrap;font-size:0.85rem">${t.aiResponse}</div>
    </div>` : ''}
    <div class="modal-actions">
      ${t.status !== 'resolved'
        ? `<button class="btn btn-success btn-sm" onclick="empResolve('${t.id}');closeModal()">Mark Resolved</button>`
        : ''}
      <button class="btn btn-outline btn-sm" onclick="closeModal()">Close</button>
    </div>
  `);
}

/* ════════════════════════════════════════════════════════════
   USER DASHBOARD
════════════════════════════════════════════════════════════ */
let userPage = 'submit';

function renderUserApp() {
  document.getElementById('sidebarContent').innerHTML = `
    <div class="sidebar-section">
      <div class="sidebar-label">My Support</div>
      <div class="sidebar-item ${userPage === 'submit'    ? 'active' : ''}" onclick="userNav('submit')">
        <span class="si-icon">➕</span>Submit Complaint
      </div>
      <div class="sidebar-item ${userPage === 'mytickets' ? 'active' : ''}" onclick="userNav('mytickets')">
        <span class="si-icon">📋</span>My Tickets
      </div>
    </div>`;

  renderUserPage();
}

function userNav(page) {
  userPage = page;
  renderUserApp();
  if (window.innerWidth <= 768) toggleSidebar();
}

function renderUserPage() {
  const mc = document.getElementById('mainContent');
  document.getElementById('navContext').textContent =
    userPage === 'submit' ? 'Submit Complaint' : 'My Tickets';

  if      (userPage === 'submit')    mc.innerHTML = submitTicketHTML();
  else if (userPage === 'mytickets') mc.innerHTML = myTicketsHTML();
}

/* ════════════════════════════════════════════════════════════
   SUBMIT TICKET  (shared by Employee & User)
════════════════════════════════════════════════════════════ */
function submitTicketHTML() {
  return `
  <div class="page active">
    <div class="page-header">
      <div class="page-title">Submit Network Complaint</div>
      <div class="page-subtitle">Describe your issue and our AI will attempt to resolve it</div>
    </div>

    <div class="two-col">
      <!-- Ticket form -->
      <div class="card">
        <div class="card-header"><div class="card-title">New Complaint</div></div>
        <div class="card-body">
          <div class="complaint-form">
            <div class="form-group">
              <label class="form-label">Issue Title</label>
              <input type="text" class="form-input" id="ticketTitle" placeholder="Brief title for your issue">
            </div>
            <div class="form-row">
              <div class="form-group" style="margin-bottom:0">
                <label class="form-label">Category</label>
                <select class="form-select" id="ticketCategory">
                  <option>VPN</option>
                  <option>Internet Speed</option>
                  <option>DNS</option>
                  <option>WiFi</option>
                  <option>Firewall</option>
                  <option>Email</option>
                  <option>Switch/Router</option>
                  <option>Security</option>
                  <option>Other</option>
                </select>
              </div>
              <div class="form-group" style="margin-bottom:0">
                <label class="form-label">Location</label>
                <input type="text" class="form-input" id="ticketLocation" placeholder="Building/Floor/Room">
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Detailed Description</label>
              <textarea class="form-input" id="ticketDesc"
                placeholder="Describe the problem in detail, include error messages, affected devices, when it started…"></textarea>
            </div>
            <button class="btn btn-primary" onclick="submitTicket()">🚀 Submit &amp; Get AI Help</button>
          </div>
        </div>
      </div>

      <!-- AI Chat -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">🤖 AI Assistant</div>
          <span class="badge badge-open" style="animation:pulseGlow 2s infinite">Live</span>
        </div>
        <div class="card-body" style="padding-top:14px">
          <div class="chat-container">
            <div class="chat-messages" id="chatMessages">
              <div class="chat-msg bot">
                <div class="chat-avatar bot-av">🤖</div>
                <div class="chat-bubble">
                  Hi! I'm your Network AI Assistant. Submit a ticket and I'll analyse it, or ask me any networking question directly.
                </div>
              </div>
            </div>
            <div class="chat-input-row">
              <input type="text" class="form-input" id="chatInput"
                placeholder="Ask a networking question…"
                onkeydown="if(event.key==='Enter') sendChatMsg()">
              <button class="btn btn-primary btn-sm" onclick="sendChatMsg()">Send</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

function submitTicket() {
  const title    = document.getElementById('ticketTitle').value.trim();
  const desc     = document.getElementById('ticketDesc').value.trim();
  const category = document.getElementById('ticketCategory').value;
  const location = document.getElementById('ticketLocation').value;

  if (!title || !desc) {
    showToast('Please fill in title and description.', 'error');
    return;
  }

  const severity = getSeverity(desc, title);
  const id       = genTicketId();
  const ticket   = {
    id, title, description: desc, category, location,
    severity, status: 'open',
    submittedBy:  currentUser.id,
    submittedName: currentUser.name,
    assignedTo: null, assignedName: null,
    createdAt: Date.now(), updatedAt: Date.now(),
    aiResolved: false, aiResponse: ''
  };

  const tickets = DB.tickets();
  tickets.push(ticket);
  DB.saveTickets(tickets);

  showToast(`Ticket ${id} created! Severity: ${severity.toUpperCase()}`, 'success');
  ['ticketTitle', 'ticketDesc', 'ticketLocation'].forEach(fId => {
    document.getElementById(fId).value = '';
  });

  const chatPrompt =
    `I just submitted a ticket:\nTitle: ${title}\nCategory: ${category}\nDescription: ${desc}\n\n` +
    `Please provide step-by-step troubleshooting advice.`;
  addChatMsg(title, 'user');
  callAI(chatPrompt, id);
}

function myTicketsHTML() {
  const tickets = DB.tickets()
    .filter(t => t.submittedBy === currentUser.id)
    .reverse();

  return `
  <div class="page active">
    <div class="page-header">
      <div class="page-title">My Tickets</div>
      <div class="page-subtitle">${tickets.length} tickets submitted</div>
    </div>

    ${tickets.length === 0 ? `
    <div class="card"><div class="card-body">
      <div class="empty-state">
        <div class="empty-icon">📭</div>
        <div class="empty-title">No tickets yet</div>
        <div class="empty-text">Submit a complaint to get started</div>
      </div>
    </div></div>` : ''}

    ${tickets.map(t => `
    <div class="card">
      <div class="card-header">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <span class="ticket-id">${t.id}</span>
          <strong style="color:var(--dark)">${t.title}</strong>
          ${severityBadge(t.severity)}
          ${statusBadge(t.status)}
        </div>
        <span style="font-size:0.8rem;color:var(--text-muted)">${fmtDate(t.createdAt)}</span>
      </div>
      <div class="card-body">
        <p style="font-size:0.88rem;color:var(--text-secondary);margin-bottom:10px">${t.description}</p>
        ${t.assignedName
          ? `<div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:8px">👤 Assigned to: <strong>${t.assignedName}</strong></div>`
          : ''}
        ${t.aiResponse
          ? `<div style="background:rgba(0,112,243,0.05);border:1px solid var(--blue-border);border-radius:8px;padding:12px;font-size:0.84rem">
               <strong style="color:var(--blue)">🤖 AI Suggestions:</strong>
               <p style="margin-top:6px;color:var(--text-secondary);white-space:pre-wrap;line-height:1.6">${t.aiResponse}</p>
             </div>`
          : '<div style="font-size:0.82rem;color:var(--text-muted)">⏳ Awaiting AI analysis…</div>'}
      </div>
    </div>`).join('')}
  </div>`;
}

/* ════════════════════════════════════════════════════════════
   AI CHATBOT
════════════════════════════════════════════════════════════ */
function addChatMsg(text, role) {
  const container = document.getElementById('chatMessages');
  if (!container) return;

  const div       = document.createElement('div');
  div.className   = `chat-msg ${role}`;
  div.innerHTML   = role === 'bot'
    ? `<div class="chat-avatar bot-av">🤖</div><div class="chat-bubble">${text}</div>`
    : `<div class="chat-avatar user-av">👤</div><div class="chat-bubble">${text}</div>`;

  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function showTyping() {
  const container = document.getElementById('chatMessages');
  if (!container) return null;

  const div     = document.createElement('div');
  div.className = 'chat-msg bot';
  div.id        = 'typingIndicator';
  div.innerHTML = `<div class="chat-avatar bot-av">🤖</div>
    <div class="typing-indicator"><span></span><span></span><span></span></div>`;

  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
  return div;
}

function sendChatMsg() {
  const input = document.getElementById('chatInput');
  const msg   = input.value.trim();
  if (!msg) return;
  addChatMsg(msg, 'user');
  input.value = '';
  callAI(msg, null);
}

async function callAI(prompt, ticketId) {
  const typing = showTyping();
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model:      'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system:
          'You are an expert Network Support AI Assistant. Your role is to help users troubleshoot ' +
          'networking problems. Provide clear, concise, numbered step-by-step solutions. Focus on ' +
          'practical advice. If the issue is critical, say so. Keep responses under 300 words.',
        messages: [{ role: 'user', content: prompt }]
      })
    });

    const data   = await response.json();
    if (typing) typing.remove();

    const aiText = data.content?.[0]?.text ||
      'I was unable to process that request. Please try again or contact your admin.';
    addChatMsg(aiText, 'bot');

    if (ticketId) saveAIResponse(ticketId, aiText);

  } catch (e) {
    if (typing) typing.remove();
    const fallback = localAI(prompt);
    addChatMsg(fallback, 'bot');
    if (ticketId) saveAIResponse(ticketId, fallback);
  }
}

function saveAIResponse(ticketId, aiText) {
  const tickets = DB.tickets();
  const idx     = tickets.findIndex(t => t.id === ticketId);
  if (idx < 0) return;
  tickets[idx].aiResponse = aiText;
  if (/resolved|fix(ed)?|solution|should (work|resolve)|try this/i.test(aiText)) {
    tickets[idx].aiResolved = true;
  }
  DB.saveTickets(tickets);
}

/* Local fallback knowledge base */
function localAI(prompt) {
  const p = prompt.toLowerCase();
  if (/vpn/i.test(p))
    return 'VPN Troubleshooting:\n1. Check internet connection is active\n2. Restart VPN client application\n3. Try a different VPN server\n4. Flush DNS: run \'ipconfig /flushdns\'\n5. Ensure UDP 500/4500 ports are not blocked by firewall\n6. Contact IT if issue persists';
  if (/slow|speed|bandwidth/i.test(p))
    return 'Speed Issues:\n1. Run a speed test (fast.com)\n2. Restart modem/router\n3. Connect via ethernet instead of WiFi\n4. Check for background downloads\n5. Clear browser cache\n6. Contact helpdesk if under 10 Mbps on wired';
  if (/dns/i.test(p))
    return 'DNS Issues:\n1. Flush DNS: \'ipconfig /flushdns\'\n2. Change DNS to 8.8.8.8 (Google)\n3. Restart network adapter\n4. Check hosts file for conflicts\n5. Run \'nslookup [domain]\' to test resolution';
  if (/wifi|wireless/i.test(p))
    return 'WiFi Issues:\n1. Forget network and reconnect\n2. Move closer to the access point\n3. Check for interference (microwaves, thick walls)\n4. Update network driver\n5. Restart router/access point';
  if (/firewall/i.test(p))
    return 'Firewall Issues:\n1. Temporarily disable firewall to test\n2. Check inbound/outbound rules\n3. Allow the application through firewall\n4. Check Windows Defender settings\n5. Escalate to network admin if corporate firewall';
  return 'Thank you for your query. Please provide more details:\n• Error messages you are seeing\n• When the problem started\n• Which devices are affected\n• Steps already tried\n\nThis will help us provide better assistance.';
}

/* ════════════════════════════════════════════════════════════
   INIT
════════════════════════════════════════════════════════════ */
/* Close modal when clicking the backdrop */
document.getElementById('modalOverlay').addEventListener('click', function (e) {
  if (e.target === this) closeModal();
});

window.addEventListener('DOMContentLoaded', () => {
  seedDB();

  setTimeout(() => {
    document.getElementById('loadingScreen').style.display = 'none';
    const session = DB.session();
    if (session) {
      currentUser = session;
      launchApp();
    } else {
      document.getElementById('authScreen').style.display = 'flex';
    }
  }, 1800);
});
