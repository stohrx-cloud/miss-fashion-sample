// Collection page: one department from the dashboard (<main data-dept="women">). Category tiles, the types inside a
// category (the products' tags), a filter drawer (size, colour, price), sort, and the product grid.
const SWATCH = { Black: '#151515', White: '#f4f1ea', 'Off white': '#e9e0cc', Ivory: '#efe6d2', Red: '#b3192e', Maroon: '#6b1426', Pink: '#e48aa8',
  Purple: '#6d2a7a', Blue: '#4d86b8', Green: '#1f6b4a', Yellow: '#e0b12a', Orange: '#e07b2a', Gold: '#c9a24a', Brown: '#7a4a2a', Grey: '#8a8a8a',
  Multi: 'conic-gradient(#b3192e,#e0b12a,#1f6b4a,#4d86b8,#b3192e)', Silver: '#c7c9cc', 'Rose gold': '#d4a08c' };
const BANDS = ['Under $100', '$100 to $250', 'Over $250', 'On request'];
const bandOf = p => p.price == null ? 'On request' : p.price < 100 ? 'Under $100' : p.price <= 250 ? '$100 to $250' : 'Over $250';
const LETTERS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL', '4XL', '5XL', '6XL', '7XL', 'X-Small', 'Small', 'Medium', 'Large', 'X-Large', 'XX-Large'];
const sizeRank = s => LETTERS.includes(s) ? LETTERS.indexOf(s) : isFinite(s) ? 100 + +s : 1000;
const sortSizes = list => [...list].sort((a, b) => sizeRank(a) - sizeRank(b) || a.localeCompare(b));

/* A department page's boxes in the Site Editor (page women, men, kids or jewellery):
     Intro Text    intro { heading, body }   the page's heading, and a line under it
     Text & Photo  body { eyebrow, heading, paragraphs, mainImage, ctaText }   the Made to measure tile in the grid */
onContent((home, c) => {
  if (c.intro) { const h = $('.band h1'); put(h, c.intro.heading); extra(h, 'lede', c.intro.body); }
  if (c.body) [$('#promo').content.querySelector('.promo'), ...document.querySelectorAll('.grid .promo')].forEach(tile => {
    const h = $('h2', tile), b = c.body;
    put(h, b.heading);
    extra(h, 'eyebrow', b.eyebrow, 'beforebegin');
    const paras = (b.paragraphs || []).filter(filled);
    if (paras.length) { tile.querySelectorAll('div > p').forEach(p => p.remove()); h.insertAdjacentHTML('afterend', paras.map(t => `<p>${esc(t)}</p>`).join('')); }
    put($('.btn', tile), b.ctaText);
    pic($('img', tile), b.mainImage);
  });
});

