// ── Admin password hash (SHA-256) ────────────────────────────
// The actual password is NOT stored here — only its hash.
// To change your password:
//   1. Go to https://emn178.github.io/online-tools/sha256.html
//   2. Type your new password and copy the hash
//   3. Replace the string below with your new hash
const PASSWORD_HASH = '40aef9f7b47749faaac68dfbaef18907ca21754fd08871687acb75da4d3fdcd4';

// ── Storage keys (must match app.js) ─────────────────────────
const KEY_ITEMS   = 'nk_items';
const KEY_MENUS   = 'nk_weekly_menus';
const KEY_SERVING = 'nk_serving_days';

// ── Auth ──────────────────────────────────────────────────────
function isLoggedIn() { return sessionStorage.getItem('nk_admin') === '1'; }

async function hashPassword(password) {
  const data = new TextEncoder().encode(password);
  const buf  = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

document.getElementById('login-form').addEventListener('submit', async e => {
  e.preventDefault();
  const entered = document.getElementById('admin-password').value;
  const hash    = await hashPassword(entered);
  if (hash === PASSWORD_HASH) {
    sessionStorage.setItem('nk_admin', '1');
    showDashboard();
  } else {
    document.getElementById('login-error').classList.remove('hidden');
  }
});

document.getElementById('logout-btn').addEventListener('click', () => {
  sessionStorage.removeItem('nk_admin');
  location.reload();
});

function showDashboard() {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('admin-dashboard').classList.remove('hidden');
  renderWeekList();
  renderItemsView();
}

if (isLoggedIn()) showDashboard();

// ── Nav tabs ──────────────────────────────────────────────────
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const view = btn.dataset.view;
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('view-weekly').classList.toggle('hidden', view !== 'weekly');
    document.getElementById('view-items').classList.toggle('hidden',  view !== 'items');
  });
});

// ── Data helpers ──────────────────────────────────────────────
function getMasterItems() {
  const s = localStorage.getItem(KEY_ITEMS);
  if (!s) { localStorage.setItem(KEY_ITEMS, JSON.stringify(DEFAULT_ITEMS)); return DEFAULT_ITEMS; }
  return JSON.parse(s);
}
function saveMasterItems(items) { localStorage.setItem(KEY_ITEMS, JSON.stringify(items)); }

function getWeeklyMenus()     { return JSON.parse(localStorage.getItem(KEY_MENUS)   || '{}'); }
function saveWeeklyMenus(m)   { localStorage.setItem(KEY_MENUS,   JSON.stringify(m)); }
function getServingDays()     { return JSON.parse(localStorage.getItem(KEY_SERVING) || '{}'); }
function saveServingDays(sd)  { localStorage.setItem(KEY_SERVING, JSON.stringify(sd)); }

// ── Image helpers ─────────────────────────────────────────────
function getItemImage(id)        { return localStorage.getItem(`nk_img_${id}`) || null; }
function storeItemImage(id, url) { localStorage.setItem(`nk_img_${id}`, url); }
function deleteItemImage(id)     { localStorage.removeItem(`nk_img_${id}`); }

