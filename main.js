import * as THREE from 'three';
import {
  CLUSTERS, ART8, ARTICLES, RQS, TERMS, COURTS, SW175, WRITS, CASES, DOCTRINE, INSTS, TREATIES,
  GAP6, HEX, FINDINGS, ANSWERS, REC_GROUPS, RECS, CAMS
} from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;

/* ------------------------------------------------------------------ state */
const state = {
  slide: 0, scene: 'hero', cam: 'hero',
  cluster: -1, art: null,           // pillars
  court: 'fcc',                      // courts
  case: 0,                           // helix
  hex: 0,                            // hex
  recGroup: -1, recAll: true,        // recs
  treaty: -1, inst: -1,              // network
  pointer: { x: 0, y: 0 }
};

/* ------------------------------------------------------------ UI builders */
function buildUI() {
  // 5 research-question flip cards
  $('#rqFlips').innerHTML = RQS.map((r, i) =>
    `<button class="flip" type="button" aria-label="${r.k}: tap to flip"><div>
      <span class="f"><b>${r.k}</b>${r.q}</span><span class="b">${r.a}</span></div></button>`).join('');
  $$('#rqFlips .flip').forEach(b => b.addEventListener('click', () => b.classList.toggle('on')));

  // key terms
  const tdef = document.createElement('div'); tdef.className = 'termdef'; tdef.textContent = 'Tap a term to see how the dissertation defines it.';
  $('#terms').innerHTML = TERMS.map((t, i) => `<button class="term" type="button" data-i="${i}">${t[0]}</button>`).join('');
  $('#terms').after(tdef);
  $$('#terms .term').forEach(b => b.addEventListener('click', () => {
    $$('#terms .term').forEach(x => x.classList.toggle('on', x === b));
    const t = TERMS[+b.dataset.i]; tdef.innerHTML = `<b>${t[0]}.</b> ${t[1]}`;
  }));

  // cluster tabs + article chips
  const cl = $('#clusters');
  cl.innerHTML = `<button type="button" class="on" data-i="-1" style="--c:#e9eef7">All rights</button>` +
    CLUSTERS.map((c, i) => `<button type="button" data-i="${i}" style="--c:${c.c}">${c.name}</button>`).join('');
  cl.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    selectCluster(+b.dataset.i);
  });
  const chips = $('#artChips');
  const all = [ART8, ...ARTICLES];
  chips.innerHTML = all.map(a => `<button type="button" data-n="${a.n}" style="--c:${a.c < 0 ? '#e9eef7' : CLUSTERS[a.c].c}">Art. ${a.n}</button>`).join('');
  chips.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    selectArticle(b.dataset.n, true);
  });
  selectArticle('8');

  // courts
  const ct = $('#courtTabs');
  ct.innerHTML = Object.entries(COURTS).map(([k, v]) => `<button type="button" data-k="${k}" style="--c:${v.c}">${v.name}</button>`).join('');
  ct.addEventListener('click', e => { const b = e.target.closest('button'); if (b) selectCourt(b.dataset.k); });
  selectCourt('fcc');
  $('#sw175').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#sw175 button').forEach(x => x.classList.toggle('on', x === b));
    setSw(b.dataset.k);
  });
  setSw('3');
  $('#writs').innerHTML = WRITS.map(w => `<div class="card tilt"><h3>${w[0]}</h3><p>${w[1]}</p></div>`).join('');

  // timeline + case
  const tl = $('#timeline');
  tl.innerHTML = CASES.map((c, i) => `<button type="button" class="${c.am ? 'am' : ''}" data-i="${i}" style="--c:#${c.col.toString(16).padStart(6, '0')}"><b>${c.y}</b>${c.short}</button>`).join('');
  tl.addEventListener('click', e => { const b = e.target.closest('button'); if (b) selectCase(+b.dataset.i); });
  selectCase(0);
  $('#dtable').innerHTML = DOCTRINE.map(d => `<div><b>${d[0]}</b><span>${d[1]}</span></div>`).join('');

  // institutions, treaties, gap
  $('#insts').innerHTML = INSTS.map((x, i) => `<div class="card tilt" data-i="${i}"><h3>${x.n}</h3><p><b>${x.t}</b></p><p>${x.d}</p></div>`).join('');
  $$('#insts .card').forEach(c => {
    c.addEventListener('pointerenter', () => state.inst = +c.dataset.i);
    c.addEventListener('pointerleave', () => state.inst = -1);
  });
  $('#treaties').innerHTML = TREATIES.map((t, i) =>
    `<button type="button" class="tr" data-i="${i}"><span class="y">${t[0]}</span><span><b>${t[1]} — ${t[2]}</b><span>${t[3]}</span></span></button>`).join('');
  $$('#treaties .tr').forEach(b => {
    const on = () => { state.treaty = +b.dataset.i; $$('#treaties .tr').forEach(x => x.classList.toggle('on', x === b)); };
    b.addEventListener('pointerenter', on); b.addEventListener('focus', on); b.addEventListener('click', on);
    b.addEventListener('pointerleave', () => { state.treaty = -1; b.classList.remove('on'); });
  });
  $('#gap6').innerHTML = GAP6.map(g => `<div><b>${g[0].toUpperCase()}</b>${g[1]}</div>`).join('');

  // hex
  const hx = $('#hexTabs');
  hx.innerHTML = HEX.map((h, i) => `<button type="button" data-i="${i}" style="--c:${h.c}">${h.n}</button>`).join('');
  hx.addEventListener('click', e => { const b = e.target.closest('button'); if (b) selectHex(+b.dataset.i); });
  selectHex(0);

  // findings
  $('#findings').innerHTML = FINDINGS.map((f, i) =>
    `<div class="acc ${i === 0 ? 'on' : ''}"><button type="button" aria-expanded="${i === 0}"><i>${i + 1}</i>${f[0]}</button><div class="body"><p>${f[1]}</p></div></div>`).join('');
  $$('#findings .acc').forEach(a => a.querySelector('button').addEventListener('click', () => {
    const on = !a.classList.contains('on');
    $$('#findings .acc').forEach(x => { x.classList.remove('on'); x.querySelector('button').setAttribute('aria-expanded', 'false'); });
    if (on) { a.classList.add('on'); a.querySelector('button').setAttribute('aria-expanded', 'true'); }
  }));
  $('#answers').innerHTML = ANSWERS.map(a => `<div class="card tilt"><h3>${a[0]}</h3><p>${a[1]}</p></div>`).join('');

  // recommendations
  const rt = $('#recTabs');
  rt.innerHTML = `<button type="button" class="on" data-i="-1" style="--c:#e9eef7">All 21</button>` +
    REC_GROUPS.map((g, i) => `<button type="button" data-i="${i}" style="--c:${g.c}">${g.name}</button>`).join('');
  rt.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#recTabs button').forEach(x => x.classList.toggle('on', x === b));
    state.recGroup = +b.dataset.i; renderRecs();
  });
  renderRecs();
}

