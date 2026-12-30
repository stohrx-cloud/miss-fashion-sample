// Shared by every page: the catalogue (from the STOHRX dashboard), the menu bar, the bag, the footer, shop hours.
// Products and categories are edited in the dashboard (tenant 'miss-fashion') and read here from Supabase:
//   top-level categories = departments (Women, Men's, Kids, Jewellery), their subcategories = the shop's categories,
//   a product's tags = its type inside a category (Clutches, Shoes...). Every product gets product.html?id=<its id>.
const SB_URL = 'https://acbxdyvzyleinvbuqzdh.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjYnhkeXZ6eWxlaW52YnVxemRoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU5NTIyMzMsImV4cCI6MjEwMTUyODIzM30.kD0MxuxqgSFhw1Lp69_iNJR8Rmm9k36wma2yf7BuFo4';
const TENANT = 'ef5826b1-3a43-4eb7-93bd-46187cf34f98';
const WHATSAPP = '16477816969';
// Each department's own page. A department added in the dashboard shows in the menu once it has a page here.
// Switched on when the dashboard serves Miss Fashion: forms needs the site's address allowed in the dashboard,
// checkout also needs the shop's Stripe account (and its Canada Post key, for shipping). Off: both go to WhatsApp.
const LIVE = { forms: false, checkout: false };
const DASH = 'https://app.stohrx.ca';
// JSON POST to the dashboard: resolves { ok, status, data }, rejects only when it can't be sent at all.
const dashPost = (path, body) => fetch(DASH + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  .then(async r => ({ ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) }));
document.documentElement.dataset.live = Object.keys(LIVE).filter(k => LIVE[k]).join(' ');   // privacy.html shows the wording that matches
const DEPT_PAGES = { women: 'women.html', mens: 'men.html', kids: 'kids.html', jewellery: 'jewellery.html' };
// Which department category each page shows, by its id, so renaming one in the dashboard keeps its page.
// One added later is matched by its name instead (Women -> women, Men's -> mens).
const DEPT_IDS = { '13e58934-1d00-49ff-ac56-6391008df422': 'women', 'cc1d2948-ddcc-49ed-9156-015aefea644a': 'mens',
  'd04b85af-9116-4d99-b7b0-2767ca9db90c': 'kids', '2c034e74-3b3e-4312-9cfd-0a5f358ab50e': 'jewellery' };
// The site's own address (site.js sits at its root), this page's name in the dashboard's Site Editor (index = home),
// and whether that editor is showing it (in its frame, or ?_preview): then nothing comes from the browser's saved copies.
const SITE_BASE = new URL('.', document.currentScript.src).href;
const PAGE = location.href.split(/[?#]/)[0].slice(SITE_BASE.length).replace(/\.html$/, '').replace(/^(index)?$/, 'home');
const FRAMED = window.parent !== window;
const PREVIEW = FRAMED || /[?&]_preview\b/.test(location.search);
if (FRAMED) document.documentElement.classList.add('in-editor');

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '$' + (+n).toLocaleString('en-CA', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const slug = s => String(s).toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const sentence = s => s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : s;   // the dashboard title-cases names
const waLink = text => `https://wa.me/${WHATSAPP}` + (text ? `?text=${encodeURIComponent(text)}` : '');
// Pexels photos come at any size; other photos (the dashboard's uploads, the shop's own) as they are.
const img = (url, w) => /images\.pexels\.com/.test(url || '')
  ? url.replace(/([?&])w=\d+/, `$1w=${w}`).replace(/([?&])h=\d+/, `$1h=${Math.round(w * 4 / 3)}`) : (url || '');
const NEW_DAYS = 45;   // a piece is "New in" for this long after it is added

/* ---- Catalogue ---- */
const sb = path => fetch(`${SB_URL}/rest/v1/${path}`, { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY } })
  .then(r => r.ok ? r.json() : Promise.reject(new Error('Supabase ' + r.status)));
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date());   // YYYY-MM-DD

// What a piece sells for now: its own sale (attributes.sale = { percent | price, ends_on }) through the end date.
// ponytail: product sales only; category and shop-wide sales (dashboard Shop sales) need src/lib/sale.ts's rule here too.
function priced(price, sale) {
  if (price == null) return { price: null, was: null };
  const live = sale && (!sale.ends_on || today() <= sale.ends_on);
  const off = live ? Math.min(...[sale.price, sale.percent != null ? price * (1 - sale.percent / 100) : null]
    .filter(v => v != null && v < price)) : Infinity;
  return off < price ? { price: Math.round(off * 100) / 100, was: price } : { price, was: null };
}

function shape(cats, rows) {
  const visible = cats.filter(c => c.visible !== false).sort((a, b) => a.sort_order - b.sort_order);
  const depts = visible.filter(c => !c.parent_id).map(d => {
    const key = DEPT_IDS[d.id] || slug(d.name), stem = d.name.replace(/'s$/i, '');
    return {
      id: d.id, name: d.name, key, href: DEPT_PAGES[key], image: d.image_url,
      cats: visible.filter(c => c.parent_id === d.id).map(c => {
        // "Women's Accessories" reads "Accessories" on the Women page
        const label = sentence(c.name.replace(new RegExp(`^${stem}('s)?\\s+`, 'i'), ''));
        return { id: c.id, name: c.name, label, key: slug(label), image: c.image_url, hover: c.hover_image_url };
      }),
    };
  });
  const byName = new Map();
  depts.forEach(d => d.cats.forEach(c => byName.set(c.name.toLowerCase(), { d, c })));
  const items = rows.map(r => {
    const a = r.attributes || {};
    const names = String(r.category || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    const home = names.map(n => byName.get(n)).find(Boolean)
      || (() => { const d = depts.find(d => names.includes(d.name.toLowerCase())); return d && { d, c: null }; })();
    const sizes = Array.isArray(a.sizes) ? a.sizes : [];
    const images = (Array.isArray(r.images) && r.images.length ? r.images : [r.image_url]).filter(Boolean);
    return {
      id: r.id, name: r.name, desc: r.description || '', code: r.sku || a.product_number || '',
      ...priced(r.price, a.sale), images,
      dept: home && home.d, cat: home && home.c,
      types: String(a.tags || '').split(',').map(s => sentence(s.trim())).filter(Boolean),
      // A size entry can be a colourway ("Pink / Small"): its size part is what the shopper picks here
      sizes: [...new Set(sizes.filter(s => s.stock == null || s.stock > 0).map(s => s.size || s.label))],
      allSizes: [...new Set(sizes.map(s => s.size || s.label))],
      colours: (Array.isArray(a.colours) ? a.colours : []).map(c => c.name).filter(Boolean),
      soldOut: r.in_stock === false || (sizes.length > 0 && sizes.every(s => s.stock === 0)) || r.stock === 0,
      isNew: Date.now() - new Date(r.created_at) < NEW_DAYS * 864e5,
      href: 'product.html?id=' + r.id,
    };
  }).filter(p => p.dept);
  // How many pieces each department has, so its page can show that many grey cards while it loads
  try { localStorage.setItem('mf-counts', JSON.stringify(Object.fromEntries(depts.map(d => [d.key, items.filter(p => p.dept === d).length])))); } catch (e) {}
  return { depts, items };
}

let _catalog;
function catalog() {
  if (_catalog) return _catalog;
  const key = 'mf-cat-v2';
  if (!PREVIEW) try {
    const c = JSON.parse(sessionStorage.getItem(key));
    if (c && Date.now() - c.at < 120e3) return (_catalog = Promise.resolve(shape(c.cats, c.rows)));
  } catch (e) {}
  return (_catalog = Promise.all([
    sb(`categories?tenant_id=eq.${TENANT}&select=id,name,parent_id,sort_order,image_url,hover_image_url,visible&order=sort_order`),
    sb(`items?tenant_id=eq.${TENANT}&visible=eq.true&catalog_id=is.null&select=id,name,description,price,category,images,image_url,sku,stock,in_stock,attributes,created_at&order=sort_order.asc,created_at.desc`),
  ]).then(([cats, rows]) => {
    try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), cats, rows })); } catch (e) {}
    return shape(cats, rows);
  }));
}