// Resize uploaded image to max 500px and store as JPEG base64
function processImageUpload(file, callback) {
  const reader = new FileReader();
  reader.onload = e => {
    const img = new Image();
    img.onload = () => {
      const MAX = 500;
      let w = img.width, h = img.height;
      if (w > MAX) { h = Math.round(h * MAX / w); w = MAX; }
      if (h > MAX) { w = Math.round(w * MAX / h); h = MAX; }
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      callback(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

// ── Date utilities ────────────────────────────────────────────
function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
function addDays(dateStr, n) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + n);
  return dateKey(dt);
}
function formatShort(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
function formatLong(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

// Returns the Saturday key for the upcoming 10 weekends
function getUpcomingWeekendSaturdays(count = 10) {
  const result = [];
  const today  = new Date();
  const day    = today.getDay(); // 0=Sun, 6=Sat
  const daysUntilSat = day === 6 ? 0 : (6 - day);
  const first  = new Date(today);
  first.setDate(today.getDate() + daysUntilSat);
  for (let i = 0; i < count; i++) {
    const sat = new Date(first);
    sat.setDate(first.getDate() + i * 7);
    result.push(dateKey(sat));
  }
  return result;
}

// For a given weekend (identified by its Saturday key),
// return which day is the current serving day: 'sat' or 'sun'
function getServingDayForWeekend(satKey) {
  const sd     = getServingDays();
  const sunKey = addDays(satKey, 1);
  return sd[satKey] === sunKey ? 'sun' : 'sat';
}

// Return the actual serving date key for a weekend
function getServingDateForWeekend(satKey) {
  return getServingDayForWeekend(satKey) === 'sun' ? addDays(satKey, 1) : satKey;
}

// Switch serving day for a weekend, migrating menu data if needed
function setServingDay(satKey, newDay) {
  const sunKey   = addDays(satKey, 1);
  const oldDate  = getServingDayForWeekend(satKey) === 'sat' ? satKey : sunKey;
  const newDate  = newDay === 'sat' ? satKey : sunKey;
  if (oldDate === newDate) return;

  const menus = getWeeklyMenus();
  if (menus[oldDate]) {
    menus[newDate] = menus[oldDate];
    delete menus[oldDate];
    saveWeeklyMenus(menus);
  }

  const sd = getServingDays();
  if (newDay === 'sun') sd[satKey] = sunKey;
  else delete sd[satKey];
  saveServingDays(sd);
}

// ── Weekly menu rendering ─────────────────────────────────────
let activeWeekSatKey = null;

function renderWeekList() {
  const menus  = getWeeklyMenus();
  const list   = document.getElementById('week-list');
  list.innerHTML = '';

  getUpcomingWeekendSaturdays().forEach(satKey => {
    const servingDate = getServingDateForWeekend(satKey);
    const currentDay  = getServingDayForWeekend(satKey);
    const menu        = menus[servingDate];
    const count       = menu?.itemIds?.length ?? 0;
    const isActive    = satKey === activeWeekSatKey;

    const li = document.createElement('li');
    li.className = 'week-list-item' + (isActive ? ' active' : '');
    li.dataset.satKey = satKey;

    const statusText = menu?.published
      ? `✅ Published · ${count} item${count !== 1 ? 's' : ''}`
      : count > 0 ? `Draft · ${count} item${count !== 1 ? 's' : ''}` : 'No items set';

    li.innerHTML = `
      <div class="week-date">${formatShort(servingDate)}</div>
      <div class="day-toggle">
        <button class="day-btn ${currentDay === 'sat' ? 'active' : ''}" data-day="sat">Sat</button>
        <button class="day-btn ${currentDay === 'sun' ? 'active' : ''}" data-day="sun">Sun</button>
      </div>
      <div class="week-status ${menu?.published ? 'published' : ''}">${statusText}</div>
    `;

    // Day toggle buttons
    li.querySelectorAll('.day-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        setServingDay(satKey, btn.dataset.day);
        renderWeekList();
        if (activeWeekSatKey === satKey) renderWeekEditor(satKey);
      });
    });

    // Click week to edit
    li.addEventListener('click', () => {
      activeWeekSatKey = satKey;
      document.querySelectorAll('.week-list-item').forEach(el => el.classList.remove('active'));
      li.classList.add('active');
      renderWeekEditor(satKey);
    });

    list.appendChild(li);
  });
}

function renderWeekEditor(satKey) {
  const editor      = document.getElementById('week-editor');
  const servingDate = getServingDateForWeekend(satKey);
  const menus       = getWeeklyMenus();
  const menu        = menus[servingDate] || { itemIds: [], published: false };
  const items       = getMasterItems();
  const selected    = new Set(menu.itemIds || []);
  const published   = menu.published;
  const categories  = [...new Set(items.map(i => i.category))];

  let checkboxRows = '';
  categories.forEach(cat => {
    const rows = items.filter(i => i.category === cat).map(item => {
      const imgSrc = getItemImage(item.id);
      const thumb  = imgSrc
        ? `<img class="row-thumb" src="${imgSrc}" alt="${item.name}"/>`
        : `<span class="item-row-emoji">${item.emoji}</span>`;
      return `
        <label class="item-checkbox-row">
          <input type="checkbox" data-id="${item.id}" ${selected.has(item.id) ? 'checked' : ''}/>
          ${thumb}
          <span class="item-row-name">${item.name}</span>
          <span class="item-row-price">£${item.price.toFixed(2)}</span>
        </label>`;
    }).join('');
    checkboxRows += `<div class="category-group"><h4>${cat}</h4>${rows}</div>`;
  });

  editor.innerHTML = `
    <div class="week-editor-header">
      <h3>${formatLong(servingDate)}</h3>
      <div class="publish-row">
        <button class="btn-save" id="save-week-btn">Save Menu</button>
        <button class="btn-publish ${published ? 'unpublish' : ''}" id="publish-btn">
          ${published ? 'Unpublish' : 'Publish to Customers'}
        </button>
      </div>
    </div>
    <p style="font-size:0.85rem;color:var(--muted);margin-bottom:16px;">
      Tick items to include this week. <strong>Save</strong> then <strong>Publish</strong> to make them visible to customers.
    </p>
    ${checkboxRows}
  `;

  document.getElementById('save-week-btn').addEventListener('click', () => {
    const checked = [...editor.querySelectorAll('input[type="checkbox"]:checked')]
      .map(cb => Number(cb.dataset.id));
    const allMenus = getWeeklyMenus();
    allMenus[servingDate] = { ...(allMenus[servingDate] || {}), itemIds: checked };
    saveWeeklyMenus(allMenus);
    renderWeekList();
    showToast('Menu saved!');
  });

  document.getElementById('publish-btn').addEventListener('click', () => {
    const allMenus = getWeeklyMenus();
    const cur      = allMenus[servingDate] || { itemIds: [] };
    if (!cur.published && !cur.itemIds?.length) {
      alert('Save at least one item before publishing.');
      return;
    }
    cur.published = !cur.published;
    allMenus[servingDate] = cur;
    saveWeeklyMenus(allMenus);
    renderWeekList();
    renderWeekEditor(satKey);
    showToast(cur.published ? '✅ Published! Customers can now see this menu.' : 'Menu unpublished.');
  });
}

// ── Master items ──────────────────────────────────────────────
function renderItemsView() {
  const items      = getMasterItems();
  const categories = [...new Set(items.map(i => i.category))];
  const container  = document.getElementById('items-table');
  container.innerHTML = '';

  categories.forEach(cat => {
    const group = document.createElement('div');
    group.className = 'items-category-group';
    group.innerHTML = `<h4>${cat}</h4>`;

    items.filter(i => i.category === cat).forEach(item => {
      const imgSrc = getItemImage(item.id);
      const thumb  = imgSrc
        ? `<img class="item-thumb" src="${imgSrc}" alt="${item.name}"/>`
        : `<div class="item-thumb-placeholder">${item.emoji}</div>`;

      const row = document.createElement('div');
      row.className = 'item-row';
      row.innerHTML = `
        ${thumb}
        <div class="item-info">
          <div class="name">${item.name}</div>
          <div class="desc-text">${item.desc}</div>
        </div>
        <span class="price-tag">£${item.price.toFixed(2)}</span>
        <div class="row-actions">
          <button class="btn-edit" data-id="${item.id}">Edit</button>
          <button class="btn-delete" data-id="${item.id}">Delete</button>
        </div>
      `;
      row.querySelector('.btn-edit').addEventListener('click',   () => openItemModal(item.id));
      row.querySelector('.btn-delete').addEventListener('click', () => deleteItem(item.id));
      group.appendChild(row);
    });

    container.appendChild(group);
  });
}

function deleteItem(id) {
  if (!confirm('Delete this item? It will also be removed from all weekly menus.')) return;
  saveMasterItems(getMasterItems().filter(i => i.id !== id));
  deleteItemImage(id);
  const menus = getWeeklyMenus();
  Object.keys(menus).forEach(k => {
    menus[k].itemIds = (menus[k].itemIds || []).filter(i => i !== id);
  });
  saveWeeklyMenus(menus);
  renderItemsView();
  if (activeWeekSatKey) renderWeekEditor(activeWeekSatKey);
  renderWeekList();
  showToast('Item deleted.');
}

// ── Item modal ────────────────────────────────────────────────
document.getElementById('add-item-btn').addEventListener('click', () => openItemModal(null));
document.getElementById('item-modal-cancel').addEventListener('click', closeItemModal);

let pendingImageDataUrl = null; // holds newly selected image before save
let removeImageOnSave   = false;

function openItemModal(id) {
  const items = getMasterItems();
  const item  = id ? items.find(i => i.id === id) : null;
  pendingImageDataUrl = null;
  removeImageOnSave   = false;

  document.getElementById('item-modal-title').textContent = item ? 'Edit Item' : 'Add Item';
  document.getElementById('item-id').value       = item?.id ?? '';
  document.getElementById('item-name').value     = item?.name ?? '';
  document.getElementById('item-emoji').value    = item?.emoji ?? '';
  document.getElementById('item-price').value    = item?.price ?? '';
  document.getElementById('item-category').value = item?.category ?? 'Curry';
  document.getElementById('item-desc').value     = item?.desc ?? '';
  document.getElementById('item-image-file').value = '';

  // Show existing image preview
  const preview    = document.getElementById('item-img-preview');
  const removeBtn  = document.getElementById('remove-img-btn');
  const existingImg = item ? getItemImage(item.id) : null;
  if (existingImg) {
    preview.innerHTML = `<img src="${existingImg}" alt="current image"/>`;
    removeBtn.classList.remove('hidden');
  } else {
    preview.innerHTML = '';
    removeBtn.classList.add('hidden');
  }

  document.getElementById('item-modal').classList.remove('hidden');
}

function closeItemModal() {
  document.getElementById('item-modal').classList.add('hidden');
  document.getElementById('item-form').reset();
  document.getElementById('item-img-preview').innerHTML = '';
  pendingImageDataUrl = null;
  removeImageOnSave   = false;
}

// Live image preview when file is chosen
document.getElementById('item-image-file').addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  processImageUpload(file, dataUrl => {
    pendingImageDataUrl = dataUrl;
    removeImageOnSave   = false;
    document.getElementById('item-img-preview').innerHTML = `<img src="${dataUrl}" alt="preview"/>`;
    document.getElementById('remove-img-btn').classList.remove('hidden');
  });
});

