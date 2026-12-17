'use strict';

/* ============================================================
   CUBECRAFT — Частицы и естественный Web Audio foley-синтезатор
   ============================================================ */

/* ------------------------------------------------------------------
   Частицы и звук
   ------------------------------------------------------------------ */
const particleGeometry = new THREE.BoxGeometry(0.12, 0.12, 0.12);
const particleMaterials = new Map();

function spawnColoredParticles(x, y, z, color, count = 9, spread = 0.6, power = 3) {
  let material = particleMaterials.get(color);
  if (!material) {
    material = new THREE.MeshBasicMaterial({ color });
    particleMaterials.set(color, material);
  }

  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(particleGeometry, material);
    mesh.position.set(
      x + (Math.random() - 0.5) * spread,
      y + (Math.random() - 0.5) * spread * 0.7,
      z + (Math.random() - 0.5) * spread
    );
    mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    scene.add(mesh);
    particles.push({
      mesh,
      vel: new THREE.Vector3(
        (Math.random() - 0.5) * power,
        (0.3 + Math.random() * 0.7) * power,
        (Math.random() - 0.5) * power
      ),
      life: 0.45 + Math.random() * 0.45,
      max: 0.9,
    });
  }
}

function spawnBreakParticles(x, y, z, id) {
  const color = BLOCKS[id] ? BLOCKS[id].color : 0xffffff;
  spawnColoredParticles(x + 0.5, y + 0.5, z + 0.5, color, 9, 0.7, 3);
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      scene.remove(p.mesh);
      particles.splice(i, 1);
      continue;
    }
    p.vel.y -= 18 * dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.mesh.rotation.x += dt * 5;
    p.mesh.rotation.y += dt * 3;
    const s = Math.max(0.05, Math.min(1, p.life / p.max * 2));
    p.mesh.scale.setScalar(s);
  }
}

let audioCtx = null;
let noiseBuffer = null;
let pinkNoiseBuffer = null;
let brownNoiseBuffer = null;
let muted = false;

function ensureAudio() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audioCtx = new AC();
  const length = Math.floor(audioCtx.sampleRate * 1.0);

  /* Белый шум — песок, листва, стекло, всплески */
  noiseBuffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const wData = noiseBuffer.getChannelData(0);
  for (let i = 0; i < length; i++) wData[i] = Math.random() * 2 - 1;

  /* Розовый шум — естественный камень, земля, гравий, дерево, трава */
  pinkNoiseBuffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const pData = pinkNoiseBuffer.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    pData[i] = clamp((b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11, -1, 1);
    b6 = white * 0.115926;
  }

  /* Коричневый шум — глубокий глухой стук дерева, обсидиана, земли, взрывов */
  brownNoiseBuffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const brData = brownNoiseBuffer.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    lastOut = (lastOut + 0.03 * white) / 1.03;
    brData[i] = clamp(lastOut * 3.2, -1, 1);
  }
}