/* ---- Product card, used by the collection pages, the product page and the home page ---- */
let wish = new Set();
try { wish = new Set(JSON.parse(localStorage.getItem('mf-wish')) || []); } catch (e) {}
// Asking about a piece (price on request, sold out): the inquiry page, which sends it to the shop's dashboard.
const inquiryHref = p => 'inquiry.html?id=' + encodeURIComponent(p.id);
const priceHTML = p => p.price == null ? '<span class="ask">Price on request</span>'
  : (p.was ? `<s>${money(p.was)}</s> ` : '') + `<b>${money(p.price)}</b>`;
function card(p) {
  const badge = p.soldOut ? '<span class="badge out">Sold out</span>'
    : p.was ? `<span class="badge sale">${Math.round((1 - p.price / p.was) * 100)}% off</span>` : p.isNew ? '<span class="badge">New in</span>' : '';
  const quick = p.soldOut ? '' : p.price == null ? `<a class="ask" href="${inquiryHref(p)}">Ask about this piece</a>`
    : p.sizes.length > 1 ? `<div>${p.sizes.map(s => `<button type="button" data-id="${p.id}" data-size="${esc(s)}" aria-label="Add ${esc(p.name)}, size ${esc(s)}">${esc(s)}</button>`).join('')}</div>`
    : `<button type="button" class="ask" data-id="${p.id}" data-size="${esc(p.sizes[0] || '')}">Add to bag</button>`;
  const [a, b] = p.images;
  return `<article class="pc">
  <div class="pi">
    <a href="${p.href}" tabindex="-1" aria-hidden="true"><img src="${esc(img(a, 600))}" alt="" loading="lazy" width="600" height="800">${b ? `<img class="alt" src="${esc(img(b, 600))}" alt="" loading="lazy" width="600" height="800">` : ''}</a>
    ${badge}
    <button type="button" class="wish" data-id="${p.id}" aria-pressed="${wish.has(p.id)}" aria-label="Save ${esc(p.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button>
    ${quick && `<div class="qa">${quick}</div>`}
  </div>
  <h3><a href="${p.href}">${esc(p.name)}</a></h3>
  <p class="pr">${priceHTML(p)}</p>
</article>`;
}
// Card buttons work wherever cards are drawn
document.addEventListener('click', e => {
  const b = e.target.closest('.pc button'); if (!b) return;
  if (b.classList.contains('wish')) {
    wish.has(b.dataset.id) ? wish.delete(b.dataset.id) : wish.add(b.dataset.id);
    b.setAttribute('aria-pressed', wish.has(b.dataset.id));
    try { localStorage.setItem('mf-wish', JSON.stringify([...wish])); } catch (e) {}
    drawSaved();
    return;
  }
  catalog().then(({ items }) => {
    const p = items.find(p => p.id === b.dataset.id); if (!p) return;
    addToBag(p, b.dataset.size);
  });
});