// Remove image button
document.getElementById('remove-img-btn').addEventListener('click', () => {
  pendingImageDataUrl = null;
  removeImageOnSave   = true;
  document.getElementById('item-img-preview').innerHTML = '';
  document.getElementById('item-image-file').value = '';
  document.getElementById('remove-img-btn').classList.add('hidden');
});

// Save item
document.getElementById('item-form').addEventListener('submit', e => {
  e.preventDefault();
  const items  = getMasterItems();
  const idVal  = document.getElementById('item-id').value;

  const updated = {
    name:     document.getElementById('item-name').value.trim(),
    emoji:    document.getElementById('item-emoji').value.trim() || '🍛',
    price:    parseFloat(document.getElementById('item-price').value),
    category: document.getElementById('item-category').value,
    desc:     document.getElementById('item-desc').value.trim(),
  };

  let savedId;
  if (idVal) {
    savedId = Number(idVal);
    const idx = items.findIndex(i => i.id === savedId);
    if (idx !== -1) items[idx] = { ...items[idx], ...updated };
  } else {
    savedId = items.reduce((m, i) => Math.max(m, i.id), 0) + 1;
    items.push({ id: savedId, ...updated });
  }
  saveMasterItems(items);

  // Handle image
  if (pendingImageDataUrl)    storeItemImage(savedId, pendingImageDataUrl);
  else if (removeImageOnSave) deleteItemImage(savedId);

  closeItemModal();
  renderItemsView();
  if (activeWeekSatKey) renderWeekEditor(activeWeekSatKey);
  showToast(idVal ? 'Item updated!' : 'Item added!');
});

// ── Toast ─────────────────────────────────────────────────────
function showToast(msg) {
  let t = document.getElementById('admin-toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'admin-toast';
    t.style.cssText = `position:fixed;bottom:24px;right:24px;background:#333;color:white;
      padding:12px 20px;border-radius:8px;font-size:0.9rem;font-weight:600;
      box-shadow:0 4px 14px rgba(0,0,0,0.2);z-index:9999;transition:opacity 0.3s;`;
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.opacity = '1';
  clearTimeout(t._t);
  t._t = setTimeout(() => { t.style.opacity = '0'; }, 2800);
}
