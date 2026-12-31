(() => {
  const canvas = document.getElementById('skyCanvas');
  const ctx = canvas.getContext('2d');

  const welcomeStage = document.getElementById('welcomeStage');
  const startSurpriseBtn = document.getElementById('startSurpriseBtn');
  const countdownStage = document.getElementById('countdownStage');
  const countdownNumber = document.getElementById('countdownNumber');
  const ringProgress = document.getElementById('ringProgress');
  const celebrationStage = document.getElementById('celebrationStage');
  const showPortraitBtn = document.getElementById('showPortraitBtn');
  const portraitStage = document.getElementById('portraitStage');
  const moonLayer = document.getElementById('moonLayer');
  const moonTapBtn = document.getElementById('moonTapBtn');
  const portraitLetterBtn = document.getElementById('portraitLetterBtn');
  const newsForLeezaBtn = document.getElementById('newsForLeezaBtn');
  const importantMsgBtn = document.getElementById('importantMsgBtn');
  const importantModal = document.getElementById('importantModal');
  const closeImportantModalBtn = document.getElementById('closeImportantModalBtn');
  const backGreetingBtn = document.getElementById('backGreetingBtn');
  const portraitReplayBtn = document.getElementById('portraitReplayBtn');
  const moonStarBtn = document.getElementById('moonStarBtn');
  const starModal = document.getElementById('starModal');
  const closeStarModalBtn = document.getElementById('closeStarModalBtn');
  const starCard = starModal ? starModal.querySelector('.letter-card') : null;
  const starScrollBtn = document.getElementById('starScrollBtn');
  const starScrollText = document.getElementById('starScrollText');
  const starScrollIcon = document.getElementById('starScrollIcon');
  const toggleSongBtn = document.getElementById('toggleSongBtn');
  const songStatusIcon = document.getElementById('songStatusIcon');
  const songStatusText = document.getElementById('songStatusText');
  const portraitAudio = document.getElementById('portraitAudio');
  const ridhimaAudio = document.getElementById('ridhimaAudio');
  const replayBtn = document.getElementById('replayBtn');
  const openLetterBtn = document.getElementById('openLetterBtn');
  const closeLetterBtn = document.getElementById('closeLetterBtn');
  const letterModal = document.getElementById('letterModal');
  const soundToggle = document.getElementById('soundToggle');
  const soundIcon = document.getElementById('soundIcon');
  const soundLabel = document.getElementById('soundLabel');

  const RING_CIRCUMFERENCE = 2 * Math.PI * 96; // 603.19
  ringProgress.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Scene entities
  let stars = [];
  let rockets = [];
  let particles = [];
  let floatingEmbers = [];
  let shockwaves = [];
  let portraitParticles = [];
  let portraitImage = null;
  let portraitCanvas = null; // Pre-masked smooth portrait for crisp sky reveal
  let portraitReady = false;
  let portraitGlowAlpha = 0;
  let portraitPhotoAlpha = 0;
  let skyFlash = 0;

  // App state
  let mode = 'welcome'; // 'welcome' | 'countdown' | 'launch' | 'celebration' | 'portrait'
  let countdownTimer = null;
  let autoFireworkTimer = null;
  let portraitTransitionTimer = null;
  let moonHighlightTimer = null;
  let audioEnabled = true;
  let sfxMuted = false; // Mutes cracker/firework SFX while the portrait song (or Ridhima) is playing
  let audioCtx = null;

  const PALETTES = [
    ['#fff3c4', '#f7cb6a', '#f7a6c0', '#ffe8f0'],
    ['#ffd89b', '#ff9db8', '#c8b6ff', '#ffffff'],
    ['#ffe6a3', '#f5b870', '#ffcad4', '#ffd6a5'],
    ['#d9edff', '#ffe29a', '#f7b2c4', '#ffffff'],
    ['#ffd6e0', '#f9c74f', '#e0c3fc', '#fff8eb'],
  ];

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initStars();
  }

  function initStars() {
    const count = Math.min(220, Math.floor((width * height) / 7200));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * (height * 0.86),
      r: Math.random() * 1.45 + 0.3,
      alpha: Math.random() * 0.75 + 0.25,
      twinkleSpeed: Math.random() * 0.02 + 0.005,
      phase: Math.random() * Math.PI * 2,
      tint: Math.random() > 0.78 ? '#ffe7b3' : Math.random() > 0.5 ? '#ffdbe7' : '#ffffff',
    }));
  }

  function initEmbers() {
    floatingEmbers = Array.from({ length: 28 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: -(Math.random() * 0.38 + 0.14),
      vx: (Math.random() - 0.5) * 0.28,
      size: Math.random() * 2.2 + 0.8,
      alpha: Math.random() * 0.45 + 0.15,
      phase: Math.random() * Math.PI * 2,
      isHeart: Math.random() > 0.72,
    }));
  }

  /* -------- Optional synthesized sound effects (Web Audio API) -------- */
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return true;
  }

  function toggleSound(forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !audioEnabled;
    if (next && !ensureAudio()) return;
    audioEnabled = next;
    soundIcon.textContent = audioEnabled ? '🔊' : '🔇';
    soundLabel.textContent = audioEnabled ? 'Sound on' : 'Sound off';
  }

  function unlockAudioOnGesture() {
    if (audioEnabled) {
      ensureAudio();
    }
  }

  function playTick(num) {
    if (!audioEnabled || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const baseFreq = num === 1 ? 740 : 480 + (5 - num) * 40;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.03, now + 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  function playWhoosh() {
    if (!audioEnabled || sfxMuted || !audioCtx) return;
    const now = audioCtx.currentTime;
    const bufferSize = Math.floor(audioCtx.sampleRate * 1.2);
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - (i / bufferSize) * 0.2);
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.8;
    filter.frequency.setValueAtTime(300, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 1.08);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.18);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start(now);
    noise.stop(now + 1.2);
  }

  function playCracklePops(count, spreadSeconds, startDelay = 0.08) {
    if (!audioEnabled || sfxMuted || !audioCtx) return;
    const now = audioCtx.currentTime;
    for (let i = 0; i < count; i++) {
      const t = now + startDelay + Math.random() * spreadSeconds;
      const len = Math.floor(audioCtx.sampleRate * 0.045);
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let j = 0; j < len; j++) {
        ch[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / len, 3.2);
      }
      const src = audioCtx.createBufferSource();
      src.buffer = buf;

      const hp = audioCtx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1400 + Math.random() * 1200, t);

      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.08 + Math.random() * 0.08, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);

      src.connect(hp);
      hp.connect(g);
      g.connect(audioCtx.destination);
      src.start(t);
      src.stop(t + 0.05);
    }
  }

  function playBurst(big = false) {
    if (!audioEnabled || sfxMuted || !audioCtx) return;
    const now = audioCtx.currentTime;
    const duration = big ? 1.65 : 1.05;
    const bufferSize = Math.floor(audioCtx.sampleRate * duration);
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.pow(1 - i / bufferSize, big ? 1.65 : 2.1);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(big ? 1900 : 1400, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + duration);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(big ? 0.5 : 0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start(now);
    noise.stop(now + duration);

    // Crisp cracker boom thump
    const thump = audioCtx.createOscillator();
    const thumpGain = audioCtx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(big ? 125 : 105, now);
    thump.frequency.exponentialRampToValueAtTime(34, now + 0.24);
    thumpGain.gain.setValueAtTime(big ? 0.36 : 0.18, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    thump.connect(thumpGain);
    thumpGain.connect(audioCtx.destination);
    thump.start(now);
    thump.stop(now + 0.3);

    // Sparkling crackle pops after the burst
    playCracklePops(big ? 16 : 6, big ? 1.05 : 0.55, 0.08);

    if (big) {
      // Soft celebratory shimmer chord
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);
        g.gain.setValueAtTime(0.0001, now + idx * 0.06);
        g.gain.exponentialRampToValueAtTime(0.055, now + idx * 0.06 + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start(now + idx * 0.06);
        osc.stop(now + 2.45);
      });
    }
  }

  /* -------- Rockets & Fireworks -------- */
  function launchRocket({
    startX = width * (0.2 + Math.random() * 0.6),
    targetX = width * (0.18 + Math.random() * 0.64),
    targetY = height * (0.16 + Math.random() * 0.24),
    isHero = false,
    onExplode = null,
  } = {}) {
    const startY = height + 10;
    const distanceY = startY - targetY;
    const durationFrames = isHero ? 68 : 48 + Math.random() * 14;
    const vx = (targetX - startX) / durationFrames;
    const vy = -(distanceY / durationFrames) * 1.48;

    rockets.push({
      x: startX,
      y: startY,
      vx,
      vy,
      targetY,
      isHero,
      trail: [],
      palette: isHero
        ? ['#fff8d6', '#f7c966', '#ffb6c8', '#ffe3ec', '#ffffff']
        : PALETTES[Math.floor(Math.random() * PALETTES.length)],
      age: 0,
      maxAge: durationFrames,
      onExplode,
    });

    if (isHero || Math.random() > 0.45) {
      playWhoosh();
    }
  }

  function explodeFirework(x, y, palette, isHero = false) {
    const mainCount = isHero ? 165 : 78;
    const innerCount = isHero ? 70 : 32;

    if (isHero) {
      skyFlash = 0.42;
      shockwaves.push({
        x,
        y,
        r: 10,
        maxR: Math.min(width, height) * 0.44,
        alpha: 0.72,
        color: '#ffe5a3',
      });
    } else {
      skyFlash = Math.max(skyFlash, 0.08);
    }

    playBurst(isHero);

    // Outer chrysanthemum burst
    for (let i = 0; i < mainCount; i++) {
      const angle = (Math.PI * 2 * i) / mainCount + (Math.random() - 0.5) * 0.09;
      const speedBase = isHero ? 4.4 + Math.random() * 5.2 : 2.3 + Math.random() * 3.4;
      const color = palette[i % palette.length];
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speedBase,
        vy: Math.sin(angle) * speedBase,
        size: isHero ? Math.random() * 2.6 + 1.5 : Math.random() * 2 + 1.1,
        color,
        alpha: 1,
        decay: isHero ? 0.0075 + Math.random() * 0.006 : 0.011 + Math.random() * 0.008,
        gravity: isHero ? 0.048 : 0.055,
        drag: 0.972,
        twinkle: Math.random() > 0.45,
        trail: [],
      });
    }

    // Inner golden core
    for (let i = 0; i < innerCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = isHero ? 1.4 + Math.random() * 2.8 : 0.9 + Math.random() * 1.9;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 2 + 1,
        color: i % 2 === 0 ? '#fff5d1' : '#f7b2c4',
        alpha: 1,
        decay: 0.012 + Math.random() * 0.009,
        gravity: 0.032,
        drag: 0.962,
        twinkle: true,
        trail: [],
      });
    }

    // Secondary crackling stars for hero burst
    if (isHero) {
      const satellites = 6;
      for (let s = 0; s < satellites; s++) {
        const a = (Math.PI * 2 * s) / satellites;
        const sx = x + Math.cos(a) * (width * 0.12);
        const sy = y + Math.sin(a) * (height * 0.08);
        setTimeout(() => {
          explodeFirework(sx, sy, PALETTES[s % PALETTES.length], false);
        }, 280 + s * 160);
      }
    }
  }

  /* -------- Countdown Flow (5 -> 1 -> Rocket -> Reveal) -------- */
  function clearTimers() {
    if (countdownTimer) {
      clearTimeout(countdownTimer);
      countdownTimer = null;
    }
    if (autoFireworkTimer) {
      clearInterval(autoFireworkTimer);
      autoFireworkTimer = null;
    }
    if (portraitTransitionTimer) {
      clearTimeout(portraitTransitionTimer);
      portraitTransitionTimer = null;
    }
    if (moonHighlightTimer) {
      clearTimeout(moonHighlightTimer);
      moonHighlightTimer = null;
    }
  }

  function highlightMoonTapMe() {
    if (mode !== 'portrait' || !moonLayer) return;
    moonLayer.classList.add('is-highlighted');
  }

  function scheduleMoonHighlight() {
    if (moonHighlightTimer) {
      clearTimeout(moonHighlightTimer);
      moonHighlightTimer = null;
    }
    if (moonLayer) moonLayer.classList.remove('is-highlighted');
    // Fallback timer synced to 36s in case browser delays timeupdate events
    moonHighlightTimer = setTimeout(() => {
      highlightMoonTapMe();
    }, 36000);
  }

  if (portraitAudio) {
    portraitAudio.addEventListener('timeupdate', () => {
      if (mode === 'portrait' && portraitAudio.currentTime >= 36) {
        highlightMoonTapMe();
      }
    });
  }

  /* -------- Load Leeza Photo & Build High-Clarity Sky Portrait -------- */
  function loadPortraitImage() {
    const img = new Image();
    img.src = 'leeza.jpg';
    img.onload = () => {
      portraitImage = img;
      portraitCanvas = createMaskedPortraitCanvas(img);
      portraitReady = true;
    };
  }

  function createMaskedPortraitCanvas(img) {
    const size = 800;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const octx = off.getContext('2d', { willReadFrequently: true });

    // Frame face, glasses, smile & hair nicely in the center
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const cropSide = Math.min(iw, ih) * 0.9;
    const sx = (iw - cropSide) * 0.5;
    const sy = Math.max(0, (ih - cropSide) * 0.58);

    octx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, size, size);

    // Strip the bright white background softly while preserving Leeza's hair, face & glasses crisply
    const imgData = octx.getImageData(0, 0, size, size);
    const d = imgData.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];

        const nx = (x / size - 0.5) / 0.455;
        const ny = (y / size - 0.53) / 0.465;
        const dist = Math.sqrt(nx * nx + ny * ny);

        // Smooth radial feather at the outer edge
        let alpha = 1;
        if (dist > 0.74) {
          alpha = Math.max(0, 1 - (dist - 0.74) / 0.26);
          alpha = alpha * alpha;
        }

        // Remove flat bright sky/wall background around her hair & shoulders
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const sat = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
        if (lum > 0.76 && sat < 0.16 && dist > 0.4) {
          const fade = Math.max(0, 1 - (lum - 0.76) / 0.15);
          alpha *= fade * fade;
        }
        if (lum > 0.87 && sat < 0.12) {
          alpha = 0;
        }

        // Gentle clarity, contrast & warm golden-sky glow boost
        const cr = (r - 128) * 1.12 + 132;
        const cg = (g - 128) * 1.1 + 129;
        const cb = (b - 128) * 1.08 + 127;

        d[i] = Math.max(0, Math.min(255, cr));
        d[i + 1] = Math.max(0, Math.min(255, cg));
        d[i + 2] = Math.max(0, Math.min(255, cb));
        d[i + 3] = Math.round(alpha * 255);
      }
    }

    octx.putImageData(imgData, 0, 0);
    return off;
  }

  function buildPortraitParticles() {
    if (!portraitReady || !portraitCanvas) return [];

    const sampleSize = 210;
    const off = document.createElement('canvas');
    off.width = sampleSize;
    off.height = sampleSize;
    const octx = off.getContext('2d', { willReadFrequently: true });
    octx.drawImage(portraitCanvas, 0, 0, sampleSize, sampleSize);

    const { data } = octx.getImageData(0, 0, sampleSize, sampleSize);
    const lum = new Float32Array(sampleSize * sampleSize);
    for (let i = 0; i < sampleSize * sampleSize; i++) {
      const p = i * 4;
      lum[i] = (0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]) / 255;
    }

    const displaySize = Math.min(width * 0.74, height * 0.67, 490);
    const offsetX = width * 0.5 - displaySize * 0.5;
    const offsetY = Math.max(20, height * 0.055);
    const centerX = width * 0.5;
    const centerY = offsetY + displaySize * 0.5;

    const CRACKER_SPARK_PALETTE = [
      '#ffe59e', // shimmering gold
      '#f7c56b', // deep warm gold
      '#f7b2c4', // blush-pink
      '#ffd9e4', // soft rose blush
      '#fff8e8', // warm white
    ];

    const pts = [];
    // Dense organic sampling -> thousands of delicate swirling sparks forming her outline & features
    for (let y = 1; y < sampleSize - 1; y += 2) {
      for (let x = 1; x < sampleSize - 1; x += 2) {
        const idx = y * sampleSize + x;
        const p = idx * 4;
        const a = data[p + 3] / 255;
        if (a < 0.22) continue;

        const gx = Math.abs(lum[idx + 1] - lum[idx - 1]);
        const gy = Math.abs(lum[idx + sampleSize] - lum[idx - sampleSize]);
        const edge = Math.min(1, Math.sqrt(gx * gx + gy * gy) * 4.8);

        // High density along edges (hair, glasses, eyes, smile) + shimmering halo scatter across portrait
        const keepProb = edge > 0.2 ? 0.96 : 0.34;
        if (Math.random() > keepProb) continue;

        const jx = (Math.random() - 0.5) * 1.8;
        const jy = (Math.random() - 0.5) * 1.8;
        const targetX = offsetX + ((x + jx) / sampleSize) * displaySize;
        const targetY = offsetY + ((y + jy) / sampleSize) * displaySize;

        // Shimmering gold, blush-pink, and warm white cracker sparks
        const color =
          edge > 0.38
            ? CRACKER_SPARK_PALETTE[Math.random() > 0.45 ? 4 : 0]
            : CRACKER_SPARK_PALETTE[Math.floor(Math.random() * CRACKER_SPARK_PALETTE.length)];

        // Swirl start position from an expanding firework burst
        const burstAngle = Math.random() * Math.PI * 2;
        const burstRadius = 35 + Math.random() * Math.min(width, height) * 0.36;
        const startX = centerX + Math.cos(burstAngle) * burstRadius;
        const startY = centerY + Math.sin(burstAngle) * burstRadius;

        const isEdge = edge > 0.3;
        pts.push({
          x: startX,
          y: startY,
          tx: targetX,
          ty: targetY,
          vx: Math.cos(burstAngle) * (3 + Math.random() * 4.5),
          vy: Math.sin(burstAngle) * (3 + Math.random() * 4.5),
          size: isEdge ? 1.05 + Math.random() * 0.95 : 0.7 + Math.random() * 0.65,
          color,
          isEdge,
          baseAlpha: isEdge ? 0.95 : 0.68,
          phase: Math.random() * Math.PI * 2,
          swirl: (Math.random() > 0.5 ? 1 : -1) * (0.045 + Math.random() * 0.045),
          settleSpeed: 0.044 + Math.random() * 0.036,
          delay: Math.floor(Math.random() * 18),
        });
      }
    }

    return pts;
  }

  function stopPortraitSong() {
    if (!portraitAudio) return;
    portraitAudio.pause();
    portraitAudio.currentTime = 0;
  }

  function playPortraitSong() {
    if (!portraitAudio) return;
    sfxMuted = true; // Remove all background cracker sounds once this song starts
    portraitAudio.currentTime = 0;
    portraitAudio.volume = 0.9;
    portraitAudio.play().catch(() => {});
  }

  function startPortraitSequence() {
    clearTimers();
    stopRidhimaSong();
    if (!portraitReady) {
      loadPortraitImage();
    }

    celebrationStage.classList.add('fade-out');
    setTimeout(() => {
      celebrationStage.hidden = true;
      celebrationStage.classList.remove('fade-out');
    }, 600);

    mode = 'portrait';
    portraitParticles = [];
    portraitGlowAlpha = 0;
    portraitPhotoAlpha = 0;
    portraitStage.hidden = false;
    // Start looping portrait-song audio right as Leeza's image begins to show (and silence all cracker SFX)
    playPortraitSong();
    scheduleMoonHighlight();
    if (moonLayer) {
      setTimeout(() => {
        if (mode === 'portrait') {
          moonLayer.classList.add('is-full');
        }
      }, 900);
    }

    // Launch a celebratory trio of rockets that bursts into Leeza's glowing sky portrait
    const targetY = Math.max(120, height * 0.36);
    launchRocket({
      startX: width * 0.5,
      targetX: width * 0.5,
      targetY,
      isHero: true,
      onExplode: () => {
        portraitParticles = buildPortraitParticles();
      },
    });
    setTimeout(() => {
      launchRocket({ startX: width * 0.24, targetX: width * 0.28, targetY: height * 0.28 });
      launchRocket({ startX: width * 0.76, targetX: width * 0.72, targetY: height * 0.28 });
    }, 240);

    // Occasional distant sky fireworks framing her portrait
    autoFireworkTimer = setInterval(() => {
      if (document.hidden || mode !== 'portrait') return;
      const side = Math.random() > 0.5 ? 0.1 + Math.random() * 0.18 : 0.72 + Math.random() * 0.18;
      launchRocket({
        startX: width * side,
        targetX: width * (side + (Math.random() - 0.5) * 0.08),
        targetY: height * (0.14 + Math.random() * 0.3),
      });
    }, 2900);
  }

  function stopRidhimaSong() {
    if (!ridhimaAudio) return;
    ridhimaAudio.pause();
    ridhimaAudio.currentTime = 0;
    if (moonStarBtn) moonStarBtn.classList.remove('is-playing');
    if (songStatusIcon) songStatusIcon.textContent = '▶';
    if (songStatusText) songStatusText.textContent = 'Play: Star Song';
  }

  function playRidhimaSong() {
    if (!ridhimaAudio) return;
    ridhimaAudio.volume = 0.9;
    ridhimaAudio
      .play()
      .then(() => {
        if (moonStarBtn) moonStarBtn.classList.add('is-playing');
        if (songStatusIcon) songStatusIcon.textContent = '❚❚';
        if (songStatusText) songStatusText.textContent = 'Playing: Star Song';
      })
      .catch(() => {
        if (songStatusIcon) songStatusIcon.textContent = '▶';
        if (songStatusText) songStatusText.textContent = 'Play: Star Song';
      });
  }

  function resumePortraitSong() {
    if (!portraitAudio || mode !== 'portrait') return;
    sfxMuted = true;
    portraitAudio.volume = 0.9;
    portraitAudio.play().catch(() => {});
  }

  function closePopupAndReturnToPortraitSong() {
    stopRidhimaSong();
    resumePortraitSong();
  }

  function startCountdown() {
    clearTimers();
    stopPortraitSong();
    stopRidhimaSong();
    sfxMuted = false; // Restore countdown & cracker SFX for the New Year reveal
    if (starModal) starModal.hidden = true;
    if (moonLayer) {
      moonLayer.classList.remove('is-full');
      moonLayer.classList.remove('is-highlighted');
    }
    mode = 'countdown';
    rockets = [];
    particles = [];
    shockwaves = [];

    welcomeStage.hidden = true;
    welcomeStage.classList.remove('fade-out');
    celebrationStage.hidden = true;
    celebrationStage.classList.remove('fade-out');
    portraitStage.hidden = true;
    portraitParticles = [];
    portraitGlowAlpha = 0;
    portraitPhotoAlpha = 0;
    countdownStage.hidden = false;
    countdownStage.classList.remove('fade-out');

    let current = 5;

    const tick = () => {
      countdownNumber.textContent = String(current);
      countdownNumber.classList.remove('pop');
      // Reflow to restart keyframe animation cleanly
      void countdownNumber.offsetWidth;
      countdownNumber.classList.add('pop');

      // Progress ring sweeps from full down to empty
      const progress = (5 - current) / 5;
      ringProgress.style.strokeDashoffset = `${progress * RING_CIRCUMFERENCE}`;
      playTick(current);

      if (current === 1) {
        ringProgress.style.strokeDashoffset = `${RING_CIRCUMFERENCE}`;
        countdownTimer = setTimeout(() => {
          beginLaunchSequence();
        }, 900);
        return;
      }

      current -= 1;
      countdownTimer = setTimeout(tick, 1000);
    };

    tick();
  }

  function beginLaunchSequence() {
    mode = 'launch';
    countdownStage.classList.add('fade-out');

    setTimeout(() => {
      countdownStage.hidden = true;
    }, 620);

    // Launch the hero rocket right up the center of the sky
    launchRocket({
      startX: width * 0.5,
      targetX: width * 0.5,
      targetY: height * 0.27,
      isHero: true,
      onExplode: (x, y) => {
        mode = 'celebration';
        celebrationStage.hidden = false;

        // Flanking celebratory rockets
        setTimeout(() => {
          launchRocket({ startX: width * 0.22, targetX: width * 0.26, targetY: height * 0.25 });
          launchRocket({ startX: width * 0.78, targetX: width * 0.74, targetY: height * 0.24 });
        }, 420);

        // Gentle ongoing fireworks in the night sky
        autoFireworkTimer = setInterval(() => {
          if (document.hidden || mode !== 'celebration') return;
          const burstCount = Math.random() > 0.65 ? 2 : 1;
          for (let i = 0; i < burstCount; i++) {
            setTimeout(() => {
              launchRocket({
                startX: width * (0.14 + Math.random() * 0.72),
                targetX: width * (0.15 + Math.random() * 0.7),
                targetY: height * (0.14 + Math.random() * 0.28),
              });
            }, i * 320);
          }
        }, 2300);

        // Quick transition into Leeza's sky-cracker portrait right after Happy New Year 2027 Leeza
        portraitTransitionTimer = setTimeout(() => {
          if (mode === 'celebration' && letterModal.hidden) {
            startPortraitSequence();
          }
        }, 2400);
      },
    });
  }

  /* -------- Render Loop -------- */
  function drawHeart(cx, cy, size, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = `rgba(247, 178, 196, ${alpha})`;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.35);
    ctx.bezierCurveTo(-size, -size * 0.35, -size * 0.5, -size * 1.15, 0, -size * 0.45);
    ctx.bezierCurveTo(size * 0.5, -size * 1.15, size, -size * 0.35, 0, size * 0.35);
    ctx.fill();
    ctx.restore();
  }

  function render(time) {
    // Deep sky clear with subtle motion trail during fireworks
    ctx.fillStyle = mode === 'countdown' ? 'rgba(6, 7, 22, 0.35)' : 'rgba(5, 6, 18, 0.24)';
    ctx.fillRect(0, 0, width, height);

    // Subtle flash glow on burst
    if (skyFlash > 0.005) {
      const grad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.28,
        10,
        width * 0.5,
        height * 0.28,
        Math.max(width, height) * 0.75
      );
      grad.addColorStop(0, `rgba(255, 226, 176, ${skyFlash * 0.55})`);
      grad.addColorStop(0.5, `rgba(247, 178, 196, ${skyFlash * 0.22})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      skyFlash *= 0.92;
    }

    // Twinkling stars
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const twinkle = 0.65 + 0.35 * Math.sin(time * s.twinkleSpeed * 0.06 + s.phase);
      ctx.globalAlpha = s.alpha * twinkle;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Gentle floating embers / hearts after reveal
    if (mode === 'celebration' || mode === 'portrait') {
      for (let i = 0; i < floatingEmbers.length; i++) {
        const e = floatingEmbers[i];
        e.y += e.vy;
        e.x += e.vx + Math.sin(time * 0.001 + e.phase) * 0.14;
        if (e.y < -20) {
          e.y = height + 10;
          e.x = Math.random() * width;
        }
        if (e.isHeart) {
          drawHeart(e.x, e.y, e.size * 2.2, e.alpha * 0.55);
        } else {
          ctx.fillStyle = `rgba(255, 230, 172, ${e.alpha})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Leeza's crisp, glowing cracker-spark portrait in the night sky
    if (mode === 'portrait' && portraitParticles.length > 0) {
      portraitGlowAlpha = Math.min(0.28, portraitGlowAlpha + 0.0035);
      portraitPhotoAlpha = Math.min(1.0, portraitPhotoAlpha + 0.011);

      const displaySize = Math.min(width * 0.74, height * 0.67, 490);
      const offsetX = width * 0.5 - displaySize * 0.5;
      const offsetY = Math.max(20, height * 0.055);
      const cx = width * 0.5;
      const cy = offsetY + displaySize * 0.5;

      // Soft golden firework halo behind her portrait
      const aura = ctx.createRadialGradient(cx, cy, 12, cx, cy, displaySize * 0.66);
      aura.addColorStop(0, `rgba(255, 224, 172, ${portraitGlowAlpha})`);
      aura.addColorStop(0.55, `rgba(247, 178, 196, ${portraitGlowAlpha * 0.5})`);
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, displaySize * 0.66, 0, Math.PI * 2);
      ctx.fill();

      // Fade in the crisp, high-resolution original portrait inside the swirling sparks
      if (portraitCanvas) {
        ctx.save();
        ctx.globalAlpha = portraitPhotoAlpha;
        ctx.shadowColor = 'rgba(255, 214, 165, 0.5)';
        ctx.shadowBlur = 30;
        ctx.drawImage(portraitCanvas, offsetX, offsetY, displaySize, displaySize);
        ctx.restore();
      }

      // Thousands of shimmering gold, blush-pink & warm white sparks swirling & snapping into place
      for (let i = 0; i < portraitParticles.length; i++) {
        const pt = portraitParticles[i];
        if (pt.delay > 0) {
          pt.delay -= 1;
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.vx *= 0.93;
          pt.vy *= 0.93;
        } else {
          const dx = pt.tx - pt.x;
          const dy = pt.ty - pt.y;
          const distSq = dx * dx + dy * dy;
          // Gentle tangential swirl while snapping into Leeza's portrait
          const swirlFactor = distSq > 25 ? pt.swirl : 0;
          pt.vx = pt.vx * 0.76 + (dx - dy * swirlFactor) * pt.settleSpeed;
          pt.vy = pt.vy * 0.76 + (dy + dx * swirlFactor) * pt.settleSpeed;
          pt.x += pt.vx;
          pt.y += pt.vy;
        }

        const shimmer = 0.55 + 0.45 * Math.sin(time * 0.0075 + pt.phase);
        const driftX = Math.sin(time * 0.002 + pt.phase) * 0.4;
        const driftY = Math.cos(time * 0.0018 + pt.phase) * 0.4;

        // Keep edge/outline sparks vibrant & bright, gently soften inner face sparks so her smile & eyes stay razor clear
        const fadeForClarity =
          pt.delay > 0 ? 1 : pt.isEdge ? Math.max(0.68, 1 - portraitPhotoAlpha * 0.28) : Math.max(0.24, 1 - portraitPhotoAlpha * 0.72);

        ctx.globalAlpha = pt.baseAlpha * shimmer * fadeForClarity;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x + driftX, pt.y + driftY, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Shockwaves
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.r += (sw.maxR - sw.r) * 0.08 + 2.5;
      sw.alpha *= 0.94;
      if (sw.alpha < 0.02) {
        shockwaves.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.strokeStyle = `rgba(255, 232, 180, ${sw.alpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Rising rockets
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > (r.isHero ? 26 : 14)) {
        r.trail.shift();
      }

      r.x += r.vx;
      r.y += r.vy;
      r.vy *= r.isHero ? 0.985 : 0.982;
      r.age += 1;

      // Trailing sparks
      if (Math.random() > 0.25) {
        particles.push({
          x: r.x + (Math.random() - 0.5) * 3,
          y: r.y + (Math.random() - 0.5) * 3,
          vx: (Math.random() - 0.5) * (r.isHero ? 1.8 : 0.9),
          vy: Math.random() * 1.6 + 0.4,
          size: r.isHero ? Math.random() * 2 + 1 : 1.1,
          color: Math.random() > 0.4 ? '#ffe49e' : '#ffb8cc',
          alpha: 0.9,
          decay: 0.036,
          gravity: 0.03,
          drag: 0.96,
          twinkle: false,
          trail: [],
        });
      }

      // Draw glowing tail
      for (let t = 0; t < r.trail.length; t++) {
        const pt = r.trail[t];
        const ratio = t / r.trail.length;
        ctx.fillStyle = r.isHero
          ? `rgba(255, 224, 150, ${ratio * 0.85})`
          : `rgba(255, 210, 180, ${ratio * 0.6})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, (r.isHero ? 3.8 : 2.2) * ratio, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rocket head
      ctx.save();
      ctx.fillStyle = '#fffdf2';
      ctx.shadowColor = '#ffd98a';
      ctx.shadowBlur = r.isHero ? 26 : 14;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.isHero ? 4.8 : 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (r.y <= r.targetY || r.age >= r.maxAge || r.vy > -0.7) {
        const { x, y, palette, isHero, onExplode } = r;
        rockets.splice(i, 1);
        explodeFirework(x, y, palette, isHero);
        if (typeof onExplode === 'function') {
          onExplode(x, y);
        }
      }
    }

    // Burst particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 6) p.trail.shift();

      p.vx *= p.drag;
      p.vy *= p.drag;
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;

      if (p.alpha <= 0.01) {
        particles.splice(i, 1);
        continue;
      }

      const flicker = p.twinkle ? 0.65 + 0.35 * Math.sin(time * 0.04 + i) : 1;
      const drawAlpha = Math.max(0, p.alpha * flicker);

      // Soft spark trail
      if (p.trail.length > 1) {
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = drawAlpha * 0.38;
        ctx.lineWidth = p.size * 0.85;
        ctx.beginPath();
        ctx.moveTo(p.trail[0].x, p.trail[0].y);
        for (let t = 1; t < p.trail.length; t++) {
          ctx.lineTo(p.trail[t].x, p.trail[t].y);
        }
        ctx.stroke();
      }

      ctx.globalAlpha = drawAlpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    requestAnimationFrame(render);
  }

  /* -------- Event Bindings -------- */
  window.addEventListener('resize', resize);
  window.addEventListener('pointerdown', unlockAudioOnGesture, { passive: true });
  window.addEventListener('keydown', unlockAudioOnGesture, { passive: true });

  soundToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleSound();
  });

  // Clicking/tapping anywhere in the sky launches a firework (and enables audio quietly on first tap)
  canvas.addEventListener('click', (e) => {
    if (mode !== 'celebration' && mode !== 'portrait') return;
    launchRocket({
      startX: e.clientX + (Math.random() - 0.5) * 80,
      targetX: e.clientX,
      targetY: Math.min(Math.max(e.clientY, height * 0.12), height * 0.52),
      isHero: false,
    });
  });

  if (showPortraitBtn) {
    showPortraitBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      startPortraitSequence();
    });
  }

  backGreetingBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    clearTimers();
    stopPortraitSong();
    stopRidhimaSong();
    sfxMuted = false; // Restore cracker SFX back on the 2027 greeting page
    if (starModal) starModal.hidden = true;
    if (moonLayer) {
      moonLayer.classList.remove('is-full');
      moonLayer.classList.remove('is-highlighted');
    }
    portraitStage.hidden = true;
    portraitParticles = [];
    portraitGlowAlpha = 0;
    portraitPhotoAlpha = 0;
    mode = 'celebration';
    celebrationStage.hidden = false;
    autoFireworkTimer = setInterval(() => {
      if (document.hidden || mode !== 'celebration') return;
      launchRocket({
        startX: width * (0.14 + Math.random() * 0.72),
        targetX: width * (0.15 + Math.random() * 0.7),
        targetY: height * (0.14 + Math.random() * 0.28),
      });
    }, 2300);
  });

  if (portraitLetterBtn) {
    portraitLetterBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (starModal) starModal.hidden = true;
      letterModal.hidden = false;
    });
  }

  if (newsForLeezaBtn) {
    newsForLeezaBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (starModal) starModal.hidden = true;
      letterModal.hidden = false;
    });
  }

  if (importantMsgBtn) {
    importantMsgBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      letterModal.hidden = true;
      if (importantModal) importantModal.hidden = false;
    });
  }

  if (closeImportantModalBtn) {
    closeImportantModalBtn.addEventListener('click', () => {
      importantModal.hidden = true;
      closePopupAndReturnToPortraitSong();
    });
  }

  if (importantModal) {
    importantModal.addEventListener('click', (e) => {
      if (e.target === importantModal) {
        importantModal.hidden = true;
        closePopupAndReturnToPortraitSong();
      }
    });
  }

  portraitReplayBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    startCountdown();
  });

  startSurpriseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    // Unlock audio immediately on the welcome button click
    ensureAudio();
    if (audioEnabled) {
      soundIcon.textContent = '🔊';
      soundLabel.textContent = 'Sound on';
    }
    welcomeStage.classList.add('fade-out');
    setTimeout(() => {
      startCountdown();
    }, 380);
  });

  if (replayBtn) {
    replayBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      startCountdown();
    });
  }

  if (openLetterBtn) {
    openLetterBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      letterModal.hidden = false;
    });
  }

  closeLetterBtn.addEventListener('click', () => {
    letterModal.hidden = true;
    closePopupAndReturnToPortraitSong();
  });

  letterModal.addEventListener('click', (e) => {
    if (e.target === letterModal) {
      letterModal.hidden = true;
      closePopupAndReturnToPortraitSong();
    }
  });

  function updateStarScrollButton() {
    if (!starCard || !starScrollBtn || !starModal || starModal.hidden) return;
    const maxScroll = starCard.scrollHeight - starCard.clientHeight;
    if (maxScroll <= 16) {
      starScrollBtn.hidden = true;
      return;
    }
    starScrollBtn.hidden = false;
    const atBottom = starCard.scrollTop >= maxScroll - 24;
    if (starScrollText) starScrollText.textContent = atBottom ? 'Back to top' : 'Scroll down';
    if (starScrollIcon) starScrollIcon.textContent = atBottom ? '↑' : '↓';
  }

  if (starCard) {
    starCard.addEventListener('scroll', updateStarScrollButton, { passive: true });
  }

  if (starScrollBtn && starCard) {
    starScrollBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const maxScroll = starCard.scrollHeight - starCard.clientHeight;
      const atBottom = starCard.scrollTop >= maxScroll - 24;
      if (atBottom) {
        starCard.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        starCard.scrollTo({
          top: Math.min(maxScroll, starCard.scrollTop + Math.max(220, starCard.clientHeight * 0.65)),
          behavior: 'smooth',
        });
      }
    });
  }

  window.addEventListener('resize', updateStarScrollButton);

  if (moonTapBtn) {
    moonTapBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (mode !== 'portrait') return;
      if (portraitAudio) portraitAudio.pause(); // Pause photo song while 'tap me' is open
      sfxMuted = true; // Keep background cracker sounds silenced during star song too
      starModal.hidden = false;
      if (starCard) starCard.scrollTop = 0;
      setTimeout(updateStarScrollButton, 80);
      setTimeout(updateStarScrollButton, 450);
      playRidhimaSong();
    });
  }

  if (closeStarModalBtn) {
    closeStarModalBtn.addEventListener('click', () => {
      starModal.hidden = true;
      closePopupAndReturnToPortraitSong();
    });
  }

  if (starModal) {
    starModal.addEventListener('click', (e) => {
      if (e.target === starModal) {
        starModal.hidden = true;
        closePopupAndReturnToPortraitSong();
      }
    });
  }

  if (toggleSongBtn) {
    toggleSongBtn.addEventListener('click', () => {
      if (ridhimaAudio.paused) {
        playRidhimaSong();
      } else {
        stopRidhimaSong();
      }
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !letterModal.hidden) {
      letterModal.hidden = true;
      closePopupAndReturnToPortraitSong();
    }
    if (e.key === 'Escape' && starModal && !starModal.hidden) {
      starModal.hidden = true;
      closePopupAndReturnToPortraitSong();
    }
    if (e.key === 'Escape' && importantModal && !importantModal.hidden) {
      importantModal.hidden = true;
      closePopupAndReturnToPortraitSong();
    }
  });

  // Boot: preload portrait & show the Welcome, Leeza button first
  resize();
  initEmbers();
  loadPortraitImage();
  requestAnimationFrame(render);
  welcomeStage.hidden = false;
  countdownStage.hidden = true;
  celebrationStage.hidden = true;
  portraitStage.hidden = true;
})();
