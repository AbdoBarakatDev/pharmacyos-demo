/* PharmacyOS demo — sample data only. */
const TODAY = new Date('2026-12-18T09:00:00');
const DAY = 86400000;

const products = [
  { id:'p1',  name:'Panadol Extra',            form:'24 tablets',        barcode:'6221049000112', price:45.00,  cost:32.00, stock:38, batch:'B-2411', exp:'2027-05-31' },
  { id:'p2',  name:'Augmentin 1g',             form:'14 tablets',        barcode:'6223001650029', price:168.50, cost:132.00, stock:6,  batch:'B-2402', exp:'2026-09-30' },
  { id:'p3',  name:'Congestal',                form:'20 capsules',       barcode:'6221049100221', price:32.00,  cost:22.50, stock:22, batch:'B-2450', exp:'2026-12-31' },
  { id:'p4',  name:'Ventolin Inhaler',         form:'100 mcg',           barcode:'6224003200118', price:95.00,  cost:71.00, stock:12, batch:'B-2388', exp:'2027-02-28' },
  { id:'p5',  name:'Lantus SoloStar',          form:'100 U/ml pen',      barcode:'6225007710034', price:320.00, cost:268.00, stock:3,  batch:'B-2301', exp:'2027-01-31' },
  { id:'p6',  name:'Vitamin D3 5000',          form:'60 softgels',       barcode:'6228004410097', price:78.00,  cost:51.00, stock:41, batch:'B-2501', exp:'2028-03-31' },
  { id:'p7',  name:'Zyrtec',                   form:'10 tablets',        barcode:'6221049300440', price:54.00,  cost:39.00, stock:0,  batch:'B-2333', exp:'2027-08-31' },
  { id:'p8',  name:'Betadine',                 form:'120 ml solution',   barcode:'6226002120071', price:68.00,  cost:49.00, stock:17, batch:'B-2440', exp:'2027-06-30' },
  { id:'p9',  name:'Voltaren 50 mg',           form:'20 tablets',        barcode:'6221049500663', price:39.00,  cost:28.00, stock:25, batch:'B-2421', exp:'2027-04-30' },
  { id:'p10', name:'Baby Paracetamol Syrup',   form:'100 ml',            barcode:'6221049700774', price:42.00,  cost:30.00, stock:9,  batch:'B-2390', exp:'2026-12-28' },
  { id:'p11', name:'Ciprofloxacin 500',        form:'10 tablets',        barcode:'6223001800119', price:61.00,  cost:45.00, stock:14, batch:'B-2360', exp:'2027-07-31' },
  { id:'p12', name:'Omega 3 Fish Oil',         form:'90 capsules',       barcode:'6228004520088', price:145.00, cost:102.00, stock:20, batch:'B-2488', exp:'2028-01-31' }
];

const base = { salesToday: 4320.50, salesCount: 17, profitToday: 1148.30, costRatio: 0.735 };
const history = [ // last 6 days before today, EGP
  { day:'Sat', total:5210.75 }, { day:'Sun', total:3980.00 }, { day:'Mon', total:6120.25 },
  { day:'Tue', total:4410.50 }, { day:'Wed', total:6890.00 }, { day:'Thu', total:5540.75 }
];
const topSeed = [
  { name:'Panadol Extra', qty:14 }, { name:'Congestal', qty:11 }, { name:'Betadine', qty:7 }
];

const cart = [];
let payment = 'Cash';
let online = true;
let queued = 0;
let saleSeq = 1042;
let scanned = [];
let todaysSales = [];

const money = n => 'EGP ' + n.toFixed(2);
const el = id => document.getElementById(id);
const daysTo = iso => Math.round((new Date(iso + 'T00:00:00') - TODAY) / DAY);

function stockState(p) {
  const d = daysTo(p.exp);
  if (p.stock <= 0) return { key:'out', label:'Out' };
  if (d < 0) return { key:'out', label:'Expired' };
  if (p.stock <= 5) return { key:'low', label:'Low stock' };
  if (d <= 90) return { key:'soon', label:'Expires in ' + d + 'd' };
  return { key:'ok', label:'OK' };
}

