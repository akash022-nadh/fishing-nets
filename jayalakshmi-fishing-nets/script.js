// Centralize configurable business info here for easy updates
const BUSINESS = {
  phoneMobile: '+919081722173', // from card (please confirm)
  phoneOffice: '0863-2227296',   // from card (please confirm)
  phoneResidence: '0863-2355098',// from card (please confirm)
  whatsapp: '+919081722173',     // uses the same number by default
  gstin: '37A?J?????1Z3'         // placeholder; please confirm exact GSTIN from board
};

// Simple localStorage keys
const LS = {
  users: 'jx_users',
  currentUser: 'jx_current_user',
  inventory: 'jx_inventory'
};

// Update dynamic fields on load
(function init() {
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const phoneLink = document.getElementById('phoneLink');
  if (phoneLink) phoneLink.href = `tel:${BUSINESS.phoneMobile}`;

  const callBtn = document.getElementById('callBtn');
  if (callBtn) callBtn.href = `tel:${BUSINESS.phoneMobile}`;

  const waBtn = document.getElementById('waBtn');
  if (waBtn) waBtn.href = `https://wa.me/${BUSINESS.whatsapp.replace(/[^\d]/g, '')}`;

  const gstEl = document.getElementById('gst');
  if (gstEl) gstEl.textContent = BUSINESS.gstin;

  initAuth();
  initInventory();
})();

// Simple mailto handler for enquiry form
const form = document.getElementById('enquiryForm');
if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = data.get('name');
    const phone = data.get('phone');
    const message = data.get('message');
    const subject = encodeURIComponent(`Enquiry from ${name}`);
    const body = encodeURIComponent(`Name: ${name}\nPhone: ${phone}\n\nMessage:\n${message}`);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  });
}

// ===================== AUTH =====================
function getUsers() {
  return JSON.parse(localStorage.getItem(LS.users) || '[]');
}
function setUsers(users) {
  localStorage.setItem(LS.users, JSON.stringify(users));
}
function getCurrentUser() {
  const v = localStorage.getItem(LS.currentUser);
  return v ? JSON.parse(v) : null;
}
function setCurrentUser(user) {
  if (!user) localStorage.removeItem(LS.currentUser);
  else localStorage.setItem(LS.currentUser, JSON.stringify(user));
}

function initAuth() {
  const loginLink = document.getElementById('loginLink');
  const signupLink = document.getElementById('signupLink');
  const logoutLink = document.getElementById('logoutLink');
  const dialog = document.getElementById('authDialog');
  const tabLogin = document.getElementById('tabLogin');
  const tabSignup = document.getElementById('tabSignup');
  const authTitle = document.getElementById('authTitle');
  const authSubmit = document.getElementById('authSubmit');
  const msg = document.getElementById('authMsg');
  const emailEl = document.getElementById('authEmail');
  const passEl = document.getElementById('authPassword');

  function setLinks() {
    const user = getCurrentUser();
    const logged = !!user;
    if (loginLink) loginLink.style.display = logged ? 'none' : '';
    if (signupLink) signupLink.style.display = logged ? 'none' : '';
    if (logoutLink) logoutLink.style.display = logged ? '' : 'none';
    // Gate inventory view
    toggleInventoryVisibility(logged);
  }

  function openDialog(mode) {
    msg.textContent = '';
    emailEl.value = '';
    passEl.value = '';
    if (mode === 'signup') {
      tabLogin.classList.remove('active');
      tabSignup.classList.add('active');
      authTitle.textContent = 'Sign Up';
      authSubmit.textContent = 'Create Account';
      dialog.showModal();
    } else {
      tabSignup.classList.remove('active');
      tabLogin.classList.add('active');
      authTitle.textContent = 'Login';
      authSubmit.textContent = 'Login';
      dialog.showModal();
    }
  }

  loginLink?.addEventListener('click', (e)=>{ e.preventDefault(); openDialog('login'); });
  signupLink?.addEventListener('click', (e)=>{ e.preventDefault(); openDialog('signup'); });
  logoutLink?.addEventListener('click', (e)=>{ e.preventDefault(); setCurrentUser(null); setLinks(); });
  tabLogin?.addEventListener('click', ()=> openDialog('login'));
  tabSignup?.addEventListener('click', ()=> openDialog('signup'));

  authSubmit?.addEventListener('click', (e)=>{
    e.preventDefault();
    const mode = tabSignup.classList.contains('active') ? 'signup' : 'login';
    const email = emailEl.value.trim().toLowerCase();
    const pass = passEl.value;
    if (!email || !pass) return;
    const users = getUsers();
    if (mode === 'signup') {
      if (users.find(u => u.email === email)) { msg.textContent = 'Account already exists'; return; }
      users.push({ email, pass });
      setUsers(users);
      setCurrentUser({ email });
      dialog.close();
      setLinks();
    } else {
      const u = users.find(u => u.email === email && u.pass === pass);
      if (!u) { msg.textContent = 'Invalid credentials'; return; }
      setCurrentUser({ email });
      dialog.close();
      setLinks();
    }
  });

  setLinks();
}

