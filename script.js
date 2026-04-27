/* ═══════════════════════════════════════════════════════════════════════════
   ORION LANDING — script.js
   · Starfield + Orion constellation canvas
   · Nav scroll / burger
   · Counter animations
   · Scroll reveal
   · Contact form
   ═══════════════════════════════════════════════════════════════════════════ */

/* ─── SHARED MOUSE TRACKER ───────────────────────────────────────────────── */
const Mouse = { x: 0, y: 0, lx: 0, ly: 0 };
window.addEventListener('mousemove', e => {
  Mouse.x = (e.clientX / window.innerWidth  - 0.5);  // -0.5 … 0.5
  Mouse.y = (e.clientY / window.innerHeight - 0.5);
}, { passive: true });

/* ─── EARTH CANVAS — Fondo de video de alta calidad ─────────────────────
   El video corre en autoplay continuo (sin seek → sin stuttering).
   El scroll controla escala + posición. Canvas a devicePixelRatio
   para nitidez máxima en pantallas HiDPI (Retina, etc).
   ─────────────────────────────────────────────────────────────────────── */
(function initEarth() {
  const canvas = document.getElementById('earth-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  /* ── canvas a resolución real del dispositivo ── */
  const DPR = Math.min(window.devicePixelRatio || 1, 2); // cap en 2× para perf
  let W, H; // píxeles lógicos (CSS)

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width  = W * DPR;
    canvas.height = H * DPR;
    canvas.style.width  = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); // escala global → coordenadas lógicas
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';      // bicúbico en Chrome/Safari
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  /* ── video: autoplay loop — sin seek, sin CORS ── */
  const video = document.createElement('video');
  video.muted      = true;
  video.playsInline = true;
  video.loop       = true;
  video.preload    = 'auto';
  video.src        = 'earth.mp4';

  let videoReady = false;

  video.addEventListener('canplay', () => {
    if (videoReady) return;
    videoReady = true;
    video.playbackRate = 0.18;   /* 0.18× = ~5.5x más lento → épico, cinematográfico */
    video.play().catch(() => {});
  });
  video.addEventListener('error', e => console.warn('[earth] error de video:', e));

  /* ── scroll suavizado con spring ── */
  let scrolled = 0;
  let scrollSmooth = 0;
  window.addEventListener('scroll', () => { scrolled = window.scrollY; }, { passive: true });

  /* ── loop principal ── */
  (function tick() {
    requestAnimationFrame(tick);

    /* suavizado del mouse (compartido con starfield) */
    Mouse.lx += (Mouse.x - Mouse.lx) * 0.04;
    Mouse.ly += (Mouse.y - Mouse.ly) * 0.04;

    /* scroll con spring para que el zoom sea suave incluso al scrollear rápido */
    scrollSmooth += (scrolled - scrollSmooth) * 0.08;

    const maxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
    const progress  = Math.min(scrollSmooth / maxScroll, 1);

    /* limpiar */
    ctx.clearRect(0, 0, W, H);
    if (!videoReady || !video.videoWidth) return;

    /* ── escala: 1.2× (cerca, hero) → 0.85× (lejos, footer) ── */
    const scale = 1.2 - progress * 0.35;

    /* cover dinámico con el aspect ratio del video */
    const vidAR = video.videoWidth / video.videoHeight;
    let dw, dh;
    if (W / H > vidAR) { dw = W * scale; dh = dw / vidAR; }
    else                { dh = H * scale; dw = dh * vidAR; }

    /* posición Y: empieza 40 % más abajo → sube al centro al scrollear */
    const offsetY = H * 0.4 * (1 - progress);

    /* micro-parallax con mouse */
    const mx = Mouse.lx * -20;
    const my = Mouse.ly * -12;

    const x = (W - dw) / 2 + mx;
    const y = (H - dh) / 2 + offsetY + my;

    /* ── dibujar frame actual del video ── */
    ctx.drawImage(video, x, y, dw, dh);

    /* ── halo atmosférico ── */
    const r   = Math.min(dw, dh) * 0.46;
    const gcx = W / 2 + mx;
    const gcy = H / 2 + offsetY + my;
    const grd = ctx.createRadialGradient(gcx, gcy, r * 0.82, gcx, gcy, r * 1.38);
    grd.addColorStop(0,    'transparent');
    grd.addColorStop(0.22, `rgba(55,125,255,${0.20 * (1 - progress * 0.55)})`);
    grd.addColorStop(0.60, `rgba(20, 60,200,${0.08 * (1 - progress * 0.55)})`);
    grd.addColorStop(1,    'transparent');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);

    /* ── viñeta oscura en los bordes para fundir con el fondo negro ── */
    const vig = ctx.createRadialGradient(W/2, H/2, H * 0.3, W/2, H/2, H * 0.95);
    vig.addColorStop(0, 'transparent');
    vig.addColorStop(1, 'rgba(2,3,10,0.55)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  })();
})();

/* ─── STARFIELD ─────────────────────────────────────────────────────────── */
(function initStarfield() {
  const canvas = document.getElementById('starfield');
  const ctx    = canvas.getContext('2d');
  let W, H;

  /* ── resize ── */
  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  /* ── stars ── */
  const STAR_COUNT = 320;
  const stars = Array.from({ length: STAR_COUNT }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: Math.random() * 1.4 + 0.2,
    alpha: Math.random() * 0.7 + 0.2,
    twinkleSpeed: Math.random() * 0.008 + 0.002,
    twinklePhase: Math.random() * Math.PI * 2,
  }));

  /* a handful of bigger, brighter stars */
  for (let i = 0; i < 18; i++) {
    stars.push({
      x: Math.random(), y: Math.random(),
      r: Math.random() * 2.2 + 1.2,
      alpha: Math.random() * 0.5 + 0.5,
      twinkleSpeed: Math.random() * 0.005 + 0.001,
      twinklePhase: Math.random() * Math.PI * 2,
      glow: true,
    });
  }

  /* ── Orion constellation (normalized coords, placed upper-right) ── */
  // Stars: Betelgeuse, Bellatrix, Mintaka, Alnilam, Alnitak, Saiph, Rigel
  // Coords are relative inside a bounding box we'll map to screen
  const ORION = {
    offsetX: 0.62,  // fraction of canvas W for center
    offsetY: 0.28,  // fraction of canvas H for center
    scale: 0.14,    // fraction of canvas H
    stars: [
      { id: 'betelgeuse', rx: -0.45, ry: -0.55, r: 3.8, color: '#ffaa77', label: 'Betelgeuse' },
      { id: 'bellatrix',  rx:  0.50, ry: -0.65, r: 2.6, color: '#aac8ff', label: 'Bellatrix'  },
      { id: 'mintaka',    rx:  0.32, ry:  0.05, r: 2.2, color: '#c8d8ff', label: '' },
      { id: 'alnilam',    rx:  0.00, ry:  0.00, r: 2.4, color: '#dde8ff', label: 'Cinturón' },
      { id: 'alnitak',    rx: -0.32, ry: -0.05, r: 2.2, color: '#aac8ff', label: '' },
      { id: 'saiph',      rx: -0.40, ry:  0.80, r: 2.1, color: '#bbccff', label: 'Saiph'      },
      { id: 'rigel',      rx:  0.55, ry:  0.75, r: 3.4, color: '#99bbff', label: 'Rigel'       },
    ],
    lines: [
      ['betelgeuse', 'bellatrix'],
      ['betelgeuse', 'alnitak'],
      ['bellatrix',  'mintaka'],
      ['mintaka',    'alnilam'],
      ['alnilam',    'alnitak'],
      ['alnitak',    'saiph'],
      ['mintaka',    'rigel'],
      ['saiph',      'rigel'],
    ],
  };

  function orionPos(star) {
    return {
      x: (ORION.offsetX + star.rx * ORION.scale) * W,
      y: (ORION.offsetY + star.ry * ORION.scale) * H,
    };
  }

  /* ── shooting stars ── */
  const shooters = [];
  function spawnShooter() {
    shooters.push({
      x: Math.random() * W * 0.8,
      y: Math.random() * H * 0.4,
      vx: 6 + Math.random() * 6,
      vy: 2 + Math.random() * 3,
      len: 80 + Math.random() * 120,
      alpha: 1,
      life: 1,
    });
  }
  setInterval(spawnShooter, 3800 + Math.random() * 2000);

  /* ── nebula blobs (drawn once into offscreen canvas for perf) ── */
  const nebulaCanvas = document.createElement('canvas');
  nebulaCanvas.width  = 1;
  nebulaCanvas.height = 1;
  let nebulaReady = false;

  function buildNebula() {
    nebulaCanvas.width  = W;
    nebulaCanvas.height = H;
    const nc = nebulaCanvas.getContext('2d');

    const blobs = [
      { x: 0.65, y: 0.22, rx: 0.18, ry: 0.14, color: 'rgba(70,60,180,0.06)' },
      { x: 0.60, y: 0.32, rx: 0.12, ry: 0.10, color: 'rgba(100,60,200,0.05)' },
      { x: 0.20, y: 0.60, rx: 0.22, ry: 0.16, color: 'rgba(30,80,160,0.04)' },
      { x: 0.80, y: 0.70, rx: 0.15, ry: 0.12, color: 'rgba(80,40,140,0.04)' },
    ];

    blobs.forEach(b => {
      const grd = nc.createRadialGradient(
        b.x * W, b.y * H, 0,
        b.x * W, b.y * H, Math.max(b.rx * W, b.ry * H)
      );
      grd.addColorStop(0, b.color);
      grd.addColorStop(1, 'transparent');
      nc.fillStyle = grd;
      nc.beginPath();
      nc.ellipse(b.x * W, b.y * H, b.rx * W, b.ry * H, 0, 0, Math.PI * 2);
      nc.fill();
    });
    nebulaReady = true;
  }
  buildNebula();
  window.addEventListener('resize', buildNebula, { passive: true });

  /* ── main draw loop ── */
  let frame = 0;
  function draw() {
    requestAnimationFrame(draw);
    frame++;

    /* clear */
    ctx.clearRect(0, 0, W, H);

    /* nebula */
    if (nebulaReady) ctx.drawImage(nebulaCanvas, 0, 0);

    /* ── mouse parallax offset for the whole starfield ── */
    ctx.save();
    ctx.translate(Mouse.lx * 18, Mouse.ly * 10);

    /* stars */
    stars.forEach(s => {
      s.twinklePhase += s.twinkleSpeed;
      const a = s.alpha * (0.6 + 0.4 * Math.sin(s.twinklePhase));
      ctx.save();
      if (s.glow) {
        const grd = ctx.createRadialGradient(s.x * W, s.y * H, 0, s.x * W, s.y * H, s.r * 4);
        grd.addColorStop(0, `rgba(180,200,255,${a * 0.5})`);
        grd.addColorStop(1, 'transparent');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * H, s.r * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = a;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    /* ── Orion constellation ── */
    const starMap = {};
    ORION.stars.forEach(s => { starMap[s.id] = orionPos(s); });

    // lines
    ctx.save();
    ctx.strokeStyle = 'rgba(150,170,255,0.22)';
    ctx.lineWidth   = 0.9;
    ctx.setLineDash([4, 5]);
    ORION.lines.forEach(([a, b]) => {
      const pa = starMap[a], pb = starMap[b];
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.restore();

    // stars
    ORION.stars.forEach(s => {
      const pos = orionPos(s);
      const twinkle = 0.75 + 0.25 * Math.sin(frame * 0.025 + s.rx * 10);

      // outer glow
      const grd = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, s.r * 6);
      grd.addColorStop(0, s.color.replace(')', `,${0.5 * twinkle})`).replace('rgb', 'rgba'));
      grd.addColorStop(1, 'transparent');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, s.r * 6, 0, Math.PI * 2);
      ctx.fill();

      // core
      ctx.save();
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = s.color;
      ctx.shadowBlur = s.r * 4;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // label
      if (s.label) {
        ctx.save();
        ctx.globalAlpha = 0.45 * twinkle;
        ctx.fillStyle = '#aabbff';
        ctx.font = '10px Inter, sans-serif';
        ctx.fillText(s.label, pos.x + s.r + 5, pos.y + 4);
        ctx.restore();
      }
    });

    // "ORION" text near constellation
    ctx.save();
    ctx.globalAlpha = 0.12 + 0.04 * Math.sin(frame * 0.01);
    ctx.fillStyle = '#8899ff';
    ctx.font = 'bold 11px Space Grotesk, sans-serif';
    ctx.letterSpacing = '3px';
    ctx.fillText('★ ORION', ORION.offsetX * W - 22, ORION.offsetY * H - 0.75 * ORION.scale * H - 18);
    ctx.restore();

    /* shooting stars */
    for (let i = shooters.length - 1; i >= 0; i--) {
      const sh = shooters[i];
      sh.x += sh.vx;
      sh.y += sh.vy;
      sh.life -= 0.018;
      if (sh.life <= 0 || sh.x > W + 50 || sh.y > H + 50) { shooters.splice(i, 1); continue; }

      const grd = ctx.createLinearGradient(sh.x, sh.y, sh.x - sh.vx * (sh.len / 8), sh.y - sh.vy * (sh.len / 8));
      grd.addColorStop(0, `rgba(255,255,255,${sh.life * 0.9})`);
      grd.addColorStop(1, 'transparent');
      ctx.save();
      ctx.strokeStyle = grd;
      ctx.lineWidth   = 1.5;
      ctx.beginPath();
      ctx.moveTo(sh.x, sh.y);
      ctx.lineTo(sh.x - sh.vx * (sh.len / 8), sh.y - sh.vy * (sh.len / 8));
      ctx.stroke();
      ctx.restore();
    }

    /* close the mouse-parallax translate */
    ctx.restore();
  }

  draw();
})();


/* ─── VITRINA SCROLL — Video scrubbing con Lerp ─────────────────────────────
   El scroll dentro de la "vitrina-scroll-zone" controla video.currentTime.
   Un Lerp suaviza el valor crudo para que el video nunca se trabe.
   Tres fases de texto aparecen / desaparecen con opacidad + translateY.

   Timeline por defecto:
     0 %  – 28 %  →  Fase 1 · intro de la vitrina
    30 %  – 62 %  →  Fase 2 · iluminación LED
    65 %  – 100 % →  Fase 3 · CTA final
   ─────────────────────────────────────────────────────────────────────────── */
(function initVitrinaScroll() {
  const zone   = document.getElementById('vitrina-scroll-zone');
  const canvas = document.getElementById('vitrina-canvas');
  if (!zone || !canvas) return;

  const ctx = canvas.getContext('2d');
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  let W = 0, H = 0;

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width  = W * DPR;
    canvas.height = H * DPR;
    canvas.style.width  = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  /* ── video (solo en memoria, sin DOM, sin crossOrigin para local) ── */
  const video = document.createElement('video');
  video.muted      = true;
  video.playsInline = true;
  video.preload    = 'auto';
  video.src        = 'vitrina.mp4';

  let videoReady = false;
  video.addEventListener('loadeddata', () => { videoReady = true; });
  video.addEventListener('error', e => console.warn('[vitrina] error:', e));

  /* ── progreso crudo y suavizado con Lerp ── */
  let rawProgress    = 0;   // valor directo del scroll (0–1)
  let smoothProgress = 0;   // valor interpolado → usado para currentTime
  const LERP = 0.09;        // factor: más bajo = más suave / más lag

  function calcProgress() {
    const rect        = zone.getBoundingClientRect();
    const scrollable  = zone.offsetHeight - window.innerHeight;
    rawProgress = Math.max(0, Math.min(1, -rect.top / scrollable));
  }
  window.addEventListener('scroll', calcProgress, { passive: true });
  calcProgress();

  /* ── fases de texto ── */
  const phases       = Array.from(document.querySelectorAll('.vt-phase'));
  const scrollHint   = document.getElementById('vtScrollHint');
  const progressFill = document.getElementById('vtProgressFill');

  function updatePhases(p) {
    /* barra de progreso inferior */
    if (progressFill) progressFill.style.width = (p * 100).toFixed(1) + '%';

    /* hint de scroll desaparece en el primer 8 % */
    if (scrollHint) scrollHint.style.opacity = Math.max(0, 1 - p / 0.08);

    phases.forEach(el => {
      const from = parseFloat(el.dataset.from);
      const to   = parseFloat(el.dataset.to);

      /* fade-in en el 6 % inicial de la fase, fade-out en el 6 % final */
      const FADE = 0.06;
      let alpha = 0;
      if (p >= from && p <= to) {
        const fadeIn  = Math.min(1, (p - from) / FADE);
        const fadeOut = Math.min(1, (to - p)   / FADE);
        alpha = Math.min(fadeIn, fadeOut);
      }

      /* translateY: entra desde +24 px, sale hacia -18 px */
      const enterFrac = Math.min(1, Math.max(0, (p - from) / FADE));
      const exitFrac  = Math.min(1, Math.max(0, (p - (to - FADE)) / FADE));
      const ty = (1 - enterFrac) * 24 - exitFrac * 18;

      el.style.opacity   = alpha;
      el.style.transform = `translateY(${ty.toFixed(2)}px)`;
      el.style.pointerEvents = alpha > 0.5 ? 'auto' : 'none';
    });
  }

  /* ── draw frame del video en el canvas ── */
  function drawFrame(p) {
    ctx.clearRect(0, 0, W, H);
    if (!videoReady || !video.videoWidth) return;

    const vAR    = video.videoWidth / video.videoHeight;
    const scrAR  = W / H;

    /* ── object-fit: CONTAIN — la vitrina siempre visible completa ──
       El video es portrait (0.576). En pantallas landscape (desktop)
       se ve la vitrina entera con letterbox lateral. En mobile portrait
       se comporta igual que cover ya que los AR son casi idénticos.     */
    let dw, dh;
    if (scrAR > vAR) {
      /* pantalla más ancha que el video → ajustar a altura */
      dh = H;
      dw = H * vAR;
    } else {
      /* pantalla más alta → ajustar a ancho */
      dw = W;
      dh = W / vAR;
    }

    /* zoom sutil 1.05→0.97 mientras se scrollea — efecto cinematográfico */
    const zoom = 1.05 - (p || 0) * 0.08;
    dw *= zoom;
    dh *= zoom;

    const dx = (W - dw) / 2;
    const dy = (H - dh) / 2;

    /* fondo de estudio claro para el letterbox lateral (desktop) */
    ctx.fillStyle = '#dcdcdc';
    ctx.fillRect(0, 0, W, H);

    ctx.drawImage(video, dx, dy, dw, dh);
  }

  /* ── rAF principal ── */
  (function tick() {
    requestAnimationFrame(tick);

    /* Lerp: smoothProgress "persigue" rawProgress suavemente */
    smoothProgress += (rawProgress - smoothProgress) * LERP;

    /* seek del video al tiempo correspondiente */
    if (videoReady && video.duration && isFinite(video.duration)) {
      const target = smoothProgress * video.duration;
      if (Math.abs(video.currentTime - target) > 0.05) {
        video.currentTime = target;
      }
    }

    drawFrame(smoothProgress);
    updatePhases(smoothProgress);
  })();

  /* ── visibilidad del canvas: aparece/desaparece según si la zona está en viewport ──
     Evita que el vitrina-canvas tape el Earth canvas cuando no hace falta      */
  const zoneObs = new IntersectionObserver(([entry]) => {
    canvas.style.opacity = entry.isIntersecting ? '1' : '0';
  }, { threshold: 0.01 });
  zoneObs.observe(zone);
})();

/* ─── READING HIGHLIGHT — sección "Quiénes somos" ───────────────────────────
   Cuando el usuario llega a la sección, las palabras se iluminan
   secuencialmente simulando una lectura guiada con marcador dorado.
   Timing: ~3 palabras/segundo = lectura cómoda y dramática.
   ─────────────────────────────────────────────────────────────────────────── */
(function initReadingHighlight() {
  const aboutText = document.querySelector('.about-text');
  if (!aboutText) return;

  /* ── envolver cada palabra en <span class="rw"> preservando tags HTML ── */
  function wrapWords(container) {
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    let node;
    while ((node = walker.nextNode())) {
      if (node.textContent.trim()) textNodes.push(node);
    }
    const spans = [];
    textNodes.forEach(tn => {
      const parts = tn.textContent.split(/(\s+)/);
      const frag  = document.createDocumentFragment();
      parts.forEach(part => {
        if (!part || /^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(part));
        } else {
          const sp = document.createElement('span');
          sp.className = 'rw';
          sp.textContent = part;
          frag.appendChild(sp);
          spans.push(sp);
        }
      });
      tn.parentNode.replaceChild(frag, tn);
    });
    return spans;
  }

  /* recolectar todas las palabras de los párrafos */
  const allWords = [];
  aboutText.querySelectorAll('p').forEach(p => allWords.push(...wrapWords(p)));

  /* ── timing ──
     ~3 palabras/seg: ritmo de lectura dramática pero cómoda.
     Con ~93 palabras en total → animación de ~31 segundos.              */
  const INTERVAL = 1000 / 3.0;   /* 333 ms por palabra */
  let started    = false;
  let activeWord = null;

  function startHighlight() {
    aboutText.classList.add('reading-active'); /* activa el modo oscurecido */

    allWords.forEach((word, i) => {
      setTimeout(() => {
        if (activeWord) activeWord.classList.remove('rw--active');
        word.classList.add('rw--lit');    /* permanece iluminada */
        word.classList.add('rw--active'); /* highlight dorado activo */
        activeWord = word;
      }, i * INTERVAL);
    });

    /* limpiar último active */
    setTimeout(() => {
      if (activeWord) activeWord.classList.remove('rw--active');
    }, allWords.length * INTERVAL + 400);
  }

  /* disparar al llegar a la sección (25 % visible) */
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting && !started) {
        started = true;
        startHighlight();
        obs.disconnect();
      }
    });
  }, { threshold: 0.25 });

  obs.observe(aboutText);
})();

