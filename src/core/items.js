'use strict';

/* ============================================================
   CUBECRAFT — Предметы, 30 инструментов, 20 предметов брони и правила добычи
   ============================================================ */

/* ------------------------------------------------------------------
   Предметы: ресурсы, инструменты (оригинальные характеристики) и броня
   ------------------------------------------------------------------ */
const I = {
  STICK: 200,
  COAL: 201,
  IRON_INGOT: 202,
  COPPER_INGOT: 203,
  GOLD_INGOT: 204,
  REDSTONE: 205,
  LAPIS: 206,
  EMERALD: 207,
  DIAMOND: 208,
  LEATHER: 209,
  FLINT_AND_STEEL: 210,
  BLAZE_ROD: 211,
  BLAZE_POWDER: 212,
  FOX_STONE: 213,
  QUARTZ: 215,
  PAINTING: 216,
  RAW_IRON: 217,
  RAW_COPPER: 218,
  RAW_GOLD: 219,
  WHEAT_SEEDS: 220,
  WHEAT: 221,
  BREAD: 222,
  APPLE: 223,
  RAW_PORKCHOP: 224,
  COOKED_PORKCHOP: 225,
  RAW_BEEF: 226,
  COOKED_BEEF: 227,
  RAW_MUTTON: 228,
  COOKED_MUTTON: 229,
  RAW_CHICKEN: 230,
  COOKED_CHICKEN: 231,
  BUCKET: 232,
  LAVA_BUCKET: 233,
};

const ITEMS = new Map();
function registerItem(def) {
  ITEMS.set(def.id, def);
  return def;
}