function toggleInventoryVisibility(loggedIn) {
  const section = document.getElementById('inventory');
  const gate = document.getElementById('adminGate');
  const app = document.getElementById('inventoryApp');
  if (!section) return;
  section.style.display = '';
  if (loggedIn) {
    if (gate) gate.style.display = 'none';
    if (app) app.style.display = '';
  } else {
    if (gate) gate.style.display = '';
    if (app) app.style.display = 'none';
  }
}

// ===================== INVENTORY =====================
function getInventory() {
  const raw = localStorage.getItem(LS.inventory);
  let list = raw ? JSON.parse(raw) : [];
  // Seed demo items once
  if (!raw) {
    list = [
      { id: uid(), name: 'Nylon Net', size: '3 inch, 100m', price: 1200, qty: 8 },
      { id: uid(), name: 'Cotton Net', size: '10x50 m', price: 900, qty: 3 },
      { id: uid(), name: 'Gill Net', size: '4 inch, 50m', price: 1500, qty: 0 }
    ];
    setInventory(list);
  }
  return list;
}
function setInventory(list) {
  // Auto-delete items whose quantity is 0 (per user requirement)
  const filtered = list.filter(i => Number(i.qty) > 0);
  localStorage.setItem(LS.inventory, JSON.stringify(filtered));
}
function uid() { return Math.random().toString(36).slice(2, 10); }

function initInventory() {
  renderPublicInventory();
  renderAdminInventory();

  const itemForm = document.getElementById('itemForm');
  const resetBtn = document.getElementById('resetForm');
  const addBtn1 = document.getElementById('addItemBtn');
  const addBtn2 = document.getElementById('addItemBtn2');
  itemForm?.addEventListener('submit', (e)=>{
    e.preventDefault();
    const data = new FormData(itemForm);
    const id = data.get('id');
    const name = String(data.get('name')).trim();
    const size = String(data.get('size')).trim();
    const price = Number(data.get('price')) || 0;
    const qty = Math.max(0, parseInt(data.get('qty'), 10) || 0);
    let inv = getInventory();
    if (id) {
      inv = inv.map(it => it.id === id ? { ...it, name, size, price, qty } : it);
    } else {
      inv.push({ id: uid(), name, size, price, qty });
    }
    setInventory(inv);
    itemForm.reset();
    renderPublicInventory();
    renderAdminInventory();
  });
  resetBtn?.addEventListener('click', ()=> itemForm.reset());
  function startAddFlow() {
    itemForm.reset();
    itemForm.elements['id'].value = '';
    itemForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    itemForm.elements['name'].focus();
  }
  addBtn1?.addEventListener('click', startAddFlow);
  addBtn2?.addEventListener('click', startAddFlow);
}

function renderPublicInventory() {
  const tbody = document.querySelector('#publicInventoryTable tbody');
  if (!tbody) return;
  const inv = getInventory();
  tbody.innerHTML = inv.map(row => {
    const status = Number(row.qty) > 0 ? `<span class="badge ok">Available</span>` : `<span class="badge out">Out</span>`;
    return `<tr>
      <td>${escapeHTML(row.name)}</td>
      <td>${escapeHTML(row.size)}</td>
      <td>₹${Number(row.price).toFixed(2)}</td>
      <td>${row.qty}</td>
      <td>${status}</td>
    </tr>`;
  }).join('');
}

function renderAdminInventory() {
  const tbody = document.querySelector('#adminInventoryTable tbody');
  if (!tbody) return;
  const inv = getInventory();
  tbody.innerHTML = inv.map(row => {
    return `<tr>
      <td>${escapeHTML(row.name)}</td>
      <td>${escapeHTML(row.size)}</td>
      <td>₹${Number(row.price).toFixed(2)}</td>
      <td>${row.qty}</td>
      <td class="actions">
        <button class="btn btn-outline" data-action="sell" data-id="${row.id}">Sell 1</button>
        <button class="btn btn-outline" data-action="edit" data-id="${row.id}">Edit</button>
        <button class="btn btn-primary" data-action="delete" data-id="${row.id}">Delete</button>
      </td>
    </tr>`;
  }).join('');

  tbody.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', handleAdminAction);
  });
}

function handleAdminAction(e) {
  const id = e.currentTarget.getAttribute('data-id');
  const action = e.currentTarget.getAttribute('data-action');
  let inv = getInventory();
  const item = inv.find(i => i.id === id);
  if (!item) return;
  if (action === 'sell') {
    item.qty = Math.max(0, Number(item.qty) - 1);
    setInventory(inv);
  } else if (action === 'edit') {
    const form = document.getElementById('itemForm');
    form.elements['id'].value = item.id;
    form.elements['name'].value = item.name;
    form.elements['size'].value = item.size;
    form.elements['price'].value = item.price;
    form.elements['qty'].value = item.qty;
    window.location.hash = '#inventory';
  } else if (action === 'delete') {
    inv = inv.filter(i => i.id !== id);
    setInventory(inv);
  }
  renderPublicInventory();
  renderAdminInventory();
}

function escapeHTML(s) {
  return String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
}
