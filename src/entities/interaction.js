'use strict';

/* ============================================================
   CUBECRAFT — Рейкаст, прогрессивная добыча, установка, ведро, верстак и яйца
   ============================================================ */

/* ------------------------------------------------------------------
   Прицеливание и взаимодействие
   ------------------------------------------------------------------ */
function viewDirection() {
  const cp = Math.cos(player.pitch);
  return new THREE.Vector3(
    -Math.sin(player.yaw) * cp,
    Math.sin(player.pitch),
    -Math.cos(player.yaw) * cp
  );
}

function raycastVoxel(origin, dir, maxDist, solidOnly = false, includeLiquids = false) {
  let x = Math.floor(origin.x);
  let y = Math.floor(origin.y);
  let z = Math.floor(origin.z);

  const stepX = dir.x > 0 ? 1 : -1;
  const stepY = dir.y > 0 ? 1 : -1;
  const stepZ = dir.z > 0 ? 1 : -1;

  const tDeltaX = dir.x !== 0 ? Math.abs(1 / dir.x) : Infinity;
  const tDeltaY = dir.y !== 0 ? Math.abs(1 / dir.y) : Infinity;
  const tDeltaZ = dir.z !== 0 ? Math.abs(1 / dir.z) : Infinity;

  let tMaxX = dir.x !== 0
    ? (stepX > 0 ? (x + 1 - origin.x) : (origin.x - x)) / Math.abs(dir.x)
    : Infinity;
  let tMaxY = dir.y !== 0
    ? (stepY > 0 ? (y + 1 - origin.y) : (origin.y - y)) / Math.abs(dir.y)
    : Infinity;
  let tMaxZ = dir.z !== 0
    ? (stepZ > 0 ? (z + 1 - origin.z) : (origin.z - z)) / Math.abs(dir.z)
    : Infinity;

  let normal = [0, 0, 0];
  let t = 0;

  for (let i = 0; i < 256 && t <= maxDist; i++) {
    const id = getBlock(x, y, z);
    if (includeLiquids ? (id !== B.AIR) : (solidOnly ? isSolid(id) : (id !== B.AIR && id !== B.WATER && id !== B.LAVA))) {
      return { x, y, z, id, normal, distance: t };
    }

    if (tMaxX < tMaxY && tMaxX < tMaxZ) {
      x += stepX;
      t = tMaxX;
      tMaxX += tDeltaX;
      normal = [-stepX, 0, 0];
    } else if (tMaxY < tMaxZ) {
      y += stepY;
      t = tMaxY;
      tMaxY += tDeltaY;
      normal = [0, -stepY, 0];
    } else {
      z += stepZ;
      t = tMaxZ;
      tMaxZ += tDeltaZ;
      normal = [0, 0, -stepZ];
    }
  }
  return null;
}

function resetMining() {
  mining.active = false;
  mining.progress = 0;
  mining.hitSoundTimer = 0;
  mining.particleTimer = 0;
  if (breakOverlayMesh) breakOverlayMesh.visible = false;
}

