'use strict';

/* ============================================================
   CUBECRAFT — Физика игрока, коллизии, плавание, урон, полёт и возрождение
   ============================================================ */

/* ------------------------------------------------------------------
   Игрок и физика
   ------------------------------------------------------------------ */
function collidesAABB(minX, minY, minZ, maxX, maxY, maxZ) {
  const x0 = Math.floor(minX + 1e-6);
  const x1 = Math.floor(maxX - 1e-6);
  const y0 = Math.floor(minY + 1e-6);
  const y1 = Math.floor(maxY - 1e-6);
  const z0 = Math.floor(minZ + 1e-6);
  const z1 = Math.floor(maxZ - 1e-6);

  for (let y = y0; y <= y1; y++) {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        if (isSolid(getBlock(x, y, z))) return true;
      }
    }
  }
  return false;
}

function collidesAtPoint(p) {
  return collidesAABB(
    p.x - P_HALF, p.y, p.z - P_HALF,
    p.x + P_HALF, p.y + P_HEIGHT, p.z + P_HALF
  );
}

function collidesMobAt(pos, width, height) {
  const half = width / 2;
  return collidesAABB(
    pos.x - half, pos.y, pos.z - half,
    pos.x + half, pos.y + height, pos.z + half
  );
}

function blockIntersectsPlayer(bx, by, bz) {
  if (!player) return false;
  const p = player.pos;
  return (
    p.x + P_HALF > bx && p.x - P_HALF < bx + 1 &&
    p.y + P_HEIGHT > by && p.y < by + 1 &&
    p.z + P_HALF > bz && p.z - P_HALF < bz + 1
  );
}

function hasGroundSupportAt(x, y, z) {
  return collidesAABB(
    x - P_HALF, y - 0.15, z - P_HALF,
    x + P_HALF, y - 0.01, z + P_HALF
  );
}

function moveAxis(axis, amount, preventDrop = false) {
  if (!amount) return false;
  const steps = Math.max(1, Math.ceil(Math.abs(amount) / 0.15));
  const inc = amount / steps;

  for (let i = 0; i < steps; i++) {
    const prev = player.pos[axis];
    player.pos[axis] += inc;
    if (collidesAtPoint(player.pos)) {
      player.pos[axis] = prev;
      if (axis === 'y') {
        if (inc < 0) player.onGround = true;
        player.vel.y = 0;
      } else {
        player.vel[axis] = 0;
      }
      return true;
    }
    if (preventDrop && axis !== 'y' && !hasGroundSupportAt(player.pos.x, player.pos.y, player.pos.z)) {
      player.pos[axis] = prev;
      player.vel[axis] = 0;
      return true;
    }
  }
  return false;
}

function isTouchingCactus(pos, halfW, height) {
  const x0 = Math.floor(pos.x - halfW - 0.04);
  const x1 = Math.floor(pos.x + halfW + 0.04);
  const y0 = Math.floor(pos.y + 0.02);
  const y1 = Math.floor(pos.y + height - 0.02);
  const z0 = Math.floor(pos.z - halfW - 0.04);
  const z1 = Math.floor(pos.z + halfW + 0.04);
  for (let y = y0; y <= y1; y++) {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        if (getBlock(x, y, z) === B.CACTUS) return true;
      }
    }
  }
  return false;
}

function createPlayer() {
  player = {
    pos: new THREE.Vector3(0, 40, 0),
    vel: new THREE.Vector3(),
    yaw: 0,
    bodyYaw: 0,
    pitch: -0.08,
    onGround: false,
    flying: false,
    sprinting: false,
    sneaking: false,
    eyeHeight: EYE_HEIGHT,
    jumpCooldown: 0,
    inWater: false,
    headInWater: false,
    fallStartY: null,
    health: 20,
    hunger: 20,
    exhaustion: 0,
    starveTimer: 0,
    oxygen: 15,
    maxOxygen: 15,
    drownTimer: 0,
    lastDamage: -100,
    regen: 0,
    invuln: 0,
  };
}

function getPlayerEyePos() {
  if (!player) return new THREE.Vector3();
  const eh = Number.isFinite(player.eyeHeight) ? player.eyeHeight : EYE_HEIGHT;
  return new THREE.Vector3(player.pos.x, player.pos.y + eh, player.pos.z);
}

