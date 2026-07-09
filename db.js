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

const API_BASE = (
  window.location.port === '3000' ||
  window.location.hostname.includes('onrender.com')
)
  ? ''
  : 'https://transport-management-xjtw.onrender.com';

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
      return dbCache[key];
    }
    console.error('API dbList failed', xhr.status, xhr.responseText);
    showToast('Failed to fetch ' + resource + ' from backend (Status: ' + xhr.status + ')', true);
    showGlobalLoaderError('Failed to fetch ' + resource + ' (Status: ' + xhr.status + ')');
    return [];
  } catch (e) {
    console.error('API dbList failed', e);
    showToast('Failed to fetch ' + resource + ' (Network Error)', true);
    showGlobalLoaderError('Failed to fetch ' + resource + ' (Network Error)');
    return [];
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
      return JSON.parse(xhr.responseText);
    }
    console.error('API dbInsert failed', xhr.status, xhr.responseText);
    showToast('Failed to save ' + resource + ' (Status: ' + xhr.status + ')', true);
    return null;
  } catch (e) {
    console.error('API dbInsert failed', e);
    showToast('Failed to save ' + resource + ' (Network Error)', true);
    return null;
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
      return JSON.parse(xhr.responseText);
    }
    console.error('API dbUpdate failed', xhr.status, xhr.responseText);
    showToast('Failed to update ' + resource + ' (Status: ' + xhr.status + ')', true);
    return null;
  } catch (e) {
    console.error('API dbUpdate failed', e);
    showToast('Failed to update ' + resource + ' (Network Error)', true);
    return null;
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
      return true;
    }
    console.error('API dbDelete failed', xhr.status, xhr.responseText);
    showToast('Failed to delete ' + resource + ' (Status: ' + xhr.status + ')', true);
    return false;
  } catch (e) {
    console.error('API dbDelete failed', e);
    showToast('Failed to delete ' + resource + ' (Network Error)', true);
    return false;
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
function showToast(message, isError = false){
  let toast = document.getElementById('globalToast');
  if(!toast){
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

