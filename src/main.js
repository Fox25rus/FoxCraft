'use strict';

/* ============================================================
   CUBECRAFT — Ввод, точка спавна, камера, инициализация и главный цикл animate
   ============================================================ */

/* ------------------------------------------------------------------
   Ввод
   ------------------------------------------------------------------ */
function bindEvents() {
  window.addEventListener('keydown', (e) => {
    const activeEl = document.activeElement;
    const typingInput = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA');
    if (typingInput) {
      if (chatOpen && activeEl === ui.chatInput) {
        if (e.code === 'Escape') {
          e.preventDefault();
          closeChat(true);
        } else if (e.code === 'Enter') {
          e.preventDefault();
          submitChatCommand(ui.chatInput.value);
          ui.chatInput.value = '';
          closeChat(true);
        }
        return;
      }
      if (e.code === 'Escape') activeEl.blur();
      return;
    }

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) {
      e.preventDefault();
    }

    keys[e.code] = true;

    if (e.code.startsWith('Digit')) {
      const n = Number(e.code.slice(5));
      if (n >= 1 && n <= 9) {
        if (inventoryOpen && hoveredInvTarget) {
          hotbarSwapHovered(n - 1);
        } else if (playing || inventoryOpen) {
          selectSlot(n - 1);
        }
      }
    }

    if (e.code === 'KeyQ' && !e.repeat && started && !dead && (playing || inventoryOpen)) {
      dropItemFromInventoryOrHand(!!(e.ctrlKey || e.metaKey));
    }

    if (e.code === 'KeyW' && !e.repeat && playing && player) {
      const now = performance.now();
      if (now - lastWTap < 280 && !player.sneaking) {
        player.sprinting = true;
        lastWTap = 0;
      } else {
        lastWTap = now;
      }
    }

    if (e.code === 'Space' && !e.repeat && playing) {
      const now = performance.now();
      if (now - lastSpaceTap < 300) {
        toggleFly();
        lastSpaceTap = 0;
      } else {
        lastSpaceTap = now;
      }
      jumpBuffer = 0.14;
    }

    if (e.code === 'KeyF' && !e.repeat && playing) toggleFly();

    if ((e.code === 'KeyT' || e.code === 'Slash') && !e.repeat && playing && started && !dead) {
      e.preventDefault();
      openChat(e.code === 'Slash' ? '/' : '');
      return;
    }

    if (e.code === 'KeyE' && !e.repeat && started && !dead) {
      if (activeChestKey || activeFurnaceKey) closeContainerModals();
      else if (inventoryOpen) closeInventory();
      else if (playing) openInventory();
    }

    if (e.code === 'Escape') {
      if (companionWheelOpen) {
        e.preventDefault();
        closeCompanionWheel(true);
        return;
      }
      if (activeChestKey || activeFurnaceKey) {
        closeContainerModals();
        return;
      }
      if (inventoryOpen) {
        closeInventory();
      } else if (unlockedPlay && playing && !dead) {
        playing = false;
        draggingLook = false;
        mouseDown[0] = mouseDown[1] = mouseDown[2] = false;
        showOverlay(ui.pause);
        saveGame();
      } else if (!started) {
        if (ui.createWorld && !ui.createWorld.classList.contains('hidden')) {
          showMenuScreen('worlds');
        } else if (
          (ui.worlds && !ui.worlds.classList.contains('hidden')) ||
          (ui.credits && !ui.credits.classList.contains('hidden')) ||
          (ui.skinScreen && !ui.skinScreen.classList.contains('hidden')) ||
          (ui.exitScreen && !ui.exitScreen.classList.contains('hidden'))
        ) {
          showMenuScreen('menu');
        }
      }
    }

    if (e.code === 'F3') {
      e.preventDefault();
      ui.debug.classList.toggle('hidden');
      if (!ui.debug.classList.contains('hidden')) updateDebug();
    }

    if (e.code === 'F5' && started && worldLoaded) {
      e.preventDefault();
      cameraMode = (cameraMode + 1) % 3;
      thirdPerson = cameraMode !== 0;
      const labels = ['Вид от 1-го лица', 'Вид от 3-го лица (сзади)', 'Вид от 3-го лица (спереди)'];
      showToast(labels[cameraMode]);
    }

    if (e.code === 'KeyM' && !e.repeat) {
      muted = !muted;
      showToast(muted ? 'Звук выключен' : 'Звук включён');
    }

    if (e.code === 'KeyG' && !e.repeat && started && worldLoaded && !inventoryOpen && !dead) {
      if (companionWheelOpen) {
        closeCompanionWheel(true);
      } else {
        const target = ridingCompanion || (currentMob && currentMob.def && currentMob.def.isCompanion ? currentMob : mobs.find((m) => m.alive && m.def && m.def.isCompanion && m.companionLevel >= 7 && m.pos.distanceTo(player.pos) < 20));
        if (target && (target.companionLevel || 1) >= 7) openCompanionWheel(target);
      }
    }
  });

  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  window.addEventListener('blur', () => {
    for (const key of Object.keys(keys)) keys[key] = false;
    mouseDown[0] = mouseDown[1] = mouseDown[2] = false;
    lmbAttackConsumed = false;
    draggingLook = false;
    endInvDrag();
  });

  document.addEventListener('mousedown', (e) => {
    if (!playing || inventoryOpen || activeChestKey || activeFurnaceKey || companionWheelOpen || dead) return;
    if (unlockedPlay && e.target !== canvas) return;
    mouseDown[e.button] = true;
    if (unlockedPlay) {
      draggingLook = true;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
    }
    if (e.button === 0) { breakCooldown = 0; lmbAttackConsumed = false; }
    if (e.button === 2) placeCooldown = 0;
    if (e.button === 1) {
      e.preventDefault();
      pickBlock();
    }
  });

  window.addEventListener('mouseup', (e) => {
    mouseDown[e.button] = false;
    if (e.button === 0) lmbAttackConsumed = false;
    if (!mouseDown[0] && !mouseDown[2]) draggingLook = false;
    endInvDrag();
  });
  window.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('mousemove', (e) => {
    if (inventoryOpen || activeChestKey || activeFurnaceKey) {
      if ((cursorItem || creativePickedId) && ui.cursorSlot) {
        ui.cursorSlot.style.left = e.clientX + 'px';
        ui.cursorSlot.style.top = e.clientY + 'px';
      }
      if (typeof showItemTooltip === 'function' && typeof hideItemTooltip === 'function') {
        const el = e.target && e.target.closest ? e.target.closest('.inv-item, .inv-slot, .armor-slot, .craft-slot') : null;
        if (el) {
          const tip = el.dataset.tooltip || el.title || '';
          if (tip) showItemTooltip(tip, e.clientX, e.clientY);
          else hideItemTooltip();
        } else {
          hideItemTooltip();
        }
      }
    } else if (typeof hideItemTooltip === 'function') {
      hideItemTooltip();
    }
    if (!playing) return;
    const sens = 0.0022 * mouseSensitivity;
    if (document.pointerLockElement === canvas) {
      player.yaw -= e.movementX * sens;
      player.pitch -= e.movementY * sens;
      player.pitch = clamp(player.pitch, -Math.PI / 2 + 0.01, Math.PI / 2 - 0.01);
    } else if (unlockedPlay && draggingLook) {
      const dx = e.clientX - lastDragX;
      const dy = e.clientY - lastDragY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      player.yaw -= dx * sens * 1.4;
      player.pitch -= dy * sens * 1.4;
      player.pitch = clamp(player.pitch, -Math.PI / 2 + 0.01, Math.PI / 2 - 0.01);
    }
  });

  let wheelAccum = 0;
  let lastWheelTime = 0;
  window.addEventListener('wheel', (e) => {
    if (!playing) return;
    const now = performance.now();
    if (now - lastWheelTime > 160) wheelAccum = 0;
    lastWheelTime = now;
    wheelAccum += e.deltaY;
    const threshold = 95;
    if (Math.abs(wheelAccum) >= threshold) {
      selectSlot(slot + (wheelAccum > 0 ? 1 : -1));
      wheelAccum = 0;
    }
  }, { passive: true });

  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === canvas;
    if (locked) {
      unlockedPlay = false;
      playing = true;
      hideOverlay(ui.menu);
      hideOverlay(ui.worlds);
      hideOverlay(ui.createWorld);
      hideOverlay(ui.credits);
      hideOverlay(ui.exitScreen);
      hideOverlay(ui.pause);
      hideOverlay(ui.inventory);
      hideOverlay(ui.chestModal);
      hideOverlay(ui.furnaceModal);
      hideOverlay(ui.companionWheel);
      hideOverlay(ui.death);
      if (ui.lockHint) ui.lockHint.classList.add('hidden');
      setHUDVisible(true);
      inventoryOpen = false;
      activeChestKey = null;
      activeFurnaceKey = null;
      companionWheelOpen = false;
      companionWheelTarget = null;
    } else if (!unlockedPlay) {
      playing = false;
      mouseDown[0] = mouseDown[1] = mouseDown[2] = false;
      if (started && worldLoaded && !inventoryOpen && !activeChestKey && !activeFurnaceKey && !chatOpen && !companionWheelOpen && !dead) showOverlay(ui.pause);
      saveGame();
    }
  });

  document.addEventListener('pointerlockerror', () => {
    showLockHint('Не удалось захватить мышь. Нажмите «Играть» ещё раз или продолжите без захвата.', true);
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) saveGame();
  });
  window.addEventListener('beforeunload', saveGame);

  ui.playBtn.addEventListener('click', () => {
    ensureAudio();
    showMenuScreen('worlds');
  });

  if (ui.creditsBtn) {
    ui.creditsBtn.addEventListener('click', () => showMenuScreen('credits'));
  }
  if (ui.skinBtn) {
    ui.skinBtn.addEventListener('click', () => showMenuScreen('skin'));
  }
  if (ui.skinBackBtn) {
    ui.skinBackBtn.addEventListener('click', () => showMenuScreen('menu'));
  }
  if (ui.skinUploadBtn && ui.skinFileInput) {
    ui.skinUploadBtn.addEventListener('click', () => ui.skinFileInput.click());
    ui.skinFileInput.addEventListener('change', () => {
      const file = ui.skinFileInput.files && ui.skinFileInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const cleanName = (file.name || 'Мой скин').replace(/\.[^.]+$/, '').slice(0, 18) || 'Мой скин';
        loadCustomSkinFromDataUrl(String(reader.result || ''), cleanName, true);
      };
      reader.readAsDataURL(file);
      ui.skinFileInput.value = '';
    });
  }
  if (ui.exitBtn) {
    ui.exitBtn.addEventListener('click', () => {
      if (worldLoaded && currentWorldId) saveGame();
      try { window.close(); } catch (_) {}
      showMenuScreen('exit');
    });
  }
  if (ui.worldsBackBtn) {
    ui.worldsBackBtn.addEventListener('click', () => showMenuScreen('menu'));
  }
  if (ui.createWorldBtn) {
    ui.createWorldBtn.addEventListener('click', () => showMenuScreen('createWorld'));
  }
  if (ui.creditsBackBtn) {
    ui.creditsBackBtn.addEventListener('click', () => showMenuScreen('menu'));
  }
  if (ui.exitReturnBtn) {
    ui.exitReturnBtn.addEventListener('click', () => showMenuScreen('menu'));
  }
  if (ui.cwCancelBtn) {
    ui.cwCancelBtn.addEventListener('click', () => showMenuScreen('worlds'));
  }
  if (ui.cwRandomSeedBtn) {
    ui.cwRandomSeedBtn.addEventListener('click', () => {
      if (ui.cwSeed) ui.cwSeed.value = String((Math.random() * 1e9) | 0);
      if (ui.cwSeedPresets) {
        for (const el of ui.cwSeedPresets.children) el.classList.remove('active');
      }
    });
  }

  if (ui.cwSeedPresets) {
    ui.cwSeedPresets.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-seed]');
      if (!btn) return;
      for (const el of ui.cwSeedPresets.children) el.classList.toggle('active', el === btn);
      if (ui.cwSeed) ui.cwSeed.value = btn.dataset.seed || '';
      if (ui.cwName && btn.dataset.name) ui.cwName.value = btn.dataset.name;
    });
  }

  const bindCreateChips = (container, onPick) => {
    if (!container) return;
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-val]');
      if (!btn) return;
      for (const el of container.children) el.classList.toggle('active', el === btn);
      onPick(btn.dataset.val);
    });
  };
  bindCreateChips(ui.cwGameMode, (v) => { createOpts.gameMode = v === 'creative' ? 'creative' : 'survival'; });
  bindCreateChips(ui.cwDifficulty, (v) => {
    createOpts.difficulty = DIFFICULTY_PRESETS[v] ? v : 'normal';
    createOpts.peacefulMode = createOpts.difficulty === 'peaceful';
  });
  bindCreateChips(ui.cwVillages, (v) => { createOpts.villagesEnabled = v === 'true'; });

  if (ui.cwRenderDist) {
    ui.cwRenderDist.addEventListener('input', () => {
      renderDistance = clamp(Number(ui.cwRenderDist.value), 3, 32);
      if (ui.cwRenderDistValue) ui.cwRenderDistValue.textContent = String(renderDistance);
      if (ui.renderDistRange) ui.renderDistRange.value = String(renderDistance);
      if (ui.renderDistValue) ui.renderDistValue.textContent = String(renderDistance);
      saveGlobalSettings();
    });
  }

  if (ui.cwSubmitBtn) {
    ui.cwSubmitBtn.addEventListener('click', () => {
      const id = createWorldRecord({
        name: ui.cwName ? ui.cwName.value : '',
        seedRaw: ui.cwSeed ? ui.cwSeed.value : '',
        gameMode: createOpts.gameMode,
        difficulty: createOpts.difficulty || 'normal',
        peacefulMode: createOpts.peacefulMode,
        worldTime: createOpts.worldTime,
        villagesEnabled: createOpts.villagesEnabled,
      });
      enterWorldAndPlay(id);
    });
  }

  if (ui.fallbackPlayBtn) {
    ui.fallbackPlayBtn.addEventListener('click', () => {
      ensureAudio();
      enterUnlockedPlay();
    });
  }

  ui.resumeBtn.addEventListener('click', () => {
    ensureAudio();
    if (unlockedPlay) {
      enterUnlockedPlay();
    } else {
      requestLock();
    }
  });

  if (ui.renderDistRange) {
    ui.renderDistRange.addEventListener('input', () => {
      renderDistance = clamp(Number(ui.renderDistRange.value), 3, 32);
      if (ui.renderDistValue) ui.renderDistValue.textContent = String(renderDistance);
      updateSky(0, false);
      scheduleSave();
    });
  }

  if (ui.sensRange) {
    ui.sensRange.addEventListener('input', () => {
      mouseSensitivity = clamp(Number(ui.sensRange.value), 0.5, 2.0);
      if (ui.sensValue) ui.sensValue.textContent = mouseSensitivity.toFixed(1) + '×';
      scheduleSave();
    });
  }

  if (ui.timeChips) {
    ui.timeChips.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-time]');
      if (!btn) return;
      const t = Number(btn.dataset.time);
      if (Number.isFinite(t)) {
        worldTime = ((t % 1) + 1) % 1;
        updateSky(0, false);
        updateDebug();
        scheduleSave();
        showToast('Время: ' + clockString());
      }
    });
  }

  if (ui.pauseGameModeChips) {
    ui.pauseGameModeChips.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-mode]');
      if (!btn) return;
      setGameMode(btn.dataset.mode);
    });
  }

  if (ui.pauseDifficultyChips) {
    ui.pauseDifficultyChips.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-diff]');
      if (!btn) return;
      setDifficulty(btn.dataset.diff);
    });
  }

  if (ui.recipeBookToggleBtn) {
    ui.recipeBookToggleBtn.addEventListener('click', () => {
      setRecipeBookOpen(!recipeBookOpen);
    });
  }

  if (ui.invTabs) {
    ui.invTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-cat]');
      if (!btn) return;
      switchCreativeCategory(btn.dataset.cat || 'all');
    });
  }

  if (ui.creativeTrashBtn) {
    ui.creativeTrashBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      if (!isCreative()) return;
      if (e.shiftKey) {
        invSlots.fill(null);
        armorSlots.fill(null);
        craftSlots.fill(null);
        hotbar.fill(0);
        cursorItem = null;
        creativePickedId = 0;
        playBlockSound('step', B.GRAVEL);
        showToast('Инвентарь очищен');
        refreshSurvivalAll();
      } else if (cursorItem) {
        cursorItem = null;
        playBlockSound('step', B.GRAVEL);
        refreshSurvivalAll();
      }
    });
  }

  if (ui.invSearch) {
    ui.invSearch.addEventListener('input', () => {
      invSearchQuery = ui.invSearch.value || '';
      buildInventoryUI();
    });
  }

  if (ui.toMenuBtn) {
    ui.toMenuBtn.addEventListener('click', returnToMainMenu);
  }

  if (ui.inventory) {
    ui.inventory.addEventListener('mousedown', (e) => {
      if (e.target === ui.inventory && inventoryOpen && (cursorItem || creativePickedId)) {
        dropItemFromInventoryOrHand(true);
      }
    });
  }

  ui.invCloseBtn.addEventListener('click', closeInventory);
  if (ui.chestCloseBtn) ui.chestCloseBtn.addEventListener('click', () => closeContainerModals());
  if (ui.furnaceCloseBtn) ui.furnaceCloseBtn.addEventListener('click', () => closeContainerModals());
  ui.respawnBtn.addEventListener('click', respawn);
}

