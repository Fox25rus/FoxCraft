'use strict';

/* ============================================================
   CUBECRAFT — Клеточная физика воды, установка блоков и пересборка соседей
   ============================================================ */

/* ------------------------------------------------------------------
   Физика воды (растекание в стороны, водопады, заполнение пустот, высыхание)
   ------------------------------------------------------------------ */
function waterKey(x, y, z) { return x + ',' + y + ',' + z; }

function getWaterLevel(wx, wy, wz) {
  if (getBlock(wx, wy, wz) !== B.WATER) return 0;
  const lv = waterLevels.get(waterKey(wx, wy, wz));
  return lv !== undefined ? lv : 7;
}

function canWaterEnter(id) {
  return id === B.AIR || id === B.TALL_GRASS || id === B.POPPY || id === B.DANDELION ||
    id === B.WHEAT || id === B.WHEAT_1 || id === B.WHEAT_2 || id === B.WHEAT_3 ||
    id === B.OAK_SAPLING || id === B.BIRCH_SAPLING || id === B.SPRUCE_SAPLING || id === B.CHERRY_SAPLING ||
    id === B.TORCH;
}

function enqueueWater(wx, wy, wz) {
  if (wy <= MIN_Y || wy > MAX_Y) return;
  if (getBlock(wx, wy, wz) !== B.WATER) return;
  waterQueue.add(waterKey(wx, wy, wz));
}

function enqueueWaterAround(wx, wy, wz) {
  enqueueWater(wx, wy, wz);
  enqueueWater(wx + 1, wy, wz);
  enqueueWater(wx - 1, wy, wz);
  enqueueWater(wx, wy + 1, wz);
  enqueueWater(wx, wy - 1, wz);
  enqueueWater(wx, wy, wz + 1);
  enqueueWater(wx, wy, wz - 1);
}

function setWaterCell(wx, wy, wz, lv, dirty) {
  const k = waterKey(wx, wy, wz);
  if (lv <= 0) {
    waterLevels.delete(k);
    if (setBlock(wx, wy, wz, B.AIR, true, false, false)) markDirtyChunk(dirty, wx, wz);
  } else {
    const prevBlock = getBlock(wx, wy, wz);
    if (prevBlock !== B.WATER && prevBlock !== B.AIR) {
      spawnBreakParticles(wx, wy, wz, prevBlock);
    }
    if (lv === 7) waterLevels.delete(k);
    else waterLevels.set(k, lv);
    if (setBlock(wx, wy, wz, B.WATER, true, false, false) || prevBlock === B.WATER) {
      markDirtyChunk(dirty, wx, wz);
    }
  }
}

const pendingWaterDirtyChunks = new Set();

