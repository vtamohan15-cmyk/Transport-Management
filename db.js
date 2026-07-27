/* ============================================================
   db.js — shared data layer for the Equipment Rental
   Management System. Plain localStorage, no backend.
   Every page (dashboard, vehicles, customers, bookings,
   drivers, income, expense) includes this file before its
   own page script.
   ============================================================ */

const DB_KEYS = {
  vehicles: 'erm_vehicles',
  customers: 'erm_customers',
  bookings: 'erm_bookings',
  drivers: 'erm_drivers',
  income: 'erm_income',
  expenses: 'erm_expenses',
  adminUsers: 'erm_admin_users',
  seeded: 'erm_seeded_v10'
};

const MATERIALS_LIST = [
  'குண்டு கல்',
  'பங்கர் வேஸ்ட்',
  'டஸ்ட்',
  'பிரேம்மரி டஸ்ட்',
  'ரேட்மிஸ்',
  '1/4 ஜல்லி',
  '1/2 ஜல்லி',
  '3/4 ஜல்லி',
  '1 1/2ஜல்லி',
  'குவாரி வேஸ்ட்',
  'சரல்',
  'கருப்பு B M sand',
  'கருப்பு P M sand Nice',
  'வெள்ளை M sand',
  'வெள்ளை P sand Nice',
  'கருப்பு M sand வேஸ்ட்',
  'வெள்ளை M sand வேஸ்ட்',
  'செங்கல்',
  'ஹாலோ பிளாக் 4,6,8 size',
  'பிலே ஆஷ்',
  'பேவேர் பிளாக்',
  'வேட் லெஸ் பிளாக்',
  'லாக் பிரிக்ஸ்',
  'கடப்பா கல்',
  'சுடு தலக்கல்',
  'குளிங் தலக்கல்'
];

/* ---------- low level read / write (legacy / no-op) ---------- */
function dbRead(key) { return []; }
function dbWrite(key, arr) { return true; }

