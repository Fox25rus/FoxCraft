'use strict';

/* ============================================================
   CUBECRAFT — Оверлеи, PointerLock и 16×16 2D-иконки всех предметов и яиц
   ============================================================ */

/* ------------------------------------------------------------------
   Интерфейс
   ------------------------------------------------------------------ */
function showOverlay(el) { if (el) el.classList.remove('hidden'); }
function hideOverlay(el) { if (el) el.classList.add('hidden'); }

function showLockHint(text, allowFallback = false) {
  if (!ui.lockHint) return;
  if (ui.lockHintText) ui.lockHintText.textContent = text;
  else ui.lockHint.textContent = text;
  if (ui.fallbackPlayBtn) ui.fallbackPlayBtn.classList.toggle('hidden', !allowFallback);
  ui.lockHint.classList.remove('hidden');
}

function enterUnlockedPlay() {
  if (!worldLoaded) return;
  unlockedPlay = true;
  started = true;
  playing = true;
  inventoryOpen = false;
  hideOverlay(ui.menu);
  hideOverlay(ui.worlds);
  hideOverlay(ui.createWorld);
  hideOverlay(ui.credits);
  hideOverlay(ui.exitScreen);
  hideOverlay(ui.pause);
  hideOverlay(ui.inventory);
  hideOverlay(ui.death);
  if (ui.lockHint) ui.lockHint.classList.add('hidden');
  setHUDVisible(true);
  showToast('Режим без захвата: стрелки или перетаскивание мышью — обзор');
}

function requestLock() {
  if (!canvas || !canvas.requestPointerLock) {
    showLockHint('Этот браузер не поддерживает захват мыши.', true);
    return;
  }
  try {
    const result = canvas.requestPointerLock();
    if (result && typeof result.catch === 'function') {
      result.catch(() => showLockHint('Не удалось захватить мышь. Нажмите «Играть» ещё раз или продолжите без захвата.', true));
    }
  } catch (err) {
    showLockHint('Не удалось захватить мышь. Нажмите «Играть» ещё раз или продолжите без захвата.', true);
  }
}

const EGG_SPRITE_MASK = [
  '................',
  '......oooo......',
  '.....obbbbo.....',
  '....obhbbbbo....',
  '....obhsbbbo....',
  '...obhbbbbboo...',
  '...obbbsbbbbo...',
  '...obbbbbssbo...',
  '..obbssbbbbdbo..',
  '..obbbbbbbsdbo..',
  '..obbsbbbbddbo..',
  '..obbbbbbsddbo..',
  '...obbsbbddbo...',
  '...obdddddbbo...',
  '....ooddddoo....',
  '......oooo......',
];

function paintSpawnEggCanvas(egg) {
  const c = document.createElement('canvas');
  c.width = c.height = TILE;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < TILE; y++) {
    const row = EGG_SPRITE_MASK[y];
    for (let x = 0; x < TILE; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      if (ch === 'o') ctx.fillStyle = 'rgba(18, 22, 26, 0.9)';
      else if (ch === 'b') ctx.fillStyle = egg.eggBase;
      else if (ch === 's') ctx.fillStyle = egg.eggSpots;
      else if (ch === 'h') ctx.fillStyle = '#ffffff';
      else if (ch === 'd') ctx.fillStyle = egg.eggBase;
      ctx.fillRect(x, y, 1, 1);
      if (ch === 'd') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.fillRect(x, y, 1, 1);
      } else if (ch === 'h') {
        ctx.fillStyle = egg.eggBase;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(x, y, 1, 1);
        ctx.globalAlpha = 1;
      }
    }
  }
  return c;
}

const eggIconCache = new Map();
function getEggCanvas(egg) {
  let c = eggIconCache.get(egg.id);
  if (!c) {
    c = paintSpawnEggCanvas(egg);
    eggIconCache.set(egg.id, c);
  }
  return c;
}

const WATER_BUCKET_MASK = [
  '................',
  '................',
  '...oooooooooo...',
  '..oiiiiiiiiiio..',
  '.oiiwwwwwwwwiio.',
  '.oiwwWWWWWWwwio.',
  '.oiiwwwwwwwwiio.',
  '..oiiiiiiiiiio..',
  '..oiiIIIIIIiio..',
  '...oiIIIIIIio...',
  '...oiIIiiIIio...',
  '...oiIIiiIIio...',
  '....oiIIIIio....',
  '....oiiiiiio....',
  '.....oooooo.....',
  '................',
];