/* ─── NAV SCROLL ─────────────────────────────────────────────────────────── */
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 20);
}, { passive: true });

/* ─── BURGER ─────────────────────────────────────────────────────────────── */
const burger     = document.getElementById('burger');
const mobileMenu = document.getElementById('mobileMenu');
burger.addEventListener('click', () => mobileMenu.classList.toggle('open'));
mobileMenu.querySelectorAll('.nav__mobile-link').forEach(l =>
  l.addEventListener('click', () => mobileMenu.classList.remove('open'))
);

/* ─── SMOOTH SCROLL ──────────────────────────────────────────────────────── */
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    const offset = 68;
    window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - offset, behavior: 'smooth' });
  });
});

/* ─── COUNTER ANIMATION ──────────────────────────────────────────────────── */
function animateCounter(el) {
  const target = parseInt(el.dataset.target, 10);
  const start  = performance.now();
  const dur    = 1800;
  const step = ts => {
    const p = Math.min((ts - start) / dur, 1);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.floor(e * target);
    if (p < 1) requestAnimationFrame(step); else el.textContent = target;
  };
  requestAnimationFrame(step);
}

/* ─── INTERSECTION OBSERVERS ─────────────────────────────────────────────── */
const revealObs = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); revealObs.unobserve(e.target); } });
}, { threshold: 0.12 });

