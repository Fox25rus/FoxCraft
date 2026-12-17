'use strict';

/* ============================================================
   CUBECRAFT — Мульти-миры в localStorage, автомиграция, список миров и экраны меню
   ============================================================ */

/* ------------------------------------------------------------------
   Сохранения и мульти-миры
   ------------------------------------------------------------------ */
function parseSeedInput(raw) {
  const s = String(raw || '').trim();
  if (!s) return (Math.random() * 1e9) | 0;
  if (/^-?\d+$/.test(s)) {
    const n = Number(s);
    if (Number.isSafeInteger(n)) return (n | 0) || 1;
  }
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h & 0x7fffffff) || 1;
}

function loadGlobalSettings() {
  try {
    const raw = localStorage.getItem(GLOBAL_SETTINGS_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    if (Number.isFinite(s.renderDistance)) renderDistance = clamp(Math.round(s.renderDistance), 3, 32);
    if (Number.isFinite(s.mouseSensitivity)) mouseSensitivity = clamp(s.mouseSensitivity, 0.5, 2.0);
    if (typeof s.customSkinName === 'string' && s.customSkinName) customSkinName = s.customSkinName;
    if (typeof s.playerSkin === 'string' && (PLAYER_SKINS[s.playerSkin] || s.playerSkin === 'custom')) {
      playerSkin = s.playerSkin;
    }
    if (typeof s.customSkinDataUrl === 'string' && s.customSkinDataUrl.startsWith('data:image/')) {
      customSkinDataUrl = s.customSkinDataUrl;
      loadCustomSkinFromDataUrl(customSkinDataUrl, customSkinName, false);
    }
  } catch (err) {
    console.warn('Не удалось загрузить глобальные настройки:', err);
  }
}

function saveGlobalSettings() {
  try {
    localStorage.setItem(GLOBAL_SETTINGS_KEY, JSON.stringify({
      renderDistance,
      mouseSensitivity,
      playerSkin,
      customSkinDataUrl,
      customSkinName,
    }));
  } catch (err) {
    console.warn('Не удалось сохранить глобальные настройки:', err);
  }
}

function saveWorldsIndex() {
  try {
    localStorage.setItem(WORLDS_INDEX_KEY, JSON.stringify(worldsIndex));
  } catch (err) {
    console.warn('Не удалось сохранить список миров:', err);
  }
}

function loadWorldsIndex() {
  worldsIndex = [];
  try {
    const raw = localStorage.getItem(WORLDS_INDEX_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        worldsIndex = parsed.filter((w) => w && typeof w.id === 'string' && typeof w.name === 'string');
      }
    }
  } catch (err) {
    console.warn('Не удалось загрузить список миров:', err);
  }

  /* Автомиграция старого одиночного сохранения в новый список миров */
  if (worldsIndex.length === 0) {
    try {
      const legacyRaw = localStorage.getItem(SAVE_KEY);
      if (legacyRaw) {
        const data = JSON.parse(legacyRaw);
        const id = 'w_migrated_' + Date.now().toString(36);
        let editsCount = 0;
        if (data.edits) {
          for (const arr of Object.values(data.edits)) {
            if (Array.isArray(arr)) editsCount += arr.length;
          }
        }
        const meta = {
          id,
          name: 'Мой мир',
          seed: Number.isFinite(data.seed) ? data.seed : ((Math.random() * 1e9) | 0),
          gameMode: 'creative',
          peacefulMode: !!(data.settings && data.settings.peacefulMode),
          villagesEnabled: true,
          createdAt: Date.now(),
          lastPlayed: Date.now(),
          editsCount,
        };
        localStorage.setItem(WORLD_DATA_PREFIX + id, legacyRaw);
        worldsIndex.push(meta);
        saveWorldsIndex();
      }
    } catch (err) {
      console.warn('Не удалось перенести старое сохранение:', err);
    }
  }

  worldsIndex.sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0));
  updateMenuWorldCounter();
}

function updateMenuWorldCounter() {
  if (!ui.seedLine) return;
  const n = worldsIndex.length;
  if (n === 0) ui.seedLine.textContent = 'Миров пока нет — создайте первый!';
  else if (n === 1) ui.seedLine.textContent = 'Сохранён 1 мир';
  else if (n >= 2 && n <= 4) ui.seedLine.textContent = `Сохранено ${n} мира`;
  else ui.seedLine.textContent = `Сохранено ${n} миров`;
}

function createWorldRecord(opts) {
  const id = 'w_' + Date.now().toString(36) + '_' + ((Math.random() * 1e6) | 0).toString(36);
  const name = String(opts.name || '').trim() || `Новый мир ${worldsIndex.length + 1}`;
  const worldSeed = parseSeedInput(opts.seedRaw);
  const mode = opts.gameMode === 'creative' ? 'creative' : 'survival';
  const diff = (opts.difficulty && DIFFICULTY_PRESETS[opts.difficulty])
    ? opts.difficulty
    : (opts.peacefulMode ? 'peaceful' : 'normal');
  const peaceful = diff === 'peaceful';
  const villages = opts.villagesEnabled !== false;
  const startTime = Number.isFinite(opts.worldTime) ? ((opts.worldTime % 1) + 1) % 1 : 0.16;
  const skin = (opts.skin === 'custom' || PLAYER_SKINS[opts.skin]) ? opts.skin : playerSkin;
  const now = Date.now();

  const meta = {
    id,
    name,
    seed: worldSeed,
    gameMode: mode,
    difficulty: diff,
    peacefulMode: peaceful,
    villagesEnabled: villages,
    createdAt: now,
    lastPlayed: now,
    editsCount: 0,
  };

  const initialData = {
    seed: worldSeed,
    gameMode: mode,
    playerSkin: skin,
    worldTime: startTime,
    villagesEnabled: villages,
    edits: {},
    mobs: [],
    mobsByDim: { overworld: [], nether: [], sweetie_fox: [] },
    spawnedVillages: [],
    spawnedFortresses: [],
    spawnedFoxStructures: [],
    player: null,
    hotbar: mode === 'creative' ? DEFAULT_HOTBAR.slice() : new Array(9).fill(0),
    invSlots: new Array(36).fill(null),
    armorSlots: new Array(4).fill(null),
    slot: 0,
    settings: {
      renderDistance,
      mouseSensitivity,
      difficulty: diff,
      peacefulMode: peaceful,
    },
  };

  try {
    localStorage.setItem(WORLD_DATA_PREFIX + id, JSON.stringify(initialData));
  } catch (err) {
    console.warn('Не удалось создать мир:', err);
  }

  worldsIndex.unshift(meta);
  saveWorldsIndex();
  updateMenuWorldCounter();
  return id;
}