registerItem({ id: ITEM_WATER_BUCKET, name: 'Ведро воды', cat: 'special', maxStack: 1, kind: 'bucket' });
registerItem({ id: I.BUCKET, name: 'Ведро', cat: 'tools', maxStack: 16, kind: 'empty_bucket', sprite: 'empty_bucket', color: '#c8d0d8', hi: '#ffffff', shade: '#8d96a0' });
registerItem({ id: I.LAVA_BUCKET, name: 'Ведро лавы', cat: 'special', maxStack: 1, kind: 'lava_bucket', sprite: 'lava_bucket', color: '#f26419', hi: '#ffe066', shade: '#b83208' });
registerItem({ id: I.STICK, name: 'Палка', cat: 'special', maxStack: 64, kind: 'mat', color: '#8f6739', hi: '#b58a55' });
registerItem({ id: I.COAL, name: 'Уголь', cat: 'special', maxStack: 64, kind: 'mat', color: '#2b2d30', hi: '#52565c' });
registerItem({ id: I.IRON_INGOT, name: 'Железный слиток', cat: 'special', maxStack: 64, kind: 'ingot', color: '#cfd6dc', hi: '#ffffff', shade: '#8d96a0' });
registerItem({ id: I.COPPER_INGOT, name: 'Медный слиток', cat: 'special', maxStack: 64, kind: 'ingot', color: '#d47448', hi: '#f2a277', shade: '#964927' });
registerItem({ id: I.GOLD_INGOT, name: 'Золотой слиток', cat: 'special', maxStack: 64, kind: 'ingot', color: '#f3cb3e', hi: '#fff199', shade: '#b58416' });
registerItem({ id: I.REDSTONE, name: 'Редстоун', cat: 'special', maxStack: 64, kind: 'dust', color: '#d92820', hi: '#ff6a60' });
registerItem({ id: I.LAPIS, name: 'Лазурит', cat: 'special', maxStack: 64, kind: 'gem', color: '#2b59d4', hi: '#6ea2ff', shade: '#183385' });
registerItem({ id: I.EMERALD, name: 'Изумруд', cat: 'special', maxStack: 64, kind: 'gem', color: '#23c95b', hi: '#82ffb0', shade: '#107a34' });
registerItem({ id: I.DIAMOND, name: 'Алмаз', cat: 'special', maxStack: 64, kind: 'gem', color: '#45e5ed', hi: '#b8ffff', shade: '#1c9da8' });
registerItem({ id: I.LEATHER, name: 'Кожа', cat: 'special', maxStack: 64, kind: 'leather', color: '#9c5a32', hi: '#c47b4d', shade: '#66381c' });
registerItem({ id: I.FLINT_AND_STEEL, name: 'Огниво', cat: 'tools', maxStack: 1, kind: 'flint_and_steel', durability: 64, color: '#c4ccd4', hi: '#ffffff', shade: '#586068' });
registerItem({ id: I.BLAZE_ROD, name: 'Огненный стержень', cat: 'special', maxStack: 64, kind: 'blaze_rod', color: '#ffae19', hi: '#fff475', shade: '#c44b08' });
registerItem({ id: I.BLAZE_POWDER, name: 'Огненный порошок', cat: 'special', maxStack: 64, kind: 'dust', color: '#ff8c1a', hi: '#ffe74d', shade: '#b83208' });
registerItem({ id: I.FOX_STONE, name: 'Лисий камень', cat: 'special', maxStack: 64, kind: 'fox_stone', color: '#ff7b1c', hi: '#fff28a', shade: '#b82e14' });
registerItem({ id: I.QUARTZ, name: 'Незер-кварц', cat: 'special', maxStack: 64, kind: 'gem', color: '#eae2d6', hi: '#ffffff', shade: '#b5aa9c' });
registerItem({ id: I.PAINTING, name: 'Картина (Свити Фокс)', cat: 'build', maxStack: 64, kind: 'painting', color: '#eb7826', hi: '#ff9ec4', shade: '#6e4522' });
registerItem({ id: I.RAW_IRON, name: 'Рудное железо', cat: 'special', maxStack: 64, kind: 'raw_ore', color: '#c4a68e', hi: '#e8d4c0', shade: '#7d6250' });
registerItem({ id: I.RAW_COPPER, name: 'Рудная медь', cat: 'special', maxStack: 64, kind: 'raw_ore', color: '#d47448', hi: '#5ec99a', shade: '#8a4220' });
registerItem({ id: I.RAW_GOLD, name: 'Рудное золото', cat: 'special', maxStack: 64, kind: 'raw_ore', color: '#f3cb3e', hi: '#fff4a8', shade: '#a87612' });
registerItem({ id: I.WHEAT_SEEDS, name: 'Семена пшеницы', cat: 'nature', maxStack: 64, kind: 'seeds', color: '#7cb53c', hi: '#b5e36b', shade: '#4c7522' });
registerItem({ id: I.WHEAT, name: 'Пшеница', cat: 'nature', maxStack: 64, kind: 'wheat', color: '#d4b44a', hi: '#f2df7e', shade: '#917424' });
registerItem({ id: I.BREAD, name: 'Хлеб', cat: 'nature', maxStack: 64, kind: 'food', food: 5, sprite: 'bread', color: '#c88c38', hi: '#e8bc68', shade: '#7a4d18' });
registerItem({ id: I.APPLE, name: 'Яблоко', cat: 'nature', maxStack: 64, kind: 'food', food: 4, sprite: 'apple', color: '#d62828', hi: '#ff7b7b', shade: '#871414' });
registerItem({ id: I.RAW_PORKCHOP, name: 'Сырая свинина', cat: 'nature', maxStack: 64, kind: 'food', food: 3, sprite: 'meat', color: '#e88b8b', hi: '#ffd2d2', shade: '#b55555' });
registerItem({ id: I.COOKED_PORKCHOP, name: 'Жареная свинина', cat: 'nature', maxStack: 64, kind: 'food', food: 8, sprite: 'meat', color: '#c48a54', hi: '#e8be8c', shade: '#7a4b24' });
registerItem({ id: I.RAW_BEEF, name: 'Сырая говядина', cat: 'nature', maxStack: 64, kind: 'food', food: 3, sprite: 'meat', color: '#c93e3e', hi: '#f29898', shade: '#7d1e1e' });
registerItem({ id: I.COOKED_BEEF, name: 'Стейк', cat: 'nature', maxStack: 64, kind: 'food', food: 8, sprite: 'meat', color: '#7a4228', hi: '#b56e48', shade: '#452010' });
registerItem({ id: I.RAW_MUTTON, name: 'Сырая баранина', cat: 'nature', maxStack: 64, kind: 'food', food: 2, sprite: 'meat', color: '#d45a64', hi: '#f5b0b6', shade: '#8c2c34' });
registerItem({ id: I.COOKED_MUTTON, name: 'Жареная баранина', cat: 'nature', maxStack: 64, kind: 'food', food: 6, sprite: 'meat', color: '#945638', hi: '#c98863', shade: '#542c18' });
registerItem({ id: I.RAW_CHICKEN, name: 'Сырая курятина', cat: 'nature', maxStack: 64, kind: 'food', food: 2, sprite: 'meat', color: '#f0c4b8', hi: '#fff0eb', shade: '#c48d7e' });
registerItem({ id: I.COOKED_CHICKEN, name: 'Жареная курятина', cat: 'nature', maxStack: 64, kind: 'food', food: 6, sprite: 'meat', color: '#c98438', hi: '#edb868', shade: '#7d4b18' });