function selectCluster(i) {
  state.cluster = i; state.art = null;
  $$('#clusters button').forEach(b => b.classList.toggle('on', +b.dataset.i === i));
  $$('#artChips button').forEach(b => {
    const a = [ART8, ...ARTICLES].find(x => x.n === b.dataset.n);
    b.classList.remove('on');
    b.classList.toggle('dim', i >= 0 && a.c !== i);
  });
  const info = $('#artInfo');
  if (i < 0) { selectArticle('8'); return; }
  info.style.setProperty('--c', CLUSTERS[i].c);
  const list = ARTICLES.filter(a => a.c === i).map(a => `Art. ${a.n}`).join(' · ');
  info.innerHTML = `<span class="tag">${CLUSTERS[i].sec} · cluster</span><h4>${CLUSTERS[i].name}</h4><p>${list}</p><p>Tap an article chip, or a glowing pillar in the scene, for its meaning.</p>`;
}
function selectArticle(n, fromChip) {
  const a = [ART8, ...ARTICLES].find(x => x.n === n); if (!a) return;
  state.art = n; if (a.c >= 0) state.cluster = a.c; else if (!fromChip) state.cluster = -1; else state.cluster = -1;
  $$('#clusters button').forEach(b => b.classList.toggle('on', +b.dataset.i === state.cluster));
  $$('#artChips button').forEach(b => {
    const x = [ART8, ...ARTICLES].find(y => y.n === b.dataset.n);
    b.classList.toggle('on', b.dataset.n === n);
    b.classList.toggle('dim', state.cluster >= 0 && x.c !== state.cluster && x.c !== -1);
  });
  const info = $('#artInfo'); const col = a.c < 0 ? '#e9eef7' : CLUSTERS[a.c].c;
  info.style.setProperty('--c', col);
  info.innerHTML = `<span class="tag">${a.c < 0 ? 'The core' : CLUSTERS[a.c].name}</span><h4>Article ${a.n} — ${a.t}</h4><p>${a.d}</p>`;
}
function selectCourt(k) {
  state.court = k; const c = COURTS[k];
  $$('#courtTabs button').forEach(b => b.classList.toggle('on', b.dataset.k === k));
  const i = $('#courtInfo'); i.style.setProperty('--c', c.c);
  i.innerHTML = `<span class="tag">${c.tag}</span><h4>${c.name}</h4>${c.p.map(x => `<p>${x}</p>`).join('')}`;
}
function setSw(k) {
  const s = SW175[k]; const i = $('#swInfo');
  i.innerHTML = `<h4>${s.h}</h4>${s.p.map(x => `<p>${x}</p>`).join('')}`;
}
function selectCase(i) {
  state.case = i; const c = CASES[i];
  $$('#timeline button').forEach(b => b.classList.toggle('on', +b.dataset.i === i));
  $('#caseCard').innerHTML = `<h4>${c.short}${c.am ? '' : ' v. Federation / State'}</h4><div class="cite">${c.cite} · ${c.y}</div>
    <dl><div><dt>Issue</dt><dd>${c.issue}</dd></div><div><dt>Background</dt><dd>${c.facts}</dd></div>
    <div><dt>Principle</dt><dd>${c.principle}</dd></div><div><dt>Contribution</dt><dd>${c.contrib}</dd></div>
    <div class="today"><dt>Read it today</dt><dd>${c.today}</dd></div></dl>`;
  if (c.am) $('#caseCard h4').textContent = c.short;
  else $('#caseCard h4').textContent = c.short === 'Asma Jilani' ? 'Asma Jilani v Government of Punjab'
    : c.short === 'Manzoor Elahi' ? 'Manzoor Elahi v Federation of Pakistan'
    : c.short === 'Benazir Bhutto' ? 'Benazir Bhutto v Federation of Pakistan'
    : c.short === 'Darshan Masih' ? 'Darshan Masih v State'
    : c.short === 'Shehla Zia' ? 'Shehla Zia v WAPDA'
    : c.short === 'Al-Jehad Trust' ? 'Al-Jehad Trust v Federation of Pakistan'
    : 'District Bar Association, Rawalpindi v Federation of Pakistan';
}
function selectHex(i) {
  state.hex = i; const h = HEX[i];
  $$('#hexTabs button').forEach(b => b.classList.toggle('on', +b.dataset.i === i));
  const info = $('#hexInfo'); info.style.setProperty('--c', h.c);
  info.innerHTML = `<span class="tag">${h.art}</span><h4>${h.n}</h4>${h.p.map(x => `<p>${x}</p>`).join('')}`;
}
function renderRecs() {
  $('#recList').innerHTML = RECS.map((r, i) => ({ r, i })).filter(({ r }) => state.recGroup < 0 || r[0] === state.recGroup)
    .map(({ r, i }) => `<li style="--c:${REC_GROUPS[r[0]].c}"><i>${i + 1}</i><span><b>${r[1]}</b>${r[2]}</span></li>`).join('');
}

