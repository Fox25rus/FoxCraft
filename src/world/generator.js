'use strict';

/* ============================================================
   CUBECRAFT — Биомы (вкл. Вишнёвую рощу), горы, 3D-пещеры,
   заброшенные шахты с вагонетками, высота -64..319 и деревни
   ============================================================ */

/* ------------------------------------------------------------------
   Генерация мира по многослойному шуму Перлина (384 блока: -64..319)
   ------------------------------------------------------------------ */
function terrainHeight(x, z) {
  const continental = noise.fbm2(x * 0.0034, z * 0.0034, 4);
  const hills = noise.fbm2(x * 0.012 + 100, z * 0.012 - 50, 4);
  const detail = noise.fbm2(x * 0.034 - 75, z * 0.034 + 140, 3);

  /* Высокие горные хребты и пики (до y = 140–215) */
  const mtnMask = smoothstep(0.08, 0.56, noise.fbm2(x * 0.0046 - 240, z * 0.0046 + 180, 3));
  const ridge = noise.ridged2(x * 0.0085 + 310, z * 0.0085 - 210, 4);
  const mtnBoost = mtnMask * Math.pow(Math.max(0, ridge), 1.35) * 92;

  let h = SEA_LEVEL + 4 + continental * 20 + hills * 9 + detail * 2.5 + mtnBoost;

  /* Перлиновые реки: узкие долины, прорезающие равнины и холмы */
  const riverVal = Math.abs(noise.fbm2(x * 0.0045 + 520, z * 0.0045 - 390, 3));
  if (riverVal < 0.062 && h > SEA_LEVEL - 2 && mtnBoost < 28) {
    const carve = (1 - smoothstep(0.014, 0.062, riverVal));
    h = h * (1 - carve) + (SEA_LEVEL - 4) * carve;
  }

  return clamp(Math.floor(h), MIN_Y + 12, MAX_Y - 24);
}

function biomeAt(x, z, hOpt = null) {
  const temperature = noise.fbm2(x * 0.0028 + 120, z * 0.0028 - 80, 3);
  const moisture = noise.fbm2(x * 0.0032 - 400, z * 0.0032 + 260, 3);
  const forest = noise.fbm2(x * 0.0068 + 610, z * 0.0068 + 430, 3);
  const cherryNoise = noise.fbm2(x * 0.0052 - 780, z * 0.0052 + 540, 3);
  const h = hOpt !== null ? hOpt : terrainHeight(x, z);

  let id = 'plains';
  const ft = typeof getFoxTemplePos === 'function' ? getFoxTemplePos() : null;
  if (ft && Math.hypot(x - ft.x, z - ft.z) < 88 && h >= SEA_LEVEL) {
    id = 'giant_cherry_grove';
  } else if (h < SEA_LEVEL) {
    id = 'ocean';
  } else if (h >= SEA_LEVEL + 56) {
    id = 'snowy_peaks';
  } else if (h >= SEA_LEVEL + 40 && temperature < 0.15) {
    id = 'stony_peaks';
  } else if (
    (cherryNoise > 0.24 && temperature > -0.22 && temperature < 0.35) ||
    (h >= SEA_LEVEL + 16 && h <= SEA_LEVEL + 42 && cherryNoise > 0.08 && temperature > -0.18 && temperature < 0.32)
  ) {
    id = 'cherry_grove';
  } else if (temperature < -0.22) {
    id = 'taiga';
  } else if (temperature > 0.28 && moisture < -0.18) {
    id = 'badlands';
  } else if (temperature > 0.16 && moisture < -0.04) {
    id = 'desert';
  } else if (temperature > 0.14 && moisture < 0.14) {
    id = 'savanna';
  } else if (temperature > 0.12 && moisture > 0.22) {
    id = 'jungle';
  } else if (moisture > 0.24 && h <= SEA_LEVEL + 7) {
    id = 'swamp';
  } else if (forest > 0.18) {
    id = 'birch_forest';
  } else if (forest > -0.04) {
    id = 'forest';
  }

  return {
    id,
    temperature,
    moisture,
    forest,
    cold: id === 'taiga' || id === 'snowy_peaks',
    dry: id === 'desert' || id === 'badlands',
  };
}

const BIOME_NAMES = {
  ocean: 'Океан / Река',
  beach: 'Пляж',
  plains: 'Равнина',
  forest: 'Дубовый лес',
  birch_forest: 'Берёзовый лес',
  taiga: 'Снежная тайга',
  desert: 'Пустыня',
  savanna: 'Саванна',
  badlands: 'Пустоши (Меса)',
  jungle: 'Джунгли',
  swamp: 'Болото',
  cherry_grove: 'Вишнёвая роща',
  giant_cherry_grove: 'Большая вишнёвая роща',
  stony_peaks: 'Каменистые горы',
  snowy_peaks: 'Заснеженные вершины',
};

function biomeNameAt(x, z, h) {
  if (currentDimension === 'sweetie_fox') return 'Измерение Свити Фокс';
  if (currentDimension === 'nether') {
    const n = noise.fbm2(x * 0.008 + 90, z * 0.008 - 40, 3);
    if (n > 0.25) return 'Долина песка душ';
    if (n < -0.25) return 'Базальтовые дельты';
    return 'Пустоши Нижнего мира';
  }
  if (h < SEA_LEVEL) return BIOME_NAMES.ocean;
  if (h <= SEA_LEVEL + 1) return BIOME_NAMES.beach;
  const b = biomeAt(x, z, h);
  return BIOME_NAMES[b.id] || BIOME_NAMES.plains;
}

function treeInfoAt(x, z) {
  const cellX = Math.floor(x / 6);
  const cellZ = Math.floor(z / 6);
  const cxW = cellX * 6 + 3;
  const czW = cellZ * 6 + 3;
  const ch = terrainHeight(cxW, czW);
  const biome = biomeAt(cxW, czW, ch);
  if (biome.id === 'desert' || biome.id === 'badlands' || biome.id === 'snowy_peaks' || biome.id === 'stony_peaks' || biome.id === 'ocean') {
    return null;
  }

  let density = 0.08;
  if (biome.id === 'jungle') density = 0.62;
  else if (biome.id === 'cherry_grove' || biome.id === 'giant_cherry_grove') density = 0.48;
  else if (biome.id === 'forest' || biome.id === 'birch_forest' || biome.id === 'taiga') density = 0.40;
  else if (biome.id === 'swamp') density = 0.26;
  else if (biome.id === 'savanna') density = 0.14;

  if (hash2i(cellX, cellZ) > density) return null;

  const ox = Math.floor(hash2i(cellX + 17, cellZ + 31) * 6);
  const oz = Math.floor(hash2i(cellX + 53, cellZ + 97) * 6);
  if (x !== cellX * 6 + ox || z !== cellZ * 6 + oz) return null;

  const h = terrainHeight(x, z);
  if (h <= SEA_LEVEL + 1 || h >= MAX_Y - 18) return null;
  if (biome.id !== 'cherry_grove' && biome.id !== 'giant_cherry_grove' && h > SEA_LEVEL + 42) return null;

  let species = 'oak';
  if (biome.id === 'cherry_grove' || biome.id === 'giant_cherry_grove') species = 'cherry';
  else if (biome.id === 'taiga') species = 'spruce';
  else if (biome.id === 'birch_forest') species = 'birch';
  else if (biome.id === 'jungle') species = 'jungle';
  else if (biome.id === 'savanna') species = 'acacia';
  else if (biome.id === 'forest' && hash2i(cellX + 71, cellZ - 19) < 0.30) species = 'birch';

  const r = hash2i(cellX + 5, cellZ + 11);
  const trunk = species === 'jungle'
    ? 8 + Math.floor(r * 5)
    : species === 'spruce'
      ? 6 + Math.floor(r * 3)
      : species === 'cherry'
        ? 5 + Math.floor(r * 3)
        : 4 + Math.floor(r * 3);
  return { h, trunk, species, dir: Math.floor(hash2i(cellX - 23, cellZ + 41) * 4) };
}