function updateInteraction(dt) {
  const hit = raycastVoxel(getPlayerEyePos(), viewDirection(), 6);
  const mobHit = findMobUnderCrosshair(6.0);
  const blockDistance = hit ? hit.distance : Infinity;

  if (mobHit && mobHit.distance < blockDistance) {
    currentMob = mobHit.mob;
    currentHit = null;
    if (highlight) highlight.visible = false;
    if (mobHighlight) {
      mobHighlight.visible = true;
      mobHighlight.position.set(currentMob.pos.x, currentMob.pos.y + currentMob.height / 2, currentMob.pos.z);
      mobHighlight.scale.set(currentMob.width + 0.12, currentMob.height + 0.12, currentMob.width + 0.12);
    }
  } else {
    currentMob = null;
    currentHit = hit;
    if (mobHighlight) mobHighlight.visible = false;
    if (hit) {
      const def = BLOCKS[hit.id];
      highlight.visible = true;
      if (def && def.shape === 'torch') {
        highlight.scale.set(0.32, 0.78, 0.32);
        highlight.position.set(hit.x + 0.5, hit.y + 0.39, hit.z + 0.5);
      } else if (def && def.shape === 'cross') {
        highlight.scale.set(0.7, 0.85, 0.7);
        highlight.position.set(hit.x + 0.5, hit.y + 0.425, hit.z + 0.5);
      } else if (def && def.shape === 'post') {
        highlight.scale.set(0.42, 1.002, 0.42);
        highlight.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
      } else {
        highlight.scale.set(1, 1, 1);
        highlight.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
      }
    } else {
      highlight.visible = false;
    }
  }

  breakCooldown = Math.max(0, breakCooldown - dt);
  placeCooldown = Math.max(0, placeCooldown - dt);

  /* Анимация и звук поедания еды (0.96 сек, 3 укуса с крошками и хрустом) */
  if (eatingState.active) {
    if (hotbar[slot] !== eatingState.itemId || slot !== eatingState.slotIdx || !player || dead) {
      eatingState.active = false;
    } else {
      eatingState.timer += dt;
      eatingState.biteTimer -= dt;
      const foodDef = ITEMS.get(eatingState.itemId);
      if (eatingState.biteTimer <= 0) {
        eatingState.biteTimer = 0.28;
        if (typeof playEatSound === 'function') playEatSound();
        const eye = getPlayerEyePos();
        const d = viewDirection();
        spawnColoredParticles(eye.x + d.x * 0.45, eye.y - 0.14 + d.y * 0.45, eye.z + d.z * 0.45, (foodDef && foodDef.color) || '#d98a4a', 5, 0.22, 1.3);
      }
      if (eatingState.timer >= eatingState.dur) {
        eatingState.active = false;
        player.hunger = Math.min(20, (player.hunger || 0) + ((foodDef && foodDef.food) || 4));
        consumeHeldItem(1);
        if (typeof renderHungerBar === 'function') renderHungerBar();
        scheduleSave();
      }
    }
  }

  /* ЛКМ: атака верхом на Свити Фокс, слом картины, удар по мобу или ломание блока.
     Оружие/инструменты не входят в бесконечный цикл ударов при зажатии ЛКМ — 1 клик = 1 удар! */
  if (mouseDown[0]) {
    if (ridingCompanion && ridingCompanion.alive) {
      resetMining();
      if (!lmbAttackConsumed && breakCooldown <= 0) {
        lmbAttackConsumed = true;
        triggerHandSwing();
        triggerCompanionRideAttack(ridingCompanion);
        breakCooldown = 0.52;
      }
    } else {
    const pHit = findPaintingUnderCrosshair(5.0);
    if (pHit && (!currentHit || pHit.distance <= currentHit.distance + 0.25) && (!currentMob || pHit.distance <= 5.0)) {
      resetMining();
      if (!lmbAttackConsumed && breakCooldown <= 0) {
        lmbAttackConsumed = true;
        triggerHandSwing();
        breakPainting(pHit.painting);
        breakCooldown = 0.28;
      }
    } else if (currentMob) {
      resetMining();
      if (!lmbAttackConsumed && breakCooldown <= 0) {
        lmbAttackConsumed = true;
        triggerHandSwing();
        attackMob(currentMob);
        breakCooldown = 0.35;
      }
    } else if (currentHit) {
      const { x, y, z, id, normal } = currentHit;
      const def = BLOCKS[id];
      if (!mining.active || mining.x !== x || mining.y !== y || mining.z !== z || mining.id !== id) {
        mining.active = true;
        mining.x = x;
        mining.y = y;
        mining.z = z;
        mining.id = id;
        mining.progress = 0;
        mining.hitSoundTimer = 0;
        mining.particleTimer = 0;
      }

      if ((id === B.BEDROCK && !isCreative()) || !def || (!isCreative() && !Number.isFinite(def.hardness))) {
        if (mining.hitSoundTimer <= 0) {
          triggerHandSwing();
          playBlockSound('hit', B.BEDROCK);
          showToast('Бедрок нельзя сломать');
          mining.hitSoundTimer = 0.45;
        }
        mining.hitSoundTimer -= dt;
        if (breakOverlayMesh) breakOverlayMesh.visible = false;
      } else if (isCreative()) {
        if (breakCooldown <= 0) {
          triggerHandSwing();
          breakBlock();
          resetMining();
          breakCooldown = 0.16;
        }
      } else {
        const harvest = BLOCK_HARVEST[id];
        const heldDef = ITEMS.get(hotbar[slot]);
        let speedMult = 1;
        let canHarvest = !harvest || !harvest.minTier;
        if (harvest && heldDef && heldDef.kind === 'tool') {
          if (heldDef.toolType === harvest.tool) {
            speedMult = heldDef.speed || 1;
            if (!harvest.minTier || heldDef.tier >= harvest.minTier) canHarvest = true;
          } else if (heldDef.toolType === 'sword' && (id === B.LEAVES || id === B.BIRCH_LEAVES || id === B.SPRUCE_LEAVES)) {
            speedMult = 1.5;
          }
        }
        const effectiveHardness = Math.max(0.08, def.hardness * (canHarvest ? 1.5 : 4.2) / speedMult);
        mining.progress += dt / effectiveHardness;
        mining.hitSoundTimer -= dt;
        mining.particleTimer -= dt;

        if (mining.hitSoundTimer <= 0) {
          triggerHandSwing();
          playBlockSound('hit', id);
          mining.hitSoundTimer = 0.17;
        }
        if (mining.particleTimer <= 0) {
          const px = x + 0.5 + normal[0] * 0.52;
          const py = y + 0.5 + normal[1] * 0.52;
          const pz = z + 0.5 + normal[2] * 0.52;
          spawnColoredParticles(px, py, pz, def.color, 2, 0.35, 1.8);
          mining.particleTimer = 0.11;
        }

        if (breakOverlayMesh && crackTextures.length) {
          const stage = clamp(Math.floor(mining.progress * crackTextures.length), 0, crackTextures.length - 1);
          breakOverlayMesh.material.map = crackTextures[stage];
          breakOverlayMesh.material.needsUpdate = true;
          breakOverlayMesh.visible = true;
          if (def.shape === 'post') {
            breakOverlayMesh.scale.set(0.36, 1.006, 0.36);
            breakOverlayMesh.position.set(x + 0.5, y + 0.5, z + 0.5);
          } else if (def.shape === 'cross' || def.shape === 'torch') {
            breakOverlayMesh.scale.set(0.55, 0.72, 0.55);
            breakOverlayMesh.position.set(x + 0.5, y + 0.36, z + 0.5);
          } else {
            breakOverlayMesh.scale.set(1.008, 1.008, 1.008);
            breakOverlayMesh.position.set(x + 0.5, y + 0.5, z + 0.5);
          }
        }

        if (mining.progress >= 1) {
          breakBlock(canHarvest);
          resetMining();
        }
      }
    } else {
      resetMining();
      if (!lmbAttackConsumed && breakCooldown <= 0) {
        lmbAttackConsumed = true;
        triggerHandSwing();
        breakCooldown = 0.28;
      }
    }
    }
  } else if (mining.active) {
    resetMining();
  }

  if (mouseDown[2] && placeCooldown <= 0) {
    const sneaking = !!(keys['ShiftLeft'] || keys['ShiftRight']);
    if (currentMob && currentMob.def && currentMob.def.isCompanion && typeof interactWithCompanion === 'function') {
      if (interactWithCompanion(currentMob)) {
        triggerHandSwing();
        placeCooldown = 0.35;
        return;
      }
    }
    /* Починка Железного голема слитком железа (+25 HP) */
    if (currentMob && currentMob.type === 'iron_golem' && hotbar[slot] === I.IRON_INGOT && currentMob.health < currentMob.maxHealth) {
      currentMob.health = Math.min(currentMob.maxHealth, currentMob.health + 25);
      consumeHeldItem(1);
      if (typeof playGolemRepairSound === 'function') playGolemRepairSound();
      spawnColoredParticles(currentMob.pos.x, currentMob.pos.y + 1.4, currentMob.pos.z, 0xd8e0e8, 12, 0.7, 2.6);
      showToast(`Железный голем починен (${Math.ceil(currentMob.health)}/${currentMob.maxHealth})`);
      triggerHandSwing();
      placeCooldown = 0.35;
      return;
    }
    if (currentHit && (currentHit.id === B.OAK_DOOR || currentHit.id === B.OAK_DOOR_OPEN) && !sneaking) {
      const opening = currentHit.id === B.OAK_DOOR;
      const nextId = opening ? B.OAK_DOOR_OPEN : B.OAK_DOOR;
      setBlock(currentHit.x, currentHit.y, currentHit.z, nextId);
      if (getBlock(currentHit.x, currentHit.y + 1, currentHit.z) === currentHit.id) {
        setBlock(currentHit.x, currentHit.y + 1, currentHit.z, nextId);
      } else if (getBlock(currentHit.x, currentHit.y - 1, currentHit.z) === currentHit.id) {
        setBlock(currentHit.x, currentHit.y - 1, currentHit.z, nextId);
      }
      if (typeof playDoorSound === 'function') playDoorSound(opening);
      triggerHandSwing();
      placeCooldown = 0.25;
      return;
    }
    if (currentHit && (currentHit.id === B.BED || currentHit.id === B.BED_HEAD) && !sneaking) {
      if (currentDimension !== 'overworld') {
        showToast('В этом измерении нельзя спать');
      } else {
        const headX = currentHit.x;
        const headY = currentHit.y;
        const headZ = currentHit.id === B.BED_HEAD ? currentHit.z : currentHit.z - 1;
        spawnPoint.set(headX + 0.5, headY + 0.65, headZ + 0.5);
        if (typeof sunElevation === 'function' && sunElevation() < 0.05) {
          if (!sleepingState.active) {
            const target = 0.04;
            let span = target - worldTime;
            if (span <= 0) span += 1;
            sleepingState.active = true;
            sleepingState.timer = 0;
            sleepingState.dur = 2.6;
            sleepingState.bedX = headX;
            sleepingState.bedY = headY;
            sleepingState.bedZ = headZ + 0.25;
            sleepingState.wakeX = player.pos.x;
            sleepingState.wakeY = Math.max(player.pos.y, headY + 0.6);
            sleepingState.wakeZ = player.pos.z;
            sleepingState.startWorldTime = worldTime;
            sleepingState.advanceSpan = span;
            showToast('Вы ложитесь спать…');
          }
        } else {
          showToast('Точка возрождения установлена (спать можно ночью)');
          saveGame();
        }
      }
      triggerHandSwing();
      placeCooldown = 0.4;
      return;
    }
    if (currentHit && currentHit.id === B.SPAWNER && isSpawnEgg(hotbar[slot])) {
      const egg = SPAWN_EGGS.get(hotbar[slot]);
      if (egg && typeof ensureSpawnerAt === 'function') {
        ensureSpawnerAt(currentHit.x, currentHit.y, currentHit.z, egg.mobType);
        consumeHeldItem(1);
        playSound('spawnEgg');
        spawnColoredParticles(currentHit.x + 0.5, currentHit.y + 0.6, currentHit.z + 0.5, 0xff8c33, 12, 0.7, 2.4);
        showToast(`Спавнер настроен на: ${MOB_TYPES[egg.mobType] ? MOB_TYPES[egg.mobType].name : egg.mobType}`);
        scheduleSave();
        triggerHandSwing();
        placeCooldown = 0.35;
        return;
      }
    }
    if (currentHit && (currentHit.id === B.MINECART_CHEST || currentHit.id === B.CHEST) && !sneaking) {
      if (typeof openChestUI === 'function') {
        openChestUI(currentHit.x, currentHit.y, currentHit.z, currentHit.id === B.MINECART_CHEST);
        triggerHandSwing();
        placeCooldown = 0.38;
        return;
      }
    }
    if (currentHit && (currentHit.id === B.FURNACE || currentHit.id === B.FURNACE_LIT) && !sneaking) {
      if (typeof openFurnaceUI === 'function') {
        openFurnaceUI(currentHit.x, currentHit.y, currentHit.z);
        triggerHandSwing();
        placeCooldown = 0.35;
        return;
      }
    }
    if (currentHit && currentHit.id === B.CRAFTING_TABLE && !sneaking && !isCreative()) {
      openInventory(3);
      placeCooldown = 0.35;
      return;
    }
    if (currentHit && currentHit.id === B.TNT && !sneaking) {
      igniteTnt(currentHit.x, currentHit.y, currentHit.z, 3.0);
      triggerHandSwing();
      placeCooldown = 0.35;
      return;
    }
    const id = hotbar[slot];
    const itemDef = ITEMS.get(id);
    if (itemDef && itemDef.kind === 'food' && player && !eatingState.active && (isCreative() || player.hunger < 20)) {
      eatingState.active = true;
      eatingState.timer = 0;
      eatingState.dur = 0.96;
      eatingState.biteTimer = 0;
      eatingState.itemId = id;
      eatingState.slotIdx = slot;
      placeCooldown = 0.25;
      return;
    }
    if (id === I.BUCKET) {
      if (useEmptyBucket()) triggerHandSwing();
      placeCooldown = 0.28;
      return;
    }
    if (id === I.LAVA_BUCKET) {
      if (useLavaBucket()) triggerHandSwing();
      placeCooldown = 0.28;
      return;
    }
    if (id === I.WHEAT_SEEDS && currentHit) {
      if (currentHit.id === B.FARMLAND && currentHit.normal[1] === 1 && getBlock(currentHit.x, currentHit.y + 1, currentHit.z) === B.AIR) {
        setBlock(currentHit.x, currentHit.y + 1, currentHit.z, B.WHEAT);
        cropPositions.add(`${currentHit.x},${currentHit.y + 1},${currentHit.z}`);
        playBlockSound('place', B.TALL_GRASS);
        consumeHeldItem(1);
        triggerHandSwing();
        placeCooldown = 0.22;
        return;
      }
    }
    if (itemDef && itemDef.kind === 'armor' && !isCreative()) {
      const prev = armorSlots[itemDef.armorSlot];
      armorSlots[itemDef.armorSlot] = invSlots[slot];
      invSlots[slot] = prev || null;
      syncHotbarFromSurvival();
      renderArmorBar();
      updatePlayerModelArmor();
      renderHotbar();
      updateHandBlock();
      playBlockSound('place', B.IRON_BLOCK);
      showToast('Надето: ' + itemDef.name);
      scheduleSave();
      placeCooldown = 0.3;
      return;
    }
    if (itemDef && itemDef.kind === 'tool' && itemDef.toolType === 'hoe' && currentHit) {
      if ((currentHit.id === B.GRASS || currentHit.id === B.DIRT) && getBlock(currentHit.x, currentHit.y + 1, currentHit.z) === B.AIR) {
        setBlock(currentHit.x, currentHit.y, currentHit.z, B.FARMLAND);
        playBlockSound('place', B.FARMLAND);
        damageHeldTool(1);
        triggerHandSwing();
        placeCooldown = 0.25;
        return;
      }
    }
    if (id === I.FLINT_AND_STEEL && currentHit) {
      const ix = currentHit.x + currentHit.normal[0];
      const iy = currentHit.y + currentHit.normal[1];
      const iz = currentHit.z + currentHit.normal[2];
      if (tryIgniteNetherPortal(ix, iy, iz) || tryIgniteSweetiePortal(ix, iy, iz)) {
        damageHeldTool(1);
        triggerHandSwing();
        placeCooldown = 0.35;
        return;
      }
    }
    if (id === I.PAINTING && currentHit) {
      if (placePaintingOnWall()) {
        triggerHandSwing();
        placeCooldown = 0.30;
        return;
      }
    }
    if (id === ITEM_WATER_BUCKET) {
      if (useWaterBucket()) triggerHandSwing();
      placeCooldown = 0.28;
    } else if (isSpawnEgg(id)) {
      if (useSpawnEgg(id)) triggerHandSwing();
      placeCooldown = 0.28;
    } else {
      if (placeBlock()) triggerHandSwing();
      placeCooldown = 0.2;
    }
  }
}

