// GCash Home — interactions
const eye = document.getElementById('eye');
const amount = document.getElementById('amount');
let BALANCE = '203.85';
let visible = true;

function render() {
  amount.textContent = '₱ ' + (visible ? BALANCE : '••••••');
}

function toggle() {
  visible = !visible;
  render();
}

eye.addEventListener('click', toggle);
eye.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    toggle();
  }
});

// ===== Hold 2s anywhere -> Edit Panel =====
const DELAY_MS = 2000, HOLD_MS = 1000, MOVE_TOL = 12, CIRC = 163.36; // wait 2s, then circle shows and loads for 1s
const holdEl = document.getElementById('hold');
const ring = document.getElementById('holdRing');
const backdrop = document.getElementById('editBackdrop');
const input = document.getElementById('balanceInput');
let raf = 0, start = 0, sx = 0, sy = 0, holding = false, delayTimer = 0;

function resetRing() { ring.style.strokeDashoffset = CIRC; }
function stopHold() {
  holding = false;
  clearTimeout(delayTimer);
  cancelAnimationFrame(raf);
  holdEl.classList.remove('on');
  setTimeout(() => { if (!holding) resetRing(); }, 160);
}
function tick(t) {
  if (!holding) return;
  const p = Math.min(1, (t - start) / HOLD_MS);
  ring.style.strokeDashoffset = CIRC * (1 - p);
  if (p >= 1) { stopHold(); openPanel(); return; }
  raf = requestAnimationFrame(tick);
}
document.addEventListener('pointerdown', (e) => {
  if (!backdrop.hidden || e.button > 0 || !e.isPrimary) return;
  if (document.getElementById('p-login').classList.contains('on')) return;
  holding = true; sx = e.clientX; sy = e.clientY;
  holdEl.style.left = sx + 'px'; holdEl.style.top = sy + 'px';
  resetRing();
  delayTimer = setTimeout(() => {
    if (!holding) return;
    holdEl.classList.add('on');
    start = performance.now();
    raf = requestAnimationFrame(tick);
  }, DELAY_MS);
});
document.addEventListener('pointermove', (e) => {
  if (holding && Math.hypot(e.clientX - sx, e.clientY - sy) > MOVE_TOL) stopHold();
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => document.addEventListener(ev, () => holding && stopHold()));
document.addEventListener('contextmenu', (e) => e.preventDefault());

function openPanel() { backdrop.hidden = false; input.value = ''; setTimeout(() => input.focus(), 50); }
function closePanel() { backdrop.hidden = true; input.blur(); }
document.getElementById('editClose').addEventListener('click', closePanel);
backdrop.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closePanel(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !backdrop.hidden) closePanel(); });

function fmt(raw) {
  let s = raw.replace(/[^0-9.]/g, '');
  const i = s.indexOf('.');
  if (i !== -1) s = s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, '');
  let [whole, dec] = s.split('.');
  whole = (whole || '').replace(/^0+(?=\d)/, '').slice(0, 12);
  const w = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return dec === undefined ? w : w + '.' + dec.slice(0, 2);
}
input.addEventListener('input', () => {
  input.value = fmt(input.value);
  const v = input.value;
  if (!v || v === '.') return;
  const [w, d] = v.split('.');
  BALANCE = (w || '0') + '.' + ((d || '') + '00').slice(0, 2);
  render();
});
input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { closePanel(); const a = document.getElementById('amount'); a.classList.remove('pop'); void a.offsetWidth; a.classList.add('pop'); } });