function generateChunk(cx, cz) {
  if (currentDimension === 'nether') return generateNetherChunk(cx, cz);
  if (currentDimension === 'sweetie_fox') return generateSweetieFoxChunk(cx, cz);
  const data = new Uint8Array(CHUNK_SIZE * CHUNK_SIZE * WORLD_HEIGHT);
  const baseX = cx * CHUNK_SIZE;
  const baseZ = cz * CHUNK_SIZE;
  let maxIy = 0;

  const setLocal = (lx, wy, lz, id) => {
    const iy = wy - MIN_Y;
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || iy < 0 || iy >= WORLD_HEIGHT) return;
    data[(iy << 8) | (lz << 4) | lx] = id;
    if (id !== B.AIR && iy > maxIy) maxIy = iy;
  };

  const setLocalIfAir = (lx, wy, lz, id) => {
    const iy = wy - MIN_Y;
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || iy < 0 || iy >= WORLD_HEIGHT) return;
    const idx = (iy << 8) | (lz << 4) | lx;
    if (data[idx] === B.AIR) {
      data[idx] = id;
      if (id !== B.AIR && iy > maxIy) maxIy = iy;
    }
  };

  const getLocal = (lx, wy, lz) => {
    const iy = wy - MIN_Y;
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || iy < 0 || iy >= WORLD_HEIGHT) return B.AIR;
    return data[(iy << 8) | (lz << 4) | lx];
  };

  for (let lz = 0; lz < CHUNK_SIZE; lz++) {
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = baseX + lx;
      const wz = baseZ + lz;
      const h = terrainHeight(wx, wz);
      const biome = biomeAt(wx, wz, h);

      let topBlock = B.GRASS;
      let subBlock = B.DIRT;
      if (h <= SEA_LEVEL + 1) {
        topBlock = biome.id === 'swamp' ? B.DIRT : biome.id === 'badlands' ? B.RED_SAND : B.SAND;
        subBlock = topBlock === B.SAND ? B.SAND : B.DIRT;
      } else if (biome.id === 'snowy_peaks') {
        topBlock = hash2i(wx * 5 + 3, wz * 5 - 9) < 0.22 ? B.ICE : B.SNOW;
        subBlock = B.STONE;
      } else if (biome.id === 'stony_peaks') {
        topBlock = h > SEA_LEVEL + 50 ? B.SNOW : B.STONE;
        subBlock = B.STONE;
      } else if (biome.id === 'taiga') {
        topBlock = B.SNOW;
        subBlock = B.DIRT;
      } else if (biome.id === 'desert') {
        topBlock = B.SAND;
        subBlock = B.SAND;
      } else if (biome.id === 'badlands') {
        topBlock = B.RED_SAND;
        subBlock = B.TERRACOTTA;
      }

      /* Выносим 2D-проверки из цикла по Y (вместо ~130 вызовов на колонку — всего 1) */
      const caveMouth = h > SEA_LEVEL + 2 && noise.noise2(wx * 0.032 + 51, wz * 0.032 - 37) > 0.36;
      const nearLavaLakeCol = noise.noise2(wx * 0.038 + 11, wz * 0.038 - 19) > 0.24;
      const isEmeraldBiome = biome.id === 'snowy_peaks' || biome.id === 'stony_peaks' || biome.id === 'cherry_grove';
      const wxc1 = wx * 0.042, wzc1 = wz * 0.042;
      const wxc2 = wxc1 + 31.4, wzc2 = wzc1 + 7.7;
      const wxch = wx * 0.026 - 41, wzch = wz * 0.026 + 23;

      for (let y = MIN_Y; y <= h; y++) {
        let id = y < 0 ? B.DEEPSLATE : B.STONE;
        if (y >= 0 && y < 6 && hash2i(wx * 7 + y * 13, wz * 11 - y * 5) < (6 - y) / 6) {
          id = B.DEEPSLATE;
        }

        if (y === MIN_Y || (y <= MIN_Y + 3 && hash2i(wx * 13 + y, wz * 17 - y) < (MIN_Y + 4 - y) * 0.25)) {
          id = B.BEDROCK;
        } else if (y === h) {
          id = topBlock;
        } else if (y > h - 4) {
          if (biome.id === 'badlands') {
            id = B.TERRACOTTA;
          } else if (topBlock === B.SAND) {
            id = y <= h - 2 ? B.SANDSTONE : B.SAND;
          } else {
            id = subBlock;
          }
        } else if (biome.id === 'badlands' && y > h - 14) {
          id = ((y + 64) % 4 === 0) ? B.SANDSTONE : B.TERRACOTTA;
        } else if (topBlock === B.SAND && y > h - 8) {
          id = B.SANDSTONE;
        }

        /* Оптимизированные 3D-пещеры (short-circuit c2), лавовые озёра и быстрые жилы руд */
        if (y > MIN_Y + 4 && (y < h - 1 || caveMouth) && id !== B.BEDROCK) {
          const spagThresh = y < 10 ? 0.017 : (caveMouth && y >= h - 6 ? 0.022 : 0.013);
          const c1 = noise.noise3(wxc1, y * 0.056, wzc1);
          const c1sq = c1 * c1;
          let isCave = false;
          if (c1sq < spagThresh) {
            const c2 = noise.noise3(wxc2, y * 0.056 + 17.2, wzc2);
            if (c1sq + c2 * c2 < spagThresh) isCave = true;
          }
          let lavaBasin = false;
          if (!isCave && nearLavaLakeCol && y <= -46 && y >= -56) {
            if (noise.noise3(wx * 0.038 + 11, y * 0.09, wz * 0.038 - 19) > 0.34) {
              lavaBasin = true;
              isCave = true;
            }
          }
          if (!isCave && y < SEA_LEVEL - 2) {
            const cheese = noise.noise3(wxch, y * 0.038, wzch);
            if (cheese > (y < 0 ? 0.49 : 0.54)) isCave = true;
          }

          if (isCave) {
            id = (y <= -49 || (lavaBasin && y <= -50)) ? B.LAVA : B.AIR;
          } else if (y < h - 4 && (id === B.STONE || id === B.DEEPSLATE)) {
            /* Быстрая генерация кластерных жил руд через целочисленный 3D-хэш (в 15× быстрее 3D-Перлина) */
            const vx = wx >> 1, vy = y >> 1, vz = wz >> 1;
            const vh = hash2i(vx * 374761 + vy * 668265, vz * 214748 - vy * 127412);
            if (vh < 0.085) {
              const isDeep = y < 0 || id === B.DEEPSLATE;
              const sub = hash2i(wx * 19 + y * 31, wz * 23 - y * 17);
              if (sub < 0.72) {
                const diamondCut = (nearLavaLakeCol && y >= -56 && y <= -44) ? 0.016 : (y < -20 ? 0.007 : 0.004);
                if (isEmeraldBiome && y > -16 && vh < 0.004) {
                  id = isDeep ? B.DEEPSLATE_EMERALD_ORE : B.EMERALD_ORE;
                } else if (y < 14 && vh < diamondCut) {
                  id = isDeep ? B.DEEPSLATE_DIAMOND_ORE : B.DIAMOND_ORE;
                } else if (y < 16 && vh < 0.022) {
                  id = isDeep ? B.DEEPSLATE_REDSTONE_ORE : B.REDSTONE_ORE;
                } else if (y < 32 && vh < 0.030) {
                  id = isDeep ? B.DEEPSLATE_GOLD_ORE : B.GOLD_ORE;
                } else if (y >= -32 && y < 34 && vh < 0.036) {
                  id = isDeep ? B.DEEPSLATE_LAPIS_ORE : B.LAPIS_ORE;
                } else if (y >= -10 && y < 112 && vh < 0.052) {
                  id = isDeep ? B.DEEPSLATE_COPPER_ORE : B.COPPER_ORE;
                } else if (vh < 0.072) {
                  if (y < 52 || y > 110) id = isDeep ? B.DEEPSLATE_IRON_ORE : B.IRON_ORE;
                  else id = isDeep ? B.DEEPSLATE_COAL_ORE : B.COAL_ORE;
                } else if (y > MIN_Y + 6) {
                  id = B.GRAVEL;
                }
              }
            }
          }
        }

        setLocal(lx, y, lz, id);
      }

      /* Редкие небольшие залежи глины на дне водоёмов */
      if (h <= SEA_LEVEL - 1 && hash2i(wx * 3 + 7, wz * 3 - 5) < 0.045) {
        setLocal(lx, h, lz, B.CLAY);
      }

      for (let y = h + 1; y <= SEA_LEVEL; y++) setLocal(lx, y, lz, B.WATER);

      /* Поверхностная флора по биомам */
      if ((biome.id === 'desert' || biome.id === 'badlands') && (topBlock === B.SAND || topBlock === B.RED_SAND) && h > SEA_LEVEL + 1 && h < MAX_Y - 8 && hash2i(wx + 91, wz - 47) < 0.011) {
        const ch = 2 + (hash2i(wx - 13, wz + 29) < 0.45 ? 1 : 0);
        for (let cy = 1; cy <= ch; cy++) setLocalIfAir(lx, h + cy, lz, B.CACTUS);
      } else if ((biome.id === 'cherry_grove' || biome.id === 'giant_cherry_grove') && topBlock === B.GRASS && h > SEA_LEVEL + 1 && h < MAX_Y - 4) {
        const roll = hash2i(wx - 211, wz + 157);
        if (roll < 0.28) setLocalIfAir(lx, h + 1, lz, B.PINK_PETALS);
        else if (roll < 0.34) setLocalIfAir(lx, h + 1, lz, B.TALL_GRASS);
      } else if (topBlock === B.GRASS && h > SEA_LEVEL + 1 && h < MAX_Y - 4) {
        const floraRoll = hash2i(wx - 211, wz + 157);
        const grassChance = biome.id === 'savanna' || biome.id === 'jungle' ? 0.18 : 0.11;
        if (floraRoll < grassChance) {
          setLocalIfAir(lx, h + 1, lz, B.TALL_GRASS);
        } else if (floraRoll < grassChance + 0.018) {
          const patch = noise.noise2(wx * 0.06, wz * 0.06);
          setLocalIfAir(lx, h + 1, lz, patch > 0 ? B.POPPY : B.DANDELION);
        }
      }
    }
  }

  /* Деревья (дуб, берёза, ель, вишня с изогнутым стволом, джунгли, акация) */
  for (let tx = baseX - 4; tx < baseX + CHUNK_SIZE + 4; tx++) {
    for (let tz = baseZ - 4; tz < baseZ + CHUNK_SIZE + 4; tz++) {
      const tree = treeInfoAt(tx, tz);
      if (!tree) continue;

      const logId = tree.species === 'cherry'
        ? B.CHERRY_LOG
        : tree.species === 'spruce'
          ? B.SPRUCE_LOG
          : tree.species === 'birch'
            ? B.BIRCH_LOG
            : B.LOG;
      const leafId = tree.species === 'cherry'
        ? B.CHERRY_LEAVES
        : tree.species === 'spruce'
          ? B.SPRUCE_LEAVES
          : tree.species === 'birch'
            ? B.BIRCH_LEAVES
            : B.LEAVES;

      const baseY = tree.h + 1;
      const putTrunk = (wx, wy, wz) => {
        const lx = wx - baseX;
        const lz = wz - baseZ;
        const cur = getLocal(lx, wy, lz);
        if (cur === B.AIR || cur === B.TALL_GRASS || cur === B.POPPY || cur === B.DANDELION || cur === B.PINK_PETALS) {
          setLocal(lx, wy, lz, logId);
        }
      };

      if (tree.species === 'cherry') {
        /* Вишнёвое дерево: ствол с изгибом и пышная розовая крона со свисающими лепестками */
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        const [bx, bz] = dirs[tree.dir];
        for (let i = 0; i < tree.trunk; i++) {
          const shift = i >= 2 ? 1 : 0;
          const shift2 = i >= tree.trunk - 1 ? 2 : shift;
          putTrunk(tx + bx * shift2, baseY + i, tz + bz * shift2);
        }
        const cxTop = tx + bx * 2;
        const czTop = tz + bz * 2;
        const topY = baseY + tree.trunk;
        for (let dy = -2; dy <= 1; dy++) {
          const r = dy === 1 ? 2 : 3;
          for (let dx = -r; dx <= r; dx++) {
            for (let dz = -r; dz <= r; dz++) {
              if (Math.abs(dx) === r && Math.abs(dz) === r) continue;
              if (dy === -2 && hash2i(cxTop + dx * 13, czTop + dz * 19) < 0.45) continue;
              setLocalIfAir(cxTop + dx - baseX, topY + dy, czTop + dz - baseZ, leafId);
            }
          }
        }
        /* Свисающие веточки сакуры */
        for (let dx = -2; dx <= 2; dx++) {
          for (let dz = -2; dz <= 2; dz++) {
            if (Math.abs(dx) + Math.abs(dz) === 3 && hash2i(cxTop + dx * 29, czTop + dz * 37) < 0.4) {
              setLocalIfAir(cxTop + dx - baseX, topY - 3, czTop + dz - baseZ, leafId);
            }
          }
        }
      } else if (tree.species === 'acacia') {
        /* Акация саванны: наклонный ствол и плоская зонтичная крона */
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        const [bx, bz] = dirs[tree.dir];
        for (let i = 0; i < tree.trunk; i++) {
          const s = i >= 2 ? i - 1 : 0;
          putTrunk(tx + bx * s, baseY + i, tz + bz * s);
        }
        const topX = tx + bx * Math.max(1, tree.trunk - 2);
        const topZ = tz + bz * Math.max(1, tree.trunk - 2);
        const topY = baseY + tree.trunk;
        for (let dy = 0; dy <= 1; dy++) {
          const r = dy === 0 ? 3 : 2;
          for (let dx = -r; dx <= r; dx++) {
            for (let dz = -r; dz <= r; dz++) {
              if (Math.abs(dx) === r && Math.abs(dz) === r) continue;
              setLocalIfAir(topX + dx - baseX, topY + dy, topZ + dz - baseZ, leafId);
            }
          }
        }
      } else if (tree.species === 'spruce') {
        for (let i = 0; i < tree.trunk; i++) putTrunk(tx, baseY + i, tz);
        const topY = baseY + tree.trunk;
        setLocalIfAir(tx - baseX, topY, tz - baseZ, leafId);
        for (let layer = 0; layer < tree.trunk - 1; layer++) {
          const ly = topY - 1 - layer;
          const radius = layer === 0 ? 1 : (layer % 2 === 1 ? 2 : 1 + (layer > 3 ? 1 : 0));
          for (let dx = -radius; dx <= radius; dx++) {
            for (let dz = -radius; dz <= radius; dz++) {
              if (dx === 0 && dz === 0) continue;
              if (Math.abs(dx) === radius && Math.abs(dz) === radius && radius > 1) continue;
              setLocalIfAir(tx + dx - baseX, ly, tz + dz - baseZ, leafId);
            }
          }
        }
      } else {
        /* Дуб, берёза, высокое дерево джунглей */
        for (let i = 0; i < tree.trunk; i++) putTrunk(tx, baseY + i, tz);
        const topY = baseY + tree.trunk - 1;
        const maxR = tree.species === 'jungle' ? 3 : 2;
        for (let dy = -2; dy <= 1; dy++) {
          const radius = dy <= -1 ? maxR : Math.max(1, maxR - 1);
          for (let dx = -radius; dx <= radius; dx++) {
            for (let dz = -radius; dz <= radius; dz++) {
              if (dx === 0 && dz === 0 && dy <= 0) continue;
              if (Math.abs(dx) === radius && Math.abs(dz) === radius && hash2i(tx + dx * 7, tz + dz * 13) < 0.5) continue;
              setLocalIfAir(tx + dx - baseX, topY + dy, tz + dz - baseZ, leafId);
            }
          }
        }
      }
    }
  }

  /* Заброшенные шахты с деревянными крепями, рельсами, паутиной и вагонетками с лутом */
  stampMineshaftsInChunk(baseX, baseZ, setLocal, getLocal);

  /* Подземные сокровищницы (данжи со спавнером монстров и сундуками) */
  stampDungeonsInChunk(baseX, baseZ, setLocal);

  /* Лисий храм в Большой вишнёвой роще (ворота тории, каменные статуи и портал Свити Фокс) */
  stampFoxTempleInChunk(baseX, baseZ, setLocal);

  /* Процедурные деревни в разных биомах (дома, кузница, башня, лавка, колодец, грядки) */
  stampVillagesInChunk(baseX, baseZ, setLocal);

  /* Правки игрока */
  const editMap = edits.get(cx + ',' + cz);
  if (editMap) {
    for (const [idx, id] of editMap) {
      if (idx >= 0 && idx < data.length) {
        data[idx] = id;
        const iy = idx >> 8;
        if (id !== B.AIR && iy > maxIy) maxIy = iy;
      }
    }
  }

  let lightCount = 0;
  const maxByte = Math.min(data.length, (maxIy + 2) << 8);
  for (let i = 0; i < maxByte; i++) {
    if (LIGHT_LEVEL[data[i]] > 0) lightCount++;
  }

  return {
    cx, cz, data, lightCount, maxIy,
    mesh: null, cutoutMesh: null, waterMesh: null,
    emissiveMesh: null, emissiveCutoutMesh: null,
    built: false,
  };
}

/* ------------------------------------------------------------------
   Заброшенные шахты (коридоры, крепи, рельсы, паутина, вагонетки с лутом)
   ------------------------------------------------------------------ */
const MINESHAFT_CELL = 96;
const mineshaftCache = new Map();

function getMineshaftInCell(mcx, mcz) {
  const key = mcx + ',' + mcz;
  if (mineshaftCache.has(key)) return mineshaftCache.get(key);
  if (seed === 888123 && mcx === 0 && mcz === 0) {
    const ms = { mx: 16, my: 18, mz: 16, lenX: 24, lenZ: 24 };
    mineshaftCache.set(key, ms);
    return ms;
  }
  if (hash2i(mcx * 29 + 11, mcz * 43 - 7) > 0.45) {
    mineshaftCache.set(key, null);
    return null;
  }
  const mx = mcx * MINESHAFT_CELL + 24 + Math.floor(hash2i(mcx * 17, mcz * 31) * (MINESHAFT_CELL - 48));
  const mz = mcz * MINESHAFT_CELL + 24 + Math.floor(hash2i(mcx * 53, mcz * 19) * (MINESHAFT_CELL - 48));
  const levels = [-34, -10, 18];
  const my = levels[Math.floor(hash2i(mcx * 71 + 3, mcz * 23 - 5) * levels.length)];
  const lenX = 14 + Math.floor(hash2i(mcx * 11, mcz * 13) * 14);
  const lenZ = 14 + Math.floor(hash2i(mcx * 37, mcz * 41) * 14);
  const ms = { mx, my, mz, lenX, lenZ };
  mineshaftCache.set(key, ms);
  return ms;
}