/* ------------------------------------------------------------------
   Поиск точки спавна
   ------------------------------------------------------------------ */
function findSpawnColumn() {
  let fallback = null;
  for (let r = 0; r <= 96; r += 4) {
    const steps = Math.max(1, Math.floor(r * Math.PI / 2));
    for (let i = 0; i < steps; i++) {
      const angle = (i / steps) * Math.PI * 2 + r * 0.61;
      const x = Math.round(Math.cos(angle) * r);
      const z = Math.round(Math.sin(angle) * r);
      const h = terrainHeight(x, z);
      if (h <= SEA_LEVEL + 1 || h >= MAX_Y - 16) continue;

      const top = getBlock(x, h, z);
      if ((top === B.GRASS || top === B.SAND || top === B.SNOW || top === B.DIRT) &&
          isPassableFlora(getBlock(x, h + 1, z)) &&
          isPassableFlora(getBlock(x, h + 2, z)) &&
          isPassableFlora(getBlock(x, h + 3, z))) {
        if (!fallback) fallback = { x, z, y: h + 1 };
        const clearFront =
          isPassableFlora(getBlock(x, h + 1, z - 1)) &&
          isPassableFlora(getBlock(x, h + 2, z - 1)) &&
          isPassableFlora(getBlock(x, h + 2, z - 2)) &&
          isPassableFlora(getBlock(x, h + 3, z - 1));
        if (clearFront) return { x, z, y: h + 1 };
      }
    }
  }
  return fallback || { x: 0, z: 0, y: terrainHeight(0, 0) + 2 };
}

