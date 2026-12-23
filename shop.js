// Collection page: category tiles (some with a row of types under them), facet filters with counts, sort, product grid with quick add.
// A page calls shop({ items, cats, facets, sorts, promo }) after site.js.
// cats is { key: 'Label' } or { key: { label: 'Label', subs: { key: 'Label' } } }. An item sits in a category with k, and in one of its types with s.
const SWATCH = { Black: '#151515', White: '#f4f1ea', 'Off white': '#e9e0cc', Red: '#b3192e', Maroon: '#6b1426', Pink: '#e48aa8',
  Purple: '#6d2a7a', Blue: '#4d86b8', Green: '#1f6b4a', Yellow: '#e0b12a', Orange: '#e07b2a', Gold: '#c9a24a', Brown: '#7a4a2a', Grey: '#8a8a8a',
  Multi: 'conic-gradient(#b3192e,#e0b12a,#1f6b4a,#4d86b8,#b3192e)', Silver: '#c7c9cc', 'Rose gold': '#d4a08c' };
const PRICE_BANDS = ['Under $100', '$100 to $250', 'Over $250', 'On request'];
const band = p => p.ask ? 'On request' : p.price < 100 ? 'Under $100' : p.price <= 250 ? '$100 to $250' : 'Over $250';
// The tile that sits among the products. A page can change any part of it with promo: { title, text, img }.
const PROMO = { title: "Can't find your size?", text: 'We take custom orders and carry larger sizes. Send us the piece you like and your measurements.', img: 'shop-goldnet.webp' };
// The other departments, shown at the foot of each collection page.
const DEPTS = [['women.html', 'Women', 29460601], ['men.html', "Men's", 12730010], ['kids.html', 'Kids', 38438949], ['jewellery.html', 'Jewellery', 28347073]];
let wish = new Set();
try { wish = new Set(JSON.parse(localStorage.getItem('mf-wish')) || []); } catch (e) {}

