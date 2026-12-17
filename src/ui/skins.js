'use strict';

/* ============================================================
   CUBECRAFT — Система скинов Minecraft (64×64 и 64×32 PNG), пресеты и 3D-превью
   ============================================================ */

/* ------------------------------------------------------------------
   Полноценная система скинов Minecraft (64×64 и 64×32 PNG-развёртки)
   ------------------------------------------------------------------ */
const PLAYER_SKINS = {
  steve: {
    name: 'Стив',
    skin: '#d4a373', skinDark: '#b38154', hair: '#4a3018', hairHi: '#5e3f22', eyes: '#3e52b5',
    shirt: '#2e9ca8', shirtDark: '#217782', pants: '#3b4ba8', pantsDark: '#2c3882', shoes: '#4d4d52',
    beard: '#6e4727',
  },
  alex: {
    name: 'Алекс',
    skin: '#e0b386', skinDark: '#bd8f64', hair: '#c76928', hairHi: '#e0803c', eyes: '#3d8f46',
    shirt: '#5fa343', shirtDark: '#447a2e', pants: '#6b533b', pantsDark: '#4f3c29', shoes: '#544a42',
    accent: '#91c96b',
  },
  fox: {
    name: 'Fox25rus',
    skin: '#f2e4d5', skinDark: '#d6bfa8', hair: '#d96320', hairHi: '#f28729', eyes: '#29a855',
    shirt: '#222831', shirtDark: '#161b22', pants: '#2f3640', pantsDark: '#1f242c', shoes: '#d96320',
    accent: '#f28729', ears: true,
  },
  knight: {
    name: 'Рыцарь',
    skin: '#d6ac83', skinDark: '#b0865e', hair: '#575f6b', hairHi: '#7b8594', eyes: '#2a6fd6',
    shirt: '#7a8491', shirtDark: '#555e69', pants: '#4a525c', pantsDark: '#343a42', shoes: '#363c45',
    accent: '#c93b34', visor: true,
  },
  ender: {
    name: 'Эндер',
    skin: '#1b1a24', skinDark: '#121118', hair: '#0d0c12', hairHi: '#272336', eyes: '#cc44ff',
    shirt: '#201c2e', shirtDark: '#14111f', pants: '#171522', pantsDark: '#0f0d17', shoes: '#2a223b',
    accent: '#b44cff',
  },
};
const SKIN_KEYS = ['steve', 'alex', 'fox', 'knight', 'ender'];

let customSkinDataUrl = null;
let customSkinCanvas = null;
let customSkinName = 'Мой скин';
const skinSheetCache = new Map();
let activeSkinTexture = null;
let skinStage = null;