function updateWaterPhysics(dt) {
  if (waterQueue.size === 0 && pendingWaterDirtyChunks.size === 0) return;
  waterTickTimer += dt;
  if (waterTickTimer < 0.18) return;
  waterTickTimer = 0;

  const batch = [];
  for (const k of waterQueue) {
    batch.push(k);
    waterQueue.delete(k);
    if (batch.length >= 64) break;
  }

  const dirty = pendingWaterDirtyChunks;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  for (const k of batch) {
    const parts = k.split(',');
    const wx = Number(parts[0]);
    const wy = Number(parts[1]);
    const wz = Number(parts[2]);
    if (wy <= MIN_Y || wy > MAX_Y) continue;

    const id = getBlock(wx, wy, wz);
    if (id !== B.WATER) continue;

    let lv = getWaterLevel(wx, wy, wz);

    /* 1. Пересчёт уровня текучей воды (если источник перекрыт — высыхает) */
    if (lv !== 7) {
      const aboveWater = wy + 1 <= MAX_Y && getBlock(wx, wy + 1, wz) === B.WATER;
      let maxH = 0;
      let sourceNeighbors = 0;
      for (const [dx, dz] of dirs) {
        const nl = getWaterLevel(wx + dx, wy, wz + dz);
        if (nl === 7) sourceNeighbors++;
        const eff = nl === 8 ? 7 : nl;
        if (eff > maxH) maxH = eff;
      }
      const belowSolidOrWater = isSolid(getBlock(wx, wy - 1, wz)) || (getBlock(wx, wy - 1, wz) === B.WATER && getWaterLevel(wx, wy - 1, wz) === 7);
      let targetLv = 0;
      if (sourceNeighbors >= 2 && belowSolidOrWater && !aboveWater && lv !== 8) {
        targetLv = 7; /* Бесконечный источник воды (только на ровной опоре, не под водопадом) */
      } else if (aboveWater) {
        targetLv = 8;
      } else if (maxH > 1) {
        targetLv = maxH - 1;
      }

      if (targetLv !== lv) {
        const receding = targetLv < lv;
        setWaterCell(wx, wy, wz, targetLv, dirty);
        enqueueWaterAround(wx, wy, wz);
        lv = targetLv;
        if (lv <= 0 || receding) continue;
      }
    }

    /* 2. Падение вниз в пустоты под собой (как в оригинальном Minecraft:
       падающий столб НЕ расползается в воздухе, а течёт строго вниз до твёрдого пола!) */
    let hasSolidFloor = true;
    if (wy > MIN_Y + 1) {
      const belowId = getBlock(wx, wy - 1, wz);
      if (belowId === B.LAVA) {
        triggerLavaWaterReaction(wx, wy - 1, wz, dirty, B.OBSIDIAN);
        hasSolidFloor = false;
      } else if (canWaterEnter(belowId)) {
        setWaterCell(wx, wy - 1, wz, 8, dirty);
        enqueueWaterAround(wx, wy - 1, wz);
        /* Не растекаемся в стороны в воздухе — сначала падаем вниз */
        continue;
      } else if (belowId === B.WATER) {
        const blv = getWaterLevel(wx, wy - 1, wz);
        if (blv < 7) {
          setWaterCell(wx, wy - 1, wz, 8, dirty);
          enqueueWaterAround(wx, wy - 1, wz);
        }
        /* Падающая/текущая вода над другой водой не расширяется в воздухе */
        if (lv !== 7 || blv !== 7) continue;
        hasSolidFloor = true;
      }
    }

    /* 3. Растекание в стороны по твёрдой опоре (до 7 блоков в каждую сторону) */
    if (!hasSolidFloor) continue;
    const spreadBase = lv === 8 ? 7 : lv;
    if (spreadBase > 1) {
      const nextLv = spreadBase - 1;
      for (const [dx, dz] of dirs) {
        const nx = wx + dx;
        const nz = wz + dz;
        const nid = getBlock(nx, wy, nz);
        if (nid === B.LAVA) {
          triggerLavaWaterReaction(nx, wy, nz, dirty, B.OBSIDIAN);
        } else if (canWaterEnter(nid)) {
          setWaterCell(nx, wy, nz, nextLv, dirty);
          enqueueWaterAround(nx, wy, nz);
        } else if (nid === B.WATER) {
          const curN = getWaterLevel(nx, wy, nz);
          if (curN !== 7 && curN !== 8 && curN < nextLv) {
            setWaterCell(nx, wy, nz, nextLv, dirty);
            enqueueWaterAround(nx, wy, nz);
          }
        }
      }
    }
  }

  let rebuilt = 0;
  for (const key of dirty) {
    dirty.delete(key);
    const [cx2, cz2] = key.split(',').map(Number);
    const chunk = chunks.get(key);
    if (chunk && chunk.built) {
      buildChunkMesh(cx2, cz2);
      if (++rebuilt >= 2) break;
    }
  }
}

/* Губка: впитывает до 65 блоков воды в радиусе 6 (BFS, как в оригинальном Minecraft) и становится мокрой */
function absorbWaterWithSponge(sx, sy, sz) {
  if (getBlock(sx, sy, sz) !== B.SPONGE) return 0;
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const visited = new Set([`${sx},${sy},${sz}`]);
  const queue = [[sx, sy, sz, 0]];
  const dirty = new Set();
  let absorbed = 0;

  while (queue.length > 0 && absorbed < 65) {
    const [x, y, z, dist] = queue.shift();
    if (dist >= 6) continue;
    for (const [dx, dy, dz] of dirs) {
      const nx = x + dx, ny = y + dy, nz = z + dz;
      const k = `${nx},${ny},${nz}`;
      if (visited.has(k)) continue;
      visited.add(k);
      if (getBlock(nx, ny, nz) === B.WATER) {
        waterLevels.delete(k);
        setBlock(nx, ny, nz, B.AIR, true, false, false);
        markDirtyChunk(dirty, nx, nz);
        absorbed++;
        if (absorbed >= 65) break;
        queue.push([nx, ny, nz, dist + 1]);
      }
    }
  }

  if (absorbed > 0) {
    setBlock(sx, sy, sz, B.WET_SPONGE, true, false, false);
    markDirtyChunk(dirty, sx, sz);
    for (const key of dirty) {
      const [cx2, cz2] = key.split(',').map(Number);
      const chunk = chunks.get(key);
      if (chunk && chunk.built) buildChunkMesh(cx2, cz2);
    }
    playBlockSound('place', B.WET_SPONGE);
    if (typeof spawnColoredParticles === 'function') {
      spawnColoredParticles(sx + 0.5, sy + 0.8, sz + 0.5, 0x4a82e8, 12, 0.7, 2.4);
    }
  }
  return absorbed;
}