/* Естественные фоли-профили для каждого из 50 блоков (pink/brown/white шум + мягкие обертоны) */
const BLOCK_SOUNDS = {
  [B.GRASS]:          { buf: 'pink',  filter: 'bandpass', breakFreq: 1050, placeFreq: 680,  q: 0.9, breakDur: 0.16, placeDur: 0.11, vol: 0.24, body: [135, 72, 0.07, 0.06], grains: 2 },
  [B.DIRT]:           { buf: 'brown', filter: 'lowpass',  breakFreq: 620,  placeFreq: 440,  q: 0.7, breakDur: 0.17, placeDur: 0.12, vol: 0.28, body: [110, 58, 0.08, 0.08], grains: 2 },
  [B.FARMLAND]:       { buf: 'brown', filter: 'lowpass',  breakFreq: 560,  placeFreq: 390,  q: 0.8, breakDur: 0.17, placeDur: 0.12, vol: 0.28, body: [98, 52, 0.08, 0.08],  grains: 2 },
  [B.STONE]:          { buf: 'pink',  filter: 'bandpass', breakFreq: 1480, placeFreq: 980,  q: 1.9, breakDur: 0.14, placeDur: 0.09, vol: 0.25, body: [240, 125, 0.055, 0.05], grains: 2 },
  [B.STONE_BRICKS]:   { buf: 'pink',  filter: 'bandpass', breakFreq: 1620, placeFreq: 1080, q: 2.1, breakDur: 0.14, placeDur: 0.09, vol: 0.24, body: [275, 145, 0.055, 0.05], grains: 2 },
  [B.SAND]:           { buf: 'white', filter: 'bandpass', breakFreq: 2150, placeFreq: 1550, q: 0.7, breakDur: 0.21, placeDur: 0.15, vol: 0.16, body: [190, 140, 0.05, 0.02], grains: 3 },
  [B.SANDSTONE]:      { buf: 'pink',  filter: 'bandpass', breakFreq: 1650, placeFreq: 1120, q: 1.7, breakDur: 0.15, placeDur: 0.10, vol: 0.23, body: [260, 138, 0.055, 0.045], grains: 2 },
  [B.GRAVEL]:         { buf: 'pink',  filter: 'bandpass', breakFreq: 1380, placeFreq: 920,  q: 1.1, breakDur: 0.22, placeDur: 0.14, vol: 0.25, body: [175, 95, 0.06, 0.04],  grains: 4 },
  [B.CLAY]:           { buf: 'brown', filter: 'bandpass', breakFreq: 760,  placeFreq: 520,  q: 1.2, breakDur: 0.16, placeDur: 0.12, vol: 0.25, body: [155, 92, 0.08, 0.06],  grains: 1 },
  [B.WATER]:          { buf: 'white', filter: 'bandpass', breakFreq: 780,  placeFreq: 620,  q: 1.1, breakDur: 0.26, placeDur: 0.22, vol: 0.20, body: [290, 480, 0.11, 0.045], grains: 3 },
  [B.LOG]:            { buf: 'brown', filter: 'lowpass',  breakFreq: 520,  placeFreq: 380,  q: 1.1, breakDur: 0.17, placeDur: 0.11, vol: 0.26, body: [175, 96, 0.09, 0.11],  grains: 2 },
  [B.BIRCH_LOG]:      { buf: 'brown', filter: 'lowpass',  breakFreq: 610,  placeFreq: 440,  q: 1.1, breakDur: 0.16, placeDur: 0.11, vol: 0.24, body: [205, 112, 0.085, 0.10], grains: 2 },
  [B.SPRUCE_LOG]:     { buf: 'brown', filter: 'lowpass',  breakFreq: 460,  placeFreq: 330,  q: 1.2, breakDur: 0.18, placeDur: 0.12, vol: 0.27, body: [152, 82, 0.10, 0.11],  grains: 2 },
  [B.LEAVES]:         { buf: 'white', filter: 'highpass', breakFreq: 2450, placeFreq: 1900, q: 0.8, breakDur: 0.19, placeDur: 0.13, vol: 0.14, body: [420, 260, 0.045, 0.02], grains: 3 },
  [B.BIRCH_LEAVES]:   { buf: 'white', filter: 'highpass', breakFreq: 2620, placeFreq: 2040, q: 0.8, breakDur: 0.18, placeDur: 0.12, vol: 0.13, body: [460, 290, 0.045, 0.02], grains: 3 },
  [B.SPRUCE_LEAVES]:  { buf: 'white', filter: 'highpass', breakFreq: 2220, placeFreq: 1750, q: 0.9, breakDur: 0.19, placeDur: 0.13, vol: 0.14, body: [380, 230, 0.045, 0.02], grains: 3 },
  [B.PLANKS]:         { buf: 'pink',  filter: 'bandpass', breakFreq: 840,  placeFreq: 610,  q: 1.5, breakDur: 0.14, placeDur: 0.10, vol: 0.22, body: [235, 128, 0.08, 0.10], grains: 1 },
  [B.OAK_FENCE]:      { buf: 'pink',  filter: 'bandpass', breakFreq: 960,  placeFreq: 700,  q: 1.6, breakDur: 0.13, placeDur: 0.09, vol: 0.20, body: [265, 148, 0.075, 0.09], grains: 1 },
  [B.GLASS]:          { buf: 'white', filter: 'highpass', breakFreq: 3600, placeFreq: 2700, q: 1.6, breakDur: 0.24, placeDur: 0.08, vol: 0.17, body: [1850, 1180, 0.12, 0.06], shatter: 5 },
  [B.BRICK]:          { buf: 'pink',  filter: 'bandpass', breakFreq: 1850, placeFreq: 1320, q: 2.3, breakDur: 0.15, placeDur: 0.09, vol: 0.23, body: [390, 215, 0.06, 0.05], grains: 2 },
  [B.COBBLE]:         { buf: 'pink',  filter: 'bandpass', breakFreq: 1220, placeFreq: 840,  q: 1.6, breakDur: 0.18, placeDur: 0.11, vol: 0.26, body: [205, 102, 0.07, 0.06], grains: 3 },
  [B.MOSSY_COBBLE]:   { buf: 'pink',  filter: 'bandpass', breakFreq: 1120, placeFreq: 760,  q: 1.4, breakDur: 0.18, placeDur: 0.11, vol: 0.25, body: [188, 94, 0.075, 0.06], grains: 3 },
  [B.SNOW]:           { buf: 'white', filter: 'bandpass', breakFreq: 1950, placeFreq: 1420, q: 0.7, breakDur: 0.18, placeDur: 0.14, vol: 0.14, body: [260, 155, 0.06, 0.025], grains: 2 },
  [B.HAY_BALE]:       { buf: 'white', filter: 'bandpass', breakFreq: 1750, placeFreq: 1220, q: 0.9, breakDur: 0.20, placeDur: 0.14, vol: 0.17, body: [180, 110, 0.07, 0.04],  grains: 3 },
  [B.COAL_ORE]:       { buf: 'pink',  filter: 'bandpass', breakFreq: 1360, placeFreq: 910,  q: 1.9, breakDur: 0.16, placeDur: 0.10, vol: 0.24, body: [230, 118, 0.065, 0.055], grains: 2 },
  [B.COPPER_ORE]:     { buf: 'pink',  filter: 'bandpass', breakFreq: 1840, placeFreq: 1320, q: 2.2, breakDur: 0.17, placeDur: 0.11, vol: 0.22, body: [560, 410, 0.11, 0.065], shatter: 2 },
  [B.IRON_ORE]:       { buf: 'pink',  filter: 'bandpass', breakFreq: 1920, placeFreq: 1380, q: 2.3, breakDur: 0.17, placeDur: 0.11, vol: 0.22, body: [620, 460, 0.11, 0.065], shatter: 2 },
  [B.GOLD_ORE]:       { buf: 'pink',  filter: 'bandpass', breakFreq: 2250, placeFreq: 1620, q: 2.4, breakDur: 0.18, placeDur: 0.11, vol: 0.20, body: [960, 740, 0.13, 0.07],  shatter: 2 },
  [B.REDSTONE_ORE]:   { buf: 'white', filter: 'highpass', breakFreq: 2550, placeFreq: 1840, q: 1.9, breakDur: 0.20, placeDur: 0.11, vol: 0.19, body: [1320, 960, 0.14, 0.07], shatter: 3 },
  [B.LAPIS_ORE]:      { buf: 'pink',  filter: 'bandpass', breakFreq: 2150, placeFreq: 1560, q: 2.2, breakDur: 0.18, placeDur: 0.11, vol: 0.20, body: [840, 620, 0.13, 0.07],  shatter: 3 },
  [B.DIAMOND_ORE]:    { buf: 'white', filter: 'highpass', breakFreq: 2700, placeFreq: 1950, q: 2.0, breakDur: 0.22, placeDur: 0.12, vol: 0.18, body: [1580, 1220, 0.16, 0.075], shatter: 4 },
  [B.EMERALD_ORE]:    { buf: 'white', filter: 'highpass', breakFreq: 2850, placeFreq: 2050, q: 2.1, breakDur: 0.22, placeDur: 0.12, vol: 0.18, body: [1760, 1360, 0.16, 0.075], shatter: 4 },
  [B.IRON_BLOCK]:     { buf: 'pink',  filter: 'bandpass', breakFreq: 2100, placeFreq: 1520, q: 3.2, breakDur: 0.19, placeDur: 0.13, vol: 0.20, body: [720, 580, 0.16, 0.09],  shatter: 2 },
  [B.GOLD_BLOCK]:     { buf: 'pink',  filter: 'bandpass', breakFreq: 2350, placeFreq: 1740, q: 3.4, breakDur: 0.20, placeDur: 0.13, vol: 0.19, body: [1040, 860, 0.18, 0.09], shatter: 3 },
  [B.DIAMOND_BLOCK]:  { buf: 'white', filter: 'highpass', breakFreq: 2950, placeFreq: 2150, q: 2.6, breakDur: 0.23, placeDur: 0.13, vol: 0.18, body: [1720, 1420, 0.20, 0.085], shatter: 4 },
  [B.BEDROCK]:        { buf: 'brown', filter: 'lowpass',  breakFreq: 290,  placeFreq: 240,  q: 1.5, breakDur: 0.18, placeDur: 0.14, vol: 0.30, body: [88, 48, 0.13, 0.11] },
  [B.GLOWSTONE]:      { buf: 'white', filter: 'highpass', breakFreq: 2950, placeFreq: 2150, q: 1.7, breakDur: 0.24, placeDur: 0.11, vol: 0.17, body: [1280, 880, 0.15, 0.07], shatter: 4 },
  [B.SEA_LANTERN]:    { buf: 'white', filter: 'highpass', breakFreq: 3150, placeFreq: 2320, q: 1.7, breakDur: 0.24, placeDur: 0.11, vol: 0.17, body: [1480, 1020, 0.15, 0.07], shatter: 4 },
  [B.JACK_LANTERN]:   { buf: 'pink',  filter: 'bandpass', breakFreq: 960,  placeFreq: 640,  q: 1.2, breakDur: 0.17, placeDur: 0.11, vol: 0.22, body: [240, 130, 0.09, 0.08], grains: 2 },
  [B.CRAFTING_TABLE]: { buf: 'brown', filter: 'bandpass', breakFreq: 760,  placeFreq: 540,  q: 1.3, breakDur: 0.16, placeDur: 0.11, vol: 0.23, body: [205, 118, 0.09, 0.10], grains: 2 },
  [B.BOOKSHELF]:      { buf: 'pink',  filter: 'bandpass', breakFreq: 1020, placeFreq: 710,  q: 1.1, breakDur: 0.17, placeDur: 0.12, vol: 0.21, body: [225, 135, 0.085, 0.08], grains: 2 },
  [B.OBSIDIAN]:       { buf: 'brown', filter: 'lowpass',  breakFreq: 380,  placeFreq: 310,  q: 2.2, breakDur: 0.24, placeDur: 0.16, vol: 0.30, body: [104, 44, 0.19, 0.14], grains: 2 },
  [B.LAVA]:           { buf: 'brown', filter: 'lowpass',  breakFreq: 340,  placeFreq: 240,  q: 1.6, breakDur: 0.28, placeDur: 0.22, vol: 0.28, body: [115, 58, 0.14, 0.08], grains: 2 },
  [B.SPONGE]:         { buf: 'pink',  filter: 'lowpass',  breakFreq: 680,  placeFreq: 490,  q: 0.7, breakDur: 0.16, placeDur: 0.12, vol: 0.22, body: [170, 110, 0.08, 0.05] },
  [B.WET_SPONGE]:     { buf: 'pink',  filter: 'bandpass', breakFreq: 860,  placeFreq: 620,  q: 1.2, breakDur: 0.20, placeDur: 0.15, vol: 0.24, body: [220, 130, 0.09, 0.06], grains: 2 },
  [B.CACTUS]:         { buf: 'pink',  filter: 'bandpass', breakFreq: 1420, placeFreq: 940,  q: 1.5, breakDur: 0.16, placeDur: 0.11, vol: 0.19, body: [340, 195, 0.08, 0.06], grains: 2 },
  [B.WOOL_RED]:       { buf: 'brown', filter: 'lowpass',  breakFreq: 510,  placeFreq: 370,  q: 0.5, breakDur: 0.16, placeDur: 0.13, vol: 0.20, body: [125, 86, 0.07, 0.04] },
  [B.WOOL_BLUE]:      { buf: 'brown', filter: 'lowpass',  breakFreq: 560,  placeFreq: 410,  q: 0.5, breakDur: 0.16, placeDur: 0.13, vol: 0.20, body: [138, 94, 0.07, 0.04] },
  [B.WOOL_GREEN]:     { buf: 'brown', filter: 'lowpass',  breakFreq: 535,  placeFreq: 390,  q: 0.5, breakDur: 0.16, placeDur: 0.13, vol: 0.20, body: [132, 90, 0.07, 0.04] },
  [B.WOOL_YELLOW]:    { buf: 'brown', filter: 'lowpass',  breakFreq: 590,  placeFreq: 430,  q: 0.5, breakDur: 0.16, placeDur: 0.13, vol: 0.20, body: [145, 98, 0.07, 0.04] },
  [B.TNT]:            { buf: 'pink',  filter: 'bandpass', breakFreq: 900,  placeFreq: 580,  q: 1.0, breakDur: 0.16, placeDur: 0.12, vol: 0.21, body: [165, 95, 0.09, 0.07],  grains: 2 },
  [B.TORCH]:          { buf: 'pink',  filter: 'bandpass', breakFreq: 1320, placeFreq: 940,  q: 1.4, breakDur: 0.12, placeDur: 0.09, vol: 0.17, body: [340, 220, 0.06, 0.055] },
  [B.TALL_GRASS]:     { buf: 'white', filter: 'highpass', breakFreq: 2650, placeFreq: 2100, q: 0.8, breakDur: 0.13, placeDur: 0.09, vol: 0.12, grains: 2 },
  [B.POPPY]:          { buf: 'white', filter: 'highpass', breakFreq: 2780, placeFreq: 2220, q: 0.8, breakDur: 0.12, placeDur: 0.09, vol: 0.11, grains: 2 },
  [B.DANDELION]:      { buf: 'white', filter: 'highpass', breakFreq: 2900, placeFreq: 2320, q: 0.8, breakDur: 0.12, placeDur: 0.09, vol: 0.11, grains: 2 },
  [B.WHEAT]:          { buf: 'white', filter: 'highpass', breakFreq: 2520, placeFreq: 1980, q: 0.9, breakDur: 0.15, placeDur: 0.10, vol: 0.13, grains: 3 },
};