/* Инструменты: точные характеристики Minecraft Java Edition */
const TOOL_TIERS = [
  { key: 'wood', name: 'Деревянн', speed: 2, dur: 59, tier: 1, col: '#9e7540', hi: '#c4985a', sh: '#694922', matId: B.PLANKS, dmg: { sword: 4, axe: 7, pickaxe: 2, shovel: 2.5, hoe: 1 } },
  { key: 'stone', name: 'Каменн', speed: 4, dur: 131, tier: 2, col: '#8d9196', hi: '#b6bbc2', sh: '#595d63', matId: B.COBBLE, dmg: { sword: 5, axe: 9, pickaxe: 3, shovel: 3.5, hoe: 1 } },
  { key: 'copper', name: 'Медн', speed: 5, dur: 190, tier: 2, col: '#d47448', hi: '#f2a277', sh: '#8c4422', matId: I.COPPER_INGOT, dmg: { sword: 5.5, axe: 9, pickaxe: 3.5, shovel: 4, hoe: 1 } },
  { key: 'iron', name: 'Железн', speed: 6, dur: 250, tier: 3, col: '#d4dbe0', hi: '#ffffff', sh: '#848d96', matId: I.IRON_INGOT, dmg: { sword: 6, axe: 9, pickaxe: 4, shovel: 4.5, hoe: 1 } },
  { key: 'gold', name: 'Золот', speed: 12, dur: 32, tier: 1, col: '#f5cc3b', hi: '#fff29e', sh: '#ad7d10', matId: I.GOLD_INGOT, dmg: { sword: 4, axe: 7, pickaxe: 2, shovel: 2.5, hoe: 1 } },
  { key: 'diamond', name: 'Алмазн', speed: 8, dur: 1561, tier: 4, col: '#45e5ed', hi: '#b8ffff', sh: '#1b99a3', matId: I.DIAMOND, dmg: { sword: 7, axe: 9, pickaxe: 5, shovel: 5.5, hoe: 1 } },
];
const TOOL_TYPES = [
  { key: 'sword', suffix: 'ый меч', kind: 'sword' },
  { key: 'pickaxe', suffix: 'ая кирка', kind: 'pickaxe' },
  { key: 'axe', suffix: 'ый топор', kind: 'axe' },
  { key: 'shovel', suffix: 'ая лопата', kind: 'shovel' },
  { key: 'hoe', suffix: 'ая мотыга', kind: 'hoe' },
];
let nextToolId = 300;
for (const tr of TOOL_TIERS) {
  for (const tt of TOOL_TYPES) {
    const id = nextToolId++;
    const keyName = (tr.key + '_' + tt.key).toUpperCase();
    I[keyName] = id;
    const label = (tr.key === 'gold' && (tt.key === 'sword' || tt.key === 'axe'))
      ? tr.name + 'ой ' + tt.suffix.split(' ')[1]
      : tr.name + tt.suffix;
    registerItem({
      id,
      name: label,
      cat: 'tools',
      maxStack: 1,
      kind: 'tool',
      toolType: tt.key,
      tier: tr.tier,
      speed: tr.speed,
      damage: tr.dmg[tt.key],
      durability: tr.dur,
      color: tr.col,
      hi: tr.hi,
      shade: tr.sh,
      matId: tr.matId,
    });
  }
}