function shop({ items, cats, facets, sizes = ['S', 'M', 'L', 'XL'], sizeOrder, unit = 'pieces', promo,
  sorts = items.some(p => !p.ask) ? ['Featured', 'New in', 'Price, low to high', 'Price, high to low'] : ['Featured', 'New in'] }) {
  const label = k => cats[k].label || cats[k], subsOf = k => (cats[k] && cats[k].subs) || null;
  items.forEach((p, i) => { p.i = i; p.cat = label(p.k) + (p.s ? ', ' + subsOf(p.k)[p.s] : ''); p.band = band(p); if (!p.sizes && !p.ask) p.sizes = sizes; });
  const state = { cat: 'all', sub: 'all', sort: sorts[0], f: Object.fromEntries(facets.map(f => [f.key, new Set()])) };
  const grid = $('.grid'), aside = $('.facets'), chips = $('.chips');
  $('.sbody').insertAdjacentHTML('afterbegin', '<div class="subs" role="group" aria-label="Type" hidden></div>');
  const subs = $('.subs');
  // Category tiles: an arch with the first photo of each category, and the number of pieces. Drawn once.
  chips.innerHTML = [['all', 'All'], ...Object.keys(cats).map(k => [k, label(k)])].map(([k, v]) => {
    const n = items.filter(p => k === 'all' || p.k === k).length, first = items.find(p => p.k === k);
    const pic = first ? `<i><img src="${esc(photo(first.img, 300, 400))}" alt="" width="300" height="400"></i>` : `<i class="all">${n}</i>`;
    return `<button type="button" data-k="${k}" aria-pressed="false">${pic}<b>${v}</b>${first ? `<span>${n}</span>` : ''}</button>`;
  }).join('');
  const pr = { ...PROMO, ...promo };
  const promoHTML = `<aside class="promo deep">
  <div><h2>${esc(pr.title)}</h2><p>${esc(pr.text)}</p><a class="btn" href="https://wa.me/${WHATSAPP}" target="_blank" rel="noopener">Message us on WhatsApp</a></div>
  <img src="${esc(photo(pr.img, 440, 587))}" alt="" loading="lazy" width="440" height="587">
</aside>`;
  $('main').insertAdjacentHTML('beforeend', `<section class="more tint" aria-labelledby="more-h">
  <div><h2 id="more-h">More from the shop</h2><p>Shop online, or come and see it all in Mississauga. <a href="index.html#visit">Hours and directions</a></p></div>
  <div class="mtiles">${DEPTS.filter(([href]) => !location.pathname.endsWith('/' + href)).map(([href, name, img]) =>
    `<a href="${href}"><span><img src="${esc(photo(img, 520, 650))}" alt="" loading="lazy" width="520" height="650"></span>${esc(name)}</a>`).join('')}</div>
</section>`);
  const values = (p, key) => [].concat(p[key] || []);
  const match = (p, skip) => (state.cat === 'all' || p.k === state.cat) && (state.sub === 'all' || p.s === state.sub) &&
    facets.every(f => f.key === skip || !state.f[f.key].size || values(p, f.key).some(v => state.f[f.key].has(v)));

  // Options for each facet, in a stable order
  facets.forEach(f => {
    const seen = [...new Set(items.flatMap(p => values(p, f.key)))];
    const order = f.key === 'band' ? PRICE_BANDS : f.key === 'sizes' ? sizeOrder : f.order;
    f.opts = order ? order.filter(o => seen.includes(o)) : seen.sort();
  });
  aside.innerHTML = `<div class="fhead"><h2>Filter</h2><button type="button" class="clear">Clear all</button><button type="button" class="x" aria-label="Close filters">&times;</button></div><div class="fbody">` +
    facets.map(f => `<details open><summary>${f.label}</summary><div class="fo${f.key === 'sizes' ? ' sz' : ''}">${f.opts.map(o =>
      `<label><input type="checkbox" data-f="${f.key}" value="${esc(o)}">${f.key === 'colour' ? `<i style="background:${SWATCH[o] || '#999'}"></i>` : ''}<span>${esc(o)}</span><em></em></label>`).join('')}</div></details>`).join('') +
    `</div><button type="button" class="btn show"></button>`;
  $('#sort').innerHTML = sorts.map(s => `<option>${s}</option>`).join('');

  function draw() {
    chips.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === state.cat));
    // on a phone the tiles scroll sideways: keep the chosen one in view
    const on = chips.querySelector('[aria-pressed=true]').getBoundingClientRect(), box = chips.getBoundingClientRect();
    if (on.left < box.left || on.right > box.right) chips.scrollLeft += on.left - box.left - (box.width - on.width) / 2;
    // the types inside the chosen category, when it has any
    const types = subsOf(state.cat);
    subs.hidden = !types;
    subs.innerHTML = types ? [['all', 'All ' + label(state.cat).toLowerCase()], ...Object.entries(types)].map(([k, v]) => {
      const n = items.filter(p => p.k === state.cat && (k === 'all' || p.s === k)).length;
      return `<button type="button" data-s="${k}" aria-pressed="${state.sub === k}">${v} <span>${n}</span></button>`;
    }).join('') : '';
    // facet counts
    aside.querySelectorAll('input').forEach(inp => {
      const n = items.filter(p => match(p, inp.dataset.f) && values(p, inp.dataset.f).includes(inp.value)).length;
      inp.checked = state.f[inp.dataset.f].has(inp.value);
      inp.nextElementSibling.parentElement.querySelector('em').textContent = n;
      inp.parentElement.classList.toggle('none', !n && !inp.checked);
    });
    let shown = items.filter(p => match(p));
    const price = p => p.ask ? Infinity : p.price;
    if (state.sort === 'New in') shown = [...shown].sort((a, b) => !!b.isNew - !!a.isNew);
    if (state.sort === 'Price, low to high') shown = [...shown].sort((a, b) => price(a) - price(b));
    if (state.sort === 'Price, high to low') shown = [...shown].sort((a, b) => (b.ask ? -1 : b.price) - (a.ask ? -1 : a.price));
    const active = facets.reduce((n, f) => n + state.f[f.key].size, 0);
    $('.count').textContent = `${shown.length} ${unit}`;
    $('.fbtn span').textContent = active ? `(${active})` : '';
    $('.show', aside).textContent = `Show ${shown.length} ${unit}`;
    const cards = shown.map(card);
    if (cards.length >= 5) cards.splice(Math.min(6, cards.length), 0, promoHTML);   // after the sixth piece: fills the row at four, three and two across
    grid.innerHTML = shown.length ? cards.join('')
      : `<p class="empty">Nothing matches those filters. <button type="button" class="clear">Clear all filters</button></p>`;
  }

  function card(p) {
    const badge = p.was ? `<span class="badge sale">-${Math.round((1 - p.price / p.was) * 100)}%</span>` : p.isNew ? '<span class="badge">New in</span>' : '';
    const quick = p.ask ? `<button type="button" class="ask" data-i="${p.i}">${p.askCta || 'Ask on WhatsApp'}</button>`
      : `<p>Quick add</p><div>${p.sizes.map(s => `<button type="button" data-i="${p.i}" data-size="${esc(s)}">${esc(s)}</button>`).join('')}</div>`;
    return `<article class="pc">
  <div class="pi">
    <button type="button" class="qv" data-i="${p.i}" aria-haspopup="dialog" aria-label="Quick view: ${esc(p.name)}"><img src="${esc(photo(p.img, 600, 800))}" alt="${esc(p.name)}" loading="lazy" width="600" height="800"></button>
    ${badge}
    <button type="button" class="wish" data-code="${p.code}" aria-pressed="${wish.has(p.code)}" aria-label="Save ${esc(p.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button>
    <div class="qa">${quick}</div>
  </div>
  <h3>${esc(p.name)}</h3>
  <p class="sub">${esc([p.pieces, p.fabric].filter(Boolean).join(', '))}</p>
  <p class="pr">${priceHTML(p)}</p>
</article>`;
  }

  chips.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    state.cat = b.dataset.k; state.sub = 'all'; history.replaceState(null, '', b.dataset.k === 'all' ? location.pathname + location.search : '#' + b.dataset.k); draw();
  });
  subs.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    state.sub = b.dataset.s; history.replaceState(null, '', '#' + state.cat + (state.sub === 'all' ? '' : '/' + state.sub)); draw();
  });
  aside.addEventListener('change', e => {
    const s = state.f[e.target.dataset.f]; e.target.checked ? s.add(e.target.value) : s.delete(e.target.value); draw();
  });
  document.addEventListener('click', e => {
    if (e.target.closest('.clear')) { facets.forEach(f => state.f[f.key].clear()); draw(); }
    if (e.target.closest('.fbtn')) aside.showModal();
    if (e.target === aside || e.target.closest('.facets .x, .facets .show')) aside.close();
  });
  $('#sort').addEventListener('change', e => { state.sort = e.target.value; draw(); });
  grid.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('wish')) {
      wish.has(b.dataset.code) ? wish.delete(b.dataset.code) : wish.add(b.dataset.code);
      b.setAttribute('aria-pressed', wish.has(b.dataset.code));
      try { localStorage.setItem('mf-wish', JSON.stringify([...wish])); } catch (e) {}
      return;
    }
    const p = items[b.dataset.i]; if (!p) return;
    if (b.classList.contains('qv')) openProduct(p);
    else if (b.classList.contains('ask')) askWhatsApp(p);
    else if (b.dataset.size) addToBag(p, b.dataset.size);
  });
  // #accessories opens a category, #accessories/shoes one of its types
  const [h, hs] = location.hash.slice(1).split('/');
  if (cats[h]) { state.cat = h; if (subsOf(h) && subsOf(h)[hs]) state.sub = hs; }
  draw();
}