function getNoiseBuf(kind) {
  if (kind === 'brown' && brownNoiseBuffer) return brownNoiseBuffer;
  if (kind === 'pink' && pinkNoiseBuffer) return pinkNoiseBuffer;
  return noiseBuffer;
}

function triggerNoiseBurst(t, filterType, freq, q, vol, dur, bufKind = 'pink') {
  const src = audioCtx.createBufferSource();
  src.buffer = getNoiseBuf(bufKind);
  const filter = audioCtx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(Math.max(60, freq), t);
  filter.Q.value = q;
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.linearRampToValueAtTime(Math.max(0.002, vol), t + Math.min(0.008, dur * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  const offset = Math.random() * 0.45;
  src.start(t, offset);
  src.stop(t + dur + 0.03);
}

function triggerTone(t, type, startHz, endHz, dur, vol) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(30, startHz), t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, endHz), t + dur);
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.linearRampToValueAtTime(Math.max(0.002, vol), t + Math.min(0.007, dur * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.01);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function playBlockSound(action, blockId) {
  if (muted) return;
  ensureAudio();
  if (!audioCtx) return;

  const p = BLOCK_SOUNDS[blockId] || BLOCK_SOUNDS[B.STONE];
  const t = audioCtx.currentTime;
  const jitter = 0.92 + Math.random() * 0.16;

  if (action === 'step') {
    triggerNoiseBurst(t, p.filter, p.placeFreq * 0.72 * jitter, p.q * 0.85, p.vol * 0.26, 0.075, p.buf);
    if (p.body) {
      const [f0, f1, dur, g] = p.body;
      triggerTone(t, 'sine', f0 * 0.82 * jitter, f1 * 0.82 * jitter, dur * 0.65, g * 0.28);
    }
    return;
  }

  if (action === 'hit') {
    /* Ритмичный естественный стук/скрежет при добыче блока */
    triggerNoiseBurst(t, p.filter, p.placeFreq * 1.18 * jitter, p.q * 1.05, p.vol * 0.48, 0.07, p.buf);
    if (p.body) {
      const [f0, f1, dur, g] = p.body;
      triggerTone(t, 'triangle', f0 * 1.08 * jitter, f1 * 0.96 * jitter, dur * 0.6, g * 0.55);
    }
    return;
  }

  const isBreak = action === 'break';
  const freq = (isBreak ? p.breakFreq : p.placeFreq) * jitter;
  const dur = isBreak ? p.breakDur : p.placeDur;
  const vol = isBreak ? p.vol : p.vol * 0.82;

  triggerNoiseBurst(t, p.filter, freq, p.q, vol, dur, p.buf);

  if (p.body) {
    const [f0, f1, td, tg] = p.body;
    const scale = isBreak ? 1.0 : 0.9;
    triggerTone(t, 'sine', f0 * scale * jitter, f1 * scale * jitter, td, tg * (isBreak ? 1.0 : 0.85));
  }

  const grains = isBreak ? (p.grains || 1) : Math.max(0, (p.grains || 1) - 1);
  for (let i = 1; i < grains; i++) {
    const delay = i * 0.028 + Math.random() * 0.018;
    triggerNoiseBurst(t + delay, p.filter, freq * (0.85 + Math.random() * 0.35), p.q, vol * 0.52, dur * 0.58, p.buf);
  }

  if (p.shatter && isBreak) {
    for (let i = 0; i < p.shatter; i++) {
      const delay = i * 0.028 + Math.random() * 0.016;
      const base = (p.body ? p.body[0] : 1600) * (0.82 + Math.random() * 0.55);
      triggerTone(t + delay, 'sine', base, base * 0.78, 0.09, 0.04);
    }
  }
}

const customLatexAudioBuffers = new Map();
const customLatexLoadAttempted = new Set();

function tryPlayCustomLatexClip(kind, volume = 0.45) {
  if (!audioCtx) return false;
  const cached = customLatexAudioBuffers.get(kind);
  if (cached && cached.length > 0) {
    const buf = cached[(Math.random() * cached.length) | 0];
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 0.92 + Math.random() * 0.16;
    const g = audioCtx.createGain();
    g.gain.value = volume;
    src.connect(g);
    g.connect(audioCtx.destination);
    src.start();
    return true;
  }
  if (!customLatexLoadAttempted.has(kind)) {
    customLatexLoadAttempted.add(kind);
    const dataMap = typeof window !== 'undefined' && window.LATEX_SOUNDS_DATA ? window.LATEX_SOUNDS_DATA : null;
    const sources = [];
    if (dataMap && Array.isArray(dataMap[kind])) {
      sources.push(...dataMap[kind]);
    } else if (typeof location !== 'undefined' && location.protocol !== 'file:') {
      const fileMap = {
        latexCreak: 'assets/audio/latex_creak.mp3',
        latexStep: 'assets/audio/latex_step.mp3',
        latexStretch: 'assets/audio/latex_stretch.mp3',
        latexAttack: 'assets/audio/latex_attack.mp3',
        latexPat: 'assets/audio/latex_pat.mp3',
      };
      if (fileMap[kind]) sources.push(fileMap[kind]);
    }
    if (sources.length > 0 && typeof fetch === 'function') {
      Promise.all(sources.map((url) =>
        fetch(url)
          .then((r) => (r.ok ? r.arrayBuffer() : null))
          .then((ab) => (ab && audioCtx ? audioCtx.decodeAudioData(ab.slice(0)) : null))
          .catch(() => null)
      )).then((bufs) => {
        const valid = bufs.filter(Boolean);
        if (valid.length > 0) customLatexAudioBuffers.set(kind, valid);
      });
    }
  }
  return false;
}

function playLatexStickSlip(t, opts = {}) {
  if (!audioCtx || !pinkNoiseBuffer) return;
  const pitch = (opts.pitch || 1.0) * (0.9 + Math.random() * 0.22);
  const dur = opts.dur || 0.16;
  const vol = opts.vol || 0.045;
  const startHz = (opts.startHz || 540) * pitch;
  const endHz = (opts.endHz || 880) * pitch;
  const flutterHz = (opts.flutterHz || 38) * (0.85 + Math.random() * 0.3);

  /* 1. Stick-slip основной резиновый скрип с микро-вибрацией (FM + AM трение) */
  const osc = audioCtx.createOscillator();
  osc.type = opts.wave || 'triangle';
  osc.frequency.setValueAtTime(startHz, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(90, endHz), t + dur * 0.65);
  osc.frequency.exponentialRampToValueAtTime(Math.max(80, startHz * 0.82), t + dur);

  const lfo = audioCtx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(flutterHz, t);
  const lfoDepth = audioCtx.createGain();
  lfoDepth.gain.setValueAtTime(startHz * (opts.flutterDepth || 0.14), t);
  lfo.connect(lfoDepth);
  lfoDepth.connect(osc.frequency);

  const bp = audioCtx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime((startHz + endHz) * 0.65, t);
  bp.Q.setValueAtTime(opts.q || 4.8, t);

  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.min(0.018, dur * 0.2));
  g.gain.exponentialRampToValueAtTime(vol * 0.45, t + dur * 0.65);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

  osc.connect(bp);
  bp.connect(g);
  g.connect(audioCtx.destination);
  osc.start(t);
  lfo.start(t);
  osc.stop(t + dur + 0.02);
  lfo.stop(t + dur + 0.02);

  /* 2. Глянцевое высокочастотное скольжение резины */
  const nSrc = audioCtx.createBufferSource();
  nSrc.buffer = pinkNoiseBuffer;
  const nFilter = audioCtx.createBiquadFilter();
  nFilter.type = 'bandpass';
  nFilter.frequency.setValueAtTime((opts.rubStart || 1600) * pitch, t);
  nFilter.frequency.exponentialRampToValueAtTime((opts.rubEnd || 2750) * pitch, t + dur);
  nFilter.Q.setValueAtTime(opts.rubQ || 6.2, t);
  const ng = audioCtx.createGain();
  ng.gain.setValueAtTime(0.0001, t);
  ng.gain.linearRampToValueAtTime(vol * (opts.rubGain || 1.25), t + Math.min(0.015, dur * 0.18));
  ng.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  nSrc.connect(nFilter);
  nFilter.connect(ng);
  ng.connect(audioCtx.destination);
  nSrc.start(t, Math.random() * 0.35, dur + 0.03);

  /* 3. Опциональный упругий щелчок/натяжение латекса */
  if (opts.snap) {
    triggerTone(t, 'sine', 240 * pitch, 115 * pitch, 0.055, vol * 1.15);
    triggerNoiseBurst(t, 'highpass', 2200 * pitch, 1.8, vol * 0.9, 0.035, 'white');
  }
}