function generateDefaultSkinCanvas(key) {
  let c = skinSheetCache.get(key);
  if (c) return c;
  const sk = PLAYER_SKINS[key] || PLAYER_SKINS.steve;
  c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const r = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };

  /* 1. Голова (8×8×8 в (0,0)) */
  // Все стороны головы: база кожа
  r(0, 8, 32, 8, sk.skin);
  r(8, 0, 8, 8, sk.hair);      // макушка
  r(16, 0, 8, 8, sk.skinDark); // подбородок
  r(24, 8, 8, 8, sk.hair);     // затылок
  r(0, 8, 8, 3, sk.hair);      // висок правый
  r(16, 8, 8, 3, sk.hair);     // висок левый
  r(0, 11, 3, 3, sk.hair);
  r(21, 11, 3, 3, sk.hair);
  // Блики на волосах
  r(10, 2, 4, 2, sk.hairHi);
  r(26, 10, 4, 2, sk.hairHi);
  // Лицо (8, 8, 8×8)
  r(8, 8, 8, 2, sk.hair);
  r(8, 10, 1, 2, sk.hair);
  r(15, 10, 1, 2, sk.hair);
  // Глаза
  r(9, 11, 2, 1, '#ffffff'); r(10, 11, 1, 1, sk.eyes);
  r(13, 11, 2, 1, '#ffffff'); r(13, 11, 1, 1, sk.eyes);
  // Нос и рот / борода
  r(11, 12, 2, 1, sk.skinDark);
  if (sk.beard) {
    r(10, 13, 4, 1, sk.beard);
    r(10, 14, 1, 2, sk.beard);
    r(13, 14, 1, 2, sk.beard);
    r(11, 15, 2, 1, sk.beard);
  } else {
    r(11, 14, 2, 1, sk.skinDark);
  }

  /* 2. Второй слой головы / шляпа (32, 0) */
  if (sk.ears) {
    r(40, 8, 2, 2, sk.hair); r(46, 8, 2, 2, sk.hair);
    r(40, 0, 8, 2, sk.hairHi);
    r(41, 9, 1, 1, '#fff2e6'); r(46, 9, 1, 1, '#fff2e6');
  } else if (sk.visor) {
    r(40, 8, 8, 3, '#95a0ad');
    r(40, 11, 1, 5, '#7a8491');
    r(47, 11, 1, 5, '#7a8491');
    r(40, 0, 8, 8, '#8a94a2');
    r(43, 0, 2, 8, sk.accent);
  } else {
    r(40, 8, 8, 2, sk.hairHi);
    r(40, 10, 1, 1, sk.hair);
    r(47, 10, 1, 1, sk.hair);
  }

  /* 3. Торс (8×12×4 в (16, 16)) */
  r(16, 20, 24, 12, sk.shirt);
  r(20, 16, 8, 4, sk.shirtDark);
  r(28, 16, 8, 4, sk.shirtDark);
  // Воротничок и тень
  r(22, 20, 4, 1, sk.skin);
  r(20, 20, 2, 1, sk.shirtDark);
  r(26, 20, 2, 1, sk.shirtDark);
  r(20, 30, 8, 2, sk.shirtDark);
  r(32, 30, 8, 2, sk.shirtDark);
  if (sk.accent) {
    r(23, 22, 2, 8, sk.accent);
    r(35, 22, 2, 8, sk.accent);
  }
  // Пояс
  r(16, 30, 24, 1, sk.pantsDark);

  /* 4. Руки: правая (40, 16) и левая (32, 48) */
  for (const [ax, ay] of [[40, 16], [32, 48]]) {
    r(ax, ay + 4, 16, 5, sk.shirt);
    r(ax + 4, ay, 4, 4, sk.shirt);
    r(ax, ay + 8, 16, 1, sk.shirtDark);
    r(ax, ay + 9, 16, 7, sk.skin);
    r(ax + 8, ay, 4, 4, sk.skinDark);
    if (sk.accent) r(ax, ay + 8, 16, 1, sk.accent);
  }

  /* 5. Ноги: правая (0, 16) и левая (16, 48) */
  for (const [lx, ly] of [[0, 16], [16, 48]]) {
    r(lx, ly + 4, 16, 9, sk.pants);
    r(lx + 4, ly, 4, 4, sk.pantsDark);
    r(lx, ly + 4, 16, 2, sk.pantsDark);
    r(lx, ly + 13, 16, 3, sk.shoes);
    r(lx + 8, ly, 4, 4, sk.shoes);
  }

  skinSheetCache.set(key, c);
  return c;
}

function normalizeSkinImage64(img) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 64, 64);

  const iw = img.naturalWidth || img.width || 64;
  const ih = img.naturalHeight || img.height || 64;
  if (ih <= iw / 2) {
    /* Классический скин Minecraft 64×32 -> конвертация в 64×64 */
    ctx.drawImage(img, 0, 0, iw, ih, 0, 0, 64, 32);
    ctx.drawImage(c, 40, 16, 16, 16, 32, 48, 16, 16); // правая рука -> левая рука
    ctx.drawImage(c, 0, 16, 16, 16, 16, 48, 16, 16);  // правая нога -> левая нога
  } else {
    ctx.drawImage(img, 0, 0, iw, ih, 0, 0, 64, 64);
  }
  return c;
}

function getActiveSkinCanvas() {
  if (playerSkin === 'custom' && customSkinCanvas) return customSkinCanvas;
  return generateDefaultSkinCanvas(PLAYER_SKINS[playerSkin] ? playerSkin : 'steve');
}

function getActiveSkinName() {
  if (playerSkin === 'custom' && customSkinCanvas) return customSkinName;
  return (PLAYER_SKINS[playerSkin] || PLAYER_SKINS.steve).name;
}

