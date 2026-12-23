// Shared by every page: photo URLs, the bag, the quick-view dialog, shop hours.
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
    <dl class="meta"></dl>
    <p class="note"></p>
    <fieldset><legend>Size <button type="button" class="sg-link" hidden>Size guide</button></legend><div class="opts"></div></fieldset>
    <button class="btn" value="add"></button>
    <small></small>
    <details><summary>Pickup and delivery</summary><p>Pick up from the shop in Mississauga, or have it delivered anywhere in Canada or the United States. Bridal and custom pieces are fitted in the shop.</p></details>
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
    : '<li style="display:block">Your bag is empty. Pick a piece from Women, Men\'s or Kids.</li>';
  $('.sum span:last-child', bagEl).textContent = money(bag.reduce((t, it) => t + it.price, 0));
}
bagEl.addEventListener('click', e => {
  if (e.target === bagEl || e.target.closest('.x')) bagEl.close();
  if (e.target.dataset.i) { bag.splice(+e.target.dataset.i, 1); drawBag(); }
});
document.addEventListener('click', e => { if (e.target.closest('.bagbtn')) bagEl.showModal(); });
drawBag();

/* Product dialog (quick view).
   p = {name, cat, price, was, img, note, sizes, code, fabric, pieces, colour, ask}; ask = priced in person, enquire on WhatsApp */
let current;
const priceHTML = p => p.ask ? esc(p.askTag || 'Price on request')
  : (p.was ? `<s>${money(p.was)}</s> ` : '') + `<b>${money(p.price)}</b>`;
function addToBag(p, size) {
  bag.push({ name: p.name, price: p.price, img: p.img, size });
  drawBag();
  bagEl.showModal();
}
const askWhatsApp = p => window.open(waLink(`Hello, I am interested in the ${p.name} (${p.code}). Could you send price and sizes?`), '_blank', 'noopener');
function openProduct(p) {
  current = p;
  $('img', pd).src = photo(p.img, 800, 1067);
  $('img', pd).alt = p.name;
  $('.cat', pd).textContent = p.cat;
  $('h2', pd).textContent = p.name;
  $('.price', pd).innerHTML = p.ask ? esc(p.askPrice || 'Price on request') : priceHTML(p);
  $('.meta', pd).innerHTML = [['Code', p.code], ['Fabric', p.fabric], ['Finish', p.material], ['Pieces', p.pieces], ['Colour', p.colour]]
    .filter(r => r[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  $('.note', pd).textContent = p.note;
  const sizes = p.sizes || ['S', 'M', 'L', 'XL'];
  $('.opts', pd).innerHTML = sizes.map((s, i) =>
    `<label><input type="radio" name="size" value="${esc(s)}"${i ? '' : ' checked'}><span>${esc(s)}</span></label>`).join('');
  $('fieldset', pd).hidden = !!p.ask;
  $('.sg-link', pd).hidden = !document.getElementById('sg');
  $('small', pd).textContent = p.ask
    ? (p.askNote || 'Bridal pieces are fitted and priced in person. Message us and we will send photos, sizes and a price.')
    : 'Larger sizes and custom orders can be arranged. Ask us on WhatsApp.';
  $('.btn', pd).textContent = p.ask ? 'Ask on WhatsApp' : 'Add to bag';
  pd.showModal();
}
pd.addEventListener('click', e => {
  if (e.target === pd) pd.close('x');
  if (e.target.closest('.sg-link')) document.getElementById('sg').showModal();
});
pd.addEventListener('close', () => {
  if (pd.returnValue !== 'add') return;
  pd.returnValue = '';
  if (current.ask) return void askWhatsApp(current);
  addToBag(current, new FormData($('form', pd)).get('size'));
});
const sg = document.getElementById('sg');
if (sg) sg.addEventListener('click', e => { if (e.target === sg || e.target.closest('.x')) sg.close(); });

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