function deleteWorldRecord(id) {
  worldsIndex = worldsIndex.filter((w) => w.id !== id);
  try {
    localStorage.removeItem(WORLD_DATA_PREFIX + id);
  } catch (err) {
    console.warn('Не удалось удалить данные мира:', err);
  }
  saveWorldsIndex();
  updateMenuWorldCounter();
}

function clearWorldScene() {
  for (const chunk of chunks.values()) disposeChunkMeshes(chunk);
  chunks.clear();
  editsByDim.overworld.clear();
  editsByDim.nether.clear();
  editsByDim.sweetie_fox.clear();
  savedMobsByDim.overworld = [];
  savedMobsByDim.nether = [];
  savedMobsByDim.sweetie_fox = [];
  placedPaintingsByDim.overworld = [];
  placedPaintingsByDim.nether = [];
  placedPaintingsByDim.sweetie_fox = [];
  currentDimension = 'overworld';
  edits = editsByDim.overworld;
  waterLevels.clear();
  waterQueue.clear();
  lavaLevels.clear();
  lavaQueue.clear();
  if (typeof pendingWaterDirtyChunks !== 'undefined') pendingWaterDirtyChunks.clear();
  if (typeof pendingLavaDirtyChunks !== 'undefined') pendingLavaDirtyChunks.clear();
  if (typeof _allChunksBuilt !== 'undefined') _allChunksBuilt = false;
  spawnedVillages.clear();
  spawnedFortresses.clear();
  spawnedFoxStructures.clear();
  villageCache.clear();
  if (typeof mineshaftCache !== 'undefined') mineshaftCache.clear();
  if (typeof fortressCache !== 'undefined') fortressCache.clear();
  if (typeof clearPaintings === 'function') clearPaintings();
  lootedChests.clear();
  chestInventories.clear();
  furnaceStates.clear();
  spawnerStates.clear();
  blockFacings.clear();
  if (typeof dungeonCache !== 'undefined') dungeonCache.clear();
  activeChestKey = null;
  activeFurnaceKey = null;
  leafDecayQueue.clear();
  cropPositions.clear();
  farmlandJumps.clear();
  if (typeof clearDroppedItems === 'function') clearDroppedItems();
  waterTickTimer = 0;
  portalTimer = 0;
  portalCooldown = 0;

  for (let i = mobs.length - 1; i >= 0; i--) cleanupMobAt(i);
  for (let i = arrows.length - 1; i >= 0; i--) {
    scene.remove(arrows[i].mesh);
    arrows[i].mesh.geometry.dispose();
    arrows[i].mesh.material.dispose();
  }
  arrows.length = 0;

  for (let i = primedTnts.length - 1; i >= 0; i--) {
    scene.remove(primedTnts[i].mesh);
    primedTnts[i].mesh.geometry.dispose();
    primedTnts[i].mesh.material.dispose();
  }
  primedTnts.length = 0;

  for (let i = particles.length - 1; i >= 0; i--) {
    scene.remove(particles[i].mesh);
    particles[i].mesh.geometry.dispose();
    particles[i].mesh.material.dispose();
  }
  particles.length = 0;

  resetMining();
  currentHit = null;
  currentMob = null;
  if (highlight) highlight.visible = false;
  if (mobHighlight) mobHighlight.visible = false;
  dead = false;
  inventoryOpen = false;
  companionWheelOpen = false;
  companionWheelTarget = null;
  ridingCompanion = null;
  if (ui.companionWheel) hideOverlay(ui.companionWheel);
  if (ui.sweetieDialogue) ui.sweetieDialogue.classList.remove('visible');
  clearTimeout(sweetieDialogueTimer);
}

function setHUDVisible(visible) {
  if (ui.hud) ui.hud.classList.toggle('hidden', !visible);
  if (ui.crosshair) ui.crosshair.classList.toggle('hidden', !visible);
}