function stampMineshaftsInChunk(baseX, baseZ, setLocal, getLocal) {
  const mcx0 = Math.floor((baseX + 8) / MINESHAFT_CELL);
  const mcz0 = Math.floor((baseZ + 8) / MINESHAFT_CELL);

  const put = (wx, wy, wz, id) => {
    const lx = wx - baseX;
    const lz = wz - baseZ;
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || wy <= MIN_Y + 1 || wy > MAX_Y - 2) return;
    setLocal(lx, wy, lz, id);
  };
  const isAirAt = (wx, wy, wz) => {
    const lx = wx - baseX;
    const lz = wz - baseZ;
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE) return false;
    return getLocal(lx, wy, lz) === B.AIR;
  };

  for (let dcx = -1; dcx <= 1; dcx++) {
    for (let dcz = -1; dcz <= 1; dcz++) {
      const ms = getMineshaftInCell(mcx0 + dcx, mcz0 + dcz);
      if (!ms) continue;
      if (Math.abs(ms.mx - (baseX + 8)) > ms.lenX + 16 || Math.abs(ms.mz - (baseZ + 8)) > ms.lenZ + 16) continue;

      const { mx, my, mz, lenX, lenZ } = ms;

      const carveCorridor = (x0, z0, dxStep, dzStep, length) => {
        for (let step = -length; step <= length; step++) {
          const cx = x0 + dxStep * step;
          const cz = z0 + dzStep * step;
          if (cx < baseX - 2 || cx > baseX + CHUNK_SIZE + 1 || cz < baseZ - 2 || cz > baseZ + CHUNK_SIZE + 1) continue;
          const surf = terrainHeight(cx, cz);
          if (my >= surf - 6) continue;

          const isSupport = Math.abs(step) % 5 === 0;
          for (let side = -1; side <= 1; side++) {
            const wx = cx + (dxStep === 0 ? side : 0);
            const wz = cz + (dzStep === 0 ? side : 0);

            /* Мостик из досок над провалами */
            if (isAirAt(wx, my - 1, wz)) put(wx, my - 1, wz, B.PLANKS);
            else if (side === 0) put(wx, my - 1, wz, B.PLANKS);

            /* Вырезаем проход 3×3 */
            for (let dy = 0; dy <= 2; dy++) put(wx, my + dy, wz, B.AIR);

            /* Деревянные крепи и факелы каждые 5 блоков */
            if (isSupport) {
              if (side !== 0) {
                put(wx, my, wz, B.OAK_FENCE);
                put(wx, my + 1, wz, B.OAK_FENCE);
              }
              put(wx, my + 2, wz, B.PLANKS);
            } else if (side !== 0 && hash2i(wx * 19 + my, wz * 23 - step) < 0.08) {
              put(wx, my + 2, wz, B.COBWEB);
            }
          }

          /* Рельсы по центру коридора */
          if (hash2i(cx * 7 + my, cz * 13) < 0.82) {
            put(cx, my, cz, B.RAIL);
          }

          /* Факел на крепи */
          if (isSupport && Math.abs(step) % 10 === 5) {
            put(cx, my + 1, cz, B.TORCH);
          }

          /* Вагонетка с сундуком с лутом */
          if (!isSupport && Math.abs(step) > 4 && Math.abs(step) % 13 === 0) {
            put(cx, my, cz, B.MINECART_CHEST);
          }
        }
      };

      carveCorridor(mx, mz, 1, 0, lenX);
      carveCorridor(mx, mz, 0, 1, lenZ);
      /* Боковая ветка */
      carveCorridor(mx + Math.floor(lenX * 0.5), mz, 0, 1, Math.floor(lenZ * 0.6));
      carveCorridor(mx - Math.floor(lenX * 0.5), mz, 0, 1, Math.floor(lenZ * 0.6));
    }
  }
}

/* ------------------------------------------------------------------
   Процедурные деревни в разных биомах с жителями и железными големами
   ------------------------------------------------------------------ */
const VILLAGE_CELL = 112;
const DUNGEON_CELL = 96;
const dungeonCache = new Map();

function getDungeonInCell(dcx, dcz) {
  const key = dcx + ',' + dcz;
  if (dungeonCache.has(key)) return dungeonCache.get(key);
  if (hash2i(dcx * 59 + 13, dcz * 73 - 29) > 0.42) {
    dungeonCache.set(key, null);
    return null;
  }
  const dx = dcx * DUNGEON_CELL + 16 + Math.floor(hash2i(dcx * 17 + 5, dcz * 31 - 7) * (DUNGEON_CELL - 32));
  const dz = dcz * DUNGEON_CELL + 16 + Math.floor(hash2i(dcx * 41 - 3, dcz * 19 + 11) * (DUNGEON_CELL - 32));
  const dy = -28 + Math.floor(hash2i(dcx * 23, dcz * 29) * 58); // y = -28..+29
  const pool = ['zombie', 'skeleton', 'spider'];
  const mobType = pool[Math.floor(hash2i(dcx * 11 + 3, dcz * 13 + 7) * pool.length) % pool.length];
  const d = { key, x: dx, y: dy, z: dz, mobType };
  dungeonCache.set(key, d);
  return d;
}

function stampDungeonsInChunk(baseX, baseZ, setLocal) {
  const dcx0 = Math.floor((baseX + 8) / DUNGEON_CELL);
  const dcz0 = Math.floor((baseZ + 8) / DUNGEON_CELL);
  const put = (wx, wy, wz, id) => {
    const lx = wx - baseX;
    const lz = wz - baseZ;
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || wy <= MIN_Y + 2 || wy >= MAX_Y - 2) return;
    setLocal(lx, wy, lz, id);
  };
  for (let ox = -1; ox <= 1; ox++) {
    for (let oz = -1; oz <= 1; oz++) {
      const dg = getDungeonInCell(dcx0 + ox, dcz0 + oz);
      if (!dg) continue;
      if (dg.x + 5 < baseX || dg.x - 5 > baseX + 15 || dg.z + 5 < baseZ || dg.z - 5 > baseZ + 15) continue;
      for (let rx = -3; rx <= 3; rx++) {
        for (let rz = -3; rz <= 3; rz++) {
          const wall = Math.abs(rx) === 3 || Math.abs(rz) === 3;
          const floorBlock = hash2i((dg.x + rx) * 7, (dg.z + rz) * 11) < 0.55 ? B.MOSSY_COBBLE : B.COBBLE;
          put(dg.x + rx, dg.y - 1, dg.z + rz, floorBlock);
          put(dg.x + rx, dg.y + 4, dg.z + rz, B.COBBLE);
          for (let ry = 0; ry <= 3; ry++) {
            if (wall) put(dg.x + rx, dg.y + ry, dg.z + rz, ry === 0 && hash2i(rx * 13 + dg.x, rz * 17 + dg.z) < 0.35 ? B.MOSSY_COBBLE : B.COBBLE);
            else put(dg.x + rx, dg.y + ry, dg.z + rz, B.AIR);
          }
        }
      }
      put(dg.x, dg.y, dg.z, B.SPAWNER);
      put(dg.x - 2, dg.y, dg.z - 2, B.CHEST);
      put(dg.x + 2, dg.y, dg.z + 2, B.CHEST);
    }
  }
}
const villageCache = new Map();

function getVillageInCell(vcx, vcz) {
  if (!villagesEnabled) return null;
  const key = vcx + ',' + vcz;
  if (villageCache.has(key)) return villageCache.get(key);

  const isHomeCell = vcx === 0 && vcz === 0;
  if (!isHomeCell && hash2i(vcx * 13 + 7, vcz * 17 - 11) > 0.38) {
    villageCache.set(key, null);
    return null;
  }

  let best = null;
  let fallback = null;
  let fallbackSpread = Infinity;
  const attempts = isHomeCell ? 28 : 10;
  for (let i = 0; i < attempts; i++) {
    const ox = isHomeCell
      ? 18 + Math.floor(hash2i(i * 19 + 3, i * 31 + 7) * 76)
      : 22 + Math.floor(hash2i(vcx * 37 + i * 11, vcz * 53 + i * 7) * (VILLAGE_CELL - 44));
    const oz = isHomeCell
      ? 18 + Math.floor(hash2i(i * 41 + 13, i * 23 + 17) * 76)
      : 22 + Math.floor(hash2i(vcx * 71 + i * 5, vcz * 29 + i * 19) * (VILLAGE_CELL - 44));
    const vx = vcx * VILLAGE_CELL + ox;
    const vz = vcz * VILLAGE_CELL + oz;
    const h = terrainHeight(vx, vz);
    if (h <= SEA_LEVEL + 1 || h >= SEA_LEVEL + 42) continue;

    const h1 = terrainHeight(vx + 10, vz);
    const h2 = terrainHeight(vx - 10, vz);
    const h3 = terrainHeight(vx, vz + 10);
    const h4 = terrainHeight(vx, vz - 10);
    const spread = Math.max(h, h1, h2, h3, h4) - Math.min(h, h1, h2, h3, h4);
    const biome = biomeAt(vx, vz, h);
    let style = 'plains';
    if (biome.id === 'desert' || biome.id === 'badlands') style = 'desert';
    else if (biome.id === 'taiga' || biome.id === 'snowy_peaks') style = 'taiga';
    else if (biome.id === 'savanna') style = 'savanna';
    else if (biome.id === 'cherry_grove') style = 'cherry';

    if (isHomeCell && spread < fallbackSpread) {
      fallbackSpread = spread;
      fallback = { key, vx, vz, vh: h, style };
    }
    if (spread > (isHomeCell ? 12 : 8)) continue;

    best = { key, vx, vz, vh: h, style };
    break;
  }

  if (!best && isHomeCell && fallback) best = fallback;
  villageCache.set(key, best);
  return best;
}

function nearestVillageInfo(wx, wz) {
  const vcx = Math.floor(wx / VILLAGE_CELL);
  const vcz = Math.floor(wz / VILLAGE_CELL);
  let best = null;
  let bestD = Infinity;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      const v = getVillageInCell(vcx + dx, vcz + dz);
      if (!v) continue;
      const d = Math.hypot(v.vx - wx, v.vz - wz);
      if (d < bestD) {
        bestD = d;
        best = { v, dist: d };
      }
    }
  }
  return best;
}