// ===== Navigation =====
const PAGES = ['home', 'inbox', 'transactions', 'profile', 'qr', 'gload', 'mobile', 'login', 'send', 'send2', 'payonline', 'gloan', 'ggives'];
const ICONS = {
  home: ['assets/nav-home-off.png', 'assets/nav-home.png'],
  inbox: ['assets/nav-inbox.png', 'assets/nav-inbox-on.png'],
  transactions: ['assets/nav-trans.png', 'assets/nav-trans-on.png'],
  profile: ['assets/nav-profile.png', 'assets/nav-profile-on.png']
};
const SUBNAV = { gload: 'home', mobile: 'home', send2: 'send', payonline: 'home', gloan: 'home', ggives: 'home' };
const bottomNav = document.getElementById('bottomNav');
const toastEl = document.getElementById('toast');
let toastT = 0;
function showPage(name, push) {
  if (!PAGES.includes(name)) name = 'home';
  PAGES.forEach(p => document.getElementById('p-' + p).classList.toggle('on', p === name));
  bottomNav.querySelectorAll('.nav[data-go]').forEach(n => {
    const g = n.dataset.go;
    const on = g === name || SUBNAV[name] === g; n.classList.toggle('active', on);
    if (!ICONS[g]) return;
    n.querySelector('img').src = ICONS[g][on ? 1 : 0];
  });
  bottomNav.classList.toggle('grey', name === 'transactions' || name === 'profile');
  bottomNav.classList.toggle('off', name === 'login');
  window.scrollTo(0, 0);
  if (push !== false && location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
}
bottomNav.addEventListener('click', (e) => {
  const n = e.target.closest('.nav[data-go]'); if (!n) return;
  const g = n.dataset.go;
  showPage(g);
});
window.addEventListener('hashchange', () => showPage(location.hash.slice(1), false));
showPage(location.hash.slice(1) || 'login', false);


// ===== Ripple =====
const RIP_SEL = '.action,.cash,.help,.chip,.mail,.tx,.mi,.pbtn,.viewall,.svc,.qbtn,.qtab,.gcat,.telco,.tcard,.gcard,.fpbtn,.sbtn,.glplan,.alirow';
document.addEventListener('pointerdown', (e) => {
  if (e.button > 0 || !e.isPrimary) return;
  const t = e.target.closest(RIP_SEL); if (!t) return;
  if (!backdrop.hidden || !sheetBackEl().hidden) return;
  const rect = t.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 2.2;
  const r = document.createElement('span'); r.className = 'rp';
  r.style.width = r.style.height = size + 'px';
  r.style.left = (e.clientX - rect.left - size / 2) + 'px';
  r.style.top = (e.clientY - rect.top - size / 2) + 'px';
  t.appendChild(r); setTimeout(() => r.remove(), 600);
});
function sheetBackEl() { return document.getElementById('sheetBack'); }

// ===== Toasts for stub screens =====
function toast(msg) {
  toastEl.textContent = msg; toastEl.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 1600);
}
document.querySelectorAll('.action').forEach(a => a.addEventListener('click', () => { const t = a.querySelector('span').textContent.trim(); if (t === 'Load') { showPage('gload'); return; } if (t === 'Send') { showPage('send'); return; } toast(t + ' \u2014 coming soon'); }));
document.querySelector('.cash').addEventListener('click', () => toast('Cash In \u2014 coming soon'));
document.querySelector('.help').addEventListener('click', () => toast('Help Center \u2014 coming soon'));
document.querySelectorAll('.mi').forEach(m => m.addEventListener('click', () => toast(m.querySelector('span').textContent + ' \u2014 coming soon')));
document.querySelectorAll('.pbtn').forEach(b => b.addEventListener('click', () => toast(b.textContent + ' \u2014 coming soon')));
document.querySelectorAll('.mail').forEach(m => m.addEventListener('click', () => toast('Opens message \u2014 coming soon')));
document.querySelectorAll('.tx').forEach(t => t.addEventListener('click', () => toast('Opens transaction \u2014 coming soon')));

// ===== Inbox filter chips =====
const chips = Array.from(document.querySelectorAll('.filter .chip'));
chips.forEach(c => c.addEventListener('click', () => {
  chips.forEach(x => x.classList.remove('on')); c.classList.add('on');
  const f = c.textContent.trim().toLowerCase();
  document.querySelectorAll('#p-inbox .mail').forEach(m => {
    const want = f === 'all' || m.dataset.t === (f === 'transactions' ? 'txn' : 'promo');
    m.style.display = want ? '' : 'none';
  });
}));