function getActiveSkinTexture() {
  const c = getActiveSkinCanvas();
  if (!activeSkinTexture) {
    activeSkinTexture = new THREE.CanvasTexture(c);
    activeSkinTexture.magFilter = THREE.NearestFilter;
    activeSkinTexture.minFilter = THREE.NearestFilter;
    activeSkinTexture.generateMipmaps = false;
    if (THREE.SRGBColorSpace) activeSkinTexture.colorSpace = THREE.SRGBColorSpace;
  } else {
    activeSkinTexture.image = c;
    activeSkinTexture.needsUpdate = true;
  }
  return activeSkinTexture;
}

/* Наложение точных UV-координат стандартной 64×64 развёртки Minecraft на BoxGeometry */
function makeSkinBoxGeometry(w, h, d, u, v, pw, ph, pd) {
  const geom = new THREE.BoxGeometry(w, h, d);
  const uv = geom.attributes.uv;
  const setFace = (faceIdx, x0, y0, fw, fh) => {
    const u0 = x0 / 64;
    const u1 = (x0 + fw) / 64;
    const vTop = 1 - y0 / 64;
    const vBot = 1 - (y0 + fh) / 64;
    const o = faceIdx * 4;
    uv.setXY(o + 0, u0, vTop);
    uv.setXY(o + 1, u1, vTop);
    uv.setXY(o + 2, u0, vBot);
    uv.setXY(o + 3, u1, vBot);
  };
  /* Порядок граней Three.js BoxGeometry: 0:+X, 1:-X, 2:+Y, 3:-Y, 4:+Z(спина), 5:-Z(лицо) */
  setFace(0, u + pd + pw, v + pd, pd, ph);     // +X (левый бок персонажа)
  setFace(1, u, v + pd, pd, ph);               // -X (правый бок персонажа)
  setFace(2, u + pd, v, pw, pd);               // +Y (верх)
  setFace(3, u + pd + pw, v, pw, pd);          // -Y (низ)
  setFace(4, u + pd + pw + pd, v + pd, pw, ph);// +Z (спина)
  setFace(5, u + pd, v + pd, pw, ph);          // -Z (лицо/перед)
  uv.needsUpdate = true;
  return geom;
}

function buildTexturedCharacterGroup(baseMat, overlayMat) {
  const root = new THREE.Group();
  const part = (w, h, d, u, v, pw, ph, pd, mat) => new THREE.Mesh(makeSkinBoxGeometry(w, h, d, u, v, pw, ph, pd), mat);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.38, 0);
  const head = part(0.46, 0.46, 0.46, 0, 0, 8, 8, 8, baseMat);
  head.position.set(0, 0.23, 0);
  const hat = part(0.50, 0.50, 0.50, 32, 0, 8, 8, 8, overlayMat);
  hat.position.set(0, 0.23, 0);
  headPivot.add(head, hat);

  const body = part(0.46, 0.69, 0.23, 16, 16, 8, 12, 4, baseMat);
  body.position.set(0, 1.035, 0);
  const jacket = part(0.49, 0.72, 0.26, 16, 32, 8, 12, 4, overlayMat);
  jacket.position.set(0, 1.035, 0);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.34, 1.34, 0);
  const leftArm = part(0.22, 0.69, 0.22, 32, 48, 4, 12, 4, baseMat);
  leftArm.position.set(0, -0.30, 0);
  leftArmPivot.add(leftArm);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.34, 1.34, 0);
  const rightArm = part(0.22, 0.69, 0.22, 40, 16, 4, 12, 4, baseMat);
  rightArm.position.set(0, -0.30, 0);
  rightArmPivot.add(rightArm);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.115, 0.69, 0);
  const leftLeg = part(0.225, 0.69, 0.225, 16, 48, 4, 12, 4, baseMat);
  leftLeg.position.set(0, -0.345, 0);
  leftLegPivot.add(leftLeg);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.115, 0.69, 0);
  const rightLeg = part(0.225, 0.69, 0.225, 0, 16, 4, 12, 4, baseMat);
  rightLeg.position.set(0, -0.345, 0);
  rightLegPivot.add(rightLeg);

  root.add(headPivot, body, jacket, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot);
  return { root, headPivot, body, jacket, leftArm: leftArmPivot, rightArm: rightArmPivot, leftLeg: leftLegPivot, rightLeg: rightLegPivot };
}