/* ------------------------------------------------------------------
   Физика лавы (медленное растекание) и 2 реакции с водой (Обсидиан / Булыжник)
   ------------------------------------------------------------------ */
const pendingLavaDirtyChunks = new Set();

function getLavaLevel(wx, wy, wz) {
  if (getBlock(wx, wy, wz) !== B.LAVA) return 0;
  const lv = lavaLevels.get(waterKey(wx, wy, wz));
  return lv !== undefined ? lv : 7;
}

function canLavaEnter(id) {
  return canWaterEnter(id);
}

function enqueueLava(wx, wy, wz) {
  if (wy <= MIN_Y || wy > MAX_Y) return;
  if (getBlock(wx, wy, wz) !== B.LAVA) return;
  lavaQueue.add(waterKey(wx, wy, wz));
}

function enqueueLavaAround(wx, wy, wz) {
  enqueueLava(wx, wy, wz);
  enqueueLava(wx + 1, wy, wz);
  enqueueLava(wx - 1, wy, wz);
  enqueueLava(wx, wy + 1, wz);
  enqueueLava(wx, wy - 1, wz);
  enqueueLava(wx, wy, wz + 1);
  enqueueLava(wx, wy, wz - 1);
}

function setLavaCell(wx, wy, wz, lv, dirty) {
  const k = waterKey(wx, wy, wz);
  if (lv <= 0) {
    lavaLevels.delete(k);
    if (setBlock(wx, wy, wz, B.AIR, true, false, false)) markDirtyChunk(dirty, wx, wz);
  } else {
    const prevBlock = getBlock(wx, wy, wz);
    if (prevBlock !== B.LAVA && prevBlock !== B.AIR) {
      if (typeof spawnBreakParticles === 'function') spawnBreakParticles(wx, wy, wz, prevBlock);
    }
    if (lv === 7) lavaLevels.delete(k);
    else lavaLevels.set(k, lv);
    if (setBlock(wx, wy, wz, B.LAVA, true, false, false) || prevBlock === B.LAVA) {
      markDirtyChunk(dirty, wx, wz);
    }
  }
}

function triggerLavaWaterReaction(tx, ty, tz, dirty, resultBlock = null) {
  const cur = getBlock(tx, ty, tz);
  if (cur !== B.LAVA && cur !== B.WATER) return false;
  /* 2 реакции столкновения воды и лавы:
     1) Вода попадает на лаву -> лава становится Обсидианом (B.OBSIDIAN)
     2) Лава попадает на воду -> вода становится Камнем (B.STONE) */
  const outBlock = resultBlock || (cur === B.LAVA ? B.OBSIDIAN : B.STONE);
  lavaLevels.delete(waterKey(tx, ty, tz));
  waterLevels.delete(waterKey(tx, ty, tz));
  setBlock(tx, ty, tz, outBlock, true, false, false);
  if (dirty) markDirtyChunk(dirty, tx, tz);
  if (typeof playLavaFizz === 'function') playLavaFizz();
  if (typeof spawnColoredParticles === 'function') {
    spawnColoredParticles(tx + 0.5, ty + 0.85, tz + 0.5, 0xd8dce4, 10, 0.55, 2.2);
  }
  return true;
}