function useWaterBucket() {
  if (!currentHit) return false;
  const hitDef = BLOCKS[currentHit.id];
  const replaceInPlace = hitDef && hitDef.replaceable;
  const x = replaceInPlace ? currentHit.x : currentHit.x + currentHit.normal[0];
  const y = replaceInPlace ? currentHit.y : currentHit.y + currentHit.normal[1];
  const z = replaceInPlace ? currentHit.z : currentHit.z + currentHit.normal[2];
  if (y <= MIN_Y || y > MAX_Y) return false;
  const existing = getBlock(x, y, z);
  if (!canWaterEnter(existing) && existing !== B.WATER) return false;
  waterLevels.delete(waterKey(x, y, z));
  setBlock(x, y, z, B.WATER, true, true, true);
  playBlockSound('place', B.WATER);
  spawnColoredParticles(x + 0.5, y + 0.6, z + 0.5, 0x4a82e8, 8, 0.5, 2.4);
  if (!isCreative()) {
    invSlots[slot] = makeStack(I.BUCKET, 1);
    syncHotbarFromSurvival();
    renderHotbar();
    updateHandBlock();
    scheduleSave();
  }
  return true;
}

function useLavaBucket() {
  if (!currentHit) return false;
  const hitDef = BLOCKS[currentHit.id];
  const replaceInPlace = hitDef && hitDef.replaceable;
  const x = replaceInPlace ? currentHit.x : currentHit.x + currentHit.normal[0];
  const y = replaceInPlace ? currentHit.y : currentHit.y + currentHit.normal[1];
  const z = replaceInPlace ? currentHit.z : currentHit.z + currentHit.normal[2];
  if (y <= MIN_Y || y > MAX_Y) return false;
  const existing = getBlock(x, y, z);
  /* Если вылить ведро лавы прямо под водой — на этом месте сразу образуется Обсидиан */
  if (existing === B.WATER) {
    waterLevels.delete(waterKey(x, y, z));
    setBlock(x, y, z, B.OBSIDIAN, true, true, true);
    if (typeof playLavaFizz === 'function') playLavaFizz();
    spawnColoredParticles(x + 0.5, y + 0.7, z + 0.5, 0xd8dce4, 12, 0.55, 2.4);
    if (!isCreative()) {
      invSlots[slot] = makeStack(I.BUCKET, 1);
      syncHotbarFromSurvival();
      renderHotbar();
      updateHandBlock();
      scheduleSave();
    }
    return true;
  }
  if (!canLavaEnter(existing) && existing !== B.LAVA) return false;
  lavaLevels.delete(waterKey(x, y, z));
  setBlock(x, y, z, B.LAVA, true, true, true);
  playBlockSound('place', B.LAVA);
  spawnColoredParticles(x + 0.5, y + 0.6, z + 0.5, 0xf26419, 8, 0.5, 2.4);
  if (!isCreative()) {
    invSlots[slot] = makeStack(I.BUCKET, 1);
    syncHotbarFromSurvival();
    renderHotbar();
    updateHandBlock();
    scheduleSave();
  }
  return true;
}