function renderSkinPreview() {
  const c = ui.skinPreviewCanvas;
  if (!c) return;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.imageSmoothingEnabled = false;
  const sheet = getActiveSkinCanvas();

  // Отрисовка реальных фрагментов из 64×64 развёртки скина
  ctx.drawImage(sheet, 8, 8, 8, 8, 32, 12, 32, 32);     // лицо
  ctx.drawImage(sheet, 40, 8, 8, 8, 30, 10, 36, 36);    // 2-й слой головы (шляпа/волосы)
  ctx.drawImage(sheet, 20, 20, 8, 12, 32, 46, 32, 46);  // торс
  ctx.drawImage(sheet, 20, 36, 8, 12, 31, 45, 34, 48);  // куртка
  ctx.drawImage(sheet, 44, 20, 4, 12, 16, 46, 15, 46);  // правая рука
  ctx.drawImage(sheet, 36, 52, 4, 12, 65, 46, 15, 46);  // левая рука
  ctx.drawImage(sheet, 4, 20, 4, 12, 32, 92, 15, 46);   // правая нога
  ctx.drawImage(sheet, 20, 52, 4, 12, 49, 92, 15, 46);  // левая нога

  const r = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };

  // Отрисовка надетой брони поверх скина
  const helm = armorSlots[0] && ITEMS.get(armorSlots[0].id);
  const chest = armorSlots[1] && ITEMS.get(armorSlots[1].id);
  const legs = armorSlots[2] && ITEMS.get(armorSlots[2].id);
  const boots = armorSlots[3] && ITEMS.get(armorSlots[3].id);

  if (helm) {
    r(30, 10, 36, 12, helm.color);
    r(30, 10, 36, 3, helm.hi);
    r(30, 22, 6, 14, helm.shade);
    r(60, 22, 6, 14, helm.shade);
    r(45, 22, 6, 6, helm.color);
  }
  if (chest) {
    r(30, 45, 36, 45, chest.color);
    r(30, 45, 36, 4, chest.hi);
    r(38, 56, 20, 18, chest.shade);
    r(14, 45, 16, 20, chest.color);
    r(66, 45, 16, 20, chest.color);
  }
  if (legs) {
    r(31, 91, 34, 10, legs.shade);
    r(31, 99, 16, 28, legs.color);
    r(49, 99, 16, 28, legs.color);
  }
  if (boots) {
    r(30, 125, 17, 16, boots.color);
    r(49, 125, 17, 16, boots.color);
    r(30, 125, 17, 3, boots.hi);
    r(49, 125, 17, 3, boots.hi);
  }

  if (ui.armorDefLabel) ui.armorDefLabel.textContent = `Защита: ${getArmorDefense()}/20`;
}

function initSkinStage() {
  if (!ui.skinStageCanvas || skinStage) return;
  try {
    const sScene = new THREE.Scene();
    const sCam = new THREE.PerspectiveCamera(36, 240 / 300, 0.1, 30);
    sCam.position.set(0, 1.05, 3.6);
    sCam.lookAt(0, 0.94, 0);

    const sRen = new THREE.WebGLRenderer({ canvas: ui.skinStageCanvas, alpha: true, antialias: true });
    sRen.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    sRen.setSize(240, 300, false);
    if (THREE.SRGBColorSpace) sRen.outputColorSpace = THREE.SRGBColorSpace;

    sScene.add(new THREE.HemisphereLight(0xf0f6ff, 0x3b4454, 1.25));
    const dl = new THREE.DirectionalLight(0xffffff, 0.85);
    dl.position.set(1.5, 2.5, 2.2);
    sScene.add(dl);

    const tex = getActiveSkinTexture();
    const baseMat = new THREE.MeshLambertMaterial({ map: tex });
    const overlayMat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide });
    const char = buildTexturedCharacterGroup(baseMat, overlayMat);
    char.root.rotation.y = Math.PI + 0.35; // лицом к зрителю с лёгким поворотом
    sScene.add(char.root);

    skinStage = { scene: sScene, camera: sCam, renderer: sRen, char, baseMat, overlayMat, yaw: Math.PI + 0.35, dragging: false, lastX: 0, phase: 0 };

    ui.skinStageCanvas.addEventListener('mousedown', (e) => {
      skinStage.dragging = true;
      skinStage.lastX = e.clientX;
    });
    window.addEventListener('mouseup', () => { if (skinStage) skinStage.dragging = false; });
    window.addEventListener('mousemove', (e) => {
      if (!skinStage || !skinStage.dragging) return;
      const dx = e.clientX - skinStage.lastX;
      skinStage.lastX = e.clientX;
      skinStage.yaw += dx * 0.014;
    });
  } catch (err) {
    console.warn('Не удалось инициализировать 3D-превью скина:', err);
  }
}