function updateLavaPhysics(dt) {
  /* Фоновый звук булькающей лавы, когда игрок рядом */
  if (player) {
    lavaAmbientTimer += dt;
    if (lavaAmbientTimer >= 2.8) {
      lavaAmbientTimer = 0;
      const px = Math.floor(player.pos.x);
      const py = Math.floor(player.pos.y);
      const pz = Math.floor(player.pos.z);
      let nearLava = false;
      for (let i = 0; i < 18 && !nearLava; i++) {
        const sx = px + (((Math.random() * 13) | 0) - 6);
        const sy = py + (((Math.random() * 7) | 0) - 3);
        const sz = pz + (((Math.random() * 13) | 0) - 6);
        if (getBlock(sx, sy, sz) === B.LAVA) nearLava = true;
      }
      if (nearLava && typeof playLavaAmbient === 'function') playLavaAmbient();
    }
  }

  if (lavaQueue.size === 0 && pendingLavaDirtyChunks.size === 0) return;
  lavaTickTimer += dt;
  const tickInterval = currentDimension === 'nether' ? 0.22 : 0.45;
  if (lavaTickTimer < tickInterval) return;
  lavaTickTimer = 0;

  const batch = [];
  for (const k of lavaQueue) {
    batch.push(k);
    lavaQueue.delete(k);
    if (batch.length >= 32) break;
  }

  const dirty = pendingLavaDirtyChunks;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const step = currentDimension === 'nether' ? 1 : 2; // 7 блоков в Незере, 3 в Обычном мире

  for (const k of batch) {
    const parts = k.split(',');
    const wx = Number(parts[0]);
    const wy = Number(parts[1]);
    const wz = Number(parts[2]);
    if (wy <= MIN_Y || wy > MAX_Y) continue;
    if (getBlock(wx, wy, wz) !== B.LAVA) continue;

    /* Проверка прямого контакта с водой со всех 6 сторон:
       если вода сверху — вода попала на лаву -> Обсидиан;
       если лава касается воды снизу/сбоку -> вода становится Камнем */
    if (getBlock(wx, wy + 1, wz) === B.WATER) {
      triggerLavaWaterReaction(wx, wy, wz, dirty, B.OBSIDIAN);
      continue;
    }
    let hitWaterNeighbor = false;
    for (const [ddx, ddy, ddz] of [[0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) {
      if (getBlock(wx + ddx, wy + ddy, wz + ddz) === B.WATER) {
        triggerLavaWaterReaction(wx + ddx, wy + ddy, wz + ddz, dirty, B.STONE);
        hitWaterNeighbor = true;
      }
    }
    if (hitWaterNeighbor) continue;

    let lv = getLavaLevel(wx, wy, wz);

    /* 1. Пересчёт уровня текущей лавы (высыхает, если источник убран) */
    if (lv !== 7) {
      const aboveLava = wy + 1 <= MAX_Y && getBlock(wx, wy + 1, wz) === B.LAVA;
      let maxH = 0;
      for (const [dx, dz] of dirs) {
        const nl = getLavaLevel(wx + dx, wy, wz + dz);
        const eff = nl === 8 ? 7 : nl;
        if (eff > maxH) maxH = eff;
      }
      let targetLv = 0;
      if (aboveLava) targetLv = 8;
      else if (maxH > step) targetLv = maxH - step;

      if (targetLv !== lv) {
        const receding = targetLv < lv;
        setLavaCell(wx, wy, wz, targetLv, dirty);
        enqueueLavaAround(wx, wy, wz);
        lv = targetLv;
        if (lv <= 0 || receding) continue;
      }
    }

    /* 2. Падение лавы вниз (падающий столб течёт строго вниз до твёрдого пола) */
    if (wy > MIN_Y + 1) {
      const belowId = getBlock(wx, wy - 1, wz);
      if (belowId === B.WATER) {
        triggerLavaWaterReaction(wx, wy - 1, wz, dirty, B.STONE);
        continue;
      }
      if (canLavaEnter(belowId)) {
        setLavaCell(wx, wy - 1, wz, 8, dirty);
        enqueueLavaAround(wx, wy - 1, wz);
        continue;
      } else if (belowId === B.LAVA) {
        const blv = getLavaLevel(wx, wy - 1, wz);
        if (blv < 7) {
          setLavaCell(wx, wy - 1, wz, 8, dirty);
          enqueueLavaAround(wx, wy - 1, wz);
        }
        if (lv !== 7 || blv !== 7) continue;
      }
    }

    /* 3. Растекание лавы в стороны */
    const spreadBase = lv === 8 ? 7 : lv;
    if (spreadBase > step) {
      const nextLv = spreadBase - step;
      for (const [dx, dz] of dirs) {
        const nx = wx + dx;
        const nz = wz + dz;
        const nid = getBlock(nx, wy, nz);
        if (nid === B.WATER) {
          triggerLavaWaterReaction(nx, wy, nz, dirty, B.STONE);
          break;
        } else if (canLavaEnter(nid)) {
          setLavaCell(nx, wy, nz, nextLv, dirty);
          enqueueLavaAround(nx, wy, nz);
        } else if (nid === B.LAVA) {
          const curN = getLavaLevel(nx, wy, nz);
          if (curN !== 7 && curN !== 8 && curN < nextLv) {
            setLavaCell(nx, wy, nz, nextLv, dirty);
            enqueueLavaAround(nx, wy, nz);
          }
        }
      }
    }
  }

  let rebuilt = 0;
  for (const key of dirty) {
    dirty.delete(key);
    const [cx2, cz2] = key.split(',').map(Number);
    const chunk = chunks.get(key);
    if (chunk && chunk.built) {
      buildChunkMesh(cx2, cz2);
      if (++rebuilt >= 2) break;
    }
  }
}

/* ------------------------------------------------------------------
   Опадание листвы, рост пшеницы и саженцев
   ------------------------------------------------------------------ */
function isLogBlock(id) {
  return id === B.LOG || id === B.BIRCH_LOG || id === B.SPRUCE_LOG || id === B.CHERRY_LOG || id === B.FOX_LOG;
}
function isLeafBlock(id) {
  return id === B.LEAVES || id === B.BIRCH_LEAVES || id === B.SPRUCE_LEAVES || id === B.CHERRY_LEAVES || id === B.FOX_LEAVES;
}
function isSaplingBlock(id) {
  return id === B.OAK_SAPLING || id === B.BIRCH_SAPLING || id === B.SPRUCE_SAPLING || id === B.CHERRY_SAPLING;
}

function enqueueLeafDecayAround(wx, wy, wz) {
  for (let dy = -3; dy <= 5; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      for (let dz = -4; dz <= 4; dz++) {
        const bx = wx + dx, by = wy + dy, bz = wz + dz;
        if (isLeafBlock(getBlock(bx, by, bz))) {
          leafDecayQueue.add(`${bx},${by},${bz}`);
        }
      }
    }
  }
}

function hasNearbyLog(wx, wy, wz) {
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      for (let dz = -4; dz <= 4; dz++) {
        if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 6) continue;
        if (isLogBlock(getBlock(wx + dx, wy + dy, wz + dz))) return true;
      }
    }
  }
  return false;
}

