'use strict';

/* ============================================================
   CUBECRAFT — Three.js сцена, 3D-игрок со скином, облака и рука от 1-го лица
   ============================================================ */

/* ------------------------------------------------------------------
   Сцена
   ------------------------------------------------------------------ */
function initScene() {
  canvas = document.getElementById('scene');

  scene = new THREE.Scene();
  scene.background = skyColor;
  scene.fog = new THREE.Fog(0x87c5ee, 30, 78);

  camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.05, 600);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;

  highlight = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.002, 1.002, 1.002)),
    new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.5 })
  );
  highlight.visible = false;
  scene.add(highlight);

  breakOverlayMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.004, 1.004, 1.004),
    new THREE.MeshBasicMaterial({
      map: crackTextures[0] || null,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  breakOverlayMesh.visible = false;
  breakOverlayMesh.renderOrder = 3;
  scene.add(breakOverlayMesh);

  mobHighlight = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })
  );
  mobHighlight.visible = false;
  scene.add(mobHighlight);

  hemiLight = new THREE.HemisphereLight(0xdff0ff, 0x334455, 1.1);
  scene.add(hemiLight);
  dirLight = new THREE.DirectionalLight(0xffffff, 1.1);
  dirLight.position.set(0.6, 1, 0.35);
  scene.add(dirLight);

  const starGeom = new THREE.BufferGeometry();
  const starPositions = new Float32Array(1200 * 3);
  for (let i = 0; i < 1200; i++) {
    const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(300);
    starPositions[i * 3] = v.x;
    starPositions[i * 3 + 1] = v.y;
    starPositions[i * 3 + 2] = v.z;
  }
  starGeom.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  stars = new THREE.Points(starGeom, new THREE.PointsMaterial({
    color: 0xffffff,
    size: 1.6,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  }));
  scene.add(stars);

  sunMesh = new THREE.Mesh(
    new THREE.CircleGeometry(26, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff1a8, fog: false, transparent: true, opacity: 0.95 })
  );
  moonMesh = new THREE.Mesh(
    new THREE.CircleGeometry(18, 24),
    new THREE.MeshBasicMaterial({ color: 0xdfe8ff, fog: false, transparent: true, opacity: 0.9 })
  );
  scene.add(sunMesh, moonMesh);

  initClouds();
  initHand();
  initPlayerModel();
}

function initPlayerModel() {
  const tex = getActiveSkinTexture();
  const baseMat = new THREE.MeshLambertMaterial({ map: tex });
  const overlayMat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide });
  const char = buildTexturedCharacterGroup(baseMat, overlayMat);

  const mkArmor = (w, h, d) => new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ color: '#ffffff' })
  );
  const helmMesh = mkArmor(0.53, 0.53, 0.53);
  helmMesh.position.set(0, 0.23, 0);
  helmMesh.visible = false;
  char.headPivot.add(helmMesh);

  const chestMesh = mkArmor(0.53, 0.74, 0.30);
  chestMesh.position.set(0, 1.035, 0);
  chestMesh.visible = false;
  const legsMesh = mkArmor(0.49, 0.44, 0.27);
  legsMesh.position.set(0, 0.47, 0);
  legsMesh.visible = false;
  const bootsMesh = mkArmor(0.51, 0.22, 0.27);
  bootsMesh.position.set(0, 0.11, 0);
  bootsMesh.visible = false;

  char.root.add(chestMesh, legsMesh, bootsMesh);
  char.root.visible = false;
  scene.add(char.root);

  char.headPivot.rotation.order = 'YXZ';
  playerModel = {
    root: char.root,
    head: char.headPivot,
    body: char.body,
    jacket: char.jacket,
    leftArm: char.leftArm,
    rightArm: char.rightArm,
    leftLeg: char.leftLeg,
    rightLeg: char.rightLeg,
    baseMat,
    overlayMat,
    helmMesh,
    chestMesh,
    legsMesh,
    bootsMesh,
    phase: 0,
    swingAmp: 0,
    idleTime: 0,
  };
  updatePlayerModelSkin();
  updatePlayerModelArmor();
}