function useEmptyBucket() {
  const eye = getPlayerEyePos();
  const dir = viewDirection();
  const hit = raycastVoxel(eye, dir, 5.2, false, true);
  if (!hit) return false;
  if (hit.id !== B.WATER && hit.id !== B.LAVA) return false;
  /* В ведро можно набрать только настоящий источник (lv === 7), а не текущий поток под ним */
  const isSource = hit.id === B.WATER
    ? getWaterLevel(hit.x, hit.y, hit.z) === 7
    : getLavaLevel(hit.x, hit.y, hit.z) === 7;
  if (!isSource) return false;
  const filledId = hit.id === B.WATER ? ITEM_WATER_BUCKET : I.LAVA_BUCKET;
  setBlock(hit.x, hit.y, hit.z, B.AIR, true, true, true);
  playBlockSound('break', hit.id);
  if (isCreative()) {
    hotbar[slot] = filledId;
    renderHotbar();
    updateHandBlock();
    scheduleSave();
  } else {
    const st = invSlots[slot];
    if (st && st.count > 1) {
      st.count -= 1;
      addToInventory(filledId, 1);
    } else {
      invSlots[slot] = makeStack(filledId, 1);
    }
    syncHotbarFromSurvival();
    renderHotbar();
    updateHandBlock();
    scheduleSave();
  }
  return true;
}

function useSpawnEgg(eggId) {
  const egg = SPAWN_EGGS.get(eggId);
  if (!egg || !player) return false;
  const def = MOB_TYPES[egg.mobType];
  if (!def) return false;

  let pos;
  if (currentHit) {
    const x = currentHit.x + currentHit.normal[0] + 0.5;
    const y = currentHit.y + currentHit.normal[1];
    const z = currentHit.z + currentHit.normal[2] + 0.5;
    pos = new THREE.Vector3(x, y, z);
    for (let lift = 0; lift < 4 && collidesMobAt(pos, def.width, def.height); lift++) {
      pos.y += 1;
    }
  } else {
    const dir = viewDirection();
    pos = camera.position.clone().addScaledVector(dir, Math.max(3.2, def.width * 1.5));
    pos.y = Math.floor(pos.y);
  }

  if (pos.y <= MIN_Y || pos.y > MAX_Y - Math.ceil(def.height)) return false;
  if (collidesMobAt(pos, def.width, def.height)) return false;

  const mob = spawnMob(egg.mobType, pos);
  if (!mob) return false;
  mob.persistent = true;
  mob.yaw = Math.atan2(-(player.pos.x - pos.x), -(player.pos.z - pos.z));
  mob.group.rotation.y = mob.yaw;
  spawnColoredParticles(pos.x, pos.y + def.height * 0.5, pos.z, egg.color, 12, 0.7, 3.2);
  playSound('spawnEgg');
  scheduleSave();
  return true;
}

function breakBlock(canHarvest = true) {
  if (!currentHit) return;
  const { x, y, z, id } = currentHit;
  if (id === B.BEDROCK && !isCreative()) {
    playBlockSound('place', B.BEDROCK);
    showToast('Бедрок нельзя сломать');
    return;
  }
  if (setBlock(x, y, z, B.AIR)) {
    if (id === B.NETHER_PORTAL || id === B.SWEETIE_PORTAL || id === B.SWEETIE_RETURN_PORTAL) {
      destroyConnectedPortal(x, y, z, id);
      return;
    }
    spawnBreakParticles(x, y, z, id);
    playBlockSound('break', id);
    if (id === B.OBSIDIAN) {
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        if (getBlock(x + dx, y + dy, z + dz) === B.NETHER_PORTAL) {
          destroyConnectedPortal(x + dx, y + dy, z + dz, B.NETHER_PORTAL);
          break;
        }
      }
    }
    if (id === B.SPAWNER) {
      spawnerStates.delete(`${currentDimension}:${x},${y},${z}`);
    }
    if (id === B.GOLD_FOX_STATUE || id === B.STONE_FOX_STATUE) {
      blockFacings.delete(`${currentDimension}:${x},${y},${z}`);
    }
    if (id === B.BED && getBlock(x, y, z - 1) === B.BED_HEAD) {
      setBlock(x, y, z - 1, B.AIR, true, true, false);
    } else if (id === B.BED_HEAD && getBlock(x, y, z + 1) === B.BED) {
      setBlock(x, y, z + 1, B.AIR, true, true, false);
    }
    if (id === B.OAK_DOOR || id === B.OAK_DOOR_OPEN) {
      if (getBlock(x, y + 1, z) === id) setBlock(x, y + 1, z, B.AIR, true, true, false);
      else if (getBlock(x, y - 1, z) === id) setBlock(x, y - 1, z, B.AIR, true, true, false);
    }
    if (id === B.MINECART_CHEST || id === B.CHEST) {
      const ck = typeof getContainerKey === 'function' ? getContainerKey(x, y, z) : null;
      const savedSlots = ck ? chestInventories.get(ck) : null;
      if (savedSlots) {
        for (const st of savedSlots) {
          if (st) spawnDroppedItem(st.id, st.count, x + 0.5, y + 0.55, z + 0.5, null, 0.3, st.dur);
        }
        chestInventories.delete(ck);
      } else {
        openLootContainer(x, y, z, id, true);
      }
    }
    if (id === B.FURNACE || id === B.FURNACE_LIT) {
      const fk = typeof getContainerKey === 'function' ? getContainerKey(x, y, z) : null;
      const f = fk ? furnaceStates.get(fk) : null;
      if (f) {
        for (const st of f.slots) {
          if (st) spawnDroppedItem(st.id, st.count, x + 0.5, y + 0.55, z + 0.5, null, 0.3, st.dur);
        }
        furnaceStates.delete(fk);
      }
    }
    if (typeof isLogBlock === 'function' && isLogBlock(id) && typeof enqueueLeafDecayAround === 'function') {
      enqueueLeafDecayAround(x, y, z);
    }
    if (!isCreative()) {
      const heldDef = ITEMS.get(hotbar[slot]);
      if (heldDef && heldDef.kind === 'tool') damageHeldTool(1);
      if (canHarvest) {
        if (typeof isLeafBlock === 'function' && isLeafBlock(id) && typeof dropLeafLoot === 'function') {
          dropLeafLoot(id, x, y, z);
        } else {
          const h = BLOCK_HARVEST[id];
          if (h && h.chance !== undefined) {
            if (Math.random() < h.chance) spawnDroppedItem(h.drop, h.count || 1, x + 0.5, y + 0.45, z + 0.5);
          } else if (h && h.drop) {
            spawnDroppedItem(h.drop, h.count || 1, x + 0.5, y + 0.45, z + 0.5);
            if (id === B.WHEAT_3) {
              spawnDroppedItem(I.WHEAT_SEEDS, 1 + ((Math.random() * 3) | 0), x + 0.5, y + 0.45, z + 0.5);
            }
          } else if (BLOCKS[id] && BLOCKS[id].placeable) {
            spawnDroppedItem(id, 1, x + 0.5, y + 0.45, z + 0.5);
          }
        }
      } else {
        showToast('Нужна более прочная кирка');
      }
    }
  }
}

/* ------------------------------------------------------------------
   Физические выпадающие предметы (дроп из блоков, мобов, сундуков и Q)
   ------------------------------------------------------------------ */
const droppedCubeGeomCache = new Map();