(function shop() {
  const main = $('main[data-dept]'), grid = $('.grid'), chips = $('.chips'), subs = $('.subs'), aside = $('.facets');
  const state = { cat: 'all', type: 'all', sort: 'Featured', f: { sizes: new Set(), colours: new Set(), band: new Set() } };
  // Loading: grey cards as many as the pieces (counted on the last visit, 8 the first time; the promo tile joins after
  // the sixth), so nothing moves when they arrive. The page itself holds a stand-in category chip and an empty grid's height.
  let n = 8; try { n = JSON.parse(localStorage.getItem('mf-counts'))[main.dataset.dept] ?? 8; } catch (e) {}
  grid.innerHTML = '<div class="pc sk"></div>'.repeat(Math.min(n + (n >= 7), 16));

  catalog().then(({ depts, items: all }) => {
    const dept = depts.find(d => d.key === main.dataset.dept);
    const items = dept ? all.filter(p => p.dept === dept) : [];
    const cats = dept ? dept.cats.filter(c => items.some(p => p.cat === c)) : [];
    const FACETS = [['sizes', 'Size'], ['colours', 'Colour'], ['band', 'Price']];
    const vals = (p, k) => k === 'band' ? [bandOf(p)] : p[k === 'sizes' ? 'allSizes' : k];
    const sorts = items.some(p => p.price != null) ? ['Featured', 'New in', 'Price, low to high', 'Price, high to low'] : ['Featured', 'New in'];

    chips.innerHTML = [{ key: 'all', label: 'All', n: items.length }, ...cats.map(c => ({ ...c, n: items.filter(p => p.cat === c).length }))].map(c => {
      const pic = c.key === 'all' ? `<i class="all">${c.n}</i>`
        : `<i><img src="${esc(img(c.image || (items.find(p => p.cat === c) || {}).images?.[0], 300))}" alt="" width="300" height="400">${
          c.hover ? `<img class="alt" src="${esc(img(c.hover, 300))}" alt="" width="300" height="400" loading="lazy">` : ''}</i>`;   // the cover's second photo (Products > category cover), shown on hover
      return `<button type="button" data-k="${c.key}" aria-pressed="false">${pic}<b>${esc(c.label)}</b>${c.key === 'all' ? '' : `<span>${c.n}</span>`}</button>`;
    }).join('');
    $('#sort').innerHTML = sorts.map(s => `<option>${s}</option>`).join('');

    const opts = Object.fromEntries(FACETS.map(([k]) => {
      const seen = [...new Set(items.flatMap(p => vals(p, k)))];
      return [k, k === 'sizes' ? sortSizes(seen) : k === 'band' ? BANDS.filter(b => seen.includes(b)) : seen.sort()];
    }));
    const facets = FACETS.filter(([k]) => opts[k].length > 1);
    aside.innerHTML = `<div class="fhead"><h2>Filter</h2><button type="button" class="clear">Clear all</button><button type="button" class="x" aria-label="Close filters">&times;</button></div><div class="fbody">` +
      facets.map(([k, label]) => `<fieldset><legend>${label}</legend><div class="fo${k === 'sizes' ? ' sz' : ''}">${opts[k].map(o =>
        `<label><input type="checkbox" data-f="${k}" value="${esc(o)}">${k === 'colours' ? `<i style="background:${SWATCH[o] || '#999'}"></i>` : ''}<span>${esc(o)}</span><em></em></label>`).join('')}</div></fieldset>`).join('') +
      `</div><button type="button" class="btn wide show"></button>`;
    $('.fbtn').hidden = !facets.length;

    const catOf = k => cats.find(c => c.key === k);
    const match = (p, skip) => (state.cat === 'all' || p.cat === catOf(state.cat)) && (state.type === 'all' || p.types.includes(state.type)) &&
      facets.every(([k]) => k === skip || !state.f[k].size || vals(p, k).some(v => state.f[k].has(v)));

    function draw() {
      chips.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === state.cat));
      const on = chips.querySelector('[aria-pressed=true]').getBoundingClientRect(), box = chips.getBoundingClientRect();
      if (on.left < box.left || on.right > box.right) chips.scrollLeft += on.left - box.left - (box.width - on.width) / 2;
      // The types inside the chosen category: its products' tags
      const inCat = items.filter(p => state.cat !== 'all' && p.cat === catOf(state.cat));
      const types = [...new Set(inCat.flatMap(p => p.types))];
      subs.hidden = types.length < 2;
      subs.innerHTML = types.length < 2 ? '' : [['all', 'All', inCat.length], ...types.map(t => [t, t, inCat.filter(p => p.types.includes(t)).length])]
        .map(([k, v, n]) => `<button type="button" data-s="${esc(k)}" aria-pressed="${state.type === k}">${esc(v)} <span>${n}</span></button>`).join('');
      aside.querySelectorAll('input').forEach(inp => {
        const k = inp.dataset.f, n = items.filter(p => match(p, k) && vals(p, k).includes(inp.value)).length;
        inp.checked = state.f[k].has(inp.value);
        inp.parentElement.querySelector('em').textContent = n;
        inp.parentElement.classList.toggle('none', !n && !inp.checked);
      });
      let shown = items.filter(p => match(p));
      const price = (p, none) => p.price == null ? none : p.price;
      if (state.sort === 'New in') shown = [...shown].sort((a, b) => b.isNew - a.isNew);
      if (state.sort === 'Price, low to high') shown = [...shown].sort((a, b) => price(a, Infinity) - price(b, Infinity));
      if (state.sort === 'Price, high to low') shown = [...shown].sort((a, b) => price(b, -1) - price(a, -1));
      const active = facets.reduce((n, [k]) => n + state.f[k].size, 0);
      const count = `${shown.length} ${shown.length === 1 ? 'piece' : 'pieces'}`;
      $('.count').textContent = count;
      $('.fbtn span').textContent = active ? `(${active})` : '';
      $('.show', aside).textContent = `Show ${count}`;
      const cards = shown.map(card);
      if (cards.length >= 7) cards.splice(6, 0, $('#promo').innerHTML);   // after the sixth piece: fills the row at four, three and two across
      grid.innerHTML = shown.length ? cards.join('')
        : items.length ? '<p class="empty">Nothing matches those filters. <button type="button" class="clear">Clear filters</button></p>'
        : '<p class="empty">New pieces are on their way. <a href="index.html#visit">Visit the shop</a> to see what is in store.</p>';
    }

    chips.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      state.cat = b.dataset.k; state.type = 'all';
      history.replaceState(null, '', state.cat === 'all' ? location.pathname : '#' + state.cat); draw();
    });
    subs.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      state.type = b.dataset.s;
      history.replaceState(null, '', '#' + state.cat + (state.type === 'all' ? '' : '/' + slug(state.type))); draw();
    });
    aside.addEventListener('change', e => {
      const s = state.f[e.target.dataset.f]; e.target.checked ? s.add(e.target.value) : s.delete(e.target.value); draw();
    });
    document.addEventListener('click', e => {
      if (e.target.closest('.clear')) { facets.forEach(([k]) => state.f[k].clear()); draw(); }
      if (e.target.closest('.fbtn')) aside.showModal();
      if (e.target === aside || e.target.closest('.facets .x, .facets .show')) aside.close();
    });
    $('#sort').addEventListener('change', e => { state.sort = e.target.value; draw(); });
    // #accessories opens a category, #accessories/shoes one of its types; the menu bar's links change the hash on this page
    const fromHash = () => {
      const [h, t] = decodeURIComponent(location.hash.slice(1)).split('/');
      state.cat = catOf(h) ? h : 'all';
      state.type = (catOf(h) && items.flatMap(p => p.cat === catOf(h) ? p.types : []).find(x => slug(x) === t)) || 'all';
      draw();
    };
    addEventListener('hashchange', fromHash);
    fromHash();

    // The other departments, at the foot of the page
    const others = depts.filter(d => d !== dept && d.href);
    if (others.length) main.insertAdjacentHTML('beforeend', `<section class="more" aria-labelledby="more-h">
  <h2 id="more-h">Also in the shop</h2>
  <div class="mtiles">${others.map(d => `<a href="${d.href}"><span><img src="${esc(img(d.image, 640))}" alt="" loading="lazy" width="640" height="853"></span><b>${esc(d.name)}</b></a>`).join('')}</div>
</section>`);
  }).catch(e => {
    console.error(e);
    grid.innerHTML = `<p class="empty">The collection didn't load. Check your connection and <a href="">try again</a>.</p>`;
  });
})();