/* ------------------------------------------------------- page mechanics */
const slides = $$('.slide');
function initPage() {
  slides.forEach((s, i) => { if (!s.id) s.id = 'top-' + i; });
  const items = slides.map((s, i) => ({ id: i === 0 ? 'top' : s.id, title: s.dataset.title }));
  $('#rail').innerHTML = items.map(it => `<a href="#${it.id}" aria-label="${it.title}"><span>${it.title}</span></a>`).join('');
  $('#menuList').innerHTML = items.map(it => `<li><a href="#${it.id}">${it.title}</a></li>`).join('');

  // menu
  const menu = $('#menu'), mb = $('#menuBtn');
  const toggle = open => { menu.hidden = !open; mb.setAttribute('aria-expanded', open); };
  mb.addEventListener('click', () => toggle(menu.hidden));
  $('#menuClose').addEventListener('click', () => toggle(false));
  menu.addEventListener('click', e => { if (e.target.closest('a')) toggle(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });

  // reveal + meter
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); }
  }), { threshold: 0.08 });
  $$('.reveal').forEach(r => io.observe(r));
  const mio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); }), { threshold: 0.4 });
  mio.observe($('#meter'));

  // counters
  $$('[data-count]').forEach(el => {
    const to = +el.dataset.count; const t0 = performance.now() + 500;
    const tick = t => { const k = Math.min(1, Math.max(0, (t - t0) / 1200)); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick); };
    reduce ? (el.textContent = to) : requestAnimationFrame(tick);
  });

  // 3D tilt on cards
  if (!coarse && !reduce) {
    document.addEventListener('pointermove', e => {
      const el = e.target.closest && e.target.closest('.tilt'); if (!el) return;
      const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5; const y = (e.clientY - r.top) / r.height - .5;
      el.style.transform = `perspective(700px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) translateZ(6px)`;
    });
    document.addEventListener('pointerout', e => { const el = e.target.closest && e.target.closest('.tilt'); if (el && !el.contains(e.relatedTarget)) el.style.transform = ''; });
  }

  // scroll tracking
  const bar = $('#progress i'); const dots = $$('#rail a');
  let ticking = false;
  const onScroll = () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const vh = innerHeight; const max = document.documentElement.scrollHeight - vh;
      const p = max > 0 ? scrollY / max : 0; bar.style.width = (p * 100).toFixed(2) + '%'; state.scroll = p;
      let cur = 0;
      slides.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top <= vh * 0.55 && r.bottom > vh * 0.55) cur = i; });
      if (cur !== state.slide || state.scene === undefined) { state.slide = cur; }
      const sc = slides[cur].dataset.scene; state.scene = sc;
      state.cam = sc === 'recs-all' ? 'recs' : sc;
      state.recAll = sc === 'recs-all';
      dots.forEach((d, i) => d.classList.toggle('on', i === cur));
    });
  };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();

  // keyboard slide nav
  const go = d => { const n = Math.max(0, Math.min(slides.length - 1, state.slide + d)); slides[n].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); };
  addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if (e.key === 'ArrowRight' || e.key === 'j') go(1);
    if (e.key === 'ArrowLeft' || e.key === 'k') go(-1);
  });

  // auto tour
  let timer = null; const btn = $('#tourBtn'), lab = $('#tourLabel');
  const stop = () => { if (!timer) return; clearInterval(timer); timer = null; btn.setAttribute('aria-pressed', 'false'); lab.textContent = 'Auto-tour'; };
  const step = () => {
    const s = slides[state.slide]; const r = s.getBoundingClientRect();
    if (r.bottom > innerHeight * 1.2) scrollBy({ top: innerHeight * 0.7, behavior: reduce ? 'auto' : 'smooth' });
    else if (state.slide < slides.length - 1) slides[state.slide + 1].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    else { stop(); }
  };
  const start = () => { if (timer) return; btn.setAttribute('aria-pressed', 'true'); lab.textContent = 'Stop tour'; timer = setInterval(step, 7500); setTimeout(step, 600); };
  const flip = () => timer ? stop() : start();
  btn.addEventListener('click', flip); $('#tourBtn2').addEventListener('click', flip);
  ['wheel', 'touchstart', 'keydown'].forEach(ev => addEventListener(ev, e => { if (timer && !(e.target.closest && e.target.closest('#tourBtn'))) stop(); }, { passive: true }));
}

