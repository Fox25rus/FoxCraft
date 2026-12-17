'use strict';

/* ============================================================
   CUBECRAFT — Определения всех 53 блоков, руд, граней и AO
   ============================================================ */

/* ------------------------------------------------------------------
   Блоки и их текстуры (16×16 пикселей)
   ------------------------------------------------------------------ */
const B = {
  AIR: 0,
  GRASS: 1,
  DIRT: 2,
  STONE: 3,
  SAND: 4,
  WATER: 5,
  LOG: 6,
  LEAVES: 7,
  PLANKS: 8,
  GLASS: 9,
  BRICK: 10,
  COBBLE: 11,
  SNOW: 12,
  COAL_ORE: 13,
  IRON_ORE: 14,
  BEDROCK: 15,
  GLOWSTONE: 16,
  GOLD_ORE: 17,
  DIAMOND_ORE: 18,
  CRAFTING_TABLE: 19,
  BOOKSHELF: 20,
  OBSIDIAN: 21,
  CACTUS: 22,
  WOOL_RED: 23,
  WOOL_BLUE: 24,
  SANDSTONE: 25,
  BIRCH_LOG: 26,
  BIRCH_LEAVES: 27,
  SPRUCE_LOG: 28,
  SPRUCE_LEAVES: 29,
  EMERALD_ORE: 30,
  WOOL_GREEN: 31,
  WOOL_YELLOW: 32,
  SEA_LANTERN: 33,
  JACK_LANTERN: 34,
  TNT: 35,
  TORCH: 36,
  TALL_GRASS: 37,
  POPPY: 38,
  DANDELION: 39,
  STONE_BRICKS: 40,
  MOSSY_COBBLE: 41,
  HAY_BALE: 42,
  FARMLAND: 43,
  WHEAT: 44,
  OAK_FENCE: 45,
  CLAY: 46,
  GRAVEL: 47,
  IRON_BLOCK: 48,
  GOLD_BLOCK: 49,
  DIAMOND_BLOCK: 50,
  COPPER_ORE: 51,
  REDSTONE_ORE: 52,
  LAPIS_ORE: 53,
  DEEPSLATE: 54,
  CHERRY_LOG: 55,
  CHERRY_LEAVES: 56,
  CHERRY_PLANKS: 57,
  PINK_PETALS: 58,
  TERRACOTTA: 59,
  RED_SAND: 60,
  ICE: 61,
  RAIL: 62,
  COBWEB: 63,
  CHEST: 64,
  MINECART_CHEST: 65,
  NETHERRACK: 66,
  NETHER_BRICKS: 67,
  SOUL_SAND: 68,
  LAVA: 69,
  NETHER_QUARTZ_ORE: 70,
  NETHER_GOLD_ORE: 71,
  NETHER_PORTAL: 72,
  BASALT: 73,
  TORII_WOOD: 74,
  FOX_GRASS: 75,
  FOX_STONE_BLOCK: 76,
  FOX_LOG: 77,
  FOX_LEAVES: 78,
  FOX_PLANKS: 79,
  GOLD_FOX_STATUE: 80,
  STONE_FOX_STATUE: 81,
  SWEETIE_PORTAL: 82,
  SWEETIE_RETURN_PORTAL: 83,
  SWEETIE_CORE: 84,
  FURNACE: 85,
  FURNACE_LIT: 86,
  DEEPSLATE_COAL_ORE: 87,
  DEEPSLATE_COPPER_ORE: 88,
  DEEPSLATE_IRON_ORE: 89,
  DEEPSLATE_GOLD_ORE: 90,
  DEEPSLATE_REDSTONE_ORE: 91,
  DEEPSLATE_LAPIS_ORE: 92,
  DEEPSLATE_DIAMOND_ORE: 93,
  DEEPSLATE_EMERALD_ORE: 94,
  OAK_SAPLING: 95,
  BIRCH_SAPLING: 96,
  SPRUCE_SAPLING: 97,
  CHERRY_SAPLING: 98,
  WHEAT_1: 99,
  WHEAT_2: 122,
  WHEAT_3: 123,
  BED: 124,
  OAK_DOOR: 125,
  OAK_DOOR_OPEN: 126,
  BED_HEAD: 127,
  SPONGE: 128,
  WET_SPONGE: 129,
  SPAWNER: 130,
};

