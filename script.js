/* Particle sky: stars flow like cosmic dust, then gather to spell the brand name.
   Change the name from the address bar:  index.html?name=RAHUL  (max 16 letters) */
(() => {
  'use strict';

  /* ---------- brand name ---------- */
  const params = new URLSearchParams(location.search);
  const BRAND = (params.get('name') || 'PIXELNEST').trim().slice(0, 16).toUpperCase() || 'PIXELNEST';
  document.querySelectorAll('[data-brand]').forEach((el) => { el.textContent = BRAND; });
  document.title = BRAND + ' | Websites that bring you customers';
  const yr = document.getElementById('year');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- reveal on scroll ---------- */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.15 });
    reveals.forEach((el, i) => { el.style.transitionDelay = (i % 3) * 90 + 'ms'; io.observe(el); });
  } else {
    reveals.forEach((el) => el.classList.add('in'));
  }

  /* ---------- canvas ---------- */
  const canvas = document.getElementById('sky');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // colors pulled from the Hubble / Webb references: ember, rust, ice-blue, violet, rose, starlight
  const PALETTE = ['#f7c964', '#f4b426', '#f8d076', '#f8ce72', '#f8d076', '#eef1ff'];

  let W = 0, H = 0, dpr = 1;
  let particles = [];   // text particles
  let dust = [];        // ambient flowing dust
  let stars = [];       // twinkling parallax stars
  let anchorY = 0;      // document-space Y of the name
  let scrollY = window.scrollY || 0;
  let formation = 1;    // 1 = gathered into the name, 0 = free flowing
  const pointer = { x: -9999, y: -9999, active: false, t: 0 };

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* sample the brand name into a list of dot positions */
  function sampleText() {
    const fam = '"Unbounded", "Arial Black", system-ui, sans-serif';
    const probe = document.createElement('canvas').getContext('2d');
    probe.font = '700 200px ' + fam;
    const w200 = probe.measureText(BRAND).width || 1;
    const maxW = Math.min(W * 0.9, 1080);
    let size = Math.floor((200 * maxW) / w200);
    size = Math.min(size, Math.floor(H * 0.26), 190);
    size = Math.max(size, 24);

    const off = document.createElement('canvas');
    const o = off.getContext('2d');
    o.font = '700 ' + size + 'px ' + fam;
    const tw = Math.ceil(o.measureText(BRAND).width) + 16;
    const th = Math.ceil(size * 1.3);
    off.width = tw; off.height = th;
    o.font = '700 ' + size + 'px ' + fam;
    o.textBaseline = 'middle';
    o.textAlign = 'center';
    o.fillStyle = '#fff';
    o.fillText(BRAND, tw / 2, th / 2 + size * 0.04);

    const gap = clamp(Math.round(size / 24), 2, 7);
    const data = o.getImageData(0, 0, tw, th).data;
    const pts = [];
    for (let y = 0; y < th; y += gap) {
      for (let x = 0; x < tw; x += gap) {
        if (data[(y * tw + x) * 4 + 3] > 140) {
          pts.push({ x: W / 2 - tw / 2 + x + rand(-0.4, 0.4), y: anchorY - th / 2 + y + rand(-0.4, 0.4), gap, t: x / tw });
        }
      }
    }
    return pts;
  }

  function colorFor(t) {
    const i = clamp(Math.round((t + rand(-0.18, 0.18)) * (PALETTE.length - 1)), 0, PALETTE.length - 1);
    return i;
  }

  function build() {
    const pts = sampleText();
    // re-use existing particles on resize so they glide to the new spots
    const next = [];
    for (let i = 0; i < pts.length; i++) {
      const p = particles[i] || {
        x: reduce ? pts[i].x : rand(0, W),
        y: reduce ? pts[i].y - scrollY : rand(0, H),
        vx: 0, vy: 0, s: rand(0.6, 1.4), c: 0, r: 1,
      };
      p.tx = pts[i].x; p.ty = pts[i].y;
      p.r = Math.max(0.9, pts[i].gap * rand(0.26, 0.4));
      p.c = colorFor(pts[i].t);
      next.push(p);
    }
    particles = next;

    const small = W < 700;
    const nDust = small ? 280 : 620;
    dust = [];
    for (let i = 0; i < nDust; i++) {
      dust.push({ x: rand(0, W), y: rand(0, H), vx: 0, vy: 0, s: rand(0.4, 1.2), r: rand(0.5, 1.4), c: Math.floor(rand(0, PALETTE.length)), a: rand(0.25, 0.7) });
    }
    const nStars = small ? 90 : 190;
    stars = [];
    for (let i = 0; i < nStars; i++) {
      stars.push({ x: rand(0, W), y: rand(0, H), d: rand(0.2, 1), r: rand(0.4, 1.3), ph: rand(0, 6.28), sp: rand(0.6, 1.8) });
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const a = document.getElementById('anchor').getBoundingClientRect();
    anchorY = a.top + (window.scrollY || 0) + a.height / 2;
    build();
  }

  function flowAngle(x, y, t) {
    return Math.sin(x * 0.0022 + t * 0.22) * 2.1 + Math.cos(y * 0.0028 - t * 0.17) * 2.1 + Math.sin((x + y) * 0.0011 + t * 0.1) * 1.2;
  }

  /* ---------- loop ---------- */
  let last = performance.now();
  let time = 0;
  function frame(now) {
    const dt = Math.min(now - last, 50); last = now;
    const k = dt / 16.67;
    time += dt / 1000;

    // how strongly the name holds together (fades as you scroll past the hero)
    const targetF = reduce ? 1 : clamp(1 - scrollY / (H * 0.55), 0, 1);
    formation += (targetF - formation) * Math.min(1, 0.08 * k);
    const f = formation;

    const damp = Math.pow(0.87, k);
    const spring = 0.018 * k;
    const R = Math.min(150, W * 0.28), R2 = R * R;
    const ptrOn = pointer.active && !reduce;

    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    /* twinkling stars with parallax */
    ctx.fillStyle = '#cfe0ff';
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const y = (((s.y - scrollY * s.d * 0.25) % H) + H) % H;
      ctx.globalAlpha = 0.25 + 0.6 * (0.5 + 0.5 * Math.sin(time * s.sp + s.ph)) * s.d;
      ctx.beginPath(); ctx.arc(s.x, y, s.r, 0, 6.2832); ctx.fill();
    }

    /* flowing dust */
    if (!reduce) {
      for (let i = 0; i < dust.length; i++) {
        const d = dust[i];
        const a = flowAngle(d.x, d.y, time);
        d.vx += Math.cos(a) * 0.03 * d.s * k; d.vy += Math.sin(a) * 0.03 * d.s * k;
        if (ptrOn) {
          const dx = d.x - pointer.x, dy = d.y - pointer.y, q = dx * dx + dy * dy;
          if (q < R2 && q > 1) { const dd = Math.sqrt(q), fo = (1 - dd / R) * 1.4 * k; d.vx += (dx / dd) * fo; d.vy += (dy / dd) * fo; }
        }
        d.vx *= damp; d.vy *= damp;
        d.x += d.vx; d.y += d.vy;
        if (d.x < -10) d.x = W + 10; else if (d.x > W + 10) d.x = -10;
        if (d.y < -10) d.y = H + 10; else if (d.y > H + 10) d.y = -10;
      }
      for (let c = 0; c < PALETTE.length; c++) {
        ctx.fillStyle = PALETTE[c];
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        for (let i = 0; i < dust.length; i++) {
          const d = dust[i]; if (d.c !== c) continue;
          ctx.moveTo(d.x + d.r, d.y); ctx.arc(d.x, d.y, d.r, 0, 6.2832);
        }
        ctx.fill();
      }
    }

    /* the name: particles spring to their dots, flee the finger, flow when you scroll away */
    const flowAmt = 0.035 * (1 - f * 0.93);
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!reduce) {
        const a = flowAngle(p.x, p.y, time);
        p.vx += Math.cos(a) * flowAmt * p.s * k; p.vy += Math.sin(a) * flowAmt * p.s * k;
      }
      const ty = p.ty - scrollY;
      if (f > 0.002) {
        p.vx += (p.tx - p.x) * spring * f; p.vy += (ty - p.y) * spring * f;
      }
      if (ptrOn) {
        const dx = p.x - pointer.x, dy = p.y - pointer.y, q = dx * dx + dy * dy;
        if (q < R2 && q > 1) { const dd = Math.sqrt(q), fo = (1 - dd / R) * 2.6 * k; p.vx += (dx / dd) * fo; p.vy += (dy / dd) * fo; }
      }
      p.vx *= damp; p.vy *= damp;
      p.x += p.vx; p.y += p.vy;
      if (f < 0.5) {
        if (p.x < -10) p.x = W + 10; else if (p.x > W + 10) p.x = -10;
        if (p.y < -10) p.y = H + 10; else if (p.y > H + 10) p.y = -10;
      }
    }
    const glow = W > 700;
    for (let c = 0; c < PALETTE.length; c++) {
      ctx.fillStyle = PALETTE[c];
      if (glow) {
        ctx.globalAlpha = 0.07;
        ctx.beginPath();
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i]; if (p.c !== c) continue;
          ctx.moveTo(p.x + p.r * 3.2, p.y); ctx.arc(p.x, p.y, p.r * 3.2, 0, 6.2832);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]; if (p.c !== c) continue;
        ctx.moveTo(p.x + p.r, p.y); ctx.arc(p.x, p.y, p.r, 0, 6.2832);
      }
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    requestAnimationFrame(frame);
  }

  /* ---------- input ---------- */
  function setPointer(e) {
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true;
    clearTimeout(pointer.t);
    if (e.pointerType !== 'mouse') pointer.t = setTimeout(() => { pointer.active = false; }, 700);
  }
  window.addEventListener('pointermove', setPointer, { passive: true });
  window.addEventListener('pointerdown', setPointer, { passive: true });
  window.addEventListener('pointerleave', () => { pointer.active = false; });
  window.addEventListener('scroll', () => { scrollY = window.scrollY || 0; }, { passive: true });

  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 150); });

  /* wait for the display font so the dots spell the real letters */
  const start = () => { resize(); requestAnimationFrame((t) => { last = t; frame(t); }); };
  let started = false;
  const go = () => { if (!started) { started = true; start(); } };
  if (document.fonts && document.fonts.load) {
    Promise.race([
      document.fonts.load('700 100px "Unbounded"', BRAND),
      new Promise((r) => setTimeout(r, 1800)),
    ]).then(go, go);
  } else { go(); }
})();