function updateSkinStage(dt) {
  if (!skinStage || !ui.skinScreen || ui.skinScreen.classList.contains('hidden')) return;
  if (!skinStage.dragging) skinStage.yaw += dt * 0.45;
  skinStage.phase += dt * 2.2;
  skinStage.char.root.rotation.y = skinStage.yaw;
  skinStage.char.leftArm.rotation.x = Math.sin(skinStage.phase) * 0.14;
  skinStage.char.rightArm.rotation.x = -Math.sin(skinStage.phase) * 0.14;
  skinStage.char.leftLeg.rotation.x = -Math.sin(skinStage.phase) * 0.08;
  skinStage.char.rightLeg.rotation.x = Math.sin(skinStage.phase) * 0.08;
  skinStage.renderer.render(skinStage.scene, skinStage.camera);
}

function applySkinSelection(key) {
  playerSkin = key;
  getActiveSkinTexture();
  updatePlayerModelSkin();
  updateHandBlock();
  renderSkinPreview();
  if (ui.skinCurrentLabel) ui.skinCurrentLabel.textContent = getActiveSkinName();
  buildSkinPresetsUI();
  saveGlobalSettings();
  if (worldLoaded && currentWorldId) scheduleSave();
}

function drawSkinFaceThumb(canvasEl, sheet) {
  const ctx = canvasEl.getContext('2d');
  ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheet, 8, 8, 8, 8, 0, 0, canvasEl.width, canvasEl.height);
  ctx.drawImage(sheet, 40, 8, 8, 8, 0, 0, canvasEl.width, canvasEl.height);
}

function buildSkinPresetsUI() {
  if (!ui.skinPresetsGrid) return;
  ui.skinPresetsGrid.innerHTML = '';

  const list = SKIN_KEYS.map((k) => ({ key: k, name: PLAYER_SKINS[k].name, sheet: generateDefaultSkinCanvas(k) }));
  if (customSkinCanvas) {
    list.push({ key: 'custom', name: customSkinName, sheet: customSkinCanvas });
  }

  for (const entry of list) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'skin-preset-card' + (playerSkin === entry.key ? ' active' : '');
    const c = document.createElement('canvas');
    c.width = c.height = 48;
    drawSkinFaceThumb(c, entry.sheet);
    const lbl = document.createElement('span');
    lbl.textContent = entry.name;
    btn.append(c, lbl);
    btn.addEventListener('click', () => applySkinSelection(entry.key));
    ui.skinPresetsGrid.append(btn);
  }
  if (ui.skinCurrentLabel) ui.skinCurrentLabel.textContent = getActiveSkinName();
}

function loadCustomSkinFromDataUrl(dataUrl, label = 'Мой скин', selectIt = false) {
  if (!dataUrl || typeof Image === 'undefined') return;
  const img = new Image();
  img.onload = () => {
    customSkinCanvas = normalizeSkinImage64(img);
    customSkinDataUrl = customSkinCanvas.toDataURL('image/png');
    customSkinName = label;
    if (selectIt) applySkinSelection('custom');
    else {
      if (playerSkin === 'custom') getActiveSkinTexture();
      buildSkinPresetsUI();
      updatePlayerModelSkin();
      updateHandBlock();
      renderSkinPreview();
    }
    if (ui.skinUploadStatus) {
      ui.skinUploadStatus.textContent = `Загружен скин «${label}» (${img.naturalWidth}×${img.naturalHeight} → 64×64).`;
    }
  };
  img.onerror = () => {
    if (ui.skinUploadStatus) ui.skinUploadStatus.textContent = 'Не удалось прочитать изображение. Выберите PNG-файл скина Minecraft.';
  };
  img.src = dataUrl;
}