function dropLeafLoot(id, x, y, z) {
  if (typeof spawnDroppedItem !== 'function') return;
  const saplingMap = {
    [B.LEAVES]: B.OAK_SAPLING,
    [B.BIRCH_LEAVES]: B.BIRCH_SAPLING,
    [B.SPRUCE_LEAVES]: B.SPRUCE_SAPLING,
    [B.CHERRY_LEAVES]: B.CHERRY_SAPLING,
  };
  const sap = saplingMap[id];
  if (sap && Math.random() < 0.12) spawnDroppedItem(sap, 1, x + 0.5, y + 0.5, z + 0.5);
  if (Math.random() < 0.08) spawnDroppedItem(I.STICK, 1, x + 0.5, y + 0.5, z + 0.5);
  if (id === B.LEAVES && Math.random() < 0.05) spawnDroppedItem(I.APPLE, 1, x + 0.5, y + 0.5, z + 0.5);
}

function growSaplingTree(wx, wy, wz, sapId) {
  const logId = sapId === B.BIRCH_SAPLING ? B.BIRCH_LOG
    : sapId === B.SPRUCE_SAPLING ? B.SPRUCE_LOG
      : sapId === B.CHERRY_SAPLING ? B.CHERRY_LOG : B.LOG;
  const leafId = sapId === B.BIRCH_SAPLING ? B.BIRCH_LEAVES
    : sapId === B.SPRUCE_SAPLING ? B.SPRUCE_LEAVES
      : sapId === B.CHERRY_SAPLING ? B.CHERRY_LEAVES : B.LEAVES;
  const h = 4 + ((Math.random() * 2) | 0);
  for (let dy = 0; dy < h; dy++) setBlock(wx, wy + dy, wz, logId);
  for (let dy = h - 2; dy <= h + 1; dy++) {
    const r = dy >= h ? 1 : 2;
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (Math.abs(dx) === r && Math.abs(dz) === r && Math.random() < 0.45) continue;
        if (getBlock(wx + dx, wy + dy, wz + dz) === B.AIR) {
          setBlock(wx + dx, wy + dy, wz + dz, leafId);
        }
      }
    }
  }
}