function updatePlayer(dt) {
  if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
  if (player.jumpCooldown > 0) player.jumpCooldown = Math.max(0, player.jumpCooldown - dt);

  /* Анимация сна на кровати: игрок плавно ложится, небо и ночь быстро прокручиваются до утра */
  if (typeof sleepingState !== 'undefined' && sleepingState.active) {
    sleepingState.timer += dt;
    const t = clamp(sleepingState.timer / sleepingState.dur, 0, 1);
    const blend = Math.min(1, 7.5 * dt);
    player.vel.set(0, 0, 0);
    player.pos.x += (sleepingState.bedX + 0.5 - player.pos.x) * blend;
    player.pos.y += (sleepingState.bedY + 0.56 - player.pos.y) * blend;
    player.pos.z += (sleepingState.bedZ + 0.5 - player.pos.z) * blend;
    const targetEye = t < 0.85 ? 0.36 : EYE_HEIGHT;
    player.eyeHeight += (targetEye - player.eyeHeight) * blend;
    player.pitch += (0.28 - player.pitch) * Math.min(1, 4 * dt);

    /* Быстрая прокрутка ночи к рассвету (worldTime = 0.04) */
    const ease = t < 0.15 ? 0 : clamp((t - 0.15) / 0.72, 0, 1);
    worldTime = (sleepingState.startWorldTime + sleepingState.advanceSpan * ease) % 1;
    if (typeof updateSky === 'function') updateSky(0, false);
    if (ui.sleepOverlay) {
      ui.sleepOverlay.style.opacity = String(Math.sin(t * Math.PI) * 0.78);
    }

    if (sleepingState.timer >= sleepingState.dur) {
      sleepingState.active = false;
      worldTime = 0.04;
      player.pos.set(sleepingState.wakeX, sleepingState.wakeY, sleepingState.wakeZ);
      player.eyeHeight = EYE_HEIGHT;
      player.health = Math.min(20, player.health + 4);
      if (ui.sleepOverlay) ui.sleepOverlay.style.opacity = '0';
      if (typeof updateSky === 'function') updateSky(0, false);
      renderHearts();
      showToast('Доброе утро! Вы выспались');
      saveGame();
    }
    return;
  }

  /* Когда игрок едет на голове компаньона Свити Фокс — управление и позиция идут через неё */
  if (ridingCompanion && ridingCompanion.alive && !ridingCompanion.dying) {
    player.sneaking = false;
    player.sprinting = false;
    player.flying = false;
    player.eyeHeight += (EYE_HEIGHT - player.eyeHeight) * Math.min(1, 16 * dt);
    return;
  } else if (ridingCompanion) {
    ridingCompanion = null;
  }

  const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  const wish = new THREE.Vector3();

  const moveFwd = !!keys['KeyW'] && !keys['KeyS'];
  if (keys['KeyW']) wish.add(forward);
  if (keys['KeyS']) wish.sub(forward);
  if (keys['KeyD']) wish.add(right);
  if (keys['KeyA']) wish.sub(right);
  if (wish.lengthSq() > 0) wish.normalize();

  const shiftDown = !!(keys['ShiftLeft'] || keys['ShiftRight']);
  const ctrlDown = !!(keys['ControlLeft'] || keys['ControlRight']);

  /* Как в оригинальном Minecraft: Shift = приседание (в полёте — спуск), Ctrl или двойной W = спринт */
  player.sneaking = !player.flying && shiftDown;
  if (ctrlDown && moveFwd && !player.sneaking) player.sprinting = true;
  if (!moveFwd || player.sneaking) player.sprinting = false;

  const targetEye = player.sneaking ? 1.27 : EYE_HEIGHT;
  player.eyeHeight += (targetEye - player.eyeHeight) * Math.min(1, 16 * dt);

  const wasInWater = player.inWater;
  const feet = getBlock(Math.floor(player.pos.x), Math.floor(player.pos.y + 0.2), Math.floor(player.pos.z));
  const head = getBlock(Math.floor(player.pos.x), Math.floor(player.pos.y + player.eyeHeight), Math.floor(player.pos.z));
  player.inWater = feet === B.WATER || head === B.WATER;
  player.headInWater = head === B.WATER;
  if (player.inWater && !wasInWater && Math.abs(player.vel.y) > 2.5) playSound('splash');

  /* Точные скорости Minecraft Java Edition (блоков/сек) */
  const maxSpeed = player.flying
    ? (player.sprinting ? 21.78 : 10.89)
    : player.inWater
      ? (player.sprinting ? 4.4 : 2.6)
      : player.sneaking
        ? 1.295
        : (player.sprinting ? 5.612 : 4.317);

  /* Инерция и контроль: чёткий на земле, лёгкий дрейф в воздухе и плавный в полёте */
  const accel = player.flying ? 9.5 : player.inWater ? 5.5 : player.onGround ? 18.0 : 3.2;
  const blend = Math.min(1, accel * dt);
  if (wish.lengthSq() > 0) {
    player.vel.x += (wish.x * maxSpeed - player.vel.x) * blend;
    player.vel.z += (wish.z * maxSpeed - player.vel.z) * blend;
  } else {
    const drag = player.flying ? 7.5 : player.inWater ? 4.5 : player.onGround ? 16.0 : 1.4;
    const damp = Math.max(0, 1 - drag * dt);
    player.vel.x *= damp;
    player.vel.z *= damp;
  }

  /* Плавное расширение FOV при спринте (как в оригинальном Minecraft) */
  if (camera) {
    const targetFov = (player.sprinting && wish.lengthSq() > 0) ? 80 : 72;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, 10 * dt);
      camera.updateProjectionMatrix();
    }
  }

  if (jumpBuffer > 0) jumpBuffer -= dt;

  if (player.flying) {
    const up = keys['Space'] ? 1 : 0;
    const down = shiftDown ? 1 : 0;
    const targetVy = (up - down) * (player.sprinting ? 14 : 9);
    player.vel.y += (targetVy - player.vel.y) * Math.min(1, 10 * dt);
  } else if (player.inWater) {
    /* Оригинальная физика воды Minecraft: плавное погружение, плавание вверх на Пробел,
       удержание у поверхности без «прыжков по воде» и выход на берег при упоре в стенку */
    const waist = getBlock(Math.floor(player.pos.x), Math.floor(player.pos.y + 0.9), Math.floor(player.pos.z));
    const aboveWater = waist !== B.WATER && !player.headInWater;
    player.vel.y -= 4.2 * dt;
    player.vel.y *= Math.exp(-3.4 * dt);

    if (keys['Space']) {
      if (aboveWater) {
        /* У самой поверхности: плавно держимся на плаву; выпрыгиваем только при упоре в берег */
        let againstShore = false;
        if (wish.lengthSq() > 0.01) {
          const probe = new THREE.Vector3(player.pos.x + wish.x * 0.42, player.pos.y + 0.15, player.pos.z + wish.z * 0.42);
          const probeTop = new THREE.Vector3(probe.x, player.pos.y + 1.15, probe.z);
          if (collidesAtPoint(probe) && !collidesAtPoint(probeTop)) againstShore = true;
        }
        if (againstShore) {
          player.vel.y = 6.2;
        } else {
          player.vel.y = Math.min(player.vel.y + 8.5 * dt, 1.35);
        }
      } else {
        /* Под водой: плавный подъём вверх */
        player.vel.y = Math.min(player.vel.y + 15.0 * dt, 2.85);
      }
    } else if (shiftDown) {
      /* Ныряние глубже на Shift */
      player.vel.y = Math.max(player.vel.y - 9.5 * dt, -3.2);
    }
    player.vel.y = clamp(player.vel.y, -3.6, 6.4);
  } else {
    /* Гравитация и прыжок Minecraft (~1.25 блока в высоту + импульс при спринт-прыжке) */
    player.vel.y -= 32.0 * dt;
    const wantJump = (jumpBuffer > 0 || keys['Space']) && player.onGround && player.jumpCooldown <= 0;
    if (wantJump) {
      player.vel.y = 8.95;
      player.onGround = false;
      jumpBuffer = 0;
      player.jumpCooldown = 0.14;
      if (player.sprinting && wish.lengthSq() > 0) {
        player.vel.x += forward.x * 2.1;
        player.vel.z += forward.z * 2.1;
      }
    }
    player.vel.y = Math.max(-78.4, player.vel.y);
  }

  const wasOnGround = player.onGround;
  const preventDrop = player.sneaking && wasOnGround && !player.inWater && !player.flying;
  player.onGround = false;
  moveAxis('y', player.vel.y * dt, false);
  const hitX = moveAxis('x', player.vel.x * dt, preventDrop);
  const hitZ = moveAxis('z', player.vel.z * dt, preventDrop);
  if ((hitX || hitZ) && !preventDrop && Math.hypot(player.vel.x, player.vel.z) < 0.8) {
    player.sprinting = false;
  }

  if (player.pos.y < MIN_Y - 12) {
    player.pos.copy(spawnPoint);
    player.vel.set(0, 0, 0);
    damagePlayer(4);
  }

  /* Урон от падения и вытаптывание вспаханной земли */
  if (player.onGround || player.inWater || player.flying) {
    if (!wasOnGround && player.onGround && !player.inWater && !player.flying) {
      const fx = Math.floor(player.pos.x);
      const fy = Math.floor(player.pos.y - 0.15);
      const fz = Math.floor(player.pos.z);
      if (getBlock(fx, fy, fz) === B.FARMLAND) {
        const fk = `${fx},${fy},${fz}`;
        const hits = (farmlandJumps.get(fk) || 0) + 1;
        if (hits >= 3) {
          farmlandJumps.delete(fk);
          setBlock(fx, fy, fz, B.DIRT);
          playBlockSound('break', B.DIRT);
          spawnBreakParticles(fx, fy, fz, B.DIRT);
          const above = getBlock(fx, fy + 1, fz);
          if (above === B.WHEAT || above === B.WHEAT_1 || above === B.WHEAT_2 || above === B.WHEAT_3) {
            setBlock(fx, fy + 1, fz, B.AIR);
            if (!isCreative() && typeof spawnDroppedItem === 'function') {
              spawnDroppedItem(I.WHEAT_SEEDS, 1, fx + 0.5, fy + 1.3, fz + 0.5);
            }
          }
        } else {
          farmlandJumps.set(fk, hits);
        }
      }
    }
    if (player.fallStartY !== null && player.onGround && !player.inWater && !player.flying) {
      const fall = player.fallStartY - player.pos.y;
      if (fall > 3.6) damagePlayer(Math.min(18, Math.floor(fall - 3)));
    }
    player.fallStartY = null;
  } else if (player.fallStartY === null) {
    player.fallStartY = player.pos.y;
  } else if (player.pos.y > player.fallStartY) {
    player.fallStartY = player.pos.y;
  }

  /* Шаги и покачивание руки */
  if (player.onGround && !player.inWater) {
    const hs = Math.hypot(player.vel.x, player.vel.z);
    stepDistance += hs * dt;
    if (hs > 0.35) handBobPhase += hs * dt * 2.1;
    if (hs > 0.6 && stepDistance > 2.4) {
      stepDistance = 0;
      const under = getBlock(Math.floor(player.pos.x), Math.floor(player.pos.y - 0.12), Math.floor(player.pos.z));
      playBlockSound('step', under);
    }
  } else {
    stepDistance = 0;
  }

  /* Кислород под водой и колючки кактуса */
  if (player.headInWater && !player.flying) {
    const prevBubbles = Math.ceil((player.oxygen / player.maxOxygen) * 10);
    player.oxygen = Math.max(0, player.oxygen - dt);
    const nextBubbles = Math.ceil((player.oxygen / player.maxOxygen) * 10);
    if (nextBubbles !== prevBubbles) {
      playSound('bubble');
      renderBubbles();
    }
    if (player.oxygen <= 0) {
      player.drownTimer += dt;
      if (player.drownTimer >= 1.2) {
        player.drownTimer = 0;
        damagePlayer(2);
      }
    }
  } else if (player.oxygen < player.maxOxygen) {
    player.oxygen = Math.min(player.maxOxygen, player.oxygen + dt * 4.5);
    player.drownTimer = 0;
    renderBubbles();
  }

  if (!player.flying && player.invuln <= 0 && isTouchingCactus(player.pos, P_HALF, P_HEIGHT)) {
    damagePlayer(1);
  }

  /* Лава (урон от огня в выживании) и порталы (Нижний мир / Край) */
  if (portalCooldown > 0) portalCooldown = Math.max(0, portalCooldown - dt);
  const footBlock = getBlock(Math.floor(player.pos.x), Math.floor(player.pos.y + 0.25), Math.floor(player.pos.z));
  const bodyBlock = getBlock(Math.floor(player.pos.x), Math.floor(player.pos.y + 1.0), Math.floor(player.pos.z));
  if ((footBlock === B.LAVA || bodyBlock === B.LAVA) && !isCreative() && !player.flying) {
    lavaDamageTimer += dt;
    if (lavaDamageTimer >= 0.55) {
      lavaDamageTimer = 0;
      damagePlayer(4);
    }
  } else {
    lavaDamageTimer = 0;
  }

  const inNetherPortal = footBlock === B.NETHER_PORTAL || bodyBlock === B.NETHER_PORTAL;
  const inSweetiePortal = footBlock === B.SWEETIE_PORTAL || bodyBlock === B.SWEETIE_PORTAL;
  const inSweetieReturn = footBlock === B.SWEETIE_RETURN_PORTAL || bodyBlock === B.SWEETIE_RETURN_PORTAL;

  if ((inNetherPortal || inSweetiePortal || inSweetieReturn) && portalCooldown <= 0) {
    const pType = inSweetieReturn ? 'sweetie_return' : inSweetiePortal ? 'sweetie' : 'nether';
    if (!portalTravelSoundPlayed) {
      portalTravelSoundPlayed = true;
      portalActiveType = pType;
      playSound('portalTravel');
    }
    portalTimer = Math.min(1.45, portalTimer + dt);
    const pct = clamp(portalTimer / 1.35, 0, 1);

    if (Math.random() < dt * 16) {
      spawnColoredParticles(
        player.pos.x, player.pos.y + 1.0, player.pos.z,
        pType === 'nether' ? 0xb85cff : 0xff8c33, 2, 0.8, 1.8
      );
    }

    if (ui.portalOverlay) {
      ui.portalOverlay.classList.toggle('sweetie', pType !== 'nether');
      ui.portalOverlay.style.opacity = String(Math.min(0.95, pct * 1.1));
      const wobble = Math.sin(portalAnimTime * 9.5) * 3.5 * pct;
      const sc = 1 + pct * 0.08 + Math.sin(portalAnimTime * 6) * 0.02 * pct;
      ui.portalOverlay.style.transform = `scale(${sc.toFixed(3)}) rotate(${wobble.toFixed(2)}deg)`;
    }
    if (camera) {
      camera.fov = 72 + pct * 16 + Math.sin(portalAnimTime * 11) * 2.5 * pct;
      camera.updateProjectionMatrix();
    }

    if (portalTimer >= 1.35) {
      portalTimer = 0;
      portalTravelSoundPlayed = false;
      portalCooldown = 3.2;
      if (ui.portalOverlay) {
        ui.portalOverlay.style.opacity = '0';
        ui.portalOverlay.style.transform = '';
      }
      if (camera) {
        camera.fov = 72;
        camera.updateProjectionMatrix();
      }
      if (typeof enterDimension === 'function') {
        if (pType === 'sweetie') enterDimension('sweetie_fox');
        else if (pType === 'sweetie_return') enterDimension('overworld');
        else enterDimension(currentDimension === 'nether' ? 'overworld' : 'nether');
      }
    }
  } else {
    if (portalTimer > 0) {
      portalTimer = Math.max(0, portalTimer - dt * 2.5);
      if (portalTimer === 0) portalTravelSoundPlayed = false;
    }
    if (ui.portalOverlay && ui.portalOverlay.style.opacity !== '0') {
      const pct = clamp(portalTimer / 1.35, 0, 1);
      ui.portalOverlay.style.opacity = pct > 0.01 ? String(pct) : '0';
      if (pct <= 0.01) ui.portalOverlay.style.transform = '';
    }
  }

  /* Регенерация и шкала голода (как в оригинальном Minecraft) */
  const diffPreset = typeof getDifficultyPreset === 'function' ? getDifficultyPreset() : { regenRate: 1, dmgMult: 1 };
  if (!isCreative() && !dead) {
    const hsNow = Math.hypot(player.vel.x, player.vel.z);
    if (diffPreset.peaceful) {
      if (player.hunger < 20) {
        player.hunger = 20;
        if (typeof renderHungerBar === 'function') renderHungerBar();
      }
    } else {
      if (player.sprinting && hsNow > 1.0) player.exhaustion += dt * 0.28;
      else if (hsNow > 0.5) player.exhaustion += dt * 0.04;
      if (!player.onGround && !player.flying && player.vel.y > 4) player.exhaustion += dt * 0.35;
      if (player.exhaustion >= 4.0) {
        player.exhaustion -= 4.0;
        if (player.hunger > 0) {
          player.hunger = Math.max(0, player.hunger - 1);
          if (typeof renderHungerBar === 'function') renderHungerBar();
        }
      }
      if (player.hunger <= 0) {
        player.sprinting = false;
        player.starveTimer = (player.starveTimer || 0) + dt;
        const minHp = (difficulty === 'hard' || difficulty === 'hardcore') ? 0 : 1;
        if (player.starveTimer >= 4.0 && player.health > minHp) {
          player.starveTimer = 0;
          damagePlayer(1);
        }
      } else {
        player.starveTimer = 0;
      }
    }
  }

  const now = performance.now() / 1000;
  const canRegen = diffPreset.peaceful || (player.hunger >= 18 && now - player.lastDamage > 6);
  if (!dead && player.health > 0 && player.health < 20 && canRegen) {
    player.regen += dt * (diffPreset.regenRate || 1);
    if (player.regen > 3) {
      player.regen = 0;
      player.health = Math.min(20, player.health + 1);
      if (!diffPreset.peaceful && !isCreative()) player.exhaustion += 1.2;
      renderHearts();
    }
  }
}

