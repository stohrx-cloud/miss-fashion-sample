// Shared by all three pages: photo URLs, the bag, the product dialog, shop hours.
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = n => '$' + n.toLocaleString('en-CA');
const WHATSAPP = '16477816969';
// A number is a Pexels photo id, a string is one of the shop's own photos in img/.
const photo = (img, w, h) => typeof img === 'string' ? 'img/' + img
  : `https://images.pexels.com/photos/${img}/pexels-photo-${img}.jpeg?auto=compress&cs=tinysrgb&w=${w}&h=${h}&fit=crop`;
const waLink = text => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

document.body.insertAdjacentHTML('beforeend', `
<dialog id="pd" aria-labelledby="pd-name">
  <img alt="">
  <form class="info" method="dialog">
    <button class="x" value="x" aria-label="Close">&times;</button>
    <p class="cat"></p>
    <h2 id="pd-name"></h2>
    <p class="price"></p>
    <p class="note"></p>
    <fieldset><legend>Size</legend></fieldset>
    <small></small>
    <button class="btn" value="add"></button>
  </form>
</dialog>
<dialog id="bag" aria-labelledby="bag-h">
  <button class="x" aria-label="Close bag">&times;</button>
  <h2 id="bag-h">Your bag</h2>
  <ul></ul>
  <div class="foot">
    <p class="sum"><span>Subtotal</span><span></span></p>
    <button class="btn" disabled>Checkout</button>
    <small>Checkout is switched off in this sample. Prices and pieces shown are placeholders.</small>
  </div>
</dialog>`);

/* Sticky offsets follow the real nav height (it wraps to two rows on phones). */
const setNavH = () => document.documentElement.style.setProperty('--navh', $('.nav').offsetHeight + 'px');
setNavH(); addEventListener('resize', setNavH);

/* Bag */
let bag = [];
try { bag = JSON.parse(localStorage.getItem('mf-bag')) || []; } catch (e) {}
const bagEl = $('#bag'), pd = $('#pd');
function drawBag() {
  try { localStorage.setItem('mf-bag', JSON.stringify(bag)); } catch (e) {}
  document.querySelectorAll('.bagbtn').forEach(b => b.textContent = `Bag (${bag.length})`);
  $('ul', bagEl).innerHTML = bag.length ? bag.map((it, i) => `<li>
      <img src="${esc(photo(it.img, 160, 208))}" alt="">
      <span>${esc(it.name)}<br><small>Size ${esc(it.size)}</small><br><button data-i="${i}">Remove</button></span>
      <span>${money(it.price)}</span></li>`).join('')
    : '<li style="display:block">Your bag is empty. Pick a piece from Women, the Men\'s Studio or Kids.</li>';
  $('.sum span:last-child', bagEl).textContent = money(bag.reduce((t, it) => t + it.price, 0));
}
bagEl.addEventListener('click', e => {
  if (e.target === bagEl || e.target.closest('.x')) bagEl.close();
  if (e.target.dataset.i) { bag.splice(+e.target.dataset.i, 1); drawBag(); }
});
document.addEventListener('click', e => { if (e.target.closest('.bagbtn')) bagEl.showModal(); });
drawBag();

/* Product dialog. p = {name, cat, price, img, note, sizes, ask} ; ask = priced in person, enquire on WhatsApp */
let current;
function openProduct(p) {
  current = p;
  $('img', pd).src = photo(p.img, 800, 1067);
  $('img', pd).alt = p.name;
  $('.cat', pd).textContent = p.cat;
  $('h2', pd).textContent = p.name;
  $('.price', pd).textContent = p.ask ? (p.askPrice || 'Price on request') : money(p.price);
  $('.note', pd).textContent = p.note;
  const sizes = p.sizes || ['S', 'M', 'L', 'XL'];
  $('fieldset', pd).innerHTML = '<legend>Size</legend>' + sizes.map((s, i) =>
    `<label><input type="radio" name="size" value="${esc(s)}"${i ? '' : ' checked'}><span>${esc(s)}</span></label>`).join('');
  $('fieldset', pd).hidden = !!p.ask;
  $('small', pd).textContent = p.ask
    ? (p.askNote || 'Bridal pieces are fitted and priced in person. Message us and we will send photos, sizes and a price.')
    : 'Larger sizes and custom orders can be arranged. Ask us on WhatsApp.';
  $('.btn', pd).textContent = p.ask ? 'Ask on WhatsApp' : 'Add to bag';
  pd.showModal();
}
pd.addEventListener('click', e => { if (e.target === pd) pd.close('x'); });
pd.addEventListener('close', () => {
  if (pd.returnValue !== 'add') return;
  pd.returnValue = '';
  if (current.ask) return void window.open(waLink(`Hello, I am interested in the ${current.name}. Could you send price and sizes?`), '_blank', 'noopener');
  bag.push({ name: current.name, price: current.price, img: current.img, size: new FormData($('form', pd)).get('size') });
  drawBag();
  bagEl.showModal();
});
const cardHTML = (p, i) => `<button class="card" data-i="${i}" aria-haspopup="dialog">
  <span class="ph"><img src="${esc(photo(p.img, 600, 800))}" alt="${esc(p.name)}" loading="lazy" width="600" height="800"></span>
  <span class="nm"><span>${esc(p.name)}</span><span>${p.ask ? (p.askTag || 'On request') : money(p.price)}</span></span>
  <span class="cat">${esc(p.cat)}</span></button>`;

/* Shop hours, as [open, close] in 24h Toronto time, Sunday first. null = closed. */
const HOURS = [[12, 20], null, [12, 20], [12, 20], [12, 20], [14, 20], [12, 20]];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const clock = h => (h % 12 || 12) + (h < 12 ? ' am' : ' pm');
function hoursStatus(day, hour) {
  const t = HOURS[day];
  if (t && hour >= t[0] && hour < t[1]) return `Open now, until ${clock(t[1])}`;
  if (t && hour < t[0]) return `Closed, opens today at ${clock(t[0])}`;
  for (let i = 1; i <= 7; i++) {
    const d = (day + i) % 7;
    if (HOURS[d]) return `Closed, opens ${DAYS[d]} at ${clock(HOURS[d][0])}`;
  }
}
const statusEl = $('#open-status');
if (statusEl) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
  const get = t => parts.find(p => p.type === t).value;
  statusEl.textContent = hoursStatus(DAYS.indexOf(get('weekday')), +get('hour'));
}
// Self-check: open any page with #selftest and look at the console.
if (location.hash === '#selftest') {
  console.assert(hoursStatus(2, 13) === 'Open now, until 8 pm', 'Tue 1 pm');
  console.assert(hoursStatus(5, 13) === 'Closed, opens today at 2 pm', 'Fri 1 pm');
  console.assert(hoursStatus(0, 21) === 'Closed, opens Tue at 12 pm', 'Sun night skips Monday');
  console.assert(hoursStatus(1, 15) === 'Closed, opens Tue at 12 pm', 'Monday');
  console.log('selftest done');
}