function updatePlayerModelSkin() {
  const tex = getActiveSkinTexture();
  if (playerModel) {
    playerModel.baseMat.map = tex;
    playerModel.baseMat.needsUpdate = true;
    playerModel.overlayMat.map = tex;
    playerModel.overlayMat.needsUpdate = true;
  }
  if (skinStage) {
    skinStage.baseMat.map = tex;
    skinStage.baseMat.needsUpdate = true;
    skinStage.overlayMat.map = tex;
    skinStage.overlayMat.needsUpdate = true;
  }
}

function updatePlayerModelArmor() {
  if (!playerModel) return;
  const apply = (mesh, slotIdx) => {
    const s = armorSlots[slotIdx];
    const it = s && ITEMS.get(s.id);
    mesh.visible = !isCreative() && !!it;
    if (it) mesh.material.color.set(it.color);
  };
  apply(playerModel.helmMesh, 0);
  apply(playerModel.chestMesh, 1);
  apply(playerModel.legsMesh, 2);
  apply(playerModel.bootsMesh, 3);
}

function wrapAngleRad(a) {
  let r = (a + Math.PI) % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r - Math.PI;
}

function updatePlayerModel(dt) {
  if (!playerModel || !player) return;
  const show = worldLoaded && started && cameraMode !== 0 && !dead;
  playerModel.root.visible = show;
  if (!Number.isFinite(player.bodyYaw)) player.bodyYaw = player.yaw;

  const hs = Math.hypot(player.vel.x, player.vel.z);
  let strideSign = 1;

  /* Оригинальная логика поворота тела и головы Minecraft (A/D стрейф + независимый поворот головы ±50°) */
  if (hs > 0.25) {
    const moveYaw = Math.atan2(-player.vel.x, -player.vel.z);
    const moveRel = wrapAngleRad(moveYaw - player.yaw);
    let targetOffset = 0;
    if (Math.abs(moveRel) > Math.PI * 0.55) {
      /* Ходьба назад (S, S+A, S+D): корпус смотрит вперёд с лёгким доворотом, ноги идут назад */
      const mirrored = wrapAngleRad(moveRel - Math.sign(moveRel || 1) * Math.PI);
      targetOffset = clamp(mirrored, -0.65, 0.65);
      strideSign = -1;
    } else {
      /* Ходьба вперёд и стрейф (W, A, D, W+A, W+D): корпус поворачивается к направлению движения до ±45° */
      targetOffset = clamp(moveRel, -0.78, 0.78);
      strideSign = 1;
    }
    const targetBodyYaw = player.yaw + targetOffset;
    const diff = wrapAngleRad(targetBodyYaw - player.bodyYaw);
    player.bodyYaw = wrapAngleRad(player.bodyYaw + diff * Math.min(1, 10 * dt));
  } else {
    /* На месте: голова свободно поворачивается до ±50°, после чего корпус плавно доворачивается за ней */
    const headDiff = wrapAngleRad(player.yaw - player.bodyYaw);
    if (handSwing > 0.15) {
      player.bodyYaw = wrapAngleRad(player.bodyYaw + headDiff * Math.min(1, 12 * dt));
    } else if (Math.abs(headDiff) > 0.87) {
      const excess = headDiff - Math.sign(headDiff) * 0.87;
      player.bodyYaw = wrapAngleRad(player.bodyYaw + excess * Math.min(1, 10 * dt));
    }
  }

  if (!show) return;

  playerModel.root.position.set(player.pos.x, player.pos.y, player.pos.z);
  playerModel.root.rotation.y = player.bodyYaw;
  if (typeof sleepingState !== 'undefined' && sleepingState.active) {
    playerModel.root.rotation.x = -Math.PI * 0.5;
    playerModel.root.position.y = player.pos.y + 0.12;
  } else {
    playerModel.root.rotation.x = 0;
  }

  /* Голова смотрит точно по player.yaw и player.pitch относительно корпуса */
  const headYawRel = clamp(wrapAngleRad(player.yaw - player.bodyYaw), -1.35, 1.35);
  playerModel.head.rotation.y = headYawRel;
  playerModel.head.rotation.x = player.pitch;

  /* Оригинальное приседание Minecraft: корпус наклоняется ВПЕРЁД (-Z -> отрицательный rotation.x),
     голова и плечи опускаются и смещаются вперёд, а ноги остаются стоять на земле чуть сзади */
  const sn = !!player.sneaking;
  const sneakTilt = sn ? -0.45 : 0;
  const bodyY = sn ? 0.96 : 1.035;
  const bodyZ = sn ? -0.03 : 0;
  playerModel.body.rotation.x = sneakTilt;
  playerModel.body.position.set(0, bodyY, bodyZ);
  if (playerModel.jacket) {
    playerModel.jacket.rotation.x = sneakTilt;
    playerModel.jacket.position.set(0, bodyY, bodyZ);
  }
  if (playerModel.chestMesh) {
    playerModel.chestMesh.rotation.x = sneakTilt;
    playerModel.chestMesh.position.set(0, bodyY, bodyZ);
  }
  playerModel.head.position.set(0, sn ? 1.24 : 1.38, sn ? -0.15 : 0);
  playerModel.leftArm.position.set(-0.34, sn ? 1.22 : 1.34, sn ? -0.13 : 0);
  playerModel.rightArm.position.set(0.34, sn ? 1.22 : 1.34, sn ? -0.13 : 0);
  playerModel.leftLeg.position.z = sn ? 0.14 : 0;
  playerModel.rightLeg.position.z = sn ? 0.14 : 0;

  /* Плавная амплитуда шага, дыхание рук в покое и анимация удара */
  playerModel.idleTime += dt;
  const targetAmp = hs > 0.2 ? clamp(hs / 4.317, 0.25, 1.25) : 0;
  playerModel.swingAmp += (targetAmp - playerModel.swingAmp) * Math.min(1, 10 * dt);
  if (hs > 0.2) playerModel.phase += dt * hs * 2.0 * strideSign;

  const legSwing = Math.sin(playerModel.phase) * 0.68 * playerModel.swingAmp;
  const armSwing = Math.sin(playerModel.phase) * 0.56 * playerModel.swingAmp;
  const idleZ = Math.cos(playerModel.idleTime * 1.8) * 0.035 + 0.04;
  const idleX = Math.sin(playerModel.idleTime * 1.3) * 0.025;
  const holdingItem = !!hotbar[slot];

  /* Оригинальная 3D-анимация удара/использования инструмента (HumanoidModel.setupAttackAnimation)
     В нашей системе координат персонаж смотрит вдоль -Z, рука висит вдоль -Y,
     поэтому ПОЛОЖИТЕЛЬНЫЙ rotation.x поднимает и машет рукой ВПЕРЁД (-Z)! */
  let bodyTwistY = 0;
  let rightArmSwingX = 0;
  let rightArmSwingY = 0;
  let rightArmSwingZ = 0;
  if (handSwing > 0) {
    const p = 1 - handSwing;
    const sqrtP = Math.sqrt(p);
    bodyTwistY = Math.sin(sqrtP * Math.PI * 2) * 0.20;
    let f1 = 1 - p;
    f1 = f1 * f1 * f1;
    f1 = 1 - f1;
    const swingUp = Math.sin(f1 * Math.PI);
    const swingHead = Math.sin(p * Math.PI) * (0.65 + player.pitch * 0.45);
    rightArmSwingX = swingUp * 1.35 + swingHead;
    rightArmSwingY = bodyTwistY * 1.8 + Math.sin(sqrtP * Math.PI) * 0.32;
    rightArmSwingZ = -Math.sin(p * Math.PI) * 0.35;
  }

  playerModel.body.rotation.y = bodyTwistY;
  if (playerModel.jacket) playerModel.jacket.rotation.y = bodyTwistY;
  if (playerModel.chestMesh) playerModel.chestMesh.rotation.y = bodyTwistY;

  playerModel.leftLeg.rotation.x = legSwing;
  playerModel.rightLeg.rotation.x = -legSwing;
  playerModel.leftArm.rotation.x = -armSwing + idleX + (player.sneaking ? 0.25 : 0);
  playerModel.leftArm.rotation.y = bodyTwistY;
  playerModel.leftArm.rotation.z = -idleZ;

  const baseRightX = (holdingItem ? armSwing * 0.45 + 0.36 : armSwing) - idleX + (player.sneaking ? 0.25 : 0);
  playerModel.rightArm.rotation.order = 'YXZ';
  playerModel.rightArm.rotation.x = baseRightX + rightArmSwingX;
  playerModel.rightArm.rotation.y = rightArmSwingY;
  playerModel.rightArm.rotation.z = idleZ + rightArmSwingZ;
}