function stampVillagesInChunk(baseX, baseZ, setLocal) {
  const vcx = Math.floor((baseX + 8) / VILLAGE_CELL);
  const vcz = Math.floor((baseZ + 8) / VILLAGE_CELL);

  const put = (wx, wy, wz, id) => {
    const lx = wx - baseX;
    const lz = wz - baseZ;
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || wy <= MIN_Y + 1 || wy > MAX_Y - 2) return;
    setLocal(lx, wy, lz, id);
  };

  for (let dcx = -1; dcx <= 1; dcx++) {
    for (let dcz = -1; dcz <= 1; dcz++) {
      const v = getVillageInCell(vcx + dcx, vcz + dcz);
      if (!v) continue;
      if (Math.abs(v.vx - (baseX + 8)) > 40 || Math.abs(v.vz - (baseZ + 8)) > 40) continue;

      const { vx, vz, vh, style } = v;
      const wallId = style === 'desert' ? B.SANDSTONE
        : style === 'savanna' ? B.TERRACOTTA
          : style === 'cherry' ? B.CHERRY_PLANKS
            : B.PLANKS;
      const pillarId = style === 'desert' ? B.TERRACOTTA
        : style === 'taiga' ? B.SPRUCE_LOG
          : style === 'cherry' ? B.CHERRY_LOG
            : B.LOG;
      const roofId = style === 'desert' ? B.SANDSTONE
        : style === 'taiga' ? B.SPRUCE_LOG
          : style === 'savanna' ? B.HAY_BALE
            : style === 'cherry' ? B.CHERRY_LOG
              : B.COBBLE;
      const pathId = style === 'desert' ? B.SANDSTONE : B.GRAVEL;
      const floorId = style === 'cherry' ? B.CHERRY_PLANKS : style === 'desert' ? B.SANDSTONE : B.PLANKS;

      /* Центральная площадь и дорожки */
      for (let dx = -14; dx <= 14; dx++) {
        for (let dz = -14; dz <= 14; dz++) {
          const inPlaza = Math.abs(dx) <= 4 && Math.abs(dz) <= 4;
          const onRoad = (Math.abs(dx) <= 1 && Math.abs(dz) <= 13) || (Math.abs(dz) <= 1 && Math.abs(dx) <= 13);
          if (!inPlaza && !onRoad) continue;
          const wx = vx + dx;
          const wz = vz + dz;
          const py = inPlaza ? vh : terrainHeight(wx, wz);
          if (py <= SEA_LEVEL) continue;
          put(wx, py, wz, (inPlaza && ((dx + dz) & 1) === 0) ? (style === 'desert' ? B.TERRACOTTA : B.COBBLE) : pathId);
          for (let cy = py + 1; cy <= py + 4; cy++) put(wx, cy, wz, B.AIR);
          for (let fy = py - 1; fy >= Math.max(MIN_Y + 4, py - 3); fy--) {
            if (inPlaza) put(wx, fy, wz, B.DIRT);
          }
        }
      }

      /* Колодец в центре площади */
      for (let dx = -1; dx <= 2; dx++) {
        for (let dz = -1; dz <= 2; dz++) {
          const edge = dx === -1 || dx === 2 || dz === -1 || dz === 2;
          const corner = (dx === -1 || dx === 2) && (dz === -1 || dz === 2);
          const wx = vx + dx;
          const wz = vz + dz;
          if (edge) {
            put(wx, vh + 1, wz, style === 'desert' ? B.SANDSTONE : B.COBBLE);
            if (corner) {
              put(wx, vh + 2, wz, B.OAK_FENCE);
              put(wx, vh + 3, wz, B.OAK_FENCE);
            }
          } else {
            put(wx, vh - 2, wz, B.COBBLE);
            put(wx, vh - 1, wz, B.WATER);
            put(wx, vh, wz, B.WATER);
            put(wx, vh + 1, wz, B.AIR);
          }
          put(wx, vh + 4, wz, roofId);
        }
      }

      /* 4 уличных фонаря вокруг площади */
      for (const [lx, lz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) {
        const fx = vx + lx;
        const fz = vz + lz;
        const fh = terrainHeight(fx, fz);
        if (fh <= SEA_LEVEL) continue;
        put(fx, fh + 1, fz, B.OAK_FENCE);
        put(fx, fh + 2, fz, B.OAK_FENCE);
        put(fx, fh + 3, fz, B.OAK_FENCE);
        put(fx, fh + 4, fz, style === 'cherry' ? B.SEA_LANTERN : B.JACK_LANTERN);
      }

      /* Разнообразные здания вокруг площади:
         0: Двухэтажный дом, 1: Кузница с сундуком, 2: Башня-библиотека, 3: Коттедж */
      const buildings = [
        { ox: -11, oz: -10, doorSide: 'south', kind: 'twoStory' },
        { ox: 11,  oz: -10, doorSide: 'south', kind: 'blacksmith' },
        { ox: -11, oz: 10,  doorSide: 'north', kind: 'tower' },
        { ox: 11,  oz: 10,  doorSide: 'north', kind: 'cottage' },
      ];
      for (const bld of buildings) {
        const hx = vx + bld.ox;
        const hz = vz + bld.oz;
        const hh = terrainHeight(hx, hz);
        if (hh <= SEA_LEVEL + 1 || hh >= MAX_Y - 18) continue;

        const wallH = bld.kind === 'tower' ? 7 : bld.kind === 'twoStory' ? 6 : 3;
        const rx = bld.kind === 'tower' ? 2 : 3;
        const rz = bld.kind === 'tower' ? 2 : 3;

        for (let dx = -rx; dx <= rx; dx++) {
          for (let dz = -rz; dz <= rz; dz++) {
            const wx = hx + dx;
            const wz = hz + dz;
            const onWall = Math.abs(dx) === rx || Math.abs(dz) === rz;
            const isCorner = Math.abs(dx) === rx && Math.abs(dz) === rz;
            const isDoor = (bld.doorSide === 'south' && dz === rz && dx === 0) ||
                           (bld.doorSide === 'north' && dz === -rz && dx === 0);
            const isWindow = onWall && !isCorner && !isDoor && (dx === 0 || dz === 0);

            const groundY = terrainHeight(wx, wz);
            for (let fy = Math.min(groundY, hh - 1); fy <= hh; fy++) {
              put(wx, fy, wz, onWall ? B.COBBLE : floorId);
            }

            for (let dy = 1; dy <= wallH; dy++) {
              if (!onWall) {
                if (bld.kind === 'twoStory' && dy === 4) put(wx, hh + dy, wz, floorId);
                else put(wx, hh + dy, wz, B.AIR);
              } else if (isCorner) {
                put(wx, hh + dy, wz, bld.kind === 'tower' ? B.COBBLE : pillarId);
              } else if (isDoor && dy <= 2) {
                put(wx, hh + dy, wz, B.AIR);
              } else if (isWindow && (dy === 2 || dy === 5)) {
                put(wx, hh + dy, wz, B.GLASS);
              } else {
                put(wx, hh + dy, wz, bld.kind === 'blacksmith' || bld.kind === 'tower' ? B.COBBLE : wallId);
              }
            }

            /* Крыша */
            if (bld.kind === 'tower') {
              put(wx, hh + wallH + 1, wz, B.COBBLE);
              if (onWall && ((dx + dz) & 1) === 0) put(wx, hh + wallH + 2, wz, B.COBBLE);
              else put(wx, hh + wallH + 2, wz, B.AIR);
            } else {
              put(wx, hh + wallH + 1, wz, roofId);
              if (Math.abs(dx) <= rx - 1 && Math.abs(dz) <= rz - 1) {
                put(wx, hh + wallH + 2, wz, roofId);
              } else {
                put(wx, hh + wallH + 2, wz, B.AIR);
              }
            }
          }
        }

        /* Интерьер в зависимости от типа здания */
        put(hx, hh + 1, hz, B.TORCH);
        if (bld.kind === 'blacksmith') {
          put(hx - 2, hh + 1, hz - 2, B.GLOWSTONE);
          put(hx - 1, hh + 1, hz - 2, B.IRON_BLOCK);
          put(hx + 2, hh + 1, hz - 2, B.CHEST);
        } else if (bld.kind === 'tower') {
          put(hx - 1, hh + 1, hz - 1, B.BOOKSHELF);
          put(hx - 1, hh + 2, hz - 1, B.BOOKSHELF);
          put(hx + 1, hh + 1, hz - 1, B.CHEST);
          put(hx, hh + wallH + 2, hz, B.SEA_LANTERN);
        } else {
          put(hx - 2, hh + 1, hz - 2, B.CRAFTING_TABLE);
          put(hx + 2, hh + 1, hz - 2, B.BOOKSHELF);
          put(hx + 2, hh + 2, hz - 2, B.BOOKSHELF);
          if (bld.kind === 'twoStory') put(hx, hh + 5, hz, B.TORCH);
        }
      }

      /* Рыночная палатка с цветным тентом */
      const mx0 = vx + 11;
      const mz0 = vz;
      const mh = terrainHeight(mx0, mz0);
      if (mh > SEA_LEVEL + 1 && mh < MAX_Y - 10) {
        const woolA = style === 'cherry' ? B.CHERRY_LEAVES : style === 'desert' ? B.WOOL_YELLOW : B.WOOL_RED;
        const woolB = style === 'desert' ? B.WOOL_BLUE : B.WOOL_YELLOW;
        for (let dx = -2; dx <= 2; dx++) {
          for (let dz = -1; dz <= 1; dz++) {
            const corner = Math.abs(dx) === 2 && Math.abs(dz) === 1;
            if (corner) {
              put(mx0 + dx, mh + 1, mz0 + dz, B.OAK_FENCE);
              put(mx0 + dx, mh + 2, mz0 + dz, B.OAK_FENCE);
            }
            put(mx0 + dx, mh + 3, mz0 + dz, ((dx + dz) & 1) ? woolA : woolB);
          }
        }
        put(mx0, mh + 1, mz0, B.CHEST);
        put(mx0 - 1, mh + 1, mz0, B.HAY_BALE);
      }

      /* Огороженная грядка с пшеницей и снопами сена */
      for (const fzOff of [-12, 12]) {
        const fx0 = vx;
        const fz0 = vz + fzOff;
        const fh = terrainHeight(fx0, fz0);
        if (fh <= SEA_LEVEL + 1 || fh >= MAX_Y - 8) continue;

        for (let dx = -3; dx <= 3; dx++) {
          for (let dz = -2; dz <= 2; dz++) {
            const wx = fx0 + dx;
            const wz = fz0 + dz;
            const border = Math.abs(dx) === 3 || Math.abs(dz) === 2;
            const gate = dx === 0 && ((fzOff < 0 && dz === 2) || (fzOff > 0 && dz === -2));
            put(wx, fh - 1, wz, B.DIRT);
            put(wx, fh + 2, wz, B.AIR);
            if (border) {
              put(wx, fh, wz, pillarId);
              put(wx, fh + 1, wz, gate ? B.AIR : B.OAK_FENCE);
            } else if (dx === 0) {
              put(wx, fh, wz, B.WATER);
              put(wx, fh + 1, wz, B.AIR);
            } else {
              put(wx, fh, wz, B.FARMLAND);
              put(wx, fh + 1, wz, B.WHEAT);
            }
          }
        }
        put(fx0 + 4, fh, fz0, B.HAY_BALE);
        put(fx0 + 4, fh + 1, fz0, B.HAY_BALE);
        put(fx0 + 5, fh, fz0, B.HAY_BALE);
      }
    }
  }
}

function maybePopulateVillage(cx, cz) {
  const baseX = cx * CHUNK_SIZE;
  const baseZ = cz * CHUNK_SIZE;
  const vcx = Math.floor((baseX + 8) / VILLAGE_CELL);
  const vcz = Math.floor((baseZ + 8) / VILLAGE_CELL);
  const v = getVillageInCell(vcx, vcz);
  if (!v || spawnedVillages.has(v.key)) return;
  if (v.vx < baseX || v.vx >= baseX + CHUNK_SIZE || v.vz < baseZ || v.vz >= baseZ + CHUNK_SIZE) return;

  spawnedVillages.add(v.key);
  const offsets = [[-3, 0], [4, 1], [0, -4], [1, 4]];
  for (const [ox, oz] of offsets) {
    const sx = v.vx + ox;
    const sz = v.vz + oz;
    const sy = findSurfaceSpawn(sx, sz) || (v.vh + 1);
    spawnMob('villager', new THREE.Vector3(sx + 0.5, sy, sz + 0.5));
  }
  const gy = findSurfaceSpawn(v.vx - 4, v.vz + 3) || (v.vh + 1);
  spawnMob('iron_golem', new THREE.Vector3(v.vx - 3.5, gy, v.vz + 3.5));
}

function getChunk(cx, cz, create = true) {
  const key = cx + ',' + cz;
  let chunk = chunks.get(key);
  if (!chunk && create) {
    chunk = generateChunk(cx, cz);
    chunks.set(key, chunk);
  }
  return chunk;
}

function getBlock(wx, wy, wz) {
  const iy = wy - MIN_Y;
  if (iy < 0 || iy >= WORLD_HEIGHT) return B.AIR;
  const cx = Math.floor(wx / CHUNK_SIZE);
  const cz = Math.floor(wz / CHUNK_SIZE);
  const chunk = getChunk(cx, cz);
  if (!chunk) return B.AIR;
  const lx = wx - cx * CHUNK_SIZE;
  const lz = wz - cz * CHUNK_SIZE;
  return chunk.data[(iy << 8) | (lz << 4) | lx];
}

/* ------------------------------------------------------------------
   Нижний мир (Незер): пещеры, лавовый океан, крепости с Ифритами и лутом
   ------------------------------------------------------------------ */
const NETHER_LAVA_LEVEL = 31;
const FORTRESS_CELL = 128;
const fortressCache = new Map();

function getFortressInCell(fcx, fcz) {
  const key = fcx + ',' + fcz;
  if (fortressCache.has(key)) return fortressCache.get(key);
  const isHome = fcx === 0 && fcz === 0;
  if (!isHome && hash2i(fcx * 31 + 17, fcz * 47 - 13) > 0.52) {
    fortressCache.set(key, null);
    return null;
  }
  const fx = isHome ? 28 : (fcx * FORTRESS_CELL + 24 + Math.floor(hash2i(fcx * 19, fcz * 29) * (FORTRESS_CELL - 48)));
  const fz = isHome ? 24 : (fcz * FORTRESS_CELL + 24 + Math.floor(hash2i(fcx * 43, fcz * 13) * (FORTRESS_CELL - 48)));
  const fy = 52;
  const f = { key, fx, fy, fz };
  fortressCache.set(key, f);
  return f;
}

function generateNetherChunk(cx, cz) {
  const data = new Uint8Array(CHUNK_SIZE * CHUNK_SIZE * WORLD_HEIGHT);
  const baseX = cx * CHUNK_SIZE;
  const baseZ = cz * CHUNK_SIZE;
  let maxIy = 128 - MIN_Y;

  const setLocal = (lx, wy, lz, id) => {
    const iy = wy - MIN_Y;
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || iy < 0 || iy >= WORLD_HEIGHT) return;
    data[(iy << 8) | (lz << 4) | lx] = id;
    if (id !== B.AIR && iy > maxIy) maxIy = iy;
  };

  for (let lz = 0; lz < CHUNK_SIZE; lz++) {
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = baseX + lx;
      const wz = baseZ + lz;
      const nBiome = noise.fbm2(wx * 0.008 + 90, wz * 0.008 - 40, 3);
      const isSoul = nBiome > 0.25;
      const isBasalt = nBiome < -0.25;

      for (let y = 0; y <= 127; y++) {
        let id = B.NETHERRACK;
        if (y === 0 || y === 127 || (y <= 3 && hash2i(wx * 11 + y, wz * 7 - y) < (4 - y) * 0.3) ||
            (y >= 124 && hash2i(wx * 13 - y, wz * 17 + y) < (y - 123) * 0.3)) {
          id = B.BEDROCK;
        } else {
          const cav = noise.noise3(wx * 0.028, y * 0.042, wz * 0.028);
          const cav2 = noise.noise3(wx * 0.055 + 41, y * 0.065, wz * 0.055 - 19);
          const midOpen = y > 26 && y < 104 ? 0.18 : -0.15;
          if (cav + cav2 * 0.35 + midOpen > 0.06) {
            id = y <= NETHER_LAVA_LEVEL ? B.LAVA : B.AIR;
          } else {
            if (isBasalt) id = B.BASALT;
            else if (isSoul && y >= 28 && y <= 64) id = B.SOUL_SAND;
            else {
              const ore = noise.noise3(wx * 0.11 + 5, y * 0.11, wz * 0.11 - 9);
              if (ore > 0.67) id = B.NETHER_QUARTZ_ORE;
              else if (ore < -0.68) id = B.NETHER_GOLD_ORE;
            }
          }
        }
        setLocal(lx, y, lz, id);
      }

      /* Гроздья светокамня под потолком пещер */
      if (hash2i(wx * 5 + 31, wz * 7 - 19) < 0.022) {
        for (let y = 118; y >= 72; y--) {
          const cur = data[((y - MIN_Y) << 8) | (lz << 4) | lx];
          const below = data[((y - 1 - MIN_Y) << 8) | (lz << 4) | lx];
          if (cur === B.NETHERRACK && below === B.AIR) {
            setLocal(lx, y - 1, lz, B.GLOWSTONE);
            setLocal(lx, y - 2, lz, B.GLOWSTONE);
            break;
          }
        }
      }
    }
  }

  stampNetherFortressesInChunk(baseX, baseZ, setLocal);

  const editMap = edits.get(cx + ',' + cz);
  if (editMap) {
    for (const [idx, id] of editMap) {
      if (idx >= 0 && idx < data.length) {
        data[idx] = id;
        const iy = idx >> 8;
        if (id !== B.AIR && iy > maxIy) maxIy = iy;
      }
    }
  }

  let lightCount = 0;
  const maxByte = Math.min(data.length, (maxIy + 2) << 8);
  for (let i = 0; i < maxByte; i++) {
    if (LIGHT_LEVEL[data[i]] > 0) lightCount++;
  }

  return {
    cx, cz, data, lightCount, maxIy,
    mesh: null, cutoutMesh: null, waterMesh: null,
    emissiveMesh: null, emissiveCutoutMesh: null,
    built: false,
  };
}