function loadWorldById(worldId) {
  if (worldLoaded && currentWorldId && currentWorldId !== worldId) saveGame();

  const meta = worldsIndex.find((w) => w.id === worldId);
  if (!meta) return false;

  clearWorldScene();

  let data = null;
  try {
    const raw = localStorage.getItem(WORLD_DATA_PREFIX + worldId);
    if (raw) data = JSON.parse(raw);
  } catch (err) {
    console.warn('Не удалось прочитать мир:', err);
  }

  seed = data && Number.isFinite(data.seed) ? data.seed : meta.seed;
  if (!Number.isFinite(seed)) seed = (Math.random() * 1e9) | 0;
  gameMode = (data && (data.gameMode === 'creative' || data.gameMode === 'survival'))
    ? data.gameMode
    : (meta.gameMode === 'creative' ? 'creative' : 'survival');
  if (data && (PLAYER_SKINS[data.playerSkin] || (data.playerSkin === 'custom' && customSkinCanvas))) {
    playerSkin = data.playerSkin;
  }
  worldTime = data && Number.isFinite(data.worldTime) ? ((data.worldTime % 1) + 1) % 1 : 0.16;
  villagesEnabled = data && typeof data.villagesEnabled === 'boolean'
    ? data.villagesEnabled
    : (meta.villagesEnabled !== false);
  const loadedDiff = (data && data.settings && DIFFICULTY_PRESETS[data.settings.difficulty])
    ? data.settings.difficulty
    : (meta.difficulty && DIFFICULTY_PRESETS[meta.difficulty])
      ? meta.difficulty
      : ((data && data.settings && data.settings.peacefulMode) || meta.peacefulMode ? 'peaceful' : 'normal');
  difficulty = loadedDiff;
  peacefulMode = difficulty === 'peaceful';
  if (typeof renderDifficultyUI === 'function') renderDifficultyUI();

  if (data && data.edits) {
    for (const [key, arr] of Object.entries(data.edits)) {
      const map = new Map();
      for (const [idx, id] of arr) map.set(idx, id);
      editsByDim.overworld.set(key, map);
    }
  }
  if (data && data.netherEdits) {
    for (const [key, arr] of Object.entries(data.netherEdits)) {
      const map = new Map();
      for (const [idx, id] of arr) map.set(idx, id);
      editsByDim.nether.set(key, map);
    }
  }
  if (data && data.sweetieEdits) {
    for (const [key, arr] of Object.entries(data.sweetieEdits)) {
      const map = new Map();
      for (const [idx, id] of arr) map.set(idx, id);
      editsByDim.sweetie_fox.set(key, map);
    }
  }
  currentDimension = (data && (data.dimension === 'nether' || data.dimension === 'sweetie_fox')) ? data.dimension : 'overworld';
  edits = editsByDim[currentDimension];

  if (data && Array.isArray(data.spawnedVillages)) {
    for (const vk of data.spawnedVillages) {
      if (typeof vk === 'string') spawnedVillages.add(vk);
    }
  }
  if (data && Array.isArray(data.spawnedFortresses)) {
    for (const fk of data.spawnedFortresses) {
      if (typeof fk === 'string') spawnedFortresses.add(fk);
    }
  }
  if (data && Array.isArray(data.spawnedFoxStructures)) {
    for (const fxk of data.spawnedFoxStructures) {
      if (typeof fxk === 'string') spawnedFoxStructures.add(fxk);
    }
  }
  if (!spawnedFoxStructures.has('sweetie_boss')) {
    let bossAlreadyHandled = false;
    const savedListsToCheck = [
      data && data.mobs,
      data && data.otherDimMobs,
      data && data.mobsByDim && data.mobsByDim.sweetie_fox,
    ];
    for (const list of savedListsToCheck) {
      if (Array.isArray(list) && list.some((sm) => sm && sm.type === 'giant_sweetie_fox')) {
        bossAlreadyHandled = true;
        break;
      }
    }
    if (!bossAlreadyHandled && editsByDim.sweetie_fox.size > 0) {
      outerBossCheck:
      for (const map of editsByDim.sweetie_fox.values()) {
        for (const id of map.values()) {
          if (id === B.SWEETIE_RETURN_PORTAL) {
            bossAlreadyHandled = true;
            break outerBossCheck;
          }
        }
      }
    }
    if (bossAlreadyHandled) spawnedFoxStructures.add('sweetie_boss');
  }
  if (data && Array.isArray(data.lootedChests)) {
    for (const ck of data.lootedChests) {
      if (typeof ck === 'string') lootedChests.add(ck);
    }
  }

  invSlots.fill(null);
  armorSlots.fill(null);
  craftSlots.fill(null);
  cursorItem = null;

  if (data && Array.isArray(data.invSlots)) {
    for (let i = 0; i < Math.min(36, data.invSlots.length); i++) {
      const s = data.invSlots[i];
      if (s && isHotbarItemValid(s.id) && s.id !== 0 && s.count > 0) {
        invSlots[i] = makeStack(s.id, s.count, s.dur);
      }
    }
  }
  if (data && Array.isArray(data.armorSlots)) {
    for (let i = 0; i < Math.min(4, data.armorSlots.length); i++) {
      const s = data.armorSlots[i];
      if (s && ITEMS.has(s.id)) armorSlots[i] = makeStack(s.id, 1, s.dur);
    }
  }

  if (isCreative()) {
    if (data && Array.isArray(data.hotbar) && data.hotbar.length === 9) {
      hotbar = data.hotbar.map((id) => (isHotbarItemValid(id) ? id : 0));
    } else {
      hotbar = DEFAULT_HOTBAR.slice();
    }
  } else {
    syncHotbarFromSurvival();
  }
  slot = data && Number.isInteger(data.slot) && data.slot >= 0 && data.slot < 9 ? data.slot : 0;

  noise = new Noise(seed);
  const spawn = findSpawnColumn();
  spawnPoint = new THREE.Vector3(spawn.x + 0.5, spawn.y, spawn.z + 0.5);
  createPlayer();

  const sp = data && data.player;
  if (sp && Number.isFinite(sp.x) && Number.isFinite(sp.y) && Number.isFinite(sp.z)) {
    const p = new THREE.Vector3(sp.x, sp.y, sp.z);
    if (p.y > MIN_Y && p.y < MAX_Y + 40 && !collidesAtPoint(p)) {
      player.pos.copy(p);
      player.yaw = Number.isFinite(sp.yaw) ? sp.yaw : 0;
      player.pitch = Number.isFinite(sp.pitch) ? clamp(sp.pitch, -1.5, 1.5) : -0.08;
      if (Number.isFinite(sp.health) && sp.health > 0) player.health = clamp(sp.health, 1, 20);
      if (Number.isFinite(sp.hunger)) player.hunger = clamp(sp.hunger, 0, 20);
      if (typeof sp.flying === 'boolean') player.flying = isCreative() ? sp.flying : false;
    } else {
      player.pos.copy(spawnPoint);
    }
  } else {
    player.pos.copy(spawnPoint);
  }
  if (!isCreative()) player.flying = false;

  currentWorldId = worldId;
  currentWorldName = meta.name;
  worldLoaded = true;
  meta.lastPlayed = Date.now();
  worldsIndex.sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0));

  const pcx = Math.floor(player.pos.x / CHUNK_SIZE);
  const pcz = Math.floor(player.pos.z / CHUNK_SIZE);
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) buildChunkMesh(pcx + dx, pcz + dz);
  }

  const otherDim = currentDimension === 'nether' ? 'overworld' : 'nether';
  const hasMobsByDim = data && data.mobsByDim && typeof data.mobsByDim === 'object';
  let currentDimSavedMobs = null;
  if (hasMobsByDim && Array.isArray(data.mobsByDim[currentDimension])) {
    currentDimSavedMobs = data.mobsByDim[currentDimension];
  } else if (data && Array.isArray(data.mobs)) {
    currentDimSavedMobs = data.mobs;
  }

  for (const d of ['overworld', 'nether', 'sweetie_fox']) {
    if (d === currentDimension) {
      savedMobsByDim[d] = [];
    } else if (hasMobsByDim && Array.isArray(data.mobsByDim[d])) {
      savedMobsByDim[d] = data.mobsByDim[d].slice();
    } else if (d === otherDim && data && Array.isArray(data.otherDimMobs)) {
      savedMobsByDim[d] = data.otherDimMobs.slice();
    } else {
      savedMobsByDim[d] = [];
    }
  }

  const hasSavedMobs = Array.isArray(currentDimSavedMobs) && currentDimSavedMobs.length > 0;
  if (hasSavedMobs) {
    restoreMobsFromList(currentDimSavedMobs);
  } else if (!sp) {
    trySpawnSpecificMob('sheep', 6, 18);
    for (let i = 0; i < 3; i++) trySpawnMob(false, 6, 20);
  }

  if (data && data.placedPaintings) {
    for (const d of ['overworld', 'nether', 'sweetie_fox']) {
      placedPaintingsByDim[d] = Array.isArray(data.placedPaintings[d]) ? data.placedPaintings[d].slice() : [];
    }
  }
  if (typeof restorePlacedPaintingsForDim === 'function') restorePlacedPaintingsForDim(currentDimension);

  if (data && data.chestInventories && typeof data.chestInventories === 'object') {
    for (const [k, arr] of Object.entries(data.chestInventories)) {
      if (Array.isArray(arr) && arr.length === 27) chestInventories.set(k, arr);
    }
  }
  if (data && data.furnaceStates && typeof data.furnaceStates === 'object') {
    for (const [k, f] of Object.entries(data.furnaceStates)) {
      if (f && Array.isArray(f.slots) && f.slots.length === 3) furnaceStates.set(k, f);
    }
  }
  if (data && data.spawnerStates && typeof data.spawnerStates === 'object') {
    for (const [k, sp] of Object.entries(data.spawnerStates)) {
      if (sp && sp.mobType) spawnerStates.set(k, sp);
    }
  }
  if (data && data.blockFacings && typeof data.blockFacings === 'object') {
    for (const [k, v] of Object.entries(data.blockFacings)) {
      if (Number.isInteger(v)) blockFacings.set(k, v);
    }
  }

  if (ui.pauseSeed) ui.pauseSeed.textContent = `Мир: ${currentWorldName}  ·  ${isCreative() ? 'Творческий' : 'Выживание'}  ·  Сид: ${seed}`;
  renderPeacefulBtn();
  renderPauseGameModeUI();
  renderHotbar();
  renderInventory();
  renderHearts();
  if (typeof renderHungerBar === 'function') renderHungerBar();
  renderArmorBar();
  renderBubbles();
  updatePlayerModelSkin();
  updatePlayerModelArmor();
  updateHandBlock();
  updateCamera();
  updateSky(0, false);
  setHUDVisible(true);
  saveGame();

  console.log('[FOXCRAFT] loaded world:', currentWorldName, 'seed =', seed, 'player =', player.pos.toArray());
  return true;
}

