/* The page's boxes in the Site Editor (page custom-order):
     Request a Quote     quote { heading, body }      the heading and the line under it
     How It Works Steps  process [{ title, body }]    the numbered steps (a step's body follows its title) */
onContent((home, c) => {
  if (c.quote) { put($('.co-side h1'), c.quote.heading); put($('.co-side h1 + p'), c.quote.body); }
  const steps = (Array.isArray(c.process) ? c.process : []).filter(s => s && filled(s.title));
  if (steps.length) $('.co-side ol').innerHTML = steps.map(s => `<li>${esc(s.title.trim())}${filled(s.body) ? ' ' + esc(s.body.trim()) : ''}</li>`).join('');
});

// Custom order form. With LIVE.forms on it goes to the dashboard (photos to /api/site-upload, then
// /api/quote-request, which emails the shop and the customer); off, it opens WhatsApp with the message filled in.
const MAX_PHOTOS = 3;

// A phone photo is 3-12 MB: each is redrawn at most 2000px on its long side as a JPEG, which also drops
// hidden details such as where it was taken. Sent as chosen when the browser can't read it (HEIC on a computer).
async function compressPhoto(file) {
  if (!/^image\/(jpeg|png|webp|heic|heif|avif)$/i.test(file.type)) return file;
  try {
    const url = URL.createObjectURL(file);
    const im = await new Promise((ok, no) => { const el = new Image(); el.onload = () => ok(el); el.onerror = no; el.src = url; })
      .finally(() => URL.revokeObjectURL(url));
    const k = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(im.naturalWidth * k) || 1, height: Math.round(im.naturalHeight * k) || 1 });
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.85));
    return blob ? new File([blob], (file.name || 'photo').replace(/\.[^.]*$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
  } catch (e) { return file; }
}

(function customOrder() {
  const form = $('#co'), shots = $('#shots'), err = $('.err', form), note = $('#co-note'), send = $('button[type=submit]', form);
  const photos = [];   // [{ file, url }]
  note.textContent = LIVE.forms ? 'We reply by email or phone.' : 'This opens WhatsApp with your message ready to send.';

  // Arriving from a product page: "Start a custom order" names the piece.
  const piece = new URLSearchParams(location.search).get('piece');
  if (piece) form.message.value = `About the ${piece.slice(0, 120)}: `;

  const drawShots = () => {
    shots.innerHTML = photos.map((p, i) => `<div class="shot"><img src="${p.url}" alt="Photo ${i + 1}"><button type="button" data-rm="${i}">Remove</button></div>`).join('')
      + (photos.length < MAX_PHOTOS ? `<label class="shot"><input type="file" accept="image/*" multiple><span><b aria-hidden="true">+</b>Add a photo</span></label>` : '');
  };
  shots.addEventListener('change', e => {
    for (const file of [...e.target.files].slice(0, MAX_PHOTOS - photos.length)) {
      if (file.size > 8e6 && !/^image\/(jpeg|png|webp)$/i.test(file.type)) { err.textContent = `${file.name} is over 8 MB. Try a smaller photo.`; err.hidden = false; continue; }
      photos.push({ file, url: URL.createObjectURL(file) });
    }
    drawShots();
  });
  shots.addEventListener('click', e => {
    const b = e.target.closest('[data-rm]'); if (!b) return;
    URL.revokeObjectURL(photos[+b.dataset.rm].url);
    photos.splice(+b.dataset.rm, 1); drawShots();
  });
  drawShots();

  const fail = text => { err.textContent = text; err.hidden = false; send.disabled = false; send.textContent = 'Send'; };
  const done = (title, text) => {
    form.outerHTML = `<div class="done" role="status"><h2>${title}</h2><p>${text}</p><p><a class="btn line" href="index.html">Back to the shop</a></p></div>`;
  };

  form.addEventListener('input', () => { err.hidden = true; });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    for (const k of ['name', 'phone', 'email', 'message']) d[k] = String(d[k] || '').trim();
    const bad = [!d.name && 'your name', !d.phone && 'a phone number', !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email) && 'an email address', !d.message && 'what you would like made'].filter(Boolean);
    if (bad.length) return fail(`Please add ${bad.length > 1 ? bad.slice(0, -1).join(', ') + ' and ' + bad.at(-1) : bad[0]}.`);

    if (!LIVE.forms) {
      window.open(waLink(`Hello, I'd like a custom order.\n\n${d.message}\n\nName: ${d.name}\nPhone: ${d.phone}\nEmail: ${d.email}`
        + (photos.length ? `\n\nI have ${photos.length} photo${photos.length > 1 ? 's' : ''} to send.` : '')), '_blank', 'noopener');
      return done('Over to WhatsApp', `Your message is ready in WhatsApp. Press send there${photos.length ? `, then attach your ${photos.length > 1 ? 'photos' : 'photo'} to the chat` : ''}.`);
    }

    send.disabled = true; send.textContent = 'Sending…';
    try {
      let urls = [];
      if (photos.length) {
        send.textContent = 'Sending photos…';
        const body = new FormData();
        for (const p of photos) { const f = await compressPhoto(p.file); body.append('files', f, f.name); }
        const r = await fetch(DASH + '/api/site-upload', { method: 'POST', body });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) return fail(r.status === 413 ? 'Those photos are too large. Try smaller ones.' : r.status === 429 ? 'Too many tries. Please wait a minute.' : 'The photos didn\'t send. Try again, or remove them.');
        urls = j.urls || [];
      }
      const r = await dashPost('/api/quote-request', { name: d.name, phone: d.phone, email: d.email, message: d.message, project_type: 'Custom order', photos: urls, website: d.website });
      if (!r.ok) return fail(r.status === 429 ? 'Too many tries. Please wait a minute and try again.' : r.status === 400 ? 'Please check your details and try again.' : 'That didn\'t send. Please try again, or call us on 905-821-9886.');
      done('Sent', `Thank you. We have your request and will be in touch at ${esc(d.email)}.`);
    } catch (e2) {
      console.error(e2);
      fail('We couldn\'t reach the shop. Check your connection and try again.');
    }
  });
})();