function initClouds() {
  cloudGroup = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  cloudGroup.userData.material = mat;

  const rng = mulberry32((seed ^ 0x5f3759df) | 0);
  const geom = new THREE.BoxGeometry(1, 1, 1);
  for (let i = 0; i < 36; i++) {
    const w = 10 + ((rng() * 18) | 0);
    const d = 8 + ((rng() * 14) | 0);
    const m = new THREE.Mesh(geom, mat);
    m.scale.set(w, 2.2, d);
    m.position.set((rng() - 0.5) * 280, (rng() - 0.5) * 2.5, (rng() - 0.5) * 280);
    cloudGroup.add(m);
  }
  scene.add(cloudGroup);
}

function initHand() {
  handGroup = new THREE.Group();
  handGroup.position.set(0.46, -0.38, -0.72);
  handGroup.rotation.set(0.18, -0.52, 0.06);
  camera.add(handGroup);
  updateHandBlock();
}

const extrudedItemGeomCache = new Map();

function buildExtrudedItemGeometry(id, srcCanvas) {
  if (extrudedItemGeomCache.has(id)) return extrudedItemGeomCache.get(id);
  const ctx = srcCanvas && srcCanvas.getContext ? srcCanvas.getContext('2d') : null;
  if (!ctx || typeof ctx.getImageData !== 'function') {
    const fallback = new THREE.BoxGeometry(0.54, 0.54, 0.034);
    extrudedItemGeomCache.set(id, fallback);
    return fallback;
  }

  const w = srcCanvas.width || TILE;
  const h = srcCanvas.height || TILE;
  const img = ctx.getImageData(0, 0, w, h).data;
  const pos = [];
  const col = [];
  const idx = [];
  let vCount = 0;

  const size = 0.56;
  const pxW = size / w;
  const pxH = size / h;
  const halfD = (size / 16) * 0.52;

  const isOpaque = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    return img[(y * w + x) * 4 + 3] > 20;
  };
  const pushQuad = (a, b, c, d, r, g, bl) => {
    const base = vCount;
    pos.push(
      a[0], a[1], a[2],
      b[0], b[1], b[2],
      c[0], c[1], c[2],
      d[0], d[1], d[2]
    );
    for (let k = 0; k < 4; k++) col.push(r, g, bl);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    vCount += 4;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!isOpaque(x, y)) continue;
      const o = (y * w + x) * 4;
      const r = Math.pow(img[o] / 255, 2.2);
      const g = Math.pow(img[o + 1] / 255, 2.2);
      const b = Math.pow(img[o + 2] / 255, 2.2);

      const x0 = (x / w - 0.5) * size;
      const x1 = x0 + pxW;
      const y1 = (0.5 - y / h) * size;
      const y0 = y1 - pxH;

      /* Передняя и задняя грани пикселя */
      pushQuad([x0, y0, halfD], [x1, y0, halfD], [x1, y1, halfD], [x0, y1, halfD], r, g, b);
      pushQuad([x1, y0, -halfD], [x0, y0, -halfD], [x0, y1, -halfD], [x1, y1, -halfD], r * 0.94, g * 0.94, b * 0.94);

      /* Торцы объёмного 1-пиксельного инструмента */
      if (!isOpaque(x, y - 1)) {
        pushQuad([x0, y1, halfD], [x1, y1, halfD], [x1, y1, -halfD], [x0, y1, -halfD], r * 0.88, g * 0.88, b * 0.88);
      }
      if (!isOpaque(x, y + 1)) {
        pushQuad([x0, y0, -halfD], [x1, y0, -halfD], [x1, y0, halfD], [x0, y0, halfD], r * 0.72, g * 0.72, b * 0.72);
      }
      if (!isOpaque(x - 1, y)) {
        pushQuad([x0, y0, -halfD], [x0, y0, halfD], [x0, y1, halfD], [x0, y1, -halfD], r * 0.78, g * 0.78, b * 0.78);
      }
      if (!isOpaque(x + 1, y)) {
        pushQuad([x1, y0, halfD], [x1, y0, -halfD], [x1, y1, -halfD], [x1, y1, halfD], r * 0.78, g * 0.78, b * 0.78);
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geom.setIndex(idx);
  geom.computeVertexNormals();
  extrudedItemGeomCache.set(id, geom);
  return geom;
}