function updateWorldTicks(dt) {
  worldTickTimer += dt;
  if (worldTickTimer < 0.45) return;
  worldTickTimer = 0;

  /* 1. Постепенное опадание листвы без стволов рядом (скорость как в оригинальном Minecraft) */
  if (leafDecayQueue.size > 0) {
    let checked = 0;
    for (const k of leafDecayQueue) {
      leafDecayQueue.delete(k);
      const [bx, by, bz] = k.split(',').map(Number);
      const id = getBlock(bx, by, bz);
      if (isLeafBlock(id) && !hasNearbyLog(bx, by, bz)) {
        if (Math.random() < 0.085) {
          setBlock(bx, by, bz, B.AIR);
          if (typeof spawnBreakParticles === 'function') spawnBreakParticles(bx, by, bz, id);
          dropLeafLoot(id, bx, by, bz);
        } else {
          leafDecayQueue.add(k);
        }
      }
      if (++checked >= 2) break;
    }
  }

  /* 2. Рост посаженной пшеницы (4 стадии) и саженцев */
  if (cropPositions.size > 0) {
    for (const k of Array.from(cropPositions)) {
      const [cx, cy, cz] = k.split(',').map(Number);
      const id = getBlock(cx, cy, cz);
      if (id === B.WHEAT || id === B.WHEAT_1 || id === B.WHEAT_2) {
        if (getBlock(cx, cy - 1, cz) !== B.FARMLAND) {
          setBlock(cx, cy, cz, B.AIR);
          cropPositions.delete(k);
          continue;
        }
        if (Math.random() < 0.08) {
          const next = id === B.WHEAT ? B.WHEAT_1 : id === B.WHEAT_1 ? B.WHEAT_2 : B.WHEAT_3;
          setBlock(cx, cy, cz, next);
          if (next === B.WHEAT_3) cropPositions.delete(k);
        }
      } else if (isSaplingBlock(id)) {
        if (Math.random() < 0.04) {
          growSaplingTree(cx, cy, cz, id);
          cropPositions.delete(k);
        }
      } else {
        cropPositions.delete(k);
      }
    }
  }
}

function ensureSpawnerAt(x, y, z, mobType = null) {
  const key = `${currentDimension}:${x},${y},${z}`;
  let sp = spawnerStates.get(key);
  if (!sp) {
    const defType = mobType || (
      currentDimension === 'nether' ? 'blaze'
        : ['zombie', 'skeleton', 'spider'][Math.abs(x * 7 + y * 13 + z * 19) % 3]
    );
    sp = { dim: currentDimension, x, y, z, mobType: defType, timer: 2.5 + Math.random() * 3.5 };
    spawnerStates.set(key, sp);
  } else if (mobType) {
    sp.mobType = mobType;
  }
  return sp;
}

function updateSpawners(dt) {
  if (!player || dead || spawnerStates.size === 0) return;
  for (const [key, sp] of spawnerStates) {
    if (sp.dim !== currentDimension) continue;
    const dist = Math.hypot(player.pos.x - (sp.x + 0.5), player.pos.y - (sp.y + 0.5), player.pos.z - (sp.z + 0.5));
    if (dist > 16) continue;
    if (getBlock(sp.x, sp.y, sp.z) !== B.SPAWNER) {
      spawnerStates.delete(key);
      continue;
    }
    /* Искры огня и дыма вокруг активного спавнера (радиус активации 16 блоков, как в оригинале) */
    if (Math.random() < dt * 7) {
      spawnColoredParticles(sp.x + 0.5, sp.y + 0.55, sp.z + 0.5, Math.random() < 0.65 ? 0xff7b1a : 0x3b3d42, 1, 0.7, 1.4);
    }
    if (peacefulMode && MOB_TYPES[sp.mobType] && MOB_TYPES[sp.mobType].hostile) continue;
    sp.timer -= dt;
    if (sp.timer <= 0) {
      sp.timer = 6.5 + Math.random() * 4.5;
      const nearbySame = mobs.filter((m) => m.alive && m.type === sp.mobType && m.pos.distanceTo(new THREE.Vector3(sp.x + 0.5, sp.y + 0.5, sp.z + 0.5)) < 12).length;
      if (nearbySame >= 5) continue;
      const def = MOB_TYPES[sp.mobType];
      if (!def) continue;
      const toSpawn = 1 + (Math.random() < 0.45 ? 1 : 0);
      for (let s = 0; s < toSpawn; s++) {
        for (let tries = 0; tries < 8; tries++) {
          const sx = sp.x + (((Math.random() * 7) | 0) - 3) + 0.5;
          const sy = sp.y + (((Math.random() * 3) | 0) - 1);
          const sz = sp.z + (((Math.random() * 7) | 0) - 3) + 0.5;
          const pos = new THREE.Vector3(sx, sy, sz);
          if (!collidesMobAt(pos, def.width, def.height)) {
            spawnMob(sp.mobType, pos);
            spawnColoredParticles(sx, sy + 0.8, sz, 0xff8c33, 8, 0.6, 2.2);
            break;
          }
        }
      }
    }
  }
}