/* ---- Menu bar, mobile menu, footer: drawn here once for every page ---- */
const here = location.pathname.split('/').pop() || 'index.html';
const ddHTML = (k, n) => `<div class="dd" data-dept="${k}"><a class="go" href="${DEPT_PAGES[k]}"${here === DEPT_PAGES[k] ? ' aria-current="page"' : ''}>${esc(n)}</a></div>`;
const footShop = list => list.map(([k, n]) => `<a href="${DEPT_PAGES[k]}">${esc(n)}</a>`).join('') + '<a href="custom-order.html">Custom orders</a>';
function sortDeptBoxes(list) {
  document.querySelectorAll('[data-dept-order]').forEach(box => {
    box.querySelectorAll(':scope > [data-dept]').forEach(el => { if (!list.some(([k]) => k === el.dataset.dept)) el.remove(); });
    list.forEach(([k]) => { const el = box.querySelector(`:scope > [data-dept="${k}"]`); if (el) box.append(el); });
  });
}
// The departments in the dashboard's order (Products > categories), drawn at once from the last visit's list.
const STATIC_DEPTS = [['women', 'Women'], ['mens', "Men's"], ['kids', 'Kids'], ['jewellery', 'Jewellery']];
let DEPTS = STATIC_DEPTS;
try { const m = JSON.parse(localStorage.getItem('mf-depts')); if (Array.isArray(m) && m.length) DEPTS = m.filter(([k]) => DEPT_PAGES[k]); } catch (e) {}
document.body.insertAdjacentHTML('afterbegin', `<a class="skip" href="#main">Skip to content</a>
<header class="nav">
  <a class="mark" href="index.html"${here === 'index.html' ? ' aria-current="page"' : ''}><img src="img/logo-light.png" alt="Miss Fashion Boutique, home" width="518" height="120"></a>
  <nav class="links" aria-label="Main">${DEPTS.map(([k, n]) => ddHTML(k, n)).join('')}<a class="go" href="custom-order.html"${here === 'custom-order.html' ? ' aria-current="page"' : ''}>Custom orders</a></nav>
  <button type="button" class="bagbtn" aria-label="Bag, 0 items"><span class="bl" aria-hidden="true">Bag</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg><span class="n">0</span></button>
  <button type="button" class="menubtn" aria-expanded="false" aria-controls="sheet"><span></span><span></span><b class="vh">Menu</b></button>
</header>
<div class="sheet" id="sheet" hidden></div>`);
document.body.insertAdjacentHTML('beforeend', `<footer>
  <div class="fcols">
    <div class="fbrand"><a class="mark" href="index.html"><img src="img/logo-light.png" alt="Miss Fashion Boutique" width="518" height="120" loading="lazy"></a></div>
    <nav aria-label="Shop" class="f-shop"><h2>Shop</h2>${footShop(DEPTS)}</nav>
    <div><h2>Visit</h2><p class="f-addr">Unit 15, 2275 Britannia Road West<br>Mississauga, Ontario L5M 2G6</p>
      <p class="f-hours">Tue to Thu, 12 to 8 pm<br>Fri, 2 to 8 pm<br>Sat and Sun, 12 to 8 pm<br>Closed Mondays</p></div>
    <div><h2>Contact</h2><a class="f-phone" href="tel:+19058219886">905-821-9886</a><a href="${waLink()}" target="_blank" rel="noopener">WhatsApp 647-781-6969</a>
      <p class="f-line">Delivery across Canada and the US, or pick up in store.</p></div>
  </div>
  <p class="fine"><span>&copy; ${new Date().getFullYear()} Miss Fashion Boutique</span><span class="legal"><a href="privacy.html">Privacy</a><a href="terms.html">Terms</a><a href="https://www.stohrx.ca/">Site by STOHRX</a></span></p>
</footer>
<aside class="bag" id="bag" aria-labelledby="bag-h" hidden>
  <div class="bag-in">
    <header><h2 id="bag-h">Your bag</h2><button type="button" class="x" aria-label="Close bag">&times;</button></header>
    <div class="tabs" role="tablist" aria-label="Bag or saved pieces">
      <button type="button" role="tab" id="t-bag" aria-controls="p-bag" aria-selected="true">Bag <span></span></button>
      <button type="button" role="tab" id="t-saved" aria-controls="p-saved" aria-selected="false" tabindex="-1">Saved <span></span></button>
    </div>
    <ul id="p-bag" role="tabpanel" aria-labelledby="t-bag"></ul>
    <ul id="p-saved" role="tabpanel" aria-labelledby="t-saved" hidden></ul>
    <div class="foot">
      <p class="sum"><span>Subtotal</span><span></span></p>
      ${LIVE.checkout ? '<a class="btn wide" href="checkout.html">Checkout</a><a class="wa-alt" target="_blank" rel="noopener">Or order on WhatsApp</a>'
        : '<a class="btn wide wa-alt" target="_blank" rel="noopener">Order on WhatsApp</a><small>We reply on WhatsApp to confirm sizes, delivery and payment.</small>'}
    </div>
  </div>
</aside>`);