function updateCamera() {
  if (!player) return;
  const eyeX = player.pos.x;
  const eyeY = player.pos.y + (Number.isFinite(player.eyeHeight) ? player.eyeHeight : EYE_HEIGHT);
  const eyeZ = player.pos.z;
  if (cameraMode === 1 && worldLoaded && started) {
    /* 3-е лицо сзади */
    const back = viewDirection().multiplyScalar(-1);
    const hit = raycastVoxel(new THREE.Vector3(eyeX, eyeY, eyeZ), back, 4.0, true);
    const dist = hit ? Math.max(0.6, hit.distance - 0.25) : 3.8;
    camera.position.set(eyeX + back.x * dist, eyeY + back.y * dist + 0.15, eyeZ + back.z * dist);
    camera.rotation.set(player.pitch, player.yaw, 0);
  } else if (cameraMode === 2 && worldLoaded && started) {
    /* 3-е лицо спереди (камера смотрит на лицо персонажа) */
    const fwd = viewDirection();
    const hit = raycastVoxel(new THREE.Vector3(eyeX, eyeY, eyeZ), fwd, 4.0, true);
    const dist = hit ? Math.max(0.6, hit.distance - 0.25) : 3.6;
    camera.position.set(eyeX + fwd.x * dist, eyeY + fwd.y * dist + 0.12, eyeZ + fwd.z * dist);
    camera.lookAt(eyeX, eyeY - 0.12, eyeZ);
  } else {
    /* 1-е лицо */
    camera.position.set(eyeX, eyeY, eyeZ);
    camera.rotation.set(player.pitch, player.yaw, 0);
  }
}