function playSound(kind) {
  if (muted) return;
  ensureAudio();
  if (!audioCtx) return;

  const t = audioCtx.currentTime;

  if (kind === 'break' || kind === 'place' || kind === 'step' || kind === 'hit') {
    playBlockSound(kind, B.STONE);
    return;
  }

  if (kind === 'spawnEgg') {
    triggerNoiseBurst(t, 'bandpass', 1100, 1.4, 0.08, 0.07, 'pink');
    triggerTone(t, 'sine', 340, 680, 0.09, 0.07);
    triggerTone(t + 0.05, 'sine', 540, 880, 0.09, 0.055);
    return;
  }

  if (kind === 'hurt') {
    triggerNoiseBurst(t, 'lowpass', 580, 0.9, 0.24, 0.14, 'brown');
    triggerTone(t, 'triangle', 165, 76, 0.16, 0.11);
  }

  if (kind === 'explosion') {
    triggerNoiseBurst(t, 'lowpass', 720, 0.7, 0.58, 0.85, 'brown');
    triggerNoiseBurst(t + 0.02, 'bandpass', 1200, 0.9, 0.32, 0.42, 'pink');
    triggerTone(t, 'sine', 88, 28, 0.55, 0.34);
  }

  if (kind === 'mobHit') {
    triggerNoiseBurst(t, 'lowpass', 720, 1.0, 0.18, 0.09, 'pink');
    triggerTone(t, 'triangle', 175, 92, 0.085, 0.07);
  }

  if (kind === 'mobDeath') {
    triggerNoiseBurst(t, 'lowpass', 520, 0.8, 0.2, 0.22, 'brown');
    triggerTone(t, 'sine', 210, 65, 0.22, 0.09);
  }

  if (kind === 'hiss') {
    /* Мягкое тёплое шипение фитиля крипера без резкого скрежета */
    triggerNoiseBurst(t, 'bandpass', 1250, 1.4, 0.11, 0.42, 'pink');
    triggerNoiseBurst(t + 0.08, 'bandpass', 1650, 1.8, 0.07, 0.34, 'pink');
    triggerTone(t, 'sine', 240, 380, 0.36, 0.032);
  }

  if (kind === 'splash') {
    triggerNoiseBurst(t, 'bandpass', 720, 0.9, 0.22, 0.34, 'white');
    triggerNoiseBurst(t + 0.06, 'bandpass', 1450, 1.1, 0.12, 0.22, 'white');
    triggerTone(t, 'sine', 310, 160, 0.14, 0.05);
  }

  if (kind === 'bow') {
    triggerNoiseBurst(t, 'highpass', 1900, 1.2, 0.09, 0.08, 'white');
    triggerTone(t, 'triangle', 380, 145, 0.11, 0.07);
  }

  if (kind === 'bubble') {
    triggerTone(t, 'sine', 460, 940, 0.07, 0.045);
  }

  if (kind === 'enderTeleport') {
    triggerNoiseBurst(t, 'bandpass', 900, 1.8, 0.12, 0.2, 'pink');
    triggerTone(t, 'sine', 480, 140, 0.18, 0.06);
    triggerTone(t + 0.05, 'sine', 260, 740, 0.15, 0.05);
  }

  if (kind === 'enderScream') {
    triggerNoiseBurst(t, 'bandpass', 1350, 2.2, 0.14, 0.35, 'pink');
    triggerTone(t, 'triangle', 310, 620, 0.32, 0.07);
  }

  if (kind === 'pickup') {
    const pitch = 0.9 + Math.random() * 0.35;
    triggerTone(t, 'sine', 620 * pitch, 1180 * pitch, 0.065, 0.09);
  }

  if (kind === 'chest') {
    triggerNoiseBurst(t, 'bandpass', 480, 1.8, 0.12, 0.14, 'pink');
    triggerTone(t, 'triangle', 210, 320, 0.14, 0.07);
    triggerTone(t + 0.07, 'sine', 420, 560, 0.09, 0.05);
  }

  if (kind === 'netherPortalActivate') {
    /* Искра огнива + глубокий обсидиановый гул и фиолетовый вихрь */
    triggerNoiseBurst(t, 'highpass', 2800, 1.6, 0.16, 0.07, 'white');
    triggerNoiseBurst(t + 0.05, 'bandpass', 520, 2.2, 0.18, 0.55, 'pink');
    triggerTone(t + 0.04, 'sawtooth', 140, 240, 0.45, 0.06);
    triggerTone(t + 0.08, 'sine', 290, 440, 0.52, 0.065);
    triggerTone(t + 0.14, 'triangle', 196, 130, 0.60, 0.055);
  }

  if (kind === 'sweetiePortalActivate') {
    /* Мистический японский колокол + золотисто-оранжевый перелив портала Свити Фокс */
    triggerTone(t, 'sine', 220, 440, 0.95, 0.10);
    triggerTone(t + 0.06, 'triangle', 330, 660, 0.85, 0.08);
    triggerTone(t + 0.14, 'sine', 523, 880, 0.78, 0.07);
    triggerTone(t + 0.24, 'sine', 784, 1175, 0.72, 0.055);
    triggerNoiseBurst(t, 'bandpass', 1200, 2.6, 0.14, 0.55, 'pink');
  }

  if (kind === 'bossRoar') {
    triggerNoiseBurst(t, 'lowpass', 420, 2.2, 0.22, 0.65, 'brown');
    triggerTone(t, 'sawtooth', 145, 72, 0.68, 0.095);
    triggerTone(t + 0.08, 'triangle', 220, 95, 0.58, 0.075);
  }

  if (kind === 'bossStomp') {
    triggerNoiseBurst(t, 'lowpass', 240, 1.4, 0.28, 0.35, 'brown');
    triggerTone(t, 'sine', 110, 38, 0.36, 0.14);
  }

  if (kind === 'bossChomp') {
    triggerNoiseBurst(t, 'bandpass', 950, 2.0, 0.20, 0.14, 'pink');
    triggerTone(t, 'sawtooth', 260, 95, 0.18, 0.09);
  }

  if (kind === 'protogenAngry') {
    triggerTone(t, 'square', 480, 210, 0.16, 0.065);
    triggerTone(t + 0.12, 'sawtooth', 240, 620, 0.18, 0.055);
  }

  if (kind === 'latexCreak') {
    if (!tryPlayCustomLatexClip('latexCreak', 0.42)) {
      const up = Math.random() < 0.5;
      playLatexStickSlip(t, {
        startHz: up ? 460 : 760,
        endHz: up ? 840 : 440,
        dur: 0.17,
        vol: 0.044,
        flutterHz: 42,
        rubStart: 1550,
        rubEnd: 2650,
      });
      playLatexStickSlip(t + 0.055, {
        startHz: up ? 720 : 520,
        endHz: up ? 1020 : 390,
        dur: 0.12,
        vol: 0.028,
        flutterHz: 52,
        rubStart: 1900,
        rubEnd: 3100,
      });
    }
  }

  if (kind === 'latexStep') {
    if (!tryPlayCustomLatexClip('latexStep', 0.32)) {
      const up = Math.random() < 0.55;
      playLatexStickSlip(t, {
        startHz: up ? 390 : 580,
        endHz: up ? 630 : 370,
        dur: 0.105,
        vol: 0.032,
        flutterHz: 48,
        q: 5.2,
        rubStart: 1350,
        rubEnd: 2250,
      });
    }
  }

  if (kind === 'latexStretch') {
    if (!tryPlayCustomLatexClip('latexStretch', 0.40)) {
      playLatexStickSlip(t, {
        startHz: 340,
        endHz: 790,
        dur: 0.26,
        vol: 0.042,
        flutterHz: 31,
        flutterDepth: 0.17,
        q: 5.6,
        rubStart: 1200,
        rubEnd: 2600,
      });
    }
  }

  if (kind === 'latexAttack') {
    if (!tryPlayCustomLatexClip('latexAttack', 0.48)) {
      playLatexStickSlip(t, {
        startHz: 520,
        endHz: 1120,
        dur: 0.15,
        vol: 0.052,
        wave: 'sawtooth',
        flutterHz: 56,
        q: 4.2,
        rubStart: 1800,
        rubEnd: 3400,
        snap: true,
      });
    }
  }

  if (kind === 'latexPat') {
    if (!tryPlayCustomLatexClip('latexPat', 0.36)) {
      playLatexStickSlip(t, {
        startHz: 620,
        endHz: 920,
        dur: 0.13,
        vol: 0.030,
        wave: 'sine',
        flutterHz: 34,
        q: 6.4,
        rubStart: 1950,
        rubEnd: 2900,
      });
    }
  }

  if (kind === 'portalTravel') {
    /* Протяжный пространственный вихрь перемещения в портале */
    triggerNoiseBurst(t, 'bandpass', 640, 2.5, 0.15, 0.95, 'pink');
    triggerTone(t, 'sine', 190, 360, 0.85, 0.065);
    triggerTone(t + 0.05, 'sine', 202, 342, 0.85, 0.055);
    triggerTone(t + 0.35, 'triangle', 340, 160, 0.75, 0.05);
  }

  if (kind === 'portalBreak') {
    /* Хрустальный звон разрушения портала */
    triggerNoiseBurst(t, 'highpass', 2400, 1.8, 0.18, 0.18, 'white');
    triggerTone(t, 'sine', 820, 320, 0.24, 0.075);
    triggerTone(t + 0.04, 'triangle', 540, 190, 0.28, 0.06);
  }
}

