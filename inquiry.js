/* The page's box in the Site Editor (page inquiry): Request a Quote, quote { heading, body }, the heading and the line
   under it, while the page is about one piece (with no piece named it says "Ask us about a piece"). */
onContent((home, c) => {
  if (!c.quote) return;
  if (!$('#main').classList.contains('solo')) put($('.iq-form h1'), c.quote.heading);
  put($('.iq-form > p'), c.quote.body);
});

// Inquiry page: inquiry.html?id=<product id>. With LIVE.forms on, it goes to the dashboard (/api/contact-lead,
// source 'inquiry') with the piece and a link to it, and shows under Orders > Messages there.
// Off, it opens WhatsApp with the same details filled in.
(function inquiry() {
  const main = $('#main'), form = $('#iq'), err = $('.err', form), send = $('button[type=submit]', form);
  const id = new URLSearchParams(location.search).get('id');
  let piece = null;   // { name, link }

  const fail = text => { err.textContent = text; err.hidden = false; send.disabled = false; send.textContent = 'Send'; };
  const solo = () => {
    main.classList.add('solo');
    $('h1', main).textContent = 'Ask us about a piece';
    $('#iq-msg').required = true;
    $('label[for=iq-msg]').textContent = 'Which piece, and what would you like to know?';
  };

  if (!id) solo();
  else catalog().then(({ items }) => {
    const p = items.find(p => p.id === id);
    if (!p) return solo();
    const code = p.code ? ` (${p.code})` : '';
    piece = { name: p.name + code, link: location.origin + location.pathname.replace(/[^/]*$/, '') + p.href };
    document.title = `Ask about the ${p.name} | Miss Fashion Boutique`;
    $('.iq-piece').innerHTML = `<a class="ph" href="${p.href}"><img src="${esc(img(p.images[0], 700))}" alt="${esc(p.name)}" width="700" height="933"></a>
      <div class="tag"><b>${esc(p.name)}</b><small>${[p.code, p.soldOut ? 'Sold out' : p.price == null ? 'Price on request' : money(p.price)].filter(Boolean).map(esc).join(' · ')}</small><a href="${p.href}">View the piece</a></div>`;
  }).catch(e => { console.error(e); solo(); });

  form.addEventListener('input', () => { err.hidden = true; });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    for (const k of ['name', 'phone', 'email', 'message']) d[k] = String(d[k] || '').trim();
    const bad = [!d.name && 'your name', !d.phone && 'a phone number', !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email) && 'an email address',
      !piece && !d.message && 'which piece you mean'].filter(Boolean);
    if (bad.length) return fail(`Please add ${bad.length > 1 ? bad.slice(0, -1).join(', ') + ' and ' + bad.at(-1) : bad[0]}.`);
    const done = text => { form.outerHTML = `<div class="done" role="status"><h2>Sent</h2><p>${text}</p><p><a class="btn line" href="${piece ? esc(piece.link) : 'index.html'}">${piece ? 'Back to the piece' : 'Back to the shop'}</a></p></div>`; };

    if (!LIVE.forms) {
      window.open(waLink(`Hello, I'd like to ask about ${piece ? `the ${piece.name}.\n${piece.link}` : 'a piece.'}${d.message ? `\n\n${d.message}` : ''}\n\nName: ${d.name}\nPhone: ${d.phone}\nEmail: ${d.email}`), '_blank', 'noopener');
      return done('Your message is ready in WhatsApp. Press send there and we will get back to you.');
    }
    send.disabled = true; send.textContent = 'Sending…';
    try {
      const r = await dashPost('/api/contact-lead', { name: d.name, phone: d.phone, email: d.email, website: d.website,
        details: { source: 'inquiry', ...(piece ? { piece: piece.name, link: piece.link } : {}), ...(d.message ? { message: d.message } : {}) } });
      if (!r.ok) return fail(r.status === 429 ? 'Too many tries. Please wait a minute and try again.' : r.status === 400 ? 'Please check your details and try again.' : 'That didn\'t send. Please try again, or call us on 905-821-9886.');
      done(`Thank you. We will be in touch at ${esc(d.email)} or ${esc(d.phone)}.`);
    } catch (e2) {
      console.error(e2);
      fail('We couldn\'t reach the shop. Check your connection and try again.');
    }
  });
})();