// Each department's categories drop down from the bar: photo tiles on a desktop, a list in the phone menu.
const sheet = $('#sheet'), nav = $('.nav'), menuBtn = $('.menubtn');
const plainSheet = () => { sheet.innerHTML = `<nav aria-label="Departments">${DEPTS.map(([k, n]) => `<a class="sv" href="${DEPT_PAGES[k]}">${esc(n)}</a>`).join('')}</nav><a class="sv" href="custom-order.html">Custom orders</a><a class="sv" href="index.html#visit">Visit the shop</a>`; };
plainSheet();
if (DEPTS !== STATIC_DEPTS) sortDeptBoxes(DEPTS);
catalog().then(({ depts }) => {
  if (!depts.some(d => d.href)) return;
  const list = depts.filter(d => d.href).map(d => [d.key, d.name]);
  try { localStorage.setItem('mf-depts', JSON.stringify(list)); } catch (e) {}
  if (JSON.stringify(list) !== JSON.stringify(DEPTS)) orderDepts(list);
  depts.forEach(d => {
    const box = $(`.dd[data-dept="${d.key}"]`, nav);
    if (!box || !d.cats.length) return;
    box.insertAdjacentHTML('beforeend', `<div class="drop"><a class="dall" href="${d.href}">All ${esc(d.name.toLowerCase())}</a>${
      d.cats.map(c => `<a href="${d.href}#${c.key}">${esc(c.label)}</a>`).join('')}</div>`);
  });
  // Every department with its categories showing: nothing folds open, so nothing below it moves.
  sheet.innerHTML = `<nav aria-label="Departments">${depts.filter(d => d.href).map(d => `<div class="sg"><a class="sv" href="${d.href}">${esc(d.name)}</a>
    <div class="sl">${d.cats.map(c => `<a href="${d.href}#${c.key}">${esc(c.label)}</a>`).join('')}</div></div>`).join('')}</nav>
    <a class="sv" href="custom-order.html">Custom orders</a><a class="sv" href="index.html#visit">Visit the shop</a>`;
}).catch(() => {});   // the plain menu stays
const setMenu = open => {
  sheet.hidden = !open; menuBtn.setAttribute('aria-expanded', open);
  document.documentElement.classList.toggle('locked', open); nav.classList.toggle('menu-open', open);
};
menuBtn.addEventListener('click', () => setMenu(sheet.hidden));
sheet.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });

// A department's card opens while the pointer is on its name or the card (a short grace period lets the pointer
// cross the gap), or while a key has moved focus into it. A click shuts it at once and it stays shut until the
// pointer has left that department, so it never pops back under a pointer that has moved on.
const shutAll = () => nav.querySelectorAll('.dd.open').forEach(dd => dd.classList.remove('open'));
function wireDD(dd) {
  let t = 0;
  const set = on => { clearTimeout(t); if (on) shutAll(); dd.classList.toggle('open', on); };
  dd.addEventListener('pointerenter', e => { clearTimeout(t); if (e.pointerType === 'mouse' && !dd.dataset.shut) t = setTimeout(() => set(true), 40); });
  dd.addEventListener('pointerleave', () => { delete dd.dataset.shut; clearTimeout(t); t = setTimeout(() => set(false), 140); });
  dd.addEventListener('click', e => { if (!e.target.closest('a')) return; set(false); dd.dataset.shut = 1; e.target.blur(); });
  dd.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) set(true); });
  dd.addEventListener('focusout', e => { if (!dd.contains(e.relatedTarget)) set(false); });
}
nav.querySelectorAll('.dd').forEach(wireDD);
// Puts the departments in the dashboard's order wherever they are listed (and drops any it has hidden): the bar, the
// footer, and any [data-dept-order] box of [data-dept] pieces (the home page's tiles).
function orderDepts(list) {
  DEPTS = list;
  const links = $('.links', nav), custom = links.querySelector(':scope > a.go');
  links.querySelectorAll('.dd').forEach(dd => { if (!list.some(([k]) => k === dd.dataset.dept)) dd.remove(); });
  list.forEach(([k, n]) => {
    let dd = $(`.dd[data-dept="${k}"]`, links);
    if (!dd) { custom.insertAdjacentHTML('beforebegin', ddHTML(k, n)); dd = $(`.dd[data-dept="${k}"]`, links); wireDD(dd); }
    $('a.go', dd).textContent = n;
    links.insertBefore(dd, custom);
  });
  $('footer .f-shop').innerHTML = '<h2>Shop</h2>' + footShop(list);
  if (sheet.querySelector('.sg') === null) plainSheet();
  sortDeptBoxes(list);
}


// The bar is clear at the very top and frosted once the page is under it; it slides away while scrolling down and
// comes back on the way up.
let lastY = scrollY;
nav.classList.toggle('solid', scrollY > 4);
addEventListener('scroll', () => {
  const y = scrollY, h = nav.offsetHeight;
  nav.classList.toggle('solid', y > 4);
  if (Math.abs(y - lastY) < 6) return;
  const away = y > lastY && y > h * 2 && sheet.hidden && !nav.querySelector(':focus-visible');
  if (away) shutAll();
  nav.classList.toggle('away', away);
  lastY = y;
}, { passive: true });
const setNavH = () => document.documentElement.style.setProperty('--navh', nav.offsetHeight + 'px');
setNavH(); addEventListener('resize', setNavH);