// ===== View All Services sheet =====
const sheetBack = document.getElementById('sheetBack');
document.querySelector('.viewall').addEventListener('click', () => {
  sheetBack.hidden = false; requestAnimationFrame(() => sheetBack.classList.add('on'));
});
function closeSheet() { sheetBack.classList.remove('on'); setTimeout(() => { sheetBack.hidden = true; }, 300); }
document.getElementById('sheetClose').addEventListener('click', closeSheet);
sheetBack.addEventListener('click', (e) => { if (e.target === sheetBack) closeSheet(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheetBack.hidden) closeSheet(); });
document.querySelectorAll('.svc').forEach(s => s.addEventListener('click', () => { closeSheet(); if (s.dataset.s === 'Load') { showPage('gload'); return; } if (s.dataset.s === 'Send Money') { showPage('send'); return; } toast(s.dataset.s + ' \u2014 coming soon'); }));

// ===== Banner carousel (crossfade + swipe + auto) =====
const SLIDES = [
  { src: 'assets/banner.jpg',  t: 'Shake to win big prizes!',        s: 'May chance manalo ng BYD, \u20b1100K & more!' },
  { src: 'assets/banner2.png', t: 'GInsure: Protect what matters',   s: 'Affordable coverage for you and your family' },
  { src: 'assets/banner3.webp',t: 'The all new GCash card IS HERE!', s: 'Order your physical GCash card today' },
  { src: 'assets/banner4.png', t: 'New to GCash?',                   s: 'Take the quick tour and get started' }
];
const cA = document.getElementById('cMainA'), cB = document.getElementById('cMainB');
const cTitle = document.getElementById('cTitle'), cSub = document.getElementById('cSub');
const dots = Array.from(document.querySelectorAll('.cdot'));
const carousel = document.getElementById('carousel');
let ci = 0, front = cA, backEl = cB, ctimer = 0;
function setDots() { dots.forEach((d, i) => d.classList.toggle('on', i === ci)); }
function showSlide(n, instant) {
  ci = (n + SLIDES.length) % SLIDES.length;
  const s = SLIDES[ci];
  backEl.src = s.src;
  const go = () => {
    front.style.opacity = 0; backEl.style.opacity = 1;
    const tmp = front; front = backEl; backEl = tmp;
    setDots();
    setTimeout(() => {
      cTitle.classList.add('dim'); cSub.classList.add('dim');
      setTimeout(() => {
        cTitle.textContent = s.t; cSub.textContent = s.s;
        cTitle.classList.remove('dim'); cSub.classList.remove('dim');
      }, 240);
    }, instant ? 0 : 120);
  };
  if (backEl.complete) go(); else backEl.onload = go;
  restartAuto();
}
function restartAuto() { clearInterval(ctimer); ctimer = setInterval(() => showSlide(ci + 1), 4000); }
restartAuto();
let swx = 0, swActive = false;
carousel.addEventListener('pointerdown', (e) => { swx = e.clientX; swActive = true; clearInterval(ctimer); });
window.addEventListener('pointerup', (e) => {
  if (!swActive) return; swActive = false;
  const dx = e.clientX - swx;
  if (Math.abs(dx) > 30) showSlide(ci + (dx < 0 ? 1 : -1)); else restartAuto();
});

// ===== QR page =====
const qtabs = document.getElementById('qtabs');
const qScan = document.getElementById('qScan'), qGen = document.getElementById('qGen');
qtabs.addEventListener('click', (e) => {
  const b = e.target.closest('.qtab'); if (!b) return;
  qtabs.querySelectorAll('.qtab').forEach(x => x.classList.toggle('on', x === b));
  qScan.classList.toggle('hidden', b.dataset.q !== 'scan');
  qGen.classList.toggle('hidden', b.dataset.q !== 'gen');
  if (b.dataset.q === 'gen') drawQR();
});
document.getElementById('qGo').addEventListener('click', () => showPage('payonline'));
function drawQR() {
  const c = document.getElementById('qCanvas'), x = c.getContext('2d');
  const N = 25, cell = c.width / N;
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#0b2350';
  let seed = 20385;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let r = 0; r < N; r++) for (let col = 0; col < N; col++) if (rnd() > .52) x.fillRect(col * cell, r * cell, cell * .92, cell * .92);
  function finder(ox, oy) {
    x.fillStyle = '#0b2350';
    x.fillRect(ox * cell, oy * cell, 7 * cell, 7 * cell);
    x.fillStyle = '#fff'; x.fillRect((ox + 1) * cell, (oy + 1) * cell, 5 * cell, 5 * cell);
    x.fillStyle = '#0b2350'; x.fillRect((ox + 2) * cell, (oy + 2) * cell, 3 * cell, 3 * cell);
  }
  finder(0, 0); finder(N - 7, 0); finder(0, N - 7);
}