function buildDroppedItemMesh(id) {
  const def = BLOCKS[id];
  if (def && def.shape === 'cube' && id !== B.WATER && !ITEMS.has(id) && !SPAWN_EGGS.has(id)) {
    let geom = droppedCubeGeomCache.get(id);
    if (!geom) {
      const builder = new MeshBuilder();
      for (let f = 0; f < 6; f++) {
        const face = FACES[f];
        builder.addFace(-0.5, -0.5, -0.5, face, getTile(id, face.kind, face.dir), null, null);
      }
      geom = builder.toGeometry();
      droppedCubeGeomCache.set(id, geom);
    }
    const mat = new THREE.MeshBasicMaterial({
      map: atlasTexture,
      vertexColors: true,
      transparent: id === B.GLASS,
      opacity: id === B.GLASS ? 0.85 : 1,
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.scale.setScalar(0.26);
    mesh.userData.sharedGeom = true;
    return mesh;
  }

  const c = document.createElement('canvas');
  c.width = c.height = 32;
  drawIcon(c, id);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  const geom = new THREE.PlaneGeometry(0.34, 0.34);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.1,
    side: THREE.DoubleSide,
  });
  return new THREE.Mesh(geom, mat);
}

function spawnDroppedItem(id, count = 1, x = 0, y = 0, z = 0, vel = null, pickupDelay = 0.25, dur = undefined) {
  if (!id || count <= 0 || !scene) return null;
  const mesh = buildDroppedItemMesh(id);
  const pos = new THREE.Vector3(x, y, z);
  mesh.position.copy(pos);
  scene.add(mesh);

  const v = vel ? vel.clone() : new THREE.Vector3(
    (Math.random() - 0.5) * 2.4,
    2.8 + Math.random() * 1.4,
    (Math.random() - 0.5) * 2.4
  );
  const item = {
    id,
    count,
    dur,
    mesh,
    pos,
    vel: v,
    age: 0,
    pickupDelay,
    bobOffset: Math.random() * Math.PI * 2,
  };
  droppedItems.push(item);
  return item;
}

function removeDroppedItemAt(i) {
  const it = droppedItems[i];
  if (!it) return;
  scene.remove(it.mesh);
  if (!it.mesh.userData.sharedGeom && it.mesh.geometry) it.mesh.geometry.dispose();
  if (it.mesh.material) {
    if (it.mesh.material.map && it.mesh.material.map !== atlasTexture) it.mesh.material.map.dispose();
    it.mesh.material.dispose();
  }
  droppedItems.splice(i, 1);
}

function clearDroppedItems() {
  for (let i = droppedItems.length - 1; i >= 0; i--) removeDroppedItemAt(i);
}

function updateDroppedItems(dt) {
  for (let i = droppedItems.length - 1; i >= 0; i--) {
    const it = droppedItems[i];
    it.age += dt;
    if (it.pickupDelay > 0) it.pickupDelay = Math.max(0, it.pickupDelay - dt);
    if (it.age > 300 || it.pos.y < MIN_Y - 12) {
      removeDroppedItemAt(i);
      continue;
    }

    it.vel.y = Math.max(-18, it.vel.y - 18 * dt);
    const nx = it.pos.x + it.vel.x * dt;
    const ny = it.pos.y + it.vel.y * dt;
    const nz = it.pos.z + it.vel.z * dt;

    if (!isSolid(getBlock(Math.floor(nx), Math.floor(it.pos.y), Math.floor(it.pos.z)))) {
      it.pos.x = nx;
    } else {
      it.vel.x *= -0.35;
    }
    if (!isSolid(getBlock(Math.floor(it.pos.x), Math.floor(it.pos.y), Math.floor(nz)))) {
      it.pos.z = nz;
    } else {
      it.vel.z *= -0.35;
    }
    if (!isSolid(getBlock(Math.floor(it.pos.x), Math.floor(ny - 0.14), Math.floor(it.pos.z)))) {
      it.pos.y = ny;
    } else {
      it.pos.y = Math.floor(ny - 0.14) + 1.15;
      it.vel.y = 0;
      const damp = Math.max(0, 1 - 8 * dt);
      it.vel.x *= damp;
      it.vel.z *= damp;
    }

    /* Магнитный подбор игроком */
    if (player && !dead && it.pickupDelay <= 0) {
      const tx = player.pos.x;
      const ty = player.pos.y + 0.9;
      const tz = player.pos.z;
      const dx = tx - it.pos.x;
      const dy = ty - it.pos.y;
      const dz = tz - it.pos.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 2.1) {
        const pull = 10.5 * dt;
        it.pos.x += (dx / (dist || 1)) * pull;
        it.pos.y += (dy / (dist || 1)) * pull;
        it.pos.z += (dz / (dist || 1)) * pull;
      }
      if (dist < 0.78) {
        if (isCreative()) {
          playSound('pickup');
          removeDroppedItemAt(i);
          continue;
        }
        const left = addToInventory(it.id, it.count, it.dur);
        if (left < it.count) {
          playSound('pickup');
          if (left <= 0) {
            removeDroppedItemAt(i);
            continue;
          }
          it.count = left;
        }
      }
    }

    it.mesh.position.set(
      it.pos.x,
      it.pos.y + Math.sin(it.age * 3.6 + it.bobOffset) * 0.06,
      it.pos.z
    );
    it.mesh.rotation.y += dt * 2.1;
    if (it.mesh.material && it.mesh.material.color) {
      it.mesh.material.color.setScalar(dayLightUniform.value);
    }
  }
}

function openLootContainer(x, y, z, blockId, silentEmpty = false) {
  const key = `${x},${y},${z}`;
  if (lootedChests.has(key)) {
    if (!silentEmpty) showToast(blockId === B.MINECART_CHEST ? 'Вагонетка уже пуста' : 'Сундук уже пуст');
    return false;
  }
  lootedChests.add(key);
  scheduleSave();
  playSound('chest');

  const isMinecart = blockId === B.MINECART_CHEST;
  const pool = isMinecart
    ? [
        { id: I.IRON_INGOT, min: 2, max: 5 },
        { id: I.GOLD_INGOT, min: 1, max: 4 },
        { id: I.DIAMOND, min: 1, max: 2 },
        { id: I.COAL, min: 3, max: 8 },
        { id: I.REDSTONE, min: 3, max: 6 },
        { id: I.LAPIS, min: 3, max: 6 },
        { id: B.RAIL, min: 4, max: 10 },
        { id: B.TORCH, min: 3, max: 8 },
        { id: I.IRON_PICKAXE, min: 1, max: 1 },
      ]
    : [
        { id: I.IRON_INGOT, min: 1, max: 4 },
        { id: I.EMERALD, min: 1, max: 3 },
        { id: I.LEATHER, min: 2, max: 4 },
        { id: B.WHEAT, min: 3, max: 7 },
        { id: I.IRON_SWORD, min: 1, max: 1 },
        { id: I.IRON_HELMET, min: 1, max: 1 },
        { id: I.COPPER_INGOT, min: 2, max: 5 },
      ];

  const rolls = 3 + ((Math.random() * 2) | 0);
  for (let r = 0; r < rolls; r++) {
    const entry = pool[(Math.random() * pool.length) | 0];
    const qty = entry.min + ((Math.random() * (entry.max - entry.min + 1)) | 0);
    spawnDroppedItem(entry.id, qty, x + 0.5, y + 0.95, z + 0.5, null, 0.35);
  }
  spawnColoredParticles(x + 0.5, y + 0.85, z + 0.5, 0xf5d056, 12, 0.6, 3.0);
  showToast(isMinecart ? 'Найден лут в вагонетке!' : 'Найден лут в сундуке!');
  return true;
}

/* ------------------------------------------------------------------
   Активация портала в Нижний мир (Огниво) и портала Края (Око Края)
   ------------------------------------------------------------------ */
