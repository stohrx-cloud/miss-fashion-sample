// Checkout (LIVE.checkout): pickup paid online or in the shop, or shipped by Canada Post.
// Prices, stock and shipping are all worked out again by the dashboard (/api/checkout); this page only asks.
const SHOP = 'miss-fashion';
const CHECKOUT_ID = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()).replace(/-/g, '');

(function checkout() {
  const main = $('#main');
  const off = (title, text) => {
    main.innerHTML = `<section class="ck-off wrap"><h1>${title}</h1><p>${text}</p>
      <a class="btn" href="${$('#bag .wa-alt').href}" target="_blank" rel="noopener">Order on WhatsApp</a></section>`;
  };
  if (!LIVE.checkout) return off('Checkout opens soon', 'For now, send your bag to us on WhatsApp and we will confirm sizes, delivery and payment.');
  if (!bag.length) {
    main.innerHTML = `<section class="ck-off wrap"><h1>Your bag is empty</h1><p>Add a piece or two, then come back here.</p><a class="btn" href="index.html">Back to the shop</a></section>`;
    return;
  }

  const items = bag.map(it => ({ productId: it.id, qty: it.qty, ...(it.size ? { size: it.size } : {}) }));
  const subtotal = bag.reduce((t, it) => t + it.price * it.qty, 0);
  main.className = 'ck';
  main.innerHTML = `<div class="ck-main"><h1>Checkout</h1>
<form id="ck" class="form" novalidate>
  <fieldset class="step"><legend>How would you like it?</legend>
    <div class="choice">
      <label><input type="radio" name="how" value="pickup" checked><b>Pick up in the shop</b><small class="pick-at">Unit 15, 2275 Britannia Road West, Mississauga</small></label>
      <label><input type="radio" name="how" value="ship" disabled><b>Ship with Canada Post</b><small class="ship-why">Checking…</small></label>
    </div>
    <div class="choice pay">
      <label><input type="radio" name="pay" value="online" checked><b>Pay online now</b><small>By card, Apple Pay or Google Pay</small></label>
      <label><input type="radio" name="pay" value="in_shop"><b>Pay in the shop</b><small>When you collect it</small></label>
    </div>
  </fieldset>
  <fieldset class="step ship" disabled><legend>Where to <small class="ship-note">Only for shipping</small></legend>
    <p class="field"><label for="a-name">Name on the parcel</label><input id="a-name" name="aname" autocomplete="name" maxlength="100"></p>
    <p class="field"><label for="a-line1">Address</label><input id="a-line1" name="line1" autocomplete="address-line1" maxlength="100"></p>
    <p class="field"><label for="a-line2">Apartment or unit <small>Optional</small></label><input id="a-line2" name="line2" autocomplete="address-line2" maxlength="100"></p>
    <div class="three">
      <p class="field"><label for="a-city">City</label><input id="a-city" name="city" autocomplete="address-level2" maxlength="60"></p>
      <p class="field"><label for="a-prov">Province or state</label><input id="a-prov" name="province" autocomplete="address-level1" maxlength="2" placeholder="ON"></p>
      <p class="field"><label for="a-post">Postal code</label><input id="a-post" name="postalCode" autocomplete="postal-code" maxlength="10"></p>
    </div>
    <p class="field"><label for="a-country">Country</label><select id="a-country" name="country" autocomplete="country"><option value="CA">Canada</option><option value="US">United States</option></select></p>
    <button class="btn line" type="button" id="quote">Show shipping prices</button>
    <div class="rates" id="rates"><p class="rates-hint">Prices show here once the address is in.</p></div>
  </fieldset>
  <fieldset class="step"><legend>Your details</legend>
    <div class="two">
      <p class="field"><label for="c-first">First name</label><input id="c-first" name="firstName" autocomplete="given-name" maxlength="60" required></p>
      <p class="field"><label for="c-last">Last name</label><input id="c-last" name="lastName" autocomplete="family-name" maxlength="60" required></p>
    </div>
    <div class="two">
      <p class="field"><label for="c-email">Email</label><input id="c-email" name="email" type="email" autocomplete="email" maxlength="200" required></p>
      <p class="field"><label for="c-phone">Phone</label><input id="c-phone" name="phone" type="tel" autocomplete="tel" maxlength="30" required></p>
    </div>
  </fieldset>
  <p class="err" role="alert" hidden></p>
  <button class="btn wide" type="submit" id="go">Pay ${money(subtotal)}</button>
</form></div>
<aside class="ck-sum paper" aria-labelledby="sum-h"><div><h2 id="sum-h">Your bag</h2>
  <ul>${bag.map(it => `<li><img src="${esc(img(it.img, 160))}" alt="" width="160" height="213"><div>${esc(it.name)}<small>${[it.size && `Size ${esc(it.size)}`, it.qty > 1 && `${it.qty} pieces`].filter(Boolean).join(', ')}</small></div><span>${money(it.price * it.qty)}</span></li>`).join('')}</ul>
  <dl><div><dt>Subtotal</dt><dd>${money(subtotal)}</dd></div><div class="ship-row"><dt>Shipping</dt><dd></dd></div><div><dt>Total</dt><dd class="total">${money(subtotal)}</dd></div></dl>
  <p class="terms-note">Online orders are final sale: no refunds or exchanges. See our <a href="terms.html">terms</a>.</p>
</div></aside>`;

  const form = $('#ck'), err = $('.err', form), go = $('#go'), rates = $('#rates');
  let shipCents = 0;
  const HINT = rates.innerHTML;
  const fail = text => { err.textContent = text; err.hidden = false; go.disabled = false; draw(); };
  const how = () => form.how.value, pay = () => form.pay.value;
  function draw() {
    const ship = how() === 'ship';
    // Nothing appears or disappears here (that would push the page about): what doesn't apply is greyed out.
    $('.step.ship').disabled = !ship;
    form.pay[1].disabled = ship;
    if (ship) form.pay[0].checked = true;
    $('.ship-row dd').textContent = !ship ? 'Pickup, free' : form.rate ? money(shipCents / 100) : 'Not chosen yet';
    const total = subtotal + (ship ? shipCents / 100 : 0);
    $('.total').textContent = money(total);
    go.textContent = !ship && pay() === 'in_shop' ? 'Place order' : `Pay ${money(total)}`;
  }
  form.addEventListener('change', e => {
    err.hidden = true;
    if (e.target.name === 'rate') shipCents = +e.target.dataset.cents;
    if (e.target.closest('.step.ship') && e.target.name !== 'rate') { rates.innerHTML = HINT; shipCents = 0; }
    draw();
  });

  // Whether this bag can ship at all (every piece needs its parcel size in the dashboard), and where pickup is.
  const SHIP_WHY = { store_pickup_only: 'Pickup only for now', pickup_only_items: 'Some pieces are pickup only', not_available: 'Not available yet' };
  dashPost('/api/shipping/quote', { tenantSlug: SHOP, items }).then(r => {
    const d = r.data;
    if (d.pickupAddress) $('.pick-at').textContent = d.pickupAddress;
    if (r.ok && d.canShip) { form.how[1].disabled = false; $('.ship-why').textContent = 'Canada and the US'; }
    else $('.ship-why').textContent = SHIP_WHY[d.reason] || 'Not available right now';
  }).catch(() => { $('.ship-why').textContent = 'Not available right now'; });

  const address = () => {
    const f = form.elements;
    return { name: f.aname.value.trim(), line1: f.line1.value.trim(), line2: f.line2.value.trim(), city: f.city.value.trim(),
      province: f.province.value.trim().toUpperCase(), postalCode: f.postalCode.value.trim(), country: f.country.value, phone: f.phone.value.trim() };
  };
  $('#quote').addEventListener('click', async () => {
    const a = address();
    if (!a.name || !a.line1 || !a.city || a.province.length !== 2 || !a.postalCode) return fail('Please fill in the whole address, with the two-letter province or state.');
    rates.innerHTML = '<p>Getting prices…</p>';
    const r = await dashPost('/api/shipping/quote', { tenantSlug: SHOP, items, address: a }).catch(() => ({ ok: false, data: {} }));
    const opts = r.data.options || [];
    if (!r.ok || !opts.length) { rates.innerHTML = HINT; return fail(r.data.reason === 'invalid_address' ? 'Please check the address.' : 'Canada Post has no prices for this address. Try pickup.'); }
    rates.innerHTML = opts.map((o, i) => `<label><span><input type="radio" name="rate" value="${esc(o.code)}" data-cents="${o.cents}"${i ? '' : ' checked'}>${esc(o.name)}${o.days ? `, about ${o.days} business day${o.days > 1 ? 's' : ''}` : ''}</span><b>${o.cents ? money(o.cents / 100) : 'Free'}</b></label>`).join('');
    shipCents = opts[0].cents; draw();
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = form.elements, ship = how() === 'ship';
    const contact = { firstName: f.firstName.value.trim(), lastName: f.lastName.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim() };
    if (!contact.firstName || !contact.lastName || !contact.phone || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) return fail('Please add your name, email and phone number.');
    if (ship && !form.rate) return fail('Choose a shipping option first.');
    go.disabled = true; go.textContent = 'One moment…';
    const body = { tenantSlug: SHOP, items, contact, checkoutId: CHECKOUT_ID, fulfillment: ship ? 'ship' : 'pickup',
      ...(ship ? { address: address(), serviceCode: form.rate.value } : pay() === 'in_shop' ? { pay: 'in_shop' } : {}) };
    try {
      const r = await dashPost('/api/checkout', body);
      // Paying in the shop: the order is placed from the link the dashboard emails them (order-success.html?confirm=).
      if (r.ok && r.data.confirmSent) return location.assign('order-success.html?pay=check');
      if (r.ok && r.data.url) return location.assign(r.data.url);   // Stripe's page; it comes back to order-success.html
      if (r.data.reason === 'rate_changed') rates.innerHTML = HINT;
      fail(r.data.error || 'Checkout didn\'t go through. Please try again, or call us on 905-821-9886.');
    } catch (e2) {
      console.error(e2);
      fail('We couldn\'t reach the shop. Check your connection and try again.');
    }
  });
  draw();
})();