function stampNetherFortressesInChunk(baseX, baseZ, setLocal) {
  const fcx0 = Math.floor((baseX + 8) / FORTRESS_CELL);
  const fcz0 = Math.floor((baseZ + 8) / FORTRESS_CELL);
  const put = (wx, wy, wz, id) => {
    const lx = wx - baseX;
    const lz = wz - baseZ;
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || wy < 1 || wy > 125) return;
    setLocal(lx, wy, lz, id);
  };

  for (let dcx = -1; dcx <= 1; dcx++) {
    for (let dcz = -1; dcz <= 1; dcz++) {
      const f = getFortressInCell(fcx0 + dcx, fcz0 + dcz);
      if (!f) continue;
      if (Math.abs(f.fx - (baseX + 8)) > 36 || Math.abs(f.fz - (baseZ + 8)) > 36) continue;

      const { fx, fy, fz } = f;
      /* Перекрестие мостов из незерского кирпича */
      for (let step = -22; step <= 22; step++) {
        for (let w = -2; w <= 2; w++) {
          for (const [wx, wz] of [[fx + step, fz + w], [fx + w, fz + step]]) {
            put(wx, fy, wz, B.NETHER_BRICKS);
            for (let dy = 1; dy <= 5; dy++) put(wx, fy + dy, wz, B.AIR);
            if (Math.abs(w) === 2 && Math.abs(step) > 2) {
              put(wx, fy + 1, wz, (Math.abs(step) & 1) === 0 ? B.NETHER_BRICKS : B.OAK_FENCE);
            }
          }
        }
        /* Опорные колонны вниз в лаву каждые 10 блоков */
        if (Math.abs(step) % 10 === 0 && step !== 0) {
          for (const [px, pz] of [[fx + step, fz - 2], [fx + step, fz + 2], [fx - 2, fz + step], [fx + 2, fz + step]]) {
            for (let py = 24; py < fy; py++) put(px, py, pz, B.NETHER_BRICKS);
          }
        }
      }

      /* Центральная площадка Ифритов с сундуками лута и огнями */
      for (let dx = -5; dx <= 5; dx++) {
        for (let dz = -5; dz <= 5; dz++) {
          const wx = fx + dx;
          const wz = fz + dz;
          put(wx, fy, wz, B.NETHER_BRICKS);
          for (let dy = 1; dy <= 6; dy++) put(wx, fy + dy, wz, B.AIR);
          if ((Math.abs(dx) === 5 || Math.abs(dz) === 5) && Math.abs(dx) > 2 && Math.abs(dz) > 2) {
            put(wx, fy + 1, wz, B.NETHER_BRICKS);
            put(wx, fy + 2, wz, B.NETHER_BRICKS);
          }
        }
      }
      /* Центральный спавнер ифритов на постаменте + сундуки лута */
      put(fx, fy + 1, fz, B.NETHER_BRICKS);
      put(fx, fy + 2, fz, B.SPAWNER);
      put(fx + 4, fy + 1, fz + 4, B.CHEST);
      put(fx - 4, fy + 1, fz - 4, B.CHEST);
      put(fx + 4, fy + 2, fz - 4, B.TORCH);
      put(fx - 4, fy + 2, fz + 4, B.TORCH);

      /* 2 классических балкона со спавнерами ифритов на концах мостов крепости */
      for (const [bx, bz] of [[fx + 22, fz], [fx, fz - 22]]) {
        for (let dx = -2; dx <= 2; dx++) {
          for (let dz = -2; dz <= 2; dz++) {
            const wx = bx + dx;
            const wz = bz + dz;
            const edge = Math.abs(dx) === 2 || Math.abs(dz) === 2;
            put(wx, fy, wz, B.NETHER_BRICKS);
            put(wx, fy + 1, wz, edge ? B.OAK_FENCE : B.NETHER_BRICKS);
            for (let dy = 2; dy <= 6; dy++) put(wx, fy + dy, wz, B.AIR);
          }
        }
        put(bx, fy + 2, bz, B.SPAWNER);
        /* Вход на балкон со стороны моста */
        if (bx !== fx) put(bx - 2, fy + 1, bz, B.AIR);
        else put(bx, fy + 1, bz + 2, B.AIR);
      }
    }
  }
}

function maybePopulateFortress(cx, cz) {
  const baseX = cx * CHUNK_SIZE;
  const baseZ = cz * CHUNK_SIZE;
  const fcx = Math.floor((baseX + 8) / FORTRESS_CELL);
  const fcz = Math.floor((baseZ + 8) / FORTRESS_CELL);
  const f = getFortressInCell(fcx, fcz);
  if (!f || spawnedFortresses.has(f.key)) return;
  if (f.fx < baseX || f.fx >= baseX + CHUNK_SIZE || f.fz < baseZ || f.fz >= baseZ + CHUNK_SIZE) return;

  spawnedFortresses.add(f.key);
  for (const [ox, oz] of [[-3, 0], [3, 0], [0, 3]]) {
    const b = spawnMob('blaze', new THREE.Vector3(f.fx + ox + 0.5, f.fy + 1.5, f.fz + oz + 0.5));
    if (b) b.persistent = true;
  }
  const zp = spawnMob('zombified_piglin', new THREE.Vector3(f.fx - 2.5, f.fy + 1, f.fz - 2.5));
  if (zp) zp.persistent = true;
}

/* ------------------------------------------------------------------
   3D-картины со Свити Фокс (9 вариантов из assets/paintings/sf_1..9.jpg)
   ------------------------------------------------------------------ */
const PAINTING_COUNT = 9;
/* Целые размеры в блоках (ширина × высота) под пропорции каждой из 9 картин без обрезки */
const PAINTING_SIZES = [
  { w: 2, h: 3 }, // sf_1 (325×453)
  { w: 2, h: 2 }, // sf_2 (553×555)
  { w: 2, h: 2 }, // sf_3 (526×478)
  { w: 2, h: 4 }, // sf_4 (415×739)
  { w: 2, h: 2 }, // sf_5 (552×553)
  { w: 2, h: 3 }, // sf_6 (329×444)
  { w: 2, h: 4 }, // sf_7 (551×1024)
  { w: 2, h: 4 }, // sf_8 (551×1024)
  { w: 3, h: 4 }, // sf_9 (580×770)
];
const paintingMaterials = new Map();

function getPaintingMaterial(variantIdx) {
  const idx = ((variantIdx % PAINTING_COUNT) + PAINTING_COUNT) % PAINTING_COUNT;
  if (paintingMaterials.has(idx)) return paintingMaterials.get(idx);

  /* Power-of-two 512×512 CanvasTexture без обрезки (полное изображение 100%) */
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2b1822';
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;

  const dataUrl = (typeof SWEETIE_PAINTINGS_DATA !== 'undefined' && SWEETIE_PAINTINGS_DATA[idx])
    ? SWEETIE_PAINTINGS_DATA[idx]
    : `assets/paintings/sf_${idx + 1}.jpg`;

  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.onload = () => {
      const iw = img.naturalWidth || img.width || 512;
      const ih = img.naturalHeight || img.height || 512;
      ctx.clearRect(0, 0, 512, 512);
      ctx.drawImage(img, 0, 0, iw, ih, 0, 0, 512, 512);
      tex.needsUpdate = true;
    };
    img.src = dataUrl;
  }

  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
  paintingMaterials.set(idx, mat);
  return mat;
}

function computePaintingBackingBlocks(x, y, z, facing, w, h) {
  const blocks = [];
  const y0 = Math.round(y - h * 0.5);
  if (facing === 'south' || facing === 'north') {
    const x0 = Math.round(x - w * 0.5);
    const bz = facing === 'south' ? Math.floor(z - 0.1) : Math.floor(z + 0.1);
    for (let dx = 0; dx < w; dx++) {
      for (let dy = 0; dy < h; dy++) blocks.push([x0 + dx, y0 + dy, bz]);
    }
  } else {
    const z0 = Math.round(z - w * 0.5);
    const bx = facing === 'east' ? Math.floor(x - 0.1) : Math.floor(x + 0.1);
    for (let dz = 0; dz < w; dz++) {
      for (let dy = 0; dy < h; dy++) blocks.push([bx, y0 + dy, z0 + dz]);
    }
  }
  return blocks;
}

function spawnPainting(x, y, z, facing, variantIdx, wOpt = null, hOpt = null, savedRecord = null) {
  if (!scene) return null;
  const idx = ((variantIdx % PAINTING_COUNT) + PAINTING_COUNT) % PAINTING_COUNT;
  const sz = PAINTING_SIZES[idx] || { w: 2, h: 2 };
  const w = Math.max(1, Math.round(wOpt || sz.w));
  const h = Math.max(1, Math.round(hOpt || sz.h));

  const group = new THREE.Group();
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, 0.07),
    new THREE.MeshLambertMaterial({ color: 0xc9962c })
  );
  const canvasMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(Math.max(0.4, w - 0.14), Math.max(0.4, h - 0.14)),
    getPaintingMaterial(idx)
  );
  canvasMesh.position.z = 0.045;
  group.add(frame, canvasMesh);
  group.position.set(x, y, z);
  if (facing === 'south') group.rotation.y = 0;
  else if (facing === 'north') group.rotation.y = Math.PI;
  else if (facing === 'east') group.rotation.y = Math.PI / 2;
  else if (facing === 'west') group.rotation.y = -Math.PI / 2;

  group.userData = {
    facing,
    variant: idx,
    w,
    h,
    backingBlocks: computePaintingBackingBlocks(x, y, z, facing, w, h),
    savedRecord,
  };
  scene.add(group);
  paintings.push(group);
  return group;
}

function restorePlacedPaintingsForDim(dim) {
  const list = placedPaintingsByDim[dim];
  if (!Array.isArray(list)) return;
  for (const p of list) {
    if (!p) continue;
    spawnPainting(p.x, p.y, p.z, p.facing, p.variant, p.w, p.h, p);
  }
}

function clearPaintings() {
  for (const g of paintings) {
    scene.remove(g);
    g.traverse((ch) => {
      if (ch.geometry) ch.geometry.dispose();
    });
  }
  paintings.length = 0;
  paintedStructures.clear();
}

/* ------------------------------------------------------------------
   Лисий храм в Большой вишнёвой роще (ворота тории, каменные статуи, портал Свити Фокс)
   ------------------------------------------------------------------ */
function getFoxTemplePos() {
  if (!Number.isFinite(seed)) return { x: 240, y: 72, z: 240 };
  if (seed === 250777) {
    const x = 0, z = -34;
    return { x, y: Math.max(SEA_LEVEL + 4, terrainHeight(x, z)), z };
  }
  const ang = hash2i((seed ^ 0x4f3a) & 0xffff, (seed >>> 5) & 0xffff) * Math.PI * 2;
  const dist = 230 + hash2i((seed >>> 3) & 0xffff, (seed ^ 0x19b) & 0xffff) * 140;
  const x = Math.round(Math.cos(ang) * dist);
  const z = Math.round(Math.sin(ang) * dist);
  const y = Math.max(SEA_LEVEL + 4, terrainHeight(x, z));
  return { x, y, z };
}