let waterBucketCanvas = null;
function getWaterBucketCanvas() {
  if (waterBucketCanvas) return waterBucketCanvas;
  const c = document.createElement('canvas');
  c.width = c.height = TILE;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < TILE; y++) {
    const row = WATER_BUCKET_MASK[y];
    for (let x = 0; x < TILE; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      if (ch === 'o') ctx.fillStyle = '#333b44';
      else if (ch === 'i') ctx.fillStyle = '#c8d0d8';
      else if (ch === 'I') ctx.fillStyle = '#9aa4b0';
      else if (ch === 'w') ctx.fillStyle = '#2c7ad8';
      else if (ch === 'W') ctx.fillStyle = '#62b3ff';
      ctx.fillRect(x, y, 1, 1);
    }
  }
  waterBucketCanvas = c;
  return c;
}

const ITEM_SPRITE_MASKS = {
  stick: [
    '................','.............oo.','............oHo.','...........oHbo.',
    '..........oHbo..','.........oHbo...','........oHbo....','.......oHbo.....',
    '......oHbo......','.....oHbo.......','....oHbo........','...oHbo.........',
    '..oHbo..........','.oHbo...........','.obo............','..o.............',
  ],
  coal: [
    '................','................','.....oooooo.....','....oMMMMMMo....',
    '...oMMHMMMMMo...','..oMMHHMMMMSSo..','..oMMMMMMMMSSo..','..oMMMHHMMMSSo..',
    '..oMMMMMMMMSSo..','...oMMMMMMSSo...','...oMMSSSSSSo...','....oSSSSSSo....',
    '.....oooooo.....','................','................','................',
  ],
  ingot: [
    '................','................','................','......oooooo....',
    '....ooHHHHMMoo..','...oHHMMMMMMMo..','..oHMMMMMMMMSSo.','..oMMMMMMSSSSSo.',
    '.oMMMMSSSSSSSo..','.oMMSSSSSSSSo...','.ooSSSSSSSoo....','...ooooooo......',
    '................','................','................','................',
  ],
  dust: [
    '................','................','................','.......oo.......',
    '.....ooHMoo.....','....oHHMMMo.....','...oHMMMMMMoo...','..oHMMMMMMMMMo..',
    '..oMMHMMMMMMMo..','...oMMMMMMHMo...','....ooMMMMoo....','......oooo......',
    '................','................','................','................',
  ],
  gem: [
    '................','................','.....oooooo.....','....oHHHHMMo....',
    '...oHHMMMMMMo...','..oHHMMMMMMMMo..','..oHMMMMMMMSSo..','..oMMMMMMMSSSo..',
    '...oMMMMMSSSo...','....oMMMSSSo....','.....oMSSSo.....','......oSSo......',
    '.......oo.......','................','................','................',
  ],
  leather: [
    '................','....oo....oo....','...oHMooooMHo...','...oHMMMMMMMo...',
    '..oHMMMMMMMMMo..','..oMMMMMMMMSSo..','..oMMMMMMMMSSo..','...oMMMMMMSSo...',
    '...oMMMMMMSSo...','..oMMMMMMMMSSo..','..oMMMSSSSSSSo..','..oMSSSooSSSSo..',
    '...oooo..oooo...','................','................','................',
  ],
  sword: [
    '.............DDD',
    '............DHMD',
    '...........DHMSD',
    '..........DHMSD.',
    '.........DHMSD..',
    '........DHMSD...',
    '.......DHMSD....',
    '..DD..DHMSD.....',
    '..DMDDHMSD......',
    '...DMDMSD.......',
    '....DMMD........',
    '...dWDMDD.......',
    '..dWbdDMD.......',
    '.DDbd..DD.......',
    'DHMD............',
    'DDD.............',
  ],
  pickaxe: [
    '....DDDDDD......',
    '...DHHHHHMMD....',
    '..DHMMMMMMSMD...',
    '..DDDDDD.dWbMMD.',
    '........dWbdMMD.',
    '.......dWbd.DMD.',
    '......dWbd..DMD.',
    '.....dWbd...DMD.',
    '....dWbd....DMD.',
    '...dWbd.....DMD.',
    '..dWbd......DDD.',
    '.dWbd...........',
    'dWbd............',
    'dbd.............',
    '.d..............',
    '................',
  ],
  axe: [
    '.....DDDDDD.....',
    '....DHHHHMMD....',
    '...DHMMMMMSMD...',
    '...DHMMMMWbMD...',
    '...DHMMMdWbdD...',
    '....DMMdWbdD....',
    '.....DdWbd......',
    '.....dWbd.......',
    '....dWbd........',
    '...dWbd.........',
    '..dWbd..........',
    '.dWbd...........',
    'dWbd............',
    'dbd.............',
    '.d..............',
    '................',
  ],
  shovel: [
    '..........DDDD..',
    '.........DHHMMD.',
    '........DHHMMSMD',
    '........DHMMMSMD',
    '........dWbMMSD.',
    '.......dWbdDDD..',
    '......dWbd......',
    '.....dWbd.......',
    '....dWbd........',
    '...dWbd.........',
    '..dWbd..........',
    '.dWbd...........',
    'dWbd............',
    'dbd.............',
    '.d..............',
    '................',
  ],
  hoe: [
    '.....DDDDDDD....',
    '....DHHHHHMMD...',
    '...DHMMMMMMSMD..',
    '...DMD...dWbMD..',
    '....D...dWbdD...',
    '.......dWbd.....',
    '......dWbd......',
    '.....dWbd.......',
    '....dWbd........',
    '...dWbd.........',
    '..dWbd..........',
    '.dWbd...........',
    'dWbd............',
    'dbd.............',
    '.d..............',
    '................',
  ],
  helmet: [
    '................','................','....oooooooo....','...oHHHHHHHHo...',
    '..oHHMMMMMMSSo..','..oHMMMMMMMMSo..','..oHMMMMMMMMSo..','..oMMooooooMSo..',
    '..oMMo....oMSo..','..oMSo....oSSo..','...oo......oo...','................',
    '................','................','................','................',
  ],
  chestplate: [
    '................','..ooo......ooo..','.oHHMo....oMHHo.','.oHHMMooooMMHSo.',
    '.oHHMMMMMMMMSSo.','.oHMMMMMMMMMSSo.','..ooMMMMMMMSoo..','...oMMMMMMSSo...',
    '...oMMMMMMSSo...','...oMMMMMMSSo...','...oMMMMMMSSo...','...oMMSSSSSSo...',
    '...oSSSSSSSSo...','....oooooooo....','................','................',
  ],
  leggings: [
    '................','...oooooooooo...','..oHHHHHHHHSSo..','..oHMMMMMMMMSo..',
    '..oHMMMMMMMMSo..','..oHMMMooMMMSo..','..oHMMo..oMMSo..','..oHMMo..oMMSo..',
    '..oHMMo..oMMSo..','..oHMMo..oMMSo..','..oMMSo..oSSSo..','..oMSSo..oSSSo..',
    '..oSSSo..oSSSo..','...ooo....ooo...','................','................',
  ],
  boots: [
    '................','................','................','................',
    '................','..oooo....oooo..','..oHHo....oHHo..','..oHMo....oHMo..',
    '..oHMo....oHMo..','.oHHMo....oMHSo.','.oMMSo....oMSSo.','.oSSSo....oSSSo.',
    '..ooo......ooo..','................','................','................',
  ],
  flint_and_steel: [
    '................','......ooooo.....','.....oHHHHMo....','....oHHMMSSo....',
    '....oHMooSSo....','....oHMo.oo.....','....oMMo..oo....','....oMSo.oSSo...',
    '....oSSooSSSo...','.....ooSoSSSo...','.......ooSSSo...','........oSSo....',
    '.........oo.....','................','................','................',
  ],
  blaze_rod: [
    '................','.............DD.','............DHD.','...........DHMD.',
    '..........DHMSD.','.........DHMSD..','........DHMSD...','.......DHMSD....',
    '......DHMSD.....','.....DHMSD......','....DHMSD.......','...DHMSD........',
    '..DHMSD.........','.DHMSD..........','.DMSD...........','..DD............',
  ],
  fox_stone: [
    '................','......DDDD......','....DDHHHHDD....','...DHHMMMMHHD...',
    '..DHMMHHHHMMSD..','..DHMHH..HMMSD..','.DHMMHMMMMMMSSD.','.DHMMMMMMMMMSSD.',
    '.DHMMMMMMHMMSSD.','..DHMMMMMMMMMD..','..DSSMMMMMMSSD..','...DSSMMMMSSD...',
    '....DDSSSSDD....','......DDDD......','................','................',
  ],
  painting: [
    '................','.dddddddddddddd.','.dWWWWWWWWWWWWd.','.dWbbbbbbbbbbWd.',
    '.dWbHHHHHHHHbWd.','.dWbHMMMMMMHbWd.','.dWbHMMHHMMHbWd.','.dWbHMMMMMMHbWd.',
    '.dWbHMMMMMMHbWd.','.dWbHMSSSSMHbWd.','.dWbHSSSSSSHbWd.','.dWbbbbbbbbbbWd.',
    '.dWWWWWWWWWWWWd.','.dddddddddddddd.','................','................',
  ],
  raw_ore: [
    '................','................','.....ooooo......','...ooHHMMMoo....',
    '..oHHMMMMMSSo...','..oHMMMHHMMSSo..','.oMMMMMHHMMSSSo.','.oMMMMMMHHMSSSo.',
    '.oMMSSMMMMMSSSo.','..oMSSSMMMSSSo..','..oMSSSSSSSSSo..','...ooSSSSSSoo...',
    '.....oooooo.....','................','................','................',
  ],
  seeds: [
    '................','................','................','.....oo.........',
    '....oHMo...oo...','....oMSo..oHMo..','.....oo...oMSo..','..oo.......oo...',
    '.oHMo...oo......','.oMSo..oHMo..oo.','..oo...oMSo.oHMo','........oo..oMSo',
    '....oo.......oo.','...oHMo.........','...oMSo.........','....oo..........',
  ],
  wheat: [
    '................','...........oo...','..........oHMo..','.........oHMHo..',
    '........oHMSSo..','.......oHMHSo...','......oHMSSo....','.....oHMHSo.....',
    '....oHMSSo......','...oHMHSo.......','...oWSSo........','..oWWSo.........',
    '..oWbo..........','.oWbo...........','.obo............','................',
  ],
  bread: [
    '................','................','................','.....oooooo.....',
    '...ooHHHHMMoo...','..oHHMMMMMMSSo..','.oHHMMHMMMMMSSo.','.oHMMMMMMMMMSSo.',
    '.oMMMMMMSSSSSSo.','.oMMSSSSSSSSSSo.','..ooSSSSSSSSoo..','....oooooooo....',
    '................','................','................','................',
  ],
  apple: [
    '................','........dd......','.......dWW......','....ooooWoooo...',
    '...oHHMMoMMMMo..','..oHHMMMMMMMMSo.','..oHMMMMMMMMSSo.','..oMMMMMMMMMSSo.',
    '..oMMMMMMMMMSSo.','..oMMMMMMMMSSSo.','...oMMMMMMSSSo..','...oMMMMSSSSo...',
    '....ooSSSSoo....','......oooo......','................','................',
  ],
  meat: [
    '................','................','......ooooo.....','....ooHHHHMoo...',
    '...oHHMMMMMSSo..','..oHHMMHHMMMSSo.','..oHMMMHHMMSSSo.','..oMMMMMMMMSSSo.',
    '..oMMMMMMSSSSSo.','...oMMMMSSSSSo..','...oMMSSSSSSo...', '....ooSSSSoo....',
    '......oooo......','................','................','................',
  ],
  empty_bucket: [
    '................','................','...oooooooooo...','..oHHHHHHHHHSo..',
    '.oHMMMMMMMMMSSo.','.oHMSSSSSSSSSMo.','.oHMSSSSSSSSSMo.','..oMMMMMMMMSSo..',
    '..oMMSSSSSSMSo..','...oMSSSSSSSo...','...oMSSSSSSSo...','...oMSSSSSSSo...',
    '....oSSSSSSo....','....oMMMMMMo....','.....oooooo.....','................',
  ],
  lava_bucket: [
    '................','................','...oooooooooo...','..oiiiiiiiiii...',
    '.oSSMMMMMMMMSSo.','.oSMHHHHHHHHMSo.','.oSSMMMMMMMMSSo.','..oDDDDDDDDDDo..',
    '..oDDddddddDDo..','...oDddddddDo...','...oDddddddDo...','...oDddddddDo...',
    '....oDDDDDDo....','....oddddddo....','.....oooooo.....','................',
  ],
};