function playMobAmbient(mobType) {
  if (muted) return;
  ensureAudio();
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  const j = 0.92 + Math.random() * 0.16;
  if (mobType === 'pig') {
    triggerNoiseBurst(t, 'bandpass', 360 * j, 3.0, 0.06, 0.09, 'brown');
    triggerTone(t, 'triangle', 155 * j, 112 * j, 0.09, 0.03);
    triggerTone(t + 0.11, 'triangle', 168 * j, 120 * j, 0.08, 0.025);
  } else if (mobType === 'sheep') {
    triggerTone(t, 'triangle', 280 * j, 235 * j, 0.24, 0.035);
    triggerNoiseBurst(t, 'bandpass', 580 * j, 2.5, 0.04, 0.22, 'pink');
  } else if (mobType === 'chicken') {
    triggerTone(t, 'sine', 620 * j, 760 * j, 0.055, 0.025);
    triggerTone(t + 0.08, 'sine', 660 * j, 520 * j, 0.065, 0.025);
  } else if (mobType === 'cow') {
    triggerTone(t, 'triangle', 124 * j, 94 * j, 0.36, 0.04);
    triggerNoiseBurst(t, 'lowpass', 320 * j, 1.5, 0.05, 0.34, 'brown');
  } else if (mobType === 'wolf') {
    triggerNoiseBurst(t, 'bandpass', 620 * j, 2.2, 0.07, 0.09, 'pink');
    triggerTone(t, 'triangle', 320 * j, 190 * j, 0.09, 0.04);
  } else if (mobType === 'villager') {
    /* Характерное спокойное «хмм» жителя */
    triggerTone(t, 'triangle', 225 * j, 205 * j, 0.14, 0.04);
    triggerTone(t + 0.15, 'triangle', 200 * j, 185 * j, 0.18, 0.035);
    triggerNoiseBurst(t, 'bandpass', 480 * j, 3.5, 0.03, 0.28, 'brown');
  } else if (mobType === 'iron_golem') {
    triggerNoiseBurst(t, 'bandpass', 1400 * j, 3.0, 0.05, 0.09, 'pink');
    triggerTone(t, 'sine', 120 * j, 78 * j, 0.12, 0.045);
  } else if (mobType === 'slime') {
    triggerNoiseBurst(t, 'bandpass', 920 * j, 2.0, 0.08, 0.11, 'white');
    triggerTone(t, 'sine', 240 * j, 420 * j, 0.09, 0.035);
  } else if (mobType === 'sweetie_fox') {
    triggerTone(t, 'sine', 660 * j, 880 * j, 0.09, 0.032);
    triggerTone(t + 0.09, 'sine', 880 * j, 1046 * j, 0.11, 0.026);
  } else if (mobType === 'giant_sweetie_fox') {
    triggerTone(t, 'sine', 330 * j, 440 * j, 0.16, 0.045);
    triggerTone(t + 0.14, 'sine', 440 * j, 523 * j, 0.18, 0.038);
  } else if (mobType === 'zombie') {
    triggerNoiseBurst(t, 'bandpass', 310 * j, 2.8, 0.06, 0.3, 'brown');
    triggerTone(t, 'triangle', 102 * j, 74 * j, 0.3, 0.035);
  } else if (mobType === 'skeleton') {
    triggerTone(t, 'triangle', 740 * j, 520 * j, 0.035, 0.028);
    triggerTone(t + 0.065, 'triangle', 860 * j, 610 * j, 0.035, 0.024);
  } else if (mobType === 'spider') {
    triggerTone(t, 'triangle', 460 * j, 340 * j, 0.04, 0.02);
    triggerTone(t + 0.06, 'triangle', 520 * j, 380 * j, 0.035, 0.018);
  } else if (mobType === 'enderman') {
    triggerTone(t, 'sine', 210 * j, 320 * j, 0.18, 0.025);
  }
}