function updateThirdPersonHeldItem(id, srcCanvas, isHandheld, blockMesh = null) {
  if (!playerModel || !playerModel.rightArm) return;
  if (playerModel.heldMesh) {
    playerModel.rightArm.remove(playerModel.heldMesh);
    if (!playerModel.heldMesh.userData.sharedGeom) playerModel.heldMesh.geometry.dispose();
    if (playerModel.heldMesh.material.map && playerModel.heldMesh.material.map !== atlasTexture) {
      playerModel.heldMesh.material.map.dispose();
    }
    playerModel.heldMesh.material.dispose();
    playerModel.heldMesh = null;
  }
  if (!id) return;
  if (isHandheld && srcCanvas) {
    /* Держим инструмент за нижнюю часть рукояти в кулаке (0, -0.60, -0.10), лезвием/головкой вперёд (-Z) и вверх (+Y) */
    const geom = buildExtrudedItemGeometry(id, srcCanvas);
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.scale.setScalar(0.95);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.set(0.0, -Math.PI / 2, Math.PI / 2);
    mesh.position.set(0.0, -0.40, -0.30);
    mesh.userData.sharedGeom = true;
    playerModel.rightArm.add(mesh);
    playerModel.heldMesh = mesh;
  } else if (srcCanvas) {
    const tex = new THREE.CanvasTexture(srcCanvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.32),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide })
    );
    mesh.position.set(0.0, -0.58, -0.16);
    mesh.rotation.set(0, 0.4, 0);
    playerModel.rightArm.add(mesh);
    playerModel.heldMesh = mesh;
  } else if (blockMesh) {
    const mat = new THREE.MeshBasicMaterial({
      map: atlasTexture,
      vertexColors: true,
      transparent: blockMesh.material.transparent,
      opacity: blockMesh.material.opacity,
      alphaTest: blockMesh.material.alphaTest,
      side: blockMesh.material.side,
    });
    const mesh = new THREE.Mesh(blockMesh.geometry, mat);
    mesh.scale.setScalar(0.24);
    mesh.position.set(0.0, -0.58, -0.16);
    mesh.rotation.set(0.25, 0.55, 0);
    mesh.userData.sharedGeom = true;
    playerModel.rightArm.add(mesh);
    playerModel.heldMesh = mesh;
  }
}

