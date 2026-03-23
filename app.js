// ================================================================
// EMAIL CONFIGURATION — EmailJS (free at emailjs.com)
// ----------------------------------------------------------------
// 1. Sign up at https://www.emailjs.com
// 2. Add an Email Service (Gmail → neeshaz@gmail.com) → copy Service ID
// 3. Create an Email Template with variables:
//      {{to_name}}, {{to_email}}, {{customer_name}},
//      {{customer_email}}, {{customer_phone}},
//      {{order_items}}, {{order_total}}, {{pickup_date}}, {{order_notes}}
// 4. Account → API Keys → copy Public Key
// ================================================================
const EMAIL_CFG = {
  publicKey:  'YOUR_PUBLIC_KEY',
  serviceId:  'YOUR_SERVICE_ID',
  templateId: 'YOUR_TEMPLATE_ID',
};
const ADMIN_EMAIL = 'neeshaz@gmail.com';

// ── Storage keys ──────────────────────────────────────────────
const KEY_ITEMS       = 'nk_items';
const KEY_MENUS       = 'nk_weekly_menus';
const KEY_SERVING     = 'nk_serving_days';

// ── Default master item list ──────────────────────────────────
const DEFAULT_ITEMS = [
  { id:1,  name:"Paneer Butter Masala",  emoji:"🧀", category:"Curry",   desc:"Creamy tomato gravy with soft paneer",           price:10.99 },
  { id:2,  name:"Dal Makhani",           emoji:"🫘", category:"Curry",   desc:"Slow-cooked black lentils in rich gravy",        price:8.99  },
  { id:3,  name:"Palak Paneer",          emoji:"🥬", category:"Curry",   desc:"Fresh spinach curry with cottage cheese",        price:10.49 },
  { id:4,  name:"Chana Masala",          emoji:"🫙", category:"Curry",   desc:"Tangy chickpea curry with aromatic spices",      price:8.49  },
  { id:5,  name:"Aloo Gobi",             emoji:"🥔", category:"Curry",   desc:"Spiced potato & cauliflower stir-fry",           price:7.99  },
  { id:6,  name:"Rajma Masala",          emoji:"🍛", category:"Curry",   desc:"Kidney beans in thick spiced tomato gravy",      price:8.49  },
  { id:7,  name:"Baingan Bharta",        emoji:"🍆", category:"Curry",   desc:"Smoky roasted eggplant curry",                   price:8.99  },
  { id:8,  name:"Methi Malai Matar",     emoji:"🌿", category:"Curry",   desc:"Fenugreek & peas in creamy gravy",               price:9.49  },
  { id:9,  name:"Veg Biryani",           emoji:"🍚", category:"Rice",    desc:"Fragrant basmati rice with seasonal vegetables",  price:11.99 },
  { id:10, name:"Jeera Rice",            emoji:"🍙", category:"Rice",    desc:"Cumin-tempered basmati rice",                    price:5.99  },
  { id:11, name:"Garlic Naan",           emoji:"🫓", category:"Bread",   desc:"Soft oven-baked flatbread with garlic butter",   price:3.49  },
  { id:12, name:"Roti (3 pcs)",          emoji:"🫓", category:"Bread",   desc:"Whole wheat flatbread",                          price:2.99  },
  { id:13, name:"Samosa (2 pcs)",        emoji:"🥟", category:"Snack",   desc:"Crispy pastry stuffed with spiced potato & peas",price:4.99  },
  { id:14, name:"Aloo Tikki (4 pcs)",    emoji:"🫔", category:"Snack",   desc:"Crispy golden spiced potato patties",            price:5.99  },
  { id:15, name:"Dahi Bhalla",           emoji:"🥣", category:"Chaat",   desc:"Lentil dumplings in yogurt with chutneys",       price:6.99  },
  { id:16, name:"Avocado Chaat",         emoji:"🥑", category:"Chaat",   desc:"Fusion avocado with chaat masala & tamarind",    price:7.49  },
  { id:17, name:"Pani Puri (6 pcs)",     emoji:"🫧", category:"Chaat",   desc:"Crispy puris filled with spiced tangy water",    price:5.99  },
  { id:18, name:"Bhel Puri",             emoji:"🥗", category:"Chaat",   desc:"Puffed rice with veggies, chutneys & sev",       price:5.49  },
  { id:19, name:"Sev Puri",              emoji:"🍽️", category:"Chaat",   desc:"Crispy puris topped with potato & chutneys",     price:5.49  },
  { id:20, name:"Mango Lassi",           emoji:"🥭", category:"Drink",   desc:"Chilled yogurt drink with Alphonso mango",       price:3.49  },
  { id:21, name:"Rose Lassi",            emoji:"🌹", category:"Drink",   desc:"Creamy yogurt drink with rose syrup",            price:3.49  },
  { id:22, name:"Masala Chai",           emoji:"☕", category:"Drink",   desc:"Spiced Indian tea with milk",                    price:2.49  },
  { id:23, name:"Gulab Jamun (4 pcs)",   emoji:"🍮", category:"Dessert", desc:"Soft milk dumplings in rose syrup",              price:4.49  },
  { id:24, name:"Kheer",                 emoji:"🍚", category:"Dessert", desc:"Creamy rice pudding with cardamom & nuts",       price:3.99  },
  { id:25, name:"Gajar Halwa",           emoji:"🥕", category:"Dessert", desc:"Sweet carrot pudding with pistachios",           price:4.49  },
];