/* ---------- till ---------- */
function renderProducts(filter = '') {
  const q = filter.trim().toLowerCase();
  const list = products.filter(p =>
    !q || p.name.toLowerCase().includes(q) || p.barcode.includes(q) || p.form.toLowerCase().includes(q));
  const grid = el('productGrid');
  grid.innerHTML = '';
  list.forEach(p => {
    const b = document.createElement('button');
    b.className = 'prod';
    b.type = 'button';
    b.disabled = p.stock <= 0 || daysTo(p.exp) < 0;
    const st = stockState(p);
    b.innerHTML = `<span class="prod-name">${p.name}</span>
      <span class="prod-form">${p.form}</span>
      <span class="prod-foot"><span class="prod-price"><span class="cur">EGP</span> ${p.price.toFixed(2)}</span>
      <span class="prod-stock ${st.key === 'low' ? 'is-low' : ''} ${st.key === 'out' ? 'is-out' : ''}">${p.stock <= 0 ? 'Out of stock' : (daysTo(p.exp) < 0 ? 'Batch expired' : p.stock + ' in stock')}</span></span>`;
    b.addEventListener('click', () => addToCart(p.id));
    grid.appendChild(b);
  });
  el('searchEmpty').hidden = list.length > 0;
}

function addToCart(id, fromScan = false) {
  const p = products.find(x => x.id === id);
  if (!p || p.stock <= 0) return false;
  const line = cart.find(l => l.id === id);
  const inCart = line ? line.qty : 0;
  if (inCart + 1 > p.stock) {
    el('cartFoot').textContent = `Only ${p.stock} of ${p.name} on the shelf.`;
    return false;
  }
  if (line) line.qty += 1; else cart.push({ id, qty: 1 });
  renderCart();
  el('cartFoot').textContent = fromScan ? `${p.name} scanned into the sale.` : 'Stock is checked against the batch on the shelf.';
  return true;
}

function changeQty(id, delta) {
  const line = cart.find(l => l.id === id);
  if (!line) return;
  const p = products.find(x => x.id === id);
  const next = line.qty + delta;
  if (next <= 0) { cart.splice(cart.indexOf(line), 1); }
  else if (next > p.stock) { el('cartFoot').textContent = `Only ${p.stock} of ${p.name} on the shelf.`; return; }
  else line.qty = next;
  renderCart();
}

function cartTotals() {
  const sub = cart.reduce((s, l) => s + products.find(p => p.id === l.id).price * l.qty, 0);
  return { sub, disc: 0, total: sub };
}

function renderCart() {
  const ul = el('cartLines');
  ul.innerHTML = '';
  cart.forEach(l => {
    const p = products.find(x => x.id === l.id);
    const li = document.createElement('li');
    li.innerHTML = `<div class="cart-top"><span>${p.name}</span><span class="cart-line-total">${(p.price * l.qty).toFixed(2)}</span></div>
      <div class="cart-sub">${p.form} · batch ${p.batch}</div>
      <div class="cart-bot">
        <div class="stepper"><button type="button" aria-label="Less">−</button><span>${l.qty}</span><button type="button" aria-label="More">+</button></div>
        <span class="prod-stock">${p.price.toFixed(2)} each</span>
      </div>`;
    const [minus, plus] = li.querySelectorAll('.stepper button');
    minus.addEventListener('click', () => changeQty(l.id, -1));
    plus.addEventListener('click', () => changeQty(l.id, 1));
    ul.appendChild(li);
  });
  el('cartEmpty').hidden = cart.length > 0;
  const t = cartTotals();
  el('subtotal').textContent = money(t.sub);
  el('discount').textContent = money(t.disc);
  el('total').textContent = money(t.total);
  el('completeSale').disabled = cart.length === 0;
}