function initPreviewWorld() {
  clearWorldScene();
  worldLoaded = false;
  currentWorldId = null;
  currentWorldName = '';
  villagesEnabled = true;
  seed = worldsIndex.length > 0 ? worldsIndex[0].seed : 133742;
  worldTime = 0.16;
  noise = new Noise(seed);
  const spawn = findSpawnColumn();
  spawnPoint = new THREE.Vector3(spawn.x + 0.5, spawn.y + 8, spawn.z + 0.5);
  createPlayer();
  player.pos.copy(spawnPoint);

  const pcx = Math.floor(player.pos.x / CHUNK_SIZE);
  const pcz = Math.floor(player.pos.z / CHUNK_SIZE);
  for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) buildChunkMesh(pcx + dx, pcz + dz);
  }
  updateSky(0, false);
  setHUDVisible(false);
}

function formatWorldDate(ts) {
  if (!ts) return '';
  try {
    const d = new Date(ts);
    return d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  } catch (_) {
    return '';
  }
}

function renderWorldsList() {
  if (!ui.worldsList) return;
  ui.worldsList.innerHTML = '';

  if (worldsIndex.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'worlds-empty';
    empty.textContent = 'Миров пока нет. Нажмите «Создать мир», чтобы начать приключение!';
    ui.worldsList.append(empty);
    return;
  }

  for (const w of worldsIndex) {
    const card = document.createElement('div');
    card.className = 'world-card';

    const info = document.createElement('div');
    info.className = 'world-info';

    const title = document.createElement('div');
    title.className = 'world-name';
    title.textContent = w.name;

    const meta = document.createElement('div');
    meta.className = 'world-meta';

    const isCr = w.gameMode === 'creative';
    const tag = document.createElement('span');
    tag.className = 'world-tag' + (isCr ? '' : ' survival');
    tag.textContent = isCr ? 'Творческий' : 'Выживание';

    const seedSpan = document.createElement('span');
    seedSpan.textContent = 'Сид: ' + w.seed;

    const blocksSpan = document.createElement('span');
    blocksSpan.textContent = 'Изменений: ' + (w.editsCount || 0);

    const dateSpan = document.createElement('span');
    dateSpan.textContent = formatWorldDate(w.lastPlayed);

    meta.append(tag, seedSpan, blocksSpan, dateSpan);
    info.append(title, meta);

    const actions = document.createElement('div');
    actions.className = 'world-actions';

    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'btn primary';
    playBtn.textContent = 'Играть';
    playBtn.addEventListener('click', () => enterWorldAndPlay(w.id));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn danger-soft';
    delBtn.textContent = 'Удалить';
    delBtn.addEventListener('click', () => {
      if (confirm(`Удалить мир «${w.name}»? Это действие нельзя отменить.`)) {
        deleteWorldRecord(w.id);
        renderWorldsList();
      }
    });

    actions.append(playBtn, delBtn);
    card.append(info, actions);
    ui.worldsList.append(card);
  }
}