/* Броня: 5 материалов × 4 слота (точные очки защиты из 20 и прочность) */
const ARMOR_TIERS = [
  { key: 'leather', name: 'Кожан', col: '#9c5a32', hi: '#c97e50', sh: '#5e3217', matId: I.LEATHER, def: [1, 3, 2, 1], dur: [55, 80, 75, 65] },
  { key: 'copper', name: 'Медн', col: '#d47448', hi: '#f2a277', sh: '#8c4422', matId: I.COPPER_INGOT, def: [2, 4, 3, 2], dur: [121, 176, 165, 143] },
  { key: 'iron', name: 'Железн', col: '#d4dbe0', hi: '#ffffff', sh: '#848d96', matId: I.IRON_INGOT, def: [2, 6, 5, 2], dur: [165, 240, 225, 195] },
  { key: 'gold', name: 'Золот', col: '#f5cc3b', hi: '#fff29e', sh: '#ad7d10', matId: I.GOLD_INGOT, def: [2, 5, 3, 1], dur: [77, 112, 105, 91] },
  { key: 'diamond', name: 'Алмазн', col: '#45e5ed', hi: '#b8ffff', sh: '#1b99a3', matId: I.DIAMOND, def: [3, 8, 6, 3], dur: [363, 528, 495, 429] },
];
const ARMOR_SLOTS = [
  { key: 'helmet', slot: 0, suffix: 'ый шлем', goldSuffix: 'ой шлем' },
  { key: 'chestplate', slot: 1, suffix: 'ый нагрудник', goldSuffix: 'ой нагрудник' },
  { key: 'leggings', slot: 2, suffix: 'ые поножи', goldSuffix: 'ые поножи' },
  { key: 'boots', slot: 3, suffix: 'ые ботинки', goldSuffix: 'ые ботинки' },
];
let nextArmorId = 400;
for (const ar of ARMOR_TIERS) {
  for (const sl of ARMOR_SLOTS) {
    const id = nextArmorId++;
    const keyName = (ar.key + '_' + sl.key).toUpperCase();
    I[keyName] = id;
    const label = ar.name + (ar.key === 'gold' ? sl.goldSuffix : sl.suffix);
    registerItem({
      id,
      name: label,
      cat: 'armor',
      maxStack: 1,
      kind: 'armor',
      armorSlot: sl.slot,
      armorKey: sl.key,
      defense: ar.def[sl.slot],
      durability: ar.dur[sl.slot],
      color: ar.col,
      hi: ar.hi,
      shade: ar.sh,
      matId: ar.matId,
    });
  }
}