function completeSale() {
  if (!cart.length) return;
  const t = cartTotals();
  const id = 'INV-' + saleSeq++;
  const lines = cart.map(l => {
    const p = products.find(x => x.id === l.id);
    return { name: p.name, qty: l.qty, price: p.price, cost: p.cost };
  });
  lines.forEach(l => { products.find(p => p.name === l.name).stock -= l.qty; });
  todaysSales.push({ total: t.total, lines });
  if (!online) queued += 1;

  el('receiptSub').textContent = `${id} · ${payment} · 18 Dec 2026, ${nowLabel()}`;
  el('receiptLines').innerHTML = lines.map(l =>
    `<li><span>${l.qty} × ${l.name} <span class="qty">@ ${l.price.toFixed(2)}</span></span><span>${(l.qty * l.price).toFixed(2)}</span></li>`).join('');
  el('receiptTotal').textContent = money(t.total);
  el('receiptNote').textContent = online
    ? 'Posted locally and synced. Stock has come off the batch on the shelf.'
    : 'Posted to the local database while offline. It is in the queue and will sync when the connection is back.';
  el('receiptWrap').hidden = false;

  cart.length = 0;
  renderCart(); renderProducts(el('search').value); renderStock(); renderOwner(); renderNet();
}

function nowLabel() {
  const d = new Date(TODAY.getTime() + (Date.now() % 3600000));
  return d.toTimeString().slice(0, 5);
}

/* ---------- stock ---------- */
function renderStock(filter = '') {
  const q = filter.trim().toLowerCase();
  const rows = products.filter(p => !q || p.name.toLowerCase().includes(q) || p.batch.toLowerCase().includes(q));
  el('stockRows').innerHTML = rows.map(p => {
    const st = stockState(p);
    const d = daysTo(p.exp);
    return `<tr>
      <td>${p.name}<div class="prod-form">${p.form}</div></td>
      <td class="mono">${p.batch}</td>
      <td class="num">${p.stock}</td>
      <td>${new Date(p.exp + 'T00:00:00').toLocaleDateString('en-GB', { month:'short', year:'numeric' })}</td>
      <td><span class="chip chip--${st.key}">${st.label}</span></td>
      <td class="num">${(p.stock * p.cost).toFixed(2)}</td>
    </tr>`;
  }).join('');
}

/* ---------- owner ---------- */
function renderOwner() {
  const demoTotal = todaysSales.reduce((s, x) => s + x.total, 0);
  const sales = base.salesToday + demoTotal;
  const profit = base.profitToday + todaysSales.reduce((s, x) =>
    s + x.lines.reduce((t, l) => t + (l.price - l.cost) * l.qty, 0), 0);
  const stockValue = products.reduce((s, p) => s + p.stock * p.cost, 0);
  const expiring = products.filter(p => daysTo(p.exp) <= 90 && p.stock > 0).length;

  el('kpis').innerHTML = [
    { label:'Sales today', value: money(sales), note:(base.salesCount + todaysSales.length) + ' invoices' },
    { label:'Gross profit', value: money(profit), note:(Math.round(profit / sales * 1000) / 10) + '% margin' },
    { label:'Stock value', value: money(stockValue), note:products.reduce((s, p) => s + p.stock, 0) + ' units on hand' },
    { label:'Expiring ≤ 90 days', value:String(expiring), note:'batches to move first' }
  ].map(k => `<div class="kpi"><div class="kpi-label">${k.label}</div>
    <div class="kpi-value">${k.value}</div><div class="kpi-note">${k.note}</div></div>`).join('');

  const week = history.concat([{ day:'Today', total: sales }]);
  const max = Math.max(...week.map(w => w.total));
  el('chart').innerHTML = week.map(w => `<div class="bar" title="${money(w.total)}">
      <div class="bar-fill" style="height:${Math.max(3, Math.round(w.total / max * 100))}%"></div>
      <span class="bar-day">${w.day}</span></div>`).join('');

  const low = products.filter(p => p.stock <= 6).sort((a, b) => a.stock - b.stock);
  el('lowList').innerHTML = low.length ? low.map(p =>
    `<li><span class="name">${p.name}</span><span class="meta">${p.stock} left</span></li>`).join('')
    : '<li><span class="name">Nothing under 6 units.</span></li>';

  const exp = products.filter(p => daysTo(p.exp) <= 120).sort((a, b) => daysTo(a.exp) - daysTo(b.exp));
  el('expiryList').innerHTML = exp.map(p =>
    `<li><span class="name">${p.name}</span><span class="meta">${daysTo(p.exp) < 0 ? 'Expired' : daysTo(p.exp) + 'd'} · ${p.stock} units</span></li>`).join('');

  const tally = {};
  topSeed.forEach(t => { tally[t.name] = (tally[t.name] || 0) + t.qty; });
  todaysSales.forEach(s => s.lines.forEach(l => { tally[l.name] = (tally[l.name] || 0) + l.qty; }));
  const top = Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 4);
  el('topList').innerHTML = top.map(([n, q]) =>
    `<li><span class="name">${n}</span><span class="meta">${q} sold</span></li>`).join('');
}