function stampFoxTempleInChunk(baseX, baseZ, setLocal) {
  const ft = getFoxTemplePos();
  if (Math.abs(ft.x - (baseX + 8)) > 64 || Math.abs(ft.z - (baseZ + 8)) > 68) return;
  const put = (wx, wy, wz, id) => {
    const lx = wx - baseX;
    const lz = wz - baseZ;
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || wy <= MIN_Y + 1 || wy > MAX_Y - 2) return;
    setLocal(lx, wy, lz, id);
  };

  const { x: fx, y: fy, z: fz } = ft;

  /* Хелпер: японские ворота Тории (стиль Мёдзин: каменные базы камэбара,
     высокие алые столбы хасира, выступающая балка нуки, золотая табличка гакудзука,
     изогнутая тёмная крыша касаги с загнутыми вверх концами и подвесные фонари) */
  const buildToriiGate = (cx, baseY, cz, halfSpan = 3, height = 7) => {
    const topY = baseY + height;
    const nukiY = topY - 2;
    /* Расчистка воздуха под и вокруг ворот */
    for (let dx = -halfSpan - 4; dx <= halfSpan + 4; dx++) {
      for (let dy = 1; dy <= height + 4; dy++) {
        put(cx + dx, baseY + dy, cz, B.AIR);
      }
    }
    /* Каменные основания (камэбара) и фундамент столбов */
    for (const side of [-1, 1]) {
      const px = cx + side * halfSpan;
      const gP = terrainHeight(px, cz);
      for (let y = Math.min(gP, baseY - 2); y <= baseY; y++) {
        put(px, y, cz, B.STONE_BRICKS);
      }
      put(px, baseY + 1, cz, B.OBSIDIAN);
      put(px, baseY + 1, cz - 1, B.DEEPSLATE);
      put(px, baseY + 1, cz + 1, B.DEEPSLATE);
      /* Алые колонны (хасира) */
      for (let dy = 2; dy <= height; dy++) {
        put(px, baseY + dy, cz, B.TORII_WOOD);
      }
      /* Боковые укосины под перекладиной */
      put(px - side, nukiY - 1, cz, B.TORII_WOOD);
    }
    /* Нижняя перекладина (нуки) с выступами и золотыми торцами */
    for (let dx = -halfSpan - 2; dx <= halfSpan + 2; dx++) {
      put(cx + dx, nukiY, cz, B.TORII_WOOD);
    }
    put(cx - halfSpan - 2, nukiY, cz, B.GOLD_BLOCK);
    put(cx + halfSpan + 2, nukiY, cz, B.GOLD_BLOCK);

    /* Центральная табличка (гакудзука) между нуки и симаки */
    put(cx, nukiY + 1, cz, B.GOLD_BLOCK);
    put(cx - 1, nukiY + 1, cz, B.OBSIDIAN);
    put(cx + 1, nukiY + 1, cz, B.OBSIDIAN);

    /* Верхняя алая балка (симаки) */
    for (let dx = -halfSpan - 2; dx <= halfSpan + 2; dx++) {
      put(cx + dx, topY, cz, B.TORII_WOOD);
    }
    put(cx - halfSpan - 3, topY + 1, cz, B.TORII_WOOD);
    put(cx + halfSpan + 3, topY + 1, cz, B.TORII_WOOD);

    /* Изогнутая тёмная крыша касаги с загнутыми вверх крыльями */
    for (let dx = -halfSpan - 2; dx <= halfSpan + 2; dx++) {
      put(cx + dx, topY + 1, cz, B.OBSIDIAN);
      put(cx + dx, topY + 1, cz - 1, B.DEEPSLATE);
      put(cx + dx, topY + 1, cz + 1, B.DEEPSLATE);
    }
    for (const side of [-1, 1]) {
      put(cx + side * (halfSpan + 3), topY + 2, cz, B.OBSIDIAN);
      put(cx + side * (halfSpan + 4), topY + 2, cz, B.GOLD_BLOCK);
      put(cx + side * (halfSpan + 3), topY + 2, cz - 1, B.DEEPSLATE);
      put(cx + side * (halfSpan + 3), topY + 2, cz + 1, B.DEEPSLATE);
    }
    /* Подвесные фонари под нуки */
    put(cx - halfSpan + 1, nukiY - 1, cz, B.SEA_LANTERN);
    put(cx + halfSpan - 1, nukiY - 1, cz, B.SEA_LANTERN);
  };

  /* Каменный японский фонарь (торо) вдоль дороги */
  const buildStoneLantern = (lx, baseY, lz) => {
    const gL = terrainHeight(lx, lz);
    for (let y = Math.min(gL, baseY - 1); y <= baseY; y++) put(lx, y, lz, B.STONE_BRICKS);
    put(lx, baseY + 1, lz, B.STONE_BRICKS);
    put(lx, baseY + 2, lz, B.OAK_FENCE);
    put(lx, baseY + 3, lz, B.SEA_LANTERN);
    put(lx, baseY + 4, lz, B.DEEPSLATE);
  };

  /* Торжественная дорога (сандо) с чередой ворот Тории, каменных лис и фонарей */
  for (let dz = 11; dz <= 48; dz++) {
    const wz = fz + dz;
    const py = Math.max(SEA_LEVEL + 1, terrainHeight(fx, wz));
    for (let dx = -3; dx <= 3; dx++) {
      const wx = fx + dx;
      const gY = terrainHeight(wx, wz);
      for (let y = Math.min(gY, py - 1); y < py; y++) put(wx, y, wz, B.DIRT);
      if (Math.abs(dx) === 3) {
        put(wx, py, wz, B.STONE_BRICKS);
      } else if (dx === 0 && (dz & 1) === 0) {
        put(wx, py, wz, B.STONE_BRICKS);
      } else {
        put(wx, py, wz, Math.abs(dx) === 2 ? B.COBBLE : B.GRAVEL);
      }
      for (let dy = 1; dy <= 10; dy++) put(wx, py + dy, wz, B.AIR);
    }
    if (dz === 15 || dz === 25 || dz === 35 || dz === 45) {
      buildToriiGate(fx, py, wz, 3, dz === 45 ? 8 : 7);
    }
    if (dz === 12 || dz === 20 || dz === 30 || dz === 40) {
      /* Каменные статуи лис на резных постаментах */
      for (const side of [-1, 1]) {
        const sx = fx + side * 4;
        const gS = terrainHeight(sx, wz);
        for (let y = Math.min(gS, py - 1); y <= py; y++) put(sx, y, wz, B.STONE_BRICKS);
        put(sx, py + 1, wz, B.DEEPSLATE);
        put(sx, py + 2, wz, B.STONE_FOX_STATUE);
      }
    }
    if (dz === 18 || dz === 28 || dz === 38) {
      buildStoneLantern(fx - 4, py, wz);
      buildStoneLantern(fx + 4, py, wz);
    }
  }

  /* Приподнятая каменная терраса и веранда (энгава) вокруг Лисьего храма (19×19) */
  for (let dx = -9; dx <= 9; dx++) {
    for (let dz = -9; dz <= 10; dz++) {
      const wx = fx + dx;
      const wz = fz + dz;
      const inMain = Math.abs(dx) <= 7 && Math.abs(dz) <= 7;
      const isVerandaEdge = Math.abs(dx) === 9 || dz === -9 || dz === 9;
      const isPorch = dz === 10 && Math.abs(dx) <= 4;
      if (dz === 10 && !isPorch) continue;

      const gY = terrainHeight(wx, wz);
      for (let y = Math.min(gY, fy - 2); y < fy; y++) {
        put(wx, y, wz, (Math.abs(dx) >= 8 || Math.abs(dz) >= 8) ? B.STONE_BRICKS : B.DEEPSLATE);
      }
      if (!inMain) {
        const isStairGap = dz >= 8 && Math.abs(dx) <= 2;
        if (dz === 10) {
          put(wx, fy, wz, Math.abs(dx) === 4 ? B.DEEPSLATE : B.STONE_BRICKS);
        } else {
          put(wx, fy, wz, isStairGap ? B.STONE_BRICKS : B.CHERRY_PLANKS);
        }
        for (let dy = 1; dy <= 10; dy++) put(wx, fy + dy, wz, B.AIR);
        /* Перила веранды и угловые колонны */
        if (dz !== 10 && isVerandaEdge && !isStairGap) {
          if (Math.abs(dx) === 9 && (dz === -9 || dz === 9)) {
            for (let dy = 1; dy <= 6; dy++) put(wx, fy + dy, wz, B.TORII_WOOD);
            put(wx, fy + 1, wz, B.OBSIDIAN);
          } else if (Math.abs(dx) === 3 && dz === 9) {
            for (let dy = 1; dy <= 6; dy++) put(wx, fy + dy, wz, B.TORII_WOOD);
          } else {
            put(wx, fy + 1, wz, B.OAK_FENCE);
          }
        }
      }
    }
  }
  /* Широкая каменная лестница-подъём с дороги прямо на террасу Лисьего храма */
  for (let step = 1; step <= 8; step++) {
    const sy = fy - step;
    const wz = fz + 10 + step;
    const roadY = Math.max(SEA_LEVEL + 1, terrainHeight(fx, wz));
    if (sy < roadY) break;
    for (let dx = -3; dx <= 3; dx++) {
      const wx = fx + dx;
      const gY = terrainHeight(wx, wz);
      const isRail = Math.abs(dx) === 3;
      for (let y = Math.min(gY, sy - 1); y <= sy; y++) {
        put(wx, y, wz, isRail ? B.DEEPSLATE : B.STONE_BRICKS);
      }
      if (isRail) put(wx, sy + 1, wz, B.DEEPSLATE);
      for (let cy = sy + (isRail ? 2 : 1); cy <= fy + 8; cy++) {
        put(wx, cy, wz, B.AIR);
      }
    }
  }
  /* Фонари крыльца и две стражи-лисы у входа */
  put(fx - 3, fy + 4, fz + 9, B.SEA_LANTERN);
  put(fx + 3, fy + 4, fz + 9, B.SEA_LANTERN);
  put(fx - 4, fy + 1, fz + 10, B.STONE_FOX_STATUE);
  put(fx + 4, fy + 1, fz + 10, B.STONE_FOX_STATUE);
  /* Золотой колокол (судзу) над входом */
  put(fx, fy + 5, fz + 8, B.GOLD_BLOCK);

  /* Основной зал Лисьего храма (15×15: стены на ±7 сохранены для картин Свити Фокс) */
  for (let dx = -7; dx <= 7; dx++) {
    for (let dz = -7; dz <= 7; dz++) {
      const wx = fx + dx;
      const wz = fz + dz;
      const wall = Math.abs(dx) === 7 || Math.abs(dz) === 7;
      const corner = Math.abs(dx) === 7 && Math.abs(dz) === 7;
      const entrance = dz === 7 && Math.abs(dx) <= 1;
      const isPillar = wall && !corner && !entrance && (dx === 0 || dz === 0);

      /* Нарядный пол с красной ковровой дорожкой к порталу */
      let floorBlock = ((dx + dz) & 1) ? B.CHERRY_PLANKS : B.FOX_PLANKS;
      if (wall) floorBlock = B.STONE_BRICKS;
      else if (Math.abs(dx) <= 1 && dz >= 1 && dz <= 6) floorBlock = B.WOOL_RED;
      else if (Math.abs(dx) === 2 && dz >= 1 && dz <= 6) floorBlock = B.GOLD_BLOCK;
      put(wx, fy, wz, floorBlock);

      for (let dy = 1; dy <= 7; dy++) {
        if (!wall) {
          put(wx, fy + dy, wz, B.AIR);
        } else if (corner) {
          put(wx, fy + dy, wz, dy === 1 ? B.OBSIDIAN : B.TORII_WOOD);
        } else if (entrance && dy <= 4) {
          put(wx, fy + dy, wz, B.AIR);
        } else if (entrance && dy === 5) {
          put(wx, fy + dy, wz, B.GOLD_BLOCK);
        } else if (dy === 1) {
          put(wx, fy + dy, wz, B.DEEPSLATE);
        } else if (dy === 6 || dy === 7) {
          put(wx, fy + dy, wz, B.TORII_WOOD);
        } else if (isPillar) {
          put(wx, fy + dy, wz, B.TORII_WOOD);
        } else if (dy === 5 && !entrance && ((dx + dz) & 1) === 0) {
          put(wx, fy + dy, wz, B.GLASS);
        } else {
          put(wx, fy + dy, wz, B.CHERRY_PLANKS);
        }
      }
    }
  }

  /* Ярус 1 крыши Иримоя: широкий вынос (21×21) с тёмной черепицей и загнутыми вверх углами */
  for (let dx = -10; dx <= 10; dx++) {
    for (let dz = -10; dz <= 10; dz++) {
      const adx = Math.abs(dx), adz = Math.abs(dz);
      const wx = fx + dx, wz = fz + dz;
      const onRim = adx === 10 || adz === 10;
      const isOuterCorner = adx >= 9 && adz >= 9;
      if (onRim) {
        if (isOuterCorner) {
          put(wx, fy + 8, wz, B.OBSIDIAN);
          if (adx === 10 && adz === 10) put(wx, fy + 9, wz, B.GOLD_BLOCK);
        } else {
          put(wx, fy + 7, wz, B.OBSIDIAN);
        }
      } else if (adx === 9 || adz === 9) {
        put(wx, fy + 7, wz, B.TORII_WOOD);
        put(wx, fy + 8, wz, B.DEEPSLATE);
      } else if (adx === 8 || adz === 8) {
        put(wx, fy + 8, wz, B.OBSIDIAN);
      } else if (adx >= 6 || adz >= 6) {
        put(wx, fy + 8, wz, B.TORII_WOOD);
        put(wx, fy + 9, wz, B.DEEPSLATE);
      } else {
        /* Потолок главного зала */
        put(wx, fy + 8, wz, B.CHERRY_PLANKS);
      }
    }
  }

  /* Ярус 2 (световая галерея пагоды 11×11) */
  for (let dx = -5; dx <= 5; dx++) {
    for (let dz = -5; dz <= 5; dz++) {
      const adx = Math.abs(dx), adz = Math.abs(dz);
      const wx = fx + dx, wz = fz + dz;
      const wall2 = adx === 5 || adz === 5;
      const corner2 = adx === 5 && adz === 5;
      for (let dy = 9; dy <= 11; dy++) {
        if (!wall2) put(wx, fy + dy, wz, B.AIR);
        else if (corner2) put(wx, fy + dy, wz, B.TORII_WOOD);
        else if (dy === 10 && (adx <= 3 && adz <= 3 || adx === 0 || adz === 0)) put(wx, fy + dy, wz, B.GLASS);
        else put(wx, fy + dy, wz, dy === 11 ? B.TORII_WOOD : B.CHERRY_PLANKS);
      }
    }
  }
  put(fx, fy + 10, fz, B.SEA_LANTERN);

  /* Ярус 2 крыши пагоды (15×15 с загнутыми углами и золотым коньком) */
  for (let dx = -7; dx <= 7; dx++) {
    for (let dz = -7; dz <= 7; dz++) {
      const adx = Math.abs(dx), adz = Math.abs(dz);
      const wx = fx + dx, wz = fz + dz;
      if (adx === 7 || adz === 7) {
        if (adx >= 6 && adz >= 6) {
          put(wx, fy + 12, wz, B.OBSIDIAN);
          if (adx === 7 && adz === 7) put(wx, fy + 13, wz, B.GOLD_BLOCK);
        } else {
          put(wx, fy + 11, wz, B.OBSIDIAN);
        }
      } else if (adx >= 5 || adz >= 5) {
        put(wx, fy + 12, wz, B.DEEPSLATE);
      } else if (adx >= 3 || adz >= 3) {
        put(wx, fy + 13, wz, B.OBSIDIAN);
      } else if (adx >= 1 || adz >= 1) {
        put(wx, fy + 14, wz, B.TORII_WOOD);
      }
    }
  }
  /* Золотой конёк и шпиль сорин */
  for (let dx = -4; dx <= 4; dx++) put(fx + dx, fy + 14, fz, B.GOLD_BLOCK);
  put(fx - 4, fy + 15, fz, B.GOLD_BLOCK);
  put(fx + 4, fy + 15, fz, B.GOLD_BLOCK);
  put(fx, fy + 15, fz, B.GOLD_BLOCK);
  put(fx, fy + 16, fz, B.GOLD_BLOCK);
  put(fx, fy + 17, fz, B.SEA_LANTERN);

  /* Внутреннее освещение, сундук подношений и декоративные колонны */
  for (const [lx, lz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) {
    put(fx + lx, fy + 1, fz + lz, B.TORII_WOOD);
    put(fx + lx, fy + 6, fz + lz, B.SEA_LANTERN);
  }
  put(fx, fy + 1, fz + 5, B.CHEST);

  /* Рамка портала в измерение Свити Фокс в центре (неактивированная) */
  for (let dx = -2; dx <= 2; dx++) {
    put(fx + dx, fy + 1, fz, B.TORII_WOOD);
    put(fx + dx, fy + 5, fz, B.GOLD_BLOCK);
  }
  put(fx - 3, fy + 5, fz, B.TORII_WOOD);
  put(fx + 3, fy + 5, fz, B.TORII_WOOD);
  put(fx - 3, fy + 6, fz, B.OBSIDIAN);
  put(fx + 3, fy + 6, fz, B.OBSIDIAN);
  for (let dx = -2; dx <= 2; dx++) put(fx + dx, fy + 6, fz, B.OBSIDIAN);
  for (let dy = 2; dy <= 4; dy++) {
    put(fx - 2, fy + dy, fz, B.TORII_WOOD);
    put(fx + 2, fy + dy, fz, B.TORII_WOOD);
    for (let dx = -1; dx <= 1; dx++) put(fx + dx, fy + dy, fz, B.AIR);
  }

  /* 4 постамента по бокам портала для 4 Золотых статуй лис */
  for (const [px, pz] of [[-4, -1], [4, -1], [-4, 1], [4, 1]]) {
    put(fx + px, fy + 1, fz + pz, B.GOLD_BLOCK);
  }
}