function uid(prefix) {
  return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function todayISO() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

/* ---------- generic CRUD per collection (REST API via Sync XHR with Caching) ---------- */
let dbCache = {};

const isLocalEnv = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.protocol === 'file:';
const API_BASE = window.location.port === '3000'
  ? ''
  : (isLocalEnv ? 'http://localhost:3000' : 'https://transport-management-xjtw.onrender.com');

let apiFetchFailed = false;

function showGlobalLoaderError(message) {
  apiFetchFailed = true;
  const loader = document.getElementById('globalLoader');
  const spinner = document.getElementById('globalLoaderSpinner');
  const text = document.getElementById('globalLoaderText');
  const errorDiv = document.getElementById('globalLoaderError');
  const errorMsg = document.getElementById('globalLoaderErrorMsg');

  if (loader && errorDiv) {
    if (spinner) spinner.style.display = 'none';
    if (text) text.style.display = 'none';
    errorDiv.style.display = 'flex';
    if (errorMsg && message) errorMsg.textContent = message;
    loader.classList.remove('fade-out');
  }
}

function initLoader() {
  if (document.getElementById('globalLoader')) return;

  const style = document.createElement('style');
  style.textContent = `
    .global-loader-overlay {
      position: fixed;
      top: 0; left: 0;
      width: 100vw; height: 100vh;
      background: rgba(28, 31, 34, 0.95);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      z-index: 99999;
      transition: opacity 0.3s ease, visibility 0.3s ease;
      color: #fff;
      font-family: 'Inter', sans-serif;
    }
    .global-loader-overlay.fade-out {
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
    }
    .global-loader-spinner {
      width: 48px; height: 48px;
      border: 4px solid rgba(232, 162, 61, 0.15);
      border-top: 4px solid #E8A23D;
      border-radius: 50%;
      animation: global-spin 0.8s linear infinite;
      margin-bottom: 20px;
    }
    .global-loader-text {
      font-size: 14px;
      font-weight: 600;
      letter-spacing: 1.5px;
      color: #fff;
      font-family: 'Barlow Condensed', sans-serif;
      text-transform: uppercase;
    }
    .global-loader-error {
      display: none;
      flex-direction: column;
      align-items: center;
      text-align: center;
      max-width: 320px;
      padding: 20px;
    }
    .global-loader-error svg {
      width: 48px; height: 48px;
      stroke: #C1502E;
      margin-bottom: 15px;
    }
    .global-loader-error h3 {
      margin: 0 0 10px;
      font-family: 'Barlow Condensed', sans-serif;
      font-size: 20px;
      text-transform: uppercase;
      color: #fff;
    }
    .global-loader-error p {
      margin: 0;
      font-size: 14px;
      color: #a0aec0;
      line-height: 1.4;
    }
    @keyframes global-spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `;
  document.head.appendChild(style);

  const loader = document.createElement('div');
  loader.id = 'globalLoader';
  loader.className = 'global-loader-overlay';
  loader.innerHTML = `
    <div class="global-loader-spinner" id="globalLoaderSpinner"></div>
    <div class="global-loader-text" id="globalLoaderText">Connecting to Database...</div>
    <div class="global-loader-error" id="globalLoaderError">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <h3>Connection Failed</h3>
      <p id="globalLoaderErrorMsg">Could not retrieve data from the server.</p>
    </div>
  `;
  document.body.appendChild(loader);
}

if (document.body) {
  initLoader();
} else {
  document.addEventListener('DOMContentLoaded', initLoader);
}

function dbClearCache() {
  dbCache = {};
}

function getOfflineDefaults(resource) {
  if (resource === 'admin_users') {
    return [
      { id: 'admin_users_1', name: 'Surya Admin', username: 'admin', password: 'admin123', mobile: '9876543210', email: 'admin@suryatransport.com', role: 'Super Admin', status: 'Active' },
      { id: 'admin_users_2', name: 'Office Manager', username: 'manager', password: 'manager123', mobile: '9444112233', email: 'manager@suryatransport.com', role: 'Manager', status: 'Active' }
    ];
  }
  if (resource === 'vehicles') {
    return [
      { id: 'veh_101', name: 'JCB 3DX Super', number: 'TN 38 AB 1234', type: 'JCB', status: 'Available' },
      { id: 'veh_102', name: 'Tata Tipper 10 Wheel', number: 'TN 38 CD 5678', type: 'Tipper', status: 'On Trip' },
      { id: 'veh_103', name: 'Mahindra Tractor 575', number: 'TN 38 EF 9012', type: 'Tractor', status: 'Available' },
      { id: 'veh_104', name: 'Hitachi EX 200', number: 'TN 38 GH 3456', type: 'Hitachi', status: 'Maintenance' },
      { id: 'veh_105', name: 'Ashok Leyland Tipper', number: 'TN 38 IJ 7890', type: 'Tipper', status: 'Available' }
    ];
  }
  if (resource === 'customers') {
    return [
      { id: 'cust_101', name: 'Murugan Builders & Co', mobile: '9842211223', address: 'Saravanampatti, Coimbatore' },
      { id: 'cust_102', name: 'Kumar Constructions', mobile: '9789012345', address: 'Avinashi Road, Tiruppur' },
      { id: 'cust_103', name: 'Sri Lakshmi Brick Works', mobile: '9443322110', address: 'Thudiyalur, Coimbatore' },
      { id: 'cust_104', name: 'Selvam Earth Movers', mobile: '9626011122', address: 'Palladam Road, Tiruppur' }
    ];
  }
  if (resource === 'bookings') {
    const today = typeof todayISO === 'function' ? todayISO() : new Date().toISOString().slice(0, 10);
    return [
      { id: 'book_101', customerId: 'cust_101', vehicleId: 'veh_101', date: today, location: 'Saravanampatti IT Park Site', material: 'குண்டு கல்', loadCount: 5, workingHours: 6.5, amount: 12500, status: 'Completed' },
      { id: 'book_102', customerId: 'cust_102', vehicleId: 'veh_102', date: today, location: 'Avinashi Highway Project', material: '1/2 ஜல்லி', loadCount: 3, workingHours: 4, amount: 8000, status: 'In Progress' },
      { id: 'book_103', customerId: 'cust_103', vehicleId: 'veh_103', date: today, location: 'Thudiyalur Housing Layout', material: 'M sand', loadCount: 4, workingHours: 5, amount: 9500, status: 'Completed' },
      { id: 'book_104', customerId: 'cust_104', vehicleId: 'veh_105', date: today, location: 'Palladam Industrial Area', material: 'டஸ்ட்', loadCount: 2, workingHours: 3, amount: 6000, status: 'Pending' }
    ];
  }
  if (resource === 'drivers') {
    return [
      { id: 'driv_101', name: 'Senthil Kumar', mobile: '9626011122', vehicleId: 'veh_101' },
      { id: 'driv_102', name: 'Prakash Raj', mobile: '9443322110', vehicleId: 'veh_102' },
      { id: 'driv_103', name: 'Muthu Vel', mobile: '9842233445', vehicleId: 'veh_103' },
      { id: 'driv_104', name: 'Karthik Raja', mobile: '9789055667', vehicleId: 'veh_105' }
    ];
  }
  if (resource === 'income') {
    const today = typeof todayISO === 'function' ? todayISO() : new Date().toISOString().slice(0, 10);
    return [
      { id: 'inc_101', date: today, customerId: 'cust_101', vehicleId: 'veh_101', amount: 12500, bookingId: 'book_101' },
      { id: 'inc_102', date: today, customerId: 'cust_103', vehicleId: 'veh_103', amount: 9500, bookingId: 'book_103' }
    ];
  }
  if (resource === 'expenses') {
    const today = typeof todayISO === 'function' ? todayISO() : new Date().toISOString().slice(0, 10);
    return [
      { id: 'exp_101', date: today, type: 'Diesel / Fuel', amount: 4500 },
      { id: 'exp_102', date: today, type: 'Maintenance & Service', amount: 1800 },
      { id: 'exp_103', date: today, type: 'Driver Beta / Salary', amount: 1200 }
    ];
  }
  return [];
}

function dbList(key) {
  if (dbCache[key]) {
    return dbCache[key];
  }
  const resource = key.replace('erm_', '');
  try {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', API_BASE + '/api/' + resource, false);
    xhr.send();
    if (xhr.status === 200) {
      dbCache[key] = JSON.parse(xhr.responseText);
      localStorage.setItem(key, xhr.responseText);
      const loader = document.getElementById('globalLoader');
      if (loader) loader.style.display = 'none';
      return dbCache[key];
    }
    throw new Error('Status ' + xhr.status);
  } catch (e) {
    console.warn('API dbList failed for ' + resource + ', using fallback/localStorage.', e);
    const localData = localStorage.getItem(key);
    if (localData) {
      dbCache[key] = JSON.parse(localData);
      const loader = document.getElementById('globalLoader');
      if (loader) loader.style.display = 'none';
      return dbCache[key];
    }
    const defaults = getOfflineDefaults(resource);
    dbCache[key] = defaults;
    if (defaults.length > 0) {
      localStorage.setItem(key, JSON.stringify(defaults));
      const loader = document.getElementById('globalLoader');
      if (loader) loader.style.display = 'none';
    }
    return defaults;
  }
}

function dbGet(key, id) {
  try {
    if (dbCache[key]) {
      const found = dbCache[key].find(r => r.id === id);
      if (found) return found;
    }
    const list = dbList(key);
    return list.find(r => r.id === id) || null;
  } catch (e) {
    console.error('API dbGet failed', e);
    return null;
  }
}

function dbInsert(key, record) {
  dbClearCache();
  const resource = key.replace('erm_', '');
  try {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', API_BASE + '/api/' + resource, false);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.send(JSON.stringify(record));
    if (xhr.status === 200 || xhr.status === 201) {
      const res = JSON.parse(xhr.responseText);
      const list = dbList(key);
      if (!list.find(r => r.id === res.id)) {
        list.push(res);
        localStorage.setItem(key, JSON.stringify(list));
      }
      return res;
    }
    throw new Error('Status ' + xhr.status);
  } catch (e) {
    console.warn('API dbInsert failed for ' + resource + ', using fallback/localStorage.', e);
    const list = dbList(key);
    list.push(record);
    localStorage.setItem(key, JSON.stringify(list));
    dbCache[key] = list;
    return record;
  }
}

function dbUpdate(key, id, patch) {
  dbClearCache();
  const resource = key.replace('erm_', '');
  try {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', API_BASE + '/api/' + resource + '/' + id, false);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.send(JSON.stringify(patch));
    if (xhr.status === 200) {
      const res = JSON.parse(xhr.responseText);
      const list = dbList(key).map(r => r.id === id ? res : r);
      localStorage.setItem(key, JSON.stringify(list));
      dbCache[key] = list;
      return res;
    }
    throw new Error('Status ' + xhr.status);
  } catch (e) {
    console.warn('API dbUpdate failed for ' + resource + ', using fallback/localStorage.', e);
    const list = dbList(key).map(r => r.id === id ? { ...r, ...patch } : r);
    localStorage.setItem(key, JSON.stringify(list));
    dbCache[key] = list;
    return { id, ...patch };
  }
}

function dbDelete(key, id) {
  dbClearCache();
  const resource = key.replace('erm_', '');
  try {
    const xhr = new XMLHttpRequest();
    xhr.open('DELETE', API_BASE + '/api/' + resource + '/' + id, false);
    xhr.send();
    if (xhr.status === 200) {
      const list = dbList(key).filter(r => r.id !== id);
      localStorage.setItem(key, JSON.stringify(list));
      dbCache[key] = list;
      return true;
    }
    throw new Error('Status ' + xhr.status);
  } catch (e) {
    console.warn('API dbDelete failed for ' + resource + ', using fallback/localStorage.', e);
    const list = dbList(key).filter(r => r.id !== id);
    localStorage.setItem(key, JSON.stringify(list));
    dbCache[key] = list;
    return true;
  }
}

/* ---------- seed data (first run only) ---------- */
function seedIfEmpty() { }

/* ---------- formatting helpers ---------- */
function formatINR(n) {
  const num = Number(n) || 0;
  return '₹' + num.toLocaleString('en-IN');
}

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str == null ? '' : String(str);
  return div.innerHTML;
}