function isSweetieBossDefeated() {
  return typeof spawnedFoxStructures !== 'undefined' && spawnedFoxStructures.has('sweetie_boss_defeated');
}

function tryIgniteSweetiePortal(ax, ay, az) {
  if (currentDimension !== 'overworld' && currentDimension !== 'sweetie_fox') return false;
  if (getBlock(ax, ay, az) !== B.AIR) return false;
  const isFrame = (id) => id === B.TORII_WOOD || id === B.GOLD_BLOCK || id === B.OBSIDIAN;

  for (const axis of ['x', 'z']) {
    const getAt = (h, y) => axis === 'x' ? getBlock(ax + h, y, az) : getBlock(ax, y, az + h);
    const setAt = (h, y, id) => axis === 'x'
      ? setBlock(ax + h, y, az, id, true, true, false)
      : setBlock(ax, y, az + h, id, true, true, false);

    let minY = ay;
    while (minY > MIN_Y + 2 && getAt(0, minY - 1) === B.AIR && ay - minY < 10) minY--;
    if (!isFrame(getAt(0, minY - 1))) continue;

    let minH = 0;
    while (minH > -10 && getAt(minH - 1, minY) === B.AIR) minH--;
    let maxH = 0;
    while (maxH < 10 && getAt(maxH + 1, minY) === B.AIR) maxH++;
    const width = maxH - minH + 1;
    if (width < 2 || width > 12) continue;

    let maxY = minY;
    while (maxY - minY < 14) {
      let rowAir = true;
      for (let h = minH; h <= maxH; h++) {
        if (getAt(h, maxY + 1) !== B.AIR) { rowAir = false; break; }
      }
      if (!rowAir) break;
      maxY++;
    }
    const height = maxY - minY + 1;
    if (height < 3 || height > 14) continue;

    let valid = true;
    let hasFoxFrame = false;
    for (let h = minH; h <= maxH && valid; h++) {
      const bBot = getAt(h, minY - 1);
      const bTop = getAt(h, maxY + 1);
      if (!isFrame(bBot) || !isFrame(bTop)) valid = false;
      if (bBot === B.TORII_WOOD || bBot === B.GOLD_BLOCK || bTop === B.TORII_WOOD || bTop === B.GOLD_BLOCK) hasFoxFrame = true;
    }
    for (let y = minY; y <= maxY && valid; y++) {
      const bL = getAt(minH - 1, y);
      const bR = getAt(maxH + 1, y);
      if (!isFrame(bL) || !isFrame(bR)) valid = false;
      if (bL === B.TORII_WOOD || bL === B.GOLD_BLOCK || bR === B.TORII_WOOD || bR === B.GOLD_BLOCK) hasFoxFrame = true;
      for (let h = minH; h <= maxH && valid; h++) {
        if (getAt(h, y) !== B.AIR) valid = false;
      }
    }
    if (!valid || !hasFoxFrame) continue;

    if (!isSweetieBossDefeated()) {
      showToast('Сначала победите Гигантскую Свити Фокс, чтобы зажигать порталы Свити Фокс!');
      return false;
    }

    const portalId = currentDimension === 'sweetie_fox' ? B.SWEETIE_RETURN_PORTAL : B.SWEETIE_PORTAL;
    for (let y = minY; y <= maxY; y++) {
      for (let h = minH; h <= maxH; h++) setAt(h, y, portalId);
    }
    spawnColoredParticles(ax + 0.5, ay + 0.5, az + 0.5, 0xff9433, 28, 1.5, 3.4);
    playSound('sweetiePortalActivate');
    showToast(currentDimension === 'sweetie_fox' ? 'Портал возврата снова активирован!' : 'Портал в измерение Свити Фокс активирован!');
    return true;
  }
  return false;
}

function tryIgniteNetherPortal(ax, ay, az) {
  if (getBlock(ax, ay, az) !== B.AIR) return false;

  for (const axis of ['x', 'z']) {
    const getAt = (h, y) => axis === 'x' ? getBlock(ax + h, y, az) : getBlock(ax, y, az + h);
    const setAt = (h, y, id) => axis === 'x'
      ? setBlock(ax + h, y, az, id, true, true, false)
      : setBlock(ax, y, az + h, id, true, true, false);

    let minY = ay;
    while (minY > MIN_Y + 2 && getAt(0, minY - 1) === B.AIR && ay - minY < 10) minY--;
    if (getAt(0, minY - 1) !== B.OBSIDIAN) continue;

    let minH = 0;
    while (minH > -10 && getAt(minH - 1, minY) === B.AIR) minH--;
    let maxH = 0;
    while (maxH < 10 && getAt(maxH + 1, minY) === B.AIR) maxH++;
    const width = maxH - minH + 1;
    if (width < 2 || width > 12) continue;

    let maxY = minY;
    while (maxY - minY < 14) {
      let rowAir = true;
      for (let h = minH; h <= maxH; h++) {
        if (getAt(h, maxY + 1) !== B.AIR) { rowAir = false; break; }
      }
      if (!rowAir) break;
      maxY++;
    }
    const height = maxY - minY + 1;
    if (height < 3 || height > 14) continue;

    let valid = true;
    for (let h = minH; h <= maxH && valid; h++) {
      if (getAt(h, minY - 1) !== B.OBSIDIAN || getAt(h, maxY + 1) !== B.OBSIDIAN) valid = false;
    }
    for (let y = minY; y <= maxY && valid; y++) {
      if (getAt(minH - 1, y) !== B.OBSIDIAN || getAt(maxH + 1, y) !== B.OBSIDIAN) valid = false;
      for (let h = minH; h <= maxH && valid; h++) {
        if (getAt(h, y) !== B.AIR) valid = false;
      }
    }
    if (!valid) continue;

    for (let y = minY; y <= maxY; y++) {
      for (let h = minH; h <= maxH; h++) setAt(h, y, B.NETHER_PORTAL);
    }
    spawnColoredParticles(ax + 0.5, ay + 0.5, az + 0.5, 0xa84aff, 24, 1.4, 3.2);
    playSound('netherPortalActivate');
    showToast('Портал в Нижний мир активирован!');
    return true;
  }
  return false;
}

function destroyConnectedPortal(startX, startY, startZ, portalId) {
  const visited = new Set();
  const queue = [[startX, startY, startZ]];
  visited.add(`${startX},${startY},${startZ}`);
  const dirtyChunks = new Set();
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  let broken = 0;

  while (queue.length > 0 && broken < 400) {
    const [x, y, z] = queue.shift();
    if (getBlock(x, y, z) === portalId) {
      setBlock(x, y, z, B.AIR, true, false, false);
      broken++;
      dirtyChunks.add(`${Math.floor(x / CHUNK_SIZE)},${Math.floor(z / CHUNK_SIZE)}`);
      spawnColoredParticles(x + 0.5, y + 0.5, z + 0.5, portalId === B.NETHER_PORTAL ? 0xa84aff : 0xff8c33, 5, 0.7, 2.5);
    }
    for (const [dx, dy, dz] of dirs) {
      const nx = x + dx, ny = y + dy, nz = z + dz;
      const k = `${nx},${ny},${nz}`;
      if (visited.has(k)) continue;
      if (getBlock(nx, ny, nz) === portalId) {
        visited.add(k);
        queue.push([nx, ny, nz]);
      }
    }
  }

  for (const ck of dirtyChunks) {
    const [cx, cz] = ck.split(',').map(Number);
    const ch = chunks.get(ck);
    if (ch && ch.built) buildChunkMesh(cx, cz);
  }
  playSound('portalBreak');
  showToast(portalId === B.NETHER_PORTAL ? 'Портал в Нижний мир разрушен' : 'Портал Свити Фокс разрушен');
  return broken;
}