function maybePopulateFoxTemple(cx, cz) {
  const ft = getFoxTemplePos();
  const baseX = cx * CHUNK_SIZE;
  const baseZ = cz * CHUNK_SIZE;
  if (ft.x < baseX || ft.x >= baseX + CHUNK_SIZE || ft.z < baseZ || ft.z >= baseZ + CHUNK_SIZE) return;
  const key = `fox_temple_${ft.x}_${ft.z}`;
  if (paintedStructures.has(key)) return;
  paintedStructures.add(key);

  /* Развешиваем случайные разные картины Свити Фокс на внутренних стенах храма (стены на ±7 -> поверхности -6.0 и +7.0) */
  const order = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5);
  spawnPainting(ft.x - 3, ft.y + 3.2, ft.z - 5.95, 'south', order[0]);
  spawnPainting(ft.x + 3, ft.y + 3.2, ft.z - 5.95, 'south', order[1]);
  spawnPainting(ft.x - 5.95, ft.y + 3.2, ft.z - 2, 'east', order[2]);
  spawnPainting(ft.x - 5.95, ft.y + 3.2, ft.z + 2, 'east', order[3]);
  spawnPainting(ft.x + 6.95, ft.y + 3.2, ft.z - 2, 'west', order[4]);
  spawnPainting(ft.x + 6.95, ft.y + 3.2, ft.z + 2, 'west', order[5]);
}

/* ------------------------------------------------------------------
   Измерение Свити Фокс: оранжевый мир лис, деревни фурри и Храм Босса
   ------------------------------------------------------------------ */
function sweetieTerrainHeight(x, z) {
  const h = SEA_LEVEL + 4 + noise.fbm2(x * 0.008 + 77, z * 0.008 - 33, 4) * 14 + noise.fbm2(x * 0.024, z * 0.024, 3) * 3.5;
  return clamp(Math.floor(h), SEA_LEVEL + 1, SEA_LEVEL + 32);
}

function getSweetieBossTemplePos() {
  return { x: 88, y: sweetieTerrainHeight(88, 0), z: 0 };
}

function generateSweetieFoxChunk(cx, cz) {
  const data = new Uint8Array(CHUNK_SIZE * CHUNK_SIZE * WORLD_HEIGHT);
  const baseX = cx * CHUNK_SIZE;
  const baseZ = cz * CHUNK_SIZE;
  let maxIy = 0;

  const setLocal = (lx, wy, lz, id) => {
    const iy = wy - MIN_Y;
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || iy < 0 || iy >= WORLD_HEIGHT) return;
    data[(iy << 8) | (lz << 4) | lx] = id;
    if (id !== B.AIR && iy > maxIy) maxIy = iy;
  };
  const setLocalIfAir = (lx, wy, lz, id) => {
    const iy = wy - MIN_Y;
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || iy < 0 || iy >= WORLD_HEIGHT) return;
    const idx = (iy << 8) | (lz << 4) | lx;
    if (data[idx] === B.AIR) {
      data[idx] = id;
      if (id !== B.AIR && iy > maxIy) maxIy = iy;
    }
  };

  for (let lz = 0; lz < CHUNK_SIZE; lz++) {
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = baseX + lx;
      const wz = baseZ + lz;
      const h = sweetieTerrainHeight(wx, wz);
      for (let y = MIN_Y; y <= h; y++) {
        let id = B.FOX_STONE_BLOCK;
        if (y === MIN_Y) id = B.BEDROCK;
        else if (y === h) id = B.FOX_GRASS;
        else if (y > h - 4) id = B.DIRT;
        else if (y < h - 5 && noise.noise3(wx * 0.12, y * 0.12, wz * 0.12) > 0.65) id = B.GOLD_ORE;
        setLocal(lx, y, lz, id);
      }
      const r = hash2i(wx * 13 + 7, wz * 17 - 3);
      if (r < 0.16) setLocalIfAir(lx, h + 1, lz, B.PINK_PETALS);
      else if (r < 0.22) setLocalIfAir(lx, h + 1, lz, B.POPPY);
    }
  }

  /* Оранжевые лисьи и вишнёвые деревья */
  for (let tx = baseX - 3; tx < baseX + CHUNK_SIZE + 3; tx++) {
    for (let tz = baseZ - 3; tz < baseZ + CHUNK_SIZE + 3; tz++) {
      if ((tx & 7) !== 3 || (tz & 7) !== 3) continue;
      if (hash2i(tx * 19, tz * 23) > 0.32) continue;
      const h = sweetieTerrainHeight(tx, tz);
      const isCherry = hash2i(tx + 7, tz - 11) < 0.4;
      const logId = isCherry ? B.CHERRY_LOG : B.FOX_LOG;
      const leafId = isCherry ? B.CHERRY_LEAVES : B.FOX_LEAVES;
      const trunk = 5 + Math.floor(hash2i(tx + 3, tz + 5) * 2);
      for (let dy = 1; dy <= trunk; dy++) setLocal(tx - baseX, h + dy, tz - baseZ, logId);
      const topY = h + trunk;
      for (let dy = -1; dy <= 1; dy++) {
        const rad = dy === 1 ? 1 : 2;
        for (let dx = -rad; dx <= rad; dx++) {
          for (let dz = -rad; dz <= rad; dz++) {
            if (Math.abs(dx) === rad && Math.abs(dz) === rad && rad > 1) continue;
            setLocalIfAir(tx + dx - baseX, topY + dy, tz + dz - baseZ, leafId);
          }
        }
      }
    }
  }

  stampFoxVillagesInChunk(baseX, baseZ, setLocal);
  stampSweetieBossTempleInChunk(baseX, baseZ, setLocal);

  const editMap = edits.get(cx + ',' + cz);
  if (editMap) {
    for (const [idx, id] of editMap) {
      if (idx >= 0 && idx < data.length) {
        data[idx] = id;
        const iy = idx >> 8;
        if (id !== B.AIR && iy > maxIy) maxIy = iy;
      }
    }
  }

  let lightCount = 0;
  const maxByte = Math.min(data.length, (maxIy + 2) << 8);
  for (let i = 0; i < maxByte; i++) {
    if (LIGHT_LEVEL[data[i]] > 0) lightCount++;
  }
  return {
    cx, cz, data, lightCount, maxIy,
    mesh: null, cutoutMesh: null, waterMesh: null,
    emissiveMesh: null, emissiveCutoutMesh: null,
    built: false,
  };
}

function getFoxVillageCenter(vcx, vcz) {
  if (vcx === 0 && vcz === 0) return { key: 'fv_0_0', vx: -32, vz: 24, vh: sweetieTerrainHeight(-32, 24) };
  if (hash2i(vcx * 23 + 5, vcz * 31 - 9) > 0.35) return null;
  const vx = vcx * 96 + 32;
  const vz = vcz * 96 + 32;
  if (Math.hypot(vx - 88, vz) < 42) return null;
  return { key: `fv_${vcx}_${vcz}`, vx, vz, vh: sweetieTerrainHeight(vx, vz) };
}

function stampFoxVillagesInChunk(baseX, baseZ, setLocal) {
  const vcx = Math.floor((baseX + 8) / 96);
  const vcz = Math.floor((baseZ + 8) / 96);
  const put = (wx, wy, wz, id) => {
    const lx = wx - baseX;
    const lz = wz - baseZ;
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || wy <= MIN_Y + 1 || wy > MAX_Y - 2) return;
    setLocal(lx, wy, lz, id);
  };

  for (let dcx = -1; dcx <= 1; dcx++) {
    for (let dcz = -1; dcz <= 1; dcz++) {
      const v = getFoxVillageCenter(vcx + dcx, vcz + dcz);
      if (!v) continue;
      if (Math.abs(v.vx - (baseX + 8)) > 26 || Math.abs(v.vz - (baseZ + 8)) > 26) continue;
      const { vx, vz, vh } = v;

      for (const [ox, oz] of [[-8, -6], [8, -6], [0, 8]]) {
        const hx = vx + ox, hz = vz + oz;
        const hh = sweetieTerrainHeight(hx, hz);
        for (let dx = -3; dx <= 3; dx++) {
          for (let dz = -3; dz <= 3; dz++) {
            const wall = Math.abs(dx) === 3 || Math.abs(dz) === 3;
            const corner = Math.abs(dx) === 3 && Math.abs(dz) === 3;
            const door = dz === 3 && dx === 0;
            put(hx + dx, hh, hz + dz, B.FOX_PLANKS);
            for (let dy = 1; dy <= 3; dy++) {
              if (!wall) put(hx + dx, hh + dy, hz + dz, B.AIR);
              else if (corner) put(hx + dx, hh + dy, hz + dz, B.TORII_WOOD);
              else if (door && dy <= 2) put(hx + dx, hh + dy, hz + dz, B.AIR);
              else if (dy === 2 && (dx === 0 || dz === 0)) put(hx + dx, hh + dy, hz + dz, B.GLASS);
              else put(hx + dx, hh + dy, hz + dz, B.CHERRY_PLANKS);
            }
            put(hx + dx, hh + 4, hz + dz, B.TORII_WOOD);
            if (Math.abs(dx) <= 2 && Math.abs(dz) <= 2) put(hx + dx, hh + 5, hz + dz, B.FOX_LOG);
          }
        }
        put(hx, hh + 1, hz, B.TORCH);
        put(hx + 2, hh + 1, hz - 2, B.GOLD_FOX_STATUE);
      }
    }
  }
}