function showMenuScreen(name) {
  hideOverlay(ui.menu);
  hideOverlay(ui.worlds);
  hideOverlay(ui.createWorld);
  hideOverlay(ui.credits);
  hideOverlay(ui.skinScreen);
  hideOverlay(ui.exitScreen);
  hideOverlay(ui.pause);
  hideOverlay(ui.inventory);
  hideOverlay(ui.chestModal);
  hideOverlay(ui.furnaceModal);
  hideOverlay(ui.death);
  if (ui.lockHint) ui.lockHint.classList.add('hidden');

  if (name === 'menu') {
    updateMenuWorldCounter();
    showOverlay(ui.menu);
  } else if (name === 'worlds') {
    renderWorldsList();
    showOverlay(ui.worlds);
  } else if (name === 'createWorld') {
    if (ui.cwName) ui.cwName.value = `Новый мир ${worldsIndex.length + 1}`;
    if (ui.cwSeed) ui.cwSeed.value = '';
    if (ui.cwRenderDist) ui.cwRenderDist.value = String(renderDistance);
    if (ui.cwRenderDistValue) ui.cwRenderDistValue.textContent = String(renderDistance);
    showOverlay(ui.createWorld);
  } else if (name === 'credits') {
    showOverlay(ui.credits);
  } else if (name === 'skin') {
    initSkinStage();
    buildSkinPresetsUI();
    showOverlay(ui.skinScreen);
  } else if (name === 'exit') {
    showOverlay(ui.exitScreen);
  }
}

function enterWorldAndPlay(worldId) {
  ensureAudio();
  if (!loadWorldById(worldId)) return;
  started = true;
  hideOverlay(ui.menu);
  hideOverlay(ui.worlds);
  hideOverlay(ui.createWorld);
  hideOverlay(ui.credits);
  hideOverlay(ui.exitScreen);
  hideOverlay(ui.pause);
  hideOverlay(ui.inventory);
  hideOverlay(ui.chestModal);
  hideOverlay(ui.furnaceModal);
  hideOverlay(ui.death);
  requestLock();
}

function returnToMainMenu() {
  if (worldLoaded && currentWorldId) saveGame();
  playing = false;
  started = false;
  unlockedPlay = false;
  inventoryOpen = false;
  dead = false;
  draggingLook = false;
  mouseDown[0] = mouseDown[1] = mouseDown[2] = false;
  resetMining();
  if (document.pointerLockElement) document.exitPointerLock();
  setHUDVisible(false);
  showMenuScreen('menu');
}

function buildSafeReturnPortal(px, py, pz) {
  /* Безопасная платформа + ответная обсидиановая рамка 4×5 с порталом */
  for (let dx = -2; dx <= 3; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
      setBlock(px + dx, py - 1, pz + dz, B.OBSIDIAN, true, false, false);
      for (let dy = 0; dy <= 4; dy++) {
        setBlock(px + dx, py + dy, pz + dz, B.AIR, true, false, false);
      }
    }
  }
  for (let dx = 0; dx <= 3; dx++) {
    setBlock(px + dx, py - 1, pz, B.OBSIDIAN, true, false, false);
    setBlock(px + dx, py + 3, pz, B.OBSIDIAN, true, false, false);
  }
  for (let dy = 0; dy <= 2; dy++) {
    setBlock(px, py + dy, pz, B.OBSIDIAN, true, false, false);
    setBlock(px + 3, py + dy, pz, B.OBSIDIAN, true, false, false);
    setBlock(px + 1, py + dy, pz, B.NETHER_PORTAL, true, false, false);
    setBlock(px + 2, py + dy, pz, B.NETHER_PORTAL, true, false, false);
  }
}