function updateHandBlock() {
  if (!handGroup || !atlasTexture) return;
  if (handMesh) {
    handGroup.remove(handMesh);
    if (!handMesh.userData.sharedGeom) handMesh.geometry.dispose();
    if (handMesh.material.map && handMesh.material.map !== atlasTexture && handMesh.material.map !== activeSkinTexture) {
      handMesh.material.map.dispose();
    }
    handMesh.material.dispose();
    handMesh = null;
  }

  const id = hotbar[slot];
  if (!id) {
    updateThirdPersonHeldItem(0, null, false);
    /* Пустая правая рука от 1-го лица — точная поза оригинального Minecraft (правый нижний угол, 2 видимые грани) */
    const geom = makeSkinBoxGeometry(0.29, 0.88, 0.29, 40, 16, 4, 12, 4);
    const mat = new THREE.MeshLambertMaterial({
      map: getActiveSkinTexture(),
      transparent: true,
      opacity: 1,
      depthTest: false,
      depthWrite: false,
    });
    handMesh = new THREE.Mesh(geom, mat);
    handMesh.rotation.order = 'YXZ';
    handMesh.position.set(0.0, 0.0, 0.0);
    handMesh.rotation.set(2.50, 0.48, 0.10);
    handMesh.renderOrder = 999;
    handMesh.userData.emissive = false;
    handMesh.userData.isBareHand = true;
    handGroup.add(handMesh);
    return;
  }

  const egg = SPAWN_EGGS.get(id);
  const itemDef = ITEMS.get(id);
  if (id === ITEM_WATER_BUCKET || id === B.OAK_DOOR || itemDef || egg) {
    const srcCanvas = id === ITEM_WATER_BUCKET
      ? getWaterBucketCanvas()
      : id === B.OAK_DOOR
        ? getOakDoorItemCanvas()
        : egg
          ? getEggCanvas(egg)
          : getItemIconCanvas(itemDef);
    const isHandheld = !!(itemDef && (itemDef.kind === 'tool' || id === I.STICK));
    updateThirdPersonHeldItem(id, srcCanvas, isHandheld);

    if (isHandheld) {
      /* Инструменты и палка — объёмная 3D-модель 16×16×1 ребром вперёд, как item/handheld в оригинальном Minecraft */
      const geom = buildExtrudedItemGeometry(id, srcCanvas);
      const mat = new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 1,
        depthTest: false,
        depthWrite: false,
      });
      handMesh = new THREE.Mesh(geom, mat);
      handMesh.rotation.order = 'YXZ';
      handMesh.position.set(0.02, 0.04, -0.04);
      handMesh.rotation.set(0, -1.35, 1.05);
      handMesh.renderOrder = 999;
      handMesh.userData.emissive = false;
      handMesh.userData.isHandheld = true;
      handMesh.userData.sharedGeom = true;
      handGroup.add(handMesh);
      return;
    }

    /* Прочие 2D-предметы (яйца призыва, броня, ведро, ресурсы) — чёткие 2D-спрайты 16×16 */
    const tex = new THREE.CanvasTexture(srcCanvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    const geom = new THREE.PlaneGeometry(0.44, 0.44);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.1,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
    });
    handMesh = new THREE.Mesh(geom, mat);
    handMesh.rotation.set(0.06, 0.42, 0.04);
    handMesh.renderOrder = 999;
    handMesh.userData.emissive = false;
    handGroup.add(handMesh);
    return;
  }

  updateThirdPersonHeldItem(0, null, false);

  const def = BLOCKS[id];
  if (!def || !def.placeable) return;

  const builder = new MeshBuilder();
  const isCross = def.shape === 'cross' || def.shape === 'torch';
  if (isCross) {
    builder.addCross(-0.5, -0.5, -0.5, def.top, 1.0, 0, 0.12);
  } else if (def.shape === 'fox_statue_gold' || def.shape === 'fox_statue_stone') {
    buildFoxStatueIntoBuilder(builder, -0.5, -0.5, -0.5, def.shape === 'fox_statue_gold', 2, 0);
  } else if (def.shape === 'post') {
    builder.addBox(-0.15, -0.5, -0.15, 0.15, 0.5, 0.15, def.top, 1.0, 0);
    builder.addBox(-0.45, -0.15, -0.07, 0.45, 0.02, 0.07, def.top, 1.0, 0);
    builder.addBox(-0.45, 0.2, -0.07, 0.45, 0.36, 0.07, def.top, 1.0, 0);
  } else {
    for (let f = 0; f < 6; f++) {
      const face = FACES[f];
      builder.addFace(-0.5, -0.5, -0.5, face, getTile(id, face.kind, face.dir), null, null);
    }
  }
  const geom = builder.toGeometry();
  const isTrans = id === B.GLASS;
  const mat = new THREE.MeshBasicMaterial({
    map: atlasTexture,
    vertexColors: true,
    transparent: true,
    opacity: isTrans ? 0.85 : 1,
    alphaTest: isCross ? 0.5 : 0,
    side: isCross ? THREE.DoubleSide : THREE.FrontSide,
    depthTest: false,
    depthWrite: false,
  });

  handMesh = new THREE.Mesh(geom, mat);
  handMesh.scale.setScalar(isCross ? 0.36 : 0.32);
  handMesh.renderOrder = 999;
  handMesh.userData.emissive = !!def.emissive;
  handGroup.add(handMesh);
  updateThirdPersonHeldItem(id, null, false, handMesh);
}