const ITEM_WATER_BUCKET = 150;

const TILE_NAMES = [
  'grass_top', 'grass_side', 'dirt', 'stone', 'sand', 'water',
  'log_side', 'log_top', 'leaves', 'planks', 'glass', 'brick',
  'cobble', 'snow', 'coal_ore', 'iron_ore', 'bedrock',
  'glowstone', 'gold_ore', 'diamond_ore', 'craft_top', 'craft_side',
  'bookshelf', 'obsidian', 'cactus_side', 'cactus_top', 'wool_red', 'wool_blue',
  'sandstone_side', 'sandstone_top', 'birch_side', 'birch_top', 'birch_leaves',
  'spruce_side', 'spruce_top', 'spruce_leaves', 'emerald_ore',
  'wool_green', 'wool_yellow', 'sea_lantern', 'pumpkin_top', 'pumpkin_side', 'jack_face',
  'tnt_side', 'tnt_top', 'tnt_bottom', 'torch', 'tall_grass', 'poppy', 'dandelion',
  'stone_bricks', 'mossy_cobble', 'hay_side', 'hay_top', 'farmland_top', 'wheat',
  'clay', 'gravel', 'iron_block', 'gold_block', 'diamond_block',
  'copper_ore', 'redstone_ore', 'lapis_ore',
  'deepslate', 'cherry_side', 'cherry_top', 'cherry_leaves', 'cherry_planks',
  'pink_petals', 'terracotta', 'red_sand', 'ice', 'rail', 'cobweb',
  'chest_top', 'chest_side', 'chest_front', 'minecart_side',
  'netherrack', 'nether_bricks', 'soul_sand', 'lava', 'nether_quartz_ore',
  'nether_gold_ore', 'nether_portal', 'basalt_side', 'basalt_top',
  'torii_wood', 'fox_grass_top', 'fox_grass_side', 'fox_stone_block',
  'fox_log_side', 'fox_log_top', 'fox_leaves', 'fox_planks',
  'gold_fox_statue', 'stone_fox_statue', 'sweetie_portal', 'sweetie_core',
  'furnace_front', 'furnace_front_lit', 'furnace_side', 'furnace_top',
  'deepslate_coal_ore', 'deepslate_copper_ore', 'deepslate_iron_ore', 'deepslate_gold_ore',
  'deepslate_redstone_ore', 'deepslate_lapis_ore', 'deepslate_diamond_ore', 'deepslate_emerald_ore',
  'oak_sapling', 'birch_sapling', 'spruce_sapling', 'cherry_sapling',
  'wheat_0', 'wheat_1', 'wheat_2', 'wheat_3',
  'bed_top', 'bed_side', 'oak_door', 'oak_door_top', 'oak_door_bottom',
  'bed_head_top', 'bed_foot_top', 'bed_head_side', 'bed_foot_side', 'bed_head_end', 'bed_foot_end',
  'sponge', 'wet_sponge', 'spawner',
  'gold_fox_fur', 'gold_fox_face', 'gold_fox_snout', 'gold_fox_tail_tip', 'gold_fox_ear', 'gold_fox_leg',
  'stone_fox_fur', 'stone_fox_face', 'stone_fox_snout', 'stone_fox_tail_tip', 'stone_fox_ear', 'stone_fox_leg',
];
const T = {};
TILE_NAMES.forEach((name, i) => { T[name.toUpperCase()] = i; });

const BLOCKS = [];
const LIGHT_LEVEL = new Uint8Array(256);

function defineBlock(id, name, opts) {
  const def = {
    id,
    name,
    solid: true,
    placeable: true,
    shape: 'cube',
    replaceable: false,
    needsSupport: false,
    emissive: false,
    light: 0,
    hardness: 0.75,
    blastResistant: false,
    cat: 'build',
    color: 0xffffff,
    top: opts.all,
    side: opts.all,
    bottom: opts.all,
    front: undefined,
  };
  Object.assign(def, opts);
  BLOCKS[id] = def;
  LIGHT_LEVEL[id] = def.light | 0;
}

BLOCKS[B.AIR] = {
  id: B.AIR, name: 'Воздух', solid: false, placeable: false,
  shape: 'none', replaceable: true, needsSupport: false,
  emissive: false, light: 0, hardness: 0, blastResistant: false, cat: 'none',
  top: 0, side: 0, bottom: 0, color: 0x000000,
};