function findNearestPortalInDimension(dim, tx, tz, radius) {
  const dimEdits = editsByDim[dim];
  if (!dimEdits || dimEdits.size === 0) return null;
  let best = null;
  let bestDistSq = radius * radius;

  for (const [ck, map] of dimEdits) {
    if (!map || map.size === 0) continue;
    const sep = ck.indexOf(',');
    const cx = Number(ck.slice(0, sep));
    const cz = Number(ck.slice(sep + 1));
    const baseX = cx * CHUNK_SIZE;
    const baseZ = cz * CHUNK_SIZE;
    if (Math.abs(baseX + 8 - tx) > radius + 16 || Math.abs(baseZ + 8 - tz) > radius + 16) continue;

    for (const [idx, id] of map) {
      if (id !== B.NETHER_PORTAL) continue;
      const iy = idx >> 8;
      const rem = idx & 255;
      const lz = rem >> 4;
      const lx = rem & 15;
      const wx = baseX + lx;
      const wy = iy + MIN_Y;
      const wz = baseZ + lz;
      const dSq = (wx - tx) * (wx - tx) + (wz - tz) * (wz - tz);
      if (dSq < bestDistSq || (best && dSq === bestDistSq && wy < best.y)) {
        bestDistSq = dSq;
        best = { x: wx, y: wy, z: wz };
      }
    }
  }
  return best;
}

function serializeLiveMobs() {
  const list = [];
  for (const m of mobs) {
    if (!m || !m.alive || m.dying || !MOB_TYPES[m.type]) continue;
    if (!Number.isFinite(m.pos.x) || !Number.isFinite(m.pos.y) || !Number.isFinite(m.pos.z)) continue;
    list.push({
      type: m.type,
      x: Math.round(m.pos.x * 1000) / 1000,
      y: Math.round(m.pos.y * 1000) / 1000,
      z: Math.round(m.pos.z * 1000) / 1000,
      yaw: Math.round((m.yaw || 0) * 1000) / 1000,
      health: m.health,
      provoked: !!m.provoked,
      persistent: !!m.persistent,
      portalCooldown: m.portalCooldown > 0 ? m.portalCooldown : 0,
      companionLevel: m.def && m.def.isCompanion ? (m.companionLevel || 1) : undefined,
      companionAffinity: m.def && m.def.isCompanion ? (m.companionAffinity || 0) : undefined,
      companionXp: m.def && m.def.isCompanion ? (m.companionXp || 0) : undefined,
      companionLatex: m.def && m.def.isCompanion ? !!m.companionLatex : undefined,
      companionOutfit: m.def && m.def.isCompanion ? (m.companionOutfit || (m.companionLatex ? 'latex' : 'normal')) : undefined,
    });
  }
  return list;
}

function restoreMobsFromList(list) {
  if (!Array.isArray(list)) return;
  for (const sm of list) {
    if (!sm || !MOB_TYPES[sm.type]) continue;
    if (peacefulMode && MOB_TYPES[sm.type].hostile) continue;
    if (!Number.isFinite(sm.x) || !Number.isFinite(sm.y) || !Number.isFinite(sm.z)) continue;
    const m = spawnMob(sm.type, new THREE.Vector3(sm.x, sm.y, sm.z));
    if (!m) continue;
    if (Number.isFinite(sm.yaw)) {
      m.yaw = sm.yaw;
      m.group.rotation.y = m.yaw;
    }
    if (Number.isFinite(sm.health) && sm.health > 0) {
      m.health = clamp(sm.health, 1, m.maxHealth);
    }
    if (typeof sm.provoked === 'boolean') m.provoked = sm.provoked;
    m.persistent = !!(sm.persistent || (m.def && (m.def.isCompanion || m.def.isBoss)));
    m.portalCooldown = Number.isFinite(sm.portalCooldown) ? sm.portalCooldown : 0;
    if (m.def && m.def.isCompanion) {
      if (Number.isFinite(sm.companionLevel)) m.companionLevel = clamp(Math.round(sm.companionLevel), 1, 10);
      if (Number.isFinite(sm.companionAffinity)) m.companionAffinity = clamp(Math.round(sm.companionAffinity), 0, 100);
      if (Number.isFinite(sm.companionXp)) m.companionXp = Math.max(0, Math.round(sm.companionXp));
      if (typeof applyCompanionScale === 'function') applyCompanionScale(m);
      const savedOutfit = typeof sm.companionOutfit === 'string'
        ? sm.companionOutfit
        : (sm.companionLatex ? 'latex' : 'normal');
      if (savedOutfit !== 'normal' && typeof applyCompanionOutfit === 'function') applyCompanionOutfit(m, savedOutfit);
      if (player && m.pos.y < MIN_Y + 1) {
        m.pos.set(player.pos.x + 2.0, player.pos.y, player.pos.z + 2.0);
        m.group.position.copy(m.pos);
      }
    }
  }
}

function teleportMobThroughPortal(mob, mobIndex) {
  if (!mob || !mob.alive || mob.dying) return false;
  const targetDim = currentDimension === 'nether' ? 'overworld' : 'nether';
  const tx = targetDim === 'nether' ? Math.floor(mob.pos.x / 8) : Math.floor(mob.pos.x * 8);
  const tz = targetDim === 'nether' ? Math.floor(mob.pos.z / 8) : Math.floor(mob.pos.z * 8);
  const searchRadius = targetDim === 'nether' ? 16 : 128;

  const existing = findNearestPortalInDimension(targetDim, tx, tz, searchRadius);
  const destX = existing ? existing.x + 0.5 : tx + 0.5;
  const destY = existing ? existing.y : (targetDim === 'nether' ? 54 : Math.max(SEA_LEVEL + 2, terrainHeight(tx, tz) + 1));
  const destZ = existing ? existing.z + 1.35 : tz + 1.35;

  savedMobsByDim[targetDim].push({
    type: mob.type,
    x: destX,
    y: destY,
    z: destZ,
    yaw: mob.yaw || 0,
    health: mob.health,
    provoked: !!mob.provoked,
    persistent: true,
    portalCooldown: 6.0,
    companionLevel: mob.def && mob.def.isCompanion ? (mob.companionLevel || 1) : undefined,
    companionAffinity: mob.def && mob.def.isCompanion ? (mob.companionAffinity || 0) : undefined,
    companionXp: mob.def && mob.def.isCompanion ? (mob.companionXp || 0) : undefined,
    companionLatex: mob.def && mob.def.isCompanion ? !!mob.companionLatex : undefined,
    companionOutfit: mob.def && mob.def.isCompanion ? (mob.companionOutfit || (mob.companionLatex ? 'latex' : 'normal')) : undefined,
  });

  spawnColoredParticles(mob.pos.x, mob.pos.y + mob.height * 0.5, mob.pos.z, 0xb85cff, 14, 0.7, 2.5);
  playSound('enderTeleport');
  if (currentMob === mob) currentMob = null;
  cleanupMobAt(mobIndex);
  scheduleSave();
  return true;
}