/* --------------------------------------------------------------- 3D scene */
function initGL() {
  const canvas = $('#gl');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !coarse, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { document.body.classList.add('nogl'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x060b14, 0.028);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 120);
  const root = new THREE.Group(); scene.add(root);

  scene.add(new THREE.AmbientLight(0xffffff, 0.8));
  const dl = new THREE.DirectionalLight(0xffffff, 2.2); dl.position.set(3, 6, 5); scene.add(dl);
  const pl1 = new THREE.PointLight(0x19c37d, 60, 24); pl1.position.set(-5, 2, 4); scene.add(pl1);
  const pl2 = new THREE.PointLight(0xe8c170, 60, 24); pl2.position.set(5, -2, 5); scene.add(pl2);

  const glow = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  })();

  /* group registry with cross-fading */
  const groups = {};
  const mk = name => { const g = new THREE.Group(); g.userData = { mats: [], fade: 0 }; g.visible = false; root.add(g); groups[name] = g; return g; };
  const reg = (g, m, base = 1) => { m.transparent = true; m.userData.base = base; m.userData.tb = base; m.opacity = 0; if (m.blending === THREE.AdditiveBlending) m.depthWrite = false; g.userData.mats.push(m); return m; };
  const halo = (g, color, scale, op = .6) => {
    const s = new THREE.Sprite(reg(g, new THREE.SpriteMaterial({ map: glow, color, blending: THREE.AdditiveBlending, depthWrite: false }), op));
    s.scale.setScalar(scale); g.add(s); return s;
  };
  const std = (g, color, em = .5, op = 1, extra = {}) => reg(g, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: em, metalness: .35, roughness: .35, ...extra }), op);
  const basic = (g, color, op = 1, wire = false) => reg(g, new THREE.MeshBasicMaterial({ color, wireframe: wire }), op);
  const lineMat = (g, color, op = .4) => reg(g, new THREE.LineBasicMaterial({ color, blending: THREE.AdditiveBlending }), op);

  /* global starfield */
  const starN = coarse ? 900 : 1900; const sp = new Float32Array(starN * 3);
  for (let i = 0; i < starN; i++) {
    const r = 18 + Math.random() * 40, a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1);
    sp[i * 3] = r * Math.sin(b) * Math.cos(a); sp[i * 3 + 1] = r * Math.cos(b); sp[i * 3 + 2] = r * Math.sin(b) * Math.sin(a);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ map: glow, size: .55, transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xaecbff, fog: false }));
  scene.add(stars);

  /* ---------------- HERO ---------------- */
  const gH = mk('hero'); const heroRings = [];
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 1), basic(gH, 0x19c37d, .85, true)); gH.add(core);
  const core2 = new THREE.Mesh(new THREE.OctahedronGeometry(.62), std(gH, 0xe8c170, .9)); gH.add(core2);
  halo(gH, 0x19c37d, 6, .45);
  [[2.1, 0xe8c170], [2.7, 0x5aa9ff], [3.3, 0x19c37d]].forEach(([r, c], i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, .014, 8, 180), basic(gH, c, .8));
    m.rotation.set(1.1 + i * .5, i * .8, 0); heroRings.push(m); gH.add(m);
    const sph = new THREE.Mesh(new THREE.SphereGeometry(.11, 16, 16), std(gH, c, 1.2)); m.add(sph); sph.position.set(r, 0, 0); sph.userData.r = r;
  });
  // orbiting 21 small "rights" dots
  const dotsG = new THREE.Group(); gH.add(dotsG);
  for (let i = 0; i < 21; i++) {
    const a = i / 21 * 6.283; const m = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 10), std(gH, 0xffffff, 1, .8));
    m.position.set(Math.cos(a) * 4.6, Math.sin(a * 3) * .6, Math.sin(a) * 4.6); dotsG.add(m);
  }

  /* ---------------- GAP ---------------- */
  const gG = mk('gap');
  const N = 22, S = 11;
  const gridGeo = () => {
    const pos = new Float32Array(N * N * 3); const idx = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const k = i * N + j; pos[k * 3] = (i / (N - 1) - .5) * S * 1.5; pos[k * 3 + 2] = (j / (N - 1) - .5) * S;
      if (i < N - 1) idx.push(k, k + N); if (j < N - 1) idx.push(k, k + 1);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); return g;
  };
  const topGrid = new THREE.LineSegments(gridGeo(), lineMat(gG, 0x19c37d, .75)); topGrid.position.y = 2.2; gG.add(topGrid);
  const botGeo = gridGeo(); const botGrid = new THREE.LineSegments(botGeo, lineMat(gG, 0xff6b8a, .7)); botGrid.position.y = -2.2; gG.add(botGrid);
  const botBase = botGeo.attributes.position.array.slice();
  const topGeo = topGrid.geometry; const topBase = topGeo.attributes.position.array.slice();
  const gapPillars = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.17, .22, 4.4, 20), std(gG, 0xe8c170, .55, .95));
    m.position.set((i - 2) * 1.55, 0, Math.sin(i * 1.3) * 1.4); gG.add(m); gapPillars.push(m);
    const h = halo(gG, 0xe8c170, 1.1, .6); h.position.set(m.position.x, 2.2, m.position.z);
    const h2 = halo(gG, 0xe8c170, .9, .4); h2.position.set(m.position.x, -2.2, m.position.z);
  }
  const mkRain = (n, col, size, op) => {
    const p = new Float32Array(n * 3), v = new Float32Array(n), stop = new Float32Array(n);
    for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * 15; p[i * 3 + 1] = -2.2 + Math.random() * 4.4; p[i * 3 + 2] = (Math.random() - .5) * 8; v[i] = .5 + Math.random() * 1; stop[i] = -.2 + Math.random() * 1.4; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(g, reg(gG, new THREE.PointsMaterial({ map: glow, color: col, size, blending: THREE.AdditiveBlending }), op));
    pts.userData = { v, stop }; gG.add(pts); return pts;
  };
  const rainLost = mkRain(coarse ? 50 : 90, 0x19c37d, .32, .85);
  const rainOk = mkRain(coarse ? 24 : 44, 0xe8c170, .4, 1);
  // make "ok" rain follow pillar columns
  { const a = rainOk.geometry.attributes.position.array; for (let i = 0; i < a.length / 3; i++) { const p = gapPillars[i % 5].position; a[i * 3] = p.x + (Math.random() - .5) * .5; a[i * 3 + 2] = p.z + (Math.random() - .5) * .5; rainOk.userData.stop[i] = -2.1; } }

  /* ---------------- PILLARS (Arts 8–28) ---------------- */
  const gP = mk('pillars'); const pillars = []; const pickP = [];
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 4.7, 90), reg(gP, new THREE.MeshBasicMaterial({ color: 0x1b3558, side: THREE.DoubleSide }), .55));
  ring.rotation.x = -Math.PI / 2; ring.position.y = -.8; gP.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.7, .015, 8, 160), basic(gP, 0xe8c170, .8)); ring2.rotation.x = Math.PI / 2; ring2.position.y = -.79; gP.add(ring2);
  const p8 = new THREE.Mesh(new THREE.OctahedronGeometry(.85), std(gP, 0xffffff, .8)); p8.position.y = .4; p8.userData = { kind: 'art', n: '8' }; gP.add(p8); pickP.push(p8);
  const p8w = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), basic(gP, 0xe8c170, .55, true)); p8w.position.y = .4; gP.add(p8w);
  halo(gP, 0xffffff, 4.2, .5).position.y = .4;
  const spokes = [];
  ARTICLES.forEach((a, i) => {
    const ang = i / ARTICLES.length * Math.PI * 2; const h = 1.1 + .95 * Math.abs(Math.sin(i * 1.7 + 1));
    const col = CLUSTERS[a.c].hex; const m = std(gP, col, .35, 1);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(.2, .26, h, 24), m);
    mesh.position.set(Math.cos(ang) * 3.7, -.8 + h / 2, Math.sin(ang) * 3.7);
    mesh.userData = { kind: 'art', n: a.n, c: a.c, h, base: mesh.position.y }; gP.add(mesh); pillars.push(mesh); pickP.push(mesh);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(.16, 14, 14), std(gP, col, 1.2, 1)); cap.position.set(0, h / 2 + .18, 0); mesh.add(cap); mesh.userData.cap = cap;
    const lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, .4, 0), new THREE.Vector3(mesh.position.x, -.8 + h, mesh.position.z)]);
    const ln = new THREE.Line(lg, lineMat(gP, col, .22)); gP.add(ln); spokes.push(ln);
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 9, 8, 1, true), reg(gP, new THREE.MeshBasicMaterial({ color: 0xffffff, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), .0));
  gP.add(beam);

  /* ---------------- COURTS ---------------- */
  const gC = mk('courts'); const slabs = {};
  [['fcc', 1.8, 0xe8c170], ['sc', 0, 0x5aa9ff], ['hc', -1.8, 0x19c37d]].forEach(([k, y, c]) => {
    const w = k === 'fcc' ? 3.6 : k === 'sc' ? 4.4 : 5.2;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, .42, w * .62), std(gC, c, .25, .9)); slab.position.y = y; gC.add(slab);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(slab.geometry), lineMat(gC, 0xffffff, .55)); slab.add(edges);
    const col = [];
    for (let i = 0; i < 4; i++) {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 1.2, 12), std(gC, c, .4, .7)); cyl.position.set((i % 2 ? 1 : -1) * w * .36, .8, (i < 2 ? 1 : -1) * w * .2); slab.add(cyl); col.push(cyl);
    }
    slab.userData = { y, c, edges }; slabs[k] = slab;
  });
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(3.6, .03, 8, 120), basic(gC, 0xffffff, .9)); hoop.rotation.x = Math.PI / 2; gC.add(hoop);
  halo(gC, 0xe8c170, 7, .22);

  /* ---------------- HELIX (cases) ---------------- */
  const gX = mk('helix'); const nodes = []; const R = 2.4; const STEP = .86;
  const nPos = i => { const a = i * .82; return new THREE.Vector3(Math.cos(a) * R, (i - 4) * STEP, Math.sin(a) * R); };
  const curvePts = []; for (let t = -.6; t <= CASES.length - .4; t += .1) { const a = t * .82; curvePts.push(new THREE.Vector3(Math.cos(a) * R, (t - 4) * STEP, Math.sin(a) * R)); }
  gX.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts), 260, .022, 6, false), basic(gX, 0x19c37d, .55)));
  const curve2 = curvePts.map(p => new THREE.Vector3(-p.x, p.y, -p.z));
  gX.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve2), lineMat(gX, 0x5aa9ff, .35)));
  CASES.forEach((c, i) => {
    const geo = c.am ? new THREE.OctahedronGeometry(.34) : new THREE.IcosahedronGeometry(.28, 1);
    const m = new THREE.Mesh(geo, std(gX, c.col, .9, 1)); m.position.copy(nPos(i)); m.userData = { kind: 'case', i, a: i * .82, y: m.position.y };
    const h = halo(gX, c.col, 1.6, .6); m.add(h); gX.add(m); nodes.push(m);
  });

  /* ---------------- NETWORK ---------------- */
  const gN = mk('network'); const netNodes = { inst: [], tr: [] }; const netLines = { inst: [], tr: [] };
  const gapCore = new THREE.Mesh(new THREE.IcosahedronGeometry(.85, 1), basic(gN, 0xff6b8a, .85, true)); gN.add(gapCore);
  const gapIn = new THREE.Mesh(new THREE.SphereGeometry(.42, 24, 24), std(gN, 0xff6b8a, .9)); gN.add(gapIn);
  halo(gN, 0xff6b8a, 4.2, .5);
  const orb = (r, y) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, .01, 6, 140), basic(gN, 0xffffff, .22)); m.rotation.x = Math.PI / 2; m.position.y = y; gN.add(m); };
  orb(2.2, 0); orb(3.9, 0);
  INSTS.forEach((x, i) => {
    const a = Math.PI / 2 + i / 3 * Math.PI * 2; const m = new THREE.Mesh(new THREE.SphereGeometry(.3, 24, 24), std(gN, 0x19c37d, .9)); m.position.set(Math.cos(a) * 2.2, 0, Math.sin(a) * 2.2);
    m.add(halo(gN, 0x19c37d, 1.5, .55)); gN.add(m); netNodes.inst.push(m);
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), m.position.clone()]), lineMat(gN, 0x19c37d, .3)); gN.add(l); netLines.inst.push(l);
  });
  TREATIES.forEach((t, i) => {
    const a = i / TREATIES.length * Math.PI * 2; const m = new THREE.Mesh(new THREE.OctahedronGeometry(.27), std(gN, 0x5aa9ff, .9)); m.position.set(Math.cos(a) * 3.9, Math.sin(i * 1.9) * .7, Math.sin(a) * 3.9);
    m.add(halo(gN, 0x5aa9ff, 1.3, .5)); gN.add(m); netNodes.tr.push(m);
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), m.position.clone()]), lineMat(gN, 0x5aa9ff, .18)); gN.add(l); netLines.tr.push(l);
  });

  /* ---------------- HEX (challenges) ---------------- */
  const gX6 = mk('hex'); const hexNodes = []; const hexSpokes = [];
  const hub = new THREE.Mesh(new THREE.TorusGeometry(.75, .07, 16, 60), std(gX6, 0xffffff, .8)); gX6.add(hub);
  const hub2 = new THREE.Mesh(new THREE.TorusGeometry(.75, .07, 16, 60), std(gX6, 0xe8c170, .8)); hub2.rotation.y = Math.PI / 2; gX6.add(hub2);
  halo(gX6, 0xffffff, 3.6, .35);
  HEX.forEach((h, i) => {
    const a = Math.PI / 2 + i / 6 * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.42, 0), std(gX6, h.hex, .8)); m.position.set(Math.cos(a) * 3, Math.sin(a) * 3, 0);
    m.userData = { kind: 'hex', i }; m.add(halo(gX6, h.hex, 2, .55)); gX6.add(m); hexNodes.push(m);
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), m.position.clone()]), lineMat(gX6, h.hex, .3)); gX6.add(l); hexSpokes.push(l);
  });
  const perim = []; for (let i = 0; i <= 6; i++) perim.push(hexNodes[i % 6].position.clone());
  gX6.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(perim), lineMat(gX6, 0xffffff, .22)));

  /* ---------------- RECS ---------------- */
  const gR = mk('recs'); const recNodes = [];
  const rc = new THREE.Mesh(new THREE.SphereGeometry(.8, 32, 32), std(gR, 0x19c37d, .9)); gR.add(rc);
  halo(gR, 0x19c37d, 5, .5);
  const rcw = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 1), basic(gR, 0xffffff, .3, true)); gR.add(rcw);
  RECS.forEach((r, i) => {
    const k = i + .5, phi = Math.acos(1 - 2 * k / RECS.length), th = Math.PI * (1 + Math.sqrt(5)) * k; const R2 = 3.5;
    const m = new THREE.Mesh(new THREE.SphereGeometry(.2, 20, 20), std(gR, REC_GROUPS[r[0]].hex, .8)); m.position.set(R2 * Math.sin(phi) * Math.cos(th), R2 * Math.cos(phi), R2 * Math.sin(phi) * Math.sin(th));
    m.userData = { g: r[0] }; m.add(halo(gR, REC_GROUPS[r[0]].hex, 1.1, .5)); gR.add(m); recNodes.push(m);
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), m.position.clone()]), lineMat(gR, REC_GROUPS[r[0]].hex, .16)); gR.add(l); m.userData.line = l;
  });

  /* ---------------- sizing / camera ---------------- */
  const camPos = new THREE.Vector3(0, 0, 12), camLook = new THREE.Vector3();
  let W = 0, H = 0, offX = 0, offY = 0;
  const SIZES = { hero: 7.4, gap: 10.5, pillars: 8.6, courts: 7.6, helix: 7, network: 9, hex: 7.6, recs: 8.2, close: 8.6 };
  const resize = () => {
    W = innerWidth; H = innerHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize); resize();

  /* ---------------- pointer interaction ---------------- */
  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2(); let down = null; let hovered = null;
  const pickables = () => {
    if (state.scene === 'pillars' && gP.userData.fade > .5) return pickP;
    if (state.scene === 'helix' && gX.userData.fade > .5) return nodes;
    if (state.scene === 'hex' && gX6.userData.fade > .5) return hexNodes;
    return [];
  };
  const hit = e => {
    ndc.set(e.clientX / W * 2 - 1, -(e.clientY / H) * 2 + 1); ray.setFromCamera(ndc, camera);
    const list = pickables(); if (!list.length) return null;
    const hs = ray.intersectObjects(list, false); return hs.length ? hs[0].object : null;
  };
  addEventListener('pointermove', e => { state.pointer.x = e.clientX / W * 2 - 1; state.pointer.y = e.clientY / H * 2 - 1; });
  canvas.addEventListener('pointermove', e => { const o = hit(e); hovered = o; canvas.style.cursor = o ? 'pointer' : ''; });
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) { down = null; return; } down = null;
    const o = hit(e); if (!o) return; const u = o.userData;
    if (u.kind === 'art') selectArticle(u.n, false);
    else if (u.kind === 'case') selectCase(u.i);
    else if (u.kind === 'hex') selectHex(u.i);
  });

  /* ---------------- animation loop ---------------- */
  let last = performance.now(), elapsed = 0; let helixRot = 0, helixY = 0, visible = true;
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) { last = performance.now(); loop(); } });
  const lerp = THREE.MathUtils.lerp; const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
  const lerpAngle = (a, b, t) => { const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; };
  const groupFor = s => s === 'close' ? 'hero' : s === 'recs-all' ? 'recs' : s;

  function loop() {
    if (!visible) return;
    const now = performance.now(); const dt = Math.min((now - last) / 1000, .05); last = now; elapsed += dt; const t = elapsed;
    const want = groupFor(state.scene || 'hero');
    const desk = W > 900;
    const pr = desk ? Math.min(W * .62, (slides[state.slide].querySelector('.panel')?.offsetWidth || 700) + W * .06 + 20) : 0;

    // fades
    for (const k in groups) {
      const g = groups[k]; const u = g.userData; const tgt = k === want ? 1 : 0;
      u.fade = reduce ? tgt : damp(u.fade, tgt, 3.2, dt); g.visible = u.fade > .01;
      if (!g.visible) continue;
      g.scale.setScalar(.88 + .12 * u.fade);
      for (const m of u.mats) { if (m.userData.tb !== m.userData.base) m.userData.base = damp(m.userData.base, m.userData.tb, 8, dt); m.opacity = m.userData.base * u.fade; }
    }

    // camera: keep the scene inside the free area beside the panel (desktop) or above it (mobile)
    const cp = CAMS[state.cam] || CAMS.hero;
    const uw = desk ? W - pr : W, uh = desk ? H : H * .44;
    const size = SIZES[state.cam] || 8;
    const dBase = Math.hypot(cp.p[0], cp.p[1], cp.p[2]);
    const dNeed = size * H / (2 * 0.4142 * Math.min(uw, uh) * .94);
    const k = THREE.MathUtils.clamp(dNeed / dBase, .75, 3.2);
    const tx = desk ? -(pr / 2) : 0, ty = desk ? 0 : H * .26;
    offX = damp(offX, tx, 4, dt); offY = damp(offY, ty, 4, dt);
    camera.setViewOffset(W, H, offX, offY, W, H);
    const tp = new THREE.Vector3(cp.p[0] * k + state.pointer.x * .5, cp.p[1] * k - state.pointer.y * .35, cp.p[2] * k);
    camPos.x = damp(camPos.x, tp.x, 2.2, dt); camPos.y = damp(camPos.y, tp.y, 2.2, dt); camPos.z = damp(camPos.z, tp.z, 2.2, dt);
    camLook.x = damp(camLook.x, cp.l[0], 2.2, dt); camLook.y = damp(camLook.y, cp.l[1], 2.2, dt); camLook.z = damp(camLook.z, cp.l[2], 2.2, dt);
    camera.position.copy(camPos); camera.lookAt(camLook);

    stars.rotation.y = t * .01 + (state.scroll || 0) * 1.6; stars.rotation.x = (state.scroll || 0) * .4;
    pl1.position.x = -5 + Math.sin(t * .5) * 2; pl2.position.y = -2 + Math.cos(t * .4) * 2;

    const spin = reduce ? 0 : 1;
    // hero
    if (gH.visible) {
      core.rotation.y = t * .25 * spin; core.rotation.x = t * .15 * spin; core2.rotation.y = -t * .5 * spin; core2.rotation.z = t * .2 * spin;
      heroRings.forEach((r, i) => { r.rotation.z = t * (.12 + i * .06) * spin; r.rotation.y += .0015 * spin; });
      dotsG.rotation.y = t * .08 * spin; gH.rotation.y = t * .03 * spin;
    }
    // gap
    if (gG.visible) {
      const bp = botGeo.attributes.position.array; for (let i = 0; i < bp.length; i += 3) {
        const x = botBase[i], z = botBase[i + 2];
        bp[i + 1] = Math.sin(x * .8 + t * .9) * Math.cos(z * .7 + t * .7) * .35 + Math.sin(x * .3 - z * .4 + t * .4) * .3;
      } botGeo.attributes.position.needsUpdate = true;
      const tp2 = topGeo.attributes.position.array; for (let i = 0; i < tp2.length; i += 3) tp2[i + 1] = Math.sin(topBase[i] * .5 + t * .5) * .06;
      topGeo.attributes.position.needsUpdate = true;
      [rainLost, rainOk].forEach(r => {
        const a = r.geometry.attributes.position.array, v = r.userData.v, st = r.userData.stop;
        for (let i = 0; i < v.length; i++) { a[i * 3 + 1] -= v[i] * dt * (reduce ? .2 : 1); if (a[i * 3 + 1] < st[i]) a[i * 3 + 1] = 2.2; }
        r.geometry.attributes.position.needsUpdate = true;
      });
      gapPillars.forEach((p, i) => { p.material.emissiveIntensity = .5 + Math.sin(t * 1.5 + i) * .25; });
      gG.rotation.y = Math.sin(t * .15) * .12 * spin;
    }
    // pillars
    if (gP.visible) {
      gP.rotation.y += dt * .12 * spin;
      p8.rotation.y = t * .6 * spin; p8w.rotation.y = -t * .2 * spin;
      pillars.forEach((m, i) => {
        const u = m.userData; const inCl = state.cluster < 0 || u.c === state.cluster; const sel = state.art === u.n; const hov = hovered === m;
        const ti = sel ? 2.2 : hov ? 1.3 : inCl ? .65 : .12; m.material.emissiveIntensity = damp(m.material.emissiveIntensity, ti, 8, dt);
        m.material.userData.tb = sel || inCl ? 1 : .22; u.cap.material.userData.tb = sel || inCl ? 1 : .22;
        const sc = sel ? 1.45 : hov ? 1.2 : 1; m.scale.x = damp(m.scale.x, sc, 8, dt); m.scale.z = m.scale.x;
        u.cap.position.y = u.h / 2 + .18 + (sel ? Math.sin(t * 4) * .06 : 0);
        spokes[i].material.userData.tb = sel ? .9 : inCl ? .22 : .04;
      });
      const sel = pillars.find(m => m.userData.n === state.art);
      const bm = beam.material; bm.userData.tb = sel ? .22 : 0;
      if (sel) { const wp = sel.getWorldPosition(new THREE.Vector3()); gP.worldToLocal(wp); beam.position.set(wp.x, wp.y + 3, wp.z); }
      p8.material.emissiveIntensity = state.art === '8' ? 2 : .8; p8.scale.setScalar(state.art === '8' ? 1.25 : 1);
    }
    // courts
    if (gC.visible) {
      gC.rotation.y = Math.sin(t * .2) * .25 * spin + .3;
      for (const k in slabs) {
        const s = slabs[k], u = s.userData, on = state.court === k;
        s.position.y = u.y + Math.sin(t * 1.2 + u.y) * .06 * spin + (on ? .12 : 0);
        s.material.emissiveIntensity = damp(s.material.emissiveIntensity, on ? 1.1 : .12, 7, dt);
        s.material.userData.tb = on ? 1 : .5; u.edges.material.userData.tb = on ? .95 : .3;
      }
      const ss = slabs[state.court]; hoop.position.y = damp(hoop.position.y, ss.userData.y, 6, dt);
      hoop.rotation.z = t * .6 * spin; hoop.scale.setScalar(state.court === 'fcc' ? .85 : state.court === 'sc' ? 1.05 : 1.2);
    }
    // helix
    if (gX.visible) {
      const n = nodes[state.case]; const tr = Math.PI / 2 - n.userData.a;
      helixRot = lerpAngle(helixRot, tr, 1 - Math.exp(-3 * dt)); helixY = damp(helixY, -n.userData.y * .9, 3, dt);
      gX.rotation.y = helixRot; gX.position.y = helixY;
      nodes.forEach((m, i) => {
        const on = i === state.case; const s = on ? 1.8 : hovered === m ? 1.4 : 1; m.scale.setScalar(damp(m.scale.x, s, 8, dt));
        m.rotation.y = t * (on ? 1.5 : .5) * spin; m.material.emissiveIntensity = on ? 2 : .8;
        m.material.userData.tb = on ? 1 : .75;
      });
    }
    // network
    if (gN.visible) {
      gN.rotation.y += dt * .1 * spin; gapCore.rotation.y = t * .4 * spin; gapCore.rotation.x = t * .25 * spin;
      gapIn.scale.setScalar(1 + Math.sin(t * 2) * .06);
      netNodes.inst.forEach((m, i) => { const on = state.inst === i; m.scale.setScalar(damp(m.scale.x, on ? 1.9 : 1, 8, dt)); netLines.inst[i].material.userData.tb = on ? .95 : .3; m.material.emissiveIntensity = on ? 2 : .9; });
      netNodes.tr.forEach((m, i) => { const on = state.treaty === i; m.scale.setScalar(damp(m.scale.x, on ? 2 : 1, 8, dt)); m.rotation.y = t * .6 * spin; netLines.tr[i].material.userData.tb = on ? .95 : .18; m.material.emissiveIntensity = on ? 2 : .9; });
    }
    // hex
    if (gX6.visible) {
      hub.rotation.x = t * .5 * spin; hub2.rotation.x = -t * .4 * spin; gX6.rotation.z = Math.sin(t * .2) * .08 * spin;
      hexNodes.forEach((m, i) => {
        const on = state.hex === i; const s = on ? 1.7 + Math.sin(t * 3) * .08 : hovered === m ? 1.3 : 1; m.scale.setScalar(damp(m.scale.x, s, 8, dt));
        m.rotation.x = t * .6 * spin; m.rotation.y = t * .4 * spin; m.material.emissiveIntensity = on ? 2 : .6; m.material.userData.tb = on ? 1 : .6;
        hexSpokes[i].material.userData.tb = on ? 1 : .22;
      });
    }
    // recs
    if (gR.visible) {
      gR.rotation.y += dt * .15 * spin; gR.rotation.x = Math.sin(t * .2) * .15 * spin; rcw.rotation.y = -t * .3 * spin;
      recNodes.forEach(m => {
        const on = state.recAll || state.recGroup < 0 || m.userData.g === state.recGroup;
        m.scale.setScalar(damp(m.scale.x, on ? (state.recAll ? 1 : 1.35) : .7, 8, dt)); m.material.emissiveIntensity = on ? 1.4 : .1;
        m.material.userData.tb = on ? 1 : .18; m.userData.line.material.userData.tb = on ? .3 : .03;
      });
    }
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  loop();
}

/* ------------------------------------------------------------------ boot */
buildUI();
initPage();
initGL();