function triggerHandSwing() {
  handSwing = 1;
}

function updateHand(dt) {
  if (!handGroup) return;
  /* Декрементируем handSwing всегда (включая 3-е лицо F5), чтобы анимации работали от всех лиц */
  if (handSwing > 0) handSwing = Math.max(0, handSwing - dt * 4.2);

  handGroup.visible = playing && !inventoryOpen && !dead && cameraMode === 0;
  if (!handGroup.visible) return;

  const p = handSwing > 0 ? (1 - handSwing) : 0;
  const sqrtP = Math.sqrt(p);
  const sinP = Math.sin(p * Math.PI);
  const sinSqrt = Math.sin(sqrtP * Math.PI);
  const sinSqrt2 = Math.sin(sqrtP * Math.PI * 2);
  const sinP2 = Math.sin(p * p * Math.PI);

  const bobX = Math.cos(handBobPhase) * 0.018;
  const bobY = Math.abs(Math.sin(handBobPhase)) * 0.022;
  const bare = !!(handMesh && handMesh.userData.isBareHand);
  const handheld = !!(handMesh && handMesh.userData.isHandheld);

  if (typeof eatingState !== 'undefined' && eatingState.active) {
    /* Оригинальная анимация поедания Minecraft: предмет поднимается ко рту и ритмично покачивается */
    const chew = Math.sin(eatingState.timer * 26);
    handGroup.position.set(
      0.22 + chew * 0.028,
      -0.24 + Math.abs(chew) * 0.055,
      -0.56 + chew * 0.015
    );
    handGroup.rotation.set(
      0.22 + chew * 0.14,
      -0.68,
      0.16 - chew * 0.08
    );
  } else if (bare) {
    /* Оригинальный Minecraft renderPlayerArm: правый нижний угол (x: ~70–89%, y: ~77–100%) и дуга удара sin(sqrt(p)*PI) */
    handGroup.position.set(
      0.85 + bobX - sinSqrt * 0.34,
      -0.84 - bobY + sinSqrt2 * 0.18,
      -0.86 - sinP * 0.30
    );
    handGroup.rotation.set(
      0.0 - sinP * 0.45,
      0.0 + sinSqrt * 0.68,
      0.0 + sinP2 * 0.34
    );
  } else if (handheld) {
    /* Оригинальный Minecraft applySwingOffset для инструментов: быстрый рубящий замах вниз и влево */
    handGroup.position.set(
      0.52 + bobX - sinSqrt * 0.24,
      -0.42 - bobY + sinSqrt2 * 0.10,
      -0.68 - sinP * 0.20
    );
    handGroup.rotation.set(
      -0.08 - sinSqrt * 1.25,
      -0.12 - sinSqrt * 0.42 - sinP2 * 0.25,
      0.04 - sinSqrt * 0.30
    );
  } else {
    handGroup.position.set(
      0.46 + bobX - sinSqrt * 0.22,
      -0.38 - bobY + sinSqrt2 * 0.08,
      -0.72 - sinP * 0.16
    );
    handGroup.rotation.set(
      0.18 - sinSqrt * 0.85,
      -0.52 + sinSqrt * 0.32,
      0.06 + sinP2 * 0.22
    );
  }

  if (handMesh && handMesh.material) {
    if (handMesh.userData.emissive) {
      handMesh.material.color.setScalar(1);
    } else {
      handMesh.material.color.setScalar(dayLightUniform.value);
    }
  }
}