function darkenHexColor(hex, factor = 0.45) {
  if (typeof hex !== 'string' || !hex.startsWith('#') || hex.length !== 7) return '#1c2024';
  const r = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(1, 3), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(3, 5), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(5, 7), 16) * factor)));
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

const itemIconCache = new Map();
function getItemIconCanvas(def) {
  let c = itemIconCache.get(def.id);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = TILE;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  let maskKey = def.sprite || def.kind;
  if (def.id === I.STICK) maskKey = 'stick';
  else if (def.id === I.COAL) maskKey = 'coal';
  else if (def.kind === 'tool') maskKey = def.toolType;
  else if (def.kind === 'armor') maskKey = def.armorKey;

  const mask = ITEM_SPRITE_MASKS[maskKey] || ITEM_SPRITE_MASKS.gem;
  const col = def.color || '#cccccc';
  const hi = def.hi || '#ffffff';
  const sh = def.shade || col;
  const darkMat = darkenHexColor(sh, 0.46);

  for (let y = 0; y < TILE; y++) {
    const row = mask[y];
    for (let x = 0; x < TILE; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      if (ch === 'o' || ch === 'O') ctx.fillStyle = 'rgba(16, 20, 24, 0.92)';
      else if (ch === 'D') ctx.fillStyle = darkMat;
      else if (ch === 'd') ctx.fillStyle = '#3f2810';
      else if (ch === 'M') ctx.fillStyle = col;
      else if (ch === 'H') ctx.fillStyle = hi;
      else if (ch === 'S') ctx.fillStyle = sh;
      else if (ch === 'W') ctx.fillStyle = '#9c7238';
      else if (ch === 'b') ctx.fillStyle = '#6b491f';
      else if (ch === 'i') ctx.fillStyle = '#c8d0d8';
      ctx.fillRect(x, y, 1, 1);
    }
  }
  itemIconCache.set(def.id, c);
  return c;
}