/* ---------- scanner ---------- */
function simulateScan() {
  const pool = products.filter(p => p.stock > 0);
  const p = pool[Math.floor(Math.random() * pool.length)];
  const beam = el('beam');
  beam.classList.remove('is-on');
  void beam.offsetWidth;
  beam.classList.add('is-on');
  setTimeout(() => {
    const ok = addToCart(p.id, true);
    if (ok) {
      scanned.unshift({ name: p.name, price: p.price });
      el('scanNote').textContent = `Scanned ${p.barcode} → ${p.name} (${money(p.price)})`;
      renderPhoneList();
    } else {
      el('scanNote').textContent = `Already at the shelf limit for ${p.name}.`;
    }
  }, 700);
}

function renderPhoneList() {
  const ul = el('phoneList');
  const total = scanned.reduce((t, s) => t + s.price, 0);
  ul.innerHTML = scanned.length
    ? scanned.slice(0, 6).map(s => `<li><span>${s.name}</span><span class="amt">${s.price.toFixed(2)}</span></li>`).join('')
      + `<li class="total-line"><span>Scanned · ${scanned.length}</span><span class="amt">${total.toFixed(2)}</span></li>`
    : '<li class="empty-line">Nothing scanned yet.</li>';
}

/* ---------- connectivity ---------- */
function renderNet() {
  el('netLabel').textContent = online ? 'Online' : 'Offline';
  el('netToggle').setAttribute('aria-pressed', String(!online));
  const s = el('syncBtn');
  s.hidden = queued === 0 || online;
  el('syncCount').textContent = String(queued);
  el('shiftPill').textContent = online ? 'Shift open · 09:00' : 'Shift open · offline';
}

/* ---------- wiring ---------- */
document.querySelectorAll('.rail-btn').forEach(b => {
  b.addEventListener('click', () => {
    document.querySelectorAll('.rail-btn').forEach(x => x.classList.remove('is-active'));
    document.querySelectorAll('.view').forEach(v => v.classList.remove('is-active'));
    b.classList.add('is-active');
    el('view-' + b.dataset.view).classList.add('is-active');
    if (b.dataset.view === 'owner') renderOwner();
  });
});
document.querySelectorAll('.pay-btn').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.pay-btn').forEach(x => x.classList.remove('is-active'));
  b.classList.add('is-active');
  payment = b.dataset.pay;
}));
el('search').addEventListener('input', e => renderProducts(e.target.value));
el('stockSearch').addEventListener('input', e => renderStock(e.target.value));
el('clearCart').addEventListener('click', () => { cart.length = 0; renderCart(); });
el('completeSale').addEventListener('click', completeSale);
el('receiptClose').addEventListener('click', () => { el('receiptWrap').hidden = true; });
el('simulateScan').addEventListener('click', simulateScan);
el('netToggle').addEventListener('click', () => {
  online = !online;
  renderNet();
});
el('syncBtn').addEventListener('click', () => {
  el('syncBtn').textContent = 'Syncing…';
  setTimeout(() => {
    queued = 0; online = true;
    el('syncBtn').innerHTML = '<span id="syncCount">0</span> queued · Sync';
    renderNet();
    el('cartFoot').textContent = 'Queue synced. Every sale is on the server.';
  }, 900);
});

renderProducts(); renderCart(); renderStock(); renderOwner(); renderPhoneList(); renderNet();