/* ---- Bag: kept in this browser, sent to the shop as a WhatsApp order ---- */
let bag = [];
try { bag = JSON.parse(localStorage.getItem('mf-bag')) || []; } catch (e) {}
bag = Array.isArray(bag) ? bag.filter(it => it && typeof it.id === 'string' && it.qty >= 1)   // drops bags saved by the old sample
  .map(it => ({ ...it, qty: Math.min(Math.floor(it.qty), 99), href: 'product.html?id=' + encodeURIComponent(it.id) })) : [];
// What's in the bag is only this browser's copy: names and prices are read again from the shop's list, so a stale or
// edited copy never reaches the WhatsApp message. (Checkout prices everything again on the server either way.)
catalog().then(({ items }) => {
  bag = bag.flatMap(it => {
    const p = items.find(p => p.id === it.id);
    return p && p.price != null ? [{ ...it, name: p.name, price: p.price, img: p.images[0], code: p.code, href: p.href }] : [];
  });
  drawBag();
}).catch(() => {});
const bagEl = $('#bag');
function drawBag() {
  try { localStorage.setItem('mf-bag', JSON.stringify(bag)); } catch (e) {}
  const n = bag.reduce((t, it) => t + it.qty, 0), total = bag.reduce((t, it) => t + it.price * it.qty, 0);
  $('.bagbtn .n').textContent = n;
  $('.bagbtn').setAttribute('aria-label', `Bag, ${n} item${n === 1 ? '' : 's'}`);
  $('.bagbtn').classList.toggle('has', n > 0);
  $('#p-bag').innerHTML = bag.length ? bag.map((it, i) => `<li>
      <a href="${it.href}"><img src="${esc(img(it.img, 160))}" alt="" width="160" height="213"></a>
      <div><a href="${it.href}">${esc(it.name)}</a>${it.size ? `<small>Size ${esc(it.size)}</small>` : ''}
        <span class="qty"><button type="button" data-i="${i}" data-d="-1" aria-label="One fewer">&minus;</button>${it.qty}<button type="button" data-i="${i}" data-d="1" aria-label="One more">+</button></span></div>
      <span>${money(it.price * it.qty)}</span></li>`).join('')
    : '<li class="empty">Nothing here yet.</li>';
  $('.sum span:last-child', bagEl).textContent = money(total);
  $('#t-bag span').textContent = n || '';
  $('.foot', bagEl).hidden = !bag.length || $('#p-bag').hidden;
  const base = location.origin + location.pathname.replace(/[^/]*$/, '');
  $('.foot .wa-alt', bagEl).href = waLink(`Hello, I'd like to order:\n${bag.map(it =>
    `- ${it.qty} x ${it.name}${it.size ? `, size ${it.size}` : ''}${it.code ? ` (${it.code})` : ''}, ${money(it.price * it.qty)}\n  ${base}${it.href}`).join('\n')}\nSubtotal ${money(total)}`);
}
function addToBag(p, size) {
  const same = bag.find(it => it.id === p.id && it.size === size);
  if (same) same.qty++;
  else bag.push({ id: p.id, name: p.name, price: p.price, img: p.images[0], size, code: p.code, href: p.href, qty: 1 });
  drawBag(); openBag();
}
// Saved: the pieces hearted on this browser, with a way to buy or ask about each one.
function drawSaved() {
  $('#t-saved span').textContent = wish.size || '';
  catalog().then(({ items }) => {
    const saved = [...wish].map(id => items.find(p => p.id === id)).filter(Boolean);
    $('#p-saved').innerHTML = saved.length ? saved.map(p => {
      const act = p.soldOut || p.price == null ? `<a class="sbtn" href="${inquiryHref(p)}">Ask about it</a>`
        : p.sizes.length > 1 ? `<a class="sbtn" href="${p.href}">Choose a size</a>`
        : `<button type="button" class="sbtn" data-add="${p.id}" data-size="${esc(p.sizes[0] || '')}">Add to bag</button>`;
      return `<li>
      <a href="${p.href}"><img src="${esc(img(p.images[0], 160))}" alt="" width="160" height="213"></a>
      <div><a href="${p.href}">${esc(p.name)}</a><small>${p.soldOut ? 'Sold out' : priceHTML(p)}</small>${act}</div>
      <button type="button" class="unsave" data-unsave="${p.id}" aria-label="Remove ${esc(p.name)} from saved">&times;</button></li>`;
    }).join('') : '<li class="empty">Nothing saved yet. Tap the heart on a piece to keep it here.</li>';
  }).catch(() => {});
}
const showTab = tab => {
  const saved = tab === 'saved';
  $('#t-bag').setAttribute('aria-selected', !saved); $('#t-saved').setAttribute('aria-selected', saved);
  $('#t-bag').tabIndex = saved ? -1 : 0; $('#t-saved').tabIndex = saved ? 0 : -1;
  $('#p-bag').hidden = saved; $('#p-saved').hidden = !saved;
  $('.tabs', bagEl).classList.toggle('on-saved', saved);
  $('#bag-h').textContent = saved ? 'Saved pieces' : 'Your bag';
  $('.foot', bagEl).hidden = saved || !bag.length;
};
const openBag = () => { bagEl.hidden = false; requestAnimationFrame(() => bagEl.classList.add('on')); document.documentElement.classList.add('locked'); };
const closeBag = () => { bagEl.classList.remove('on'); document.documentElement.classList.remove('locked'); setTimeout(() => { bagEl.hidden = true; }, 300); };
bagEl.addEventListener('click', e => {
  if (e.target === bagEl || e.target.closest('.x')) return closeBag();
  const tab = e.target.closest('[role=tab]'); if (tab) return showTab(tab.id === 't-saved' ? 'saved' : 'bag');
  const un = e.target.closest('[data-unsave]');
  if (un) {
    wish.delete(un.dataset.unsave);
    try { localStorage.setItem('mf-wish', JSON.stringify([...wish])); } catch (e2) {}
    document.querySelectorAll(`.wish[data-id="${un.dataset.unsave}"]`).forEach(w => w.setAttribute('aria-pressed', 'false'));
    return drawSaved();
  }
  const add = e.target.closest('[data-add]');
  if (add) return catalog().then(({ items }) => { const p = items.find(p => p.id === add.dataset.add); if (p) { addToBag(p, add.dataset.size); showTab('bag'); } });
  const b = e.target.closest('[data-d]'); if (!b) return;
  const it = bag[+b.dataset.i]; it.qty += +b.dataset.d;
  if (it.qty < 1) bag.splice(+b.dataset.i, 1);
  drawBag();
});
$('.bagbtn').addEventListener('click', openBag);
$('.tabs', bagEl).addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const to = $('#t-bag').tabIndex === 0 ? 'saved' : 'bag'; showTab(to); $(to === 'saved' ? '#t-saved' : '#t-bag').focus(); } });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!bagEl.hidden) closeBag(); if (!sheet.hidden) setMenu(false); } });
drawBag(); drawSaved();