// ── Data helpers ──────────────────────────────────────────────
function getMasterItems() {
  const stored = localStorage.getItem(KEY_ITEMS);
  if (!stored) { localStorage.setItem(KEY_ITEMS, JSON.stringify(DEFAULT_ITEMS)); return DEFAULT_ITEMS; }
  return JSON.parse(stored);
}
function getWeeklyMenus()  { return JSON.parse(localStorage.getItem(KEY_MENUS)   || '{}'); }
function getServingDays()  { return JSON.parse(localStorage.getItem(KEY_SERVING) || '{}'); }

// ── Image helpers ─────────────────────────────────────────────
function getItemImage(id) { return localStorage.getItem(`nk_img_${id}`) || null; }

// ── Date utilities ────────────────────────────────────────────
function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateLong(dateStr) {
  const [y, mo, d] = dateStr.split('-').map(Number);
  return new Date(y, mo - 1, d).toLocaleDateString('en-GB', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });
}

// Find the next date (within 14 days) that has a published menu.
// Falls back to next Saturday if nothing is published yet.
function getNextServingDate() {
  const menus = getWeeklyMenus();
  const today = new Date();
  for (let i = 0; i <= 14; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const key = dateKey(d);
    if (menus[key]?.published && menus[key]?.itemIds?.length > 0) return key;
  }
  // Fallback to next Saturday
  const day = today.getDay();
  const sat = new Date(today);
  sat.setDate(today.getDate() + (day === 6 ? 0 : 6 - day));
  return dateKey(sat);
}

// ── Cart state ────────────────────────────────────────────────
let cart = [];
let activeCategory = 'All';