// ===== GLoad / Mobile screens =====
document.querySelectorAll('.barback').forEach(b => b.addEventListener('click', () => showPage(b.dataset.back)));
document.querySelectorAll('.gcat[data-goto]').forEach(t => t.addEventListener('click', () => showPage(t.dataset.goto)));
document.querySelectorAll('.gcat[data-s],.telco[data-s],.tcard[data-s],.gcard,.pill').forEach(el => el.addEventListener('click', () => { const label = el.dataset.s || (el.querySelector('b') && el.querySelector('b').textContent) || el.textContent.trim(); toast(label + ' \u2014 coming soon'); }));

// ===== Log-in screen =====
document.getElementById('fpbtn').addEventListener('click', () => showPage('home'));

// ===== Send Money =====
function peso(n) { return '\u20b1 ' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
const sPhone = document.getElementById('sPhone'), sAmt = document.getElementById('sAmt');
sPhone.addEventListener('input', () => { sPhone.value = sPhone.value.replace(/[^0-9]/g, '').slice(0, 10); });
sAmt.addEventListener('input', () => { sAmt.value = sAmt.value.replace(/[^0-9.]/g, ''); });
document.getElementById('sNext').addEventListener('click', () => {
  const p = sPhone.value;
  if (p.length < 10) { toast('Enter a 10-digit mobile number'); return; }
  const amt = parseFloat(sAmt.value || '1000');
  document.getElementById('r2name').textContent = 'JU\u2022\u2022\u2022\u2022 N. D.';
  document.getElementById('r2num').textContent = '+63 ' + p.slice(0, 3) + ' \u2022\u2022\u2022 \u2022\u2022\u2022\u2022';
  document.getElementById('r2amt').textContent = peso(amt);
  document.getElementById('r2tot').textContent = peso(amt);
  document.getElementById('r2ref').textContent = String(Date.now()).slice(-13);
  showPage('send2');
});
document.getElementById('sConfirm').addEventListener('click', () => { showPage('home'); toast('Express Send \u2014 sent!'); });
document.getElementById('poGo').addEventListener('click', () => toast('Redirecting to merchant \u2014 coming soon'));

// ===== GLoan =====
const glRange = document.getElementById('glRange'), glAmt = document.getElementById('glAmt');
let glPlan = document.querySelector('#glPlans .glplan.on');
function glRender() {
  glAmt.textContent = peso(+glRange.value);
  document.querySelectorAll('#glPlans .glplan').forEach(el => {
    const P = +glRange.value, n = +el.dataset.n, r = +el.dataset.r / 100;
    el.querySelector('.gmo').textContent = peso(P * (1 + r * n) / n) + '/mo';
    el.classList.toggle('on', el === glPlan);
  });
}
glRange.addEventListener('input', () => { glRender(); });
document.querySelectorAll('#glPlans .glplan').forEach(el => el.addEventListener('click', () => { glPlan = el; glRender(); }));
glRender();
document.getElementById('glGo').addEventListener('click', () => toast('GLoan \u2014 coming soon'));

// ===== GGives =====
let ggPlan = document.querySelector('#ggPlans .glplan.on');
function ggRender() {
  const P = 30000;
  document.querySelectorAll('#ggPlans .glplan').forEach(el => {
    const n = +el.dataset.n, r = +el.dataset.r / 100;
    el.querySelector('.gmo').textContent = peso(P * (1 + r * n) / n) + '/mo';
    el.classList.toggle('on', el === ggPlan);
  });
}
document.querySelectorAll('#ggPlans .glplan').forEach(el => el.addEventListener('click', () => { ggPlan = el; ggRender(); }));
ggRender();
const ggAgree = document.getElementById('ggAgree'), ggGo = document.getElementById('ggGo');
ggAgree.addEventListener('change', () => ggGo.classList.toggle('dis', !ggAgree.checked));
ggGo.addEventListener('click', () => { if (!ggAgree.checked) { toast('Agree to the terms first'); return; } toast('GGives \u2014 coming soon'); });
