// Product page: product.html?id=<the product's id in the dashboard>. Every product added in the dashboard has one.
const SIZE_GUIDES = {
  women: { head: ['Size', 'Chest', 'Kameez length'], rows: [['S', '36 in', '40 in'], ['M', '38 in', '41 in'], ['L', '40 in', '42 in'], ['XL', '43 in', '43 in']],
    note: 'Abaya sizes 52 to 58 are the length from shoulder to hem, in inches. Shoes are women\'s sizes 5 to 10.' },
  mens: { head: ['Size', 'Chest', 'Kurta length'], rows: [['S', '38 in', '40 in'], ['M', '40 in', '41 in'], ['L', '43 in', '42 in'], ['XL', '46 in', '43 in']],
    note: 'Shoes are men\'s sizes 7 to 12.' },
  kids: { head: ['Size', 'Age', 'Chest'], rows: [['14 to 18', '1 to 3 yrs', '22 to 24 in'], ['20 to 24', '4 to 6 yrs', '25 to 27 in'], ['26 to 30', '7 to 10 yrs', '28 to 30 in'], ['32 to 36', '11 to 14 yrs', '31 to 34 in']],
    note: 'Kids\' sizes are the kameez length in inches.' },
};

(function product() {
  const main = $('#main'), id = new URLSearchParams(location.search).get('id');
  catalog().then(({ items }) => {
    const p = items.find(p => p.id === id);
    if (!p) {
      document.title = 'Not found | Miss Fashion Boutique';
      main.innerHTML = `<section class="gone wrap"><h1>This piece is no longer listed</h1>
        <p>It may have sold, or moved. <a href="index.html">Back to the shop</a> or ask us on <a href="${waLink()}" target="_blank" rel="noopener">WhatsApp</a>.</p></section>`;
      return;
    }
    const d = p.dept, guide = SIZE_GUIDES[d.key];
    // The description as typed in the dashboard: "Fabric: Net" lines become details, the rest paragraphs
    const lines = p.desc.split(/\n+/).map(s => s.trim()).filter(Boolean);
    const facts = lines.filter(l => /^[A-Z][\w ]{1,20}:\s/.test(l)).map(l => l.split(/:\s(.*)/s));
    const prose = lines.filter(l => !/^[A-Z][\w ]{1,20}:\s/.test(l));
    if (p.colours.length) facts.unshift(['Colour', p.colours.join(', ')]);
    if (p.code) facts.push(['Code', p.code]);
    const crumbs = [['index.html', 'Home'], [d.href, d.name], p.cat && [`${d.href}#${p.cat.key}`, p.cat.label]].filter(Boolean);

    document.title = `${p.name} | Miss Fashion Boutique`;
    $('meta[name=description]').content = (prose[0] || `${p.name} from Miss Fashion Boutique, Mississauga.`).slice(0, 160);
    $('link[rel=canonical]').href = location.origin + location.pathname + '?id=' + p.id;
    document.head.insertAdjacentHTML('beforeend', `<meta property="og:title" content="${esc(p.name)}"><meta property="og:image" content="${esc(img(p.images[0], 1200))}">`);
    const ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: p.name, image: p.images.map(u => img(u, 1200)),
      description: prose.join(' '), sku: p.code || undefined, brand: { '@type': 'Brand', name: 'Miss Fashion Boutique' },
      ...(p.price != null && { offers: { '@type': 'Offer', price: p.price, priceCurrency: 'CAD', availability: 'https://schema.org/' + (p.soldOut ? 'OutOfStock' : 'InStock') } }) });
    document.head.append(ld);

    const sizes = p.allSizes.length > 1;   // one size (One size, Unstitched) goes straight in the bag
    main.innerHTML = `<article class="pd">
  <div class="gal" aria-label="Photos">
    ${p.images.map((u, i) => `<figure><img src="${esc(img(u, 1100))}" alt="${i ? '' : esc(p.name)}" width="1100" height="1467"${i ? ' loading="lazy"' : ' fetchpriority="high"'}></figure>`).join('')}
  </div>
  <div class="buy">
    <nav class="crumbs" aria-label="Breadcrumb">${crumbs.map(([h, t], i) => i < crumbs.length - 1 ? `<a href="${h}">${esc(t)}</a>` : `<a href="${h}" aria-current="page">${esc(t)}</a>`).join('<span aria-hidden="true">/</span>')}</nav>
    <h1>${esc(p.name)}</h1>
    <p class="price">${priceHTML(p)}${p.was ? ` <span class="badge sale">${Math.round((1 - p.price / p.was) * 100)}% off</span>` : ''}</p>
    <form class="pick">
      ${sizes && p.price != null ? `<fieldset><legend>Size${guide ? ' <button type="button" class="sg-link">Size guide</button>' : ''}</legend><div class="opts">${p.allSizes.map((s, i) => {
        const out = !p.sizes.includes(s);
        return `<label${out ? ' class="out"' : ''}><input type="radio" name="size" value="${esc(s)}" required${out ? ' disabled' : ''}><span>${esc(s)}</span></label>`;
      }).join('')}</div></fieldset>` : ''}
      ${p.soldOut ? `<a class="btn wide line" href="${waLink(`Hello, will the ${p.name}${p.code ? ` (${p.code})` : ''} be back in stock?`)}" target="_blank" rel="noopener">Sold out. Ask about a restock</a>`
        : p.price == null ? `<button class="btn wide" type="button" data-ask>Ask for price on WhatsApp</button>`
        : `<button class="btn wide">Add to bag</button>`}
      <p class="err" role="alert" hidden>Pick a size first.</p>
    </form>
    <ul class="perks">
      <li>Pick up in Mississauga, or delivery across Canada and the US</li>
      <li>${p.price == null ? 'Fitted and priced in the shop' : `Other sizes made to order. <a href="${waLink(`Hello, can the ${p.name}${p.code ? ` (${p.code})` : ''} be made in my size?`)}" target="_blank" rel="noopener">Ask us</a>`}</li>
    </ul>
    ${prose.length ? `<div class="about">${prose.map(t => `<p>${esc(t)}</p>`).join('')}</div>` : ''}
    ${facts.length ? `<dl class="facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
  </div>
</article>
${guide && sizes ? `<dialog id="sg" aria-labelledby="sg-h"><button class="x" aria-label="Close size guide">&times;</button><h2 id="sg-h">Size guide</h2>
  <table><thead><tr>${guide.head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${guide.rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>
  <p>${guide.note} We can take your measurements in the shop.</p></dialog>` : ''}`;

    // More from the same category (or department), then the rest of the department
    const near = items.filter(q => q !== p && q.dept === d).sort((a, b) => (b.cat === p.cat) - (a.cat === p.cat)).slice(0, 4);
    if (near.length) main.insertAdjacentHTML('beforeend', `<section class="near wrap" aria-labelledby="near-h">
  <div class="near-h"><h2 id="near-h">More ${esc((p.cat ? p.cat.label : d.name).toLowerCase())}</h2><a href="${p.cat ? `${d.href}#${p.cat.key}` : d.href}">See all</a></div>
  <div class="grid">${near.map(card).join('')}</div></section>`);

    const form = $('.pick'), err = $('.err');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const size = sizes ? new FormData(form).get('size') : (p.allSizes[0] || '');
      if (sizes && !size) return void (err.hidden = false);
      addToBag(p, size);
    });
    form.addEventListener('change', () => { err.hidden = true; });
    form.addEventListener('invalid', e => { e.preventDefault(); err.hidden = false; }, true);
    const ask = $('[data-ask]'); if (ask) ask.addEventListener('click', () => askWhatsApp(p));
    const sg = $('#sg'), sgLink = $('.sg-link');
    if (sg && sgLink) {
      sgLink.addEventListener('click', () => sg.showModal());
      sg.addEventListener('click', e => { if (e.target === sg || e.target.closest('.x')) sg.close(); });
    }
  }).catch(e => {
    console.error(e);
    main.innerHTML = `<section class="gone wrap"><h1>This page didn't load</h1><p>Check your connection and <a href="">try again</a>.</p></section>`;
  });
})();
