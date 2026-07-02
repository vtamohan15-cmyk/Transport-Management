/* ============================================================
   db.js — shared data layer for the Equipment Rental
   Management System. Plain localStorage, no backend.
   Every page (dashboard, vehicles, customers, bookings,
   drivers, income, expense) includes this file before its
   own page script.
   ============================================================ */

const DB_KEYS = {
  vehicles:  'erm_vehicles',
  customers: 'erm_customers',
  bookings:  'erm_bookings',
  drivers:   'erm_drivers',
  income:    'erm_income',
  expenses:  'erm_expenses',
  seeded:    'erm_seeded_v7'
};

/* ---------- low level read / write ---------- */
function dbRead(key){
  try{
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  }catch(e){
    console.error('DB read failed for', key, e);
    return [];
  }
}

function dbWrite(key, arr){
  try{
    localStorage.setItem(key, JSON.stringify(arr));
    return true;
  }catch(e){
    console.error('DB write failed for', key, e);
    return false;
  }
}

function uid(prefix){
  return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function todayISO(){
  const d = new Date();
  return d.toISOString().slice(0,10);
}

/* ---------- generic CRUD per collection ---------- */
function dbList(key){ return dbRead(key); }

function dbGet(key, id){
  return dbRead(key).find(r => r.id === id) || null;
}

function dbInsert(key, record){
  const rows = dbRead(key);
  record.id = record.id || uid(key.replace('erm_',''));
  record.createdAt = record.createdAt || new Date().toISOString();
  rows.unshift(record);
  dbWrite(key, rows);
  return record;
}

function dbUpdate(key, id, patch){
  const rows = dbRead(key);
  const idx = rows.findIndex(r => r.id === id);
  if(idx === -1) return null;
  rows[idx] = { ...rows[idx], ...patch };
  dbWrite(key, rows);
  return rows[idx];
}

function dbDelete(key, id){
  const rows = dbRead(key);
  const next = rows.filter(r => r.id !== id);
  dbWrite(key, next);
  return next.length !== rows.length;
}

/* ---------- seed data (first run only) ---------- */
function seedIfEmpty(){
  if(localStorage.getItem(DB_KEYS.seeded)) return;

  const vehicles = [
    { id: uid('vehicles'), name: 'Tata Tipper - 1',  number: 'TN 09 AX 4521', type: 'Tipper', status: 'Available',  createdAt: new Date().toISOString() },
    { id: uid('vehicles'), name: 'Tata Tipper - 2',  number: 'TN 09 AX 7732', type: 'Tipper', status: 'Available', createdAt: new Date().toISOString() },
    { id: uid('vehicles'), name: 'JCB 3DX',          number: 'TN 22 BJ 1190', type: 'JCB',    status: 'Available', createdAt: new Date().toISOString() },
    { id: uid('vehicles'), name: 'JCB 3DX Backhoe',  number: 'TN 22 BJ 5564', type: 'JCB',    status: 'Booked',    createdAt: new Date().toISOString() },
    { id: uid('vehicles'), name: 'Ashok Leyland Tipper', number: 'TN 09 CK 8843', type: 'Tipper', status: 'Available', createdAt: new Date().toISOString() }
  ];
  dbWrite(DB_KEYS.vehicles, vehicles);

  const customers = [
    { id: uid('customers'), name: 'Murugan Constructions', mobile: '9444112233', address: 'Velachery, Chennai',  createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'R. Saravanan',          mobile: '9876501234', address: 'Tambaram, Chennai',    createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Lakshmi Builders',      mobile: '9123456780', address: 'Porur, Chennai',       createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Adyar Infrastructure',  mobile: '9345678901', address: 'Adyar, Chennai',       createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Balaji Contractors',    mobile: '9456789012', address: 'Guindy, Chennai',      createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Chennai Earthmovers',   mobile: '9567890123', address: 'Koyambedu, Chennai',   createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Deccan Developers',     mobile: '9678901234', address: 'T. Nagar, Chennai',    createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Eswari Foundations',    mobile: '9789012345', address: 'Mylapore, Chennai',    createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Ganesh & Co',           mobile: '9890123456', address: 'Anna Nagar, Chennai',  createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Harish Blue Metals',    mobile: '9901234567', address: 'Chromepet, Chennai',   createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Imperial Projects',     mobile: '9012345678', address: 'Nungambakkam, Chennai',createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Jaya Foundations',      mobile: '9123456789', address: 'Poonamallee, Chennai', createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Karthik & Sons',        mobile: '9234567890', address: 'Ambattur, Chennai',    createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'L&T Allied Works',      mobile: '9345123456', address: 'Manapakkam, Chennai',  createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Metro Civic Builders',  mobile: '9456234567', address: 'Egmore, Chennai',      createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Natesan Engineers',     mobile: '9567345678', address: 'Saidapet, Chennai',    createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Om Sakthi Builders',    mobile: '9678456789', address: 'Madipakkam, Chennai',  createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Pranav Real Estate',    mobile: '9789567890', address: 'Thiruvanmiyur, Chennai',createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Quality Earthworks',    mobile: '9890678901', address: 'Pallavaram, Chennai',  createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Raj & Raj Co',          mobile: '9901789012', address: 'Perambur, Chennai',    createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Siva & Murugan Ltd',    mobile: '9012890123', address: 'Royapettah, Chennai',  createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Triple S Enterprise',   mobile: '9123901234', address: 'Thoraipakkam, Chennai',createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'United Contractors',    mobile: '9234012345', address: 'Sholinganallur, Chennai',createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Vetri Excavations',     mobile: '9345129012', address: 'Avadi, Chennai',       createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Win-Win Builders',      mobile: '9456230123', address: 'Kolathur, Chennai',    createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Yuvraj Foundations',    mobile: '9567341234', address: 'Pallikaranai, Chennai',createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Zenith Infra',          mobile: '9678452345', address: 'Alandur, Chennai',     createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Anjali Builders',       mobile: '9789563456', address: 'Medavakkam, Chennai',  createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Bharath Blue Metals',   mobile: '9890674567', address: 'Ullagaram, Chennai',   createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Cholan Foundations',    mobile: '9901785678', address: 'Maduravoyal, Chennai', createdAt: new Date().toISOString() }
  ];
  dbWrite(DB_KEYS.customers, customers);

  const drivers = [
    { id: uid('drivers'), name: 'Kumar', mobile: '9988776655', vehicleId: vehicles[0].id, createdAt: new Date().toISOString() },
    { id: uid('drivers'), name: 'Selvam', mobile: '9871234560', vehicleId: vehicles[3].id, createdAt: new Date().toISOString() },
    { id: uid('drivers'), name: 'Raja', mobile: '9000011122', vehicleId: '', createdAt: new Date().toISOString() }
  ];
  dbWrite(DB_KEYS.drivers, drivers);

  const bookings = [];
  const income = [];
  const expenses = [];

  const locations = [
    'Velachery Site - Phase 2', 'Porur Layout Excavation', 'Tambaram Road Project',
    'Guindy Metro Station Site', 'Adyar Building Groundwork', 'OMR IT Park Extension',
    'ECR Villa Construction', 'Koyambedu Yard Leveling', 'Maduravoyal Flyover Base'
  ];

  const materialsList = [
    'கருப்பு M-sand',
    'கருப்பு M-sand nices',
    'வெள்ளைM-sand',
    'வெள்ளைM-sand nices',
    '40 மிமீ ஜல்லி',
    '20 மிமீ ஜல்லி',
    '12 மிமீ ஜல்லி',
    '6 மிமீ ஜல்லி',
    'None' // No material
  ];

  const expenseTypes = [
    'Diesel', 'Vehicle Service', 'Driver Salary', 'Spare Parts',
    'Tyre Replacement', 'Insurance', 'Toll / Permit', 'Other'
  ];

  // Seed 30 items spanning May and June 2026
  for (let i = 1; i <= 30; i++) {
    // Generate dates: May (05) and June (06) 2026
    const day = (i * 3) % 28 + 1;
    const month = (i % 2 === 0) ? '05' : '06';
    const dateStr = `2026-${month}-${day.toString().padStart(2, '0')}`;

    const customer = customers[i % customers.length];
    const vehicle = vehicles[i % vehicles.length];
    const amount = 5000 + (i * 500); // 5500 to 15000
    // Make some pending, some paid
    const status = (i % 3 === 0) ? 'Pending' : 'Completed';

    const bId = uid('bookings');
    bookings.push({
      id: bId,
      customerId: customer.id,
      vehicleId: vehicle.id,
      date: dateStr,
      location: locations[i % locations.length],
      material: materialsList[i % materialsList.length],
      amount: amount,
      status: status,
      createdAt: new Date(dateStr + 'T10:00:00Z').toISOString()
    });

    if (status === 'Completed') {
      income.push({
        id: uid('income'),
        date: dateStr,
        customerId: customer.id,
        vehicleId: vehicle.id,
        amount: amount,
        bookingId: bId,
        createdAt: new Date(dateStr + 'T10:05:00Z').toISOString()
      });
    }

    // Seed corresponding expenses
    const expAmount = 1500 + (i * 250); // 1750 to 6500
    expenses.push({
      id: uid('expenses'),
      date: dateStr,
      type: expenseTypes[i % expenseTypes.length],
      amount: expAmount,
      createdAt: new Date(dateStr + 'T12:00:00Z').toISOString()
    });
  }

  dbWrite(DB_KEYS.bookings, bookings);
  dbWrite(DB_KEYS.income, income);
  dbWrite(DB_KEYS.expenses, expenses);

  localStorage.setItem(DB_KEYS.seeded, '1');
}

/* ---------- formatting helpers ---------- */
function formatINR(n){
  const num = Number(n) || 0;
  return '₹' + num.toLocaleString('en-IN');
}

function formatDate(iso){
  if(!iso) return '—';
  const d = new Date(iso + 'T00:00:00');
  if(isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
}

function escapeHtml(str){
  const div = document.createElement('div');
  div.textContent = str == null ? '' : String(str);
  return div.innerHTML;
}

/* ---------- lookups across collections ---------- */
function getVehicleName(vehicleId){
  const v = dbGet(DB_KEYS.vehicles, vehicleId);
  return v ? v.name : '—';
}

function getCustomerName(customerId){
  const c = dbGet(DB_KEYS.customers, customerId);
  return c ? c.name : '—';
}

function getCustomerMobile(customerId){
  const c = dbGet(DB_KEYS.customers, customerId);
  return c ? c.mobile : '—';
}

/* ---------- toast ---------- */
function showToast(message){
  let toast = document.getElementById('globalToast');
  if(!toast){
    toast = document.createElement('div');
    toast.id = 'globalToast';
    toast.className = 'toast';
    toast.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg><span id="globalToastMsg"></span>`;
    document.body.appendChild(toast);
  }
  document.getElementById('globalToastMsg').textContent = message;
  toast.classList.add('show');
  clearTimeout(toast._hideTimer);
  toast._hideTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}

/* ---------- confirm dialog (replaces window.confirm with on-brand modal) ---------- */
function confirmAction(message, onConfirm, okText = 'Delete', okColor = 'var(--rust)'){
  let overlay = document.getElementById('confirmOverlay');
  if(!overlay){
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
  overlay.onclick = (e) => { if(e.target === overlay) close(); };
  okBtn.onclick = () => {
    close();
    onConfirm();
  };
}

/* ---------- sidebar mobile toggle (wired on DOM ready by each page) ---------- */
function initSidebarToggle(){
  const toggle = document.getElementById('menuToggle');
  const sidebar = document.querySelector('.sidebar');
  if(!toggle || !sidebar) return;

  let backdrop = document.querySelector('.sidebar-backdrop');
  if(!backdrop){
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

function syncExistingCompletedBookingsToIncome() {
  try {
    const bookings = dbList(DB_KEYS.bookings);
    const income = dbList(DB_KEYS.income);
    let changed = false;

    bookings.forEach(b => {
      const isPaid = b.status === 'Completed' || b.status === 'Amount Received';
      const incomeIdx = income.findIndex(r => r.bookingId === b.id);
      if (isPaid) {
        if (incomeIdx === -1) {
          income.unshift({
            id: uid('income'),
            date: b.date,
            customerId: b.customerId,
            vehicleId: b.vehicleId,
            amount: Number(b.amount || 0),
            bookingId: b.id,
            createdAt: b.createdAt || new Date().toISOString()
          });
          changed = true;
        }
      } else {
        if (incomeIdx !== -1) {
          income.splice(incomeIdx, 1);
          changed = true;
        }
      }
    });

    if (changed) {
      dbWrite(DB_KEYS.income, income);
    }
  } catch (e) {
    console.error('Error syncing completed bookings to income:', e);
  }
}
syncExistingCompletedBookingsToIncome();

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
});