function setBlock(wx, wy, wz, id, record = true, rebuild = true, triggerWater = true) {
  if (wy <= MIN_Y || wy > MAX_Y) return false;
  const cx = Math.floor(wx / CHUNK_SIZE);
  const cz = Math.floor(wz / CHUNK_SIZE);
  const chunk = getChunk(cx, cz);
  if (!chunk) return false;

  const lx = wx - cx * CHUNK_SIZE;
  const lz = wz - cz * CHUNK_SIZE;
  const iy = wy - MIN_Y;
  const idx = (iy << 8) | (lz << 4) | lx;
  const oldId = chunk.data[idx];
  if (oldId === id) return false;

  if (LIGHT_LEVEL[oldId] > 0) chunk.lightCount = Math.max(0, chunk.lightCount - 1);
  if (LIGHT_LEVEL[id] > 0) chunk.lightCount++;
  chunk.data[idx] = id;
  if (id !== B.AIR && iy > (chunk.maxIy || 0)) chunk.maxIy = iy;
  if (oldId === B.WATER && id !== B.WATER) waterLevels.delete(waterKey(wx, wy, wz));
  if (oldId === B.LAVA && id !== B.LAVA) lavaLevels.delete(waterKey(wx, wy, wz));

  if (record) {
    const key = cx + ',' + cz;
    let map = edits.get(key);
    if (!map) {
      map = new Map();
      edits.set(key, map);
    }
    map.set(idx, id);
    scheduleSave();
  }

  /* Если убрали опорный блок, сбрасываем растения/факел/кактус сверху */
  if (!isSolid(id) && wy + 1 <= MAX_Y) {
    const above = getBlock(wx, wy + 1, wz);
    if (BLOCKS[above] && BLOCKS[above].needsSupport) {
      spawnBreakParticles(wx, wy + 1, wz, above);
      setBlock(wx, wy + 1, wz, B.AIR, record, false, triggerWater);
    }
  }
  if (!isSolid(id) && typeof checkPaintingsSupport === 'function') {
    checkPaintingsSupport();
  }

  if (triggerWater) {
    enqueueWaterAround(wx, wy, wz);
    enqueueLavaAround(wx, wy, wz);
  }

  if (rebuild) {
    const lightChanged = LIGHT_LEVEL[oldId] > 0 || LIGHT_LEVEL[id] > 0;
    rebuildAround(cx, cz, lx, lz, lightChanged);
  }
  return true;
}

function rebuildAround(cx, cz, lx, lz, lightSpread = false) {
  if (lightSpread) {
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const n = chunks.get((cx + dx) + ',' + (cz + dz));
        if (n && n.built) buildChunkMesh(cx + dx, cz + dz);
      }
    }
    return;
  }

  const self = chunks.get(cx + ',' + cz);
  if (self && self.built) buildChunkMesh(cx, cz);

  if (lx === 0) {
    const n = chunks.get((cx - 1) + ',' + cz);
    if (n && n.built) buildChunkMesh(cx - 1, cz);
  }
  if (lx === CHUNK_SIZE - 1) {
    const n = chunks.get((cx + 1) + ',' + cz);
    if (n && n.built) buildChunkMesh(cx + 1, cz);
  }
  if (lz === 0) {
    const n = chunks.get(cx + ',' + (cz - 1));
    if (n && n.built) buildChunkMesh(cx, cz - 1);
  }
  if (lz === CHUNK_SIZE - 1) {
    const n = chunks.get(cx + ',' + (cz + 1));
    if (n && n.built) buildChunkMesh(cx, cz + 1);
  }
}