// ── Init customer page ────────────────────────────────────────
(function initCustomer() {
  if (document.body.classList.contains('admin-page')) return;

  emailjs.init(EMAIL_CFG.publicKey);

  const servingKey = getNextServingDate();
  const menus      = getWeeklyMenus();
  const weekMenu   = menus[servingKey];
  const items      = getMasterItems();

  document.getElementById('serving-text').textContent =
    `Next serving: ${formatDateLong(servingKey)}`;

  if (!weekMenu?.published || !weekMenu?.itemIds?.length) {
    document.getElementById('menu-grid').innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon">🍽️</div>
        <h3>Menu Not Yet Available</h3>
        <p>This week's menu hasn't been published yet.<br/>Check back soon!</p>
      </div>`;
    return;
  }

  const weekItems = items.filter(i => weekMenu.itemIds.includes(i.id));
  const categories = ['All', ...new Set(weekItems.map(i => i.category))];

  // Category tabs
  const tabsEl = document.getElementById('category-tabs');
  categories.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'cat-tab' + (cat === 'All' ? ' active' : '');
    btn.textContent = cat;
    btn.addEventListener('click', () => {
      activeCategory = cat;
      document.querySelectorAll('.cat-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderMenuGrid(weekItems);
    });
    tabsEl.appendChild(btn);
  });

  renderMenuGrid(weekItems);
  renderCart();

  document.getElementById('cart-toggle').addEventListener('click', () => {
    document.getElementById('cart-panel').classList.toggle('hidden');
  });
  document.getElementById('clear-cart-btn').addEventListener('click', () => {
    cart = [];
    renderCart();
  });
  document.getElementById('checkout-btn').addEventListener('click', () => {
    if (!cart.length) { alert('Your cart is empty!'); return; }
    document.getElementById('order-date-label').textContent = formatDateLong(servingKey);
    document.getElementById('order-modal').classList.remove('hidden');
  });
  document.getElementById('cancel-order-btn').addEventListener('click', () => {
    document.getElementById('order-modal').classList.add('hidden');
  });
  document.getElementById('confirm-close-btn').addEventListener('click', () => {
    document.getElementById('confirm-modal').classList.add('hidden');
  });

  document.getElementById('order-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name  = document.getElementById('cust-name').value.trim();
    const email = document.getElementById('cust-email').value.trim();
    const phone = document.getElementById('cust-phone').value.trim();
    const notes = document.getElementById('cust-notes').value.trim();
    if (!name || !email) return;

    const btn = document.getElementById('submit-order-btn');
    btn.disabled = true;
    btn.textContent = 'Sending…';

    const itemLines = cart.map(c => `${c.emoji} ${c.name} x${c.qty}  —  £${(c.price * c.qty).toFixed(2)}`);
    const total = cart.reduce((s, c) => s + c.price * c.qty, 0).toFixed(2);
    const baseParams = {
      customer_name:  name,
      customer_email: email,
      customer_phone: phone || 'Not provided',
      order_items:    itemLines.join('\n'),
      order_total:    `£${total}`,
      pickup_date:    formatDateLong(servingKey),
      order_notes:    notes || 'None',
    };

    try {
      await emailjs.send(EMAIL_CFG.serviceId, EMAIL_CFG.templateId, { ...baseParams, to_name: name,     to_email: email       });
      await emailjs.send(EMAIL_CFG.serviceId, EMAIL_CFG.templateId, { ...baseParams, to_name: 'Neesha', to_email: ADMIN_EMAIL });
      cart = [];
      renderCart();
      document.getElementById('order-modal').classList.add('hidden');
      document.getElementById('confirm-message').textContent =
        `Thank you, ${name}! A confirmation has been sent to ${email}. See you on ${formatDateLong(servingKey)}!`;
      document.getElementById('confirm-modal').classList.remove('hidden');
    } catch (err) {
      cart = [];
      renderCart();
      document.getElementById('order-modal').classList.add('hidden');
      document.getElementById('confirm-message').textContent =
        `Thank you, ${name}! Your order was received. (Email confirmation failed — please contact us.)`;
      document.getElementById('confirm-modal').classList.remove('hidden');
      console.error('EmailJS error:', err);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Place Order';
      document.getElementById('order-form').reset();
    }
  });
})();

// ── Render menu grid ──────────────────────────────────────────
function renderMenuGrid(weekItems) {
  const grid = document.getElementById('menu-grid');
  const filtered = activeCategory === 'All'
    ? weekItems
    : weekItems.filter(i => i.category === activeCategory);

  grid.innerHTML = '';
  filtered.forEach(item => {
    const imgSrc = getItemImage(item.id);
    const card   = document.createElement('div');
    card.className = 'menu-card';

    const mediaHtml = imgSrc
      ? `<div class="card-media"><img src="${imgSrc}" alt="${item.name}"/></div>`
      : `<div class="card-media"><div class="emoji">${item.emoji}</div></div>`;

    card.innerHTML = `
      ${mediaHtml}
      <div class="card-body">
        <h3>${item.name}</h3>
        <span class="cat-label">${item.category}</span>
        <p class="desc">${item.desc}</p>
        <p class="price">£${item.price.toFixed(2)}</p>
        <button class="add-btn">Add to Cart</button>
      </div>
    `;
    card.querySelector('.add-btn').addEventListener('click', () => addToCart(item.id));
    grid.appendChild(card);
  });
}

// ── Cart ──────────────────────────────────────────────────────
function addToCart(id) {
  const item = getMasterItems().find(i => i.id === id);
  const existing = cart.find(c => c.id === id);
  if (existing) existing.qty += 1;
  else cart.push({ ...item, qty: 1 });
  renderCart();
}

function changeQty(id, delta) {
  const entry = cart.find(c => c.id === id);
  if (!entry) return;
  entry.qty += delta;
  if (entry.qty <= 0) cart = cart.filter(c => c.id !== id);
  renderCart();
}

function renderCart() {
  const list    = document.getElementById('cart-list');
  const totalEl = document.getElementById('cart-total');
  const countEl = document.getElementById('cart-count');
  if (!list) return;

  list.innerHTML = '';
  if (!cart.length) {
    list.innerHTML = '<li style="color:#aaa;font-size:0.88rem;padding:8px 0;">No items yet.</li>';
  }

  let total = 0;
  cart.forEach(item => {
    total += item.price * item.qty;
    const li = document.createElement('li');
    li.className = 'cart-item';
    li.innerHTML = `
      <span class="item-name">${item.emoji} ${item.name}</span>
      <div class="qty-controls">
        <button onclick="changeQty(${item.id},-1)">−</button>
        <span>${item.qty}</span>
        <button onclick="changeQty(${item.id},+1)">+</button>
      </div>
      <span class="item-subtotal">£${(item.price * item.qty).toFixed(2)}</span>
    `;
    list.appendChild(li);
  });

  totalEl.textContent = total.toFixed(2);
  countEl.textContent = cart.reduce((s, c) => s + c.qty, 0);
}
