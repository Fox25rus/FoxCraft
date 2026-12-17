'use strict';

/* ============================================================
   CUBECRAFT — Меширование чанков, BFS-свет блоков и потоковая загрузка
   ============================================================ */

/* ------------------------------------------------------------------
   Меширование чанков и локальное распространение света блоков (BFS)
   ------------------------------------------------------------------ */
const LG_W = 48;
const LG_SLICE = LG_W * LG_W;
const lightGrid = new Uint8Array(LG_W * WORLD_HEIGHT * LG_W);
const lightQueue = new Int32Array(LG_W * WORLD_HEIGHT * LG_W);
const LIGHT_CURVE = new Float32Array(16);
for (let i = 0; i < 16; i++) LIGHT_CURVE[i] = Math.pow(i / 15, 1.35);

function computeNeighborhoodLight(nChunks, sample) {
  let maxScanAll = 0;
  for (let i = 0; i < 9; i++) {
    const ch = nChunks[i];
    if (ch && ch.lightCount) {
      const ms = Math.min(WORLD_HEIGHT, (ch.maxIy || WORLD_HEIGHT - 1) + 2);
      if (ms > maxScanAll) maxScanAll = ms;
    }
  }
  if (maxScanAll <= 0) return;
  const clearEnd = Math.min(lightGrid.length, (maxScanAll + 16) * LG_SLICE);
  lightGrid.fill(0, 0, clearEnd);
  let head = 0;
  let tail = 0;

  for (let dz = 0; dz < 3; dz++) {
    for (let dx = 0; dx < 3; dx++) {
      const ch = nChunks[dz * 3 + dx];
      if (!ch || !ch.lightCount) continue;
      const d = ch.data;
      const ox = dx * 16;
      const oz = dz * 16;
      const maxScan = Math.min(WORLD_HEIGHT, (ch.maxIy || WORLD_HEIGHT - 1) + 2);
      for (let y = 0; y < maxScan; y++) {
        const yOff = y << 8;
        const gyOff = y * LG_SLICE;
        for (let lz = 0; lz < 16; lz++) {
          const yzOff = yOff | (lz << 4);
          const gRow = gyOff + (oz + lz) * LG_W + ox;
          for (let lx = 0; lx < 16; lx++) {
            const lv = LIGHT_LEVEL[d[yzOff | lx]];
            if (lv > 0) {
              const gi = gRow + lx;
              lightGrid[gi] = lv;
              /* Ставим в BFS-очередь только открытые источники света (пропускаем замурованную лаву внутри камня) */
              const slx = (ox + lx) - 16;
              const slz = (oz + lz) - 16;
              if (
                !FAST_OCCLUDING[sample(slx + 1, y, slz)] ||
                !FAST_OCCLUDING[sample(slx - 1, y, slz)] ||
                !FAST_OCCLUDING[sample(slx, y, slz + 1)] ||
                !FAST_OCCLUDING[sample(slx, y, slz - 1)] ||
                !FAST_OCCLUDING[sample(slx, y + 1, slz)] ||
                !FAST_OCCLUDING[sample(slx, y - 1, slz)]
              ) {
                lightQueue[tail++] = gi;
              }
            }
          }
        }
      }
    }
  }

  while (head < tail) {
    const gi = lightQueue[head++];
    const lv = lightGrid[gi];
    if (lv <= 1) continue;
    const next = lv - 1;

    const gy = (gi / LG_SLICE) | 0;
    const rem = gi - gy * LG_SLICE;
    const gz = (rem / LG_W) | 0;
    const gx = rem - gz * LG_W;
    const lx = gx - 16;
    const lz = gz - 16;

    if (gx > 0 && lightGrid[gi - 1] < next && !isOccluding(sample(lx - 1, gy, lz))) {
      lightGrid[gi - 1] = next; lightQueue[tail++] = gi - 1;
    }
    if (gx < LG_W - 1 && lightGrid[gi + 1] < next && !isOccluding(sample(lx + 1, gy, lz))) {
      lightGrid[gi + 1] = next; lightQueue[tail++] = gi + 1;
    }
    if (gz > 0 && lightGrid[gi - LG_W] < next && !isOccluding(sample(lx, gy, lz - 1))) {
      lightGrid[gi - LG_W] = next; lightQueue[tail++] = gi - LG_W;
    }
    if (gz < LG_W - 1 && lightGrid[gi + LG_W] < next && !isOccluding(sample(lx, gy, lz + 1))) {
      lightGrid[gi + LG_W] = next; lightQueue[tail++] = gi + LG_W;
    }
    if (gy > 0 && lightGrid[gi - LG_SLICE] < next && !isOccluding(sample(lx, gy - 1, lz))) {
      lightGrid[gi - LG_SLICE] = next; lightQueue[tail++] = gi - LG_SLICE;
    }
    if (gy < WORLD_HEIGHT - 1 && lightGrid[gi + LG_SLICE] < next && !isOccluding(sample(lx, gy + 1, lz))) {
      lightGrid[gi + LG_SLICE] = next; lightQueue[tail++] = gi + LG_SLICE;
    }
  }
}