let oakDoorItemCanvas = null;
function getOakDoorItemCanvas() {
  if (oakDoorItemCanvas) return oakDoorItemCanvas;
  const c = document.createElement('canvas');
  c.width = c.height = TILE;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  /* 2D-иконка оригинальной дубовой двери Minecraft (16×16) */
  ctx.fillStyle = '#4a3014'; ctx.fillRect(3, 1, 10, 14);
  ctx.fillStyle = '#9c713c'; ctx.fillRect(4, 2, 8, 12);
  ctx.fillStyle = '#7a5428';
  ctx.fillRect(7, 2, 2, 12);
  ctx.fillRect(4, 7, 8, 2);
  ctx.fillRect(4, 4, 8, 1);
  /* 4 прозрачных окошка сверху */
  ctx.clearRect(5, 3, 2, 1);
  ctx.clearRect(9, 3, 2, 1);
  ctx.clearRect(5, 5, 2, 2);
  ctx.clearRect(9, 5, 2, 2);
  /* Нижние филёнки */
  ctx.fillStyle = '#6b4720';
  ctx.fillRect(5, 10, 2, 3);
  ctx.fillRect(9, 10, 2, 3);
  /* Ручка и петли */
  ctx.fillStyle = '#5a6068';
  ctx.fillRect(3, 3, 1, 2);
  ctx.fillRect(3, 11, 1, 2);
  ctx.fillStyle = '#a8b2bd';
  ctx.fillRect(10, 8, 2, 1);
  oakDoorItemCanvas = c;
  return c;
}