defineBlock(B.GRASS, 'Трава', { top: T.GRASS_TOP, side: T.GRASS_SIDE, bottom: T.DIRT, icon: T.GRASS_SIDE, hardness: 0.45, cat: 'nature', color: 0x6b9b3a });
defineBlock(B.DIRT, 'Земля', { all: T.DIRT, hardness: 0.42, cat: 'nature', color: 0x7a5438 });
defineBlock(B.STONE, 'Камень', { all: T.STONE, hardness: 1.1, cat: 'nature', color: 0x8a8a8a });
defineBlock(B.SAND, 'Песок', { all: T.SAND, hardness: 0.38, cat: 'nature', color: 0xe0d6a2 });
defineBlock(B.SANDSTONE, 'Песчаник', { top: T.SANDSTONE_TOP, side: T.SANDSTONE_SIDE, bottom: T.SANDSTONE_TOP, icon: T.SANDSTONE_SIDE, hardness: 0.95, cat: 'nature', color: 0xd9cb96 });
defineBlock(B.GRAVEL, 'Гравий', { all: T.GRAVEL, hardness: 0.48, cat: 'nature', color: 0x8a8580 });
defineBlock(B.CLAY, 'Глина', { all: T.CLAY, hardness: 0.52, cat: 'nature', color: 0x9ca4b2 });
defineBlock(B.WATER, 'Вода', { all: T.WATER, solid: false, placeable: false, shape: 'cube', hardness: 0, cat: 'none', color: 0x3b6fd4 });
defineBlock(B.LOG, 'Дубовое бревно', { top: T.LOG_TOP, side: T.LOG_SIDE, bottom: T.LOG_TOP, icon: T.LOG_SIDE, hardness: 0.85, cat: 'nature', color: 0x6b4a2b });
defineBlock(B.LEAVES, 'Листва дуба', { all: T.LEAVES, hardness: 0.22, cat: 'nature', color: 0x3f7d2a });
defineBlock(B.BIRCH_LOG, 'Берёзовое бревно', { top: T.BIRCH_TOP, side: T.BIRCH_SIDE, bottom: T.BIRCH_TOP, icon: T.BIRCH_SIDE, hardness: 0.85, cat: 'nature', color: 0xd8d3c8 });
defineBlock(B.BIRCH_LEAVES, 'Листва берёзы', { all: T.BIRCH_LEAVES, hardness: 0.22, cat: 'nature', color: 0x63993e });
defineBlock(B.SPRUCE_LOG, 'Еловое бревно', { top: T.SPRUCE_TOP, side: T.SPRUCE_SIDE, bottom: T.SPRUCE_TOP, icon: T.SPRUCE_SIDE, hardness: 0.85, cat: 'nature', color: 0x452d19 });
defineBlock(B.SPRUCE_LEAVES, 'Хвоя ели', { all: T.SPRUCE_LEAVES, hardness: 0.22, cat: 'nature', color: 0x2b5936 });
defineBlock(B.PLANKS, 'Доски', { all: T.PLANKS, hardness: 0.72, cat: 'build', color: 0xb08a4f });
defineBlock(B.OAK_FENCE, 'Дубовый забор', { all: T.PLANKS, shape: 'post', hardness: 0.65, cat: 'build', color: 0xa57f45 });
defineBlock(B.COBBLE, 'Булыжник', { all: T.COBBLE, hardness: 1.15, cat: 'build', color: 0x777777 });
defineBlock(B.MOSSY_COBBLE, 'Замшелый булыжник', { all: T.MOSSY_COBBLE, hardness: 1.15, cat: 'build', color: 0x627d52 });
defineBlock(B.STONE_BRICKS, 'Каменный кирпич', { all: T.STONE_BRICKS, hardness: 1.2, cat: 'build', color: 0x848484 });
defineBlock(B.BRICK, 'Кирпич', { all: T.BRICK, hardness: 1.15, cat: 'build', color: 0xa33c2c });
defineBlock(B.GLASS, 'Стекло', { all: T.GLASS, hardness: 0.3, cat: 'build', color: 0xa8d8ff });
defineBlock(B.SNOW, 'Снег', { all: T.SNOW, hardness: 0.32, cat: 'nature', color: 0xf0f6ff });
defineBlock(B.HAY_BALE, 'Сноп сена', { top: T.HAY_TOP, side: T.HAY_SIDE, bottom: T.HAY_TOP, icon: T.HAY_SIDE, hardness: 0.42, cat: 'nature', color: 0xd9b53b });
defineBlock(B.FARMLAND, 'Пашня', { top: T.FARMLAND_TOP, side: T.DIRT, bottom: T.DIRT, icon: T.FARMLAND_TOP, hardness: 0.45, cat: 'nature', color: 0x5c3c24 });
defineBlock(B.COAL_ORE, 'Угольная руда', { all: T.COAL_ORE, hardness: 1.5, cat: 'nature', color: 0x4a4a4a });
defineBlock(B.COPPER_ORE, 'Медная руда', { all: T.COPPER_ORE, hardness: 1.5, cat: 'nature', color: 0xc9744a });
defineBlock(B.IRON_ORE, 'Железная руда', { all: T.IRON_ORE, hardness: 1.6, cat: 'nature', color: 0xc9a578 });
defineBlock(B.GOLD_ORE, 'Золотая руда', { all: T.GOLD_ORE, hardness: 1.7, cat: 'nature', color: 0xf0c948 });
defineBlock(B.REDSTONE_ORE, 'Редстоуновая руда', { all: T.REDSTONE_ORE, hardness: 1.7, light: 4, cat: 'nature', color: 0xd9342c });
defineBlock(B.LAPIS_ORE, 'Лазуритовая руда', { all: T.LAPIS_ORE, hardness: 1.6, cat: 'nature', color: 0x2c56c4 });
defineBlock(B.DIAMOND_ORE, 'Алмазная руда', { all: T.DIAMOND_ORE, hardness: 1.8, cat: 'nature', color: 0x52e0e8 });
defineBlock(B.EMERALD_ORE, 'Изумрудная руда', { all: T.EMERALD_ORE, hardness: 1.8, cat: 'nature', color: 0x2bd668 });
defineBlock(B.IRON_BLOCK, 'Железный блок', { all: T.IRON_BLOCK, hardness: 1.45, cat: 'build', color: 0xd8dce0 });
defineBlock(B.GOLD_BLOCK, 'Золотой блок', { all: T.GOLD_BLOCK, hardness: 1.35, cat: 'build', color: 0xf5cf42 });
defineBlock(B.DIAMOND_BLOCK, 'Алмазный блок', { all: T.DIAMOND_BLOCK, hardness: 1.65, cat: 'build', color: 0x5debf2 });
defineBlock(B.BEDROCK, 'Бедрок', { all: T.BEDROCK, placeable: false, hardness: Infinity, blastResistant: true, cat: 'none', color: 0x2b2b2b });
defineBlock(B.CRAFTING_TABLE, 'Верстак', { top: T.CRAFT_TOP, side: T.CRAFT_SIDE, bottom: T.PLANKS, icon: T.CRAFT_TOP, hardness: 0.78, cat: 'build', color: 0xa57440 });
defineBlock(B.BOOKSHELF, 'Книжная полка', { top: T.PLANKS, side: T.BOOKSHELF, bottom: T.PLANKS, icon: T.BOOKSHELF, hardness: 0.65, cat: 'build', color: 0x9b6e3e });
defineBlock(B.OBSIDIAN, 'Обсидиан', { all: T.OBSIDIAN, hardness: 2.4, blastResistant: true, cat: 'build', color: 0x281c3a });
defineBlock(B.CACTUS, 'Кактус', { top: T.CACTUS_TOP, side: T.CACTUS_SIDE, bottom: T.CACTUS_TOP, icon: T.CACTUS_SIDE, hardness: 0.35, needsSupport: true, cat: 'nature', color: 0x3b8a32 });
defineBlock(B.WOOL_RED, 'Красная шерсть', { all: T.WOOL_RED, hardness: 0.48, cat: 'build', color: 0xc93b34 });
defineBlock(B.WOOL_BLUE, 'Синяя шерсть', { all: T.WOOL_BLUE, hardness: 0.48, cat: 'build', color: 0x3968c4 });
defineBlock(B.WOOL_GREEN, 'Зелёная шерсть', { all: T.WOOL_GREEN, hardness: 0.48, cat: 'build', color: 0x4b9a34 });
defineBlock(B.WOOL_YELLOW, 'Жёлтая шерсть', { all: T.WOOL_YELLOW, hardness: 0.48, cat: 'build', color: 0xe2c038 });
defineBlock(B.TORCH, 'Факел', { all: T.TORCH, solid: false, shape: 'torch', hardness: 0.12, needsSupport: true, emissive: true, light: 14, cat: 'special', color: 0xffc858 });
defineBlock(B.GLOWSTONE, 'Светокамень', { all: T.GLOWSTONE, hardness: 0.32, emissive: true, light: 15, cat: 'special', color: 0xffd970 });
defineBlock(B.SEA_LANTERN, 'Морской фонарь', { all: T.SEA_LANTERN, hardness: 0.36, emissive: true, light: 15, cat: 'special', color: 0xa8f0e8 });
defineBlock(B.JACK_LANTERN, 'Светильник Джека', { top: T.PUMPKIN_TOP, side: T.PUMPKIN_SIDE, front: T.JACK_FACE, bottom: T.PUMPKIN_TOP, icon: T.JACK_FACE, hardness: 0.55, emissive: true, light: 15, cat: 'special', color: 0xe68a28 });
defineBlock(B.TNT, 'Динамит', { top: T.TNT_TOP, side: T.TNT_SIDE, bottom: T.TNT_BOTTOM, icon: T.TNT_SIDE, hardness: 0.22, cat: 'special', color: 0xd63c2d });
defineBlock(B.TALL_GRASS, 'Высокая трава', { all: T.TALL_GRASS, solid: false, shape: 'cross', hardness: 0.1, replaceable: true, needsSupport: true, cat: 'nature', color: 0x5ea037 });
defineBlock(B.POPPY, 'Мак', { all: T.POPPY, solid: false, shape: 'cross', hardness: 0.1, needsSupport: true, cat: 'nature', color: 0xd9382e });
defineBlock(B.DANDELION, 'Одуванчик', { all: T.DANDELION, solid: false, shape: 'cross', hardness: 0.1, needsSupport: true, cat: 'nature', color: 0xf2cf35 });
defineBlock(B.WHEAT, 'Ростки пшеницы', { all: T.WHEAT_0, solid: false, placeable: false, shape: 'cross', hardness: 0.08, needsSupport: true, cat: 'none', color: 0x6ea834 });
defineBlock(B.WHEAT_1, 'Всходы пшеницы', { all: T.WHEAT_1, solid: false, placeable: false, shape: 'cross', hardness: 0.1, needsSupport: true, cat: 'none', color: 0x86b83b });
defineBlock(B.WHEAT_2, 'Зелёная пшеница', { all: T.WHEAT_2, solid: false, placeable: false, shape: 'cross', hardness: 0.12, needsSupport: true, cat: 'none', color: 0xb8bd3e });
defineBlock(B.WHEAT_3, 'Спелая пшеница', { all: T.WHEAT_3, solid: false, placeable: false, shape: 'cross', hardness: 0.14, needsSupport: true, cat: 'none', color: 0xe6c347 });
defineBlock(B.DEEPSLATE, 'Глубинный сланец', { all: T.DEEPSLATE, hardness: 2.0, cat: 'nature', color: 0x4b4e57 });
defineBlock(B.CHERRY_LOG, 'Вишнёвое бревно', { top: T.CHERRY_TOP, side: T.CHERRY_SIDE, bottom: T.CHERRY_TOP, icon: T.CHERRY_SIDE, hardness: 0.85, cat: 'nature', color: 0x3f2430 });
defineBlock(B.CHERRY_LEAVES, 'Листва вишни', { all: T.CHERRY_LEAVES, hardness: 0.22, cat: 'nature', color: 0xf4a9c9 });
defineBlock(B.CHERRY_PLANKS, 'Вишнёвые доски', { all: T.CHERRY_PLANKS, hardness: 0.72, cat: 'build', color: 0xe8b2bc });
defineBlock(B.PINK_PETALS, 'Розовые лепестки', { all: T.PINK_PETALS, solid: false, shape: 'cross', hardness: 0.08, replaceable: true, needsSupport: true, cat: 'nature', color: 0xf7b5d4 });
defineBlock(B.TERRACOTTA, 'Терракота', { all: T.TERRACOTTA, hardness: 1.0, cat: 'build', color: 0xb56244 });
defineBlock(B.RED_SAND, 'Красный песок', { all: T.RED_SAND, hardness: 0.38, cat: 'nature', color: 0xc96a38 });
defineBlock(B.ICE, 'Лёд', { all: T.ICE, hardness: 0.35, cat: 'nature', color: 0x90caf9 });
defineBlock(B.RAIL, 'Рельсы', { all: T.RAIL, solid: false, shape: 'rail', hardness: 0.45, needsSupport: true, cat: 'special', color: 0x9ea4ad });
defineBlock(B.COBWEB, 'Паутина', { all: T.COBWEB, solid: false, shape: 'cross', hardness: 0.85, cat: 'special', color: 0xe6ecf0 });
defineBlock(B.CHEST, 'Сундук', { top: T.CHEST_TOP, side: T.CHEST_SIDE, front: T.CHEST_FRONT, bottom: T.CHEST_TOP, icon: T.CHEST_FRONT, hardness: 0.9, cat: 'build', color: 0xa67432 });
defineBlock(B.MINECART_CHEST, 'Вагонетка с сундуком', { top: T.CHEST_TOP, side: T.MINECART_SIDE, front: T.CHEST_FRONT, bottom: T.MINECART_SIDE, icon: T.CHEST_FRONT, shape: 'minecart', hardness: 0.75, cat: 'special', color: 0x8e7250 });
defineBlock(B.NETHERRACK, 'Незерак', { all: T.NETHERRACK, hardness: 0.45, cat: 'nature', color: 0x6e2b2b });
defineBlock(B.NETHER_BRICKS, 'Незерский кирпич', { all: T.NETHER_BRICKS, hardness: 1.5, cat: 'build', color: 0x3b1b22 });
defineBlock(B.SOUL_SAND, 'Песок душ', { all: T.SOUL_SAND, hardness: 0.45, cat: 'nature', color: 0x4f3d32 });
defineBlock(B.LAVA, 'Лава', { all: T.LAVA, solid: false, placeable: true, shape: 'cube', emissive: true, light: 15, hardness: 0, cat: 'special', color: 0xf26419 });
defineBlock(B.NETHER_QUARTZ_ORE, 'Незер-кварцевая руда', { all: T.NETHER_QUARTZ_ORE, hardness: 1.4, cat: 'nature', color: 0x9e5c56 });
defineBlock(B.NETHER_GOLD_ORE, 'Незерская золотая руда', { all: T.NETHER_GOLD_ORE, hardness: 1.4, cat: 'nature', color: 0x9e5930 });
defineBlock(B.NETHER_PORTAL, 'Портал в Нижний мир', { all: T.NETHER_PORTAL, solid: false, placeable: false, shape: 'portal_nether', emissive: true, light: 11, hardness: 0.12, blastResistant: false, cat: 'none', color: 0x8c2be8 });
defineBlock(B.BASALT, 'Базальт', { top: T.BASALT_TOP, side: T.BASALT_SIDE, bottom: T.BASALT_TOP, icon: T.BASALT_SIDE, hardness: 1.2, cat: 'nature', color: 0x49494f });
defineBlock(B.TORII_WOOD, 'Алое дерево тории', { all: T.TORII_WOOD, hardness: 0.9, cat: 'build', color: 0xc92a22 });
defineBlock(B.FOX_GRASS, 'Лисья трава', { top: T.FOX_GRASS_TOP, side: T.FOX_GRASS_SIDE, bottom: T.DIRT, icon: T.FOX_GRASS_SIDE, hardness: 0.45, cat: 'nature', color: 0xe67a28 });
defineBlock(B.FOX_STONE_BLOCK, 'Лисий камень (блок)', { all: T.FOX_STONE_BLOCK, hardness: 1.3, cat: 'build', color: 0xb55930 });
defineBlock(B.FOX_LOG, 'Лисье бревно', { top: T.FOX_LOG_TOP, side: T.FOX_LOG_SIDE, bottom: T.FOX_LOG_TOP, icon: T.FOX_LOG_SIDE, hardness: 0.85, cat: 'nature', color: 0x6b2f1c });
defineBlock(B.FOX_LEAVES, 'Огненная листва', { all: T.FOX_LEAVES, hardness: 0.22, cat: 'nature', color: 0xf27d24 });
defineBlock(B.FOX_PLANKS, 'Лисьи доски', { all: T.FOX_PLANKS, hardness: 0.72, cat: 'build', color: 0xe08d4f });
defineBlock(B.GOLD_FOX_STATUE, 'Золотая статуя лисы', { all: T.GOLD_FOX_FACE, icon: T.GOLD_FOX_FACE, shape: 'fox_statue_gold', hardness: 1.2, light: 7, cat: 'special', color: 0xf7c936 });
defineBlock(B.STONE_FOX_STATUE, 'Каменная статуя лисы', { all: T.STONE_FOX_FACE, icon: T.STONE_FOX_FACE, shape: 'fox_statue_stone', hardness: 1.2, cat: 'build', color: 0x8a8e94 });
defineBlock(B.SWEETIE_PORTAL, 'Портал Свити Фокс', { all: T.SWEETIE_PORTAL, solid: false, placeable: false, shape: 'portal_sweetie', emissive: true, light: 14, hardness: 0.12, blastResistant: false, cat: 'none', color: 0xff8533 });
defineBlock(B.SWEETIE_RETURN_PORTAL, 'Портал возврата', { all: T.SWEETIE_PORTAL, solid: false, placeable: false, shape: 'portal_sweetie', emissive: true, light: 15, hardness: 0.12, blastResistant: false, cat: 'none', color: 0xffa64d });
defineBlock(B.SWEETIE_CORE, 'Ядро Свити Фокс', { all: T.SWEETIE_CORE, hardness: 1.0, emissive: true, light: 14, cat: 'special', color: 0xff8c42 });
defineBlock(B.FURNACE, 'Печь', { top: T.FURNACE_TOP, side: T.FURNACE_SIDE, front: T.FURNACE_FRONT, bottom: T.FURNACE_TOP, icon: T.FURNACE_FRONT, hardness: 1.5, cat: 'build', color: 0x7c7e82 });
defineBlock(B.FURNACE_LIT, 'Горящая печь', { top: T.FURNACE_TOP, side: T.FURNACE_SIDE, front: T.FURNACE_FRONT_LIT, bottom: T.FURNACE_TOP, icon: T.FURNACE_FRONT_LIT, placeable: false, emissive: true, light: 13, hardness: 1.5, cat: 'none', color: 0xff9433 });
defineBlock(B.DEEPSLATE_COAL_ORE, 'Глубинная угольная руда', { all: T.DEEPSLATE_COAL_ORE, hardness: 2.1, cat: 'nature', color: 0x3b3d42 });
defineBlock(B.DEEPSLATE_COPPER_ORE, 'Глубинная медная руда', { all: T.DEEPSLATE_COPPER_ORE, hardness: 2.1, cat: 'nature', color: 0xa66444 });
defineBlock(B.DEEPSLATE_IRON_ORE, 'Глубинная железная руда', { all: T.DEEPSLATE_IRON_ORE, hardness: 2.2, cat: 'nature', color: 0xa68b6b });
defineBlock(B.DEEPSLATE_GOLD_ORE, 'Глубинная золотая руда', { all: T.DEEPSLATE_GOLD_ORE, hardness: 2.3, cat: 'nature', color: 0xc9aa3e });
defineBlock(B.DEEPSLATE_REDSTONE_ORE, 'Глубинная редстоуновая руда', { all: T.DEEPSLATE_REDSTONE_ORE, hardness: 2.3, light: 4, cat: 'nature', color: 0xb82e28 });
defineBlock(B.DEEPSLATE_LAPIS_ORE, 'Глубинная лазуритовая руда', { all: T.DEEPSLATE_LAPIS_ORE, hardness: 2.2, cat: 'nature', color: 0x2a4da8 });
defineBlock(B.DEEPSLATE_DIAMOND_ORE, 'Глубинная алмазная руда', { all: T.DEEPSLATE_DIAMOND_ORE, hardness: 2.5, cat: 'nature', color: 0x45c4cc });
defineBlock(B.DEEPSLATE_EMERALD_ORE, 'Глубинная изумрудная руда', { all: T.DEEPSLATE_EMERALD_ORE, hardness: 2.5, cat: 'nature', color: 0x26b558 });
defineBlock(B.OAK_SAPLING, 'Саженец дуба', { all: T.OAK_SAPLING, solid: false, shape: 'cross', hardness: 0.08, needsSupport: true, cat: 'nature', color: 0x4c8a32 });
defineBlock(B.BIRCH_SAPLING, 'Саженец берёзы', { all: T.BIRCH_SAPLING, solid: false, shape: 'cross', hardness: 0.08, needsSupport: true, cat: 'nature', color: 0x73a84a });
defineBlock(B.SPRUCE_SAPLING, 'Саженец ели', { all: T.SPRUCE_SAPLING, solid: false, shape: 'cross', hardness: 0.08, needsSupport: true, cat: 'nature', color: 0x2e5e3b });
defineBlock(B.CHERRY_SAPLING, 'Саженец вишни', { all: T.CHERRY_SAPLING, solid: false, shape: 'cross', hardness: 0.08, needsSupport: true, cat: 'nature', color: 0xf4a9c9 });
defineBlock(B.BED, 'Кровать', { top: T.BED_HEAD_TOP, side: T.BED_FOOT_SIDE, bottom: T.PLANKS, icon: T.BED_TOP, shape: 'bed_foot', hardness: 0.35, cat: 'build', color: 0xc92c2c });
defineBlock(B.BED_HEAD, 'Кровать (изголовье)', { top: T.BED_HEAD_TOP, side: T.BED_HEAD_SIDE, bottom: T.PLANKS, icon: T.BED_TOP, placeable: false, shape: 'bed_head', hardness: 0.35, cat: 'none', color: 0xf2f2f2 });
defineBlock(B.SPONGE, 'Губка', { all: T.SPONGE, hardness: 0.6, cat: 'special', color: 0xd9c94a });
defineBlock(B.WET_SPONGE, 'Мокрая губка', { all: T.WET_SPONGE, hardness: 0.6, cat: 'special', color: 0x9aa342 });
defineBlock(B.SPAWNER, 'Спавнер монстров', { all: T.SPAWNER, shape: 'spawner', light: 5, hardness: 3.5, cat: 'special', color: 0x243140 });
defineBlock(B.OAK_DOOR, 'Дубовая дверь', { all: T.OAK_DOOR_TOP, icon: T.OAK_DOOR_TOP, solid: true, shape: 'door_closed', hardness: 0.9, cat: 'build', color: 0xa67a44 });
defineBlock(B.OAK_DOOR_OPEN, 'Дубовая дверь (открыта)', { all: T.OAK_DOOR_TOP, icon: T.OAK_DOOR_TOP, solid: false, placeable: false, shape: 'door_open', hardness: 0.9, cat: 'none', color: 0xa67a44 });