/* ---- Fade sections in as they scroll into view ---- */
const io = 'IntersectionObserver' in window && new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { rootMargin: '0px 0px -8% 0px' });
const reveal = root => io && root.querySelectorAll('.rv:not(.in)').forEach(el => io.observe(el));
reveal(document);

/* ---- Shop hours, as [open, close] in 24h Toronto time (12.5 = 12:30), Sunday first. null = closed.
   The Site Editor's Visit Info > Hours replaces them (parseHours below). ---- */
let HOURS = [[12, 20], null, [12, 20], [12, 20], [12, 20], [14, 20], [12, 20]];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const clock = h => { const H = Math.floor(h), m = Math.round((h - H) * 60); return (H % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (H < 12 ? ' am' : ' pm'); };
// "Tuesday to Thursday: 12 pm to 8 pm", one line per group of days ("Monday: Closed", "Sat and Sun: 11:30 am to 6 pm"):
// the lines as typed ([days, times]) and the week they describe. null when nothing in it reads as hours.
function parseHours(text) {
  const day = w => { const i = DAYS.findIndex(d => w.trim().toLowerCase().startsWith(d.toLowerCase())); return i < 0 ? null : i; };
  const week = Array(7).fill(null), lines = [];
  let any = false;
  for (const line of String(text || '').split('\n').map(l => l.trim()).filter(Boolean)) {
    const cut = line.indexOf(':'); if (cut < 0) continue;
    const days = line.slice(0, cut).trim(), times = line.slice(cut + 1).trim();
    const set = new Set();
    for (const part of days.split(/\s*(?:,|&|\band\b)\s*/i)) {
      const [a, b] = part.split(/\s*(?:\bto\b|-|–|—)\s*/i).map(day);
      if (a == null) continue;
      if (b == null) set.add(a); else for (let d = a; ; d = (d + 1) % 7) { set.add(d); if (d === b) break; }
    }
    if (!set.size) continue;
    lines.push([days, times]);
    let span = null;
    if (!/closed/i.test(times)) {
      const t = [...times.matchAll(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/gi)].slice(0, 2);
      if (t.length === 2) {
        const h = ([, H, M, ap], fallback) => { const x = (+H % 12) + (+M || 0) / 60; return (ap || fallback || '').toLowerCase() === 'pm' ? x + 12 : x; };
        let open = h(t[0], t[1][3]); const close = h(t[1]);
        if (open >= close && !t[0][3]) open = h(t[0], 'am');
        if (open < close) span = [open, close];
      }
    }
    set.forEach(d => { week[d] = span; });
    any = true;
  }
  return any ? { lines, week } : null;
}
// The footer's short form: "Tue to Thu, 12 to 8 pm", closed days last ("Closed Mondays").
const shortDays = s => s.replace(/\b(Sun|Mon|Tue|Wed|Thu|Fri|Sat)[a-z]*\b/gi, '$1');
const shortTimes = s => s.replace(/(\d)\s*(am|pm)\s*(to|-|–)\s*(\d[\d:]*)\s*\2/i, '$1 $3 $4 $2');
const footHours = lines => [...lines.filter(([, t]) => !/closed/i.test(t)).map(([d, t]) => `${esc(shortDays(d))}, ${esc(shortTimes(t))}`),
  ...lines.filter(([, t]) => /closed/i.test(t)).map(([d]) => 'Closed ' + esc(/\bto\b|-|–/.test(d) ? d : d.replace(/\b(Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day\b/gi, '$&s')))].join('<br>');   // "Closed Mondays", "Closed Monday to Wednesday"
function hoursStatus(day, hour) {
  const t = HOURS[day];
  if (t && hour >= t[0] && hour < t[1]) return { open: true, text: `Open until ${clock(t[1])}` };
  if (t && hour < t[0]) return { open: false, text: `Opens today at ${clock(t[0])}` };
  for (let i = 1; i <= 7; i++) {
    const d = (day + i) % 7;
    if (HOURS[d]) return { open: false, text: `Opens ${i === 1 ? 'tomorrow' : DAYS[d]} at ${clock(HOURS[d][0])}` };
  }
}
function drawStatus() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
  const get = t => parts.find(p => p.type === t).value;
  const s = hoursStatus(DAYS.indexOf(get('weekday')), +get('hour') + +get('minute') / 60);
  document.querySelectorAll('.status').forEach(el => { el.textContent = s ? s.text : ''; el.classList.toggle('is-open', !!(s && s.open)); });
}
drawStatus();

/* ---- Words and photos from the dashboard's Site Editor ----
   Each page of the site is a row in pages (slug home, women, men, kids, jewellery, custom-order, inquiry) with its
   boxes in page_sections 'content' rows, in the Site Editor's own block shapes (see the comments below). A box or
   field left empty keeps what this page's HTML says. The last copy is kept in this browser and put on at once, then
   the fresh one replaces it if anything changed. Products, categories and their order come from the catalogue. */
const EDITOR_ORIGINS = ['https://app.stohrx.ca', 'http://localhost:3000'];
// The site's own photos are saved in the editor by their full address (so its thumbnails show); here they're local.
const local = u => String(u || '').trim().replace(/^https:\/\/stohrx-cloud\.github\.io\/miss-fashion-sample\//, '');
const contentKey = 'mf-content-v1';
let savedContent = null;
if (!PREVIEW) try { savedContent = JSON.parse(localStorage.getItem(contentKey)); } catch (e) {}
const freshContent = Promise.all([
  sb(`pages?tenant_id=eq.${TENANT}&enabled=eq.true&select=id,slug`),
  sb(`page_sections?tenant_id=eq.${TENANT}&section_key=eq.content&enabled=eq.true&select=page_id,config&order=display_order`),
]).then(([pages, rows]) => {
  const by = {};
  pages.forEach(p => { by[p.slug] = Object.assign({}, ...rows.filter(r => r.page_id === p.id).map(r => r.config || {})); });
  try { localStorage.setItem(contentKey, JSON.stringify(by)); } catch (e) {}
  return by;
});
// fn(home's boxes, this page's boxes): now from the saved copy, and again when the fresh one differs.
function onContent(fn) {
  let seen = null;
  const run = by => { const s = JSON.stringify(by || {}); if (s === seen) return; seen = s; fn((by || {}).home || {}, (by || {})[PAGE] || {}); };
  if (savedContent) run(savedContent);
  freshContent.then(run).catch(() => {});
}
const filled = v => typeof v === 'string' && v.trim() !== '';
const put = (el, v) => { if (el && filled(v)) el.textContent = v.trim(); };
// A link from saved content: only pages of this site, never javascript: or another site.
const safeHref = v => { try { const u = new URL(v, location.href); return u.origin === location.origin ? u.href : null; } catch (e) { return null; } };
const pic = (el, v) => { const u = local(v); if (el && u && el.getAttribute('src') !== u) { el.removeAttribute('srcset'); el.src = u; } };
// An optional line (an eyebrow above a heading, a line under it): there while it has words, gone when emptied.
function extra(anchor, cls, text, where = 'afterend', tag = 'p') {
  if (!anchor) return;
  const sib = where === 'afterend' ? anchor.nextElementSibling : anchor.previousElementSibling;
  let el = sib && sib.classList.contains(cls) ? sib : null;
  if (!filled(text)) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement(tag); el.className = cls; anchor.insertAdjacentElement(where, el); }
  el.textContent = text.trim();
}
const lines2 = address => {   // "Unit 15, 2275 Britannia Road West, Mississauga, Ontario L5M 2G6" on two lines
  const p = String(address).split(',').map(s => s.trim()).filter(Boolean);
  return p.length > 2 ? esc(p.slice(0, -2).join(', ')) + '<br>' + esc(p.slice(-2).join(', ')) : esc(p.join(', '));
};
const telHref = phone => 'tel:+1' + String(phone).replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');

// Every page: the footer and the shop hours, from the home page's Visit Info (address, phone, hours) and Come Find Us (its line).
onContent(home => {
  const v = home.visit || {}, hrs = parseHours(v.hours);
  if (filled(v.address)) $('footer .f-addr').innerHTML = lines2(v.address);
  if (filled(v.phone)) { const a = $('footer .f-phone'); a.textContent = v.phone.trim(); a.href = telHref(v.phone); }
  if (hrs) { HOURS = hrs.week; $('footer .f-hours').innerHTML = footHours(hrs.lines); drawStatus(); }
  put($('footer .f-line'), (home.closing || {}).body);
});

// Messages from the Site Editor's frame: which page this is, reload in place after a save, and scroll to a box.
if (FRAMED) {
  const path = '/' + location.href.split('#')[0].slice(SITE_BASE.length).replace(/([?&])_preview=[^&]*&?/, '$1').replace(/[?&]$/, '');
  for (const origin of EDITOR_ORIGINS) try { window.parent.postMessage({ type: 'stohrx-page', path }, origin); } catch (e) {}
  try {   // back where the editor was after its reload
    const y = +sessionStorage.getItem('mf-preview-y'); sessionStorage.removeItem('mf-preview-y');
    if (y > 0) { const until = Date.now() + 2500; (function go() { scrollTo({ top: y, behavior: 'instant' }); if (Math.abs(scrollY - y) > 2 && Date.now() < until) setTimeout(go, 100); })(); }
  } catch (e) {}
}
addEventListener('message', e => {
  if (!FRAMED || e.source !== window.parent || !EDITOR_ORIGINS.includes(e.origin) || !e.data) return;
  if (e.data.type === 'stohrx-reload') {
    e.source.postMessage({ type: 'stohrx-reloading' }, e.origin);
    try { sessionStorage.setItem('mf-preview-y', String(Math.round(scrollY))); } catch (e2) {}
    return location.reload();
  }
  if (e.data.type === 'stohrx-scroll-to' && typeof e.data.blockId === 'string') {
    const id = CSS.escape(e.data.blockId);
    const el = $(`[data-block="${id}"]`) || $(`[data-block="${CSS.escape(e.data.blockId.replace(/-\d+$/, ''))}"]`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
});
// Self-check: open any page with #selftest and look at the console.
// The page's scrollbar, floating over the page (site.css hides the real one where there is a mouse). It shows while the
// page scrolls or the mouse is near the right edge, and can be dragged; wheel, keys and touch scroll the page as ever.
if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
  const de = document.documentElement, bar = document.createElement('div');
  bar.className = 'sbar'; bar.setAttribute('aria-hidden', 'true'); bar.innerHTML = '<i></i>';
  document.body.append(bar);
  const th = bar.firstChild;
  let hideT = 0, size = 0, room = 0;
  const draw = () => {
    const h = innerHeight, H = de.scrollHeight, tall = bar.clientHeight || h;
    bar.hidden = H <= h + 1;
    size = Math.max(tall * h / H, 40); room = tall - size;
    th.style.height = size + 'px';
    th.style.transform = `translateY(${H > h ? scrollY / (H - h) * room : 0}px)`;
  };
  const show = () => { draw(); bar.classList.add('on'); clearTimeout(hideT); hideT = setTimeout(() => bar.matches(':hover') || bar.classList.remove('on'), 1000); };
  addEventListener('scroll', show, { passive: true });
  addEventListener('resize', draw);
  new ResizeObserver(draw).observe(document.body);
  addEventListener('pointermove', e => { if (e.clientX > innerWidth - 24) show(); }, { passive: true });
  bar.addEventListener('pointerleave', show);
  bar.addEventListener('pointerdown', e => {
    e.preventDefault();
    const H = de.scrollHeight - innerHeight;
    if (e.target !== th) {   // on the bar beside the thumb: a page up or down, like a real one
      const y = th.getBoundingClientRect();
      return scrollBy({ top: (e.clientY < y.top ? -1 : 1) * innerHeight * .9 });
    }
    const y0 = e.clientY, s0 = scrollY;
    bar.setPointerCapture(e.pointerId); bar.classList.add('drag'); de.style.scrollBehavior = 'auto';
    const move = ev => scrollTo(0, s0 + (ev.clientY - y0) * (H / (room || 1)));
    const up = () => { bar.removeEventListener('pointermove', move); bar.classList.remove('drag'); de.style.scrollBehavior = ''; show(); };
    bar.addEventListener('pointermove', move);
    bar.addEventListener('pointerup', up, { once: true });
    bar.addEventListener('pointercancel', up, { once: true });
  });
  draw();
}

if (location.hash === '#selftest') {
  console.assert(hoursStatus(2, 13).text === 'Open until 8 pm', 'Tue 1 pm');
  console.assert(hoursStatus(5, 13).text === 'Opens today at 2 pm', 'Fri 1 pm');
  console.assert(hoursStatus(0, 21).text === 'Opens Tue at 12 pm', 'Sun night skips Monday');
  console.assert(hoursStatus(1, 15).text === 'Opens tomorrow at 12 pm', 'Monday');
  console.assert(priced(100, { percent: 20 }).price === 80, 'percent sale');
  console.assert(priced(100, { price: 70, ends_on: '2000-01-01' }).price === 100, 'ended sale');
  console.assert(priced(100, { price: 120 }).was === null, 'a sale never raises the price');
  console.assert(priced(null, { price: 5 }).price === null, 'price on request');
  const s = shape([{ id: 'd', name: "Men's", parent_id: null, sort_order: 0 }, { id: 'c', name: "Men's Accessories", parent_id: 'd', sort_order: 1 }],
    [{ id: 'i', name: 'x', price: 10, category: "Men's Accessories", attributes: { sizes: [{ label: 'Red / S', size: 'S', stock: 0 }, { label: 'M', stock: null }], tags: 'POCKET SQUARES' }, created_at: '2000-01-01' }]);
  console.assert(s.depts[0].key === 'mens' && s.depts[0].cats[0].label === 'Accessories' && s.depts[0].cats[0].key === 'accessories', 'dept prefix dropped');
  console.assert(s.items[0].sizes.join() === 'M' && s.items[0].types[0] === 'Pocket squares' && !s.items[0].isNew, 'sizes in stock, types');
  console.log('selftest done');
}