/* Уникальные звуки каждого моба: получение удара ('hit'), смерть ('death'), атака игрока ('attack') */
const MOB_SOUND_PROFILES = {
  pig:               { wave: 'triangle', f: 190, f2: 115, noise: 420,  buf: 'brown', dur: 0.15 },
  cow:               { wave: 'sawtooth', f: 118, f2: 72,  noise: 300,  buf: 'brown', dur: 0.24 },
  sheep:             { wave: 'triangle', f: 295, f2: 215, noise: 620,  buf: 'pink',  dur: 0.20 },
  chicken:           { wave: 'sine',     f: 740, f2: 490, noise: 1800, buf: 'white', dur: 0.11 },
  wolf:              { wave: 'sawtooth', f: 340, f2: 180, noise: 840,  buf: 'pink',  dur: 0.14 },
  villager:          { wave: 'triangle', f: 245, f2: 165, noise: 520,  buf: 'brown', dur: 0.18 },
  iron_golem:        { wave: 'sine',     f: 110, f2: 64,  noise: 1550, buf: 'pink',  dur: 0.22 },
  zombie:            { wave: 'sawtooth', f: 115, f2: 68,  noise: 340,  buf: 'brown', dur: 0.24 },
  skeleton:          { wave: 'triangle', f: 960, f2: 420, noise: 2450, buf: 'white', dur: 0.12 },
  creeper:           { wave: 'sine',     f: 360, f2: 220, noise: 1350, buf: 'pink',  dur: 0.16 },
  spider:            { wave: 'sawtooth', f: 680, f2: 390, noise: 2800, buf: 'white', dur: 0.12 },
  slime:             { wave: 'sine',     f: 250, f2: 430, noise: 980,  buf: 'white', dur: 0.14 },
  blaze:             { wave: 'sawtooth', f: 520, f2: 280, noise: 1650, buf: 'pink',  dur: 0.20 },
  zombified_piglin:  { wave: 'sawtooth', f: 165, f2: 96,  noise: 460,  buf: 'brown', dur: 0.20 },
  orange_protogen:   { wave: 'square',   f: 540, f2: 290, noise: 1400, buf: 'white', dur: 0.16 },
  sweetie_fox:       { wave: 'sine',     f: 620, f2: 420, noise: 1100, buf: 'pink',  dur: 0.15 },
  giant_sweetie_fox: { wave: 'triangle', f: 290, f2: 160, noise: 640,  buf: 'brown', dur: 0.26 },
  furry_villager:    { wave: 'sine',     f: 420, f2: 310, noise: 820,  buf: 'pink',  dur: 0.14 },
  boykisser:         { wave: 'sine',     f: 580, f2: 460, noise: 1200, buf: 'pink',  dur: 0.13 },
};