function damagePlayer(amount) {
  if (!player || isCreative() || player.flying || dead || amount <= 0 || player.invuln > 0) return false;
  const diffPreset = typeof getDifficultyPreset === 'function' ? getDifficultyPreset() : { dmgMult: 1, peaceful: false };
  if (diffPreset.peaceful) return false;
  const scaled = Math.max(1, Math.round(amount * (diffPreset.dmgMult || 1)));
  const def = getArmorDefense();
  const mitigated = def > 0 ? Math.max(1, Math.round(scaled * (1 - def * 0.04))) : scaled;
  if (def > 0) damageArmor(1);
  player.health = Math.max(0, player.health - mitigated);
  player.lastDamage = performance.now() / 1000;
  player.regen = 0;
  player.invuln = 0.6;
  renderHearts(true);
  triggerDamageFlash();
  playSound('hurt');
  if (player.health <= 0) die();
  return true;
}

function triggerDamageFlash() {
  if (!ui.damageFlash) return;
  ui.damageFlash.classList.add('visible');
  clearTimeout(damageFlashTimer);
  damageFlashTimer = setTimeout(() => {
    if (ui.damageFlash) ui.damageFlash.classList.remove('visible');
  }, 90);
}

function die() {
  if (dead) return;
  dead = true;
  playing = false;
  player.health = 0;
  renderHearts();
  if (document.pointerLockElement) document.exitPointerLock();
  hideOverlay(ui.pause);
  hideOverlay(ui.inventory);
  showOverlay(ui.death);
}