function spawnSweetieReturnPortal(px, py, pz) {
  for (let dx = -2; dx <= 2; dx++) {
    setBlock(px + dx, py, pz, B.GOLD_BLOCK, true, true, false);
    setBlock(px + dx, py + 4, pz, B.GOLD_BLOCK, true, true, false);
  }
  for (let dy = 1; dy <= 3; dy++) {
    setBlock(px - 2, py + dy, pz, B.TORII_WOOD, true, true, false);
    setBlock(px + 2, py + dy, pz, B.TORII_WOOD, true, true, false);
    for (let dx = -1; dx <= 1; dx++) {
      setBlock(px + dx, py + dy, pz, B.SWEETIE_RETURN_PORTAL, true, true, false);
    }
  }
  spawnColoredParticles(px + 0.5, py + 2.5, pz + 0.5, 0xffb84d, 36, 2.5, 4.0);
  playSound('sweetiePortalActivate');
  showToast('Гигантская Свити Фокс побеждена! Открылся портал возврата в Обычный мир!');
}

function enterDimension(targetDim) {
  const nextDim = (targetDim === 'nether' || targetDim === 'sweetie_fox') ? targetDim : 'overworld';
  if (currentDimension === nextDim || !player) return false;

  const prevDim = currentDimension;
  /* Сохраняем мобов текущего измерения перед переходом */
  savedMobsByDim[currentDimension] = serializeLiveMobs();

  for (const chunk of chunks.values()) disposeChunkMeshes(chunk);
  chunks.clear();
  for (let i = mobs.length - 1; i >= 0; i--) cleanupMobAt(i);
  if (typeof clearDroppedItems === 'function') clearDroppedItems();
  if (typeof clearPaintings === 'function') clearPaintings();

  currentDimension = nextDim;
  edits = editsByDim[currentDimension];

  let spawnX = 0.5, spawnY = 70, spawnZ = 0.5;
  let pcx = 0, pcz = 0;

  if (nextDim === 'sweetie_fox') {
    /* Вход в измерение Свити Фокс: возвратного портала нет — нужно победить Босса! */
    pcx = 0; pcz = 0;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) getChunk(pcx + dx, pcz + dz, true);
    }
    const sy = sweetieTerrainHeight(0, 0);
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        setBlock(dx, sy, dz, B.GOLD_BLOCK, true, false, false);
        for (let dy = 1; dy <= 4; dy++) setBlock(dx, sy + dy, dz, B.AIR, true, false, false);
      }
    }
    spawnX = 0.5; spawnY = sy + 1; spawnZ = 0.5;
  } else if (prevDim === 'sweetie_fox' && nextDim === 'overworld') {
    /* Победное возвращение из измерения Свити Фокс в Обычный мир:
       если рядом нет портала Свити Фокс, строим активный портал рядом с точкой возврата */
    const sp = spawnPoint || new THREE.Vector3(0.5, terrainHeight(0, 0) + 1, 0.5);
    pcx = Math.floor(sp.x / CHUNK_SIZE);
    pcz = Math.floor(sp.z / CHUNK_SIZE);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) getChunk(pcx + dx, pcz + dz, true);
    }
    const px0 = Math.floor(sp.x);
    const py0 = Math.floor(sp.y);
    const pz0 = Math.floor(sp.z) - 2;
    let hasNearbySweetiePortal = false;
    for (let dx = -12; dx <= 12 && !hasNearbySweetiePortal; dx++) {
      for (let dz = -12; dz <= 12 && !hasNearbySweetiePortal; dz++) {
        for (let dy = -6; dy <= 8; dy++) {
          if (getBlock(px0 + dx, py0 + dy, pz0 + dz) === B.SWEETIE_PORTAL) {
            hasNearbySweetiePortal = true;
            break;
          }
        }
      }
    }
    if (!hasNearbySweetiePortal) {
      for (let dx = -2; dx <= 2; dx++) {
        setBlock(px0 + dx, py0 - 1, pz0, B.TORII_WOOD, true, false, false);
        setBlock(px0 + dx, py0 + 3, pz0, B.GOLD_BLOCK, true, false, false);
      }
      for (let dy = 0; dy <= 2; dy++) {
        setBlock(px0 - 2, py0 + dy, pz0, B.TORII_WOOD, true, false, false);
        setBlock(px0 + 2, py0 + dy, pz0, B.TORII_WOOD, true, false, false);
        for (let dx = -1; dx <= 1; dx++) {
          setBlock(px0 + dx, py0 + dy, pz0, B.SWEETIE_PORTAL, true, false, false);
        }
      }
    }
    spawnX = sp.x; spawnY = sp.y; spawnZ = sp.z;
  } else {
    /* Оригинальное соотношение Minecraft: 1 блок в Незере = 8 блоков в Обычном мире */
    const tx = nextDim === 'nether' ? Math.floor(player.pos.x / 8) : Math.floor(player.pos.x * 8);
    const tz = nextDim === 'nether' ? Math.floor(player.pos.z / 8) : Math.floor(player.pos.z * 8);
    const searchRadius = nextDim === 'nether' ? 16 : 128;

    const existing = findNearestPortalInDimension(nextDim, tx, tz, searchRadius);
    const destX = existing ? existing.x : tx;
    const destZ = existing ? existing.z : tz;

    pcx = Math.floor(destX / CHUNK_SIZE);
    pcz = Math.floor(destZ / CHUNK_SIZE);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) getChunk(pcx + dx, pcz + dz, true);
    }

    spawnX = destX + 0.5;
    spawnY = existing ? existing.y : (nextDim === 'nether' ? 54 : Math.max(SEA_LEVEL + 2, terrainHeight(destX, destZ) + 1));
    spawnZ = destZ + 1.35;

    if (existing) {
      let baseY = existing.y;
      while (baseY > MIN_Y + 2 && getBlock(existing.x, baseY - 1, existing.z) === B.NETHER_PORTAL) baseY--;
      spawnY = baseY;
      const candidates = [
        [existing.x + 0.5, baseY, existing.z + 1.35],
        [existing.x + 0.5, baseY, existing.z - 0.35],
        [existing.x + 1.35, baseY, existing.z + 0.5],
        [existing.x - 0.35, baseY, existing.z + 0.5],
        [existing.x + 0.5, baseY, existing.z + 0.5],
      ];
      for (const [cxp, cyp, czp] of candidates) {
        if (!collidesAtPoint(new THREE.Vector3(cxp, cyp, czp))) {
          spawnX = cxp; spawnY = cyp; spawnZ = czp;
          break;
        }
      }
    } else {
      buildSafeReturnPortal(destX - 1, spawnY, destZ);
    }
  }

  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) buildChunkMesh(pcx + dx, pcz + dz);
  }

  restoreMobsFromList(savedMobsByDim[nextDim]);
  savedMobsByDim[nextDim] = [];
  if (typeof restorePlacedPaintingsForDim === 'function') restorePlacedPaintingsForDim(nextDim);

  player.pos.set(spawnX, spawnY, spawnZ);
  player.vel.set(0, 0, 0);
  portalTimer = 0;
  portalTravelSoundPlayed = false;
  portalCooldown = 3.5;

  playSound(nextDim === 'sweetie_fox' ? 'sweetiePortalActivate' : 'portalTravel');
  updateSky(0, false);
  updateCamera();
  updateDebug();
  saveGame();
  showToast(
    nextDim === 'sweetie_fox'
      ? 'Измерение Свити Фокс! Победите Босса в храме, чтобы вернуться'
      : nextDim === 'nether'
        ? 'Добро пожаловать в Нижний мир!'
        : 'Возвращение в Обычный мир'
  );
  return true;
}

