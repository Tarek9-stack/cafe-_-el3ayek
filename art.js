/* =====================================================
   Café Manager - Visual layer
   SVG illustrations, hero banner, parallax, 3D tilt and
   count-up numbers. Loads after app.js and wraps render()
   so the app logic is untouched.
   ===================================================== */
(function () {
  /* ---------- Shared gradients ---------- */
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="gCup" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffaf2"/><stop offset="1" stop-color="#e6cfb2"/></linearGradient>
    <linearGradient id="gCof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b56a35"/><stop offset="1" stop-color="#4a230d"/></linearGradient>
    <linearGradient id="gTea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0bf55"/><stop offset="1" stop-color="#b96f17"/></linearGradient>
    <linearGradient id="gJuice" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb347"/><stop offset="1" stop-color="#ff6f12"/></linearGradient>
    <linearGradient id="gCake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b4a2b"/><stop offset="1" stop-color="#43200f"/></linearGradient>
    <linearGradient id="gBread" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6cb85"/><stop offset="1" stop-color="#d48a33"/></linearGradient>
  </defs></svg>`;

  /* ---------- Illustrations (viewBox 0 0 64 64) ---------- */
  const cupG = (liq) => `<ellipse cx="30" cy="57" rx="22" ry="4" fill="rgba(0,0,0,.15)"/>
    <path d="M10 26h40v8a18 18 0 0 1-18 18h-4A18 18 0 0 1 10 34z" fill="url(#gCup)"/>
    <path d="M50 29h3a6 6 0 0 1 0 13h-5" fill="none" stroke="#e6cfb2" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="30" cy="26" rx="20" ry="4.5" fill="url(#${liq})"/>
    <path class="steam" d="M22 18c-3-4 3-6 0-11"/><path class="steam" d="M30 18c-3-4 3-6 0-11"/><path class="steam" d="M38 18c-3-4 3-6 0-11"/>`;
  const svg = (inner) => `<svg viewBox="0 0 64 64">${inner}</svg>`;
  const ICONS = {
    coffee: svg(cupG('gCof')),
    tea: svg(cupG('gTea') + '<path d="M30 28v12" stroke="#c9a37a" stroke-width="1.5"/><rect x="26" y="38" width="8" height="6" rx="1.5" fill="#fff" stroke="#c9a37a"/>'),
    glass: svg(`<path d="M16 12h32l-4 40a5 5 0 0 1-5 4H25a5 5 0 0 1-5-4z" fill="rgba(255,255,255,.4)" stroke="#cfa77a" stroke-width="2"/>
      <path d="M19 26h26l-2.6 26a3 3 0 0 1-3 2.6H24.6a3 3 0 0 1-3-2.6z" fill="url(#gJuice)"/>
      <rect x="24" y="30" width="9" height="9" rx="2" fill="rgba(255,255,255,.55)" transform="rotate(-12 28 34)"/>
      <rect x="33" y="38" width="8" height="8" rx="2" fill="rgba(255,255,255,.45)" transform="rotate(10 37 42)"/>
      <path d="M38 20L46 3" stroke="#e5484d" stroke-width="3.5" stroke-linecap="round"/><circle cx="49" cy="14" r="6" fill="#ffb347"/>`),
    cake: svg(`<ellipse cx="32" cy="56" rx="26" ry="4" fill="rgba(0,0,0,.15)"/><path d="M6 36h52v14a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z" fill="url(#gCake)"/>
      <path d="M6 30h52v8c-4 4-8-2-13 2s-9-2-13 2-9-2-13 2-9-2-13 0z" fill="#fff3e2"/>
      <path d="M8 22a4 4 0 0 1 4-4h40a4 4 0 0 1 4 4v10H8z" fill="url(#gCake)"/><circle cx="32" cy="14" r="6" fill="#e5484d"/>
      <path d="M32 8c1-4 4-5 6-5" stroke="#3b7a3b" stroke-width="2" fill="none" stroke-linecap="round"/>`),
    sandwich: svg(`<ellipse cx="32" cy="57" rx="26" ry="4" fill="rgba(0,0,0,.15)"/><path d="M8 28c0-12 10-18 24-18s24 6 24 18z" fill="url(#gBread)"/>
      <path d="M6 30h52c2 3-2 6-5 4-3 3-6 1-9 4-3-3-6 1-9-1-3 3-6-1-9 1-3-2-6 1-9-1-3 1-6-1-8-3z" fill="#5fb85a"/>
      <rect x="8" y="36" width="48" height="6" rx="3" fill="#e5484d"/><path d="M8 43h48l-6 6H14z" fill="#ffc83d"/>
      <path d="M8 48h48v2a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z" fill="url(#gBread)"/>`)
  };
  function iconFor(name) {
    const n = String(name).toLowerCase();
    if (/tea/.test(n)) return ICONS.tea;
    if (/juice|iced|cold|smoothie|lemon/.test(n)) return ICONS.glass;
    if (/cake|cheese|dessert|brownie|cookie/.test(n)) return ICONS.cake;
    if (/sandwich|club|burger|toast|food/.test(n)) return ICONS.sandwich;
    return ICONS.coffee;
  }

  /* ---------- Inject icons into every menu card (also search results) ---------- */
  const baseCards = cardsHTML;
  cardsHTML = function () {
    return baseCards().replace(/(<button class="item"[^>]*>)<b>([^<]*)<\/b>/g,
      (m, open, name) => `${open}<span class="ico">${iconFor(name)}</span><b>${name}</b>`);
  };

  /* ---------- Hero banner ---------- */
  const HERO_ART = `<svg viewBox="0 0 320 210" aria-hidden="true">
    <g class="ly2"><circle cx="40" cy="40" r="3" fill="#f0b27a" class="twinkle"/><circle cx="285" cy="60" r="2.5" fill="#fff" class="twinkle" style="animation-delay:-1s"/>
      <circle cx="260" cy="170" r="3" fill="#f0b27a" class="twinkle" style="animation-delay:-1.8s"/>
      <ellipse cx="30" cy="150" rx="9" ry="14" fill="#7a4222" transform="rotate(-25 30 150)"/><ellipse cx="290" cy="120" rx="8" ry="12" fill="#5a2e14" transform="rotate(30 290 120)"/></g>
    <g class="ly1"><g class="float"><circle cx="160" cy="105" r="88" fill="rgba(255,255,255,.06)"/>
      <g transform="translate(60 6) scale(3.2)">${cupG('gCof')}</g></g></g></svg>`;

  function heroHTML() {
    const h = new Date().getHours(), greet = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    const today = new Date().toLocaleDateString('en-CA'), os = db.orders.filter((o) => o.date === today);
    const rev = os.reduce((s, o) => s + o.total, 0), low = db.items.filter((i) => i.stock <= 5).length;
    const chips = [['Orders today', os.length], ['Menu items', db.items.length], ['Low stock', low]];
    if (user.role === 'admin') chips.splice(1, 0, ['Revenue', money(rev) + ' ' + CURRENCY]);
    return `<section class="hero"><div><h2>${greet}, ${esc(user.name)}</h2>
      <p>Fresh coffee, fast service and a clear view of your café, all in one place.</p>
      <div class="hero-chips">${chips.map((c) => `<div class="hc">${c[0]}<b>${c[1]}</b></div>`).join('')}</div></div>
      <div class="hero-art">${HERO_ART}</div></section>`;
  }

  const CHECK = `<svg class="ok-check" viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="none" stroke="var(--ok)" stroke-width="3"/>
    <path d="M19 33l9 9 18-20" fill="none" stroke="var(--ok)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  /* ---------- Numbers count up ---------- */
  function countUp() {
    document.querySelectorAll('.stat b').forEach((el) => {
      const text = el.textContent, v = parseFloat(text);
      if (isNaN(v)) return;
      const dec = (text.split('.')[1] || '').length, t0 = performance.now();
      (function step(now) {
        const p = Math.min(1, (now - t0) / 900);
        el.textContent = (v * (1 - Math.pow(1 - p, 3))).toFixed(dec);
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    });
  }

  /* ---------- Background art (built once) ---------- */
  function buildBackground() {
    document.body.insertAdjacentHTML('afterbegin', DEFS);
    const bg = document.createElement('div');
    bg.className = 'bg-art';
    bg.innerHTML = '<i class="blob b1"></i><i class="blob b2"></i><i class="blob b3"></i>';
    for (let i = 0; i < 16; i++) {
      const b = document.createElement('i');
      b.className = 'bean';
      b.style.left = Math.random() * 100 + '%';
      b.style.animationDuration = 18 + Math.random() * 22 + 's';
      b.style.animationDelay = -Math.random() * 30 + 's';
      bg.appendChild(b);
    }
    document.body.prepend(bg);
  }

  /* ---------- Decorate after every render ---------- */
  let prevTab = null;
  function decorate() {
    const app = document.querySelector('#app');
    if (!user) {
      const login = app.querySelector('.login');
      if (login) login.insertAdjacentHTML('afterbegin', `<div class="login-art">${ICONS.coffee}</div>`);
      return;
    }
    const nav = app.querySelector('nav');
    if (nav) nav.insertAdjacentHTML('afterend', heroHTML());
    const modal = app.querySelector('.modal .box');
    if (modal) modal.insertAdjacentHTML('afterbegin', CHECK);
    if (tab !== prevTab) { countUp(); prevTab = tab; }
  }

  const baseRender = render;
  render = function () { baseRender(); decorate(); };

  /* ---------- Mouse effects: hero parallax, card tilt and spotlight ---------- */
  document.addEventListener('mousemove', (e) => {
    const hero = document.querySelector('.hero');
    if (hero) {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3));
      hero.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3));
    }
    const it = e.target.closest && e.target.closest('.item');
    if (it) {
      const r = it.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      it.style.setProperty('--mx', x * 100 + '%');
      it.style.setProperty('--my', y * 100 + '%');
      it.style.setProperty('--rx', ((.5 - y) * 10).toFixed(1) + 'deg');
      it.style.setProperty('--ry', ((x - .5) * 10).toFixed(1) + 'deg');
    }
  });

  buildBackground();
  render();
})();