const foxStatueIconCache = new Map();
function getFoxStatueIconCanvas(isGold) {
  const key = isGold ? 'gold' : 'stone';
  if (foxStatueIconCache.has(key)) return foxStatueIconCache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = TILE;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const fur = isGold ? '#edb926' : '#9499a1';
  const furDark = isGold ? '#c99316' : '#737880';
  const furHi = isGold ? '#ffd859' : '#b2b7bf';
  const cheek = isGold ? '#fff5cc' : '#dce1e8';
  const dark = isGold ? '#2e1d04' : '#20242a';
  const eyeW = isGold ? '#fffbe6' : '#edf1f7';

  /* 2 острых ушка сверху с тёмными кончиками и светлой серединой */
  ctx.fillStyle = dark;
  ctx.fillRect(2, 1, 3, 2); ctx.fillRect(11, 1, 3, 2);
  ctx.fillStyle = fur;
  ctx.fillRect(2, 3, 3, 3); ctx.fillRect(11, 3, 3, 3);
  ctx.fillStyle = cheek;
  ctx.fillRect(3, 3, 1, 2); ctx.fillRect(12, 3, 1, 2);

  /* Широкая мордочка лисы Minecraft */
  ctx.fillStyle = furDark;
  ctx.fillRect(1, 5, 14, 9);
  ctx.fillStyle = fur;
  ctx.fillRect(2, 6, 12, 7);
  ctx.fillStyle = furHi;
  ctx.fillRect(3, 6, 10, 2);

  /* Светлые щёчки снизу */
  ctx.fillStyle = cheek;
  ctx.fillRect(2, 11, 4, 2); ctx.fillRect(10, 11, 4, 2);

  /* Глаза по краям */
  ctx.fillStyle = eyeW;
  ctx.fillRect(2, 9, 2, 2); ctx.fillRect(12, 9, 2, 2);
  ctx.fillStyle = dark;
  ctx.fillRect(4, 9, 1, 2); ctx.fillRect(11, 9, 1, 2);

  /* Выступающий носик по центру */
  ctx.fillStyle = furHi;
  ctx.fillRect(6, 10, 4, 2);
  ctx.fillStyle = cheek;
  ctx.fillRect(6, 12, 4, 2);
  ctx.fillStyle = dark;
  ctx.fillRect(7, 11, 2, 2);

  foxStatueIconCache.set(key, c);
  return c;
}