function playMobSound(mobType, event = 'hit') {
  if (muted) return;
  ensureAudio();
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  const p = MOB_SOUND_PROFILES[mobType] || { wave: 'triangle', f: 240, f2: 140, noise: 750, buf: 'pink', dur: 0.16 };
  const j = 0.92 + Math.random() * 0.16;

  if (event === 'hit') {
    triggerNoiseBurst(t, 'bandpass', p.noise * j, 2.0, 0.11, p.dur * 0.65, p.buf);
    triggerTone(t, p.wave, p.f * 1.18 * j, p.f2 * j, p.dur * 0.78, 0.075);
  } else if (event === 'death') {
    triggerNoiseBurst(t, 'lowpass', p.noise * 0.75 * j, 1.4, 0.14, p.dur * 1.45, p.buf);
    triggerTone(t, p.wave, p.f * 0.95 * j, Math.max(42, p.f2 * 0.52 * j), p.dur * 1.55, 0.085);
    triggerTone(t + p.dur * 0.55, 'sine', Math.max(48, p.f2 * 0.7), Math.max(36, p.f2 * 0.35), p.dur * 1.1, 0.05);
  } else if (event === 'attack') {
    triggerNoiseBurst(t, 'bandpass', p.noise * 1.25 * j, 2.2, 0.13, 0.11, p.buf);
    triggerTone(t, p.wave, p.f * 0.85 * j, p.f * 1.38 * j, 0.12, 0.08);
  }
}