/* Профиль добычи блоков: рекомендуемый инструмент, минимальный уровень кирки, дроп */
const BLOCK_HARVEST = {
  [B.GRASS]: { tool: 'shovel', drop: B.DIRT },
  [B.DIRT]: { tool: 'shovel' },
  [B.SAND]: { tool: 'shovel' },
  [B.RED_SAND]: { tool: 'shovel' },
  [B.GRAVEL]: { tool: 'shovel' },
  [B.CLAY]: { tool: 'shovel' },
  [B.SNOW]: { tool: 'shovel' },
  [B.FARMLAND]: { tool: 'shovel', drop: B.DIRT },
  [B.LOG]: { tool: 'axe' },
  [B.BIRCH_LOG]: { tool: 'axe' },
  [B.SPRUCE_LOG]: { tool: 'axe' },
  [B.CHERRY_LOG]: { tool: 'axe' },
  [B.PLANKS]: { tool: 'axe' },
  [B.CHERRY_PLANKS]: { tool: 'axe' },
  [B.OAK_FENCE]: { tool: 'axe' },
  [B.CRAFTING_TABLE]: { tool: 'axe' },
  [B.BOOKSHELF]: { tool: 'axe' },
  [B.CHEST]: { tool: 'axe' },
  [B.BED]: { tool: 'axe', drop: B.BED },
  [B.BED_HEAD]: { tool: 'axe', drop: B.BED },
  [B.OAK_DOOR]: { tool: 'axe', drop: B.OAK_DOOR },
  [B.OAK_DOOR_OPEN]: { tool: 'axe', drop: B.OAK_DOOR },
  [B.JACK_LANTERN]: { tool: 'axe' },
  [B.HAY_BALE]: { tool: 'hoe' },
  [B.SPONGE]: { tool: 'hoe' },
  [B.WET_SPONGE]: { tool: 'hoe' },
  [B.LEAVES]: { tool: 'hoe', drop: I.STICK, chance: 0.35 },
  [B.BIRCH_LEAVES]: { tool: 'hoe', drop: I.STICK, chance: 0.35 },
  [B.SPRUCE_LEAVES]: { tool: 'hoe', drop: I.STICK, chance: 0.35 },
  [B.CHERRY_LEAVES]: { tool: 'hoe', drop: B.PINK_PETALS, chance: 0.45 },
  [B.STONE]: { tool: 'pickaxe', minTier: 1, drop: B.COBBLE },
  [B.DEEPSLATE]: { tool: 'pickaxe', minTier: 1 },
  [B.COBBLE]: { tool: 'pickaxe', minTier: 1 },
  [B.MOSSY_COBBLE]: { tool: 'pickaxe', minTier: 1 },
  [B.STONE_BRICKS]: { tool: 'pickaxe', minTier: 1 },
  [B.BRICK]: { tool: 'pickaxe', minTier: 1 },
  [B.SANDSTONE]: { tool: 'pickaxe', minTier: 1 },
  [B.TERRACOTTA]: { tool: 'pickaxe', minTier: 1 },
  [B.ICE]: { tool: 'pickaxe', minTier: 1 },
  [B.RAIL]: { tool: 'pickaxe', minTier: 1 },
  [B.MINECART_CHEST]: { tool: 'pickaxe', minTier: 1, drop: I.IRON_INGOT, count: 3 },
  [B.COBWEB]: { tool: 'sword' },
  [B.COAL_ORE]: { tool: 'pickaxe', minTier: 1, drop: I.COAL, count: 1 },
  [B.COPPER_ORE]: { tool: 'pickaxe', minTier: 1, drop: I.RAW_COPPER, count: 2 },
  [B.IRON_ORE]: { tool: 'pickaxe', minTier: 2, drop: I.RAW_IRON, count: 1 },
  [B.LAPIS_ORE]: { tool: 'pickaxe', minTier: 2, drop: I.LAPIS, count: 4 },
  [B.GOLD_ORE]: { tool: 'pickaxe', minTier: 3, drop: I.RAW_GOLD, count: 1 },
  [B.REDSTONE_ORE]: { tool: 'pickaxe', minTier: 3, drop: I.REDSTONE, count: 4 },
  [B.DIAMOND_ORE]: { tool: 'pickaxe', minTier: 3, drop: I.DIAMOND, count: 1 },
  [B.EMERALD_ORE]: { tool: 'pickaxe', minTier: 3, drop: I.EMERALD, count: 1 },
  [B.DEEPSLATE_COAL_ORE]: { tool: 'pickaxe', minTier: 1, drop: I.COAL, count: 1 },
  [B.DEEPSLATE_COPPER_ORE]: { tool: 'pickaxe', minTier: 1, drop: I.RAW_COPPER, count: 2 },
  [B.DEEPSLATE_IRON_ORE]: { tool: 'pickaxe', minTier: 2, drop: I.RAW_IRON, count: 1 },
  [B.DEEPSLATE_LAPIS_ORE]: { tool: 'pickaxe', minTier: 2, drop: I.LAPIS, count: 4 },
  [B.DEEPSLATE_GOLD_ORE]: { tool: 'pickaxe', minTier: 3, drop: I.RAW_GOLD, count: 1 },
  [B.DEEPSLATE_REDSTONE_ORE]: { tool: 'pickaxe', minTier: 3, drop: I.REDSTONE, count: 4 },
  [B.DEEPSLATE_DIAMOND_ORE]: { tool: 'pickaxe', minTier: 3, drop: I.DIAMOND, count: 1 },
  [B.DEEPSLATE_EMERALD_ORE]: { tool: 'pickaxe', minTier: 3, drop: I.EMERALD, count: 1 },
  [B.FURNACE]: { tool: 'pickaxe', minTier: 1, drop: B.FURNACE },
  [B.FURNACE_LIT]: { tool: 'pickaxe', minTier: 1, drop: B.FURNACE },
  [B.TALL_GRASS]: { drop: I.WHEAT_SEEDS, chance: 0.2 },
  [B.WHEAT]: { drop: I.WHEAT_SEEDS, count: 1 },
  [B.WHEAT_1]: { drop: I.WHEAT_SEEDS, count: 1 },
  [B.WHEAT_2]: { drop: I.WHEAT_SEEDS, count: 1 },
  [B.WHEAT_3]: { drop: I.WHEAT, count: 1 },
  [B.IRON_BLOCK]: { tool: 'pickaxe', minTier: 2 },
  [B.GOLD_BLOCK]: { tool: 'pickaxe', minTier: 3 },
  [B.DIAMOND_BLOCK]: { tool: 'pickaxe', minTier: 3 },
  [B.OBSIDIAN]: { tool: 'pickaxe', minTier: 4 },
  [B.SPAWNER]: { tool: 'pickaxe', minTier: 1, drop: 0, count: 0 },
  [B.NETHERRACK]: { tool: 'pickaxe', minTier: 1 },
  [B.NETHER_BRICKS]: { tool: 'pickaxe', minTier: 1 },
  [B.BASALT]: { tool: 'pickaxe', minTier: 1 },
  [B.SOUL_SAND]: { tool: 'shovel' },
  [B.NETHER_QUARTZ_ORE]: { tool: 'pickaxe', minTier: 1, drop: I.QUARTZ, count: 1 },
  [B.NETHER_GOLD_ORE]: { tool: 'pickaxe', minTier: 1, drop: I.RAW_GOLD, count: 1 },
  [B.TORII_WOOD]: { tool: 'axe' },
  [B.FOX_GRASS]: { tool: 'shovel', drop: B.DIRT },
  [B.FOX_STONE_BLOCK]: { tool: 'pickaxe', minTier: 1 },
  [B.FOX_LOG]: { tool: 'axe' },
  [B.FOX_PLANKS]: { tool: 'axe' },
  [B.FOX_LEAVES]: { tool: 'hoe', drop: I.STICK, chance: 0.35 },
  [B.GOLD_FOX_STATUE]: { tool: 'pickaxe', minTier: 1 },
  [B.STONE_FOX_STATUE]: { tool: 'pickaxe', minTier: 1 },
};

const FAST_SOLID = new Uint8Array(256);
const FAST_FULL_CUBE = new Uint8Array(256);
const FAST_OCCLUDING = new Uint8Array(256);
for (let id = 0; id < 256; id++) {
  const def = BLOCKS[id];
  if (!def) continue;
  if (def.solid) FAST_SOLID[id] = 1;
  if (def.shape === 'cube') {
    FAST_FULL_CUBE[id] = 1;
    if (id !== B.WATER && id !== B.GLASS && !def.emissive) FAST_OCCLUDING[id] = 1;
  }
}
function isSolid(id) { return FAST_SOLID[id] === 1; }
function isFullCube(id) { return FAST_FULL_CUBE[id] === 1; }
function isOccluding(id) { return FAST_OCCLUDING[id] === 1; }
function getTile(id, kind, dir) {
  const def = BLOCKS[id];
  if (kind === 'side' && def.front !== undefined && dir && dir[2] === 1) return def.front;
  return def[kind];
}