function drawIcon(canvasEl, id) {
  const ctx = canvasEl.getContext('2d');
  ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
  ctx.imageSmoothingEnabled = false;
  if (!id) return;

  if (id === ITEM_WATER_BUCKET) {
    ctx.drawImage(getWaterBucketCanvas(), 0, 0, TILE, TILE, 0, 0, canvasEl.width, canvasEl.height);
    return;
  }

  if (id === B.OAK_DOOR || id === B.OAK_DOOR_OPEN) {
    ctx.drawImage(getOakDoorItemCanvas(), 0, 0, TILE, TILE, 0, 0, canvasEl.width, canvasEl.height);
    return;
  }

  if (id === B.GOLD_FOX_STATUE || id === B.STONE_FOX_STATUE) {
    ctx.drawImage(getFoxStatueIconCanvas(id === B.GOLD_FOX_STATUE), 0, 0, TILE, TILE, 0, 0, canvasEl.width, canvasEl.height);
    return;
  }

  const itemDef = ITEMS.get(id);
  if (itemDef) {
    ctx.drawImage(getItemIconCanvas(itemDef), 0, 0, TILE, TILE, 0, 0, canvasEl.width, canvasEl.height);
    return;
  }

  const egg = SPAWN_EGGS.get(id);
  if (egg) {
    ctx.drawImage(getEggCanvas(egg), 0, 0, TILE, TILE, 0, 0, canvasEl.width, canvasEl.height);
    return;
  }

  if (id === B.GLASS) {
    ctx.fillStyle = 'rgba(120, 180, 235, 0.16)';
    ctx.fillRect(0, 0, canvasEl.width, canvasEl.height);
  }

  const def = BLOCKS[id];
  if (!def) return;
  const tile = def.icon !== undefined ? def.icon : def.top;
  const col = tile % ATLAS_TILES;
  const row = Math.floor(tile / ATLAS_TILES);
  ctx.drawImage(atlasCanvas, col * TILE, row * TILE, TILE, TILE, 0, 0, canvasEl.width, canvasEl.height);
}