/* ------------------------------------------------------------------
   Инициализация и игровой цикл
   ------------------------------------------------------------------ */
function init() {
  loadGlobalSettings();
  loadWorldsIndex();
  buildAtlas();
  initScene();
  initPreviewWorld();
  initUI();
  bindEvents();
  showMenuScreen('menu');

  console.log('[FOXCRAFT] ready, saved worlds:', worldsIndex.length);

  let last = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.0001, (now - last) / 1000));
    last = now;

    const active = worldLoaded && started && !dead && playing && !inventoryOpen && !activeChestKey && !activeFurnaceKey && !chatOpen;

    if (active) {
      if (unlockedPlay) {
        const turnSpeed = 2.0 * mouseSensitivity * dt;
        if (keys['ArrowLeft']) player.yaw += turnSpeed;
        if (keys['ArrowRight']) player.yaw -= turnSpeed;
        if (keys['ArrowUp']) player.pitch = clamp(player.pitch + turnSpeed * 0.75, -Math.PI / 2 + 0.01, Math.PI / 2 - 0.01);
        if (keys['ArrowDown']) player.pitch = clamp(player.pitch - turnSpeed * 0.75, -Math.PI / 2 + 0.01, Math.PI / 2 - 0.01);
      }
      updatePlayer(dt);
      updateMobs(dt);
      updateArrows(dt);
      updatePrimedTnts(dt);
      updateDroppedItems(dt);
      updateWaterPhysics(dt);
      if (typeof updateLavaPhysics === 'function') updateLavaPhysics(dt);
      if (typeof updateSpawners === 'function') updateSpawners(dt);
      if (typeof updateWorldTicks === 'function') updateWorldTicks(dt);
      updateMobSpawning(dt);
      /* Падающие розовые лепестки в Вишнёвой роще */
      if (Math.random() < dt * 7 && biomeAt(Math.floor(player.pos.x), Math.floor(player.pos.z)).id === 'cherry_grove') {
        spawnColoredParticles(
          player.pos.x + (Math.random() - 0.5) * 14,
          player.pos.y + 4 + Math.random() * 5,
          player.pos.z + (Math.random() - 0.5) * 14,
          Math.random() < 0.5 ? 0xf7a8cc : 0xffd1e6,
          1, 0.3, 0.45
        );
      }
    }

    if (worldLoaded && started) {
      if (typeof updateFurnaces === 'function') updateFurnaces(dt);
      updateChunks(dt);
      updateCamera();
    } else if (player) {
      menuOrbitAngle += dt * 0.09;
      camera.position.set(
        player.pos.x + Math.cos(menuOrbitAngle) * 14,
        player.pos.y + 6,
        player.pos.z + Math.sin(menuOrbitAngle) * 14
      );
      camera.lookAt(player.pos.x, player.pos.y - 2, player.pos.z);
    }

    if (active) {
      updateInteraction(dt);
    } else {
      currentHit = null;
      currentMob = null;
      resetMining();
      if (highlight) highlight.visible = false;
      if (mobHighlight) mobHighlight.visible = false;
    }

    updateHand(dt);
    updatePlayerModel(dt);
    updateSkinStage(dt);
    updateSky(dt, active);
    updatePortalAnimation(dt);
    updateParticles(dt);
    if (worldLoaded && started) updateHUD(dt);

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
}

window.addEventListener('load', () => {
  setTimeout(() => {
    try {
      init();
      document.getElementById('loading').classList.add('hidden');
    } catch (err) {
      console.error(err);
      const text = document.getElementById('loadingText');
      if (text) text.textContent = 'Ошибка запуска: ' + err.message;
    }
  }, 30);
});