function findPaintingUnderCrosshair(maxDist = 5.0) {
  if (!camera || !paintings.length) return null;
  const ray = new THREE.Ray(camera.position.clone(), viewDirection());
  const box = new THREE.Box3();
  const pt = new THREE.Vector3();
  let best = null;
  let bestDist = maxDist;
  for (const g of paintings) {
    const u = g.userData || {};
    const w = u.w || 2;
    const h = u.h || 2;
    const facing = u.facing || 'south';
    const hx = (facing === 'south' || facing === 'north') ? w * 0.5 : 0.14;
    const hz = (facing === 'east' || facing === 'west') ? w * 0.5 : 0.14;
    const hy = h * 0.5;
    box.min.set(g.position.x - hx, g.position.y - hy, g.position.z - hz);
    box.max.set(g.position.x + hx, g.position.y + hy, g.position.z + hz);
    const hit = ray.intersectBox(box, pt);
    if (!hit) continue;
    const d = camera.position.distanceTo(hit);
    if (d < bestDist) {
      bestDist = d;
      best = g;
    }
  }
  return best ? { painting: best, distance: bestDist } : null;
}

function breakPainting(group) {
  const idx = paintings.indexOf(group);
  if (idx < 0) return false;
  const pos = group.position.clone();
  const rec = group.userData && group.userData.savedRecord;
  scene.remove(group);
  group.traverse((ch) => {
    if (ch.geometry) ch.geometry.dispose();
  });
  paintings.splice(idx, 1);

  if (rec) {
    const list = placedPaintingsByDim[currentDimension];
    const rIdx = list ? list.indexOf(rec) : -1;
    if (rIdx >= 0) list.splice(rIdx, 1);
  }
  spawnColoredParticles(pos.x, pos.y, pos.z, 0xc9962c, 10, 0.9, 2.6);
  playBlockSound('break', B.PLANKS);
  if (!isCreative()) spawnDroppedItem(I.PAINTING, 1, pos.x, pos.y, pos.z);
  scheduleSave();
  return true;
}

function checkPaintingsSupport() {
  for (let i = paintings.length - 1; i >= 0; i--) {
    const g = paintings[i];
    const blocks = g && g.userData && g.userData.backingBlocks;
    if (!Array.isArray(blocks) || blocks.length === 0) continue;
    let hasAnySolid = false;
    for (const [bx, by, bz] of blocks) {
      if (isSolid(getBlock(bx, by, bz))) {
        hasAnySolid = true;
        break;
      }
    }
    if (!hasAnySolid) breakPainting(g);
  }
}

function placePaintingOnWall() {
  if (!currentHit || typeof spawnPainting !== 'function') return false;
  const [nx, ny, nz] = currentHit.normal;
  if (ny !== 0) {
    showToast('Картину можно повесить только на стену');
    return false;
  }
  const facing = nz === 1 ? 'south' : nz === -1 ? 'north' : nx === 1 ? 'east' : 'west';
  const variant = Math.floor(Math.random() * PAINTING_COUNT);
  const sz = PAINTING_SIZES[variant] || { w: 2, h: 2 };
  const w = sz.w;
  const h = sz.h;

  /* Привязка к целой сетке блоков (целое число блоков в ширину и высоту) */
  const y0 = currentHit.y - Math.floor((h - 1) / 2);
  const py = y0 + h * 0.5;
  let px, pz;
  if (facing === 'south' || facing === 'north') {
    const x0 = currentHit.x - Math.floor((w - 1) / 2);
    px = x0 + w * 0.5;
    pz = facing === 'south' ? currentHit.z + 1.045 : currentHit.z - 0.045;
  } else {
    const z0 = currentHit.z - Math.floor((w - 1) / 2);
    pz = z0 + w * 0.5;
    px = facing === 'east' ? currentHit.x + 1.045 : currentHit.x - 0.045;
  }

  const rec = { x: px, y: py, z: pz, facing, variant, w, h };
  spawnPainting(px, py, pz, facing, variant, w, h, rec);
  placedPaintingsByDim[currentDimension].push(rec);
  consumeHeldItem(1);
  playBlockSound('place', B.PLANKS);
  scheduleSave();
  showToast(`Повешена картина Свити Фокс (${w}×${h})`);
  return true;
}

function tryActivateSweetiePortalNear(sx, sy, sz) {
  const ft = typeof getFoxTemplePos === 'function' ? getFoxTemplePos() : null;
  if (!ft || currentDimension !== 'overworld') return false;
  if (Math.abs(sx - ft.x) > 8 || Math.abs(sz - ft.z) > 8) return false;

  const pedestals = [[-4, -1], [4, -1], [-4, 1], [4, 1]];
  for (const [px, pz] of pedestals) {
    if (getBlock(ft.x + px, ft.y + 2, ft.z + pz) !== B.GOLD_FOX_STATUE) return false;
  }

  for (let dy = 2; dy <= 4; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      setBlock(ft.x + dx, ft.y + dy, ft.z, B.SWEETIE_PORTAL, true, true, false);
    }
  }
  spawnColoredParticles(ft.x + 0.5, ft.y + 3.0, ft.z + 0.5, 0xff9433, 36, 2.4, 4.0);
  spawnColoredParticles(ft.x + 0.5, ft.y + 3.0, ft.z + 0.5, 0xff9ec4, 24, 2.0, 3.5);
  playSound('sweetiePortalActivate');
  showToast('Портал в измерение Свити Фокс активирован!');
  return true;
}

