// TEMPORARY: a floating theme picker so the shop can compare the ten themes.
// To remove it: delete this file and the scheme.js <script> line in each page's <head>,
// then copy the chosen theme's colours onto :root in site.css.
// The themes themselves live in site.css ([data-scheme=...]).
(() => {
  // One colour each, then (after the divider) the five built from the logo's black, white and pink.
  const SCHEMES = ['blush', 'lilac', 'mint', 'peach', 'sky', 'noir', 'classic', 'fuchsia', 'champagne', 'plum'];
  const root = document.documentElement;
  let now = 'blush';
  try { now = localStorage.getItem('mf-scheme') || now; } catch (e) {}
  // A link can open a theme directly: index.html?theme=noir
  const asked = new URLSearchParams(location.search).get('theme');
  if (SCHEMES.includes(asked)) { now = asked; try { localStorage.setItem('mf-scheme', now); } catch (e) {} }
  if (!SCHEMES.includes(now)) now = 'blush';
  root.dataset.scheme = now;   // set before the page paints, so there is no flash of pink

  addEventListener('DOMContentLoaded', () => {
    const name = s => s[0].toUpperCase() + s.slice(1);
    document.head.insertAdjacentHTML('beforeend', `<style>
.schemes{position:fixed;right:.25rem;top:50%;transform:translateY(-50%);z-index:30;display:flex;flex-direction:column;align-items:center;gap:.42rem;background:#fff;color:#000;border:1px solid #000;border-radius:1.3rem;padding:.55rem .35rem .5rem;font:600 .6rem/1 var(--sans)}
.schemes b{width:2rem;text-align:center;white-space:nowrap;overflow:visible;display:flex;justify-content:center}
.schemes hr{width:1.1rem;border:0;border-top:1px solid rgba(0,0,0,.35);margin:.05rem 0}
.schemes button{width:1.35rem;height:1.35rem;border-radius:50%;background:linear-gradient(135deg,var(--bg) 50%,var(--deep) 50%);border:1px solid rgba(0,0,0,.3)}
.schemes button:hover{transform:scale(1.12)}
.schemes button[aria-pressed=true]{box-shadow:0 0 0 2px #fff,0 0 0 4px #000}
.schemes .tog{display:none}
@media (max-width:820px){.schemes{top:auto;bottom:.7rem;right:.6rem;transform:none;flex-direction:column-reverse;box-shadow:0 2px 10px rgba(0,0,0,.25)}.schemes .tog{display:block}.schemes:not(.open){padding:.3rem}.schemes:not(.open)>:not(.tog){display:none}}
@media print{.schemes{display:none}}
</style>`);
    // On the right edge, half way up: clear of the menu bar and of the labels along the bottom of the photos.
    // On phones it folds down to one dot (the current theme) in the bottom corner; tap it to open the list.
    document.body.insertAdjacentHTML('beforeend', `<div class="schemes" role="group" aria-label="Theme">
  <button type="button" class="tog" aria-label="Show or hide the themes" aria-expanded="false"></button>
  ${SCHEMES.map((s, i) => `${i === 5 ? '<hr>' : ''}<button type="button" data-scheme="${s}" title="${name(s)}" aria-label="${name(s)}"></button>`).join('')}
  <b></b>
</div>`);
    const box = document.querySelector('.schemes');
    const draw = () => {
      box.querySelector('b').textContent = name(now);
      box.querySelector('.tog').dataset.scheme = now;
      box.querySelectorAll('button:not(.tog)').forEach(b => b.setAttribute('aria-pressed', b.dataset.scheme === now));
    };
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('tog')) return void b.setAttribute('aria-expanded', box.classList.toggle('open'));
      now = b.dataset.scheme;
      root.dataset.scheme = now;
      try { localStorage.setItem('mf-scheme', now); } catch (e) {}
      draw();
    });
    draw();
  });
})();