const counterObs = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { animateCounter(e.target); counterObs.unobserve(e.target); } });
}, { threshold: 0.5 });

['.hero__content', '.service-card', '.step', '.benefit',
 '.value-card', '.about-text p', '.contact-info', '.contact-form'
].forEach((sel, _, arr, j = 0) => {
  document.querySelectorAll(sel).forEach((el, idx) => {
    el.classList.add('reveal');
    if (idx > 0) el.classList.add(`reveal-delay-${Math.min(idx, 4)}`);
    revealObs.observe(el);
  });
});

document.querySelectorAll('[data-target]').forEach(el => counterObs.observe(el));

/* active nav link */
const sections = document.querySelectorAll('section[id]');
const navLinks  = document.querySelectorAll('.nav__links a');
new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      navLinks.forEach(a => a.classList.remove('active'));
      const a = document.querySelector(`.nav__links a[href="#${e.target.id}"]`);
      if (a) a.classList.add('active');
    }
  });
}, { rootMargin: '-40% 0px -55% 0px' }).observe.bind(
  new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      navLinks.forEach(a => a.classList.remove('active'));
      const a = document.querySelector(`.nav__links a[href="#${e.target.id}"]`);
      if (a) a.classList.add('active');
    });
  }, { rootMargin: '-40% 0px -55% 0px' })
);
sections.forEach(s => {
  new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      navLinks.forEach(a => a.classList.remove('active'));
      const a = document.querySelector(`.nav__links a[href="#${e.target.id}"]`);
      if (a) a.classList.add('active');
    });
  }, { rootMargin: '-40% 0px -55% 0px' }).observe(s);
});

/* ─── CONTACT FORM ───────────────────────────────────────────────────────── */
const form        = document.getElementById('contactForm');
const formSuccess = document.getElementById('formSuccess');

form.addEventListener('submit', e => {
  e.preventDefault();
  const nombre = form.nombre.value.trim();
  const email  = form.email.value.trim();
  if (!nombre || !email) {
    [form.nombre, form.email].forEach(f => {
      if (!f.value.trim()) {
        f.style.borderColor = 'var(--red)';
        setTimeout(() => f.style.borderColor = '', 2000);
      }
    });
    return;
  }
  const btn = form.querySelector('.btn');
  btn.disabled = true;
  btn.querySelector('.btn__text').textContent = 'Enviando…';
  setTimeout(() => {
    form.reset();
    btn.disabled = false;
    btn.querySelector('.btn__text').textContent = 'Enviar consulta';
    formSuccess.classList.add('visible');
    setTimeout(() => formSuccess.classList.remove('visible'), 5000);
  }, 1200);
});