function respawn() {
  dead = false;
  player.health = 20;
  player.hunger = 20;
  player.exhaustion = 0;
  player.starveTimer = 0;
  player.oxygen = player.maxOxygen;
  player.drownTimer = 0;
  renderBubbles();
  if (typeof renderHungerBar === 'function') renderHungerBar();
  player.invuln = 2;
  player.vel.set(0, 0, 0);
  player.flying = false;
  player.fallStartY = null;
  let y = spawnPoint.y;
  const test = new THREE.Vector3(spawnPoint.x, y, spawnPoint.z);
  while (collidesAtPoint(test) && y < MAX_Y - 3) {
    y += 1;
    test.y = y;
  }
  player.pos.set(spawnPoint.x, y, spawnPoint.z);
  renderHearts();
  hideOverlay(ui.death);
  if (unlockedPlay) {
    playing = true;
  } else {
    requestLock();
    setTimeout(() => {
      if (!document.pointerLockElement && !dead && !unlockedPlay) showOverlay(ui.pause);
    }, 300);
  }
}

function toggleFly() {
  if (!player || dead) return;
  if (!isCreative()) return;
  player.flying = !player.flying;
  player.vel.y = 0;
  player.fallStartY = null;
  showToast(player.flying ? 'Полёт включён' : 'Полёт выключен');
}