function sampleGridLight(lx, y, lz) {
  if (y < 0 || y >= WORLD_HEIGHT) return 0;
  const gx = lx + 16;
  const gz = lz + 16;
  if (gx < 0 || gx >= LG_W || gz < 0 || gz >= LG_W) return 0;
  return lightGrid[(y * LG_SLICE) + gz * LG_W + gx];
}

function faceVisible(id, neighbor) {
  if (neighbor === B.AIR || !isFullCube(neighbor)) {
    return (id === B.WATER || id === B.LAVA || id === B.NETHER_PORTAL) ? neighbor !== id : true;
  }
  if (id === B.WATER || id === B.LAVA || id === B.NETHER_PORTAL) return false;
  if (neighbor === B.WATER || neighbor === B.LAVA || neighbor === B.NETHER_PORTAL) return true;
  if (id === B.GLASS) return neighbor !== B.GLASS;
  if (neighbor === B.GLASS) return true;
  return false;
}

class MeshBuilder {
  constructor() {
    this.pos = [];
    this.norm = [];
    this.uv = [];
    this.col = [];
    this.light = [];
    this.idx = [];
  }

  addFace(x, y, z, face, tile, ao, blkLight) {
    const [u0, v0, u1, v1] = tileUV(tile);
    const base = this.pos.length / 3;

    for (let i = 0; i < 4; i++) {
      const c = face.corners[i];
      this.pos.push(x + c[0], y + c[1], z + c[2]);
      this.norm.push(face.dir[0], face.dir[1], face.dir[2]);
      const cu = i === 1 || i === 2 ? 1 : 0;
      const cv = i >= 2 ? 1 : 0;
      this.uv.push(u0 + cu * (u1 - u0), v0 + cv * (v1 - v0));
      const shade = face.shade * (ao ? ao[i] : 1);
      this.col.push(shade, shade, shade);
      this.light.push(blkLight ? blkLight[i] : 0);
    }

    if (ao && ao[0] + ao[2] < ao[1] + ao[3]) {
      this.idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
    } else {
      this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }

  addCross(x, y, z, tile, shade = 0.92, blkLightVal = 0, pad = 0.14) {
    const [u0, v0, u1, v1] = tileUV(tile);
    const x0 = x + pad;
    const x1 = x + 1 - pad;
    const z0 = z + pad;
    const z1 = z + 1 - pad;
    const quads = [
      [[x0, y, z0], [x1, y, z1], [x1, y + 1, z1], [x0, y + 1, z0]],
      [[x0, y, z1], [x1, y, z0], [x1, y + 1, z0], [x0, y + 1, z1]],
    ];
    for (const q of quads) {
      const base = this.pos.length / 3;
      for (let i = 0; i < 4; i++) {
        this.pos.push(q[i][0], q[i][1], q[i][2]);
        this.norm.push(0, 1, 0);
        const cu = i === 1 || i === 2 ? 1 : 0;
        const cv = i >= 2 ? 1 : 0;
        this.uv.push(u0 + cu * (u1 - u0), v0 + cv * (v1 - v0));
        this.col.push(shade, shade, shade);
        this.light.push(blkLightVal);
      }
      this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }

  addBox(x0, y0, z0, x1, y1, z1, tile, blkLightVal = 0) {
    const [u0, v0, u1, v1] = tileUV(tile);
    const sx = x1 - x0;
    const sy = y1 - y0;
    const sz = z1 - z0;
    for (let f = 0; f < 6; f++) {
      const face = FACES[f];
      const base = this.pos.length / 3;
      for (let i = 0; i < 4; i++) {
        const c = face.corners[i];
        this.pos.push(x0 + c[0] * sx, y0 + c[1] * sy, z0 + c[2] * sz);
        this.norm.push(face.dir[0], face.dir[1], face.dir[2]);
        const cu = i === 1 || i === 2 ? 1 : 0;
        const cv = i >= 2 ? 1 : 0;
        this.uv.push(u0 + cu * (u1 - u0), v0 + cv * (v1 - v0));
        this.col.push(face.shade, face.shade, face.shade);
        this.light.push(blkLightVal);
      }
      this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }

  addBoxFaces(x0, y0, z0, x1, y1, z1, tiles6, blkLightVal = 0) {
    const sx = x1 - x0;
    const sy = y1 - y0;
    const sz = z1 - z0;
    for (let f = 0; f < 6; f++) {
      const tile = tiles6[f];
      if (tile === null || tile === undefined) continue;
      const [u0, v0, u1, v1] = tileUV(tile);
      const face = FACES[f];
      const base = this.pos.length / 3;
      for (let i = 0; i < 4; i++) {
        const c = face.corners[i];
        this.pos.push(x0 + c[0] * sx, y0 + c[1] * sy, z0 + c[2] * sz);
        this.norm.push(face.dir[0], face.dir[1], face.dir[2]);
        const cu = i === 1 || i === 2 ? 1 : 0;
        const cv = i >= 2 ? 1 : 0;
        this.uv.push(u0 + cu * (u1 - u0), v0 + cv * (v1 - v0));
        this.col.push(face.shade, face.shade, face.shade);
        this.light.push(blkLightVal);
      }
      this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }

  addBoxTextured(x0, y0, z0, x1, y1, z1, frontTile, edgeTile, frontAxis = 'z', blkLightVal = 0) {
    const fUV = tileUV(frontTile);
    const eUV = tileUV(edgeTile);
    const sx = x1 - x0;
    const sy = y1 - y0;
    const sz = z1 - z0;
    for (let f = 0; f < 6; f++) {
      const face = FACES[f];
      const isFront = frontAxis === 'z' ? face.dir[2] !== 0 : face.dir[0] !== 0;
      const [u0, v0, u1, v1] = isFront ? fUV : eUV;
      const base = this.pos.length / 3;
      for (let i = 0; i < 4; i++) {
        const c = face.corners[i];
        this.pos.push(x0 + c[0] * sx, y0 + c[1] * sy, z0 + c[2] * sz);
        this.norm.push(face.dir[0], face.dir[1], face.dir[2]);
        const cu = i === 1 || i === 2 ? 1 : 0;
        const cv = i >= 2 ? 1 : 0;
        this.uv.push(u0 + cu * (u1 - u0), v0 + cv * (v1 - v0));
        this.col.push(face.shade, face.shade, face.shade);
        this.light.push(blkLightVal);
      }
      this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }

  addWaterFace(x, y, z, face, tile, cornersH, blkLight) {
    const base = this.pos.length / 3;
    for (let i = 0; i < 4; i++) {
      const c = face.corners[i];
      const cy = c[1] === 1 ? cornersH[(c[2] << 1) | c[0]] : 0;
      this.pos.push(x + c[0], y + cy, z + c[2]);
      this.norm.push(face.dir[0], face.dir[1], face.dir[2]);
      const cu = i === 1 || i === 2 ? 1 : 0;
      const cv = i >= 2 ? 1 : 0;
      this.uv.push(cu, cv);
      this.col.push(face.shade, face.shade, face.shade);
      this.light.push(blkLight ? blkLight[i] : 0);
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  addLavaFace(x, y, z, face, tile, cornersH) {
    const [u0, v0, u1, v1] = tileUV(tile);
    const base = this.pos.length / 3;
    for (let i = 0; i < 4; i++) {
      const c = face.corners[i];
      const cy = c[1] === 1 ? cornersH[(c[2] << 1) | c[0]] : 0;
      this.pos.push(x + c[0], y + cy, z + c[2]);
      this.norm.push(face.dir[0], face.dir[1], face.dir[2]);
      const cu = i === 1 || i === 2 ? 1 : 0;
      const cv = i >= 2 ? 1 : 0;
      this.uv.push(u0 + cu * (u1 - u0), v0 + cv * (v1 - v0));
      this.col.push(face.shade, face.shade, face.shade);
      this.light.push(1);
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  addPortalQuad(a, b, c, d) {
    const base = this.pos.length / 3;
    const pts = [a, b, c, d];
    const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (let i = 0; i < 4; i++) {
      this.pos.push(pts[i][0], pts[i][1], pts[i][2]);
      this.norm.push(0, 1, 0);
      this.uv.push(uvs[i][0], uvs[i][1]);
      this.col.push(1, 1, 1);
      this.light.push(1);
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  get count() { return this.idx.length; }

  toGeometry() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.norm, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geometry.setAttribute('blockLight', new THREE.Float32BufferAttribute(this.light, 1));
    geometry.setIndex(this.idx);
    geometry.computeBoundingSphere();
    return geometry;
  }
}

function disposeChunkMeshes(chunk) {
  for (const prop of ['mesh', 'cutoutMesh', 'waterMesh', 'glassMesh', 'emissiveMesh', 'emissiveCutoutMesh', 'netherPortalMesh', 'sweetiePortalMesh']) {
    if (chunk[prop]) {
      scene.remove(chunk[prop]);
      chunk[prop].geometry.dispose();
      chunk[prop] = null;
    }
  }
}

function buildFoxStatueIntoBuilder(builder, lx, y, lz, isGold, facing = 0, bl = 0) {
  const tBase = isGold ? T.GOLD_BLOCK : T.STONE_BRICKS;
  const tFur = isGold ? T.GOLD_FOX_FUR : T.STONE_FOX_FUR;
  const tFace = isGold ? T.GOLD_FOX_FACE : T.STONE_FOX_FACE;
  const tSnout = isGold ? T.GOLD_FOX_SNOUT : T.STONE_FOX_SNOUT;
  const tTail = isGold ? T.GOLD_FOX_TAIL_TIP : T.STONE_FOX_TAIL_TIP;
  const tEar = isGold ? T.GOLD_FOX_EAR : T.STONE_FOX_EAR;
  const tLeg = isGold ? T.GOLD_FOX_LEG : T.STONE_FOX_LEG;

  /* Поворот локального бокса [x0..x1, y0..y1, z0..z1] и 6 граней [+X,-X,+Y,-Y,+Z,-Z] (база смотрит на -Z) */
  const addFoxPart = (x0, y0, z0, x1, y1, z1, frontT, backT, leftT, rightT, topT, botT) => {
    let rx0 = x0, rz0 = z0, rx1 = x1, rz1 = z1;
    let tiles6 = [rightT, leftT, topT, botT, backT, frontT];
    if (facing === 1) {
      rx0 = 1 - x1; rx1 = 1 - x0; rz0 = 1 - z1; rz1 = 1 - z0;
      tiles6 = [leftT, rightT, topT, botT, frontT, backT];
    } else if (facing === 2) {
      rx0 = z0; rx1 = z1; rz0 = 1 - x1; rz1 = 1 - x0;
      tiles6 = [backT, frontT, topT, botT, leftT, rightT];
    } else if (facing === 3) {
      rx0 = 1 - z1; rx1 = 1 - z0; rz0 = x0; rz1 = x1;
      tiles6 = [frontT, backT, topT, botT, rightT, leftT];
    }
    builder.addBoxFaces(lx + rx0, y + y0, lz + rz0, lx + rx1, y + y1, lz + rz1, tiles6, bl);
  };

  /* Постамент */
  builder.addBox(lx + 0.06, y, lz + 0.06, lx + 0.94, y + 0.12, lz + 0.94, tBase, bl);
  /* 4 тонкие лапы с тёмными кончиками */
  addFoxPart(0.28, 0.12, 0.24, 0.40, 0.36, 0.36, tLeg, tLeg, tLeg, tLeg, tFur, tLeg);
  addFoxPart(0.60, 0.12, 0.24, 0.72, 0.36, 0.36, tLeg, tLeg, tLeg, tLeg, tFur, tLeg);
  addFoxPart(0.28, 0.12, 0.60, 0.40, 0.36, 0.72, tLeg, tLeg, tLeg, tLeg, tFur, tLeg);
  addFoxPart(0.60, 0.12, 0.60, 0.72, 0.36, 0.72, tLeg, tLeg, tLeg, tLeg, tFur, tLeg);
  /* Вытянутое туловище лисы */
  addFoxPart(0.28, 0.32, 0.24, 0.72, 0.60, 0.74, tFur, tFur, tFur, tFur, tFur, tFur);
  /* Широкая голова (лицо ТОЛЬКО спереди!) */
  addFoxPart(0.20, 0.44, 0.04, 0.80, 0.80, 0.34, tFace, tFur, tFur, tFur, tFur, tFur);
  /* Узкая вытянутая мордочка с тёмным носиком спереди */
  addFoxPart(0.36, 0.44, -0.08, 0.64, 0.58, 0.04, tSnout, tFur, tFur, tFur, tFur, tFur);
  /* 2 острых ушка с тёмными кончиками и светлой внутренней частью */
  addFoxPart(0.22, 0.80, 0.12, 0.36, 0.96, 0.22, tEar, tFur, tFur, tFur, tLeg, tFur);
  addFoxPart(0.64, 0.80, 0.12, 0.78, 0.96, 0.22, tEar, tFur, tFur, tFur, tLeg, tFur);
  /* Вытянутый, более стройный хвост из 2 сегментов (основа меха + чистый светлый кончик без дублирования) */
  addFoxPart(0.39, 0.35, 0.74, 0.61, 0.56, 1.06, tFur, null, tFur, tFur, tFur, tFur);
  addFoxPart(0.39, 0.35, 1.06, 0.61, 0.56, 1.20, null, tTail, tTail, tTail, tTail, tTail);
}

function buildChunkMesh(cx, cz) {
  const chunk = getChunk(cx, cz);
  disposeChunkMeshes(chunk);

  const opaque = new MeshBuilder();
  const cutout = new MeshBuilder();
  const transparent = new MeshBuilder();
  const waterBuilder = new MeshBuilder();
  const emissive = new MeshBuilder();
  const emissiveCutout = new MeshBuilder();
  const netherPortal = new MeshBuilder();
  const sweetiePortal = new MeshBuilder();
  const baseX = cx * CHUNK_SIZE;
  const baseZ = cz * CHUNK_SIZE;
  const data = chunk.data;

  const nChunks = [
    getChunk(cx - 1, cz - 1, false) || null,
    getChunk(cx, cz - 1, true),
    getChunk(cx + 1, cz - 1, false) || null,
    getChunk(cx - 1, cz, true),
    chunk,
    getChunk(cx + 1, cz, true),
    getChunk(cx - 1, cz + 1, false) || null,
    getChunk(cx, cz + 1, true),
    getChunk(cx + 1, cz + 1, false) || null,
  ];
  const nData = nChunks.map((c) => (c ? c.data : null));

  const sample = (lx, y, lz) => {
    if (y < 0 || y >= WORLD_HEIGHT) return B.AIR;
    let dx = 1;
    let dz = 1;
    if (lx < 0) { dx = 0; lx += 16; } else if (lx >= 16) { dx = 2; lx -= 16; }
    if (lz < 0) { dz = 0; lz += 16; } else if (lz >= 16) { dz = 2; lz -= 16; }
    const d = nData[dz * 3 + dx];
    return d ? d[(y << 8) | (lz << 4) | lx] : B.AIR;
  };

  let totalLights = 0;
  for (let i = 0; i < 9; i++) {
    if (nChunks[i]) totalLights += nChunks[i].lightCount || 0;
  }
  const hasLight = totalLights > 0;
  if (hasLight) computeNeighborhoodLight(nChunks, sample);

  const ao = [1, 1, 1, 1];
  const blkLight = [0, 0, 0, 0];
  const liquidCorners = [0.88, 0.88, 0.88, 0.88];

  /* Плавные скосы жидкостей (как в оригинальном Minecraft): каждый из 4 верхних углов
     усредняет высоты 4 соседних блоков жидкости, поэтому между разными уровнями нет прозрачных проплешин */
  const computeLiquidCorners = (lx, y, lz, liqId, lvMap) => {
    const wy = y + MIN_Y;
    const hasMap = lvMap.size > 0;
    for (let cz = 0; cz < 2; cz++) {
      for (let cx = 0; cx < 2; cx++) {
        let sum = 0;
        let weight = 0;
        let full = false;
        for (let dz = -1; dz <= 0; dz++) {
          const nz = lz + cz + dz;
          for (let dx = -1; dx <= 0; dx++) {
            const nx = lx + cx + dx;
            if (sample(nx, y + 1, nz) === liqId) {
              full = true;
              break;
            }
            const nb = sample(nx, y, nz);
            if (nb === liqId) {
              const rawLv = hasMap ? lvMap.get(waterKey(baseX + nx, wy, baseZ + nz)) : undefined;
              const lv = rawLv !== undefined ? rawLv : 7;
              if (lv === 8) {
                full = true;
                break;
              }
              const h = lv >= 7 ? 0.88 : (0.12 + (lv / 7) * 0.76);
              const w = lv >= 7 ? 10 : 1;
              sum += h * w;
              weight += w;
            } else if (!FAST_SOLID[nb]) {
              weight += 1;
            }
          }
          if (full) break;
        }
        liquidCorners[(cz << 1) | cx] = full ? 1.0 : (weight > 0 ? sum / weight : 0.88);
      }
    }
  };

  const maxScanY = Math.min(WORLD_HEIGHT, (chunk.maxIy || WORLD_HEIGHT - 1) + 2);
  for (let y = 0; y < maxScanY; y++) {
    const yOff = y << 8;
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      const yzOff = yOff | (lz << 4);
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const id = data[yzOff | lx];
        if (id === B.AIR) continue;

        const def = BLOCKS[id];
        if (!def) continue;

        if (def.shape === 'cross' || def.shape === 'torch') {
          const pad = def.shape === 'torch' ? 0.15 : 0.12;
          if (def.emissive) {
            emissiveCutout.addCross(lx, y, lz, def.top, 1.0, 1.0, pad);
          } else {
            const bl = hasLight ? LIGHT_CURVE[sampleGridLight(lx, y, lz)] : 0;
            cutout.addCross(lx, y, lz, def.top, 0.92, bl, pad);
          }
          continue;
        }

        if (def.shape === 'portal_nether') {
          /* Тонкий вертикальный анимированный квадрат без коллизии */
          const spanX =
            sample(lx + 1, y, lz) === B.NETHER_PORTAL || sample(lx - 1, y, lz) === B.NETHER_PORTAL ||
            sample(lx + 1, y, lz) === B.OBSIDIAN || sample(lx - 1, y, lz) === B.OBSIDIAN;
          if (spanX) {
            netherPortal.addPortalQuad(
              [lx, y, lz + 0.50], [lx + 1, y, lz + 0.50],
              [lx + 1, y + 1, lz + 0.50], [lx, y + 1, lz + 0.50]
            );
          } else {
            netherPortal.addPortalQuad(
              [lx + 0.50, y, lz], [lx + 0.50, y, lz + 1],
              [lx + 0.50, y + 1, lz + 1], [lx + 0.50, y + 1, lz]
            );
          }
          continue;
        }

        if (def.shape === 'portal_sweetie') {
          /* Тонкий вертикальный анимированный квадрат портала Свити Фокс без коллизии */
          const spanX =
            sample(lx + 1, y, lz) === id || sample(lx - 1, y, lz) === id ||
            sample(lx + 1, y, lz) === B.TORII_WOOD || sample(lx - 1, y, lz) === B.TORII_WOOD ||
            sample(lx + 1, y, lz) === B.GOLD_BLOCK || sample(lx - 1, y, lz) === B.GOLD_BLOCK;
          if (spanX) {
            sweetiePortal.addPortalQuad(
              [lx, y, lz + 0.50], [lx + 1, y, lz + 0.50],
              [lx + 1, y + 1, lz + 0.50], [lx, y + 1, lz + 0.50]
            );
          } else {
            sweetiePortal.addPortalQuad(
              [lx + 0.50, y, lz], [lx + 0.50, y, lz + 1],
              [lx + 0.50, y + 1, lz + 1], [lx + 0.50, y + 1, lz]
            );
          }
          continue;
        }

        if (def.shape === 'fox_statue_gold' || def.shape === 'fox_statue_stone') {
          const bl = hasLight ? LIGHT_CURVE[sampleGridLight(lx, y, lz)] : 0;
          const isGold = def.shape === 'fox_statue_gold';
          const fKey = `${currentDimension}:${baseX + lx},${y + MIN_Y},${baseZ + lz}`;
          const facing = (typeof blockFacings !== 'undefined' && blockFacings.has(fKey)) ? blockFacings.get(fKey) : 0;
          buildFoxStatueIntoBuilder(opaque, lx, y, lz, isGold, facing, bl);
          continue;
        }

        if (def.shape === 'rail') {
          const bl = hasLight ? LIGHT_CURVE[sampleGridLight(lx, y, lz)] : 0;
          cutout.addBox(lx + 0.04, y + 0.01, lz + 0.0, lx + 0.96, y + 0.06, lz + 1.0, def.top, bl);
          continue;
        }

        if (def.shape === 'spawner') {
          const bl = hasLight ? LIGHT_CURVE[sampleGridLight(lx, y, lz)] : 0.35;
          cutout.addBox(lx, y, lz, lx + 1, y + 1, lz + 1, T.SPAWNER, Math.max(0.35, bl));
          if (typeof ensureSpawnerAt === 'function') {
            ensureSpawnerAt(baseX + lx, y + MIN_Y, baseZ + lz);
          }
          continue;
        }

        if (def.shape === 'bed_foot') {
          const bl = hasLight ? LIGHT_CURVE[sampleGridLight(lx, y, lz)] : 0;
          /* Изножье кровати 2×1: 2 ножки со стороны +Z + матрас со своей текстурой на каждой стороне */
          opaque.addBox(lx + 0.02, y, lz + 0.78, lx + 0.22, y + 0.18, lz + 0.98, T.PLANKS, bl);
          opaque.addBox(lx + 0.78, y, lz + 0.78, lx + 0.98, y + 0.18, lz + 0.98, T.PLANKS, bl);
          // FACES order: [+X, -X, +Y, -Y, +Z, -Z]
          opaque.addBoxFaces(lx + 0.0, y + 0.18, lz + 0.0, lx + 1.0, y + 0.56, lz + 1.0, [
            T.BED_FOOT_SIDE, T.BED_FOOT_SIDE, T.BED_FOOT_TOP, T.PLANKS, T.BED_FOOT_END, null,
          ], bl);
          continue;
        }

        if (def.shape === 'bed_head') {
          const bl = hasLight ? LIGHT_CURVE[sampleGridLight(lx, y, lz)] : 0;
          /* Изголовье кровати 2×1: 2 ножки со стороны -Z + подушка и уникальные стороны */
          opaque.addBox(lx + 0.02, y, lz + 0.02, lx + 0.22, y + 0.18, lz + 0.22, T.PLANKS, bl);
          opaque.addBox(lx + 0.78, y, lz + 0.02, lx + 0.98, y + 0.18, lz + 0.22, T.PLANKS, bl);
          opaque.addBoxFaces(lx + 0.0, y + 0.18, lz + 0.0, lx + 1.0, y + 0.56, lz + 1.0, [
            T.BED_HEAD_SIDE, T.BED_HEAD_SIDE, T.BED_HEAD_TOP, T.PLANKS, null, T.BED_HEAD_END,
          ], bl);
          continue;
        }

        if (def.shape === 'door_closed') {
          const bl = hasLight ? LIGHT_CURVE[sampleGridLight(lx, y, lz)] : 0;
          const isTop = sample(lx, y - 1, lz) === id;
          const bld = isTop ? cutout : opaque;
          const tile = isTop ? T.OAK_DOOR_TOP : T.OAK_DOOR_BOTTOM;
          bld.addBoxTextured(lx, y, lz + 0.41, lx + 1.0, y + 1.0, lz + 0.59, tile, T.PLANKS, 'z', bl);
          continue;
        }

        if (def.shape === 'door_open') {
          const bl = hasLight ? LIGHT_CURVE[sampleGridLight(lx, y, lz)] : 0;
          const isTop = sample(lx, y - 1, lz) === id;
          const bld = isTop ? cutout : opaque;
          const tile = isTop ? T.OAK_DOOR_TOP : T.OAK_DOOR_BOTTOM;
          bld.addBoxTextured(lx + 0.02, y, lz, lx + 0.20, y + 1.0, lz + 1.0, tile, T.PLANKS, 'x', bl);
          continue;
        }

        if (def.shape === 'minecart') {
          const bl = hasLight ? LIGHT_CURVE[sampleGridLight(lx, y, lz)] : 0;
          opaque.addBox(lx + 0.08, y + 0.04, lz + 0.06, lx + 0.92, y + 0.48, lz + 0.94, T.MINECART_SIDE, bl);
          opaque.addBox(lx + 0.16, y + 0.42, lz + 0.16, lx + 0.84, y + 0.92, lz + 0.84, T.CHEST_FRONT, bl);
          continue;
        }

        if (def.shape === 'post') {
          const bl = hasLight ? LIGHT_CURVE[sampleGridLight(lx, y, lz)] : 0;
          opaque.addBox(lx + 0.36, y, lz + 0.36, lx + 0.64, y + 1, lz + 0.64, def.side, bl);
          const connect = (nid) => nid === B.OAK_FENCE || isFullCube(nid) && isSolid(nid);
          if (connect(sample(lx + 1, y, lz))) {
            opaque.addBox(lx + 0.64, y + 0.28, lz + 0.43, lx + 1.0, y + 0.44, lz + 0.57, def.side, bl);
            opaque.addBox(lx + 0.64, y + 0.68, lz + 0.43, lx + 1.0, y + 0.84, lz + 0.57, def.side, bl);
          }
          if (connect(sample(lx - 1, y, lz))) {
            opaque.addBox(lx, y + 0.28, lz + 0.43, lx + 0.36, y + 0.44, lz + 0.57, def.side, bl);
            opaque.addBox(lx, y + 0.68, lz + 0.43, lx + 0.36, y + 0.84, lz + 0.57, def.side, bl);
          }
          if (connect(sample(lx, y, lz + 1))) {
            opaque.addBox(lx + 0.43, y + 0.28, lz + 0.64, lx + 0.57, y + 0.44, lz + 1.0, def.side, bl);
            opaque.addBox(lx + 0.43, y + 0.68, lz + 0.64, lx + 0.57, y + 0.84, lz + 1.0, def.side, bl);
          }
          if (connect(sample(lx, y, lz - 1))) {
            opaque.addBox(lx + 0.43, y + 0.28, lz, lx + 0.57, y + 0.44, lz + 0.36, def.side, bl);
            opaque.addBox(lx + 0.43, y + 0.68, lz, lx + 0.57, y + 0.84, lz + 0.36, def.side, bl);
          }
          continue;
        }

        const isWater = id === B.WATER;
        const isTrans = isWater || id === B.GLASS;
        const isEmissive = !!def.emissive;
        const builder = isWater ? waterBuilder : isTrans ? transparent : isEmissive ? emissive : opaque;
        const useAO = !isTrans && !isEmissive;

        if (id === B.WATER) {
          computeLiquidCorners(lx, y, lz, B.WATER, waterLevels);
          /* Если блок воды граничит с воздухом сбоку или снизу — ставим в очередь на растекание */
          if (waterQueue.size < 160) {
            const wyW = y + MIN_Y;
            if (
              sample(lx, y - 1, lz) === B.AIR ||
              sample(lx + 1, y, lz) === B.AIR || sample(lx - 1, y, lz) === B.AIR ||
              sample(lx, y, lz + 1) === B.AIR || sample(lx, y, lz - 1) === B.AIR
            ) {
              waterQueue.add(waterKey(baseX + lx, wyW, baseZ + lz));
            }
          }
        }

        if (id === B.LAVA) {
          computeLiquidCorners(lx, y, lz, B.LAVA, lavaLevels);
          if (lavaQueue.size < 120) {
            const wyW = y + MIN_Y;
            const nDn = sample(lx, y - 1, lz);
            const nE = sample(lx + 1, y, lz), nW = sample(lx - 1, y, lz);
            const nS = sample(lx, y, lz + 1), nN = sample(lx, y, lz - 1);
            if (
              nDn === B.AIR || nDn === B.WATER ||
              nE === B.AIR || nE === B.WATER || nW === B.AIR || nW === B.WATER ||
              nS === B.AIR || nS === B.WATER || nN === B.AIR || nN === B.WATER
            ) {
              lavaQueue.add(waterKey(baseX + lx, wyW, baseZ + lz));
            }
          }
        }

        for (let f = 0; f < 6; f++) {
          const face = FACES[f];
          const fx = lx + face.dir[0];
          const fy = y + face.dir[1];
          const fz = lz + face.dir[2];
          const neighbor = sample(fx, fy, fz);
          if (!faceVisible(id, neighbor)) continue;

          const tile = getTile(id, face.kind, face.dir);

          if (hasLight && !isEmissive) {
            const l0 = sampleGridLight(fx, fy, fz);
            const offsets = face.aoOffsets;
            for (let i = 0; i < 4; i++) {
              const [o1, o2, oc] = offsets[i];
              const l1 = sampleGridLight(lx + o1[0], y + o1[1], lz + o1[2]);
              const l2 = sampleGridLight(lx + o2[0], y + o2[1], lz + o2[2]);
              const lc = sampleGridLight(lx + oc[0], y + oc[1], lz + oc[2]);
              const peak = Math.max(l0, l1, l2, lc);
              const avg = (l0 + l1 + l2 + lc) * 0.25;
              blkLight[i] = LIGHT_CURVE[Math.round((peak + avg) * 0.5)];
            }
          }

          if (id === B.WATER) {
            builder.addWaterFace(lx, y, lz, face, tile, liquidCorners, hasLight ? blkLight : null);
          } else if (id === B.LAVA) {
            builder.addLavaFace(lx, y, lz, face, tile, liquidCorners);
          } else if (useAO) {
            const offsets = face.aoOffsets;
            for (let i = 0; i < 4; i++) {
              const [o1, o2, oc] = offsets[i];
              const s1 = isOccluding(sample(lx + o1[0], y + o1[1], lz + o1[2])) ? 1 : 0;
              const s2 = isOccluding(sample(lx + o2[0], y + o2[1], lz + o2[2])) ? 1 : 0;
              const cn = (s1 && s2) ? 1 : (isOccluding(sample(lx + oc[0], y + oc[1], lz + oc[2])) ? 1 : 0);
              ao[i] = AO_CURVE[(s1 && s2) ? 0 : (3 - (s1 + s2 + cn))];
            }
            builder.addFace(lx, y, lz, face, tile, ao, hasLight ? blkLight : null);
          } else {
            builder.addFace(lx, y, lz, face, tile, null, (hasLight && !isEmissive) ? blkLight : null);
          }
        }
      }
    }
  }

  if (opaque.count) {
    const mesh = new THREE.Mesh(opaque.toGeometry(), opaqueMaterial);
    mesh.position.set(baseX, MIN_Y, baseZ);
    scene.add(mesh);
    chunk.mesh = mesh;
  }

  if (cutout.count) {
    const mesh = new THREE.Mesh(cutout.toGeometry(), cutoutMaterial);
    mesh.position.set(baseX, MIN_Y, baseZ);
    scene.add(mesh);
    chunk.cutoutMesh = mesh;
  }

  if (transparent.count) {
    const mesh = new THREE.Mesh(transparent.toGeometry(), transparentMaterial);
    mesh.position.set(baseX, MIN_Y, baseZ);
    mesh.renderOrder = 1;
    scene.add(mesh);
    chunk.glassMesh = mesh;
  }

  if (waterBuilder.count) {
    const mesh = new THREE.Mesh(waterBuilder.toGeometry(), waterMaterial || transparentMaterial);
    mesh.position.set(baseX, MIN_Y, baseZ);
    mesh.renderOrder = 1;
    scene.add(mesh);
    chunk.waterMesh = mesh;
  }

  if (emissive.count) {
    const mesh = new THREE.Mesh(emissive.toGeometry(), emissiveMaterial);
    mesh.position.set(baseX, MIN_Y, baseZ);
    scene.add(mesh);
    chunk.emissiveMesh = mesh;
  }

  if (emissiveCutout.count) {
    const mesh = new THREE.Mesh(emissiveCutout.toGeometry(), emissiveCutoutMaterial);
    mesh.position.set(baseX, MIN_Y, baseZ);
    scene.add(mesh);
    chunk.emissiveCutoutMesh = mesh;
  }

  if (netherPortal.count && netherPortalMaterial) {
    const mesh = new THREE.Mesh(netherPortal.toGeometry(), netherPortalMaterial);
    mesh.position.set(baseX, MIN_Y, baseZ);
    mesh.renderOrder = 2;
    scene.add(mesh);
    chunk.netherPortalMesh = mesh;
  }

  if (sweetiePortal.count && sweetiePortalMaterial) {
    const mesh = new THREE.Mesh(sweetiePortal.toGeometry(), sweetiePortalMaterial);
    mesh.position.set(baseX, MIN_Y, baseZ);
    mesh.renderOrder = 2;
    scene.add(mesh);
    chunk.sweetiePortalMesh = mesh;
  }

  chunk.built = true;
  if (currentDimension === 'nether') {
    if (typeof maybePopulateFortress === 'function') maybePopulateFortress(cx, cz);
  } else if (currentDimension === 'sweetie_fox') {
    if (typeof maybePopulateSweetieDimension === 'function') maybePopulateSweetieDimension(cx, cz);
  } else {
    maybePopulateVillage(cx, cz);
    if (typeof maybePopulateFoxTemple === 'function') maybePopulateFoxTemple(cx, cz);
  }
}

/* ------------------------------------------------------------------
   Потоковая загрузка / выгрузка чанков
   ------------------------------------------------------------------ */
let unloadTimer = 0;
let _spiralRd = -1;
let _spiralOffsets = [];
let _lastBuildPcx = 1e9;
let _lastBuildPcz = 1e9;
let _lastBuildRd = -1;
let _allChunksBuilt = false;

function getSpiralOffsets(rd) {
  if (_spiralRd === rd) return _spiralOffsets;
  _spiralRd = rd;
  const list = [];
  const r2 = (rd + 0.5) * (rd + 0.5);
  for (let dx = -rd; dx <= rd; dx++) {
    for (let dz = -rd; dz <= rd; dz++) {
      const d2 = dx * dx + dz * dz;
      if (d2 <= r2) list.push([dx, dz, d2]);
    }
  }
  list.sort((a, b) => a[2] - b[2]);
  _spiralOffsets = list;
  return list;
}

function updateChunks(dt) {
  if (!player) return;
  const pcx = Math.floor(player.pos.x / CHUNK_SIZE);
  const pcz = Math.floor(player.pos.z / CHUNK_SIZE);

  if (pcx !== _lastBuildPcx || pcz !== _lastBuildPcz || renderDistance !== _lastBuildRd) {
    _lastBuildPcx = pcx;
    _lastBuildPcz = pcz;
    _lastBuildRd = renderDistance;
    _allChunksBuilt = false;
  }

  if (!_allChunksBuilt) {
    const spiral = getSpiralOffsets(renderDistance);
    const maxBuilds = renderDistance > 14 ? 3 : renderDistance > 8 ? 2 : 1;
    const t0 = performance.now();
    let builtNow = 0;
    let foundUnbuilt = false;

    for (let i = 0; i < spiral.length; i++) {
      const off = spiral[i];
      const cx = pcx + off[0];
      const cz = pcz + off[1];
      const chunk = chunks.get(cx + ',' + cz);
      if (chunk && chunk.built) continue;
      foundUnbuilt = true;
      buildChunkMesh(cx, cz);
      builtNow++;
      if (builtNow >= maxBuilds || (performance.now() - t0) >= 5.5) break;
    }
    if (!foundUnbuilt) _allChunksBuilt = true;
  }

  unloadTimer += dt;
  if (unloadTimer > 1.2) {
    unloadTimer = 0;
    const limit = (renderDistance + 2) * (renderDistance + 2);
    for (const [key, chunk] of chunks) {
      const dx = chunk.cx - pcx;
      const dz = chunk.cz - pcz;
      if (dx * dx + dz * dz > limit) {
        disposeChunkMeshes(chunk);
        chunks.delete(key);
      }
    }
  }
}