function tryActivateSweetieAltar(cx, cy, cz) {
  /* Симметричный алтарь призыва Свити Фокс (считается от уровня площадки y0 = cy - 1 и выше):
     - В центре y0: 5 Золотых блоков в форме X ((0,0) и (±1,±1)) + 4 Красной шерсти в форме + ((±1,0),(0,±1))
     - По краям 5×5 на y0: Алое дерево тории (под обсидиановыми колоннами допускается также Обсидиан)
     - По 4 углам: ступенчатые обсидиановые постаменты (1 блок на (±1,±2) и (±2,±1), 2 блока на (±2,±2))
       и 12 Золотых статуй лис на их вершинах (по 3 в каждом углу) */
  const y0 = cy - 1;

  /* 1. Внутренний квадрат 3×3: 5 Золотых блоков (X) и 4 Красной шерсти (+) */
  if (getBlock(cx, y0, cz) !== B.GOLD_BLOCK) {
    showToast('Алтарь не завершён: под ядром должен быть Золотой блок');
    return false;
  }
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    if (getBlock(cx + dx, y0, cz + dz) !== B.GOLD_BLOCK) {
      showToast('Алтарь не завершён: по диагоналям вокруг центра нужны 4 Золотых блока');
      return false;
    }
  }
  for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    if (getBlock(cx + dx, y0, cz + dz) !== B.WOOL_RED) {
      showToast('Алтарь не завершён: вокруг золотого центра нужен крест из 4 блоков Красной шерсти');
      return false;
    }
  }

  /* 2. Внешний край 5×5 на уровне y0: Алое дерево тории */
  for (const [dx, dz] of [[0, -2], [0, 2], [-2, 0], [2, 0]]) {
    if (getBlock(cx + dx, y0, cz + dz) !== B.TORII_WOOD) {
      showToast('Алтарь не завершён: по краям площадки 5×5 нужно Алое дерево тории');
      return false;
    }
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (const [dx, dz] of [[sx * 1, sz * 2], [sx * 2, sz * 1], [sx * 2, sz * 2]]) {
        const b = getBlock(cx + dx, y0, cz + dz);
        if (b !== B.TORII_WOOD && b !== B.OBSIDIAN) {
          showToast('Алтарь не завершён: под обсидиановыми постаментами должно быть Алое дерево тории');
          return false;
        }
      }
    }
  }

  /* 3. 4 угловых ступенчатых постамента из Обсидиана и 12 Золотых статуй лис сверху */
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      /* Две нижние ступени (обсидиан на y0+1, золотая статуя лисы на y0+2) */
      for (const [dx, dz] of [[sx * 1, sz * 2], [sx * 2, sz * 1]]) {
        if (getBlock(cx + dx, y0 + 1, cz + dz) !== B.OBSIDIAN) {
          showToast('Алтарь не завершён: проверьте обсидиановые постаменты по углам');
          return false;
        }
        if (getBlock(cx + dx, y0 + 2, cz + dz) !== B.GOLD_FOX_STATUE) {
          showToast('Алтарь не завершён: на всех 12 обсидиановых постаментах нужны Золотые статуи лис');
          return false;
        }
      }
      /* Высокий угловой столб (обсидиан на y0+1 и y0+2, золотая статуя лисы на y0+3) */
      const ux = cx + sx * 2;
      const uz = cz + sz * 2;
      if (getBlock(ux, y0 + 1, uz) !== B.OBSIDIAN || getBlock(ux, y0 + 2, uz) !== B.OBSIDIAN) {
        showToast('Алтарь не завершён: в 4 углах обсидиановые столбы должны быть высотой 2 блока');
        return false;
      }
      if (getBlock(ux, y0 + 3, uz) !== B.GOLD_FOX_STATUE) {
        showToast('Алтарь не завершён: на 4 высоких угловых столбах нужны Золотые статуи лис');
        return false;
      }
    }
  }

  /* Алтарь полностью собран! Убираем ядро и призываем маленькую Свити Фокс (компаньон ур. 1) */
  setBlock(cx, cy, cz, B.AIR, true, true, false);
  spawnColoredParticles(cx + 0.5, cy + 0.6, cz + 0.5, 0xff9ec4, 32, 1.8, 3.8);
  spawnColoredParticles(cx + 0.5, cy + 0.6, cz + 0.5, 0xffb84d, 28, 1.6, 3.5);
  playSound('sweetiePortalActivate');

  const comp = spawnMob('companion_sweetie_fox', new THREE.Vector3(cx + 0.5, cy, cz + 0.5));
  if (comp) {
    comp.persistent = true;
    comp.companionLevel = 1;
    comp.companionAffinity = 0;
    comp.companionXp = 0;
    comp.companionAwakeTimer = 7.5;
    comp.companionAwakeStage = 0;
    if (typeof applyCompanionScale === 'function') applyCompanionScale(comp);
    if (player) {
      comp.yaw = Math.atan2(-(player.pos.x - comp.pos.x), -(player.pos.z - comp.pos.z));
      comp.group.rotation.y = comp.yaw;
    }
  }
  showToast('Алтарь активирован! Маленькая Свити Фокс освобождена из ядра!');
  if (typeof saveGame === 'function') saveGame();
  else scheduleSave();
  return true;
}

function placeBlock() {
  if (!currentHit) return false;
  const id = hotbar[slot];
  const def = BLOCKS[id];
  if (!def || !def.placeable) return false;

  /* Если кликнули прямо по заменяемой высокой траве — заменяем её на месте */
  const hitDef = BLOCKS[currentHit.id];
  const replaceInPlace = hitDef && hitDef.replaceable && id !== currentHit.id;
  const x = replaceInPlace ? currentHit.x : currentHit.x + currentHit.normal[0];
  const y = replaceInPlace ? currentHit.y : currentHit.y + currentHit.normal[1];
  const z = replaceInPlace ? currentHit.z : currentHit.z + currentHit.normal[2];

  if (y <= MIN_Y || y > MAX_Y) return false;
  const existing = getBlock(x, y, z);
  const existingDef = BLOCKS[existing];
  if (existing !== B.AIR && existing !== B.WATER && !(existingDef && existingDef.replaceable && existing !== id)) {
    return false;
  }
  if (def.needsSupport) {
    const below = getBlock(x, y - 1, z);
    if (id === B.CACTUS) {
      if (below !== B.SAND && below !== B.CACTUS) return false;
    } else if (id === B.WHEAT) {
      if (below !== B.FARMLAND && below !== B.DIRT && below !== B.GRASS) return false;
    } else if (def.shape === 'cross') {
      if (below !== B.GRASS && below !== B.DIRT && below !== B.SNOW && below !== B.FARMLAND) return false;
    } else if (!isSolid(below)) {
      return false;
    }
  }
  if (id === B.BED) {
    if (getBlock(x, y, z - 1) !== B.AIR) {
      showToast('Для кровати нужно свободное место 2×1');
      return false;
    }
  }
  if (def.solid && blockIntersectsPlayer(x, y, z)) return false;

  if (id === B.GOLD_FOX_STATUE || id === B.STONE_FOX_STATUE) {
    /* При установке статуя лисы всегда смотрит прямо на игрока */
    const ddx = player.pos.x - (x + 0.5);
    const ddz = player.pos.z - (z + 0.5);
    const facing = Math.abs(ddx) > Math.abs(ddz) ? (ddx > 0 ? 3 : 2) : (ddz > 0 ? 1 : 0);
    blockFacings.set(`${currentDimension}:${x},${y},${z}`, facing);
  }
  if (setBlock(x, y, z, id)) {
    playBlockSound('place', id);
    consumeHeldItem(1);
    if (id === B.BED) {
      setBlock(x, y, z - 1, B.BED_HEAD, true, true, false);
    }
    if (id === B.OAK_DOOR && getBlock(x, y + 1, z) === B.AIR) {
      setBlock(x, y + 1, z, B.OAK_DOOR, true, true, false);
    }
    if (typeof isSaplingBlock === 'function' && isSaplingBlock(id)) {
      cropPositions.add(`${x},${y},${z}`);
    }
    if (id === B.SPAWNER && typeof ensureSpawnerAt === 'function') {
      ensureSpawnerAt(x, y, z);
    }
    if (id === B.SPONGE) {
      absorbWaterWithSponge(x, y, z);
    } else if (id === B.WET_SPONGE && currentDimension === 'nether') {
      setBlock(x, y, z, B.SPONGE);
      if (typeof playLavaFizz === 'function') playLavaFizz();
      spawnColoredParticles(x + 0.5, y + 0.7, z + 0.5, 0xd8dce4, 12, 0.55, 2.2);
      showToast('Мокрая губка мгновенно высохла в Нижнем мире!');
    }
    if (id === B.GOLD_FOX_STATUE) {
      tryActivateSweetiePortalNear(x, y, z);
    } else if (id === B.SWEETIE_CORE) {
      tryActivateSweetieAltar(x, y, z);
    }
    return true;
  }
  return false;
}

function pickBlock() {
  if (!isCreative()) {
    if (!currentHit) return;
    const targetId = currentHit.id;
    for (let i = 0; i < 9; i++) {
      if (invSlots[i] && invSlots[i].id === targetId) {
        selectSlot(i);
        return;
      }
    }
    return;
  }
  if (currentMob) {
    const eggId = MOB_TYPE_TO_EGG.get(currentMob.type);
    if (eggId !== undefined) {
      hotbar[slot] = eggId;
      scheduleSave();
      renderHotbar();
      renderInventory();
      updateHandBlock();
      showToast(getItemName(eggId));
    }
    return;
  }
  if (!currentHit) return;
  const id = currentHit.id;
  if (!BLOCKS[id] || !BLOCKS[id].placeable) return;
  hotbar[slot] = id;
  scheduleSave();
  renderHotbar();
  renderInventory();
  updateHandBlock();
  showToast(BLOCKS[id].name);
}