function playChestSound(open = true) {
  if (muted) return;
  ensureAudio();
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  if (open) {
    /* Деревянный скрип открывающейся крышки сундука */
    triggerNoiseBurst(t, 'bandpass', 480, 2.6, 0.16, 0.18, 'brown');
    triggerTone(t, 'triangle', 145, 290, 0.22, 0.075);
    triggerTone(t + 0.08, 'sine', 260, 380, 0.14, 0.045);
  } else {
    /* Глухой хлопок закрытия крышки сундука */
    triggerTone(t, 'triangle', 260, 110, 0.14, 0.075);
    triggerNoiseBurst(t + 0.06, 'lowpass', 360, 1.4, 0.22, 0.12, 'brown');
  }
}

function playEatSound() {
  if (muted) return;
  ensureAudio();
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  for (let i = 0; i < 3; i++) {
    const dt = i * 0.085;
    const j = 0.9 + Math.random() * 0.22;
    triggerNoiseBurst(t + dt, 'bandpass', 1150 * j, 1.6, 0.14, 0.065, 'pink');
    triggerTone(t + dt, 'triangle', 220 * j, 130 * j, 0.05, 0.04);
  }
}

function playLavaFizz() {
  /* Шипение пара при столкновении лавы с водой (обсидиан / булыжник) */
  if (muted) return;
  ensureAudio();
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  const j = 0.9 + Math.random() * 0.2;
  triggerNoiseBurst(t, 'highpass', 2200 * j, 0.9, 0.24, 0.42, 'white');
  triggerNoiseBurst(t + 0.04, 'bandpass', 3400 * j, 1.4, 0.16, 0.34, 'white');
  triggerTone(t, 'sine', 180 * j, 75, 0.18, 0.06);
}

function playLavaAmbient() {
  /* Вязкое бульканье и глухое потрескивание лавы поблизости */
  if (muted) return;
  ensureAudio();
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  const j = 0.85 + Math.random() * 0.3;
  triggerNoiseBurst(t, 'lowpass', 240 * j, 1.2, 0.09, 0.38, 'brown');
  const bDelay = 0.08 + Math.random() * 0.14;
  triggerTone(t + bDelay, 'sine', 95 * j, 260 * j, 0.09, 0.055);
  triggerNoiseBurst(t + bDelay + 0.06, 'bandpass', 720 * j, 2.2, 0.06, 0.05, 'pink');
}

function playDoorSound(open = true) {
  if (muted) return;
  ensureAudio();
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  if (open) {
    triggerTone(t, 'triangle', 175, 290, 0.12, 0.075);
    triggerNoiseBurst(t + 0.03, 'bandpass', 620, 2.0, 0.12, 0.09, 'brown');
  } else {
    triggerTone(t, 'triangle', 260, 125, 0.10, 0.085);
    triggerNoiseBurst(t + 0.04, 'lowpass', 420, 1.5, 0.16, 0.09, 'brown');
  }
}

function playGolemRepairSound() {
  if (muted) return;
  ensureAudio();
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  triggerTone(t, 'triangle', 540, 820, 0.11, 0.09);
  triggerTone(t + 0.07, 'sine', 980, 1240, 0.14, 0.07);
}