function formatJCBHours(val) {
  if (!val) return '—';
  const num = Number(val);
  const hrs = Math.floor(num);
  const mins = Math.round((num - hrs) * 60);
  const minsStr = mins.toString().padStart(2, '0');
  return `${hrs} hr ${minsStr} min`;
}

/* ---------- lookups across collections ---------- */
function getVehicleName(vehicleId) {
  const v = dbGet(DB_KEYS.vehicles, vehicleId);
  return v ? v.name : '—';
}

function getCustomerName(customerId) {
  const c = dbGet(DB_KEYS.customers, customerId);
  return c ? c.name : '—';
}

function getCustomerMobile(customerId) {
  const c = dbGet(DB_KEYS.customers, customerId);
  return c ? c.mobile : '—';
}

/* ---------- toast ---------- */
function showToast(message, isError = false) {
  let toast = document.getElementById('globalToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'globalToast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  if (isError) {
    toast.style.background = 'var(--rust)';
    toast.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" style="color:#fff;margin-right:2px;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg><span id="globalToastMsg"></span>`;
  } else {
    toast.style.background = '';
    toast.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg><span id="globalToastMsg"></span>`;
  }
  document.getElementById('globalToastMsg').textContent = message;
  toast.classList.add('show');
  clearTimeout(toast._hideTimer);
  toast._hideTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}

/* ---------- confirm dialog (replaces window.confirm with on-brand modal) ---------- */
function confirmAction(message, onConfirm, okText = 'Delete', okColor = 'var(--rust)') {
  let overlay = document.getElementById('confirmOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'confirmOverlay';
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal" style="max-width:380px;" role="alertdialog" aria-modal="true">
        <div class="modal-head">
          <h3>Confirm action</h3>
          <button type="button" class="modal-close" id="confirmCloseBtn" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="modal-body">
          <p class="confirm-box" id="confirmMsg"></p>
        </div>
        <div class="modal-foot">
          <button type="button" class="btn btn-outline" id="confirmCancelBtn">Cancel</button>
          <button type="button" class="btn" style="background:var(--rust)" id="confirmOkBtn">Delete</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
  }
  overlay.querySelector('#confirmMsg').innerHTML = message;

  const okBtn = overlay.querySelector('#confirmOkBtn');
  okBtn.textContent = okText;
  okBtn.style.background = okColor;

  overlay.classList.add('is-open');

  const close = () => overlay.classList.remove('is-open');
  overlay.querySelector('#confirmCloseBtn').onclick = close;
  overlay.querySelector('#confirmCancelBtn').onclick = close;
  overlay.onclick = (e) => { if (e.target === overlay) close(); };
  okBtn.onclick = () => {
    close();
    onConfirm();
  };
}

/* ---------- sidebar mobile toggle (wired on DOM ready by each page) ---------- */
function initSidebarToggle() {
  const toggle = document.getElementById('menuToggle');
  const sidebar = document.querySelector('.sidebar');
  if (!toggle || !sidebar) return;

  let backdrop = document.querySelector('.sidebar-backdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.className = 'sidebar-backdrop';
    document.body.appendChild(backdrop);
  }

  const open = () => { sidebar.classList.add('is-open'); backdrop.classList.add('is-open'); };
  const close = () => { sidebar.classList.remove('is-open'); backdrop.classList.remove('is-open'); };

  toggle.addEventListener('click', () => {
    sidebar.classList.contains('is-open') ? close() : open();
  });
  backdrop.addEventListener('click', close);
}

/* Seed runs immediately (not deferred to DOMContentLoaded) so that
   page scripts loaded after this file can safely render data right away. */
seedIfEmpty();

function syncExistingCompletedBookingsToIncome() { }

function updateSidebarTotals() {
  const allBookings = dbList(DB_KEYS.bookings);
  let completedTotal = 0;
  let unpaidTotal = 0;
  allBookings.forEach(b => {
    let status = b.status || 'Pending';
    if (status === 'Active') status = 'Pending';
    if (status === 'Amount Received') status = 'Completed';

    if (status === 'Completed') {
      completedTotal += Number(b.amount || 0);
    } else {
      unpaidTotal += Number(b.amount || 0);
    }
  });

  const paidEl = document.getElementById('sidebarPaidAmount');
  const unpaidEl = document.getElementById('sidebarUnpaidAmount');
  if (paidEl) paidEl.textContent = formatINR(completedTotal);
  if (unpaidEl) unpaidEl.textContent = formatINR(unpaidTotal);

  // Highlight active filter in sidebar
  const urlParams = new URLSearchParams(window.location.search);
  const filter = urlParams.get('filter');
  const paidItem = document.getElementById('sidebarPaidItem');
  const unpaidItem = document.getElementById('sidebarUnpaidItem');

  if (paidItem) paidItem.classList.remove('active-filter');
  if (unpaidItem) unpaidItem.classList.remove('active-filter');

  if (window.location.pathname.includes('bookings.html')) {
    if (filter === 'paid' && paidItem) {
      paidItem.classList.add('active-filter');
    } else if (filter === 'unpaid' && unpaidItem) {
      unpaidItem.classList.add('active-filter');
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initSidebarToggle();
  updateSidebarTotals();

  // Hide loader after a short timeout to allow the browser to paint the loaded page
  setTimeout(() => {
    if (!apiFetchFailed) {
      const loader = document.getElementById('globalLoader');
      if (loader) {
        loader.classList.add('fade-out');
      }
    }
  }, 400);

  // Enter key navigation in forms
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const target = e.target;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT')) {
        const form = target.form;
        if (form) {
          e.preventDefault();
          const elements = Array.from(form.elements).filter(el => {
            return (el.tagName === 'INPUT' || el.tagName === 'SELECT') &&
              el.type !== 'hidden' &&
              !el.disabled &&
              el.offsetParent !== null;
          });
          const index = elements.indexOf(target);
          if (index > -1 && index < elements.length - 1) {
            elements[index + 1].focus();
          } else if (index === elements.length - 1) {
            const submitBtn = form.querySelector('[type="submit"]') || form.querySelector('button:not([type="button"])');
            if (submitBtn) {
              submitBtn.click();
            } else {
              if (typeof form.requestSubmit === 'function') {
                form.requestSubmit();
              } else {
                form.submit();
              }
            }
          }
        }
      }
    }
  });
});

/* ============================================================
   ADMIN USERS MANAGEMENT MODAL & CRUD
   ============================================================ */
function initAdminUsersModalDOM() {
  let overlay = document.getElementById('adminUsersOverlay');
  if (overlay) return overlay;
  overlay = document.createElement('div');
  overlay.id = 'adminUsersOverlay';
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal" style="max-width: 600px;" role="dialog" aria-modal="true">
      <div class="modal-head" style="background: var(--charcoal); color: #fff; border-bottom: 2px solid var(--amber);">
        <div style="display:flex; align-items:center; gap: 10px;">
          <div style="width:36px; height:36px; border-radius:8px; background:var(--amber); display:flex; align-items:center; justify-content:center; color:var(--charcoal); font-weight:700;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="20" height="20">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
            </svg>
          </div>
          <div>
            <h3 style="color:#fff; margin:0; font-size:18px;">Admin Users Management</h3>
            <div style="font-size:12px; color:var(--slate-soft); font-family:var(--body);">Manage system administrators and access roles</div>
          </div>
        </div>
        <button type="button" class="modal-close" id="closeAdminUsersBtn" aria-label="Close" style="color:#fff;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
      </div>
      <div class="modal-body" style="padding: 22px;">
        <div id="adminUsersListView">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px;">
            <div style="font-weight:600; font-size:14px; color:var(--charcoal);">Active Administrators</div>
          </div>
          <div id="adminUsersListContainer" style="display:flex; flex-direction:column; gap:10px; max-height:380px; overflow-y:auto;"></div>
        </div>
      </div>
      <div class="modal-foot" style="background:var(--offwhite); justify-content:space-between; align-items:center;">
        <span style="font-size:12px; color:var(--slate-soft);">Surya Transport Access Control v1.0</span>
        <button type="button" class="btn btn-outline" style="padding:7px 16px; font-size:13px;" onclick="closeAdminUsersModal()">Close</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const closeBtn = overlay.querySelector('#closeAdminUsersBtn');
  if (closeBtn) closeBtn.onclick = closeAdminUsersModal;
  overlay.onclick = (e) => { if (e.target === overlay) closeAdminUsersModal(); };
  return overlay;
}

function renderAdminUsersList() {
  const container = document.getElementById('adminUsersListContainer');
  if (!container) return;

  dbClearCache();
  let users = dbList(DB_KEYS.adminUsers);
  if (!users || users.length === 0) {
    users = [
      { id: 'admin_users_1', name: 'Surya Admin', username: 'admin', password: 'admin123', mobile: '9876543210', email: 'admin@suryatransport.com', role: 'Super Admin', status: 'Active' },
      { id: 'admin_users_2', name: 'Office Manager', username: 'manager', password: 'manager123', mobile: '9444112233', email: 'manager@suryatransport.com', role: 'Manager', status: 'Active' }
    ];
  }

  container.innerHTML = users.map(u => {
    const isSuper = u.role === 'Super Admin';
    const initials = (u.name || 'AU').split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    const roleBadgeColor = isSuper ? 'background: rgba(157, 78, 221, 0.15); color: #7b2cbf; border: 1px solid rgba(157, 78, 221, 0.3);' : 'background: rgba(68, 81, 99, 0.1); color: #445163; border: 1px solid rgba(68, 81, 99, 0.2);';
    const statusDot = u.status === 'Active' ? '#10B981' : '#EF4444';

    return `
      <div style="display:flex; align-items:center; justify-content:space-between; padding:12px 14px; background:var(--paper); border:1px solid var(--line); border-radius:8px; box-shadow:0 2px 4px rgba(0,0,0,0.02); transition:transform 0.15s, border-color 0.15s;" onmouseover="this.style.borderColor='var(--amber)'" onmouseout="this.style.borderColor='var(--line)'">
        <div style="display:flex; align-items:center; gap:12px;">
          <div style="width:38px; height:38px; border-radius:50%; background:var(--charcoal); color:#fff; font-family:var(--display); font-size:14px; font-weight:700; display:flex; align-items:center; justify-content:center; flex-shrink:0;">${escapeHtml(initials)}</div>
          <div>
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-weight:700; font-size:14px; color:var(--charcoal);">${escapeHtml(u.name)}</span>
              <span style="font-size:11px; padding:2px 8px; border-radius:12px; font-weight:600; ${roleBadgeColor}">${escapeHtml(u.role || 'Manager')}</span>
            </div>
            <div style="font-size:12px; color:var(--slate-soft); display:flex; align-items:center; gap:6px; margin-top:2px;">
              <span>@${escapeHtml(u.username)}</span>
              <span>·</span>
              <span style="display:inline-flex; align-items:center; gap:4px; color:var(--slate); font-weight:500;">
                <span style="width:7px; height:7px; border-radius:50%; background:${statusDot}; display:inline-block;"></span>
                ${escapeHtml(u.status || 'Active')}
              </span>
            </div>
            ${(u.mobile || u.email) ? `
              <div style="font-size:11px; color:var(--slate-soft); margin-top:3px; display:flex; gap:10px;">
                ${u.mobile ? `<span>📱 ${escapeHtml(u.mobile)}</span>` : ''}
                ${u.email ? `<span>✉️ ${escapeHtml(u.email)}</span>` : ''}
              </div>
            ` : ''}
          </div>
        </div>
        <div>
          <button type="button" class="btn btn-outline" style="padding:6px 12px; font-size:12px; color:var(--rust); border-color:rgba(239,68,68,0.3); display:flex; align-items:center; gap:5px; font-weight:600; cursor:pointer;" onclick="deleteAdminUser('${u.id}', '${escapeHtml((u.name||u.username||'Admin').replace(/'/g, "\\'"))}')" title="Remove Admin">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
            Remove
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function openAdminUsersModal(e) {
  if (e && e.preventDefault) e.preventDefault();
  const overlay = initAdminUsersModalDOM();
  hideAddAdminUserForm();
  renderAdminUsersList();
  overlay.classList.add('is-open');
}

function closeAdminUsersModal() {
  const overlay = document.getElementById('adminUsersOverlay');
  if (overlay) overlay.classList.remove('is-open');
}

function showAddAdminUserForm() {
  const list = document.getElementById('adminUsersListView');
  const form = document.getElementById('adminUsersFormView');
  if (list && form) {
    list.style.display = 'none';
    form.style.display = 'block';
    const userInput = document.getElementById('adminNewUsername');
    if (userInput) { userInput.value = ''; userInput.focus(); }
    const passInput = document.getElementById('adminNewPassword');
    if (passInput) passInput.value = '';
    const mobInput = document.getElementById('adminNewMobile');
    if (mobInput) mobInput.value = '';
    const emailInput = document.getElementById('adminNewEmail');
    if (emailInput) emailInput.value = '';
  }
}

function hideAddAdminUserForm() {
  const list = document.getElementById('adminUsersListView');
  const form = document.getElementById('adminUsersFormView');
  if (list && form) {
    list.style.display = 'block';
    form.style.display = 'none';
  }
}

function saveNewAdminUser(e) {
  if (e && e.preventDefault) e.preventDefault();
  const username = document.getElementById('adminNewUsername').value.trim();
  const password = document.getElementById('adminNewPassword') ? document.getElementById('adminNewPassword').value.trim() : '';
  const mobile = document.getElementById('adminNewMobile') ? document.getElementById('adminNewMobile').value.trim() : '';
  const email = document.getElementById('adminNewEmail') ? document.getElementById('adminNewEmail').value.trim() : '';
  const role = document.getElementById('adminNewRole').value;
  const status = document.getElementById('adminNewStatus').value;

  if (!username || !password || !mobile || !email) {
    showToast('Please fill in all required fields (Username, Password, Mobile, Email)', true);
    return;
  }

  const phoneRegex = /^[0-9]{10}$/;
  if (!phoneRegex.test(mobile)) {
    showToast('Please enter a valid 10-digit mobile number (e.g., 9876543210)', true);
    const mobEl = document.getElementById('adminNewMobile');
    if (mobEl) mobEl.focus();
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    showToast('Please enter a valid email address (e.g., ramesh@suryatransport.com)', true);
    const emEl = document.getElementById('adminNewEmail');
    if (emEl) emEl.focus();
    return;
  }

  dbClearCache();
  const existingUsers = dbList(DB_KEYS.adminUsers) || [];
  const duplicate = existingUsers.find(u => 
    (u.username && u.username.toLowerCase() === username.toLowerCase()) ||
    (u.email && u.email.toLowerCase() === email.toLowerCase())
  );
  if (duplicate) {
    showToast('An administrator with this Username or Email already exists!', true);
    return;
  }

  const newRecord = {
    id: uid('admin_users'),
    name: username,
    username: username,
    password: password,
    mobile: mobile,
    email: email,
    role: role,
    status: status,
    createdAt: new Date().toISOString()
  };

  const res = dbInsert(DB_KEYS.adminUsers, newRecord);
  if (res) {
    showToast('Admin User added successfully!');
    hideAddAdminUserForm();
    renderAdminUsersList();
  } else {
    showToast('Failed to add admin user. Please check server connection.', true);
  }
}

function deleteAdminUser(id, name) {
  confirmAction(`Are you sure you want to remove administrator <strong>${name}</strong>?`, () => {
    dbDelete(DB_KEYS.adminUsers, id);
    showToast(`Removed administrator ${name}`);
    renderAdminUsersList();
  });
}

window.openAdminUsersModal = openAdminUsersModal;
window.closeAdminUsersModal = closeAdminUsersModal;
window.showAddAdminUserForm = showAddAdminUserForm;
window.hideAddAdminUserForm = hideAddAdminUserForm;
window.saveNewAdminUser = saveNewAdminUser;
window.deleteAdminUser = deleteAdminUser;

function handleAdminLogout(e) {
  if (e && e.preventDefault) e.preventDefault();
  if (confirm('Are you sure you want to log out of Admin Dashboard?')) {
    localStorage.removeItem('erm_current_user');
    if (typeof showToast === 'function') showToast('Logged out successfully');
    window.location.href = 'login.html';
  }
}
window.handleAdminLogout = handleAdminLogout;

function initUserSession() {
  const isAuthPage = window.location.pathname.endsWith('login.html') || window.location.pathname.endsWith('signup.html');
  const userStr = localStorage.getItem('erm_current_user');
  let currentUser = null;
  if (userStr) {
    try { currentUser = JSON.parse(userStr); } catch(e){}
  }

  if (isAuthPage) {
    if (currentUser && currentUser.username) {
      if (typeof showToast === 'function') showToast('Already logged in as ' + (currentUser.name || currentUser.username) + '. Redirecting to dashboard...');
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 350);
    }
  } else {
    if (!currentUser) {
      window.location.href = 'login.html';
      return;
    }

    const logoutBtns = document.querySelectorAll('.logout-btn, a[href*="login.html"]');
    logoutBtns.forEach(btn => {
      if (!btn.closest('.login-container') && !btn.closest('.signup-container')) {
        btn.onclick = handleAdminLogout;
      }
    });
  }

  const logoBoxes = document.querySelectorAll('.brand-mark, .brand-mark-login, .brand-mark-signup');
  logoBoxes.forEach(box => {
    if (box && box.querySelector('svg')) {
      const isLarge = box.classList.contains('brand-mark-login') || box.classList.contains('brand-mark-signup');
      const fontSize = isLarge ? '26px' : '20px';
      box.title = 'VTA Transport System';
      box.innerHTML = `<span style="font-family: 'Outfit', var(--display), sans-serif; font-size: ${fontSize}; font-weight: 800; color: #0F1318; letter-spacing: 1px;">VTA</span>`;
    }
  });
}

if (document.body) {
  initUserSession();
} else {
  document.addEventListener('DOMContentLoaded', initUserSession);
}