function saveGame() {
  if (!player || !worldLoaded || !currentWorldId || worldReset) return;
  const editsObj = {};
  const netherEditsObj = {};
  const sweetieEditsObj = {};
  let editsCount = 0;
  for (const [key, map] of editsByDim.overworld) {
    if (map.size) {
      editsObj[key] = Array.from(map.entries());
      editsCount += map.size;
    }
  }
  for (const [key, map] of editsByDim.nether) {
    if (map.size) {
      netherEditsObj[key] = Array.from(map.entries());
      editsCount += map.size;
    }
  }
  for (const [key, map] of editsByDim.sweetie_fox) {
    if (map.size) {
      sweetieEditsObj[key] = Array.from(map.entries());
      editsCount += map.size;
    }
  }
  const savedMobs = serializeLiveMobs();
  const otherDim = currentDimension === 'nether' ? 'overworld' : 'nether';
  const mobsByDimData = {
    overworld: currentDimension === 'overworld' ? savedMobs : (savedMobsByDim.overworld || []),
    nether: currentDimension === 'nether' ? savedMobs : (savedMobsByDim.nether || []),
    sweetie_fox: currentDimension === 'sweetie_fox' ? savedMobs : (savedMobsByDim.sweetie_fox || []),
  };
  const data = {
    seed,
    gameMode,
    dimension: currentDimension,
    playerSkin,
    worldTime,
    villagesEnabled,
    edits: editsObj,
    netherEdits: netherEditsObj,
    sweetieEdits: sweetieEditsObj,
    mobs: savedMobs,
    otherDimMobs: savedMobsByDim[otherDim] || [],
    mobsByDim: mobsByDimData,
    spawnedVillages: Array.from(spawnedVillages),
    spawnedFortresses: Array.from(spawnedFortresses),
    spawnedFoxStructures: Array.from(spawnedFoxStructures),
    lootedChests: Array.from(lootedChests),
    chestInventories: Object.fromEntries(chestInventories),
    furnaceStates: Object.fromEntries(furnaceStates),
    spawnerStates: Object.fromEntries(spawnerStates),
    blockFacings: Object.fromEntries(blockFacings),
    placedPaintings: placedPaintingsByDim,
    player: {
      x: player.pos.x,
      y: player.pos.y,
      z: player.pos.z,
      yaw: player.yaw,
      pitch: player.pitch,
      health: player.health,
      hunger: player.hunger,
      flying: player.flying,
    },
    hotbar,
    invSlots,
    armorSlots,
    slot,
    settings: {
      renderDistance,
      mouseSensitivity,
      difficulty,
      peacefulMode,
    },
  };
  try {
    localStorage.setItem(WORLD_DATA_PREFIX + currentWorldId, JSON.stringify(data));
  } catch (err) {
    console.warn('Не удалось сохранить мир:', err);
  }
  const meta = worldsIndex.find((w) => w.id === currentWorldId);
  if (meta) {
    meta.lastPlayed = Date.now();
    meta.gameMode = gameMode;
    meta.difficulty = difficulty;
    meta.peacefulMode = peacefulMode;
    meta.editsCount = editsCount;
    saveWorldsIndex();
  }
  saveGlobalSettings();
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveGame, 1200);
}