/* Грани куба: порядок вершин обход против часовой стрелки снаружи. */
const FACES = [
  { dir: [1, 0, 0], kind: 'side', shade: 0.86, corners: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { dir: [-1, 0, 0], kind: 'side', shade: 0.78, corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { dir: [0, 1, 0], kind: 'top', shade: 1.0, corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { dir: [0, -1, 0], kind: 'bottom', shade: 0.48, corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { dir: [0, 0, 1], kind: 'side', shade: 0.72, corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { dir: [0, 0, -1], kind: 'side', shade: 0.64, corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];

const AO_CURVE = [0.56, 0.72, 0.86, 1.0];
for (const face of FACES) {
  const [nx, ny, nz] = face.dir;
  const axes = [];
  if (nx === 0) axes.push(0);
  if (ny === 0) axes.push(1);
  if (nz === 0) axes.push(2);
  const [a1, a2] = axes;
  face.aoOffsets = face.corners.map((c) => {
    const d1 = c[a1] ? 1 : -1;
    const d2 = c[a2] ? 1 : -1;
    const s1 = [nx, ny, nz]; s1[a1] = d1;
    const s2 = [nx, ny, nz]; s2[a2] = d2;
    const cn = [nx, ny, nz]; cn[a1] = d1; cn[a2] = d2;
    return [s1, s2, cn];
  });
}
