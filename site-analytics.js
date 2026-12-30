/* stohrx-tracker miss-fashion : generated from stohrx-dashboard/site-tracker. Do not edit here. */
(function () {
var SETTINGS = {
  tenant: "miss-fashion",
  prefix: "mf",
  global: "mfAnalytics",
  trackGlobal: null,
  base: 'https://app.stohrx.ca',
  visit: false,
  previewGuard: true,
  previewParam: false,
  memOptOut: true,
  prerender: false,
  catalog: false,
  singlePage: false,
  crawler: /bot(?:[\/;)\-]|$)|crawl|spider|slurp|scrap|fetcher|preview|google-inspectiontool|googleother|mediapartners-google|apis-google|google-read-aloud|google-safety|google-site-verification|googleproducer|google favicon|duplexweb-google|google-cloudvertexbot|google page speed|chrome-lighthouse|headlesschrome|phantomjs|facebookexternalhit|facebookcatalog|meta-external|whatsapp\/|slackbot|telegrambot|chatgpt-user|claude-user|perplexity-user|ia_archiver|archive\.org|yeti\/|embedly|iframely|vkshare|ahrefssiteaudit|screaming frog|pingdom|statuscake|site24x7|gtmetrix|ptst\/|datadogsynthetics|curl\/|wget\/|python-requests|python-urllib|go-http-client|node-fetch|axios\/|okhttp|java\/|libwww|httpclient/i,
};
/* global SETTINGS */
var S = SETTINGS;
var TENANT = S.tenant;
var P = S.prefix;
var ENDPOINT = S.base + '/api/site-events';
var OPT_OUT_KEY = P + '_analytics_optout';
var SID_KEY = P + '_sid';
var REF_SENT_KEY = P + '_ref_sent';
var VISIT_KEY = P + '_visit';
var VID_KEY = P + '_vid';
var MODE_KEY = P + '_mode';
var CAMP_KEY = P + '_campaign_sent';
var FLUSH_DELAY_MS = 3000;
var MAX_BATCH = 20;
var IDLE_MS = 2 * 60 * 1000;
var DAY_MS = 86400000;
var ID_MAX_AGE_DAYS = 365;
var GRID = 10;
var MAX_TAPS = 60;
var MAX_TAP_COUNT = 200;
var MAX_EL = 120;
var BODY_MAX = 30000;
var TAP_MS = 700;
var TAP_PX = 10;
var RAGE_MS = 1000;
var RAGE_PX = 24;
var SEE_MS = 500;
var BAND = 100;
var MOVE_MS = 100;
var REACT_TAGS = ' a button input select textarea label summary video audio ';
var MEDIA_TAGS = ' img picture video ';
var ROLES = ' button link tab menuitem ';
var STEP_TAG = /^[a-z][a-z0-9-]{0,30}$/;
var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign'];
var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
var CAMPAIGN_RE = /^[a-z0-9_.-]{1,64}$/;
function signalOptOut() {
  return navigator.globalPrivacyControl === true ||
    navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.msDoNotTrack === '1';
}
var memOptOut = null;
function isOptedOut() {
  if (S.memOptOut && memOptOut !== null) return memOptOut;
  try { return localStorage.getItem(OPT_OUT_KEY) === '1'; } catch (e) { return false; }
}
function framed() {
  try { return window.self !== window.top; } catch (e) { return true; }
}
function inPreview() {
  if (S.previewGuard && framed()) return true;
  return !!S.previewParam && /[?&]_preview=/.test(location.search);
}
function isBot() {
  try {
    if (navigator.webdriver === true) return true;
    return S.crawler.test(navigator.userAgent || '');
  } catch (e) { return false; }
}
function enabled() { return !inPreview() && !isBot() && !signalOptOut() && !isOptedOut(); }
function uuid() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  var b = new Uint8Array(16);
  crypto.getRandomValues(b);
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  var h = Array.prototype.map.call(b, function (x) { return (x + 0x100).toString(16).slice(1); }).join('');
  return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
}
var memSid = null;
function sessionId() {
  try {
    var s = sessionStorage.getItem(SID_KEY);
    if (!s) { s = uuid(); sessionStorage.setItem(SID_KEY, s); }
    return s;
  } catch (e) {
    return memSid || (memSid = uuid()); // storage blocked: one id per page
  }
}
function device() {
  var coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  if (!coarse) return 'desktop';
  return Math.min(screen.width, screen.height) < 600 ? 'mobile' : 'tablet';
}
function referrerOnce() {
  try {
    if (sessionStorage.getItem(REF_SENT_KEY)) return null;
    sessionStorage.setItem(REF_SENT_KEY, '1');
  } catch (e) { /* no storage: still fine to send it with this page */ }
  if (!document.referrer) return null;
  try {
    var host = new URL(document.referrer).hostname.toLowerCase();
    return host && host !== location.hostname.toLowerCase() ? host.replace(/^www\./, '') : null;
  } catch (e) { return null; }
}
function pagePath() {
  if (S.singlePage) return '/';
  var p = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
  return p || '/';
}
function noteVisitStart() {
  try {
    if (sessionStorage.getItem(VISIT_KEY)) return;
    var v = { landing: pagePath() };
    if (document.referrer) {
      var host = new URL(document.referrer).hostname.toLowerCase();
      if (host && host !== location.hostname.toLowerCase()) v.referrer = host.replace(/^www\./, '');
    }
    var q = new URLSearchParams(location.search);
    UTM_KEYS.forEach(function (k) {
      var val = q.get(k);
      if (val) v[k] = val.slice(0, 100);
    });
    sessionStorage.setItem(VISIT_KEY, JSON.stringify(v));
  } catch (e) { /* no storage: no visit to report */ }
}
function visit() {
  if (!enabled()) return null;
  var v = {};
  try { v = JSON.parse(sessionStorage.getItem(VISIT_KEY) || '{}') || {}; } catch (e) { v = {}; }
  v.session = sessionId();
  if (full && visitorId) v.visitor = visitorId;
  return v;
}
var queue = [];
var referrer = null;
var flushTimer = null;
var held = [];
var full = false;
var visitorId = null;
var pendingCampaign = null;
var campaignSentMem = false;
var heatDue = false;
var taps = {};
var maxY = 0;
var marks = {};
var press = null;
var recent = [];
var rageHit = false;
var lastMove = 0;
var seeT = 0;
var seeY = 0;
var deepY = 0;
var pxSent = -1;
var foldSent = false;
function post(url, body) {
  try {
    fetch(url, { method: 'POST', body: body, keepalive: true, credentials: 'omit' })
      .catch(function () {});
  } catch (e) {
    try { if (navigator.sendBeacon) navigator.sendBeacon(url, body); } catch (e2) {}
  }
}
function campaignSent() {
  if (campaignSentMem) return true;
  try { return sessionStorage.getItem(CAMP_KEY) === '1'; } catch (e) { return false; }
}
function markCampaignSent() {
  campaignSentMem = true;
  try { sessionStorage.setItem(CAMP_KEY, '1'); } catch (e) {}
}
function send(events, heat) {
  var payload = {
    tenant: TENANT, session: sessionId(), device: device(), referrer: referrer, events: events,
  };
  if (full) {
    try {
      if (visitorId) payload.visitor = visitorId;
      if (pendingCampaign) {
        if (!campaignSent()) { payload.campaign = pendingCampaign; markCampaignSent(); }
        pendingCampaign = null;
      }
      if (heat) payload.heat = heat;
    } catch (e) { /* the plain batch still goes */ }
  }
  var body = JSON.stringify(payload);
  if (body.length > BODY_MAX && payload.heat) body = fit(payload, body);
  referrer = null;
  post(ENDPOINT, body);
}
function fit(payload, body) {
  try {
    var h = payload.heat;
    var rows = h.el || [];
    var rank = function (r) { return r[0] === 'move' ? 0 : r[0] === 'see' ? 1 : 2; };
    var order = rows.map(function (r, i) { return i; });
    order.sort(function (a, b) { return rank(rows[a]) - rank(rows[b]) || rows[a][4] - rows[b][4]; });
    var over = body.length - BODY_MAX;
    var gone = {};
    for (var i = 0; i < order.length && over > 0; i++) {
      over -= JSON.stringify(rows[order[i]]).length + 1;
      gone[order[i]] = 1;
    }
    h.el = rows.filter(function (r, j) { return !gone[j]; });
    if (!h.el.length) delete h.el;
    body = JSON.stringify(payload);
    if (body.length > BODY_MAX) { delete h.taps; body = JSON.stringify(payload); }
  } catch (e) { /* below */ }
  if (body.length > BODY_MAX) { delete payload.heat; body = JSON.stringify(payload); }
  return body;
}
function flush() {
  if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
  if (!queue.length) return;
  if (!enabled()) { queue = []; return; }
  var wantHeat = heatDue;
  heatDue = false;
  while (queue.length) {
    var batch = queue.splice(0, MAX_BATCH);
    send(batch, wantHeat && !queue.length ? takeHeat() : null);
  }
}
function enqueue(e) {
  queue.push(e);
  if (queue.length >= MAX_BATCH) flush();
  else if (!flushTimer) flushTimer = setTimeout(flush, FLUSH_DELAY_MS);
}
function track(name, props) {
  try {
    if (!enabled()) return;
    var e = { event: name, page: pagePath() };
    if (S.catalog && window.CURRENT_SEASONAL_SLUG) e.catalog = window.CURRENT_SEASONAL_SLUG;
    if (props) for (var k in props) if (props[k] !== undefined && props[k] !== null) e[k] = props[k];
    if (S.prerender && document.prerendering) held.push(e);
    else enqueue(e);
  } catch (err) { /* never break the page */ }
}
var visibleSince = null;
var lastActivity = Date.now();
function startSegment() {
  if (visibleSince === null && document.visibilityState === 'visible' &&
      !(S.prerender && document.prerendering)) {
    visibleSince = Date.now();
    lastActivity = visibleSince;
    seeT = visibleSince;
    seeY = window.pageYOffset || 0;
  }
}
function endSegment() {
  if (visibleSince === null) return;
  creditSee(Date.now());
  var end = Math.min(Date.now(), lastActivity + IDLE_MS);
  var ms = end - visibleSince;
  visibleSince = null;
  if (ms >= 500) {
    if (full) heatDue = true;
    track('page_time', { ms: ms });
  }
}
function onActivity() {
  var now = Date.now();
  creditSee(now);
  if (visibleSince !== null && now - lastActivity > IDLE_MS) {
    endSegment();
    startSegment();
  }
  lastActivity = now;
}
['scroll', 'pointerdown', 'keydown', 'touchstart', 'mousemove'].forEach(function (t) {
  window.addEventListener(t, onActivity, { passive: true, capture: true });
});
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'hidden') { endSegment(); flush(); }
  else startSegment();
});
window.addEventListener('pagehide', function () { endSegment(); flush(); });
function readCampaign() {
  try {
    var c = new URLSearchParams(location.search).get('utm_campaign');
    c = c ? c.trim().toLowerCase() : '';
    return CAMPAIGN_RE.test(c) ? c : null;
  } catch (e) { return null; }
}
function cleanAddress() {
  try {
    var s = location.search;
    if (!s || s.length < 2 || !history.replaceState) return;
    var parts = s.slice(1).split('&');
    var keep = [];
    var changed = false;
    for (var i = 0; i < parts.length; i++) {
      var k = parts[i].split('=')[0];
      try { k = decodeURIComponent(k.replace(/\+/g, ' ')); } catch (e) {}
      if (UTM_KEYS.indexOf(k) !== -1) changed = true;
      else keep.push(parts[i]);
    }
    if (!changed) return;
    history.replaceState(history.state, '', location.pathname + (keep.length ? '?' + keep.join('&') : '') + location.hash);
  } catch (e) { /* the address stays as it is */ }
}
function today() { return new Date().toISOString().slice(0, 10); }
function storedId() {
  var rec = null;
  try { rec = JSON.parse(localStorage.getItem(VID_KEY)); } catch (e) { return null; }
  if (rec && typeof rec.id === 'string' && UUID_RE.test(rec.id) &&
      typeof rec.seen === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rec.seen)) {
    var age = (Date.parse(today() + 'T00:00:00Z') - Date.parse(rec.seen + 'T00:00:00Z')) / DAY_MS;
    if (age <= ID_MAX_AGE_DAYS) return rec.id;
  }
  return null;
}
function dropStaleId() {
  try {
    if (localStorage.getItem(VID_KEY) !== null && !storedId()) localStorage.removeItem(VID_KEY);
  } catch (e) {}
}
function touchVisitorId() {
  var id = storedId() || uuid();
  localStorage.setItem(VID_KEY, JSON.stringify({ id: id, seen: today() }));
  return id;
}
function slug(raw) {
  return String(raw).toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64);
}
function sectionName(el, index) {
  return slug(el.getAttribute('data-heat') || el.getAttribute('id') || '') || 's' + index;
}
function sections() {
  var out = [];
  var root = document.querySelector('main') || document.body;
  var kids = root ? root.children : [];
  for (var i = 0; i < kids.length; i++) {
    var el = kids[i];
    var tag = el.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'template') continue;
    var r = el.getBoundingClientRect();
    if (!(r.height > 0) || !(r.width > 0)) continue;
    out.push({ name: sectionName(el, i), rect: r, el: el });
  }
  return out;
}
function onTap(ev) {
  try {
    if (!full) return;
    var x = ev.clientX;
    var y = ev.clientY;
    if (typeof x !== 'number' || typeof y !== 'number') return;
    press = { x: x, y: y, t: Date.now() };
    var list = sections();
    for (var i = 0; i < list.length; i++) {
      var r = list[i].rect;
      if (x >= r.left && x < r.right && y >= r.top && y < r.bottom) {
        var col = Math.min(GRID - 1, Math.floor((x - r.left) / r.width * GRID));
        var row = Math.min(GRID - 1, Math.floor((y - r.top) / r.height * GRID));
        var cell = row * GRID + col;
        var key = list[i].name + '|' + cell;
        if (taps[key]) taps[key].n++;
        else taps[key] = { s: list[i].name, c: cell, n: 1 };
        return;
      }
    }
  } catch (err) {}
}
function onScroll() {
  if (!full) return;
  var y = window.pageYOffset || 0;
  if (y > maxY) maxY = y;
  if (y > deepY) deepY = y;
}
function heatSections() {
  var list = sections();
  try {
    var main = document.querySelector('main');
    if (!main) return list;
    var edge = function (sel, name, after) {
      var all = document.querySelectorAll(sel);
      for (var i = 0; i < all.length; i++) {
        var e = all[i];
        if (main.contains(e) || e.contains(main)) continue;
        if (!(main.compareDocumentPosition(e) & (after ? 4 : 2))) continue;
        var r = e.getBoundingClientRect();
        if (r.height > 0 && r.width > 0) list.push({ name: name, rect: r, el: e });
        return;
      }
    };
    edge('header, nav', 'header', false);
    edge('footer', 'footer', true);
  } catch (e) {}
  return list;
}
function has(list, word) { return !!word && list.indexOf(' ' + word + ' ') !== -1; }
function cursorOf(e) {
  try { return window.getComputedStyle(e).cursor; } catch (x) { return ''; }
}
function reacts(e, cur, parentCur) {
  var tag = e.tagName.toLowerCase();
  return has(REACT_TAGS, tag) || e.hasAttribute('data-heat-el') || e.hasAttribute('tabindex') ||
    e.hasAttribute('contenteditable') || e.hasAttribute('onclick') || typeof e.onclick === 'function' ||
    has(ROLES, String(e.getAttribute('role') || '').toLowerCase()) ||
    (cur === 'pointer' && parentCur !== 'pointer');
}
function pathTo(e, top) {
  var steps = [];
  for (; e && e !== top; e = e.parentNode) {
    var n = 1;
    for (var s = e.previousElementSibling; s; s = s.previousElementSibling) if (s.tagName === e.tagName) n++;
    var tag = e.tagName.toLowerCase();
    steps.unshift({ k: tag + ':' + n, e: e, ok: STEP_TAG.test(tag) && n < 1000 });
  }
  var key = '';
  var at = top;
  for (var i = 0; i < steps.length && i < 8 && steps[i].ok; i++) {
    var next = key ? key + '>' + steps[i].k : steps[i].k;
    if (next.length > 120) break;
    key = next;
    at = steps[i].e;
  }
  return { key: key, el: at };
}
function aim(t, x, y, grid) {
  var list = heatSections();
  var sec = null;
  var chain = [];
  for (var e = t; e && e.nodeType === 1 && !sec; e = e.parentNode) {
    for (var i = 0; i < list.length; i++) if (list[i].el === e) sec = list[i];
    if (!sec) chain.push(e);
  }
  if (!sec) return null;
  var curs = [];
  for (i = 0; i <= chain.length; i++) curs.push(cursorOf(i < chain.length ? chain[i] : sec.el));
  var act = null;
  var media = null;
  var named = null;
  for (i = 0; i < chain.length; i++) {
    var c = chain[i];
    if (!act && reacts(c, curs[i], curs[i + 1])) act = c;
    if (!media && has(MEDIA_TAGS, c.tagName.toLowerCase())) media = c;
    if (!named && c.hasAttribute('data-heat-el') && slug(c.getAttribute('data-heat-el'))) named = c;
  }
  var key = '';
  var on = sec.el;
  if (named) { key = '@' + slug(named.getAttribute('data-heat-el')); on = named; } else if (act || media) {
    var p = pathTo(act || media, sec.el);
    key = p.key;
    on = p.el;
  }
  var r = on.getBoundingClientRect();
  var col = r.width > 0 ? Math.floor((x - r.left) / r.width * grid) : 0;
  var row = r.height > 0 ? Math.floor((y - r.top) / r.height * grid) : 0;
  col = Math.max(0, Math.min(grid - 1, col));
  row = Math.max(0, Math.min(grid - 1, row));
  var dead = !act && !reacts(sec.el, curs[chain.length], '');
  return { s: sec.name, t: key, c: row * grid + col, dead: dead };
}
function mark(kind, s, t, c, n) {
  var k = kind + '|' + s + '|' + t + '|' + c;
  if (marks[k]) marks[k].n += n;
  else marks[k] = { k: kind, s: s, t: t, c: c, n: n };
}
function onRelease(ev) {
  try {
    var d = press;
    press = null;
    if (!full || !d) return;
    var x = ev.clientX;
    var y = ev.clientY;
    var now = Date.now();
    if (typeof x !== 'number' || typeof y !== 'number') return;
    if (now - d.t > TAP_MS || (x - d.x) * (x - d.x) + (y - d.y) * (y - d.y) > TAP_PX * TAP_PX) return;
    var a = aim(ev.target, x, y, 5);
    if (!a) return;
    mark('el_tap', a.s, a.t, a.c, 1);
    if (a.dead) mark('dead_tap', a.s, a.t, a.c, 1);
    var near = [];
    for (var i = 0; i < recent.length; i++) {
      var p = recent[i];
      if (now - p.t <= RAGE_MS && (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y) <= RAGE_PX * RAGE_PX) near.push(p);
    }
    if (!near.length) rageHit = false;
    near.push({ t: now, x: x, y: y });
    recent = near.slice(-3);
    if (near.length >= 3 && !rageHit) { rageHit = true; mark('rage_tap', a.s, a.t, a.c, 1); }
  } catch (e) {}
}
function onCancel() { press = null; }
function onMove(ev) {
  try {
    if (!full) return;
    var now = Date.now();
    var x = ev.clientX;
    var y = ev.clientY;
    if (now - lastMove < MOVE_MS || typeof x !== 'number' || typeof y !== 'number') return;
    lastMove = now;
    var a = aim(ev.target, x, y, 3);
    if (a) mark('move', a.s, a.t, a.c, 1);
  } catch (e) {}
}
function creditSee(now) {
  try {
    if (!full || visibleSince === null) return;
    var end = Math.min(now, lastActivity + IDLE_MS);
    var k = Math.floor((end - seeT) / SEE_MS);
    if (k > 0) {
      var h = window.innerHeight || document.documentElement.clientHeight || 0;
      var cur = window.pageYOffset || 0;
      var list = heatSections();
      for (var i = 0; i < list.length; i++) {
        var top = list[i].rect.top + cur;
        var bottom = top + list[i].rect.height;
        var last = Math.min(199, Math.floor((seeY + h - top) / BAND));
        for (var b = Math.max(0, Math.floor((seeY - top) / BAND)); b <= last; b++) {
          var bt = top + b * BAND;
          var bb = Math.min(bt + BAND, bottom);
          if (bb <= bt) break;
          if ((Math.min(bb, seeY + h) - Math.max(bt, seeY)) * 2 >= bb - bt) mark('see', list[i].name, '', b, k);
        }
      }
      seeT += k * SEE_MS;
    }
    if (end < now) seeT = now;
    seeY = window.pageYOffset || 0;
  } catch (e) {}
}
function elRows() {
  var by = {};
  var kinds = [];
  for (var k in marks) {
    var m = marks[k];
    if (!by[m.k]) { by[m.k] = []; kinds.push(m.k); }
    by[m.k].push(m);
  }
  var out = [];
  kinds.forEach(function (kind) {
    by[kind].sort(function (a, b) { return b.n - a.n; });
    by[kind].slice(0, MAX_EL).forEach(function (m) { out.push([m.k, m.s, m.t, m.c, Math.min(m.n, MAX_TAP_COUNT)]); });
  });
  return out;
}
function takeHeat() {
  try {
    creditSee(Date.now());
    var list = sections();
    var y = window.pageYOffset || 0;
    if (y > maxY) maxY = y;
    if (y > deepY) deepY = y;
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    var out = { page: pagePath() };
    var some = list.length > 0;
    if (list.length) {
      var bottom = maxY + vh;
      var reached = list[0].name;
      for (var i = 0; i < list.length; i++) if (list[i].rect.top + y < bottom) reached = list[i].name;
      var total = document.documentElement.scrollHeight || 0;
      var arr = [];
      for (var k in taps) arr.push(taps[k]);
      arr.sort(function (a, b) { return b.n - a.n; });
      out.taps = arr.slice(0, MAX_TAPS).map(function (t) { return [t.s, t.c, Math.min(t.n, MAX_TAP_COUNT)]; });
      out.section = reached;
      out.tenth = total > 0 ? Math.min(10, Math.max(1, Math.ceil(bottom * 10 / total))) : 0;
    }
    var rows = elRows();
    if (rows.length) { out.el = rows; some = true; }
    var band = Math.min(400, Math.floor((deepY + vh) / BAND));
    if (band > pxSent) { out.px = [pxSent + 1, band]; pxSent = band; some = true; }
    if (!foldSent) { foldSent = true; out.fold = Math.max(1, Math.min(60, Math.floor(vh / 50))); some = true; }
    if (S.visit) out.hold = 1;
    taps = {};
    marks = {};
    maxY = y;
    return some ? out : null;
  } catch (e) { taps = {}; marks = {}; return null; }
}
function goFull() {
  try {
    var id = touchVisitorId();
    visitorId = id;
    full = true;
    maxY = window.pageYOffset || 0;
    deepY = maxY;
    seeY = maxY;
    seeT = Date.now();
    window.addEventListener('pointerdown', onTap, { passive: true, capture: true });
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('pointerup', onRelease, { passive: true, capture: true });
    window.addEventListener('pointercancel', onCancel, { passive: true, capture: true });
    var hover = false;
    try { hover = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches); } catch (e) {}
    if (hover) window.addEventListener('mousemove', onMove, { passive: true, capture: true });
  } catch (e) { full = false; visitorId = null; }
}
function askMode() {
  try {
    if (framed()) return;
    var cached = null;
    try { cached = sessionStorage.getItem(MODE_KEY); } catch (e) { return; } // no storage: tab-only
    if (cached === 'full') { goFull(); return; }
    if (cached === 'tab') return;
    if (typeof fetch !== 'function') return;
    try { sessionStorage.setItem(MODE_KEY, 'tab'); } catch (e) { return; }
    fetch(S.base + '/api/site-mode', { credentials: 'omit' })
      .then(function (res) {
        if (!res || !res.ok) return null; // no answer: stays tab-only, id left alone
        return res.json().then(function (j) { return j && j.mode === 'full' ? 'full' : 'tab'; },
          function () { return null; });
      })
      .then(function (mode) {
        if (!mode || !enabled()) return; // no answer, or opted out while it was on its way
        if (mode === 'full') {
          try { sessionStorage.setItem(MODE_KEY, 'full'); } catch (e) {}
          goFull();
        } else {
          try { localStorage.removeItem(VID_KEY); } catch (e) {}
          try { sessionStorage.removeItem(CAMP_KEY); } catch (e) {}
        }
      })
      .catch(function () {});
  } catch (e) { /* tab-only */ }
}
function forgetVisitor() {
  var id = visitorId;
  if (!id) {
    try {
      var rec = JSON.parse(localStorage.getItem(VID_KEY));
      if (rec && typeof rec.id === 'string' && UUID_RE.test(rec.id)) id = rec.id;
    } catch (e) {}
  }
  if (id) post(S.base + '/api/site-forget', JSON.stringify({ tenant: TENANT, visitor: id }));
  full = false; visitorId = null; pendingCampaign = null; heatDue = false; taps = {}; marks = {}; press = null;
  try { localStorage.removeItem(VID_KEY); } catch (e) {}
  try { sessionStorage.removeItem(MODE_KEY); sessionStorage.removeItem(CAMP_KEY); } catch (e) {}
}
var api = {
  track: track,
  signalOptOut: signalOptOut,
  isOptedOut: isOptedOut,
  setOptOut: function (off) {
    if (S.memOptOut) memOptOut = !!off;
    try {
      if (off) {
        localStorage.setItem(OPT_OUT_KEY, '1');
        sessionStorage.removeItem(SID_KEY);
        sessionStorage.removeItem(REF_SENT_KEY);
        if (S.visit) sessionStorage.removeItem(VISIT_KEY);
      } else {
        localStorage.removeItem(OPT_OUT_KEY);
      }
    } catch (e) {}
    if (off) { queue = []; visibleSince = null; }
    else startSegment();
    if (off) { try { forgetVisitor(); } catch (e) {} }
  },
};
if (S.visit) api.visit = visit;
window[S.global] = api;
if (S.trackGlobal) window[S.trackGlobal] = track;
var helperAdded = false;
function onHeatAsk(e) {
  try {
    if (helperAdded || e.source !== window.parent || e.origin !== new URL(S.base).origin) return;
    if (!e.data || e.data.type !== 'stohrx-heat-start') return;
    helperAdded = true;
    var s = document.createElement('script');
    s.src = S.base + '/heat-view.js';
    s.async = true;
    (document.head || document.documentElement).appendChild(s);
  } catch (x) {}
}
try { if (framed()) window.addEventListener('message', onHeatAsk); } catch (e) {}
function begin() {
  var campaign = readCampaign();
  if (!enabled()) {
    held = [];
    try { localStorage.removeItem(VID_KEY); } catch (e) {}
    cleanAddress();
    return;
  }
  if (S.visit) noteVisitStart();
  referrer = referrerOnce();
  track('page_view');
  held.splice(0).forEach(enqueue);
  startSegment();
  pendingCampaign = campaign;
  cleanAddress();
  dropStaleId();
  askMode();
}
if (S.prerender && document.prerendering) document.addEventListener('prerenderingchange', begin, { once: true });
else begin();
})();