function stampSweetieBossTempleInChunk(baseX, baseZ, setLocal) {
  const bt = getSweetieBossTemplePos();
  if (Math.abs(bt.x - (baseX + 8)) > 30 || Math.abs(bt.z - (baseZ + 8)) > 30) return;
  const put = (wx, wy, wz, id) => {
    const lx = wx - baseX;
    const lz = wz - baseZ;
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || wy <= MIN_Y + 1 || wy > MAX_Y - 2) return;
    setLocal(lx, wy, lz, id);
  };

  const { x: bx, y: by, z: bz } = bt;

  /* 1. Торжественный входной портик с запада (dx = -17..-13) */
  for (let dx = -17; dx <= -13; dx++) {
    for (let dz = -5; dz <= 5; dz++) {
      const wx = bx + dx, wz = bz + dz;
      const gY = sweetieTerrainHeight(wx, wz);
      for (let y = Math.min(gY, by - 2); y < by; y++) put(wx, y, wz, B.OBSIDIAN);
      let tile = B.FOX_STONE_BLOCK;
      if (Math.abs(dz) <= 2) tile = B.WOOL_RED;
      else if (Math.abs(dz) === 3) tile = B.GOLD_BLOCK;
      else if (Math.abs(dz) === 5) tile = B.OBSIDIAN;
      put(wx, by, wz, tile);
      for (let dy = 1; dy <= 14; dy++) put(wx, by + dy, wz, B.AIR);
    }
  }
  /* Входные золотые статуи лис и пылающие жаровни перед собором */
  for (const side of [-1, 1]) {
    put(bx - 16, by + 1, bz + side * 4, B.OBSIDIAN);
    put(bx - 16, by + 2, bz + side * 4, B.GOLD_BLOCK);
    put(bx - 16, by + 3, bz + side * 4, B.GOLD_FOX_STATUE);
    put(bx - 14, by + 1, bz + side * 5, B.NETHER_BRICKS);
    put(bx - 14, by + 2, bz + side * 5, B.GLOWSTONE);
  }
  /* Внешняя арка-тории у входа в собор Свити Фокс */
  for (let dy = 1; dy <= 11; dy++) {
    put(bx - 14, by + dy, bz - 4, dy === 1 ? B.OBSIDIAN : B.TORII_WOOD);
    put(bx - 14, by + dy, bz + 4, dy === 1 ? B.OBSIDIAN : B.TORII_WOOD);
  }
  for (let dz = -5; dz <= 5; dz++) {
    put(bx - 14, by + 9, bz + dz, B.TORII_WOOD);
    put(bx - 14, by + 11, bz + dz, B.TORII_WOOD);
    put(bx - 14, by + 12, bz + dz, B.OBSIDIAN);
  }
  put(bx - 14, by + 10, bz, B.GOLD_BLOCK);
  put(bx - 14, by + 13, bz - 6, B.GOLD_BLOCK);
  put(bx - 14, by + 13, bz + 6, B.GOLD_BLOCK);
  put(bx - 14, by + 12, bz - 5, B.OBSIDIAN);
  put(bx - 14, by + 12, bz + 5, B.OBSIDIAN);
  put(bx - 14, by + 8, bz - 3, B.SEA_LANTERN);
  put(bx - 14, by + 8, bz + 3, B.SEA_LANTERN);

  /* 2. Главный готический собор Свити Фокс (25×25, стены ±12 сохранены под картины!) */
  for (let dx = -12; dx <= 12; dx++) {
    for (let dz = -12; dz <= 12; dz++) {
      const wx = bx + dx, wz = bz + dz;
      const adx = Math.abs(dx), adz = Math.abs(dz);
      const wall = adx === 12 || adz === 12;
      const corner = adx === 12 && adz === 12;
      const gate = dx === -12 && adz <= 3;

      const gY = sweetieTerrainHeight(wx, wz);
      for (let y = Math.min(gY, by - 2); y < by; y++) {
        put(wx, y, wz, B.OBSIDIAN);
      }

      /* Узорчатый пол: ковёр к трону + золотая окантовка центрального подиума */
      let floorId = ((dx + dz) & 1) ? B.OBSIDIAN : B.FOX_STONE_BLOCK;
      if (adx <= 4 && adz <= 4 && (adx + adz) <= 6) {
        floorId = (adx === 4 || adz === 4 || (adx + adz) === 6) ? B.GOLD_BLOCK : B.OBSIDIAN;
      } else if (dx <= 0 && adz <= 2) {
        floorId = B.WOOL_RED;
      } else if (dx <= 0 && adz === 3) {
        floorId = B.GOLD_BLOCK;
      }
      put(wx, by, wz, floorId);

      for (let dy = 1; dy <= 15; dy++) {
        if (!wall) {
          put(wx, by + dy, wz, B.AIR);
        } else if (corner) {
          put(wx, by + dy, wz, (dy % 4 === 0) ? B.TORII_WOOD : B.GOLD_BLOCK);
        } else if (gate && dy <= 10) {
          /* Сводчатый проём главных врат */
          if (dy === 10 && adz === 3) put(wx, by + dy, wz, B.GOLD_BLOCK);
          else put(wx, by + dy, wz, B.AIR);
        } else if (gate && dy === 11) {
          put(wx, by + dy, wz, B.GOLD_BLOCK);
        } else if (dy === 1 || dy === 8 || dy === 15) {
          put(wx, by + dy, wz, B.TORII_WOOD);
        } else if (dy >= 10 && dy <= 13 && !gate && ((dx % 4 === 0 && adz === 12) || (dz % 4 === 0 && adx === 12))) {
          /* Высокие витражные окна верхнего яруса (нижние стены сплошные для картин) */
          put(wx, by + dy, wz, B.GLASS);
        } else if ((adx === 12 && adz % 4 === 2) || (adz === 12 && adx % 4 === 2)) {
          put(wx, by + dy, wz, B.DEEPSLATE);
        } else {
          put(wx, by + dy, wz, B.OBSIDIAN);
        }
      }
    }
  }

  /* Внешние готические контрфорсы по периметру собора */
  for (const offset of [-12, -8, -4, 4, 8, 12]) {
    for (let dy = 1; dy <= 14; dy++) {
      const bId = dy === 14 ? B.GOLD_BLOCK : dy === 8 ? B.TORII_WOOD : B.DEEPSLATE;
      put(bx + offset, by + dy, bz - 13, bId);
      put(bx + offset, by + dy, bz + 13, bId);
      if (Math.abs(offset) >= 4) {
        put(bx - 13, by + dy, bz + offset, bId);
        put(bx + 13, by + dy, bz + offset, bId);
      }
    }
  }

  /* 3. Ступенчатая крыша собора (dy = 16..20) с загнутыми золотыми углами */
  for (let dx = -14; dx <= 14; dx++) {
    for (let dz = -14; dz <= 14; dz++) {
      const adx = Math.abs(dx), adz = Math.abs(dz);
      const wx = bx + dx, wz = bz + dz;
      const m = Math.max(adx, adz);
      if (m === 14) {
        if (adx >= 13 && adz >= 13) {
          put(wx, by + 17, wz, B.OBSIDIAN);
          if (adx === 14 && adz === 14) put(wx, by + 18, wz, B.GOLD_BLOCK);
        } else {
          put(wx, by + 16, wz, B.OBSIDIAN);
        }
      } else if (m === 13) {
        put(wx, by + 16, wz, B.TORII_WOOD);
      } else if (m >= 10) {
        put(wx, by + 17, wz, B.OBSIDIAN);
      } else if (m >= 7) {
        put(wx, by + 18, wz, B.DEEPSLATE);
      } else if (m >= 4) {
        put(wx, by + 19, wz, B.TORII_WOOD);
      } else {
        put(wx, by + 20, wz, B.OBSIDIAN);
      }
    }
  }

  /* 4. Фирменная корона храма: ДВА ГИГАНТСКИХ ЛИСЬИХ УХА на крыше (dy = 20..27) */
  for (const side of [-1, 1]) {
    for (let h = 0; h <= 7; h++) {
      const span = Math.max(0, 3 - Math.floor(h / 2));
      const earCenterZ = bz + side * (5 + Math.floor(h * 0.3));
      const ey = by + 20 + h;
      for (let dz = -span; dz <= span; dz++) {
        const isEdge = Math.abs(dz) === span || h === 7;
        for (let dx = -1; dx <= 1; dx++) {
          let mat = B.OBSIDIAN;
          if (!isEdge && dx === -1) {
            mat = h >= 5 ? B.GOLD_BLOCK : (h >= 2 ? B.TORII_WOOD : B.SEA_LANTERN);
          } else if (h === 7 && dx === 0) {
            mat = B.GOLD_BLOCK;
          }
          put(bx + dx, ey, earCenterZ + dz, mat);
        }
      }
    }
  }
  /* Центральная золотая диадема между ушами */
  for (let dz = -2; dz <= 2; dz++) {
    put(bx, by + 21, bz + dz, B.GOLD_BLOCK);
    if (Math.abs(dz) <= 1) put(bx, by + 22, bz + dz, B.GOLD_BLOCK);
  }
  put(bx, by + 23, bz, B.SEA_LANTERN);

  /* 5. Внутренняя колоннада, люстры, золотые статуи лис и жаровни */
  for (const [cx, cz] of [[-7, -8], [0, -8], [7, -8], [-7, 8], [0, 8], [7, 8]]) {
    for (let dy = 1; dy <= 15; dy++) {
      put(bx + cx, by + dy, bz + cz, (dy === 1 || dy === 8 || dy === 15) ? B.GOLD_BLOCK : B.OBSIDIAN);
    }
    put(bx + cx, by + 1, bz + cz + (cz < 0 ? 1 : -1), B.GOLD_FOX_STATUE);
    /* Подвесной фонарь с колонны */
    put(bx + cx, by + 11, bz + cz + (cz < 0 ? 1 : -1), B.SEA_LANTERN);
  }
  /* Центральная люстра и 4 угловые жаровни */
  put(bx, by + 17, bz, B.GOLD_BLOCK);
  put(bx, by + 16, bz, B.SEA_LANTERN);
  put(bx - 1, by + 16, bz, B.SEA_LANTERN);
  put(bx + 1, by + 16, bz, B.SEA_LANTERN);
  put(bx, by + 16, bz - 1, B.SEA_LANTERN);
  put(bx, by + 16, bz + 1, B.SEA_LANTERN);

  for (const [lx, lz] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) {
    put(bx + lx, by + 1, bz + lz, B.NETHER_BRICKS);
    put(bx + lx, by + 2, bz + lz, B.GOLD_BLOCK);
    put(bx + lx, by + 3, bz + lz, B.GLOWSTONE);
  }
}

function maybePopulateSweetieDimension(cx, cz) {
  const baseX = cx * CHUNK_SIZE;
  const baseZ = cz * CHUNK_SIZE;

  /* Заселяем деревни фурри (включая Бойкиссера) и вешаем картины в домах */
  const vcx = Math.floor((baseX + 8) / 96);
  const vcz = Math.floor((baseZ + 8) / 96);
  const v = getFoxVillageCenter(vcx, vcz);
  if (v && v.vx >= baseX && v.vx < baseX + CHUNK_SIZE && v.vz >= baseZ && v.vz < baseZ + CHUNK_SIZE) {
    if (!spawnedFoxStructures.has(v.key)) {
      spawnedFoxStructures.add(v.key);
      const types = ['boykisser', 'furry_fox', 'furry_wolf', 'boykisser'];
      const offs = [[-4, 0], [4, 1], [0, -4], [2, 4]];
      for (let i = 0; i < types.length; i++) {
        const m = spawnMob(types[i], new THREE.Vector3(v.vx + offs[i][0] + 0.5, v.vh + 1, v.vz + offs[i][1] + 0.5));
        if (m) m.persistent = true;
      }
      if (typeof scheduleSave === 'function') scheduleSave();
    }
    const pKey = 'paint_' + v.key;
    if (!paintedStructures.has(pKey)) {
      paintedStructures.add(pKey);
      const order = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5);
      spawnPainting(v.vx - 8, sweetieTerrainHeight(v.vx - 8, v.vz - 6) + 2, v.vz - 8.45, 'south', order[0], 2, 2);
      spawnPainting(v.vx + 8, sweetieTerrainHeight(v.vx + 8, v.vz - 6) + 2, v.vz - 8.45, 'south', order[1], 2, 2);
      spawnPainting(v.vx, sweetieTerrainHeight(v.vx, v.vz + 8) + 2, v.vz + 5.55, 'south', order[2], 2, 2);
    }
  }

  /* Заселяем Храм Босса: Гигантская Свити Фокс + картины на стенах */
  const bt = getSweetieBossTemplePos();
  if (bt.x >= baseX && bt.x < baseX + CHUNK_SIZE && bt.z >= baseZ && bt.z < baseZ + CHUNK_SIZE) {
    if (!spawnedFoxStructures.has('sweetie_boss')) {
      spawnedFoxStructures.add('sweetie_boss');
      const hasExistingBoss = typeof mobs !== 'undefined' && mobs.some((m) => m && m.alive && m.type === 'giant_sweetie_fox');
      if (!hasExistingBoss) {
        const boss = spawnMob('giant_sweetie_fox', new THREE.Vector3(bt.x + 0.5, bt.y + 1, bt.z + 0.5));
        if (boss) {
          boss.persistent = true;
          boss.provoked = false; // Мирная до первого удара игрока!
        }
      }
      if (typeof scheduleSave === 'function') scheduleSave();
    }
    if (!paintedStructures.has('paint_sweetie_boss')) {
      paintedStructures.add('paint_sweetie_boss');
      const order = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5);
      /* Задняя (+X), левая (-Z), правая (+Z) и входная (-X) стены храма босса (стены на ±12 -> поверхности -11.0 и +12.0) */
      spawnPainting(bt.x + 11.95, bt.y + 6, bt.z, 'west', order[0], 4, 5);
      spawnPainting(bt.x - 4, bt.y + 5.5, bt.z - 10.95, 'south', order[1], 3, 4);
      spawnPainting(bt.x + 4, bt.y + 5.5, bt.z - 10.95, 'south', order[2], 3, 4);
      spawnPainting(bt.x - 4, bt.y + 5.5, bt.z + 11.95, 'north', order[3], 3, 4);
      spawnPainting(bt.x + 4, bt.y + 5.5, bt.z + 11.95, 'north', order[4], 3, 4);
      spawnPainting(bt.x - 10.95, bt.y + 5.5, bt.z - 6, 'east', order[5], 3, 3);
      spawnPainting(bt.x - 10.95, bt.y + 5.5, bt.z + 6, 'east', order[6], 3, 3);
    }
  }
}
