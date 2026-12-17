'use strict';

/* ============================================================
   CUBECRAFT — 15 мобов, 64×64/512×512 текстуры, ИИ, стрелы и TNT
   ============================================================ */

/* ------------------------------------------------------------------
   Мобы и процедурные текстуры высокого разрешения (64×64)
   ------------------------------------------------------------------ */
const MOB_TEX = 64;

const MOB_TYPES = {
  pig: {
    name: 'Свинья', hostile: false, width: 0.8, height: 1.0, health: 10, speed: 1.5, damage: 0, color: 0xf0a8b8,
    eggBase: '#f0a5a2', eggSpots: '#db635f',
    parts: [
      { p: [0, 0.58, 0], s: [0.72, 0.5, 1.0], tex: 'pig_skin' },
      { p: [0, 0.74, -0.62], s: [0.5, 0.48, 0.42], tex: 'pig_skin', frontTex: 'pig_face' },
      { p: [0, 0.63, -0.86], s: [0.28, 0.18, 0.12], tex: 'pig_snout_side', frontTex: 'pig_snout' },
      { p: [-0.18, 0.98, -0.56], s: [0.1, 0.12, 0.06], tex: 'pig_ear' },
      { p: [0.18, 0.98, -0.56], s: [0.1, 0.12, 0.06], tex: 'pig_ear' },
      { p: [-0.24, 0.34, 0.34], s: [0.16, 0.34, 0.16], tex: 'pig_leg', pivot: 'top', leg: true, phase: 0 },
      { p: [0.24, 0.34, 0.34], s: [0.16, 0.34, 0.16], tex: 'pig_leg', pivot: 'top', leg: true, phase: Math.PI },
      { p: [-0.24, 0.34, -0.34], s: [0.16, 0.34, 0.16], tex: 'pig_leg', pivot: 'top', leg: true, phase: Math.PI },
      { p: [0.24, 0.34, -0.34], s: [0.16, 0.34, 0.16], tex: 'pig_leg', pivot: 'top', leg: true, phase: 0 },
    ],
  },
  sheep: {
    name: 'Овца', hostile: false, width: 0.8, height: 1.15, health: 8, speed: 1.3, damage: 0, color: 0xf2f2ea,
    eggBase: '#e7e7e7', eggSpots: '#ffb5b5',
    parts: [
      { p: [0, 0.72, 0], s: [0.8, 0.65, 1.05], tex: 'sheep_wool' },
      { p: [0, 0.85, -0.62], s: [0.42, 0.5, 0.4], tex: 'sheep_head_side', frontTex: 'sheep_face', topTex: 'sheep_wool' },
      { p: [0, 1.02, -0.52], s: [0.52, 0.2, 0.45], tex: 'sheep_wool' },
      { p: [-0.24, 0.42, 0.34], s: [0.16, 0.42, 0.16], tex: 'sheep_leg', pivot: 'top', leg: true, phase: 0 },
      { p: [0.24, 0.42, 0.34], s: [0.16, 0.42, 0.16], tex: 'sheep_leg', pivot: 'top', leg: true, phase: Math.PI },
      { p: [-0.24, 0.42, -0.34], s: [0.16, 0.42, 0.16], tex: 'sheep_leg', pivot: 'top', leg: true, phase: Math.PI },
      { p: [0.24, 0.42, -0.34], s: [0.16, 0.42, 0.16], tex: 'sheep_leg', pivot: 'top', leg: true, phase: 0 },
    ],
  },
  chicken: {
    name: 'Курица', hostile: false, width: 0.5, height: 1.0, health: 4, speed: 1.6, damage: 0, color: 0xf5f5f0,
    eggBase: '#e3e2dc', eggSpots: '#c9382e',
    parts: [
      { p: [0, 0.48, 0], s: [0.42, 0.42, 0.55], tex: 'chicken_feathers' },
      { p: [0, 0.8, -0.2], s: [0.28, 0.3, 0.28], tex: 'chicken_feathers', frontTex: 'chicken_face' },
      { p: [0, 0.76, -0.37], s: [0.1, 0.08, 0.12], tex: 'chicken_beak' },
      { p: [0, 0.70, -0.35], s: [0.07, 0.08, 0.06], tex: 'chicken_comb' },
      { p: [0, 0.98, -0.18], s: [0.08, 0.1, 0.14], tex: 'chicken_comb' },
      { p: [-0.24, 0.52, 0], s: [0.06, 0.3, 0.35], tex: 'chicken_wing' },
      { p: [0.24, 0.52, 0], s: [0.06, 0.3, 0.35], tex: 'chicken_wing' },
      { p: [-0.1, 0.28, 0], s: [0.06, 0.28, 0.06], tex: 'chicken_beak', pivot: 'top', leg: true, phase: 0 },
      { p: [0.1, 0.28, 0], s: [0.06, 0.28, 0.06], tex: 'chicken_beak', pivot: 'top', leg: true, phase: Math.PI },
    ],
  },
  zombie: {
    name: 'Зомби', hostile: true, width: 0.55, height: 1.85, health: 18, speed: 1.5, damage: 3, color: 0x5a9a4a, burns: true,
    eggBase: '#00afaf', eggSpots: '#4f7a38',
    parts: [
      { p: [-0.14, 0.72, 0], s: [0.2, 0.72, 0.2], tex: 'zombie_pants', pivot: 'top', leg: true, phase: 0 },
      { p: [0.14, 0.72, 0], s: [0.2, 0.72, 0.2], tex: 'zombie_pants', pivot: 'top', leg: true, phase: Math.PI },
      { p: [0, 1.08, 0], s: [0.5, 0.72, 0.28], tex: 'zombie_shirt', frontTex: 'zombie_shirt_front' },
      { p: [-0.34, 1.38, -0.06], s: [0.16, 0.62, 0.16], tex: 'zombie_arm', pivot: 'top', arm: true, raised: true, phase: 0 },
      { p: [0.34, 1.38, -0.06], s: [0.16, 0.62, 0.16], tex: 'zombie_arm', pivot: 'top', arm: true, raised: true, phase: Math.PI },
      { p: [0, 1.62, 0], s: [0.46, 0.46, 0.46], tex: 'zombie_skin', frontTex: 'zombie_face', topTex: 'zombie_hair' },
    ],
  },
  skeleton: {
    name: 'Скелет', hostile: true, width: 0.5, height: 1.86, health: 14, speed: 1.8, damage: 2, color: 0xd8d8d0, burns: true, ranged: true,
    eggBase: '#c7c7c7', eggSpots: '#494949',
    parts: [
      { p: [-0.12, 0.83, 0], s: [0.12, 0.83, 0.12], tex: 'skeleton_bone', pivot: 'top', leg: true, phase: 0 },
      { p: [0.12, 0.83, 0], s: [0.12, 0.83, 0.12], tex: 'skeleton_bone', pivot: 'top', leg: true, phase: Math.PI },
      { p: [0, 1.15, 0], s: [0.4, 0.66, 0.2], tex: 'skeleton_bone', frontTex: 'skeleton_ribs', backTex: 'skeleton_ribs' },
      { p: [-0.27, 1.45, 0], s: [0.1, 0.6, 0.1], tex: 'skeleton_bone', pivot: 'top', arm: true, raised: true, phase: 0 },
      { p: [0.27, 1.45, 0], s: [0.1, 0.6, 0.1], tex: 'skeleton_bone', pivot: 'top', arm: true, raised: true, phase: 0.5 },
      { p: [0.28, 1.4, -0.58], s: [0.06, 0.56, 0.08], tex: 'skeleton_bow' },
      { p: [0, 1.66, 0], s: [0.4, 0.4, 0.4], tex: 'skeleton_skull_side', frontTex: 'skeleton_face' },
    ],
  },
  creeper: {
    name: 'Крипер', hostile: true, width: 0.6, height: 1.75, health: 10, speed: 2.0, damage: 0, color: 0x5aba42, explodes: true,
    eggBase: '#0da70b', eggSpots: '#141414',
    parts: [
      { p: [-0.18, 0.38, 0.24], s: [0.18, 0.38, 0.18], tex: 'creeper_leg', pivot: 'top', leg: true, phase: 0 },
      { p: [0.18, 0.38, 0.24], s: [0.18, 0.38, 0.18], tex: 'creeper_leg', pivot: 'top', leg: true, phase: Math.PI },
      { p: [-0.18, 0.38, -0.24], s: [0.18, 0.38, 0.18], tex: 'creeper_leg', pivot: 'top', leg: true, phase: Math.PI },
      { p: [0.18, 0.38, -0.24], s: [0.18, 0.38, 0.18], tex: 'creeper_leg', pivot: 'top', leg: true, phase: 0 },
      { p: [0, 0.82, 0], s: [0.5, 0.9, 0.3], tex: 'creeper_skin' },
      { p: [0, 1.5, 0], s: [0.5, 0.5, 0.5], tex: 'creeper_skin', frontTex: 'creeper_face' },
    ],
  },
  cow: {
    name: 'Корова', hostile: false, width: 0.85, height: 1.3, health: 10, speed: 1.4, damage: 0, color: 0x5c402c,
    eggBase: '#443626', eggSpots: '#b8bcbc',
    parts: [
      { p: [0, 0.78, 0], s: [0.82, 0.62, 1.12], tex: 'cow_hide' },
      { p: [0, 0.96, -0.68], s: [0.48, 0.5, 0.44], tex: 'cow_hide', frontTex: 'cow_face' },
      { p: [-0.26, 1.24, -0.66], s: [0.08, 0.16, 0.08], tex: 'cow_horn' },
      { p: [0.26, 1.24, -0.66], s: [0.08, 0.16, 0.08], tex: 'cow_horn' },
      { p: [-0.26, 0.5, 0.38], s: [0.18, 0.5, 0.18], tex: 'cow_leg', pivot: 'top', leg: true, phase: 0 },
      { p: [0.26, 0.5, 0.38], s: [0.18, 0.5, 0.18], tex: 'cow_leg', pivot: 'top', leg: true, phase: Math.PI },
      { p: [-0.26, 0.5, -0.38], s: [0.18, 0.5, 0.18], tex: 'cow_leg', pivot: 'top', leg: true, phase: Math.PI },
      { p: [0.26, 0.5, -0.38], s: [0.18, 0.5, 0.18], tex: 'cow_leg', pivot: 'top', leg: true, phase: 0 },
    ],
  },
  spider: {
    name: 'Паук', hostile: true, leaps: true, width: 1.15, height: 0.85, health: 14, speed: 2.35, damage: 2, color: 0x2b2420,
    eggBase: '#342d27', eggSpots: '#b51212',
    parts: [
      { p: [0, 0.38, -0.36], s: [0.42, 0.36, 0.42], tex: 'spider_chitin', frontTex: 'spider_face' },
      { p: [0, 0.36, 0.0], s: [0.34, 0.30, 0.34], tex: 'spider_chitin' },
      { p: [0, 0.44, 0.48], s: [0.62, 0.48, 0.72], tex: 'spider_abdomen' },
      { p: [-0.18, 0.34, -0.22], s: [0.62, 0.09, 0.09], tex: 'spider_chitin', pivot: 'sideL', spiderLeg: true, yawBase: -0.42, phase: 0 },
      { p: [0.18, 0.34, -0.22], s: [0.62, 0.09, 0.09], tex: 'spider_chitin', pivot: 'sideR', spiderLeg: true, yawBase: 0.42, phase: Math.PI },
      { p: [-0.18, 0.34, -0.06], s: [0.62, 0.09, 0.09], tex: 'spider_chitin', pivot: 'sideL', spiderLeg: true, yawBase: -0.15, phase: Math.PI },
      { p: [0.18, 0.34, -0.06], s: [0.62, 0.09, 0.09], tex: 'spider_chitin', pivot: 'sideR', spiderLeg: true, yawBase: 0.15, phase: 0 },
      { p: [-0.18, 0.34, 0.10], s: [0.62, 0.09, 0.09], tex: 'spider_chitin', pivot: 'sideL', spiderLeg: true, yawBase: 0.15, phase: 0.8 },
      { p: [0.18, 0.34, 0.10], s: [0.62, 0.09, 0.09], tex: 'spider_chitin', pivot: 'sideR', spiderLeg: true, yawBase: -0.15, phase: 0.8 + Math.PI },
      { p: [-0.18, 0.34, 0.26], s: [0.62, 0.09, 0.09], tex: 'spider_chitin', pivot: 'sideL', spiderLeg: true, yawBase: 0.42, phase: 0.8 + Math.PI },
      { p: [0.18, 0.34, 0.26], s: [0.62, 0.09, 0.09], tex: 'spider_chitin', pivot: 'sideR', spiderLeg: true, yawBase: -0.42, phase: 0.8 },
    ],
  },
  orange_protogen: {
    name: 'Оранжевый протоген', hostile: true, neutralUntilProvoked: true, protogen: true,
    width: 0.65, height: 2.0, health: 26, speed: 2.65, damage: 5, color: 0xff7b1c,
    eggBase: '#ff7b1c', eggSpots: '#181a22',
    parts: [
      /* Пушистые ноги + кибер-набедренные щитки с оранжевым LED-кольцом */
      { p: [-0.15, 0.72, 0], s: [0.20, 0.72, 0.22], tex: 'proto_leg', pivot: 'top', leg: true, phase: 0 },
      { p: [0.15, 0.72, 0], s: [0.20, 0.72, 0.22], tex: 'proto_leg', pivot: 'top', leg: true, phase: Math.PI },
      { p: [-0.24, 0.66, 0], s: [0.08, 0.28, 0.26], tex: 'proto_armor_led' },
      { p: [0.24, 0.66, 0], s: [0.08, 0.28, 0.26], tex: 'proto_armor_led' },
      /* Пушистый оранжево-белый торс + тёмная кибер-броня на груди */
      { p: [0, 1.08, 0], s: [0.50, 0.72, 0.28], tex: 'proto_fur', frontTex: 'proto_chest' },
      { p: [0, 1.24, -0.04], s: [0.54, 0.34, 0.32], tex: 'proto_armor', frontTex: 'proto_armor_core' },
      /* Руки с пушистыми предплечьями и кибер-манжетами */
      { p: [-0.34, 1.38, 0], s: [0.16, 0.64, 0.16], tex: 'proto_arm', pivot: 'top', arm: true, raised: false, phase: Math.PI },
      { p: [0.34, 1.38, 0], s: [0.16, 0.64, 0.16], tex: 'proto_arm', pivot: 'top', arm: true, raised: false, phase: 0 },
      /* Голова: пушистый затылок + вытянутый чёрный LED-визор (меняется на злой при ударе!) */
      { p: [0, 1.66, 0.05], s: [0.46, 0.44, 0.36], tex: 'proto_fur' },
      { p: [0, 1.64, -0.22], s: [0.42, 0.36, 0.34], tex: 'proto_visor_side', frontTex: 'proto_visor_calm', visor: true },
      /* Боковые круглые LED-панели на щеках визора */
      { p: [-0.23, 1.64, -0.06], s: [0.06, 0.18, 0.18], tex: 'proto_armor_led' },
      { p: [0.23, 1.64, -0.06], s: [0.06, 0.18, 0.18], tex: 'proto_armor_led' },
      /* Большие пушистые лисьи уши протогена */
      { p: [-0.20, 1.96, 0.02], s: [0.14, 0.28, 0.10], tex: 'proto_ear_outer', frontTex: 'proto_ear_inner', rot: [0, 0.15, 0.24] },
      { p: [0.20, 1.96, 0.02], s: [0.14, 0.28, 0.10], tex: 'proto_ear_outer', frontTex: 'proto_ear_inner', rot: [0, -0.15, -0.24] },
      { p: [-0.26, 2.08, 0.02], s: [0.08, 0.14, 0.08], tex: 'proto_fur', rot: [0, 0.15, 0.30] },
      { p: [0.26, 2.08, 0.02], s: [0.08, 0.14, 0.08], tex: 'proto_fur', rot: [0, -0.15, -0.30] },
      /* Пушистый многосегментный оранжево-белый хвост */
      { p: [0, 0.80, 0.26], s: [0.18, 0.18, 0.28], tex: 'proto_fur', rot: [0.28, 0, 0] },
      { p: [0, 0.74, 0.50], s: [0.24, 0.24, 0.32], tex: 'proto_fur', rot: [0.05, 0, 0] },
      { p: [0, 0.80, 0.74], s: [0.18, 0.18, 0.26], tex: 'proto_tail_tip', rot: [-0.25, 0, 0] },
    ],
  },
  villager: {
    name: 'Житель', hostile: false, villager: true, width: 0.6, height: 1.9, health: 20, speed: 1.45, damage: 0, color: 0x8f6246,
    eggBase: '#563c33', eggSpots: '#bd8b72',
    parts: [
      { p: [-0.13, 0.72, 0], s: [0.2, 0.72, 0.2], tex: 'villager_leg', pivot: 'top', leg: true, phase: 0 },
      { p: [0.13, 0.72, 0], s: [0.2, 0.72, 0.2], tex: 'villager_leg', pivot: 'top', leg: true, phase: Math.PI },
      { p: [0, 1.08, 0], s: [0.52, 0.76, 0.3], tex: 'villager_robe', frontTex: 'villager_robe_front' },
      { p: [0, 1.18, -0.2], s: [0.56, 0.22, 0.16], tex: 'villager_robe' },
      { p: [0, 1.68, 0], s: [0.44, 0.52, 0.44], tex: 'villager_skin', frontTex: 'villager_face' },
      { p: [0, 1.56, -0.26], s: [0.12, 0.2, 0.12], tex: 'villager_skin' },
    ],
  },
  iron_golem: {
    name: 'Железный голем', hostile: false, guardian: true, width: 1.15, height: 2.55, health: 60, speed: 1.55, damage: 10, color: 0xd4d0c8,
    eggBase: '#d4d0c8', eggSpots: '#5d8a3c',
    parts: [
      { p: [-0.26, 0.92, 0], s: [0.3, 0.92, 0.3], tex: 'golem_iron', pivot: 'top', leg: true, phase: 0 },
      { p: [0.26, 0.92, 0], s: [0.3, 0.92, 0.3], tex: 'golem_iron', pivot: 'top', leg: true, phase: Math.PI },
      { p: [0, 1.52, 0], s: [0.98, 0.92, 0.56], tex: 'golem_torso' },
      { p: [-0.62, 1.94, 0], s: [0.26, 1.24, 0.28], tex: 'golem_iron', pivot: 'top', arm: true, raised: false, phase: Math.PI },
      { p: [0.62, 1.94, 0], s: [0.26, 1.24, 0.28], tex: 'golem_iron', pivot: 'top', arm: true, raised: false, phase: 0 },
      { p: [0, 2.24, -0.06], s: [0.5, 0.56, 0.48], tex: 'golem_iron', frontTex: 'golem_face' },
    ],
  },
  wolf: {
    name: 'Волк', hostile: false, width: 0.65, height: 0.85, health: 12, speed: 2.1, damage: 3, color: 0xc9c6c2,
    eggBase: '#d7d3d3', eggSpots: '#ceaf96',
    parts: [
      { p: [0, 0.46, 0.04], s: [0.46, 0.38, 0.84], tex: 'wolf_fur' },
      { p: [0, 0.56, -0.48], s: [0.38, 0.36, 0.36], tex: 'wolf_fur', frontTex: 'wolf_face' },
      { p: [0, 0.48, -0.72], s: [0.2, 0.16, 0.18], tex: 'wolf_snout' },
      { p: [-0.14, 0.78, -0.44], s: [0.1, 0.14, 0.06], tex: 'wolf_fur' },
      { p: [0.14, 0.78, -0.44], s: [0.1, 0.14, 0.06], tex: 'wolf_fur' },
      { p: [0, 0.52, 0.58], s: [0.12, 0.12, 0.36], tex: 'wolf_fur' },
      { p: [-0.15, 0.3, 0.28], s: [0.12, 0.3, 0.12], tex: 'wolf_leg', pivot: 'top', leg: true, phase: 0 },
      { p: [0.15, 0.3, 0.28], s: [0.12, 0.3, 0.12], tex: 'wolf_leg', pivot: 'top', leg: true, phase: Math.PI },
      { p: [-0.15, 0.3, -0.26], s: [0.12, 0.3, 0.12], tex: 'wolf_leg', pivot: 'top', leg: true, phase: Math.PI },
      { p: [0.15, 0.3, -0.26], s: [0.12, 0.3, 0.12], tex: 'wolf_leg', pivot: 'top', leg: true, phase: 0 },
    ],
  },
  slime: {
    name: 'Слизень', hostile: true, hops: true, width: 0.85, height: 0.85, health: 10, speed: 1.6, damage: 2, color: 0x62c44a,
    eggBase: '#51a03e', eggSpots: '#7ebf6e',
    parts: [
      { p: [0, 0.42, 0], s: [0.82, 0.82, 0.82], tex: 'slime_body', frontTex: 'slime_face' },
    ],
  },
  sweetie_fox: {
    name: 'Свити Фокс', hostile: false, sparkles: true, width: 0.54, height: 1.72, health: 20, speed: 1.75, damage: 0, color: 0xd96126,
    eggBase: '#d96126', eggSpots: '#1d1920',
    parts: [
      /* Ноги: объёмные бёдра/голени в тёмных гольфах и ботинки на платформе */
      { p: [-0.105, 0.66, 0], s: [0.155, 0.66, 0.165], tex: 'sfox_leg', pivot: 'top', leg: true, phase: 0 },
      { p: [0.105, 0.66, 0], s: [0.155, 0.66, 0.165], tex: 'sfox_leg', pivot: 'top', leg: true, phase: Math.PI },
      /* Объёмная плиссированная юбка (пояс + 3-слойный объёмный клёш) */
      { p: [0, 0.80, 0], s: [0.38, 0.08, 0.22], tex: 'sfox_belt' },
      { p: [0, 0.70, 0], s: [0.46, 0.16, 0.29], tex: 'sfox_skirt' },
      { p: [0, 0.60, 0], s: [0.51, 0.12, 0.34], tex: 'sfox_skirt' },
      /* Объёмный торс: полосатая готик-рубашка с приталенным силуэтом и 3D-грудью */
      { p: [0, 0.94, 0], s: [0.37, 0.24, 0.21], tex: 'sfox_outfit_side', frontTex: 'sfox_outfit_front', backTex: 'sfox_outfit_back' },
      { p: [0, 1.13, 0], s: [0.41, 0.22, 0.23], tex: 'sfox_outfit_side', frontTex: 'sfox_outfit_front', backTex: 'sfox_outfit_back' },
      { p: [0, 1.10, -0.115], s: [0.36, 0.15, 0.085], tex: 'sfox_chest', rot: [0.14, 0, 0] },
      /* 3D-воротничок и галстук с серебряной подвеской */
      { p: [0, 1.255, -0.02], s: [0.28, 0.055, 0.24], tex: 'sfox_collar' },
      { p: [0, 1.22, -0.15], s: [0.13, 0.065, 0.04], tex: 'sfox_bow' },
      { p: [0, 1.07, -0.162], s: [0.085, 0.25, 0.025], tex: 'sfox_tie', rot: [-0.08, 0, 0] },
      /* 3D-шея */
      { p: [0, 1.29, 0], s: [0.15, 0.09, 0.15], tex: 'sfox_skin' },
      /* Руки с объёмными плечиками-фонариками и манжетами */
      { p: [-0.26, 1.22, 0], s: [0.13, 0.54, 0.13], tex: 'sfox_arm', pivot: 'top', arm: true, raised: false, phase: Math.PI },
      { p: [0.26, 1.22, 0], s: [0.13, 0.54, 0.13], tex: 'sfox_arm', pivot: 'top', arm: true, raised: false, phase: 0 },
      { p: [-0.245, 1.21, 0], s: [0.155, 0.13, 0.165], tex: 'sfox_outfit_side' },
      { p: [0.245, 1.21, 0], s: [0.155, 0.13, 0.165], tex: 'sfox_outfit_side' },
      /* Голова: 512×512 портретное лицо (фарфоровая кожа, серо-зелёные глаза, подводка, губы) */
      { p: [0, 1.50, 0], s: [0.41, 0.42, 0.41], tex: 'sfox_hair_side', frontTex: 'sfox_face', topTex: 'sfox_hair_top', backTex: 'sfox_hair_back' },
      /* Объёмная макушка и многослойная 3D-чёлка (3 пряди) */
      { p: [0, 1.715, 0.01], s: [0.43, 0.06, 0.43], tex: 'sfox_hair_top' },
      { p: [0, 1.66, -0.21], s: [0.42, 0.11, 0.045], tex: 'sfox_bangs' },
      { p: [-0.14, 1.60, -0.215], s: [0.13, 0.10, 0.035], tex: 'sfox_bangs', rot: [0, 0, 0.12] },
      { p: [0.14, 1.60, -0.215], s: [0.13, 0.10, 0.035], tex: 'sfox_bangs', rot: [0, 0, -0.12] },
      /* Пышные волнистые 3D-локоны по бокам лица и на плечах (чёрный -> огненно-рыжий омбре) */
      { p: [-0.225, 1.44, -0.02], s: [0.075, 0.36, 0.24], tex: 'sfox_hair_lock' },
      { p: [0.225, 1.44, -0.02], s: [0.075, 0.36, 0.24], tex: 'sfox_hair_lock' },
      { p: [-0.23, 1.18, -0.06], s: [0.09, 0.26, 0.16], tex: 'sfox_hair_tips', rot: [0.08, 0, 0.09] },
      { p: [0.23, 1.18, -0.06], s: [0.09, 0.26, 0.16], tex: 'sfox_hair_tips', rot: [0.08, 0, -0.09] },
      /* Объёмные многослойные длинные волны волос сзади */
      { p: [0, 1.38, 0.22], s: [0.45, 0.44, 0.09], tex: 'sfox_hair_back' },
      { p: [0, 1.07, 0.24], s: [0.47, 0.32, 0.10], tex: 'sfox_hair_tips', rot: [0.08, 0, 0] },
      { p: [0, 0.87, 0.25], s: [0.39, 0.16, 0.08], tex: 'sfox_hair_tips', rot: [0.12, 0, 0] },
      /* Пышные 3D лисьи ушки (4-слойная форма с кремовым пухом внутри и тёмными кончиками) */
      { p: [-0.155, 1.75, -0.01], s: [0.15, 0.11, 0.09], tex: 'sfox_ear_outer', frontTex: 'sfox_ear_inner', rot: [0, 0.12, 0.22] },
      { p: [0.155, 1.75, -0.01], s: [0.15, 0.11, 0.09], tex: 'sfox_ear_outer', frontTex: 'sfox_ear_inner', rot: [0, -0.12, -0.22] },
      { p: [-0.185, 1.84, -0.01], s: [0.11, 0.10, 0.075], tex: 'sfox_ear_outer', frontTex: 'sfox_ear_inner', rot: [0, 0.12, 0.26] },
      { p: [0.185, 1.84, -0.01], s: [0.11, 0.10, 0.075], tex: 'sfox_ear_outer', frontTex: 'sfox_ear_inner', rot: [0, -0.12, -0.26] },
      { p: [-0.21, 1.92, -0.01], s: [0.06, 0.07, 0.055], tex: 'sfox_ear_tip', rot: [0, 0.12, 0.30] },
      { p: [0.21, 1.92, -0.01], s: [0.06, 0.07, 0.055], tex: 'sfox_ear_tip', rot: [0, -0.12, -0.30] },
      /* Роскошный объёмный 4-сегментный изогнутый 3D лисий хвост */
      { p: [0, 0.68, 0.22], s: [0.16, 0.16, 0.22], tex: 'sfox_tail', rot: [0.32, 0, 0] },
      { p: [0, 0.64, 0.40], s: [0.23, 0.23, 0.26], tex: 'sfox_tail', rot: [0.14, 0, 0] },
      { p: [0, 0.66, 0.59], s: [0.21, 0.21, 0.24], tex: 'sfox_tail', rot: [-0.14, 0, 0] },
      { p: [0, 0.74, 0.74], s: [0.14, 0.14, 0.20], tex: 'sfox_tail_tip', rot: [-0.38, 0, 0] },
    ],
  },
  giant_sweetie_fox: {
    name: 'Гигантская Свити Фокс', hostile: true, neutralUntilProvoked: true, isBoss: true, sparkles: true,
    width: 2.7, height: 8.6, health: 220, speed: 2.35, damage: 5, color: 0x16171d,
    eggBase: '#16171f', eggSpots: '#eb6e24',
    parts: [
      /* Ноги в глянцевом чёрном латексном костюме и высоких сапогах (×5) */
      { p: [-0.525, 3.30, 0], s: [0.78, 3.30, 0.84], tex: 'sfox_latex_leg', pivot: 'top', leg: true, phase: 0 },
      { p: [0.525, 3.30, 0], s: [0.78, 3.30, 0.84], tex: 'sfox_latex_leg', pivot: 'top', leg: true, phase: Math.PI },
      /* Объёмные бёдра и пояс с серебряной пряжкой */
      { p: [0, 3.55, 0], s: [2.15, 0.85, 1.32], tex: 'sfox_latex_side' },
      { p: [0, 4.00, 0], s: [1.95, 0.38, 1.16], tex: 'sfox_latex_belt' },
      /* Приталенный глянцевый латексный комбинезон с 3D-объёмом груди */
      { p: [0, 4.70, 0], s: [1.85, 1.20, 1.06], tex: 'sfox_latex_side', frontTex: 'sfox_latex_front', backTex: 'sfox_latex_back' },
      { p: [0, 5.65, 0], s: [2.05, 1.12, 1.16], tex: 'sfox_latex_side', frontTex: 'sfox_latex_front', backTex: 'sfox_latex_back' },
      { p: [0, 5.52, -0.58], s: [1.82, 0.78, 0.44], tex: 'sfox_latex_chest', rot: [0.14, 0, 0] },
      /* Высокий латексный воротник-стойка и шея */
      { p: [0, 6.32, 0], s: [0.88, 0.42, 0.88], tex: 'sfox_latex_collar' },
      { p: [0, 6.52, 0], s: [0.74, 0.25, 0.74], tex: 'sfox_skin' },
      /* Глянцевые латексные рукава-перчатки и плечи */
      { p: [-1.30, 6.10, 0], s: [0.65, 2.70, 0.65], tex: 'sfox_latex_arm', pivot: 'top', arm: true, raised: false, phase: Math.PI },
      { p: [1.30, 6.10, 0], s: [0.65, 2.70, 0.65], tex: 'sfox_latex_arm', pivot: 'top', arm: true, raised: false, phase: 0 },
      { p: [-1.22, 6.04, 0], s: [0.76, 0.62, 0.80], tex: 'sfox_latex_side' },
      { p: [1.22, 6.04, 0], s: [0.76, 0.62, 0.80], tex: 'sfox_latex_side' },
      /* Голова ×5: фирменное квадратное лицо Minecraft + 512×512 волосы */
      { p: [0, 7.50, 0], s: [2.05, 2.10, 2.05], tex: 'sfox_hair_side', frontTex: 'sfox_face', topTex: 'sfox_hair_top', backTex: 'sfox_hair_back', bossHead: true },
      /* Объёмная макушка и 3-слойная 3D-чёлка ×5 */
      { p: [0, 8.58, 0.05], s: [2.15, 0.30, 2.15], tex: 'sfox_hair_top' },
      { p: [0, 8.30, -1.05], s: [2.10, 0.55, 0.22], tex: 'sfox_bangs' },
      { p: [-0.70, 8.00, -1.08], s: [0.65, 0.50, 0.18], tex: 'sfox_bangs', rot: [0, 0, 0.12] },
      { p: [0.70, 8.00, -1.08], s: [0.65, 0.50, 0.18], tex: 'sfox_bangs', rot: [0, 0, -0.12] },
      /* Пышные 3D-локоны по бокам и на плечах (чёрный -> огненно-рыжий) ×5 */
      { p: [-1.12, 7.20, -0.10], s: [0.38, 1.80, 1.20], tex: 'sfox_hair_lock' },
      { p: [1.12, 7.20, -0.10], s: [0.38, 1.80, 1.20], tex: 'sfox_hair_lock' },
      { p: [-1.15, 5.90, -0.30], s: [0.45, 1.30, 0.80], tex: 'sfox_hair_tips', rot: [0.08, 0, 0.09] },
      { p: [1.15, 5.90, -0.30], s: [0.45, 1.30, 0.80], tex: 'sfox_hair_tips', rot: [0.08, 0, -0.09] },
      /* Длинные многослойные волосы сзади ×5 */
      { p: [0, 6.90, 1.10], s: [2.25, 2.20, 0.45], tex: 'sfox_hair_back' },
      { p: [0, 5.35, 1.20], s: [2.35, 1.60, 0.50], tex: 'sfox_hair_tips', rot: [0.08, 0, 0] },
      { p: [0, 4.35, 1.25], s: [1.95, 0.80, 0.40], tex: 'sfox_hair_tips', rot: [0.12, 0, 0] },
      /* Гигантские 3-ступенчатые 3D лисьи ушки ×5 */
      { p: [-0.78, 8.75, -0.05], s: [0.75, 0.55, 0.45], tex: 'sfox_ear_outer', frontTex: 'sfox_ear_inner', rot: [0, 0.12, 0.22] },
      { p: [0.78, 8.75, -0.05], s: [0.75, 0.55, 0.45], tex: 'sfox_ear_outer', frontTex: 'sfox_ear_inner', rot: [0, -0.12, -0.22] },
      { p: [-0.92, 9.20, -0.05], s: [0.55, 0.50, 0.38], tex: 'sfox_ear_outer', frontTex: 'sfox_ear_inner', rot: [0, 0.12, 0.26] },
      { p: [0.92, 9.20, -0.05], s: [0.55, 0.50, 0.38], tex: 'sfox_ear_outer', frontTex: 'sfox_ear_inner', rot: [0, -0.12, -0.26] },
      { p: [-1.05, 9.60, -0.05], s: [0.30, 0.35, 0.28], tex: 'sfox_ear_tip', rot: [0, 0.12, 0.30] },
      { p: [1.05, 9.60, -0.05], s: [0.30, 0.35, 0.28], tex: 'sfox_ear_tip', rot: [0, -0.12, -0.30] },
      /* Огромный 4-сегментный пушистый лисий хвост ×5 */
      { p: [0, 3.40, 1.10], s: [0.80, 0.80, 1.10], tex: 'sfox_tail', rot: [0.32, 0, 0] },
      { p: [0, 3.20, 2.00], s: [1.15, 1.15, 1.30], tex: 'sfox_tail', rot: [0.14, 0, 0] },
      { p: [0, 3.30, 2.95], s: [1.05, 1.05, 1.20], tex: 'sfox_tail', rot: [-0.14, 0, 0] },
      { p: [0, 3.70, 3.70], s: [0.70, 0.70, 1.00], tex: 'sfox_tail_tip', rot: [-0.38, 0, 0] },
    ],
  },
  blaze: {
    name: 'Ифрит', hostile: true, ranged: true, hovers: true, width: 0.7, height: 1.85, health: 20, speed: 2.1, damage: 4, color: 0xffa61a,
    eggBase: '#f6b201', eggSpots: '#fff87e',
    parts: [
      { p: [0, 1.50, 0], s: [0.46, 0.46, 0.46], tex: 'blaze_head', frontTex: 'blaze_face' },
      { p: [0, 0.96, 0], s: [0.24, 0.56, 0.24], tex: 'blaze_core' },
      { p: [-0.34, 1.16, -0.24], s: [0.10, 0.48, 0.10], tex: 'blaze_rod_tex' },
      { p: [0.34, 1.16, -0.24], s: [0.10, 0.48, 0.10], tex: 'blaze_rod_tex' },
      { p: [-0.34, 1.16, 0.24], s: [0.10, 0.48, 0.10], tex: 'blaze_rod_tex' },
      { p: [0.34, 1.16, 0.24], s: [0.10, 0.48, 0.10], tex: 'blaze_rod_tex' },
      { p: [-0.22, 0.62, -0.18], s: [0.09, 0.44, 0.09], tex: 'blaze_rod_tex' },
      { p: [0.22, 0.62, -0.18], s: [0.09, 0.44, 0.09], tex: 'blaze_rod_tex' },
      { p: [-0.22, 0.62, 0.18], s: [0.09, 0.44, 0.09], tex: 'blaze_rod_tex' },
      { p: [0.22, 0.62, 0.18], s: [0.09, 0.44, 0.09], tex: 'blaze_rod_tex' },
    ],
  },
  zombified_piglin: {
    name: 'Зомби-пиглин', hostile: true, neutralUntilProvoked: true, width: 0.6, height: 1.9, health: 20, speed: 2.3, damage: 4, color: 0xd69696,
    eggBase: '#ea9393', eggSpots: '#4c7129',
    parts: [
      { p: [-0.14, 0.72, 0], s: [0.20, 0.72, 0.20], tex: 'zpig_pants', pivot: 'top', leg: true, phase: 0 },
      { p: [0.14, 0.72, 0], s: [0.20, 0.72, 0.20], tex: 'zpig_pants', pivot: 'top', leg: true, phase: Math.PI },
      { p: [0, 1.08, 0], s: [0.50, 0.72, 0.28], tex: 'zpig_body' },
      { p: [-0.34, 1.38, -0.06], s: [0.16, 0.62, 0.16], tex: 'zpig_skin', pivot: 'top', arm: true, raised: true, phase: 0 },
      { p: [0.34, 1.38, -0.06], s: [0.16, 0.62, 0.16], tex: 'zpig_skin', pivot: 'top', arm: true, raised: true, phase: Math.PI },
      { p: [0.34, 1.30, -0.52], s: [0.06, 0.08, 0.56], tex: 'blaze_rod_tex' },
      { p: [0, 1.62, 0], s: [0.48, 0.46, 0.46], tex: 'zpig_skin', frontTex: 'zpig_face' },
    ],
  },
  boykisser: {
    name: 'Бойкиссер', hostile: false, villager: true, width: 0.6, height: 1.75, health: 20, speed: 1.7, damage: 0, color: 0xf7f7fa,
    eggBase: '#ffffff', eggSpots: '#ff9ec4',
    parts: [
      { p: [-0.13, 0.66, 0], s: [0.18, 0.66, 0.18], tex: 'bk_fur', pivot: 'top', leg: true, phase: 0 },
      { p: [0.13, 0.66, 0], s: [0.18, 0.66, 0.18], tex: 'bk_fur', pivot: 'top', leg: true, phase: Math.PI },
      { p: [0, 1.02, 0], s: [0.46, 0.68, 0.26], tex: 'bk_fur', frontTex: 'bk_chest' },
      { p: [-0.30, 1.30, 0], s: [0.14, 0.56, 0.14], tex: 'bk_fur', pivot: 'top', arm: true, raised: false, phase: Math.PI },
      { p: [0.30, 1.30, 0], s: [0.14, 0.56, 0.14], tex: 'bk_fur', pivot: 'top', arm: true, raised: false, phase: 0 },
      { p: [0, 1.58, 0], s: [0.50, 0.44, 0.42], tex: 'bk_fur', frontTex: 'bk_face' },
      { p: [-0.18, 1.88, 0], s: [0.14, 0.24, 0.09], tex: 'bk_fur', frontTex: 'bk_ear_inner', rot: [0, 0.1, 0.18] },
      { p: [0.18, 1.88, 0], s: [0.14, 0.24, 0.09], tex: 'bk_fur', frontTex: 'bk_ear_inner', rot: [0, -0.1, -0.18] },
      { p: [0, 0.78, 0.26], s: [0.16, 0.16, 0.34], tex: 'bk_fur', rot: [0.35, 0, 0] },
      { p: [0, 0.88, 0.48], s: [0.18, 0.18, 0.26], tex: 'bk_fur', rot: [-0.25, 0, 0] },
    ],
  },
  furry_fox: {
    name: 'Фурри-лис', hostile: false, villager: true, width: 0.6, height: 1.82, health: 20, speed: 1.75, damage: 0, color: 0xe87324,
    eggBase: '#eb7826', eggSpots: '#fff4e6',
    parts: [
      { p: [-0.13, 0.68, 0], s: [0.18, 0.68, 0.18], tex: 'ffox_leg', pivot: 'top', leg: true, phase: 0 },
      { p: [0.13, 0.68, 0], s: [0.18, 0.68, 0.18], tex: 'ffox_leg', pivot: 'top', leg: true, phase: Math.PI },
      { p: [0, 1.04, 0], s: [0.46, 0.70, 0.26], tex: 'ffox_fur', frontTex: 'ffox_chest' },
      { p: [-0.30, 1.32, 0], s: [0.14, 0.58, 0.14], tex: 'ffox_fur', pivot: 'top', arm: true, raised: false, phase: Math.PI },
      { p: [0.30, 1.32, 0], s: [0.14, 0.58, 0.14], tex: 'ffox_fur', pivot: 'top', arm: true, raised: false, phase: 0 },
      { p: [0, 1.60, 0], s: [0.46, 0.44, 0.44], tex: 'ffox_fur', frontTex: 'ffox_face' },
      { p: [0, 1.52, -0.28], s: [0.22, 0.16, 0.16], tex: 'ffox_snout' },
      { p: [-0.16, 1.90, 0], s: [0.12, 0.22, 0.08], tex: 'ffox_fur', frontTex: 'proto_ear_inner', rot: [0, 0.1, 0.16] },
      { p: [0.16, 1.90, 0], s: [0.12, 0.22, 0.08], tex: 'ffox_fur', frontTex: 'proto_ear_inner', rot: [0, -0.1, -0.16] },
      { p: [0, 0.80, 0.30], s: [0.20, 0.20, 0.42], tex: 'ffox_fur', rot: [0.22, 0, 0] },
      { p: [0, 0.82, 0.60], s: [0.16, 0.16, 0.22], tex: 'proto_tail_tip', rot: [-0.15, 0, 0] },
    ],
  },
  furry_wolf: {
    name: 'Фурри-волк', hostile: false, villager: true, width: 0.62, height: 1.85, health: 22, speed: 1.75, damage: 0, color: 0x8ea4c4,
    eggBase: '#8ea4c4', eggSpots: '#f0f5ff',
    parts: [
      { p: [-0.13, 0.70, 0], s: [0.19, 0.70, 0.19], tex: 'fwolf_fur', pivot: 'top', leg: true, phase: 0 },
      { p: [0.13, 0.70, 0], s: [0.19, 0.70, 0.19], tex: 'fwolf_fur', pivot: 'top', leg: true, phase: Math.PI },
      { p: [0, 1.06, 0], s: [0.48, 0.72, 0.26], tex: 'fwolf_fur', frontTex: 'fwolf_chest' },
      { p: [-0.31, 1.34, 0], s: [0.15, 0.58, 0.15], tex: 'fwolf_fur', pivot: 'top', arm: true, raised: false, phase: Math.PI },
      { p: [0.31, 1.34, 0], s: [0.15, 0.58, 0.15], tex: 'fwolf_fur', pivot: 'top', arm: true, raised: false, phase: 0 },
      { p: [0, 1.62, 0], s: [0.46, 0.44, 0.44], tex: 'fwolf_fur', frontTex: 'fwolf_face' },
      { p: [0, 1.54, -0.28], s: [0.22, 0.16, 0.16], tex: 'bk_fur' },
      { p: [-0.16, 1.92, 0], s: [0.12, 0.22, 0.08], tex: 'fwolf_fur', frontTex: 'bk_ear_inner', rot: [0, 0.1, 0.14] },
      { p: [0.16, 1.92, 0], s: [0.12, 0.22, 0.08], tex: 'fwolf_fur', frontTex: 'bk_ear_inner', rot: [0, -0.1, -0.14] },
      { p: [0, 0.82, 0.30], s: [0.20, 0.20, 0.42], tex: 'fwolf_fur', rot: [0.25, 0, 0] },
    ],
  },
};

/* Компаньон Свити Фокс (призывается на алтаре из Ядра Свити Фокс: 10 уровней роста от 0.5× до 10× роста игрока) */
const COMPANION_SCALES = [0.52, 1.04, 1.75, 2.60, 3.60, 4.80, 6.10, 7.50, 9.00, 10.47];
MOB_TYPES.companion_sweetie_fox = {
  name: 'Свити Фокс (Компаньон)',
  hostile: false,
  isCompanion: true,
  sparkles: true,
  width: 0.54 * COMPANION_SCALES[0],
  height: 1.72 * COMPANION_SCALES[0],
  health: 100,
  speed: 2.35,
  damage: 0,
  color: 0xff8c42,
  eggBase: '#ff8c42',
  eggSpots: '#ff9ec4',
  parts: MOB_TYPES.sweetie_fox.parts.map((pt) => {
    const extra = {};
    if (pt.frontTex === 'sfox_face') extra.compHead = true;
    if (pt.tex === 'sfox_skirt' || pt.tex === 'sfox_bow' || pt.tex === 'sfox_tie' || pt.tex === 'sfox_collar') {
      extra.outfitModes = ['normal'];
    } else if (pt.tex === 'sfox_leg' || pt.tex === 'sfox_belt') {
      extra.outfitModes = ['normal', 'latex'];
    } else if (pt.p[2] >= 0.22 && (pt.tex === 'sfox_hair_back' || pt.tex === 'sfox_hair_tips')) {
      /* Длинные распущенные волосы сзади скрываются в спортивном костюме ради 3D-хвостика */
      extra.outfitModes = ['normal', 'latex'];
    }
    return Object.keys(extra).length ? Object.assign({}, pt, extra) : pt;
  }).concat([
    /* Латексный комбинезон: обтягивающие бёдра и высокий воротник-стойка (без юбки) */
    { p: [0, 0.71, 0], s: [0.43, 0.17, 0.264], tex: 'sfox_latex_side', outfitModes: ['latex'] },
    { p: [0, 1.264, 0], s: [0.176, 0.084, 0.176], tex: 'sfox_latex_collar', outfitModes: ['latex'] },

    /* Спортивный костюм (чёрный с алым кибер-трайбл принтом, клёш, кеды, наушники и хвостик) */
    /* 1. 3D полноразмерные чёрные наушники на голове */
    { p: [0, 1.755, 0], s: [0.455, 0.046, 0.075], tex: 'sfox_sport_hp', outfitModes: ['sport'] },
    { p: [-0.236, 1.635, 0], s: [0.038, 0.22, 0.064], tex: 'sfox_sport_hp', outfitModes: ['sport'] },
    { p: [0.236, 1.635, 0], s: [0.038, 0.22, 0.064], tex: 'sfox_sport_hp', outfitModes: ['sport'] },
    { p: [-0.252, 1.50, -0.01], s: [0.082, 0.172, 0.145], tex: 'sfox_sport_hp_cup', outfitModes: ['sport'] },
    { p: [0.252, 1.50, -0.01], s: [0.082, 0.172, 0.145], tex: 'sfox_sport_hp_cup', outfitModes: ['sport'] },
    /* 2. 3D рыжий спортивный хвостик волос сзади */
    { p: [0, 1.44, 0.235], s: [0.11, 0.075, 0.065], tex: 'sfox_sport_hp', outfitModes: ['sport'] },
    { p: [0, 1.33, 0.285], s: [0.145, 0.24, 0.12], tex: 'sfox_hair_tips', rot: [0.30, 0, 0], outfitModes: ['sport'] },
    { p: [0, 1.14, 0.345], s: [0.112, 0.20, 0.095], tex: 'sfox_hair_tips', rot: [0.18, 0, 0], outfitModes: ['sport'] },
    /* 3. Высокая спортивная посадка и бёдра с красным принтом */
    { p: [0, 0.815, 0], s: [0.39, 0.065, 0.235], tex: 'sfox_sport_top', outfitModes: ['sport'] },
    { p: [0, 0.715, 0.012], s: [0.46, 0.19, 0.295], tex: 'sfox_sport_hips', outfitModes: ['sport'] },
    /* 4. 3D цельные широкие спортивные штаны (без стыков) + 3D высокие кеды с белым носком */
    { p: [-0.118, 0.66, 0], s: [0.228, 0.56, 0.248], tex: 'sfox_sport_pant_top', pivot: 'top', pivotOffY: -0.28, leg: true, phase: 0, outfitModes: ['sport'] },
    { p: [0.118, 0.66, 0], s: [0.228, 0.56, 0.248], tex: 'sfox_sport_pant_top', pivot: 'top', pivotOffY: -0.28, leg: true, phase: Math.PI, outfitModes: ['sport'] },
    { p: [-0.118, 0.66, 0], s: [0.165, 0.12, 0.235], tex: 'sfox_sport_converse_side', frontTex: 'sfox_sport_converse_front', pivot: 'top', pivotOffY: -0.60, pivotOffZ: -0.035, leg: true, phase: 0, outfitModes: ['sport'] },
    { p: [0.118, 0.66, 0], s: [0.165, 0.12, 0.235], tex: 'sfox_sport_converse_side', frontTex: 'sfox_sport_converse_front', pivot: 'top', pivotOffY: -0.60, pivotOffZ: -0.035, leg: true, phase: Math.PI, outfitModes: ['sport'] },
  ]),
};

const ALL_MOB_TYPES = [
  'pig', 'sheep', 'chicken', 'cow', 'wolf', 'villager', 'iron_golem', 'sweetie_fox', 'giant_sweetie_fox',
  'boykisser', 'furry_fox', 'furry_wolf',
  'zombie', 'skeleton', 'creeper', 'spider', 'slime', 'orange_protogen', 'blaze', 'zombified_piglin',
];
const PASSIVE_MOB_TYPES = ['sheep', 'sheep', 'pig', 'chicken', 'cow', 'wolf'];
const HOSTILE_MOB_TYPES = ['zombie', 'skeleton', 'creeper', 'spider', 'slime', 'orange_protogen'];
const NETHER_MOB_TYPES = ['zombified_piglin', 'blaze'];
const FURRY_VILLAGER_TYPES = ['boykisser', 'furry_fox', 'furry_wolf'];
const MOB_PASSIVE_CAP = 14;
const MOB_HOSTILE_CAP = 10;

const EGG_BASE_ID = 100;
const SPAWN_EGGS = new Map();
const MOB_TYPE_TO_EGG = new Map();
ALL_MOB_TYPES.forEach((mobType, idx) => {
  const def = MOB_TYPES[mobType];
  const id = EGG_BASE_ID + idx;
  const egg = {
    id,
    mobType,
    name: 'Яйцо: ' + def.name,
    shortName: def.name,
    eggBase: def.eggBase,
    eggSpots: def.eggSpots,
    color: def.color,
  };
  SPAWN_EGGS.set(id, egg);
  MOB_TYPE_TO_EGG.set(mobType, id);
});

function isSpawnEgg(id) { return SPAWN_EGGS.has(id); }
function isCreative() { return gameMode === 'creative'; }
function isHotbarItemValid(id) {
  return id === 0 || ITEMS.has(id) || isSpawnEgg(id) || !!(BLOCKS[id] && BLOCKS[id].placeable);
}
function getItemName(id) {
  if (!id) return '';
  const it = ITEMS.get(id);
  if (it) return it.name;
  const egg = SPAWN_EGGS.get(id);
  if (egg) return egg.name;
  return BLOCKS[id] ? BLOCKS[id].name : '';
}
function getMaxStack(id) {
  const it = ITEMS.get(id);
  if (it) return it.maxStack || 1;
  if (SPAWN_EGGS.has(id)) return 64;
  return 64;
}

const mobBoxGeometry = new THREE.BoxGeometry(1, 1, 1);
const mobMaterials = new Map();
const mobPartMaterialCache = new Map();
const mobHurtMaterial = new THREE.MeshLambertMaterial({ color: 0xff5a5a, emissive: 0x551111 });
const arrowGeometry = new THREE.BoxGeometry(0.06, 0.06, 0.55);
const arrowMaterial = new THREE.MeshBasicMaterial({ color: 0xe5d3a8 });
const mobRay = new THREE.Ray();
const mobBox = new THREE.Box3();
const mobPoint = new THREE.Vector3();

function paintMobGrid(ctx, rng, colors, cell = 4) {
  for (let y = 0; y < MOB_TEX; y += cell) {
    for (let x = 0; x < MOB_TEX; x += cell) {
      ctx.fillStyle = colors[(rng() * colors.length) | 0];
      ctx.fillRect(x, y, cell, cell);
    }
  }
}

function paintMobDither(ctx, rng, color, count, size = 2) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    ctx.fillRect(((rng() * (MOB_TEX / size)) | 0) * size, ((rng() * (MOB_TEX / size)) | 0) * size, size, size);
  }
}

const MOB_TEX_PAINTERS = {
  proto_fur(ctx, rng) {
    paintMobGrid(ctx, rng, ['#ff7e21', '#f26c16', '#ff923b', '#e05d0d'], 4);
    paintMobDither(ctx, rng, '#ffba73', 42, 2);
  },
  proto_tail_tip(ctx, rng) {
    paintMobGrid(ctx, rng, ['#fff6eb', '#f5e8d8', '#ffffff', '#edd9c5'], 4);
  },
  proto_chest(ctx, rng) {
    MOB_TEX_PAINTERS.proto_fur(ctx, rng);
    ctx.fillStyle = '#fff5e6';
    ctx.fillRect(14, 10, 36, 48);
    paintMobDither(ctx, rng, '#ffd8b0', 30, 2);
  },
  proto_armor(ctx, rng) {
    paintMobGrid(ctx, rng, ['#232630', '#1b1e26', '#2e3240', '#161820'], 4);
    ctx.fillStyle = '#ff7b1c';
    ctx.fillRect(0, 0, 64, 3); ctx.fillRect(0, 61, 64, 3);
  },
  proto_armor_core(ctx, rng) {
    MOB_TEX_PAINTERS.proto_armor(ctx, rng);
    ctx.fillStyle = '#ff7b1c';
    ctx.fillRect(20, 16, 24, 24);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(25, 21, 14, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(29, 25, 6, 6);
  },
  proto_armor_led(ctx, rng) {
    MOB_TEX_PAINTERS.proto_armor(ctx, rng);
    ctx.fillStyle = '#ff7b1c';
    ctx.fillRect(14, 14, 36, 36);
    ctx.fillStyle = '#1b1e26';
    ctx.fillRect(22, 22, 20, 20);
    ctx.fillStyle = '#ffd24d';
    ctx.fillRect(26, 26, 12, 12);
  },
  proto_leg(ctx, rng) {
    MOB_TEX_PAINTERS.proto_fur(ctx, rng);
    ctx.fillStyle = '#232630';
    ctx.fillRect(0, 48, 64, 16);
    ctx.fillStyle = '#ff8c24';
    ctx.fillRect(0, 46, 64, 3);
  },
  proto_arm(ctx, rng) {
    MOB_TEX_PAINTERS.proto_fur(ctx, rng);
    ctx.fillStyle = '#232630';
    ctx.fillRect(0, 40, 64, 10);
    ctx.fillStyle = '#ff8c24';
    ctx.fillRect(0, 44, 64, 3);
    ctx.fillStyle = '#fff5e6';
    ctx.fillRect(0, 50, 64, 14);
  },
  proto_visor_side(ctx, rng) {
    paintMobGrid(ctx, rng, ['#12141c', '#181b26', '#0e1017', '#1f2330'], 4);
    ctx.fillStyle = '#ff7b1c';
    ctx.fillRect(6, 28, 48, 4);
    ctx.fillStyle = '#ffd05c';
    ctx.fillRect(12, 29, 32, 2);
  },
  proto_visor_calm(ctx, rng) {
    paintMobGrid(ctx, rng, ['#10121a', '#151822', '#0c0e14', '#1b1f2c'], 4);
    /* Спокойные светящиеся оранжевые LED-глаза и улыбка */
    ctx.fillStyle = '#ff851b';
    ctx.fillRect(8, 16, 16, 12); ctx.fillRect(40, 16, 16, 12);
    ctx.fillStyle = '#ffe570';
    ctx.fillRect(11, 19, 10, 6); ctx.fillRect(43, 19, 10, 6);
    ctx.fillStyle = '#ff851b';
    ctx.fillRect(14, 42, 36, 4);
    ctx.fillRect(10, 38, 6, 4); ctx.fillRect(48, 38, 6, 4);
    ctx.fillStyle = '#ffd05c';
    ctx.fillRect(16, 43, 32, 2);
  },
  proto_visor_angry(ctx, rng) {
    paintMobGrid(ctx, rng, ['#1a0b0e', '#14080a', '#240f12', '#0f0507'], 4);
    /* Злые наклонные ярко-красно-оранжевые LED-глаза и оскал */
    ctx.fillStyle = '#ff2a14';
    ctx.fillRect(6, 14, 18, 6); ctx.fillRect(12, 20, 14, 8);
    ctx.fillRect(40, 14, 18, 6); ctx.fillRect(38, 20, 14, 8);
    ctx.fillStyle = '#ffcf33';
    ctx.fillRect(14, 22, 8, 4); ctx.fillRect(42, 22, 8, 4);
    ctx.fillStyle = '#ff3814';
    ctx.fillRect(10, 42, 44, 6);
    ctx.fillStyle = '#fff080';
    for (let x = 14; x < 50; x += 8) ctx.fillRect(x, 42, 4, 6);
  },
  proto_ear_outer(ctx, rng) {
    MOB_TEX_PAINTERS.proto_fur(ctx, rng);
    ctx.fillStyle = '#232630';
    ctx.fillRect(0, 0, 64, 10);
  },
  proto_ear_inner(ctx, rng) {
    paintMobGrid(ctx, rng, ['#fff2e2', '#ffe0c2', '#ffd1a8', '#fff8f0'], 4);
    ctx.fillStyle = '#ff7e21';
    ctx.fillRect(0, 0, 6, 64); ctx.fillRect(58, 0, 6, 64);
  },
  bk_fur(ctx, rng) {
    paintMobGrid(ctx, rng, ['#ffffff', '#f5f5fa', '#fafaff', '#ebebf2'], 4);
  },
  bk_chest(ctx, rng) {
    MOB_TEX_PAINTERS.bk_fur(ctx, rng);
    ctx.fillStyle = '#ffe6f0';
    ctx.fillRect(20, 12, 24, 34);
  },
  bk_ear_inner(ctx, rng) {
    paintMobGrid(ctx, rng, ['#ffb3d1', '#ffa0c6', '#ffc7de', '#ff94be'], 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 8, 64); ctx.fillRect(56, 0, 8, 64);
  },
  bk_face(ctx, rng) {
    MOB_TEX_PAINTERS.bk_fur(ctx, rng);
    /* Большие милые глаза Бойкиссера + розовый румянец + хитрая улыбка */
    for (const ex of [10, 38]) {
      ctx.fillStyle = '#181820';
      ctx.fillRect(ex, 16, 16, 18);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex + 3, 19, 5, 5);
      ctx.fillRect(ex + 9, 26, 3, 3);
    }
    ctx.fillStyle = '#ff8eb8';
    ctx.fillRect(6, 36, 12, 6); ctx.fillRect(46, 36, 12, 6);
    ctx.fillStyle = '#2b242c';
    ctx.fillRect(28, 36, 8, 4);
    ctx.fillRect(22, 42, 20, 3);
    ctx.fillRect(19, 39, 4, 4); ctx.fillRect(41, 39, 4, 4);
  },
  ffox_fur(ctx, rng) {
    paintMobGrid(ctx, rng, ['#e87424', '#db661a', '#f58636', '#c95812'], 4);
  },
  ffox_leg(ctx, rng) {
    MOB_TEX_PAINTERS.ffox_fur(ctx, rng);
    ctx.fillStyle = '#2b1e18';
    ctx.fillRect(0, 46, 64, 18);
  },
  ffox_chest(ctx, rng) {
    MOB_TEX_PAINTERS.ffox_fur(ctx, rng);
    ctx.fillStyle = '#fff4e6';
    ctx.fillRect(16, 8, 32, 50);
  },
  ffox_snout(ctx, rng) {
    paintMobGrid(ctx, rng, ['#fff4e6', '#f5e6d4', '#ffffff', '#e8d8c4'], 4);
    ctx.fillStyle = '#241814';
    ctx.fillRect(24, 14, 16, 12);
  },
  ffox_face(ctx, rng) {
    MOB_TEX_PAINTERS.ffox_fur(ctx, rng);
    ctx.fillStyle = '#fff4e6';
    ctx.fillRect(0, 38, 64, 26);
    for (const ex of [10, 40]) {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(ex, 22, 14, 12);
      ctx.fillStyle = '#38a852'; ctx.fillRect(ex + 3, 22, 8, 12);
      ctx.fillStyle = '#141a16'; ctx.fillRect(ex + 5, 24, 4, 8);
    }
  },
  fwolf_fur(ctx, rng) {
    paintMobGrid(ctx, rng, ['#8da2bf', '#7c92b0', '#9eb3cf', '#6d82a0'], 4);
  },
  fwolf_chest(ctx, rng) {
    MOB_TEX_PAINTERS.fwolf_fur(ctx, rng);
    ctx.fillStyle = '#eef4ff';
    ctx.fillRect(16, 8, 32, 50);
  },
  fwolf_face(ctx, rng) {
    MOB_TEX_PAINTERS.fwolf_fur(ctx, rng);
    ctx.fillStyle = '#eef4ff';
    ctx.fillRect(0, 38, 64, 26);
    for (const ex of [10, 40]) {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(ex, 22, 14, 12);
      ctx.fillStyle = '#4a98f0'; ctx.fillRect(ex + 3, 22, 8, 12);
      ctx.fillStyle = '#141820'; ctx.fillRect(ex + 5, 24, 4, 8);
    }
  },
  blaze_head(ctx, rng) {
    paintMobGrid(ctx, rng, ['#f2a30a', '#e88b08', '#ffbf1a', '#d97206'], 4);
    paintMobDither(ctx, rng, '#fff078', 36, 2);
  },
  blaze_face(ctx, rng) {
    MOB_TEX_PAINTERS.blaze_head(ctx, rng);
    ctx.fillStyle = '#3d1c02';
    ctx.fillRect(6, 24, 52, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(10, 26, 12, 8);
    ctx.fillRect(42, 26, 12, 8);
    ctx.fillStyle = '#ffeb55';
    ctx.fillRect(12, 28, 6, 4);
    ctx.fillRect(46, 28, 6, 4);
  },
  blaze_core(ctx, rng) {
    paintMobGrid(ctx, rng, ['#3d2a1c', '#2b1c12', '#54351e', '#1f140d'], 4);
    paintMobDither(ctx, rng, '#ff7b14', 28, 2);
  },
  blaze_rod_tex(ctx, rng) {
    paintMobGrid(ctx, rng, ['#ffbe1a', '#f59c0a', '#ffe85c', '#d96e08'], 4);
  },
  zpig_skin(ctx, rng) {
    paintMobGrid(ctx, rng, ['#e69a9a', '#d48686', '#5c8236', '#4a6b28'], 4);
    paintMobDither(ctx, rng, '#c46e6e', 30, 2);
  },
  zpig_face(ctx, rng) {
    MOB_TEX_PAINTERS.zpig_skin(ctx, rng);
    ctx.fillStyle = '#5a8032';
    ctx.fillRect(32, 0, 32, 36);
    ctx.fillStyle = '#e8e2d0';
    ctx.fillRect(44, 6, 14, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(10, 22, 12, 8);
    ctx.fillStyle = '#1a1212';
    ctx.fillRect(12, 22, 6, 8);
    ctx.fillRect(42, 22, 10, 8);
    ctx.fillStyle = '#d98896';
    ctx.fillRect(18, 34, 28, 16);
    ctx.fillStyle = '#4a1c22';
    ctx.fillRect(22, 38, 6, 8);
    ctx.fillRect(36, 38, 6, 8);
  },
  zpig_body(ctx, rng) {
    MOB_TEX_PAINTERS.zpig_skin(ctx, rng);
    ctx.fillStyle = '#6b4728';
    ctx.fillRect(0, 42, 64, 22);
    ctx.fillStyle = '#4a2e16';
    ctx.fillRect(0, 40, 64, 4);
  },
  zpig_pants(ctx, rng) {
    paintMobGrid(ctx, rng, ['#6b4728', '#59391e', '#7a5230', '#4a2e16'], 4);
  },
  pig_skin(ctx, rng) {
    paintMobGrid(ctx, rng, ['#f2a8b6', '#eba0ae', '#f7b4c2', '#e496a5'], 4);
    paintMobDither(ctx, rng, 'rgba(255, 224, 232, 0.45)', 48, 2);
    paintMobDither(ctx, rng, 'rgba(180, 96, 114, 0.28)', 44, 2);
  },
  pig_face(ctx, rng) {
    MOB_TEX_PAINTERS.pig_skin(ctx, rng);
    ctx.fillStyle = 'rgba(255, 230, 238, 0.45)';
    ctx.fillRect(10, 8, 44, 10);
    /* Глаза высокого разрешения со склерой, зрачком и бликом */
    for (const [ex, px] of [[6, 6], [42, 50]]) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex, 22, 16, 12);
      ctx.fillStyle = '#1e1312';
      ctx.fillRect(px, 22, 8, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px + 2, 24, 3, 3);
      ctx.fillStyle = 'rgba(165, 86, 104, 0.45)';
      ctx.fillRect(ex, 20, 16, 2);
    }
    ctx.fillStyle = 'rgba(220, 118, 138, 0.42)';
    ctx.fillRect(10, 38, 10, 6);
    ctx.fillRect(44, 38, 10, 6);
  },
  pig_snout_side(ctx, rng) {
    paintMobGrid(ctx, rng, ['#e392a2', '#da8899', '#ec9dac'], 4);
  },
  pig_snout(ctx, rng) {
    MOB_TEX_PAINTERS.pig_snout_side(ctx, rng);
    ctx.fillStyle = '#f8bcc8';
    ctx.fillRect(2, 2, 60, 4);
    ctx.fillStyle = '#b76272';
    ctx.fillRect(2, 58, 60, 4);
    ctx.fillStyle = '#5c2632';
    ctx.fillRect(10, 20, 12, 24);
    ctx.fillRect(42, 20, 12, 24);
    ctx.fillStyle = '#33121a';
    ctx.fillRect(12, 24, 8, 16);
    ctx.fillRect(44, 24, 8, 16);
  },
  pig_ear(ctx, rng) {
    paintMobGrid(ctx, rng, ['#e394a4', '#d98898', '#ec9fae'], 4);
    ctx.fillStyle = '#c46f80';
    ctx.fillRect(10, 12, 44, 42);
  },
  pig_leg(ctx, rng) {
    MOB_TEX_PAINTERS.pig_skin(ctx, rng);
    ctx.fillStyle = '#9e5d6a';
    ctx.fillRect(0, 48, 64, 16);
    ctx.fillStyle = '#5c333b';
    ctx.fillRect(0, 56, 64, 8);
    ctx.fillRect(30, 50, 4, 14);
  },
  sheep_wool(ctx, rng) {
    paintMobGrid(ctx, rng, ['#f4f4ec', '#ecece2', '#fafaf5', '#e2e1d6'], 4);
    for (let i = 0; i < 36; i++) {
      const x = ((rng() * 14) | 0) * 4;
      const y = ((rng() * 14) | 0) * 4;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y, 8, 4);
      ctx.fillStyle = '#d3d1c5';
      ctx.fillRect(x + 2, y + 6, 8, 3);
    }
  },
  sheep_head_side(ctx, rng) {
    paintMobGrid(ctx, rng, ['#dfd4c2', '#d6cab6', '#e7ddcc', '#ccbfaa'], 4);
    ctx.fillStyle = '#f2f2ea';
    ctx.fillRect(0, 0, 64, 18);
    paintMobDither(ctx, rng, '#d8d7cc', 28, 4);
  },
  sheep_face(ctx, rng) {
    MOB_TEX_PAINTERS.sheep_head_side(ctx, rng);
    ctx.fillStyle = '#f5f5ee';
    ctx.fillRect(0, 0, 64, 16);
    ctx.fillRect(0, 16, 8, 12);
    ctx.fillRect(56, 16, 8, 12);
    for (const [ex, px] of [[10, 14], [40, 42]]) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex, 24, 14, 12);
      ctx.fillStyle = '#241e19';
      ctx.fillRect(px, 26, 8, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px + 2, 27, 2, 2);
    }
    ctx.fillStyle = '#b99f95';
    ctx.fillRect(20, 44, 24, 12);
    ctx.fillStyle = '#755c55';
    ctx.fillRect(24, 48, 5, 4);
    ctx.fillRect(35, 48, 5, 4);
    ctx.fillRect(26, 54, 12, 2);
  },
  sheep_leg(ctx, rng) {
    paintMobGrid(ctx, rng, ['#b8ae9e', '#aca292', '#c3b9a9'], 4);
    ctx.fillStyle = '#f2f2ea';
    ctx.fillRect(0, 0, 64, 22);
    ctx.fillStyle = '#d4d3c7';
    ctx.fillRect(0, 20, 64, 4);
    ctx.fillStyle = '#4c4640';
    ctx.fillRect(0, 52, 64, 12);
  },
  chicken_feathers(ctx, rng) {
    paintMobGrid(ctx, rng, ['#f8f8f2', '#efefe8', '#ffffff', '#e6e5dc'], 4);
    for (let y = 6; y < MOB_TEX; y += 10) {
      for (let x = (y % 20 ? 4 : 0); x < MOB_TEX; x += 12) {
        ctx.fillStyle = '#d9d8ce';
        ctx.fillRect(x, y, 8, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 1, y - 2, 6, 2);
      }
    }
  },
  chicken_wing(ctx, rng) {
    MOB_TEX_PAINTERS.chicken_feathers(ctx, rng);
    ctx.fillStyle = '#d3d1c5';
    for (let y = 14; y < MOB_TEX; y += 12) ctx.fillRect(4, y, 56, 3);
  },
  chicken_face(ctx, rng) {
    MOB_TEX_PAINTERS.chicken_feathers(ctx, rng);
    for (const ex of [10, 42]) {
      ctx.fillStyle = '#181410';
      ctx.fillRect(ex, 22, 12, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex + 3, 24, 3, 3);
    }
    ctx.fillStyle = 'rgba(230, 180, 150, 0.35)';
    ctx.fillRect(8, 36, 10, 6);
    ctx.fillRect(46, 36, 10, 6);
  },
  chicken_beak(ctx, rng) {
    paintMobGrid(ctx, rng, ['#f2a62e', '#e59624', '#fab643', '#d48418'], 4);
  },
  chicken_comb(ctx, rng) {
    paintMobGrid(ctx, rng, ['#d63c38', '#c2302c', '#e34e49'], 4);
  },
  zombie_skin(ctx, rng) {
    paintMobGrid(ctx, rng, ['#568c44', '#4d803c', '#629a4f', '#447235'], 4);
    paintMobDither(ctx, rng, '#355928', 48, 2);
    paintMobDither(ctx, rng, '#74ad5f', 36, 2);
  },
  zombie_hair(ctx, rng) {
    paintMobGrid(ctx, rng, ['#2d4d23', '#243f1c', '#365a2b', '#1e3517'], 4);
  },
  zombie_face(ctx, rng) {
    MOB_TEX_PAINTERS.zombie_skin(ctx, rng);
    ctx.fillStyle = '#28451f';
    ctx.fillRect(0, 0, 64, 14);
    ctx.fillRect(0, 14, 10, 8);
    ctx.fillRect(54, 14, 10, 8);
    /* Глазницы зомби */
    for (const ex of [10, 38]) {
      ctx.fillStyle = '#1a2b14';
      ctx.fillRect(ex, 24, 16, 10);
      ctx.fillStyle = '#0d150a';
      ctx.fillRect(ex + 3, 26, 10, 6);
      ctx.fillStyle = '#6f8f5c';
      ctx.fillRect(ex + 6, 27, 3, 3);
    }
    /* Нос и рот */
    ctx.fillStyle = '#3a622d';
    ctx.fillRect(28, 34, 8, 8);
    ctx.fillStyle = '#21371a';
    ctx.fillRect(18, 46, 28, 8);
    ctx.fillStyle = '#36552a';
    ctx.fillRect(22, 48, 20, 4);
  },
  zombie_shirt(ctx, rng) {
    paintMobGrid(ctx, rng, ['#2b7f78', '#24726b', '#328d85', '#1f645e'], 4);
    paintMobDither(ctx, rng, '#164b46', 45, 2);
    paintMobDither(ctx, rng, '#43a39b', 28, 2);
  },
  zombie_shirt_front(ctx, rng) {
    MOB_TEX_PAINTERS.zombie_shirt(ctx, rng);
    ctx.fillStyle = '#4f853e';
    ctx.fillRect(24, 0, 16, 10);
    ctx.fillStyle = '#194d48';
    ctx.fillRect(0, 56, 64, 8);
    ctx.fillStyle = '#3b6d31';
    ctx.fillRect(10, 42, 8, 6);
    ctx.fillRect(44, 30, 10, 5);
  },
  zombie_arm(ctx, rng) {
    MOB_TEX_PAINTERS.zombie_skin(ctx, rng);
    ctx.fillStyle = '#2a7b74';
    ctx.fillRect(0, 0, 64, 24);
    ctx.fillStyle = '#1b5752';
    ctx.fillRect(0, 22, 64, 4);
  },
  zombie_pants(ctx, rng) {
    paintMobGrid(ctx, rng, ['#323d69', '#2b355c', '#3a4675', '#252d4f'], 4);
    paintMobDither(ctx, rng, '#1b223d', 36, 2);
    ctx.fillStyle = '#242428';
    ctx.fillRect(0, 52, 64, 12);
    ctx.fillStyle = '#3b3b42';
    ctx.fillRect(0, 52, 64, 3);
  },
  skeleton_bone(ctx, rng) {
    paintMobGrid(ctx, rng, ['#dcdcd4', '#d0d0c7', '#e6e6de', '#c4c4ba'], 4);
    paintMobDither(ctx, rng, '#a6a69c', 36, 2);
    ctx.fillStyle = '#9a9a90';
    ctx.fillRect(0, 0, 64, 4);
    ctx.fillRect(0, 60, 64, 4);
  },
  skeleton_skull_side(ctx, rng) {
    MOB_TEX_PAINTERS.skeleton_bone(ctx, rng);
    ctx.fillStyle = '#8d8d83';
    ctx.fillRect(14, 18, 2, 16);
    ctx.fillRect(16, 28, 8, 2);
  },
  skeleton_face(ctx, rng) {
    MOB_TEX_PAINTERS.skeleton_bone(ctx, rng);
    /* Трещина на лбу */
    ctx.fillStyle = '#8b8b82';
    ctx.fillRect(42, 6, 2, 12);
    ctx.fillRect(44, 14, 6, 2);
    /* Глазницы черепа */
    for (const ex of [10, 38]) {
      ctx.fillStyle = '#232322';
      ctx.fillRect(ex, 22, 16, 14);
      ctx.fillStyle = '#0e0e0e';
      ctx.fillRect(ex + 3, 25, 10, 8);
    }
    /* Носовая полость и зубы */
    ctx.fillStyle = '#3a3a37';
    ctx.fillRect(28, 36, 8, 8);
    ctx.fillStyle = '#20201f';
    ctx.fillRect(12, 48, 40, 8);
    ctx.fillStyle = '#dcdcd4';
    for (let tx = 16; tx <= 44; tx += 8) ctx.fillRect(tx, 49, 4, 6);
  },
  skeleton_ribs(ctx, rng) {
    ctx.fillStyle = '#2c2c2a';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#dcdcd4';
    ctx.fillRect(28, 0, 8, 64);
    for (const ry of [6, 18, 30, 42]) {
      ctx.fillRect(6, ry, 52, 7);
      ctx.fillStyle = '#b8b8ae';
      ctx.fillRect(6, ry + 5, 52, 2);
      ctx.fillStyle = '#dcdcd4';
    }
    ctx.fillRect(12, 54, 40, 8);
  },
  skeleton_bow(ctx, rng) {
    paintMobGrid(ctx, rng, ['#724924', '#633e1e', '#80532a'], 4);
    ctx.fillStyle = '#d4d0c5';
    ctx.fillRect(48, 0, 6, 64);
  },
  creeper_skin(ctx, rng) {
    paintMobGrid(ctx, rng, ['#4fa93b', '#3f912e', '#62bd4c', '#357f26', '#72c95d', '#2b6a1e'], 4);
    paintMobDither(ctx, rng, '#8be076', 44, 2);
    paintMobDither(ctx, rng, '#235718', 54, 2);
  },
  creeper_face(ctx, rng) {
    MOB_TEX_PAINTERS.creeper_skin(ctx, rng);
    /* Знаменитая хмурая морда крипера в 64×64 */
    ctx.fillStyle = '#11190e';
    ctx.fillRect(10, 14, 16, 16);
    ctx.fillRect(38, 14, 16, 16);
    ctx.fillRect(26, 30, 12, 18);
    ctx.fillRect(18, 38, 28, 14);
    ctx.fillRect(18, 52, 10, 8);
    ctx.fillRect(36, 52, 10, 8);
    /* Объёмная внутренняя тень */
    ctx.fillStyle = '#060a05';
    ctx.fillRect(13, 17, 10, 10);
    ctx.fillRect(41, 17, 10, 10);
    ctx.fillRect(28, 32, 8, 16);
    ctx.fillRect(20, 41, 24, 9);
  },
  creeper_leg(ctx, rng) {
    MOB_TEX_PAINTERS.creeper_skin(ctx, rng);
    ctx.fillStyle = '#182414';
    ctx.fillRect(4, 52, 12, 12);
    ctx.fillRect(26, 52, 12, 12);
    ctx.fillRect(48, 52, 12, 12);
  },
  cow_hide(ctx, rng) {
    paintMobGrid(ctx, rng, ['#4f3827', '#453020', '#5a412e', '#3d2a1b'], 4);
    for (let i = 0; i < 8; i++) {
      const px = ((rng() * 12) | 0) * 4;
      const py = ((rng() * 12) | 0) * 4;
      const pw = 12 + ((rng() * 4) | 0) * 4;
      const ph = 8 + ((rng() * 4) | 0) * 4;
      ctx.fillStyle = '#eae6dc';
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#d6d0c4';
      ctx.fillRect(px + 4, py + 4, Math.max(4, pw - 8), Math.max(4, ph - 8));
    }
  },
  cow_face(ctx, rng) {
    paintMobGrid(ctx, rng, ['#4f3827', '#442f20', '#5b412e'], 4);
    /* Белое пятно на лбу */
    ctx.fillStyle = '#ece8de';
    ctx.fillRect(24, 2, 16, 20);
    ctx.fillRect(28, 22, 8, 10);
    /* Глаза */
    for (const [ex, px] of [[6, 8], [44, 48]]) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex, 20, 14, 12);
      ctx.fillStyle = '#1c1510';
      ctx.fillRect(px, 20, 8, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px + 2, 22, 3, 3);
    }
    /* Морда и ноздри */
    ctx.fillStyle = '#d9b5ab';
    ctx.fillRect(10, 38, 44, 22);
    ctx.fillStyle = '#c49b90';
    ctx.fillRect(10, 54, 44, 6);
    ctx.fillStyle = '#3b221e';
    ctx.fillRect(16, 44, 8, 10);
    ctx.fillRect(40, 44, 8, 10);
  },
  cow_leg(ctx, rng) {
    MOB_TEX_PAINTERS.cow_hide(ctx, rng);
    ctx.fillStyle = '#261e19';
    ctx.fillRect(0, 52, 64, 12);
    ctx.fillStyle = '#3e332b';
    ctx.fillRect(28, 52, 8, 12);
  },
  cow_horn(ctx, rng) {
    paintMobGrid(ctx, rng, ['#d8d0be', '#c5bcab', '#e6dfd0'], 4);
    ctx.fillStyle = '#756c5c';
    ctx.fillRect(0, 0, 64, 12);
  },
  spider_chitin(ctx, rng) {
    paintMobGrid(ctx, rng, ['#2b2420', '#231d19', '#342c27', '#1c1714'], 4);
    paintMobDither(ctx, rng, '#463b34', 38, 2);
  },
  spider_abdomen(ctx, rng) {
    MOB_TEX_PAINTERS.spider_chitin(ctx, rng);
    ctx.fillStyle = '#4a201d';
    ctx.fillRect(26, 8, 12, 48);
    for (const y of [16, 28, 40]) ctx.fillRect(16, y, 32, 5);
  },
  spider_face(ctx, rng) {
    MOB_TEX_PAINTERS.spider_chitin(ctx, rng);
    /* 8 светящихся красных паучьих глаз */
    ctx.fillStyle = '#c81414';
    ctx.fillRect(10, 22, 16, 12);
    ctx.fillRect(38, 22, 16, 12);
    ctx.fillRect(6, 12, 8, 8);
    ctx.fillRect(50, 12, 8, 8);
    ctx.fillStyle = '#ff4d4d';
    ctx.fillRect(14, 25, 8, 6);
    ctx.fillRect(42, 25, 8, 6);
    ctx.fillRect(8, 14, 4, 4);
    ctx.fillRect(52, 14, 4, 4);
    /* Хелицеры */
    ctx.fillStyle = '#120e0c';
    ctx.fillRect(18, 42, 10, 18);
    ctx.fillRect(36, 42, 10, 18);
  },
  enderman_skin(ctx, rng) {
    paintMobGrid(ctx, rng, ['#141218', '#0e0d12', '#1b1822', '#0a090d'], 4);
    paintMobDither(ctx, rng, '#351c4d', 30, 2);
    paintMobDither(ctx, rng, '#262230', 34, 2);
  },
  enderman_torso(ctx, rng) {
    MOB_TEX_PAINTERS.enderman_skin(ctx, rng);
    ctx.fillStyle = '#08070b';
    for (const y of [14, 28, 42]) ctx.fillRect(8, y, 48, 4);
  },
  enderman_face(ctx, rng) {
    MOB_TEX_PAINTERS.enderman_skin(ctx, rng);
    /* Светящиеся пурпурно-фиолетовые глаза Эндермена */
    for (const ex of [6, 38]) {
      ctx.fillStyle = '#e699ff';
      ctx.fillRect(ex, 26, 20, 8);
      ctx.fillStyle = '#b300ff';
      ctx.fillRect(ex + 6, 26, 8, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex + 8, 28, 4, 4);
    }
  },
  villager_skin(ctx, rng) {
    paintMobGrid(ctx, rng, ['#c69473', '#bd8b6a', '#cf9e7d', '#b38161'], 4);
    paintMobDither(ctx, rng, 'rgba(255, 224, 198, 0.35)', 30, 2);
  },
  villager_face(ctx, rng) {
    MOB_TEX_PAINTERS.villager_skin(ctx, rng);
    /* Густая бровь жителя */
    ctx.fillStyle = '#4e3524';
    ctx.fillRect(8, 16, 48, 7);
    /* Изумрудные глаза */
    for (const [ex, px] of [[10, 14], [40, 42]]) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex, 24, 14, 10);
      ctx.fillStyle = '#2d8f44';
      ctx.fillRect(px, 24, 8, 10);
      ctx.fillStyle = '#123d1c';
      ctx.fillRect(px + 2, 26, 4, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px + 1, 25, 2, 2);
    }
    ctx.fillStyle = '#8a5d42';
    ctx.fillRect(20, 48, 24, 4);
  },
  villager_robe(ctx, rng) {
    paintMobGrid(ctx, rng, ['#7b5034', '#6f462c', '#87593b', '#633e26'], 4);
    paintMobDither(ctx, rng, '#4d2f1c', 36, 2);
  },
  villager_robe_front(ctx, rng) {
    MOB_TEX_PAINTERS.villager_robe(ctx, rng);
    ctx.fillStyle = '#3f2616';
    ctx.fillRect(0, 34, 64, 8);
    ctx.fillStyle = '#d9b53b';
    ctx.fillRect(24, 34, 16, 8);
    ctx.fillStyle = '#38a852';
    ctx.fillRect(10, 44, 12, 12);
  },
  villager_leg(ctx, rng) {
    paintMobGrid(ctx, rng, ['#5c3a25', '#50321f', '#66412a'], 4);
    ctx.fillStyle = '#2e1d13';
    ctx.fillRect(0, 52, 64, 12);
  },
  golem_iron(ctx, rng) {
    paintMobGrid(ctx, rng, ['#d6d2ca', '#ccc7be', '#e0dcd4', '#c1bcb2'], 4);
    ctx.fillStyle = '#99948b';
    ctx.fillRect(0, 0, 64, 3);
    ctx.fillRect(0, 32, 64, 2);
    paintMobDither(ctx, rng, '#558738', 32, 4);
    paintMobDither(ctx, rng, '#73a852', 18, 2);
  },
  golem_torso(ctx, rng) {
    MOB_TEX_PAINTERS.golem_iron(ctx, rng);
    ctx.fillStyle = '#48752e';
    ctx.fillRect(6, 4, 8, 34);
    ctx.fillRect(12, 20, 12, 8);
    ctx.fillRect(46, 24, 10, 28);
    ctx.fillStyle = '#79b056';
    ctx.fillRect(8, 8, 4, 22);
    ctx.fillRect(48, 28, 6, 18);
  },
  golem_face(ctx, rng) {
    MOB_TEX_PAINTERS.golem_iron(ctx, rng);
    ctx.fillStyle = '#8c877e';
    ctx.fillRect(6, 14, 52, 6);
    for (const ex of [10, 38]) {
      ctx.fillStyle = '#241a14';
      ctx.fillRect(ex, 22, 16, 10);
      ctx.fillStyle = '#e86f28';
      ctx.fillRect(ex + 4, 24, 8, 6);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(ex + 6, 25, 4, 4);
    }
    ctx.fillStyle = '#b0aba2';
    ctx.fillRect(26, 28, 12, 22);
    ctx.fillStyle = '#858077';
    ctx.fillRect(26, 46, 12, 4);
  },
  wolf_fur(ctx, rng) {
    paintMobGrid(ctx, rng, ['#cfccc6', '#c4c0ba', '#dad7d2', '#b8b4ad'], 4);
    paintMobDither(ctx, rng, '#9e9991', 42, 2);
    paintMobDither(ctx, rng, '#ece9e4', 36, 2);
  },
  wolf_face(ctx, rng) {
    MOB_TEX_PAINTERS.wolf_fur(ctx, rng);
    ctx.fillStyle = '#8c877f';
    ctx.fillRect(0, 0, 64, 16);
    for (const [ex, px] of [[10, 14], [40, 42]]) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex, 24, 14, 12);
      ctx.fillStyle = '#1a1816';
      ctx.fillRect(px, 26, 8, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px + 2, 27, 2, 2);
    }
    ctx.fillStyle = '#ece9e4';
    ctx.fillRect(8, 42, 48, 18);
  },
  wolf_snout(ctx, rng) {
    paintMobGrid(ctx, rng, ['#dcd9d3', '#d0cdc7', '#e5e2dc'], 4);
    ctx.fillStyle = '#1e1c1a';
    ctx.fillRect(16, 10, 32, 22);
    ctx.fillStyle = '#3b3733';
    ctx.fillRect(20, 12, 10, 6);
  },
  wolf_leg(ctx, rng) {
    MOB_TEX_PAINTERS.wolf_fur(ctx, rng);
    ctx.fillStyle = '#ebe8e3';
    ctx.fillRect(0, 48, 64, 16);
  },
  slime_body(ctx, rng) {
    paintMobGrid(ctx, rng, ['#6bd452', '#5ec746', '#78de5f', '#52b83b'], 4);
    ctx.fillStyle = 'rgba(34, 112, 22, 0.55)';
    ctx.fillRect(10, 10, 44, 44);
    paintMobDither(ctx, rng, '#9bf584', 30, 2);
  },
  slime_face(ctx, rng) {
    MOB_TEX_PAINTERS.slime_body(ctx, rng);
    ctx.fillStyle = '#173612';
    ctx.fillRect(12, 18, 12, 12);
    ctx.fillRect(40, 18, 12, 12);
    ctx.fillRect(28, 38, 8, 8);
    ctx.fillStyle = '#0c1f09';
    ctx.fillRect(14, 20, 8, 8);
    ctx.fillRect(42, 20, 8, 8);
  },
  sfox_skin(ctx, rng) {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#f3d1c2');
    g.addColorStop(0.5, '#fae0d4');
    g.addColorStop(1, '#efd0c2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  },
  sfox_hair_top(ctx, rng) {
    /* 512×512 шёлковые чёрные волосы с тонкими прядями и пробором */
    ctx.fillStyle = '#151218';
    ctx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 2) {
      const wave = Math.sin(x * 0.045) * 10 + Math.sin(x * 0.17) * 5 + (rng() - 0.5) * 8;
      const v = clamp(Math.round(24 + wave), 12, 54);
      ctx.fillStyle = `rgb(${v},${Math.round(v * 0.88)},${Math.round(v * 1.05)})`;
      ctx.fillRect(x, 0, 2, 512);
    }
    const shine = ctx.createLinearGradient(0, 110, 0, 210);
    shine.addColorStop(0, 'rgba(255,255,255,0)');
    shine.addColorStop(0.5, 'rgba(195,180,210,0.22)');
    shine.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = shine;
    ctx.fillRect(0, 110, 512, 100);
    ctx.fillStyle = '#0a080c';
    ctx.fillRect(252, 20, 8, 472);
  },
  sfox_bangs(ctx, rng) {
    ctx.fillStyle = '#151218';
    ctx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 2) {
      const s = Math.sin(x * 0.07) * 12 + Math.sin(x * 0.25) * 6 + (rng() - 0.5) * 8;
      const v = clamp(Math.round(24 + s), 10, 58);
      ctx.fillStyle = `rgb(${v},${Math.round(v * 0.86)},${Math.round(v * 1.04)})`;
      ctx.fillRect(x, 0, 2, 512);
    }
    const gloss = ctx.createLinearGradient(0, 180, 0, 310);
    gloss.addColorStop(0, 'rgba(255,255,255,0)');
    gloss.addColorStop(0.5, 'rgba(205,190,220,0.24)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gloss;
    ctx.fillRect(20, 180, 472, 130);
  },
  sfox_hair_back(ctx, rng) {
    /* 512×512 чёрные волосы сверху, плавно переходящие в огненно-медный омбре */
    for (let x = 0; x < 512; x += 2) {
      const s = Math.sin(x * 0.05) * 14 + Math.sin(x * 0.19) * 7 + (rng() - 0.5) * 8;
      const g = ctx.createLinearGradient(x, 0, x, 512);
      const v = clamp(Math.round(22 + s * 0.6), 10, 52);
      g.addColorStop(0, `rgb(${v},${Math.round(v * 0.86)},${Math.round(v * 1.02)})`);
      g.addColorStop(0.62, `rgb(${v + 8},${Math.round(v * 0.82)},${Math.round(v * 0.9)})`);
      g.addColorStop(0.84, `rgb(${clamp(Math.round(135 + s), 90, 180)},${clamp(Math.round(54 + s * 0.5), 32, 85)},24)`);
      g.addColorStop(1, `rgb(${clamp(Math.round(208 + s), 160, 245)},${clamp(Math.round(92 + s * 0.6), 60, 135)},36)`);
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 2, 512);
    }
    const shine = ctx.createLinearGradient(0, 110, 0, 195);
    shine.addColorStop(0, 'rgba(255,255,255,0)');
    shine.addColorStop(0.5, 'rgba(210,195,225,0.20)');
    shine.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = shine;
    ctx.fillRect(0, 110, 512, 85);
  },
  sfox_hair_tips(ctx, rng) {
    /* 512×512 огненно-медные волнистые локоны с тёплым золотистым отливом */
    for (let x = 0; x < 512; x += 2) {
      const s = Math.sin(x * 0.055) * 18 + Math.sin(x * 0.21) * 9 + (rng() - 0.5) * 10;
      const g = ctx.createLinearGradient(x, 0, x, 512);
      g.addColorStop(0, `rgb(${clamp(Math.round(165 + s), 120, 215)},${clamp(Math.round(68 + s * 0.5), 40, 105)},26)`);
      g.addColorStop(0.5, `rgb(${clamp(Math.round(218 + s), 175, 252)},${clamp(Math.round(96 + s * 0.6), 62, 140)},36)`);
      g.addColorStop(1, `rgb(${clamp(Math.round(236 + s), 195, 255)},${clamp(Math.round(122 + s * 0.7), 85, 168)},48)`);
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 2, 512);
    }
    const shine = ctx.createLinearGradient(0, 190, 0, 310);
    shine.addColorStop(0, 'rgba(255,230,190,0)');
    shine.addColorStop(0.5, 'rgba(255,215,155,0.28)');
    shine.addColorStop(1, 'rgba(255,230,190,0)');
    ctx.fillStyle = shine;
    ctx.fillRect(0, 190, 512, 120);
  },
  sfox_hair_lock(ctx, rng) {
    MOB_TEX_PAINTERS.sfox_hair_back(ctx, rng);
  },
  sfox_hair_side(ctx, rng) {
    MOB_TEX_PAINTERS.sfox_hair_back(ctx, rng);
    const skin = ctx.createLinearGradient(0, 220, 110, 440);
    skin.addColorStop(0, '#fae0d4');
    skin.addColorStop(1, '#efc7b8');
    ctx.fillStyle = skin;
    ctx.fillRect(0, 220, 96, 220);
  },
  sfox_face(ctx, rng) {
    /* Квадратное пиксельное лицо в стиле Minecraft (на сетке 64×64, рендер 512×512) */
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x * 8, y * 8, w * 8, h * 8);
    };
    /* Светлая фарфоровая кожа */
    for (let y = 0; y < 64; y += 2) {
      for (let x = 0; x < 64; x += 2) {
        const shade = (y < 18 || x < 4 || x > 58) ? -8 : 0;
        const n = ((rng() - 0.5) * 4) | 0;
        const r = clamp(250 + shade + n, 210, 255);
        const g = clamp(222 + shade + n, 182, 244);
        const b = clamp(208 + shade + n, 168, 232);
        px(x, y, 2, 2, `rgb(${r},${g},${b})`);
      }
    }
    /* Квадратная пиксельная чёрная чёлка и боковые пряди */
    px(0, 0, 64, 15, '#17131c');
    px(0, 15, 8, 28, '#17131c');
    px(56, 15, 8, 28, '#17131c');
    px(8, 15, 10, 7, '#1b1621');
    px(22, 15, 18, 5, '#17131c');
    px(46, 15, 10, 7, '#1b1621');
    px(8, 6, 48, 3, '#33283b');
    /* Пиксельные брови */
    px(10, 24, 14, 2, '#2b2026');
    px(40, 24, 14, 2, '#2b2026');
    /* Квадратные выразительные серо-изумрудные глаза в стиле Minecraft */
    for (const [ex, left] of [[10, true], [40, false]]) {
      px(ex - 1, 28, 16, 3, '#120e14'); // верхние ресницы
      px(left ? ex - 3 : ex + 15, 27, 2, 2, '#120e14'); // пиксельная стрелка
      px(ex - 1, 31, 2, 3, '#120e14');
      px(ex + 13, 31, 2, 3, '#120e14');
      px(ex, 31, 14, 11, '#ffffff'); // белок
      px(ex, 31, 14, 2, '#dce2ea'); // тень века
      px(ex + 2, 31, 10, 10, '#1e5c3a'); // внешний ободок радужки
      px(ex + 3, 33, 8, 7, '#34a362'); // изумрудно-зелёная радужка
      px(ex + 4, 37, 6, 3, '#72e39a'); // нижний светлый рефлекс
      px(ex + 5, 34, 4, 4, '#101c15'); // квадратный зрачок
      px(ex + 3, 32, 3, 3, '#ffffff'); // главный квадратный блик
      px(ex + 9, 38, 2, 2, '#ffffff'); // малый квадратный блик
    }
    /* Пиксельный румянец и веснушки */
    px(7, 43, 10, 4, 'rgba(240, 122, 138, 0.44)');
    px(47, 43, 10, 4, 'rgba(240, 122, 138, 0.44)');
    px(10, 44, 1, 1, 'rgba(186, 118, 92, 0.5)');
    px(14, 45, 1, 1, 'rgba(186, 118, 92, 0.5)');
    px(49, 45, 1, 1, 'rgba(186, 118, 92, 0.5)');
    px(53, 44, 1, 1, 'rgba(186, 118, 92, 0.5)');
    /* Аккуратный пиксельный носик и улыбка */
    px(30, 43, 4, 3, '#e2b29d');
    px(25, 51, 14, 3, '#d66577');
    px(24, 50, 2, 2, '#d66577');
    px(38, 50, 2, 2, '#d66577');
    px(27, 52, 10, 2, '#f295a3');
  },
  sfox_face_angry(ctx, rng) {
    /* Озлобленное квадратное лицо Гигантской Свити Фокс (агрессивный режим босса) */
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x * 8, y * 8, w * 8, h * 8);
    };
    /* Фарфоровая кожа с лёгким гневно-румяным оттенком */
    for (let y = 0; y < 64; y += 2) {
      for (let x = 0; x < 64; x += 2) {
        const shade = (y < 18 || x < 4 || x > 58) ? -10 : 0;
        const n = ((rng() - 0.5) * 4) | 0;
        const r = clamp(252 + shade + n, 210, 255);
        const g = clamp(214 + shade + n, 174, 238);
        const b = clamp(202 + shade + n, 162, 224);
        px(x, y, 2, 2, `rgb(${r},${g},${b})`);
      }
    }
    /* Квадратная чёрная чёлка и боковые пряди */
    px(0, 0, 64, 15, '#141019');
    px(0, 15, 8, 28, '#141019');
    px(56, 15, 8, 28, '#141019');
    px(8, 15, 10, 7, '#1b1521');
    px(22, 15, 18, 5, '#141019');
    px(46, 15, 10, 7, '#1b1521');
    px(8, 6, 48, 3, '#33243b');
    /* Резко сдвинутые к переносице злые брови */
    px(9, 23, 6, 3, '#1e1218');
    px(14, 25, 6, 3, '#1e1218');
    px(19, 27, 6, 3, '#1e1218');
    px(49, 23, 6, 3, '#1e1218');
    px(44, 25, 6, 3, '#1e1218');
    px(39, 27, 6, 3, '#1e1218');
    /* Прищуренные пылающие красно-янтарные глаза в ярости */
    for (const [ex, left] of [[10, true], [40, false]]) {
      px(ex - 1, 29, 16, 3, '#12080c');
      px(left ? ex - 3 : ex + 15, 28, 2, 2, '#12080c');
      px(ex, 32, 14, 9, '#fff2ee');
      px(ex, 32, 14, 2, '#e6b8b8');
      px(ex + 2, 32, 10, 8, '#8f1018'); // тёмно-алый ободок
      px(ex + 3, 33, 8, 6, '#ff3314');  // пылающая алая радужка
      px(ex + 4, 36, 6, 3, '#ffaa24');  // огненно-янтарное свечение
      px(ex + 6, 33, 2, 6, '#1a0406');  // острый лисий зрачок
      px(ex + 3, 33, 2, 2, '#ffffff');  // яркий блик
    }
    /* Гневный румянец */
    px(7, 42, 10, 4, 'rgba(235, 68, 78, 0.50)');
    px(47, 42, 10, 4, 'rgba(235, 68, 78, 0.50)');
    /* Носик и злобный оскал с клычками */
    px(30, 43, 4, 3, '#d99e8a');
    px(22, 49, 20, 7, '#4a0d16'); // раскрытый в оскале рот
    px(21, 51, 2, 4, '#8c1d2c');
    px(41, 51, 2, 4, '#8c1d2c');
    px(24, 50, 16, 2, '#ffffff'); // верхние зубы
    px(25, 52, 2, 2, '#ffffff');  // левый клык
    px(37, 52, 2, 2, '#ffffff');  // правый клык
    px(26, 54, 12, 2, '#e6495c'); // нижняя губа/язык
  },
  sfox_face_sad(ctx, rng) {
    /* Грустное лицо маленькой Свити Фокс (опущенные бровки, влажные глаза, грустная губка) */
    MOB_TEX_PAINTERS.sfox_face(ctx, rng);
    const px = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x * 8, y * 8, w * 8, h * 8); };
    /* Стираем прежние брови и рисуем грустные (подняты к переносице, опущены к краям) */
    px(9, 23, 16, 4, '#fae0d4');
    px(39, 23, 16, 4, '#fae0d4');
    px(10, 26, 5, 2, '#2b2026'); px(15, 24, 6, 2, '#2b2026'); px(20, 23, 4, 2, '#2b2026');
    px(49, 26, 5, 2, '#2b2026'); px(43, 24, 6, 2, '#2b2026'); px(40, 23, 4, 2, '#2b2026');
    /* Блестящие слёзки в уголках глаз */
    px(11, 40, 4, 2, '#8ce0ff'); px(12, 42, 2, 2, '#b8efff');
    px(49, 40, 4, 2, '#8ce0ff'); px(50, 42, 2, 2, '#b8efff');
    /* Грустный ротик дугой вниз */
    px(23, 49, 18, 6, '#fae0d4');
    px(26, 50, 12, 2, '#c86072');
    px(24, 52, 3, 2, '#c86072');
    px(37, 52, 3, 2, '#c86072');
  },
  sfox_face_smug(ctx, rng) {
    /* Хитрое дразнящее лицо Свити Фокс (прищур и ухмылка на начальных уровнях) */
    MOB_TEX_PAINTERS.sfox_face(ctx, rng);
    const px = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x * 8, y * 8, w * 8, h * 8); };
    /* Одна бровь хитро приподнята */
    px(9, 22, 16, 5, '#fae0d4');
    px(10, 22, 14, 2, '#2b2026');
    /* Лёгкий хитрый прищур верхнего века */
    px(10, 30, 14, 3, '#fae0d4');
    px(40, 30, 14, 3, '#fae0d4');
    px(9, 32, 16, 2, '#120e14');
    px(39, 32, 16, 2, '#120e14');
    /* Ухмылка набок */
    px(23, 49, 18, 6, '#fae0d4');
    px(25, 51, 12, 2, '#d66577');
    px(36, 49, 4, 2, '#d66577');
    px(39, 48, 2, 2, '#d66577');
  },
  sfox_face_happy(ctx, rng) {
    /* Тёплое сияющее улыбающееся лицо Свити Фокс (высокие отношения!) */
    MOB_TEX_PAINTERS.sfox_face(ctx, rng);
    const px = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x * 8, y * 8, w * 8, h * 8); };
    /* Усиленный нежно-розовый румянец */
    px(6, 42, 12, 5, 'rgba(255, 118, 152, 0.56)');
    px(46, 42, 12, 5, 'rgba(255, 118, 152, 0.56)');
    /* Дополнительные искорки в глазах */
    px(13, 33, 3, 3, '#ffffff');
    px(43, 33, 3, 3, '#ffffff');
    /* Широкая нежная улыбка */
    px(23, 49, 18, 7, '#fae0d4');
    px(24, 50, 16, 2, '#d95770');
    px(23, 49, 2, 2, '#d95770');
    px(39, 49, 2, 2, '#d95770');
    px(26, 52, 12, 3, '#ff8ca6');
    px(28, 52, 8, 1, '#ffffff');
  },
  sfox_ear_outer(ctx, rng) {
    /* 512×512 реалистичный мех лисьего уха (тёплый каштаново-рыжий) */
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#5a3424');
    g.addColorStop(0.35, '#a85a32');
    g.addColorStop(1, '#d97236');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 650; i++) {
      const fx = rng() * 512;
      const fy = rng() * 512;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 195, 145, 0.28)' : 'rgba(55, 24, 14, 0.25)';
      ctx.fillRect(fx, fy, 3, 18);
    }
  },
  sfox_ear_inner(ctx, rng) {
    MOB_TEX_PAINTERS.sfox_ear_outer(ctx, rng);
    const inner = ctx.createRadialGradient(256, 300, 30, 256, 290, 210);
    inner.addColorStop(0, '#f2c4ba');
    inner.addColorStop(0.65, '#fff4ec');
    inner.addColorStop(1, 'rgba(255, 244, 236, 0)');
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.moveTo(256, 56);
    ctx.lineTo(436, 468);
    ctx.lineTo(76, 468);
    ctx.closePath();
    ctx.fill();
    /* Пушистые белые ворсинки по краям */
    ctx.strokeStyle = 'rgba(255, 250, 246, 0.85)';
    ctx.lineWidth = 6;
    for (let i = 0; i < 16; i++) {
      const y = 120 + i * 22;
      ctx.beginPath();
      ctx.moveTo(110 + (16 - i) * 6, y);
      ctx.lineTo(180 + (16 - i) * 4, y - 10);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(402 - (16 - i) * 6, y);
      ctx.lineTo(332 - (16 - i) * 4, y - 10);
      ctx.stroke();
    }
  },
  sfox_ear_tip(ctx, rng) {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#161116');
    g.addColorStop(0.6, '#2b1d1c');
    g.addColorStop(1, '#784028');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  },
  sfox_collar(ctx, rng) {
    ctx.fillStyle = '#1b1d24';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgba(220, 226, 236, 0.25)';
    for (let x = 16; x < 512; x += 28) ctx.fillRect(x, 0, 4, 512);
    ctx.fillStyle = '#f2f4f8';
    ctx.fillRect(0, 480, 512, 16);
  },
  sfox_bow(ctx, rng) {
    const g = ctx.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0, '#14151a');
    g.addColorStop(0.5, '#2a2d36');
    g.addColorStop(1, '#14151a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#cfd6e0';
    ctx.fillRect(224, 96, 64, 320);
    ctx.fillStyle = '#1a1c22';
    ctx.fillRect(238, 128, 36, 256);
  },
  sfox_tie(ctx, rng) {
    ctx.fillStyle = '#16181f';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(40, 0, 24, 512);
    ctx.fillRect(448, 0, 24, 512);
    /* Серебряная готическая эмблема-крест/лисичка на галстуке (как на референсе!) */
    ctx.fillStyle = '#d4dce8';
    ctx.fillRect(242, 150, 28, 210);
    ctx.fillRect(170, 210, 172, 28);
    ctx.fillStyle = '#eb6e24';
    ctx.beginPath();
    ctx.arc(256, 224, 18, 0, Math.PI * 2);
    ctx.fill();
  },
  sfox_chest(ctx, rng) {
    MOB_TEX_PAINTERS.sfox_outfit_side(ctx, rng);
    const sh = ctx.createLinearGradient(0, 0, 0, 512);
    sh.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    sh.addColorStop(0.65, 'rgba(0, 0, 0, 0)');
    sh.addColorStop(1, 'rgba(0, 0, 0, 0.32)');
    ctx.fillStyle = sh;
    ctx.fillRect(0, 0, 512, 512);
  },
  sfox_belt(ctx, rng) {
    ctx.fillStyle = '#13151b';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#d8dfe8';
    ctx.fillRect(204, 64, 104, 384);
    ctx.fillStyle = '#1d2028';
    ctx.fillRect(228, 118, 56, 276);
  },
  sfox_outfit_side(ctx, rng) {
    /* 512×512 чёрная рубашка в тонкую вертикальную белую полоску (как на референсе!) */
    ctx.fillStyle = '#1c1e26';
    ctx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 24) {
      ctx.fillStyle = 'rgba(225, 232, 242, 0.34)';
      ctx.fillRect(x, 0, 3, 512);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fillRect(x + 12, 0, 2, 512);
    }
  },
  sfox_outfit_front(ctx, rng) {
    MOB_TEX_PAINTERS.sfox_outfit_side(ctx, rng);
    ctx.fillStyle = '#14161c';
    ctx.fillRect(236, 0, 40, 512);
    ctx.fillStyle = '#d8dfe8';
    for (let y = 72; y < 460; y += 84) {
      ctx.beginPath();
      ctx.arc(256, y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  sfox_outfit_back(ctx, rng) {
    MOB_TEX_PAINTERS.sfox_outfit_side(ctx, rng);
    const fold = ctx.createLinearGradient(0, 0, 512, 0);
    fold.addColorStop(0, 'rgba(0,0,0,0.22)');
    fold.addColorStop(0.5, 'rgba(255,255,255,0.06)');
    fold.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = fold;
    ctx.fillRect(0, 0, 512, 512);
  },
  sfox_skirt(ctx, rng) {
    for (let x = 0; x < 512; x += 4) {
      const pleat = Math.sin(x * 0.095) * 16;
      const v = clamp(Math.round(28 + pleat), 12, 56);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 8})`;
      ctx.fillRect(x, 0, 4, 512);
    }
    ctx.fillStyle = 'rgba(225, 232, 242, 0.28)';
    ctx.fillRect(0, 448, 512, 14);
    ctx.fillStyle = '#eb6e24';
    ctx.fillRect(0, 474, 512, 12);
  },
  sfox_arm(ctx, rng) {
    MOB_TEX_PAINTERS.sfox_outfit_side(ctx, rng);
    /* Манжета с белой полоской, светлая рука и чёрная митенка */
    ctx.fillStyle = '#12141a';
    ctx.fillRect(0, 290, 512, 34);
    ctx.fillStyle = '#d8dfe8';
    ctx.fillRect(0, 314, 512, 8);
    const hand = ctx.createLinearGradient(0, 324, 0, 450);
    hand.addColorStop(0, '#f5d4c5');
    hand.addColorStop(1, '#fbe3d8');
    ctx.fillStyle = hand;
    ctx.fillRect(0, 324, 512, 130);
    ctx.fillStyle = '#181a21';
    ctx.fillRect(0, 442, 512, 70);
  },
  sfox_leg(ctx, rng) {
    /* Фарфоровая кожа сверху, чёрные гольфы с белой полоской и ботинки на платформе */
    const skin = ctx.createLinearGradient(0, 0, 0, 120);
    skin.addColorStop(0, '#f0cbbd');
    skin.addColorStop(1, '#fbe2d6');
    ctx.fillStyle = skin;
    ctx.fillRect(0, 0, 512, 118);

    ctx.fillStyle = '#181a22';
    ctx.fillRect(0, 118, 512, 245);
    ctx.fillStyle = '#e6ecf5';
    ctx.fillRect(0, 134, 512, 14);
    ctx.fillStyle = '#eb6e24';
    ctx.fillRect(0, 156, 512, 10);

    /* Ботинки на платформе со шнуровкой */
    ctx.fillStyle = '#12141a';
    ctx.fillRect(0, 355, 512, 157);
    ctx.fillStyle = '#2a2e3a';
    ctx.fillRect(0, 355, 512, 20);
    ctx.fillStyle = '#cfd6e0';
    for (let y = 385; y <= 445; y += 26) ctx.fillRect(190, y, 132, 10);
    ctx.fillStyle = '#252832';
    ctx.fillRect(0, 470, 512, 42);
  },
  sfox_tail(ctx, rng) {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#bd511c');
    g.addColorStop(0.5, '#e56f2a');
    g.addColorStop(1, '#f2873d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 800; i++) {
      const fx = rng() * 512;
      const fy = rng() * 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 210, 165, 0.28)' : 'rgba(110, 38, 12, 0.22)';
      ctx.fillRect(fx, fy, 4, 24);
    }
  },
  sfox_tail_tip(ctx, rng) {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#e56f2a');
    g.addColorStop(0.28, '#fff4ea');
    g.addColorStop(1, '#ffffff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 450; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.45)' : 'rgba(230, 200, 180, 0.25)';
      ctx.fillRect(rng() * 512, rng() * 512, 4, 22);
    }
  },
  /* 512×512 глянцевый чёрный латексный костюм для Гигантской Свити Фокс */
  sfox_latex_side(ctx, rng) {
    const g = ctx.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0, '#090a0e');
    g.addColorStop(0.22, '#171922');
    g.addColorStop(0.34, '#383e50');
    g.addColorStop(0.42, '#14161e');
    g.addColorStop(0.75, '#0b0c12');
    g.addColorStop(0.86, '#262a38');
    g.addColorStop(1, '#090a0e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    /* Чёткий латексный блик и тонкие швы */
    ctx.fillStyle = 'rgba(220, 232, 255, 0.26)';
    ctx.fillRect(156, 0, 22, 512);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(164, 0, 8, 512);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(48, 0, 4, 512);
    ctx.fillRect(460, 0, 4, 512);
  },
  sfox_latex_front(ctx, rng) {
    MOB_TEX_PAINTERS.sfox_latex_side(ctx, rng);
    /* Серебристая центральная молния с бегунком */
    ctx.fillStyle = '#07080c';
    ctx.fillRect(244, 0, 24, 512);
    ctx.fillStyle = '#c8d2e2';
    for (let y = 10; y < 504; y += 14) {
      ctx.fillRect(248, y, 7, 6);
      ctx.fillRect(257, y + 7, 7, 6);
    }
    ctx.fillStyle = '#e8effa';
    ctx.fillRect(244, 68, 24, 34);
    /* Контурные глянцевые линии силуэта */
    ctx.strokeStyle = 'rgba(210, 224, 248, 0.22)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(120, 0); ctx.quadraticCurveTo(150, 256, 130, 512);
    ctx.moveTo(392, 0); ctx.quadraticCurveTo(362, 256, 382, 512);
    ctx.stroke();
  },
  sfox_latex_back(ctx, rng) {
    MOB_TEX_PAINTERS.sfox_latex_side(ctx, rng);
    ctx.fillStyle = '#06070a';
    ctx.fillRect(252, 0, 8, 512);
    ctx.fillStyle = 'rgba(220, 232, 255, 0.2)';
    ctx.fillRect(262, 0, 10, 512);
  },
  sfox_latex_chest(ctx, rng) {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#3a4052');
    g.addColorStop(0.24, '#1b1e28');
    g.addColorStop(0.7, '#0c0d13');
    g.addColorStop(1, '#06070a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    /* Яркие глянцевые блики латекса */
    for (const bx of [135, 377]) {
      const sp = ctx.createRadialGradient(bx, 145, 10, bx, 145, 115);
      sp.addColorStop(0, 'rgba(235, 244, 255, 0.45)');
      sp.addColorStop(0.45, 'rgba(180, 198, 225, 0.16)');
      sp.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sp;
      ctx.fillRect(bx - 120, 25, 240, 240);
    }
    ctx.fillStyle = '#c8d2e2';
    for (let y = 10; y < 504; y += 16) ctx.fillRect(251, y, 10, 8);
  },
  sfox_latex_collar(ctx, rng) {
    MOB_TEX_PAINTERS.sfox_latex_side(ctx, rng);
    ctx.fillStyle = '#d4deec';
    ctx.fillRect(228, 120, 56, 220);
    ctx.fillStyle = '#eb6e24';
    ctx.fillRect(240, 165, 32, 130);
  },
  sfox_latex_belt(ctx, rng) {
    ctx.fillStyle = '#0a0b10';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgba(220, 232, 255, 0.28)';
    ctx.fillRect(0, 72, 512, 34);
    /* Металлическая пряжка */
    ctx.fillStyle = '#d8e0ec';
    ctx.fillRect(198, 56, 116, 400);
    ctx.fillStyle = '#12141c';
    ctx.fillRect(224, 112, 64, 288);
    ctx.fillStyle = '#eb6e24';
    ctx.fillRect(246, 170, 20, 172);
  },
  sfox_latex_arm(ctx, rng) {
    MOB_TEX_PAINTERS.sfox_latex_side(ctx, rng);
    /* Серебристая окантовка перчатки */
    ctx.fillStyle = '#c8d2e2';
    ctx.fillRect(0, 355, 512, 14);
    ctx.fillStyle = '#eb6e24';
    ctx.fillRect(0, 372, 512, 10);
  },
  sfox_latex_leg(ctx, rng) {
    MOB_TEX_PAINTERS.sfox_latex_side(ctx, rng);
    /* Высокие глянцевые сапоги с серебряными ремешками */
    ctx.fillStyle = '#c8d2e2';
    ctx.fillRect(0, 220, 512, 12);
    ctx.fillRect(0, 360, 512, 12);
    ctx.fillStyle = '#eb6e24';
    ctx.fillRect(0, 236, 512, 8);
    /* Платформа и каблук */
    ctx.fillStyle = '#07080c';
    ctx.fillRect(0, 450, 512, 62);
    ctx.fillStyle = '#2c3140';
    ctx.fillRect(0, 450, 512, 12);
  },
  /* Спортивный костюм Свити Фокс: матовый чёрный + алый кибер-трайбл принт, клёш, кеды, наушники */
  sfox_sport_top(ctx, rng) {
    const g = ctx.createLinearGradient(0, 0, 512, 512);
    g.addColorStop(0, '#16171d');
    g.addColorStop(0.5, '#0f1015');
    g.addColorStop(1, '#1a1b22');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
    for (let y = 0; y < 512; y += 6) ctx.fillRect(0, y, 512, 1);
    /* Тонкие спортивные швы */
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(54, 0, 5, 512);
    ctx.fillRect(453, 0, 5, 512);
  },
  sfox_sport_front(ctx, rng) {
    MOB_TEX_PAINTERS.sfox_sport_top(ctx, rng);
    /* Алые кибер-трайбл языки на плечах */
    ctx.strokeStyle = '#d92828';
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const bx = side < 0 ? 78 : 434;
      for (let i = 0; i < 6; i++) {
        ctx.lineWidth = 10 - i * 1.1;
        ctx.beginPath();
        ctx.moveTo(bx, 18 + i * 26);
        ctx.quadraticCurveTo(bx - side * (42 + i * 12), 42 + i * 32, bx - side * (16 + i * 8), 96 + i * 28);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#ff4433';
    ctx.fillRect(244, 0, 24, 18);
  },
  sfox_sport_back(ctx, rng) {
    MOB_TEX_PAINTERS.sfox_sport_top(ctx, rng);
    /* Крупный алый кибер-трайбл узор на верхней спине */
    const drawBranch = (x0, y0, dx, dy, w, col) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + dx * 0.55, y0 + dy * 0.25, x0 + dx, y0 + dy);
      ctx.stroke();
    };
    for (const s of [-1, 1]) {
      drawBranch(256, 75, s * 165, 45, 16, '#9c1418');
      drawBranch(256, 95, s * 185, 115, 13, '#d92626');
      drawBranch(256, 130, s * 135, 175, 11, '#eb3a2a');
      drawBranch(256 + s * 65, 115, s * 95, -55, 8, '#ff4d38');
      drawBranch(256 + s * 90, 155, s * 80, 95, 7, '#c71e22');
      drawBranch(256, 65, s * 45, 250, 9, '#d92626');
    }
  },
  sfox_sport_chest(ctx, rng) {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#22242d');
    g.addColorStop(0.35, '#13141a');
    g.addColorStop(1, '#0b0c10');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    for (const bx of [135, 377]) {
      const sp = ctx.createRadialGradient(bx, 150, 14, bx, 150, 120);
      sp.addColorStop(0, 'rgba(255, 255, 255, 0.11)');
      sp.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sp;
      ctx.fillRect(bx - 125, 30, 250, 240);
    }
  },
  sfox_sport_arm(ctx, rng) {
    MOB_TEX_PAINTERS.sfox_sport_top(ctx, rng);
    /* Красный готик/трайбл узор на верхней части рукава */
    const spikes = [
      [120, 18, 260, 130, 16], [390, 24, 240, 165, 15],
      [90, 95, 310, 210, 12], [420, 110, 195, 255, 11],
      [165, 175, 355, 290, 9], [256, 35, 256, 260, 11],
    ];
    ctx.lineCap = 'round';
    for (let i = 0; i < spikes.length; i++) {
      const [x1, y1, x2, y2, lw] = spikes[i];
      ctx.strokeStyle = i % 2 === 0 ? '#d92626' : '#ff4634';
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) * 0.5 + (i % 2 ? 45 : -45), (y1 + y2) * 0.5, x2, y2);
      ctx.stroke();
    }
    /* Эластичный чёрный манжет у запястья */
    ctx.fillStyle = '#090a0e';
    ctx.fillRect(0, 448, 512, 64);
  },
  sfox_sport_hips(ctx, rng) {
    MOB_TEX_PAINTERS.sfox_sport_top(ctx, rng);
    /* Яркий красный трайбл-принт на бёдрах (как на фото) */
    ctx.lineCap = 'round';
    for (const cx of [105, 407]) {
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        ctx.strokeStyle = i % 2 === 0 ? '#dd2727' : '#ff4834';
        ctx.lineWidth = 14 - (i % 3) * 3;
        ctx.beginPath();
        ctx.moveTo(cx, 245);
        ctx.quadraticCurveTo(
          cx + Math.cos(ang + 0.35) * 95,
          245 + Math.sin(ang + 0.35) * 145,
          cx + Math.cos(ang) * 140,
          245 + Math.sin(ang) * 230
        );
        ctx.stroke();
      }
      ctx.fillStyle = '#8f1216';
      ctx.beginPath();
      ctx.arc(cx, 245, 28, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  sfox_sport_pant_top(ctx, rng) {
    MOB_TEX_PAINTERS.sfox_sport_top(ctx, rng);
    /* Единый красный пламенный кибер-узор по верхней и средней части штанины */
    ctx.lineCap = 'round';
    const strokes = [
      [256, 12, 214, 335, 20, '#b3171b'],
      [256, 18, 298, 320, 15, '#e22a2a'],
      [256, 52, 132, 165, 13, '#ff4834'],
      [256, 66, 382, 178, 13, '#d92626'],
      [242, 135, 122, 265, 11, '#e22a2a'],
      [270, 148, 388, 275, 10, '#ff4834'],
      [224, 225, 182, 365, 9, '#9e1518'],
      [288, 235, 322, 355, 9, '#c92024'],
    ];
    for (const [x1, y1, x2, y2, w, col] of strokes) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) * 0.5 + (x2 > x1 ? 30 : -30), (y1 + y2) * 0.5, x2, y2);
      ctx.stroke();
    }
    /* Аккуратный нижний край штанины */
    ctx.fillStyle = '#090a0e';
    ctx.fillRect(0, 492, 512, 20);
  },
  sfox_sport_converse_side(ctx, rng) {
    /* Чёрные высокие кеды Converse с белой подошвой и круглым белым логотипом */
    ctx.fillStyle = '#15161c';
    ctx.fillRect(0, 0, 512, 376);
    /* Белая строчка ткани */
    ctx.strokeStyle = 'rgba(235, 240, 248, 0.45)';
    ctx.lineWidth = 5;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(24, 34, 464, 315);
    ctx.setLineDash([]);
    /* Фирменный белый круглый патч на щиколотке */
    ctx.fillStyle = '#f2f4f7';
    ctx.beginPath();
    ctx.arc(256, 170, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b1d24';
    ctx.beginPath();
    ctx.arc(256, 170, 22, 0, Math.PI * 2);
    ctx.fill();
    /* Толстая белая резиновая подошва с чёрной полосой */
    ctx.fillStyle = '#f4f5f7';
    ctx.fillRect(0, 376, 512, 136);
    ctx.fillStyle = '#16171d';
    ctx.fillRect(0, 404, 512, 14);
    ctx.fillStyle = '#d4d8df';
    ctx.fillRect(0, 486, 512, 26);
  },
  sfox_sport_converse_front(ctx, rng) {
    /* Перед кеда: чёрный язычок, белая шнуровка крест-накрест и белый резиновый носок */
    ctx.fillStyle = '#14151b';
    ctx.fillRect(0, 0, 512, 330);
    /* Белые шнурки и металлические люверсы */
    ctx.strokeStyle = '#f5f6f8';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    for (let y = 44; y <= 270; y += 56) {
      ctx.beginPath();
      ctx.moveTo(132, y); ctx.lineTo(380, y + 36);
      ctx.moveTo(380, y); ctx.lineTo(132, y + 36);
      ctx.stroke();
      ctx.fillStyle = '#cfd5df';
      ctx.beginPath();
      ctx.arc(124, y, 12, 0, Math.PI * 2);
      ctx.arc(388, y, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    /* Фирменный белый резиновый мысок (носок) и подошва */
    ctx.fillStyle = '#f5f6f8';
    ctx.fillRect(0, 326, 512, 186);
    ctx.fillStyle = '#16171d';
    ctx.fillRect(0, 404, 512, 14);
    ctx.fillStyle = '#d4d8df';
    ctx.fillRect(0, 486, 512, 26);
  },
  sfox_sport_hp(ctx, rng) {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#30343f');
    g.addColorStop(0.45, '#191b22');
    g.addColorStop(1, '#0e1015');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgba(215, 224, 240, 0.22)';
    ctx.fillRect(0, 42, 512, 26);
  },
  sfox_sport_hp_cup(ctx, rng) {
    MOB_TEX_PAINTERS.sfox_sport_hp(ctx, rng);
    /* Серебристое кольцо на чашке наушников */
    ctx.strokeStyle = '#8e96a8';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(256, 256, 155, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#111319';
    ctx.beginPath();
    ctx.arc(256, 256, 125, 0, Math.PI * 2);
    ctx.fill();
  },
};

function getMobTextureMaterial(texName) {
  let mat = mobMaterials.get(texName);
  if (!mat) {
    const isHD = texName.startsWith('sfox_');
    const c = document.createElement('canvas');
    c.width = c.height = isHD ? 512 : MOB_TEX;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = isHD;
    let hash = 1337;
    for (let i = 0; i < texName.length; i++) hash = Math.imul(hash, 31) + texName.charCodeAt(i);
    const painter = MOB_TEX_PAINTERS[texName];
    if (painter) painter(ctx, mulberry32(hash));
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = (isHD && !texName.startsWith('sfox_face')) ? THREE.LinearFilter : THREE.NearestFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    const isLatex = texName.startsWith('sfox_latex_');
    mat = isLatex
      ? new THREE.MeshPhongMaterial({ map: tex, specular: 0x99aabb, shininess: 95 })
      : new THREE.MeshLambertMaterial({ map: tex });
    mobMaterials.set(texName, mat);
  }
  return mat;
}

function getMobPartMaterial(part) {
  const key = `${part.tex}|${part.frontTex || ''}|${part.topTex || ''}|${part.backTex || ''}`;
  let mat = mobPartMaterialCache.get(key);
  if (!mat) {
    const base = getMobTextureMaterial(part.tex);
    if (part.frontTex || part.topTex || part.backTex) {
      const top = part.topTex ? getMobTextureMaterial(part.topTex) : base;
      const back = part.backTex ? getMobTextureMaterial(part.backTex) : base;
      const front = part.frontTex ? getMobTextureMaterial(part.frontTex) : base;
      /* BoxGeometry грани: +X, -X, +Y, -Y, +Z (спина), -Z (лицо) */
      mat = [base, base, top, base, back, front];
    } else {
      mat = base;
    }
    mobPartMaterialCache.set(key, mat);
  }
  return mat;
}

function sunElevation() {
  return Math.sin(worldTime * Math.PI * 2);
}

function buildMobModel(def) {
  const group = new THREE.Group();
  const legs = [];
  const spiderLegs = [];
  const arms = [];
  const meshes = [];
  const outfitEntries = [];
  const outfitModeEntries = [];
  let visorEntry = null;
  let bossHeadEntry = null;
  let compHeadEntry = null;
  const outfitTexSet = new Set([
    'sfox_leg', 'sfox_arm', 'sfox_outfit_side', 'sfox_skirt',
    'sfox_belt', 'sfox_chest', 'sfox_collar', 'sfox_bow', 'sfox_tie',
  ]);

  for (const part of def.parts) {
    const [x, y, z] = part.p;
    const [w, h, d] = part.s;
    const mat = getMobPartMaterial(part);
    const mesh = new THREE.Mesh(mobBoxGeometry, mat);
    mesh.scale.set(w, h, d);
    const entry = { mesh, material: mat };
    meshes.push(entry);
    if (part.visor) visorEntry = entry;
    if (part.bossHead) bossHeadEntry = entry;
    if (part.compHead) compHeadEntry = entry;
    if (def.isCompanion && outfitTexSet.has(part.tex)) outfitEntries.push({ entry, part });
    if (part.outfitModes) {
      mesh.visible = part.outfitModes.includes('normal');
      outfitModeEntries.push({ mesh, modes: part.outfitModes });
    } else if (part.outfitMode) {
      mesh.visible = part.outfitMode === 'normal';
      outfitModeEntries.push({ mesh, modes: [part.outfitMode] });
    }

    if (part.pivot === 'top') {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, z);
      mesh.position.y = part.pivotOffY !== undefined ? part.pivotOffY : -h / 2;
      if (part.pivotOffZ) mesh.position.z = part.pivotOffZ;
      pivot.add(mesh);
      group.add(pivot);
      if (part.leg) legs.push({ pivot, phase: part.phase || 0 });
      if (part.arm) {
        if (part.raised) pivot.rotation.x = Math.PI / 2;
        arms.push({ pivot, raised: !!part.raised, phase: part.phase || 0 });
      }
    } else if (part.pivot === 'sideL' || part.pivot === 'sideR') {
      const isLeft = part.pivot === 'sideL';
      const pivot = new THREE.Group();
      pivot.position.set(x, y, z);
      mesh.position.x = isLeft ? -w / 2 : w / 2;
      pivot.rotation.order = 'YXZ';
      pivot.rotation.z = isLeft ? 0.44 : -0.44;
      pivot.rotation.y = part.yawBase || 0;
      pivot.add(mesh);
      group.add(pivot);
      if (part.spiderLeg) {
        spiderLegs.push({ pivot, yawBase: part.yawBase || 0, phase: part.phase || 0 });
      }
    } else {
      mesh.position.set(x, y, z);
      if (part.rot) mesh.rotation.set(part.rot[0], part.rot[1], part.rot[2]);
      group.add(mesh);
    }
  }

  return { group, legs, spiderLegs, arms, meshes, visorEntry, bossHeadEntry, compHeadEntry, outfitEntries, outfitModeEntries };
}

function applyCompanionOutfit(mob, modeOrBool) {
  if (!mob || !mob.def || !mob.def.isCompanion) return;
  const mode = typeof modeOrBool === 'string'
    ? (modeOrBool === 'latex' || modeOrBool === 'sport' ? modeOrBool : 'normal')
    : (modeOrBool ? 'latex' : 'normal');
  mob.companionOutfit = mode;
  mob.companionLatex = mode === 'latex';

  const latexMap = {
    sfox_leg: 'sfox_latex_leg',
    sfox_arm: 'sfox_latex_arm',
    sfox_outfit_side: 'sfox_latex_side',
    sfox_outfit_front: 'sfox_latex_front',
    sfox_outfit_back: 'sfox_latex_back',
    sfox_skirt: 'sfox_latex_side',
    sfox_belt: 'sfox_latex_belt',
    sfox_chest: 'sfox_latex_chest',
    sfox_collar: 'sfox_latex_collar',
    sfox_bow: 'sfox_latex_collar',
    sfox_tie: 'sfox_latex_collar',
  };
  const sportMap = {
    sfox_arm: 'sfox_sport_arm',
    sfox_outfit_side: 'sfox_sport_top',
    sfox_outfit_front: 'sfox_sport_front',
    sfox_outfit_back: 'sfox_sport_back',
    sfox_chest: 'sfox_sport_chest',
  };
  const texMap = mode === 'latex' ? latexMap : mode === 'sport' ? sportMap : null;

  for (const item of (mob.outfitEntries || [])) {
    const p = item.part;
    const matPart = texMap ? {
      tex: texMap[p.tex] || p.tex,
      frontTex: p.frontTex ? (texMap[p.frontTex] || p.frontTex) : undefined,
      topTex: p.topTex ? (texMap[p.topTex] || p.topTex) : undefined,
      backTex: p.backTex ? (texMap[p.backTex] || p.backTex) : undefined,
    } : p;
    const mat = getMobPartMaterial(matPart);
    item.entry.material = mat;
    if (mob.hurtTimer <= 0) item.entry.mesh.material = mat;
  }
  for (const mItem of (mob.outfitModeEntries || [])) {
    mItem.mesh.visible = Array.isArray(mItem.modes) ? mItem.modes.includes(mode) : (mItem.mode === mode);
  }
}

function setCompanionOutfit(mob, mode) {
  if (!mob || !mob.def || !mob.def.isCompanion) return false;
  const next = mode === 'latex' || mode === 'sport' ? mode : 'normal';
  applyCompanionOutfit(mob, next);
  if (next === 'latex') {
    playSound('latexCreak');
    spawnColoredParticles(mob.pos.x, mob.pos.y + mob.height * 0.55, mob.pos.z, 0x262a38, 18, mob.width, 3.0);
    showToast('Свити Фокс надела глянцевый чёрный латексный костюм!');
  } else if (next === 'sport') {
    playSound('spawnEgg');
    spawnColoredParticles(mob.pos.x, mob.pos.y + mob.height * 0.55, mob.pos.z, 0xd92626, 20, mob.width, 3.2);
    showToast('Свити Фокс переоделась в спортивный костюм с наушниками и кедами!');
  } else {
    playSound('spawnEgg');
    spawnColoredParticles(mob.pos.x, mob.pos.y + mob.height * 0.55, mob.pos.z, 0xff9ec4, 18, mob.width, 3.0);
    showToast('Свити Фокс вернулась в свой обычный костюм');
  }
  if (typeof saveGame === 'function') saveGame();
  else scheduleSave();
  return true;
}

function toggleCompanionLatex(mob) {
  if (!mob || !mob.def || !mob.def.isCompanion) return false;
  return setCompanionOutfit(mob, mob.companionOutfit === 'latex' ? 'normal' : 'latex');
}

function createCompanionLandingCrater(mob) {
  if (!mob || !mob.def || !mob.def.isCompanion) return 0;
  const lvl = clamp(Math.round(mob.companionLevel || 1), 1, 10);
  const rad = clamp(Math.round(0.6 + lvl * 0.36), 1, 4);
  const depth = clamp(Math.round(1 + lvl * 0.24), 1, 3);
  const maxHardness = lvl <= 2 ? 0.75 : lvl <= 4 ? 1.15 : lvl <= 6 ? 1.65 : lvl <= 8 ? 2.15 : 3.0;

  const cx = Math.floor(mob.pos.x);
  const cy = Math.floor(mob.pos.y) - 1;
  const cz = Math.floor(mob.pos.z);
  const dirty = new Set();
  let broken = 0;
  let lastId = 0;

  for (let dx = -rad; dx <= rad; dx++) {
    for (let dz = -rad; dz <= rad; dz++) {
      const distSq = dx * dx + dz * dz;
      if (distSq > rad * rad + 0.4) continue;
      const localDepth = Math.max(1, Math.round(depth * (1 - Math.sqrt(distSq) / (rad + 0.9))));
      for (let d = 0; d < localDepth; d++) {
        const bx = cx + dx;
        const by = cy - d;
        const bz = cz + dz;
        if (by <= MIN_Y + 1 || by > MAX_Y - 1) continue;
        const id = getBlock(bx, by, bz);
        if (id === B.AIR || id === B.WATER || id === B.LAVA || id === B.BEDROCK) continue;
        if (id === B.NETHER_PORTAL || id === B.SWEETIE_PORTAL || id === B.SWEETIE_RETURN_PORTAL) continue;
        const bdef = BLOCKS[id];
        if (!bdef || !Number.isFinite(bdef.hardness) || bdef.hardness > maxHardness) continue;
        const hadLight = LIGHT_LEVEL[id] > 0;
        if (setBlock(bx, by, bz, B.AIR, true, false, false)) {
          markDirtyChunk(dirty, bx, bz, hadLight);
          broken++;
          lastId = id;
        }
      }
    }
  }

  for (const key of dirty) {
    const [chx, chz] = key.split(',').map(Number);
    const chunk = chunks.get(key);
    if (chunk && chunk.built) buildChunkMesh(chx, chz);
  }
  if (broken > 0) {
    playSound('bossStomp');
    if (lastId) playBlockSound('break', lastId);
    spawnColoredParticles(mob.pos.x, mob.pos.y + 0.35, mob.pos.z, 0xc9a06c, 22, rad * 0.95, 4.4);
    if (typeof checkPaintingsSupport === 'function') checkPaintingsSupport();
  }
  return broken;
}

function tryCompanionPlacePainting(mob) {
  if (!mob || !mob.def || !mob.def.isCompanion || typeof spawnPainting !== 'function') return false;
  const cx = Math.floor(mob.pos.x);
  const cy = Math.floor(mob.pos.y);
  const cz = Math.floor(mob.pos.z);
  const dirs = [
    [0, 1, 'south'],
    [0, -1, 'north'],
    [1, 0, 'east'],
    [-1, 0, 'west'],
  ];

  for (let r = 2; r <= 5; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
        for (let dy = 1; dy <= 3; dy++) {
          const bx = cx + dx;
          const by = cy + dy;
          const bz = cz + dz;
          if (!isSolid(getBlock(bx, by, bz))) continue;
          for (const [nx, nz, facing] of dirs) {
            if (getBlock(bx + nx, by, bz + nz) !== B.AIR) continue;
            const px = facing === 'east' ? bx + 1.045 : facing === 'west' ? bx - 0.045 : bx + 0.5;
            const py = by + 0.5;
            const pz = facing === 'south' ? bz + 1.045 : facing === 'north' ? bz - 0.045 : bz + 0.5;
            if (paintings.some((p) => Math.hypot(p.position.x - px, p.position.y - py, p.position.z - pz) < 5.0)) {
              continue;
            }
            const variant = Math.floor(Math.random() * PAINTING_COUNT);
            const sz = PAINTING_SIZES[variant] || { w: 2, h: 2 };
            const rec = { x: px, y: py, z: pz, facing, variant, w: sz.w, h: sz.h };
            spawnPainting(px, py, pz, facing, variant, sz.w, sz.h, rec);
            if (placedPaintingsByDim[currentDimension]) placedPaintingsByDim[currentDimension].push(rec);
            spawnColoredParticles(px, py, pz, 0xff9ec4, 12, 0.9, 2.5);
            playBlockSound('place', B.PLANKS);
            showToast('Свити Фокс повесила свою картину на стену~');
            scheduleSave();
            return true;
          }
        }
      }
    }
  }
  return false;
}

function setCompanionFace(mob, mood = 'normal') {
  if (!mob || !mob.compHeadEntry || mob.companionMood === mood) return;
  mob.companionMood = mood;
  const frontTex = mood === 'sad' ? 'sfox_face_sad'
    : mood === 'smug' ? 'sfox_face_smug'
      : mood === 'happy' ? 'sfox_face_happy'
        : mood === 'angry' ? 'sfox_face_angry'
          : 'sfox_face';
  const faceMat = getMobPartMaterial({
    tex: 'sfox_hair_side',
    frontTex,
    topTex: 'sfox_hair_top',
    backTex: 'sfox_hair_back',
  });
  mob.compHeadEntry.material = faceMat;
  if (mob.hurtTimer <= 0) mob.compHeadEntry.mesh.material = faceMat;
}

function applyCompanionScale(mob) {
  if (!mob || !mob.def || !mob.def.isCompanion) return;
  const lvl = clamp(Math.round(mob.companionLevel || 1), 1, 10);
  mob.companionLevel = lvl;
  const s = COMPANION_SCALES[lvl - 1] || COMPANION_SCALES[0];
  mob.companionScale = s;
  mob.group.scale.setScalar(s);
  mob.width = 0.54 * s;
  mob.height = 1.72 * s;
}

function triggerCompanionEvent(mob, forceType = null) {
  if (!mob || !mob.def || !mob.def.isCompanion) return false;
  const lvl = mob.companionLevel || 1;
  const aff = mob.companionAffinity || 0;
  let ev = forceType;
  if (!ev) {
    if (lvl <= 3) {
      ev = 'tease';
    } else if (lvl <= 6) {
      ev = Math.random() < 0.65 ? 'wave_smile' : 'tease';
    } else {
      const r = Math.random();
      if (r < 0.40) ev = 'gentle_hold_pat';
      else if (r < 0.68) ev = 'carry_ride';
      else ev = 'accidental_step';
    }
  }
  mob.companionEvent = ev;
  mob.companionEventDone = false;
  mob.companionEventCooldown = 11 + Math.random() * 7;

  if (ev === 'tease') {
    mob.companionEventDur = 3.2;
    mob.companionEventTimer = 3.2;
    setCompanionFace(mob, 'smug');
    const lines = [
      '«Не привыкай смотреть на меня сверху вниз, герой...»',
      '«Дай мне Лисий камень, и посмотрим, кто тут маленький!»',
      '«Эй, осторожнее, не наступи! Я ещё вырасту!»',
    ];
    showSweetieDialogue(lines[(Math.random() * lines.length) | 0], { mood: 'smug' });
  } else if (ev === 'wave_smile') {
    mob.companionEventDur = 3.0;
    mob.companionEventTimer = 3.0;
    setCompanionFace(mob, 'happy');
    const lines = [
      '«Ого, я уже выше тебя! Кто теперь маленький?»',
      '«Мне нравится путешествовать с тобой~»',
    ];
    showSweetieDialogue(lines[(Math.random() * lines.length) | 0], { mood: 'happy' });
  } else if (ev === 'gentle_hold_pat') {
    mob.companionEventDur = 5.2;
    mob.companionEventTimer = 5.2;
    mob.companionPatChance = Math.random() < clamp(0.55 + aff * 0.004, 0.55, 0.95);
    setCompanionFace(mob, 'happy');
    showToast('Свити Фокс бережно подняла вас и улыбается~');
  } else if (ev === 'accidental_step') {
    mob.companionEventDur = 4.2;
    mob.companionEventTimer = 4.2;
    setCompanionFace(mob, 'normal');
  } else if (ev === 'carry_ride') {
    mob.companionEventDur = 6.5;
    mob.companionEventTimer = 6.5;
    mob.companionRideMode = ['shoulder_r', 'shoulder_l', 'chest'][(Math.random() * 3) | 0];
    mob.companionRideAngle = Math.random() * Math.PI * 2;
    setCompanionFace(mob, 'happy');
    showToast(
      mob.companionRideMode === 'chest'
        ? 'Свити Фокс посадила вас к себе на грудь и пошла гулять! (Пробел — слезть)'
        : 'Свити Фокс посадила вас на плечо и катает! (Пробел — слезть)'
    );
  }
  return true;
}

function mountCompanionHead(mob) {
  if (!mob || !mob.def || !mob.def.isCompanion || !player) return false;
  mob.companionEvent = null;
  mob.companionEventTimer = 0;
  mob.companionPlayAngry = false;
  mob.companionPlayAttack = null;
  mob.companionLaughTimer = 0;
  mob.companionMountTimer = 0.55;
  mob.companionAttackFaceTimer = 0;
  mob.companionRideAttackTimer = 0;
  ridingCompanion = mob;
  player.flying = false;
  player.vel.set(0, 0, 0);
  setCompanionFace(mob, 'happy');
  spawnColoredParticles(mob.pos.x, mob.pos.y + mob.height, mob.pos.z, 0xffb84d, 16, mob.width * 0.8, 2.8);
  if (mob.companionLatex) playSound('latexStretch');
  playSound('spawnEgg');
  showToast('Свити Фокс посадила вас на голову! WASD — ходьба, Пробел — прыжок, ЛКМ — атака, Shift — слезть');
  return true;
}

function dismountCompanionHead() {
  const mob = ridingCompanion;
  if (!mob) return false;
  ridingCompanion = null;
  mob.companionMountTimer = 0;
  mob.companionRideAttackTimer = 0;
  mob.companionAttackFaceTimer = 0;
  setCompanionFace(mob, 'normal');
  if (player) {
    const off = Math.max(1.8, mob.width * 0.85);
    const sx = mob.pos.x - Math.sin(mob.yaw) * off;
    const sz = mob.pos.z - Math.cos(mob.yaw) * off;
    player.pos.set(sx, mob.pos.y + 0.25, sz);
    player.vel.set(0, 0, 0);
  }
  if (mob.companionLatex) playSound('latexStretch');
  showToast('Вы слезли со Свити Фокс');
  return true;
}

function breakBlocksInFrontOfCompanion(mob, powerMult = 1.0, ridingWalk = false) {
  if (!mob || !mob.def || !mob.def.isCompanion) return 0;
  const lvl = clamp(Math.round(mob.companionLevel || 1), 1, 10);
  const isRiding = ridingCompanion === mob;
  const rad = isRiding
    ? (ridingWalk
      ? clamp(Math.round((1.0 + lvl * 0.36) * powerMult), 2, 5)
      : clamp(Math.round((1.2 + lvl * 0.56) * powerMult), 2, 8))
    : clamp(Math.round((0.8 + lvl * 0.42) * powerMult), 1, 5);
  let maxHardness = lvl <= 2 ? 0.75 : lvl <= 4 ? 1.15 : lvl <= 6 ? 1.65 : lvl <= 8 ? 2.15 : 3.0;
  if (isRiding) maxHardness = Math.max(maxHardness, lvl >= 7 ? 3.5 : 2.5);

  const fwdX = -Math.sin(mob.yaw);
  const fwdZ = -Math.cos(mob.yaw);
  const strikeDist = ridingWalk
    ? Math.max(1.6, mob.width * 0.62 + rad * 0.45)
    : Math.max(1.4, mob.width * 0.65 + rad * (isRiding ? 0.7 : 0.55));
  const cx = Math.floor(mob.pos.x + fwdX * strikeDist);
  const cy = Math.floor(mob.pos.y + (ridingWalk ? Math.max(1, Math.min(rad + 1, mob.height * 0.32)) : Math.max(1, Math.min(rad, mob.height * 0.28))));
  const cz = Math.floor(mob.pos.z + fwdZ * strikeDist);
  const minBreakY = ridingWalk
    ? Math.max(MIN_Y + 2, Math.floor(mob.pos.y))
    : Math.max(MIN_Y + 2, Math.floor(mob.pos.y) - (lvl >= 7 ? 1 : 0));

  const ySpan = isRiding && !ridingWalk ? Math.min(rad + 2, 9) : rad;
  const dirty = new Set();
  let broken = 0;
  let dropBudget = isRiding ? (ridingWalk ? 10 : 24) : 14;
  let lastBrokenId = 0;

  for (let dx = -rad; dx <= rad; dx++) {
    for (let dy = -rad; dy <= ySpan; dy++) {
      for (let dz = -rad; dz <= rad; dz++) {
        const ny = dy > 0 && isRiding && !ridingWalk ? (dy / 1.25) : dy;
        if (dx * dx + ny * ny + dz * dz > rad * rad + 0.5) continue;
        const bx = cx + dx;
        const by = cy + dy;
        const bz = cz + dz;
        if (by < minBreakY || by > MAX_Y - 1) continue;
        const id = getBlock(bx, by, bz);
        if (id === B.AIR || id === B.WATER || id === B.LAVA || id === B.BEDROCK) continue;
        if (id === B.NETHER_PORTAL || id === B.SWEETIE_PORTAL || id === B.SWEETIE_RETURN_PORTAL) continue;
        const bdef = BLOCKS[id];
        if (!bdef || !Number.isFinite(bdef.hardness) || bdef.hardness > maxHardness) continue;
        const hadLight = LIGHT_LEVEL[id] > 0;
        if (setBlock(bx, by, bz, B.AIR, true, false, false)) {
          markDirtyChunk(dirty, bx, bz, hadLight);
          broken++;
          lastBrokenId = id;
          if (broken <= 24 && broken % 2 === 1) {
            spawnColoredParticles(bx + 0.5, by + 0.5, bz + 0.5, bdef.color || 0xaaaaaa, 2, 0.5, 2.8);
          }
          if (!isCreative() && dropBudget > 0 && bdef.placeable) {
            dropBudget--;
            const h = typeof BLOCK_HARVEST !== 'undefined' ? BLOCK_HARVEST[id] : null;
            const dropId = (h && h.drop) ? h.drop : id;
            const dropCnt = (h && h.count) ? h.count : 1;
            if (!h || h.chance === undefined || Math.random() < h.chance) {
              spawnDroppedItem(dropId, dropCnt, bx + 0.5, by + 0.45, bz + 0.5);
            }
          }
        }
      }
    }
  }

  for (const key of dirty) {
    const [chx, chz] = key.split(',').map(Number);
    const chunk = chunks.get(key);
    if (chunk && chunk.built) buildChunkMesh(chx, chz);
  }
  if (broken > 0 && lastBrokenId) {
    playBlockSound('break', lastBrokenId);
    if (typeof checkPaintingsSupport === 'function') checkPaintingsSupport();
  }
  return broken;
}

function triggerCompanionRideAttack(mob) {
  if (!mob || !mob.def || !mob.def.isCompanion) return false;
  if (mob.companionRideAttackTimer > 0.1) return false;
  mob.companionRideAttackTimer = 0.55;
  mob.companionAttackFaceTimer = 1.25;
  setCompanionFace(mob, 'angry');
  playSound('bossStomp');
  playSound('bossRoar');
  if (mob.companionLatex) playSound('latexAttack');

  const fwdX = -Math.sin(mob.yaw);
  const fwdZ = -Math.cos(mob.yaw);
  const strikeDist = Math.max(2.2, mob.width * 0.95);
  const hitX = mob.pos.x + fwdX * strikeDist;
  const hitY = mob.pos.y + Math.min(2.2, mob.height * 0.35);
  const hitZ = mob.pos.z + fwdZ * strikeDist;
  spawnColoredParticles(hitX, hitY, hitZ, 0xff4a24, 24, Math.max(1.4, mob.width * 0.7), 4.6);
  spawnColoredParticles(hitX, hitY + 0.4, hitZ, 0xffb84d, 16, Math.max(1.2, mob.width * 0.6), 3.8);

  /* Разрушение блоков перед собой — при катании ломает значительно больше блоков */
  breakBlocksInFrontOfCompanion(mob, ridingCompanion === mob ? 1.35 : 1.0, false);

  const reach = Math.max(6.5, mob.width * 2.2 + 3.5);
  const dmg = 28; // Огромный урон гигантской Свити Фокс!
  for (const other of mobs) {
    if (!other || !other.alive || other.dying || other === mob) continue;
    const d = Math.hypot(other.pos.x - hitX, other.pos.z - hitZ);
    if (d <= reach && Math.abs(other.pos.y - mob.pos.y) < Math.max(5, mob.height * 0.7)) {
      damageMob(other, dmg, mob.pos);
      other.vel.x += fwdX * 8.5;
      other.vel.z += fwdZ * 8.5;
      other.vel.y = Math.max(other.vel.y, 7.2);
    }
  }
  return true;
}

function toggleCompanionPlayAngry(mob) {
  if (!mob || !mob.def || !mob.def.isCompanion) return false;
  if (ridingCompanion === mob) dismountCompanionHead();
  mob.companionEvent = null;
  mob.companionEventTimer = 0;

  if (!mob.companionPlayAngry) {
    mob.companionPlayAngry = true;
    mob.companionLaughTimer = 2.2;
    mob.companionPlayAttack = null;
    mob.companionPlayAttackTimer = 0;
    mob.companionPlayAttackCooldown = 1.0;
    setCompanionFace(mob, 'smug');
    spawnColoredParticles(mob.pos.x, mob.pos.y + mob.height * 0.8, mob.pos.z, 0xff9ec4, 14, mob.width * 0.9, 2.4);
    playSound('spawnEgg');
    showSweetieDialogue('«Ха-ха, правда просишь меня разозлиться? Ну держись, маленький лисик~»', { mood: 'smug', action: 'смеётся' });
  } else {
    mob.companionPlayAngry = false;
    mob.companionLaughTimer = 0;
    mob.companionPlayAttack = null;
    mob.companionPlayAttackTimer = 0;
    setCompanionFace(mob, 'happy');
    spawnColoredParticles(mob.pos.x, mob.pos.y + mob.height * 0.8, mob.pos.z, 0xff9ec4, 18, mob.width * 0.9, 2.6);
    playSound('spawnEgg');
    showSweetieDialogue('«Кажется, ты наигрался~»', { mood: 'happy' });
  }
  return true;
}

function interactWithCompanion(mob, forcePet = false) {
  if (!mob || !mob.def || !mob.def.isCompanion) return false;
  if (!forcePet && (mob.companionEvent === 'carry_ride' || mob.companionEvent === 'gentle_hold_pat')) {
    mob.companionEvent = null;
    mob.companionEventTimer = 0;
    setCompanionFace(mob, 'normal');
    showToast('Свити Фокс аккуратно опустила вас на землю');
    return true;
  }

  const heldId = isCreative() ? hotbar[slot] : (invSlots[slot] ? invSlots[slot].id : 0);
  const majorGifts = new Set([I.FOX_STONE, B.GOLD_FOX_STATUE, B.GOLD_BLOCK, I.DIAMOND, I.EMERALD, B.DIAMOND_BLOCK]);
  const sweetGifts = new Set([I.GOLD_INGOT, B.POPPY, B.DANDELION, B.PINK_PETALS, B.CHERRY_LEAVES, B.FOX_LEAVES, I.IRON_INGOT]);
  const sneaking = !!(keys && (keys['ShiftLeft'] || keys['ShiftRight']));

  /* На поздних уровнях (7–10) ПКМ без подарка (или Shift+ПКМ) открывает колесо действий! */
  if (!forcePet && (mob.companionLevel || 1) >= 7 && (sneaking || (!majorGifts.has(heldId) && !sweetGifts.has(heldId)))) {
    if (typeof openCompanionWheel === 'function') {
      openCompanionWheel(mob);
      return true;
    }
  }

  let leveledUp = false;
  if (majorGifts.has(heldId)) {
    if (!isCreative()) consumeHeldItem(1);
    mob.companionAffinity = clamp((mob.companionAffinity || 0) + 12, 0, 100);
    if (mob.companionLevel < 10) {
      mob.companionLevel++;
      mob.companionXp = 0;
      applyCompanionScale(mob);
      leveledUp = true;
    }
  } else if (sweetGifts.has(heldId)) {
    if (!isCreative()) consumeHeldItem(1);
    mob.companionAffinity = clamp((mob.companionAffinity || 0) + 8, 0, 100);
    if (mob.companionLevel < 10) {
      mob.companionXp = (mob.companionXp || 0) + 1;
      if (mob.companionXp >= 2) {
        mob.companionLevel++;
        mob.companionXp = 0;
        applyCompanionScale(mob);
        leveledUp = true;
      }
    }
  } else {
    /* Погладить / поговорить пустой рукой */
    mob.companionAffinity = clamp((mob.companionAffinity || 0) + 5, 0, 100);
    setCompanionFace(mob, mob.companionLevel >= 4 ? 'happy' : 'smug');
    spawnColoredParticles(mob.pos.x, mob.pos.y + mob.height * 0.8, mob.pos.z, 0xff9ec4, 10, mob.width * 0.9, 2.4);
    playSound(mob.companionLatex ? 'latexPat' : 'spawnEgg');
    if (!mob.companionEvent && mob.companionAwakeTimer <= 0) {
      triggerCompanionEvent(mob);
    } else {
      showToast(`Свити Фокс • Ур. ${mob.companionLevel}/10 • Отношения ${mob.companionAffinity}%`);
    }
    scheduleSave();
    return true;
  }

  if (leveledUp) {
    setCompanionFace(mob, 'happy');
    spawnColoredParticles(mob.pos.x, mob.pos.y + mob.height * 0.5, mob.pos.z, 0xffb84d, 26, mob.width * 1.2, 3.8);
    spawnColoredParticles(mob.pos.x, mob.pos.y + mob.height * 0.7, mob.pos.z, 0xff9ec4, 22, mob.width * 1.1, 3.4);
    playSound('sweetiePortalActivate');
    const ratio = (mob.height / P_HEIGHT).toFixed(1);
    showToast(`Свити Фокс выросла! Уровень ${mob.companionLevel}/10 (рост ${ratio}× игрока) • Отношения ${mob.companionAffinity}%`);
  } else {
    setCompanionFace(mob, 'happy');
    spawnColoredParticles(mob.pos.x, mob.pos.y + mob.height * 0.7, mob.pos.z, 0xff9ec4, 14, mob.width, 2.8);
    playSound('spawnEgg');
    showToast(`Подарок принят! Ур. ${mob.companionLevel}/10 • Отношения ${mob.companionAffinity}%`);
  }
  scheduleSave();
  return true;
}

function setProtogenAngryFace(mob) {
  if (!mob || !mob.visorEntry || mob.angryFaceApplied) return;
  mob.angryFaceApplied = true;
  const angryMat = getMobPartMaterial({ tex: 'proto_visor_side', frontTex: 'proto_visor_angry' });
  mob.visorEntry.material = angryMat;
  if (mob.hurtTimer <= 0) mob.visorEntry.mesh.material = angryMat;
}

function setBossAngryFace(mob) {
  if (!mob || !mob.bossHeadEntry || mob.angryFaceApplied) return;
  mob.angryFaceApplied = true;
  const angryMat = getMobPartMaterial({
    tex: 'sfox_hair_side',
    frontTex: 'sfox_face_angry',
    topTex: 'sfox_hair_top',
    backTex: 'sfox_hair_back',
  });
  mob.bossHeadEntry.material = angryMat;
  if (mob.hurtTimer <= 0) mob.bossHeadEntry.mesh.material = angryMat;
}

function spawnMob(typeName, pos, opts = null) {
  const def = MOB_TYPES[typeName];
  if (!def) return null;

  const slimeSize = typeName === 'slime' ? clamp((opts && opts.slimeSize) || 3, 1, 3) : 1;
  const slimeScale = typeName === 'slime' ? (slimeSize === 3 ? 1.0 : slimeSize === 2 ? 0.62 : 0.36) : 1;
  const baseHp = typeName === 'slime' ? (slimeSize === 3 ? 16 : slimeSize === 2 ? 6 : 2) : def.health;

  const model = buildMobModel(def);
  if (typeName === 'slime' && slimeScale !== 1) model.group.scale.setScalar(slimeScale);
  const mob = {
    type: typeName,
    def,
    slimeSize,
    slimeDamage: typeName === 'slime' ? (slimeSize === 3 ? 3 : slimeSize === 2 ? 2 : 1) : def.damage,
    group: model.group,
    legs: model.legs,
    spiderLegs: model.spiderLegs,
    arms: model.arms,
    meshes: model.meshes,
    visorEntry: model.visorEntry || null,
    bossHeadEntry: model.bossHeadEntry || null,
    compHeadEntry: model.compHeadEntry || null,
    outfitEntries: model.outfitEntries || [],
    outfitModeEntries: model.outfitModeEntries || [],
    companionLevel: 1,
    companionAffinity: 0,
    companionXp: 0,
    companionScale: def.isCompanion ? COMPANION_SCALES[0] : 1,
    companionMood: 'normal',
    companionOutfit: 'normal',
    companionLatex: false,
    companionLatexSoundTimer: 0,
    companionWasInAir: false,
    companionAirPeakY: pos.y,
    companionPaintTimer: 22 + Math.random() * 18,
    companionAwakeTimer: 0,
    companionAwakeStage: 0,
    companionEvent: null,
    companionEventTimer: 0,
    companionEventDur: 0,
    companionEventCooldown: 8 + Math.random() * 6,
    companionEventDone: false,
    companionPatChance: false,
    companionRideMode: 'shoulder_r',
    companionRideAngle: 0,
    companionMountTimer: 0,
    companionRideAttackTimer: 0,
    companionAttackFaceTimer: 0,
    companionRideJumpCooldown: 0,
    companionRideBreakCooldown: 0,
    companionPlayAngry: false,
    companionLaughTimer: 0,
    companionPlayAttack: null,
    companionPlayAttackTimer: 0,
    companionPlayAttackDur: 0,
    companionPlayAttackDone: false,
    companionPlayAttackCooldown: 0,
    angryFaceApplied: false,
    bossAttackTimer: 2.0,
    bossActionTimer: 0,
    bossActionDur: 0,
    bossActionHitDone: false,
    bossStompFoot: 0,
    bossGrabActive: false,
    bossAction: null,
    pos: pos.clone(),
    vel: new THREE.Vector3(),
    yaw: Math.random() * Math.PI * 2,
    width: def.width * slimeScale,
    height: def.height * slimeScale,
    health: def.hostile && typeof getDifficultyPreset === 'function' ? Math.max(1, Math.round(baseHp * getDifficultyPreset().hpMult)) : baseHp,
    maxHealth: def.hostile && typeof getDifficultyPreset === 'function' ? Math.max(1, Math.round(baseHp * getDifficultyPreset().hpMult)) : baseHp,
    hostile: def.hostile,
    provoked: !def.neutralUntilProvoked,
    stareTimer: 0,
    teleportCooldown: 0,
    leapCooldown: 0,
    soundTimer: 4 + Math.random() * 10,
    alive: true,
    onGround: false,
    wanderTimer: 0,
    wanderAngle: Math.random() * Math.PI * 2,
    wanderMove: false,
    fleeTimer: 0,
    attackCooldown: 0,
    walkPhase: Math.random() * 10,
    fuse: def.explodes ? 1.8 : 0,
    fuseMax: 1.8,
    hissed: false,
    hurtTimer: 0,
    burnTimer: 0,
    envTimer: Math.random(),
    exposed: false,
    persistent: !!(def.isCompanion || def.isBoss),
    dying: false,
    deathTimer: 0,
    deathDir: Math.random() < 0.5 ? 1 : -1,
    fleeAngle: Math.random() * Math.PI * 2,
    fleeChangeTimer: 0,
    portalCooldown: 0,
  };

  mob.group.rotation.order = 'YXZ';
  mob.group.position.copy(mob.pos);
  mob.group.rotation.y = mob.yaw;
  if (def.isCompanion) applyCompanionScale(mob);
  scene.add(mob.group);
  mobs.push(mob);
  return mob;
}

function cleanupMobAt(index) {
  const mob = mobs[index];
  if (!mob) return;
  scene.remove(mob.group);
  mobs.splice(index, 1);
}

function cleanupMob(mob) {
  const index = mobs.indexOf(mob);
  if (index >= 0) cleanupMobAt(index);
}

function isPassableFlora(id) {
  return id === B.AIR || id === B.TALL_GRASS || id === B.POPPY || id === B.DANDELION || id === B.PINK_PETALS || id === B.RAIL;
}

function findSurfaceSpawn(x, z) {
  const startY = currentDimension === 'nether' ? 116 : MAX_Y - 1;
  const endY = currentDimension === 'nether' ? 32 : MIN_Y + 2;
  for (let y = startY; y >= endY; y--) {
    const id = getBlock(x, y, z);
    if (id === B.WATER || id === B.LAVA) return null;
    if (!isSolid(id)) continue;
    if (id === B.LEAVES || id === B.BIRCH_LEAVES || id === B.SPRUCE_LEAVES || id === B.CHERRY_LEAVES ||
        id === B.LOG || id === B.BIRCH_LOG || id === B.SPRUCE_LOG || id === B.CHERRY_LOG || id === B.GLASS || id === B.CACTUS) return null;
    if (!isPassableFlora(getBlock(x, y + 1, z)) || !isPassableFlora(getBlock(x, y + 2, z))) return null;
    return y + 1;
  }
  return null;
}

function trySpawnSpecificMob(typeName, minDist = 10, maxDist = 30) {
  if (!player) return false;
  const def = MOB_TYPES[typeName];
  if (!def) return false;

  const angle = Math.random() * Math.PI * 2;
  const distance = minDist + Math.random() * Math.max(0.1, maxDist - minDist);
  const x = Math.floor(player.pos.x + Math.cos(angle) * distance);
  const z = Math.floor(player.pos.z + Math.sin(angle) * distance);

  const cx = Math.floor(x / CHUNK_SIZE);
  const cz = Math.floor(z / CHUNK_SIZE);
  const chunk = chunks.get(cx + ',' + cz);
  if (!chunk || !chunk.built) return false;

  const y = findSurfaceSpawn(x, z);
  if (y === null) return false;
  /* Враждебные мобы не появляются ближе 24 блоков и дальше 128 блоков по сферической дистанции */
  const dist3D = Math.hypot((x + 0.5) - player.pos.x, y - player.pos.y, (z + 0.5) - player.pos.z);
  if (def.hostile && (dist3D < 24 || dist3D > 128)) return false;
  if (!def.hostile && Math.abs(y - player.pos.y) > 26) return false;

  const pos = new THREE.Vector3(x + 0.5, y, z + 0.5);
  if (collidesMobAt(pos, def.width, def.height)) return false;

  spawnMob(typeName, pos);
  /* Овцы спавнятся естественными стадами по 2–3 особи (как в оригинальном Minecraft) */
  if (typeName === 'sheep') {
    const extras = 1 + ((Math.random() * 2) | 0);
    for (let k = 0; k < extras; k++) {
      const fx = x + (((Math.random() * 7) | 0) - 3);
      const fz = z + (((Math.random() * 7) | 0) - 3);
      const fy = findSurfaceSpawn(fx, fz);
      if (fy !== null) {
        const fp = new THREE.Vector3(fx + 0.5, fy, fz + 0.5);
        if (!collidesMobAt(fp, def.width, def.height)) spawnMob('sheep', fp);
      }
    }
  }
  return true;
}

function trySpawnMob(hostile, minDist = 10, maxDist = 30) {
  const types = hostile ? HOSTILE_MOB_TYPES : PASSIVE_MOB_TYPES;
  return trySpawnSpecificMob(types[(Math.random() * types.length) | 0], minDist, maxDist);
}

function updateMobSpawning(dt) {
  if (!player || dead) return;
  mobSpawnTimer += dt;
  if (mobSpawnTimer < 2.5) return;
  mobSpawnTimer = 0;

  let passiveCount = 0;
  let hostileCount = 0;
  for (const mob of mobs) {
    if (mob.hostile) hostileCount++;
    else passiveCount++;
  }

  if (currentDimension === 'nether') {
    if (!peacefulMode && hostileCount < MOB_HOSTILE_CAP) {
      const maxR = Math.min(128, Math.max(32, renderDistance * CHUNK_SIZE));
      for (let i = 0; i < 4; i++) {
        const typeName = NETHER_MOB_TYPES[(Math.random() * NETHER_MOB_TYPES.length) | 0];
        if (trySpawnSpecificMob(typeName, 24, maxR)) break;
      }
    }
    return;
  }

  if (passiveCount < MOB_PASSIVE_CAP) {
    for (let i = 0; i < 3; i++) if (trySpawnMob(false)) break;
  }

  /* Враждебные мобы спавнятся в сферической области 24..128 блоков от игрока */
  if (!peacefulMode && sunElevation() < 0.05 && hostileCount < MOB_HOSTILE_CAP) {
    const maxR = Math.min(128, Math.max(32, renderDistance * CHUNK_SIZE));
    for (let i = 0; i < 5; i++) if (trySpawnMob(true, 24, maxR)) break;
  }
}

function moveMobAxis(mob, axis, amount) {
  if (!amount) return false;
  const steps = Math.max(1, Math.ceil(Math.abs(amount) / 0.2));
  const inc = amount / steps;

  for (let i = 0; i < steps; i++) {
    mob.pos[axis] += inc;
    if (collidesMobAt(mob.pos, mob.width, mob.height)) {
      mob.pos[axis] -= inc;
      if (axis === 'y') {
        if (inc < 0) mob.onGround = true;
        mob.vel.y = 0;
      } else {
        mob.vel[axis] = 0;
      }
      return true;
    }
  }
  return false;
}

function angleLerp(from, to, t) {
  let delta = ((to - from + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return from + delta * t;
}

function isSkyExposed(pos, height) {
  const x = Math.floor(pos.x);
  const z = Math.floor(pos.z);
  for (let y = Math.floor(pos.y + height + 0.05); y <= MAX_Y; y++) {
    if (isSolid(getBlock(x, y, z))) return false;
  }
  return true;
}

function mobCanSeePlayer(mob) {
  if (!player) return false;
  const eye = new THREE.Vector3(mob.pos.x, mob.pos.y + mob.height * 0.7, mob.pos.z);
  const delta = new THREE.Vector3(player.pos.x - eye.x, player.pos.y + 1.0 - eye.y, player.pos.z - eye.z);
  const length = delta.length();
  if (length < 0.01) return true;
  delta.multiplyScalar(1 / length);
  const hit = raycastVoxel(eye, delta, length, true);
  return !hit || hit.distance >= length - 0.3;
}

function markDirtyChunk(dirty, wx, wz, lightSpread = false) {
  const cx = Math.floor(wx / CHUNK_SIZE);
  const cz = Math.floor(wz / CHUNK_SIZE);
  if (lightSpread) {
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) dirty.add((cx + dx) + ',' + (cz + dz));
    }
    return;
  }
  dirty.add(cx + ',' + cz);
  const lx = wx - cx * CHUNK_SIZE;
  const lz = wz - cz * CHUNK_SIZE;
  if (lx === 0) dirty.add((cx - 1) + ',' + cz);
  if (lx === CHUNK_SIZE - 1) dirty.add((cx + 1) + ',' + cz);
  if (lz === 0) dirty.add(cx + ',' + (cz - 1));
  if (lz === CHUNK_SIZE - 1) dirty.add(cx + ',' + (cz + 1));
}

function detonateExplosion(originPos, radius = 2.8, maxDamage = 12, ignoreMob = null) {
  const cx = Math.floor(originPos.x);
  const cy = Math.floor(originPos.y + 0.5);
  const cz = Math.floor(originPos.z);

  const blastRange = radius * 2.1;
  if (player) {
    const distanceToPlayer = Math.hypot(
      player.pos.x - originPos.x,
      player.pos.y - originPos.y,
      player.pos.z - originPos.z
    );
    if (distanceToPlayer < blastRange) {
      const damage = Math.max(2, Math.round((1 - distanceToPlayer / blastRange) * maxDamage));
      if (damagePlayer(damage)) {
        const horiz = Math.hypot(player.pos.x - originPos.x, player.pos.z - originPos.z) || 1;
        player.vel.x += (player.pos.x - originPos.x) / horiz * 9;
        player.vel.z += (player.pos.z - originPos.z) / horiz * 9;
        player.vel.y = Math.max(player.vel.y, 5.5);
      }
    }
  }

  const dirty = new Set();
  const chainTnts = [];
  const r = Math.ceil(radius);

  for (let dx = -r; dx <= r; dx++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dz = -r; dz <= r; dz++) {
        if (dx * dx + dy * dy + dz * dz > radius * radius) continue;
        const x = cx + dx;
        const y = cy + dy;
        const z = cz + dz;
        if (y <= MIN_Y || y > MAX_Y) continue;
        const id = getBlock(x, y, z);
        if (id === B.AIR || id === B.WATER || (BLOCKS[id] && BLOCKS[id].blastResistant)) continue;
        const hadLight = LIGHT_LEVEL[id] > 0;
        if (setBlock(x, y, z, B.AIR, true, false)) {
          markDirtyChunk(dirty, x, z, hadLight);
          if (id === B.TNT) chainTnts.push([x, y, z]);
        }
      }
    }
  }

  for (const other of mobs) {
    if (other === ignoreMob || !other.alive) continue;
    const d = other.pos.distanceTo(originPos);
    if (d < blastRange) {
      damageMob(other, Math.max(2, Math.round((1 - d / blastRange) * (maxDamage + 2))), originPos);
    }
  }

  for (const key of dirty) {
    const [cx2, cz2] = key.split(',').map(Number);
    const chunk = chunks.get(key);
    if (chunk && chunk.built) buildChunkMesh(cx2, cz2);
  }

  for (const [tx, ty, tz] of chainTnts) {
    igniteTnt(tx, ty, tz, 0.55 + Math.random() * 0.65, originPos);
  }

  spawnColoredParticles(originPos.x, originPos.y + 0.6, originPos.z, 0xff8a30, 22, 1.3, 9);
  spawnColoredParticles(originPos.x, originPos.y + 0.5, originPos.z, 0x555555, 14, 1.2, 5.5);
  playSound('explosion');
}

function explodeMob(mob) {
  detonateExplosion(new THREE.Vector3(mob.pos.x, mob.pos.y + 0.2, mob.pos.z), 2.7, 12, mob);
  mob.alive = false;
  mob.group.visible = false;
}

const tntFlashMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
let tntBlockGeometry = null;

function igniteTnt(bx, by, bz, fuse = 3.0, blastFrom = null) {
  setBlock(bx, by, bz, B.AIR);

  if (!tntBlockGeometry && atlasTexture) {
    const builder = new MeshBuilder();
    for (let f = 0; f < 6; f++) {
      const face = FACES[f];
      builder.addFace(-0.5, -0.5, -0.5, face, getTile(B.TNT, face.kind, face.dir), null, null);
    }
    tntBlockGeometry = builder.toGeometry();
  }

  const normalMat = new THREE.MeshBasicMaterial({ map: atlasTexture, vertexColors: true });
  const mesh = new THREE.Mesh(tntBlockGeometry || mobBoxGeometry, normalMat);
  const pos = new THREE.Vector3(bx + 0.5, by + 0.02, bz + 0.5);
  mesh.position.set(pos.x, pos.y + 0.49, pos.z);
  scene.add(mesh);

  const vel = new THREE.Vector3((Math.random() - 0.5) * 1.8, 4.3, (Math.random() - 0.5) * 1.8);
  if (blastFrom) {
    const push = new THREE.Vector3().subVectors(pos, blastFrom);
    const len = push.length() || 1;
    vel.addScaledVector(push, 5.5 / len);
    vel.y = Math.max(3.5, vel.y);
  }

  primedTnts.push({ mesh, normalMat, pos, vel, fuse, maxFuse: fuse });
  playSound('hiss');
}

function moveTntAxis(tnt, axis, amount) {
  if (!amount) return;
  const steps = Math.max(1, Math.ceil(Math.abs(amount) / 0.2));
  const inc = amount / steps;
  for (let i = 0; i < steps; i++) {
    tnt.pos[axis] += inc;
    if (collidesAABB(tnt.pos.x - 0.48, tnt.pos.y, tnt.pos.z - 0.48, tnt.pos.x + 0.48, tnt.pos.y + 0.96, tnt.pos.z + 0.48)) {
      tnt.pos[axis] -= inc;
      if (axis === 'y' && inc < 0) {
        tnt.vel.x *= 0.72;
        tnt.vel.z *= 0.72;
      }
      tnt.vel[axis] = 0;
      return;
    }
  }
}

function updatePrimedTnts(dt) {
  for (let i = primedTnts.length - 1; i >= 0; i--) {
    const tnt = primedTnts[i];
    tnt.fuse -= dt;
    tnt.vel.y -= 22 * dt;
    moveTntAxis(tnt, 'y', tnt.vel.y * dt);
    moveTntAxis(tnt, 'x', tnt.vel.x * dt);
    moveTntAxis(tnt, 'z', tnt.vel.z * dt);

    const flash = Math.floor(tnt.fuse * 7.5) % 2 === 0;
    tnt.mesh.material = flash ? tntFlashMaterial : tnt.normalMat;
    if (!flash && tnt.normalMat) tnt.normalMat.color.setScalar(dayLightUniform.value);

    const swell = tnt.fuse < 0.45 ? 1 + (0.45 - tnt.fuse) * 0.35 : 0.98;
    tnt.mesh.scale.setScalar(swell);
    tnt.mesh.position.set(tnt.pos.x, tnt.pos.y + 0.49 * swell, tnt.pos.z);

    if (Math.random() < dt * 10) {
      spawnColoredParticles(tnt.pos.x, tnt.pos.y + 1.02, tnt.pos.z, 0xdddddd, 1, 0.15, 1.2);
    }

    if (tnt.fuse <= 0) {
      scene.remove(tnt.mesh);
      tnt.normalMat.dispose();
      primedTnts.splice(i, 1);
      detonateExplosion(tnt.pos, 3.6, 16, null);
    }
  }
}

function setMobHurtTint(mob, hurt) {
  for (const entry of mob.meshes) {
    entry.mesh.material = hurt ? mobHurtMaterial : entry.material;
  }
}

function spawnArrow(origin, target) {
  const dir = new THREE.Vector3().subVectors(target, origin);
  const dist = dir.length() || 1;
  dir.multiplyScalar(1 / dist);
  dir.y += Math.min(0.28, dist * 0.015);
  dir.normalize();

  const mesh = new THREE.Mesh(arrowGeometry, arrowMaterial);
  mesh.position.copy(origin);
  mesh.lookAt(origin.clone().add(dir));
  scene.add(mesh);

  arrows.push({
    mesh,
    pos: origin.clone(),
    vel: dir.multiplyScalar(18),
    life: 4.5,
  });
  playSound('bow');
}

function updateArrows(dt) {
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i];
    a.life -= dt;
    if (a.life <= 0) {
      scene.remove(a.mesh);
      arrows.splice(i, 1);
      continue;
    }

    a.vel.y -= 9.5 * dt;
    a.pos.addScaledVector(a.vel, dt);
    a.mesh.position.copy(a.pos);
    a.mesh.lookAt(a.pos.x + a.vel.x, a.pos.y + a.vel.y, a.pos.z + a.vel.z);

    if (isSolid(getBlock(Math.floor(a.pos.x), Math.floor(a.pos.y), Math.floor(a.pos.z)))) {
      spawnColoredParticles(a.pos.x, a.pos.y, a.pos.z, 0xd8c89c, 4, 0.2, 2);
      scene.remove(a.mesh);
      arrows.splice(i, 1);
      continue;
    }

    if (player && !dead && !player.flying) {
      const p = player.pos;
      if (
        a.pos.x > p.x - P_HALF && a.pos.x < p.x + P_HALF &&
        a.pos.y > p.y && a.pos.y < p.y + P_HEIGHT &&
        a.pos.z > p.z - P_HALF && a.pos.z < p.z + P_HALF
      ) {
        if (damagePlayer(3)) {
          const horiz = Math.hypot(a.vel.x, a.vel.z) || 1;
          player.vel.x += (a.vel.x / horiz) * 3.5;
          player.vel.z += (a.vel.z / horiz) * 3.5;
        }
        scene.remove(a.mesh);
        arrows.splice(i, 1);
      }
    }
  }
}

function tryTeleportMob(mob, minDist = 4, maxDist = 10) {
  for (let attempt = 0; attempt < 12; attempt++) {
    const ang = Math.random() * Math.PI * 2;
    const dist = minDist + Math.random() * (maxDist - minDist);
    const x = Math.floor(mob.pos.x + Math.cos(ang) * dist);
    const z = Math.floor(mob.pos.z + Math.sin(ang) * dist);
    const y = findSurfaceSpawn(x, z);
    if (y === null || Math.abs(y - mob.pos.y) > 8) continue;
    const target = new THREE.Vector3(x + 0.5, y, z + 0.5);
    if (collidesMobAt(target, mob.width, mob.height)) continue;
    spawnColoredParticles(mob.pos.x, mob.pos.y + mob.height * 0.5, mob.pos.z, 0xb833ff, 14, 0.7, 3.5);
    mob.pos.copy(target);
    mob.vel.set(0, 0, 0);
    mob.group.position.copy(mob.pos);
    spawnColoredParticles(mob.pos.x, mob.pos.y + mob.height * 0.5, mob.pos.z, 0xb833ff, 14, 0.7, 3.5);
    playSound('enderTeleport');
    mob.teleportCooldown = 2.6;
    return true;
  }
  return false;
}

function spawnMobDeathDrops(mob) {
  if (!mob || typeof spawnDroppedItem !== 'function') return;
  const x = mob.pos.x;
  const y = mob.pos.y + 0.45;
  const z = mob.pos.z;
  if (mob.type === 'cow') {
    spawnDroppedItem(I.RAW_BEEF, 1 + ((Math.random() * 3) | 0), x, y, z);
    if (Math.random() < 0.75) spawnDroppedItem(I.LEATHER, 1 + ((Math.random() * 2) | 0), x, y, z);
  } else if (mob.type === 'wolf') {
    spawnDroppedItem(I.LEATHER, 1, x, y, z);
  } else if (mob.type === 'sheep') {
    spawnDroppedItem(I.RAW_MUTTON, 1 + ((Math.random() * 2) | 0), x, y, z);
    spawnDroppedItem(B.WOOL_RED, 1, x, y, z);
  } else if (mob.type === 'pig') {
    spawnDroppedItem(I.RAW_PORKCHOP, 1 + ((Math.random() * 3) | 0), x, y, z);
  } else if (mob.type === 'chicken') {
    spawnDroppedItem(I.RAW_CHICKEN, 1, x, y, z);
  } else if (mob.type === 'slime') {
    const sz = mob.slimeSize || 3;
    if (sz > 1) {
      const count = 2 + ((Math.random() * 2) | 0);
      for (let k = 0; k < count; k++) {
        const ang = (k / count) * Math.PI * 2 + Math.random() * 0.8;
        const childPos = new THREE.Vector3(x + Math.cos(ang) * 0.55, mob.pos.y + 0.25, z + Math.sin(ang) * 0.55);
        const child = spawnMob('slime', childPos, { slimeSize: sz - 1 });
        if (child) {
          child.vel.set(Math.cos(ang) * 2.4, 3.6, Math.sin(ang) * 2.4);
        }
      }
    }
  } else if (mob.type === 'iron_golem') {
    spawnDroppedItem(I.IRON_INGOT, 3 + ((Math.random() * 2) | 0), x, y, z);
    spawnDroppedItem(B.POPPY, 1, x, y, z);
  } else if (mob.type === 'zombie' || mob.type === 'skeleton') {
    if (Math.random() < 0.5) spawnDroppedItem(I.COAL, 1, x, y, z);
  } else if (mob.type === 'spider') {
    spawnDroppedItem(B.COBWEB, 1, x, y, z);
  } else if (mob.type === 'orange_protogen') {
    spawnDroppedItem(I.FOX_STONE, 1 + (Math.random() < 0.45 ? 1 : 0), x, y, z);
  } else if (mob.type === 'giant_sweetie_fox') {
    if (typeof spawnedFoxStructures !== 'undefined') {
      spawnedFoxStructures.add('sweetie_boss');
      spawnedFoxStructures.add('sweetie_boss_defeated');
    }
    spawnDroppedItem(B.SWEETIE_CORE, 1, x, y + 0.5, z);
    spawnDroppedItem(I.FOX_STONE, 4, x, y, z);
    spawnDroppedItem(B.GOLD_FOX_STATUE, 2, x, y, z);
    if (currentDimension === 'sweetie_fox' && typeof spawnSweetieReturnPortal === 'function') {
      spawnSweetieReturnPortal(Math.floor(x), Math.floor(mob.pos.y), Math.floor(z));
    }
    if (typeof saveGame === 'function') saveGame();
  } else if (mob.type === 'blaze') {
    spawnDroppedItem(I.BLAZE_ROD, 1 + (Math.random() < 0.45 ? 1 : 0), x, y, z);
  } else if (mob.type === 'zombified_piglin') {
    spawnDroppedItem(I.GOLD_INGOT, 1, x, y, z);
  } else if (mob.type === 'villager') {
    if (Math.random() < 0.5) spawnDroppedItem(I.EMERALD, 1, x, y, z);
  }
}

function damageMob(mob, amount, sourcePos) {
  if (!mob || !mob.alive || mob.dying) return;
  mob.health -= amount;
  mob.hurtTimer = 0.28;
  mob.provokedByPlayer = true;
  if (mob.type === 'iron_golem') {
    mob.provoked = true;
  }
  setMobHurtTint(mob, true);
  if (mob.def.neutralUntilProvoked) {
    const wasCalm = !mob.provoked;
    mob.provoked = true;
    if (mob.def.protogen) {
      setProtogenAngryFace(mob);
      if (wasCalm) playSound('protogenAngry');
    }
    if (mob.def.isBoss) {
      setBossAngryFace(mob);
      if (wasCalm) {
        playSound('bossRoar');
        showToast('Гигантская Свити Фокс в ярости! Бой начался!');
      }
    }
  }

  if (sourcePos) {
    const dx = mob.pos.x - sourcePos.x;
    const dz = mob.pos.z - sourcePos.z;
    const len = Math.hypot(dx, dz) || 1;
    mob.vel.x += dx / len * 4.5;
    mob.vel.z += dz / len * 4.5;
    mob.vel.y = Math.max(mob.vel.y, 3.4);
  }

  /* Мирные мобы в панике разбегаются в разные стороны */
  if (!mob.hostile) {
    mob.fleeTimer = 5.0;
    mob.fleeChangeTimer = 0;
    mob.fleeAngle = Math.random() * Math.PI * 2;
  }
  spawnColoredParticles(mob.pos.x, mob.pos.y + mob.height * 0.6, mob.pos.z, mob.def.color, 6, 0.45, 2.5);

  if (mob.health <= 0) {
    mob.health = 0;
    mob.dying = true;
    mob.deathTimer = 0.65;
    mob.hurtTimer = 0.65;
    setMobHurtTint(mob, true);
    if (typeof playMobSound === 'function') playMobSound(mob.type, 'death');
    else playSound('mobDeath');
    scheduleSave();
  } else {
    if (typeof playMobSound === 'function') playMobSound(mob.type, 'hit');
    else playSound('mobHit');
    if (mob.def.teleports && mob.teleportCooldown <= 0 && Math.random() < 0.45) {
      tryTeleportMob(mob, 3.5, 8.5);
    }
  }
}

function attackMob(mob) {
  if (!mob || !mob.alive || mob.dying) return;
  const heldDef = ITEMS.get(hotbar[slot]);
  const dmg = (heldDef && heldDef.damage) ? heldDef.damage : 1;
  damageMob(mob, dmg, player.pos);
  if (heldDef && heldDef.kind === 'tool') damageHeldTool(heldDef.toolType === 'sword' ? 1 : 2);
}

function updateMob(mob, dt, dx, dz, dy, distXZ) {
  const def = mob.def;
  mob.attackCooldown = Math.max(0, mob.attackCooldown - dt);
  mob.fleeTimer = Math.max(0, mob.fleeTimer - dt);
  mob.teleportCooldown = Math.max(0, mob.teleportCooldown - dt);
  mob.leapCooldown = Math.max(0, mob.leapCooldown - dt);
  if (mob.hurtTimer > 0) {
    mob.hurtTimer -= dt;
    mob.group.rotation.z = Math.sin(clamp(mob.hurtTimer / 0.28, 0, 1) * Math.PI) * 0.24 * mob.deathDir;
    if (mob.hurtTimer <= 0) {
      setMobHurtTint(mob, false);
      mob.group.rotation.z = 0;
    }
  }

  /* Фоновые голоса мобов поблизости */
  mob.soundTimer -= dt;
  if (mob.soundTimer <= 0) {
    mob.soundTimer = 7 + Math.random() * 14;
    if (distXZ < 16 && Math.abs(dy) < 10) playMobAmbient(mob.type);
  }

  /* Особые атаки босса — Гигантской Свити Фокс с полноценной 3D-анимацией каждого удара */
  if (def.isBoss && mob.provoked && !dead && !isCreative() && distXZ < 30) {
    if (mob.bossAction && mob.bossActionTimer > 0) {
      mob.bossActionTimer = Math.max(0, mob.bossActionTimer - dt);
      const dur = mob.bossActionDur || 1.0;
      const p = clamp(1 - mob.bossActionTimer / dur, 0, 1);

      if (mob.bossAction === 'stomp') {
        /* Замах ногой вверх -> мощный удар ногой о землю с круговой ударной волной */
        if (!mob.bossActionHitDone && p >= 0.54) {
          mob.bossActionHitDone = true;
          playSound('bossStomp');
          playSound('latexAttack');
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * Math.PI * 2;
            spawnColoredParticles(
              mob.pos.x + Math.cos(a) * 2.2,
              mob.pos.y + 0.35,
              mob.pos.z + Math.sin(a) * 2.2,
              k % 2 === 0 ? 0xff7b1c : 0xffd05c,
              3, 0.7, 5.2
            );
          }
          if (distXZ < 7.5 && damagePlayer(5)) {
            const len = distXZ || 1;
            player.vel.x += (dx / len) * 7.5;
            player.vel.z += (dz / len) * 7.5;
            player.vel.y = Math.max(player.vel.y, 6.8);
          }
        }
      } else if (mob.bossAction === 'throw') {
        /* Фаза 1: схватить игрока обеими руками и поднять вверх -> Фаза 2: швырнуть вперёд */
        const fwdX = -Math.sin(mob.yaw);
        const fwdZ = -Math.cos(mob.yaw);
        if (p < 0.56) {
          if (mob.bossGrabActive && !player.flying) {
            const lift = p / 0.56;
            const holdDist = 2.55;
            const holdX = mob.pos.x + fwdX * holdDist;
            const holdY = mob.pos.y + 2.0 + lift * 3.4;
            const holdZ = mob.pos.z + fwdZ * holdDist;
            if (!collidesAABB(holdX - P_HALF, holdY, holdZ - P_HALF, holdX + P_HALF, holdY + P_HEIGHT, holdZ + P_HALF)) {
              player.pos.set(holdX, holdY, holdZ);
              player.vel.set(0, 0, 0);
            }
          }
        } else if (!mob.bossActionHitDone) {
          mob.bossActionHitDone = true;
          mob.bossGrabActive = false;
          playSound('bossRoar');
          playSound('latexStretch');
          spawnColoredParticles(player.pos.x, player.pos.y + 1.0, player.pos.z, 0xff9ec4, 18, 0.9, 4.2);
          if (distXZ < 8.5 && damagePlayer(4)) {
            player.vel.x = fwdX * 13.5;
            player.vel.z = fwdZ * 13.5;
            player.vel.y = 11.5;
          }
        }
      } else if (mob.bossAction === 'chomp') {
        /* Наклон гигантского корпуса вперёд и резкий укус */
        if (!mob.bossActionHitDone && p >= 0.52) {
          mob.bossActionHitDone = true;
          playSound('bossChomp');
          playSound('latexAttack');
          const fwdX = -Math.sin(mob.yaw);
          const fwdZ = -Math.cos(mob.yaw);
          spawnColoredParticles(mob.pos.x + fwdX * 3.0, mob.pos.y + 2.2, mob.pos.z + fwdZ * 3.0, 0xe83b48, 20, 0.9, 3.8);
          if (distXZ < 6.4 && damagePlayer(6)) {
            const len = distXZ || 1;
            player.vel.x += (dx / len) * 5.2;
            player.vel.z += (dz / len) * 5.2;
            player.vel.y = Math.max(player.vel.y, 4.4);
          }
        }
      } else if (mob.bossAction === 'summon') {
        /* Подъём рук к небу, вихрь оранжевых частиц и материализация 2 протогенов */
        if (Math.random() < dt * 16) {
          const ang = p * Math.PI * 8 + Math.random() * 0.5;
          spawnColoredParticles(mob.pos.x + Math.cos(ang) * 3.2, mob.pos.y + 1.2 + p * 3.5, mob.pos.z + Math.sin(ang) * 3.2, 0xff8c24, 2, 0.35, 2.2);
        }
        if (!mob.bossActionHitDone && p >= 0.60) {
          mob.bossActionHitDone = true;
          const activeProtos = mobs.filter((m) => m.alive && m.type === 'orange_protogen').length;
          if (activeProtos < 5) {
            for (const [ox, oz] of [[-3.5, 0], [3.5, 0]]) {
              const pPos = new THREE.Vector3(mob.pos.x + ox, mob.pos.y + 0.5, mob.pos.z + oz);
              const pr = spawnMob('orange_protogen', pPos);
              if (pr) {
                pr.provoked = true;
                setProtogenAngryFace(pr);
                spawnColoredParticles(pPos.x, pPos.y + 1.0, pPos.z, 0xff7b1c, 16, 0.8, 3.4);
              }
            }
            playSound('protogenAngry');
          }
        }
      }

      if (mob.bossActionTimer <= 0) {
        mob.bossAction = null;
        mob.bossGrabActive = false;
      }
    } else {
      mob.bossAttackTimer -= dt;
      if (mob.bossAttackTimer <= 0) {
        mob.bossAttackTimer = 2.6 + Math.random() * 1.5;
        const roll = Math.random();
        if (roll < 0.28 && distXZ < 8.0) {
          mob.bossAction = 'stomp';
          mob.bossActionDur = 1.05;
          mob.bossActionTimer = 1.05;
          mob.bossActionHitDone = false;
          mob.bossStompFoot = (mob.bossStompFoot + 1) & 1;
        } else if (roll < 0.55 && distXZ < 7.2) {
          mob.bossAction = 'throw';
          mob.bossActionDur = 1.05;
          mob.bossActionTimer = 1.05;
          mob.bossActionHitDone = false;
          mob.bossGrabActive = distXZ < 6.8;
        } else if (roll < 0.80 && distXZ < 6.5) {
          mob.bossAction = 'chomp';
          mob.bossActionDur = 0.95;
          mob.bossActionTimer = 0.95;
          mob.bossActionHitDone = false;
        } else {
          mob.bossAction = 'summon';
          mob.bossActionDur = 1.10;
          mob.bossActionTimer = 1.10;
          mob.bossActionHitDone = false;
        }
      }
    }
  } else if (def.isBoss && mob.bossAction) {
    mob.bossAction = null;
    mob.bossActionTimer = 0;
    mob.bossGrabActive = false;
  }

  /* Искры и дым вокруг Ифрита */
  if (def.hovers && Math.random() < dt * 4.5 && distXZ < 22) {
    spawnColoredParticles(mob.pos.x, mob.pos.y + 0.9 + Math.random() * 0.7, mob.pos.z, Math.random() < 0.5 ? 0xff7b14 : 0x3b3532, 1, 0.5, 1.2);
  }

  /* Мягкие искорки вокруг Свити Фокс */
  if (def.sparkles && Math.random() < dt * 1.4 && distXZ < 18) {
    const col = Math.random() < 0.5 ? 0xff8c42 : 0xff9ec4;
    spawnColoredParticles(mob.pos.x, mob.pos.y + 1.1 + Math.random() * 0.5, mob.pos.z, col, 1, 0.45, 0.6);
  }

  /* Частицы и взгляд на Эндермена */
  if (def.teleports) {
    if (Math.random() < dt * 2.2) {
      spawnColoredParticles(mob.pos.x, mob.pos.y + 1.2 + Math.random(), mob.pos.z, 0xb833ff, 1, 0.6, 0.7);
    }
    if (!mob.provoked && !dead && !isCreative() && !player.flying && distXZ < 24) {
      const toHead = new THREE.Vector3(
        mob.pos.x - camera.position.x,
        mob.pos.y + 2.25 - camera.position.y,
        mob.pos.z - camera.position.z
      ).normalize();
      if (toHead.dot(viewDirection()) > 0.985 && mobCanSeePlayer(mob)) {
        mob.stareTimer += dt;
        if (mob.stareTimer > 0.32) {
          mob.provoked = true;
          playSound('enderScream');
        }
      } else {
        mob.stareTimer = Math.max(0, mob.stareTimer - dt * 2);
      }
    }
  }

  mob.wanderTimer -= dt;
  if (mob.wanderTimer <= 0) {
    mob.wanderTimer = 2 + Math.random() * 4;
    mob.wanderAngle = Math.random() * Math.PI * 2;
    mob.wanderMove = Math.random() < 0.65;
  }

  let dirX = 0;
  let dirZ = 0;
  let speed = 0;
  const spiderDayCalm = mob.type === 'spider' && !mob.provokedByPlayer && typeof sunElevation === 'function' && sunElevation() > 0.05;
  const golemAggro = mob.type === 'iron_golem' && mob.provokedByPlayer && !dead && !isCreative() && !player.flying && distXZ < 26;
  const canAggro = ((mob.hostile && mob.provoked && !spiderDayCalm) || golemAggro) && !dead && !isCreative() && !player.flying && distXZ < 26;

  /* Железный голем ищет и атакует ближайших враждебных мобов */
  let guardianTarget = null;
  if (def.guardian) {
    let bestD = 16;
    for (const other of mobs) {
      if (!other.alive || !other.hostile) continue;
      const d = Math.hypot(other.pos.x - mob.pos.x, other.pos.z - mob.pos.z);
      if (d < bestD) {
        bestD = d;
        guardianTarget = other;
      }
    }
  }

  /* Житель убегает от ближайшего зомби */
  let fleeThreat = null;
  if (def.villager) {
    let bestD = 9;
    for (const other of mobs) {
      if (!other.alive || other.type !== 'zombie') continue;
      const d = Math.hypot(other.pos.x - mob.pos.x, other.pos.z - mob.pos.z);
      if (d < bestD) {
        bestD = d;
        fleeThreat = other;
      }
    }
  }

  if (fleeThreat) {
    const fdx = mob.pos.x - fleeThreat.pos.x;
    const fdz = mob.pos.z - fleeThreat.pos.z;
    const flen = Math.hypot(fdx, fdz) || 1;
    dirX = fdx / flen;
    dirZ = fdz / flen;
    speed = def.speed * 1.35;
  } else if (guardianTarget) {
    const gdx = guardianTarget.pos.x - mob.pos.x;
    const gdz = guardianTarget.pos.z - mob.pos.z;
    const gdist = Math.hypot(gdx, gdz) || 1;
    dirX = gdx / gdist;
    dirZ = gdz / gdist;
    speed = def.speed * 1.15;
    if (gdist < 2.2 && mob.attackCooldown <= 0) {
      damageMob(guardianTarget, def.damage, mob.pos);
      guardianTarget.vel.y = Math.max(guardianTarget.vel.y, 7.2);
      mob.attackCooldown = 1.1;
    }
  } else if (mob.fleeTimer > 0) {
    /* Панический бег мирного моба в разные стороны при получении урона */
    mob.fleeChangeTimer -= dt;
    if (mob.fleeChangeTimer <= 0) {
      mob.fleeChangeTimer = 0.55 + Math.random() * 0.75;
      const away = Math.atan2(-dz, -dx);
      mob.fleeAngle = away + (Math.random() - 0.5) * 2.4;
    }
    dirX = Math.cos(mob.fleeAngle);
    dirZ = Math.sin(mob.fleeAngle);
    speed = def.speed * 1.55;
  } else if (canAggro) {
    if (!(def.ranged && distXZ < 7 && mobCanSeePlayer(mob))) {
      const len = distXZ || 1;
      dirX = dx / len;
      dirZ = dz / len;
      speed = (def.isBoss && mob.provoked) ? def.speed * 1.75 : def.speed;
      if (def.isBoss && mob.bossAction) {
        if (mob.bossAction === 'stomp' || mob.bossAction === 'summon') speed *= 0.25;
        else if (mob.bossAction === 'chomp') speed *= 1.15;
        else if (mob.bossAction === 'throw') speed *= 0.4;
      }
    }
  } else if (def.isCompanion) {
    /* Компаньон Свити Фокс: катание на голове с управлением, игривый режим «Разозлись»,
       пробуждение с грустными лицами, следование за игроком и анимации отношений */
    if (ridingCompanion === mob && player && !dead) {
      if (keys && (keys['ShiftLeft'] || keys['ShiftRight'])) {
        dismountCompanionHead();
      } else {
        if (mob.companionMountTimer > 0) mob.companionMountTimer = Math.max(0, mob.companionMountTimer - dt);
        if (mob.companionRideAttackTimer > 0) mob.companionRideAttackTimer = Math.max(0, mob.companionRideAttackTimer - dt);
        if (mob.companionRideJumpCooldown > 0) mob.companionRideJumpCooldown = Math.max(0, mob.companionRideJumpCooldown - dt);
        if (mob.companionRideBreakCooldown > 0) mob.companionRideBreakCooldown = Math.max(0, mob.companionRideBreakCooldown - dt);
        if (mob.companionAttackFaceTimer > 0) {
          mob.companionAttackFaceTimer = Math.max(0, mob.companionAttackFaceTimer - dt);
          setCompanionFace(mob, 'angry');
          if (mob.companionAttackFaceTimer <= 0) setCompanionFace(mob, 'happy');
        }
        /* Управление Свити Фокс с клавиатуры игрока (WASD + мощный прыжок на Пробел, в том числе из воды!) */
        const fwdX = -Math.sin(player.yaw);
        const fwdZ = -Math.cos(player.yaw);
        const rgtX = Math.cos(player.yaw);
        const rgtZ = -Math.sin(player.yaw);
        let wx = 0, wz = 0;
        if (keys['KeyW']) { wx += fwdX; wz += fwdZ; }
        if (keys['KeyS']) { wx -= fwdX; wz -= fwdZ; }
        if (keys['KeyD']) { wx += rgtX; wz += rgtZ; }
        if (keys['KeyA']) { wx -= rgtX; wz -= rgtZ; }
        const wLen = Math.hypot(wx, wz);
        if (wLen > 0.01) {
          dirX = wx / wLen;
          dirZ = wz / wLen;
          speed = clamp(5.8 + mob.companionScale * 0.58, 6.4, 12.0);
          if (mob.companionRideBreakCooldown <= 0) {
            const cleared = breakBlocksInFrontOfCompanion(mob, 0.9, true);
            mob.companionRideBreakCooldown = cleared > 0 ? 0.24 : 0.14;
          }
        }
        const ridingInWater =
          getBlock(Math.floor(mob.pos.x), Math.floor(mob.pos.y + 0.3), Math.floor(mob.pos.z)) === B.WATER ||
          getBlock(Math.floor(mob.pos.x), Math.floor(mob.pos.y + 1.2), Math.floor(mob.pos.z)) === B.WATER;
        if (keys['Space'] && (mob.onGround || ridingInWater) && mob.companionRideJumpCooldown <= 0) {
          mob.vel.y = clamp(18.5 + mob.companionScale * 1.1, 20.0, 30.0);
          mob.onGround = false;
          mob.companionRideJumpCooldown = 0.35;
          spawnColoredParticles(mob.pos.x, mob.pos.y + 0.3, mob.pos.z, ridingInWater ? 0x6ec6ff : 0xffb84d, 16, mob.width * 0.9, 4.2);
          playSound('bossStomp');
          if (mob.companionLatex) playSound('latexStretch');
        }
      }
    } else if (mob.companionPlayAngry && player && !dead) {
      /* Режим «Разозлись»: сначала смеётся, затем делает злое лицо и игриво отнимает 1–2 сердца */
      if (mob.companionLaughTimer > 0) {
        mob.companionLaughTimer = Math.max(0, mob.companionLaughTimer - dt);
        setCompanionFace(mob, Math.sin(mob.companionLaughTimer * 9) > 0 ? 'smug' : 'happy');
        if (mob.companionLaughTimer <= 0) {
          setCompanionFace(mob, 'angry');
          playSound('bossRoar');
        }
      } else {
        setCompanionFace(mob, 'angry');
        if (mob.companionPlayAttack && mob.companionPlayAttackTimer > 0) {
          mob.companionPlayAttackTimer = Math.max(0, mob.companionPlayAttackTimer - dt);
          const dur = mob.companionPlayAttackDur || 1.0;
          const p = clamp(1 - mob.companionPlayAttackTimer / dur, 0, 1);
          const applyPlayDamage = (hpLoss) => {
            if (!isCreative() && player.health > 2) {
              player.health = Math.max(2, player.health - hpLoss);
              damageFlashTimer = 0.28;
              if (typeof renderHearts === 'function') renderHearts();
              playSound('hurt');
            }
          };
          if (mob.companionPlayAttack === 'play_stomp' && !mob.companionPlayAttackDone && p >= 0.52) {
            mob.companionPlayAttackDone = true;
            playSound('bossStomp');
            breakBlocksInFrontOfCompanion(mob, 0.75);
            spawnColoredParticles(mob.pos.x, mob.pos.y + 0.4, mob.pos.z, 0xff7b1c, 16, mob.width * 1.1, 3.8);
            if (distXZ < Math.max(7.0, mob.width * 1.8)) {
              applyPlayDamage(2); // 1 сердце
              const len = distXZ || 1;
              player.vel.x += (dx / len) * 5.2;
              player.vel.z += (dz / len) * 5.2;
              player.vel.y = Math.max(player.vel.y, 5.5);
              showSweetieDialogue('«Бу! Не зевай~»', { mood: 'angry', action: 'игриво топнула рядом' });
            }
          } else if (mob.companionPlayAttack === 'play_toss' && !mob.companionPlayAttackDone && p >= 0.54) {
            mob.companionPlayAttackDone = true;
            playSound('bossRoar');
            breakBlocksInFrontOfCompanion(mob, 0.75);
            spawnColoredParticles(player.pos.x, player.pos.y + 1.0, player.pos.z, 0xff9ec4, 14, 0.8, 3.2);
            if (distXZ < Math.max(7.2, mob.width * 1.8)) {
              applyPlayDamage(3); // 1.5 сердца
              const fwdX = -Math.sin(mob.yaw);
              const fwdZ = -Math.cos(mob.yaw);
              player.vel.x = fwdX * 7.5;
              player.vel.z = fwdZ * 7.5;
              player.vel.y = 8.2;
              showSweetieDialogue('«Ловись, маленький лисик!»', { mood: 'smug', action: 'подбросила вас в воздух' });
            }
          } else if (mob.companionPlayAttack === 'play_nip' && !mob.companionPlayAttackDone && p >= 0.52) {
            mob.companionPlayAttackDone = true;
            playSound('bossChomp');
            breakBlocksInFrontOfCompanion(mob, 0.75);
            spawnColoredParticles(player.pos.x, player.pos.y + 1.2, player.pos.z, 0xe83b48, 14, 0.8, 2.8);
            if (distXZ < Math.max(6.8, mob.width * 1.7)) {
              applyPlayDamage(4); // 2 сердца
              const len = distXZ || 1;
              player.vel.x += (dx / len) * 3.8;
              player.vel.z += (dz / len) * 3.8;
              player.vel.y = Math.max(player.vel.y, 3.8);
              showSweetieDialogue('«Ам! Не бойся, я любя~»', { mood: 'angry', action: 'игриво прикусила вас' });
            }
          }
          if (mob.companionPlayAttackTimer <= 0) mob.companionPlayAttack = null;
        } else {
          if (distXZ > Math.max(3.4, mob.width * 1.3)) {
            const len = distXZ || 1;
            dirX = dx / len;
            dirZ = dz / len;
            speed = def.speed * clamp(1.1 + mob.companionScale * 0.28, 1.3, 3.6);
          }
          mob.companionPlayAttackCooldown -= dt;
          if (mob.companionPlayAttackCooldown <= 0 && distXZ < Math.max(7.5, mob.width * 2.0)) {
            mob.companionPlayAttackCooldown = 2.8 + Math.random() * 1.5;
            const picks = ['play_stomp', 'play_toss', 'play_nip'];
            mob.companionPlayAttack = picks[(Math.random() * picks.length) | 0];
            mob.companionPlayAttackDur = 0.95;
            mob.companionPlayAttackTimer = 0.95;
            mob.companionPlayAttackDone = false;
          }
        }
      }
    } else if (mob.companionAwakeTimer > 0) {
      mob.companionAwakeTimer = Math.max(0, mob.companionAwakeTimer - dt);
      const tA = 7.5 - mob.companionAwakeTimer;
      setCompanionFace(mob, Math.sin(tA * 5.2) > -0.25 ? 'sad' : 'normal');
      if (mob.companionAwakeStage === 0) {
        mob.companionAwakeStage = 1;
        showSweetieDialogue('«...Что? Я... такая маленькая?! После всего, что я пыталась сделать...»', { mood: 'sad', duration: 3600 });
      } else if (mob.companionAwakeStage === 1 && mob.companionAwakeTimer <= 3.6) {
        mob.companionAwakeStage = 2;
        showSweetieDialogue('«Ты победил меня... Ладно, я принимаю свою участь. Я стану твоим компаньоном.»', { mood: 'sad', duration: 4200 });
      }
      if (mob.companionAwakeTimer <= 0) setCompanionFace(mob, 'normal');
    } else if (mob.companionEvent && mob.companionEventTimer > 0) {
      mob.companionEventTimer = Math.max(0, mob.companionEventTimer - dt);
      const dur = mob.companionEventDur || 3.0;
      const p = clamp(1 - mob.companionEventTimer / dur, 0, 1);
      const dismount = !!(keys && (keys['Space'] || keys['ShiftLeft'] || keys['ShiftRight']));

      if (mob.companionEvent === 'carry_ride') {
        if (dismount) {
          mob.companionEventTimer = 0;
        } else {
          dirX = Math.cos(mob.companionRideAngle);
          dirZ = Math.sin(mob.companionRideAngle);
          speed = def.speed * clamp(0.75 + mob.companionScale * 0.25, 1.0, 2.6);
        }
      } else if (mob.companionEvent === 'gentle_hold_pat') {
        if (dismount) {
          mob.companionEventTimer = 0;
        } else if (!mob.companionEventDone && p >= 0.42) {
          mob.companionEventDone = true;
          if (mob.companionPatChance) {
            spawnColoredParticles(player.pos.x, player.pos.y + 1.9, player.pos.z, 0xff9ec4, 16, 0.8, 2.2);
            showSweetieDialogue('«Мой маленький лисик~»', { mood: 'happy', action: 'гладит вас по головке' });
          } else {
            spawnColoredParticles(player.pos.x, player.pos.y + 1.6, player.pos.z, 0xffd080, 12, 0.7, 2.0);
            showSweetieDialogue('«Какой же ты крохотный~»', { mood: 'happy', action: 'тепло улыбается' });
          }
        }
      } else if (mob.companionEvent === 'accidental_step') {
        if (!mob.companionEventDone && p >= 0.34) {
          mob.companionEventDone = true;
          playSound('bossStomp');
          breakBlocksInFrontOfCompanion(mob, 0.55);
          if (!isCreative() && distXZ < Math.max(4.5, mob.width * 1.4)) {
            player.health = Math.max(2, player.health - 2);
          }
          setCompanionFace(mob, 'sad');
          player.health = Math.min(20, player.health + 8);
          if (typeof renderHearts === 'function') renderHearts();
          spawnColoredParticles(player.pos.x, player.pos.y + 1.0, player.pos.z, 0x55e682, 22, 1.1, 3.0);
          showSweetieDialogue('«Ой!! Прости, я случайно наступила! Не поранился? Сейчас вылечу...»', { mood: 'sad', duration: 4200 });
        }
      }

      if (mob.companionEventTimer <= 0) {
        mob.companionEvent = null;
        setCompanionFace(mob, 'normal');
      }
    } else {
      /* Автономная атака враждебных мобов (даже без игрока верхом — с разрушением блоков!),
         следование за игроком, эмоции и случайное развешивание картин по миру */
      if (mob.companionRideAttackTimer > 0) mob.companionRideAttackTimer = Math.max(0, mob.companionRideAttackTimer - dt);
      if (mob.companionAttackFaceTimer > 0) {
        mob.companionAttackFaceTimer = Math.max(0, mob.companionAttackFaceTimer - dt);
        setCompanionFace(mob, 'angry');
        if (mob.companionAttackFaceTimer <= 0) setCompanionFace(mob, 'normal');
      }

      let compHostileTarget = null;
      let bestHostileD = 16;
      for (const other of mobs) {
        if (!other || !other.alive || other.dying || other === mob) continue;
        if (!other.hostile || !other.provoked || other.type === 'giant_sweetie_fox') continue;
        const d = Math.hypot(other.pos.x - mob.pos.x, other.pos.z - mob.pos.z);
        if (d < bestHostileD) {
          bestHostileD = d;
          compHostileTarget = other;
        }
      }

      if (compHostileTarget) {
        const hdx = compHostileTarget.pos.x - mob.pos.x;
        const hdz = compHostileTarget.pos.z - mob.pos.z;
        const hLen = Math.hypot(hdx, hdz) || 1;
        dirX = hdx / hLen;
        dirZ = hdz / hLen;
        speed = def.speed * clamp(1.1 + mob.companionScale * 0.25, 1.3, 3.4);
        const strikeReach = Math.max(3.6, mob.width * 1.45 + 1.4);
        if (hLen <= strikeReach && mob.companionRideAttackTimer <= 0) {
          mob.yaw = Math.atan2(-hdx, -hdz);
          mob.group.rotation.y = mob.yaw;
          triggerCompanionRideAttack(mob);
        }
      } else {
        const followDist = Math.max(3.0, mob.width * 2.1);
        if (distXZ > 36 && player) {
          const tx = player.pos.x + 2.5;
          const tz = player.pos.z + 2.5;
          mob.pos.set(tx, player.pos.y, tz);
          mob.vel.set(0, 0, 0);
          mob.group.position.copy(mob.pos);
        } else if (distXZ > followDist) {
          const len = distXZ || 1;
          dirX = dx / len;
          dirZ = dz / len;
          speed = def.speed * clamp(0.85 + mob.companionScale * 0.22, 1.0, 2.8);
        }
        mob.companionEventCooldown -= dt;
        if (mob.companionEventCooldown <= 0 && !dead && distXZ < Math.max(7.5, mob.width * 2.6)) {
          triggerCompanionEvent(mob);
        }
        mob.companionPaintTimer -= dt;
        if (mob.companionPaintTimer <= 0) {
          mob.companionPaintTimer = 24 + Math.random() * 20;
          if (Math.random() < 0.25) tryCompanionPlacePainting(mob);
        }
      }
    }
  } else if (mob.wanderMove) {
    dirX = Math.cos(mob.wanderAngle);
    dirZ = Math.sin(mob.wanderAngle);
    speed = def.speed * 0.45;
  }

  if (distXZ < 0.85 && mob.fleeTimer <= 0 && ridingCompanion !== mob) {
    dirX = 0;
    dirZ = 0;
    speed = 0;
  }

  const inWater = getBlock(Math.floor(mob.pos.x), Math.floor(mob.pos.y + 0.3), Math.floor(mob.pos.z)) === B.WATER;
  if (inWater) {
    speed *= (ridingCompanion === mob) ? 0.88 : 0.6;
    if (def.teleports && mob.teleportCooldown <= 0) {
      damageMob(mob, 1);
      if (!mob.alive) return;
      tryTeleportMob(mob, 5, 12);
    }
  }

  const blend = Math.min(1, (mob.onGround ? 9 : 3) * dt);
  mob.vel.x += (dirX * speed - mob.vel.x) * blend;
  mob.vel.z += (dirZ * speed - mob.vel.z) * blend;

  if (inWater && !(ridingCompanion === mob && mob.vel.y > 2.0)) {
    mob.vel.y += (1.3 - mob.vel.y) * Math.min(1, 4 * dt);
  } else {
    mob.vel.y -= 24 * dt;
    mob.vel.y = Math.max(-30, mob.vel.y);
  }

  /* Прыжки слизня и паука */
  if (def.hops && mob.onGround && (Math.abs(dirX) + Math.abs(dirZ) > 0.01) && mob.leapCooldown <= 0) {
    mob.vel.y = 5.4;
    mob.vel.x += dirX * 2.2;
    mob.vel.z += dirZ * 2.2;
    mob.leapCooldown = 0.95;
    if (distXZ < 14) playMobAmbient('slime');
  }
  if (def.leaps && canAggro && mob.onGround && distXZ > 2.2 && distXZ < 6.4 && mob.leapCooldown <= 0 && mobCanSeePlayer(mob)) {
    mob.vel.y = 6.2;
    mob.vel.x += dirX * 4.8;
    mob.vel.z += dirZ * 4.8;
    mob.leapCooldown = 2.5;
  }

  const moving = Math.abs(dirX) + Math.abs(dirZ) > 0.01;
  if (mob.onGround && moving) {
    const ahead = new THREE.Vector3(mob.pos.x + dirX * 0.45, mob.pos.y, mob.pos.z + dirZ * 0.45);
    const stepUp = new THREE.Vector3(ahead.x, mob.pos.y + 1.05, ahead.z);
    if (collidesMobAt(ahead, mob.width, mob.height) && !collidesMobAt(stepUp, mob.width, mob.height)) {
      mob.vel.y = 7.6;
    } else if (Math.random() < 0.008) {
      mob.vel.y = 5.5;
    }
  }

  const wasOnGround = mob.onGround;
  if (def.isCompanion && !wasOnGround) {
    mob.companionWasInAir = true;
    if (mob.pos.y > mob.companionAirPeakY) mob.companionAirPeakY = mob.pos.y;
  }

  mob.onGround = false;
  moveMobAxis(mob, 'y', mob.vel.y * dt);
  moveMobAxis(mob, 'x', mob.vel.x * dt);
  moveMobAxis(mob, 'z', mob.vel.z * dt);
  mob.group.position.copy(mob.pos);

  /* При приземлении после прыжка компаньон Свити Фокс с небольшим шансом оставляет яму под собой */
  if (def.isCompanion && mob.onGround) {
    if (mob.companionWasInAir) {
      const fallDist = mob.companionAirPeakY - mob.pos.y;
      mob.companionWasInAir = false;
      mob.companionAirPeakY = mob.pos.y;
      const craterChance = clamp(0.22 + (mob.companionLevel || 1) * 0.018, 0.22, 0.40);
      if (fallDist >= 1.8 && Math.random() < craterChance) {
        createCompanionLandingCrater(mob);
      }
      if (fallDist >= 1.4 && mob.companionLatex) playSound('latexAttack');
    } else {
      mob.companionAirPeakY = mob.pos.y;
    }
  }

  const horizontalSpeed = Math.hypot(mob.vel.x, mob.vel.z);
  if (horizontalSpeed > 0.1) {
    const targetYaw = Math.atan2(-mob.vel.x, -mob.vel.z);
    mob.yaw = angleLerp(mob.yaw, targetYaw, Math.min(1, 9 * dt));
  } else if (canAggro && def.ranged) {
    const targetYaw = Math.atan2(-dx, -dz);
    mob.yaw = angleLerp(mob.yaw, targetYaw, Math.min(1, 8 * dt));
  }
  mob.group.rotation.y = mob.yaw;

  mob.walkPhase += horizontalSpeed * dt * 7;
  const swing = Math.min(0.7, horizontalSpeed * 0.35);
  for (const leg of mob.legs) {
    leg.pivot.rotation.x = Math.sin(mob.walkPhase + leg.phase) * swing;
  }
  for (const sleg of mob.spiderLegs) {
    sleg.pivot.rotation.y = sleg.yawBase + Math.sin(mob.walkPhase * 1.45 + sleg.phase) * swing * 0.6;
  }
  for (const arm of mob.arms) {
    const base = arm.raised ? Math.PI / 2 : 0;
    arm.pivot.rotation.x = base + Math.sin(mob.walkPhase + arm.phase) * (arm.raised ? 0.1 : swing);
    arm.pivot.rotation.z = 0;
  }

  /* Наложение 3D-анимаций атак Гигантской Свити Фокс поверх походки */
  if (def.isBoss) {
    if (mob.bossAction && mob.bossActionTimer > 0) {
      const targetYaw = Math.atan2(-dx, -dz);
      mob.yaw = angleLerp(mob.yaw, targetYaw, Math.min(1, 10 * dt));
      mob.group.rotation.y = mob.yaw;

      const dur = mob.bossActionDur || 1.0;
      const p = clamp(1 - mob.bossActionTimer / dur, 0, 1);
      const leg0 = mob.legs[0], leg1 = mob.legs[1];
      const arm0 = mob.arms[0], arm1 = mob.arms[1];

      if (mob.bossAction === 'stomp') {
        const stompLeg = mob.bossStompFoot === 0 ? leg0 : leg1;
        const plantLeg = mob.bossStompFoot === 0 ? leg1 : leg0;
        let lift = 0;
        if (p < 0.46) lift = Math.sin((p / 0.46) * (Math.PI / 2));
        else if (p < 0.56) lift = 1 - ((p - 0.46) / 0.10) * 1.12;
        else lift = -0.12 * (1 - (p - 0.56) / 0.44);
        if (stompLeg) stompLeg.pivot.rotation.x = lift * 1.35;
        if (plantLeg) plantLeg.pivot.rotation.x = -Math.max(0, lift) * 0.20;
        mob.group.rotation.x = -lift * 0.16;
        mob.group.position.y = mob.pos.y + Math.max(0, lift) * 0.30;
        if (arm0) { arm0.pivot.rotation.x = 0.45 * Math.max(0, lift); arm0.pivot.rotation.z = -0.45 * Math.max(0, lift); }
        if (arm1) { arm1.pivot.rotation.x = 0.45 * Math.max(0, lift); arm1.pivot.rotation.z = 0.45 * Math.max(0, lift); }
      } else if (mob.bossAction === 'throw') {
        let armX = 0, armZ = 0, bodyX = 0;
        if (p < 0.56) {
          const t = p / 0.56;
          armX = 1.25 + t * 1.15;
          armZ = 0.24 * Math.sin(t * Math.PI);
          bodyX = 0.22 - t * 0.34;
        } else {
          const t = (p - 0.56) / 0.44;
          armX = 2.40 * (1 - t) + 0.35 * Math.sin(t * Math.PI);
          bodyX = -0.12 + Math.sin(t * Math.PI) * 0.35;
        }
        if (arm0) { arm0.pivot.rotation.x = armX; arm0.pivot.rotation.z = armZ; }
        if (arm1) { arm1.pivot.rotation.x = armX; arm1.pivot.rotation.z = -armZ; }
        mob.group.rotation.x = bodyX;
      } else if (mob.bossAction === 'chomp') {
        let bend = 0;
        if (p < 0.45) bend = Math.sin((p / 0.45) * (Math.PI / 2)) * 0.65;
        else if (p < 0.58) bend = 0.65 + Math.sin(((p - 0.45) / 0.13) * Math.PI) * 0.26;
        else bend = 0.65 * (1 - (p - 0.58) / 0.42);
        mob.group.rotation.x = bend;
        mob.group.position.y = mob.pos.y - bend * 0.55;
        if (arm0) { arm0.pivot.rotation.x = -bend * 0.55; arm0.pivot.rotation.z = -bend * 0.85; }
        if (arm1) { arm1.pivot.rotation.x = -bend * 0.55; arm1.pivot.rotation.z = bend * 0.85; }
      } else if (mob.bossAction === 'summon') {
        const rise = p < 0.60 ? Math.sin((p / 0.60) * (Math.PI / 2)) : 1 - (p - 0.60) / 0.40;
        const pulse = Math.sin(p * Math.PI * 6) * 0.12;
        if (arm0) { arm0.pivot.rotation.x = rise * 2.65 + pulse; arm0.pivot.rotation.z = -rise * 0.42; }
        if (arm1) { arm1.pivot.rotation.x = rise * 2.65 - pulse; arm1.pivot.rotation.z = rise * 0.42; }
        mob.group.rotation.x = -rise * 0.18;
        mob.group.position.y = mob.pos.y + rise * 0.55;
      }
    } else if (mob.companionRideAttackTimer > 0) {
      /* Автономная 3D-анимация атаки без игрока верхом */
      const aP = clamp(1 - mob.companionRideAttackTimer / 0.55, 0, 1);
      const slam = aP < 0.4 ? (aP / 0.4) : (1 - (aP - 0.4) / 0.6);
      mob.group.rotation.x = slam * 0.32;
      if (arm0) { arm0.pivot.rotation.x = 2.4 - aP * 1.9; arm0.pivot.rotation.z = -0.25 * slam; }
      if (arm1) { arm1.pivot.rotation.x = 2.4 - aP * 1.9; arm1.pivot.rotation.z = 0.25 * slam; }
    } else {
      mob.group.rotation.x = 0;
    }
  }

  /* Характерные звуки трения, натяжения и скрипа латекса при всех анимациях Свити Фокс (компаньон в латексе и Босс) */
  if ((def.isCompanion && mob.companionLatex) || def.isBoss) {
    mob.companionLatexSoundTimer = Math.max(0, (mob.companionLatexSoundTimer || 0) - dt);
    const inAttackAnim = mob.companionRideAttackTimer > 0 || (mob.companionPlayAttack && mob.companionPlayAttackTimer > 0) || (def.isBoss && mob.bossAction && mob.bossActionTimer > 0);
    const inEventAnim = !!(mob.companionEvent && mob.companionEventTimer > 0);
    const isWalking = horizontalSpeed > 0.45 && mob.onGround;
    if ((inAttackAnim || inEventAnim || isWalking) && mob.companionLatexSoundTimer <= 0 && distXZ < 28) {
      if (inAttackAnim) {
        mob.companionLatexSoundTimer = 0.42 + Math.random() * 0.25;
        playSound('latexAttack');
      } else if (inEventAnim) {
        mob.companionLatexSoundTimer = 0.65 + Math.random() * 0.40;
        playSound(mob.companionEvent === 'gentle_hold_pat' ? 'latexPat' : 'latexStretch');
      } else {
        mob.companionLatexSoundTimer = 0.40 + Math.random() * 0.28;
        playSound(Math.random() < 0.72 ? 'latexStep' : 'latexStretch');
      }
    }
  }

  /* 3D-анимации компаньона Свити Фокс (катание на голове, «Разозлись», пробуждение, отношения) */
  if (def.isCompanion) {
    const arm0 = mob.arms[0], arm1 = mob.arms[1];
    const leg0 = mob.legs[0], leg1 = mob.legs[1];
    if (ridingCompanion === mob && player && !dead) {
      /* Если игрок не движется — Свити Фокс поворачивается туда же, куда смотрит игрок */
      if (horizontalSpeed <= 0.1) {
        mob.yaw = angleLerp(mob.yaw, player.yaw, Math.min(1, 8 * dt));
        mob.group.rotation.y = mob.yaw;
      }
      if (mob.companionMountTimer > 0) {
        const mP = clamp(1 - mob.companionMountTimer / 0.55, 0, 1);
        if (arm0) { arm0.pivot.rotation.x = 1.2 + mP * 1.35; arm0.pivot.rotation.z = 0.25; }
        if (arm1) { arm1.pivot.rotation.x = 1.2 + mP * 1.35; arm1.pivot.rotation.z = -0.25; }
        const fwdX = -Math.sin(mob.yaw);
        const fwdZ = -Math.cos(mob.yaw);
        player.pos.set(
          mob.pos.x + fwdX * (1 - mP) * mob.width * 0.9,
          mob.pos.y + (mob.height + 0.08) * mP + 0.4 * (1 - mP),
          mob.pos.z + fwdZ * (1 - mP) * mob.width * 0.9
        );
      } else {
        player.pos.set(mob.pos.x, mob.pos.y + mob.height + 0.08, mob.pos.z);
      }
      player.vel.set(0, 0, 0);
      player.onGround = mob.onGround;
      player.fallStartY = null;

      if (mob.companionRideAttackTimer > 0) {
        const aP = clamp(1 - mob.companionRideAttackTimer / 0.55, 0, 1);
        const slam = aP < 0.4 ? (aP / 0.4) : (1 - (aP - 0.4) / 0.6);
        mob.group.rotation.x = slam * 0.32;
        if (arm0) { arm0.pivot.rotation.x = 2.4 - aP * 1.9; arm0.pivot.rotation.z = -0.25 * slam; }
        if (arm1) { arm1.pivot.rotation.x = 2.4 - aP * 1.9; arm1.pivot.rotation.z = 0.25 * slam; }
      } else {
        mob.group.rotation.x = 0;
      }
    } else if (mob.companionPlayAngry) {
      const targetYaw = Math.atan2(-dx, -dz);
      mob.yaw = angleLerp(mob.yaw, targetYaw, Math.min(1, 9 * dt));
      mob.group.rotation.y = mob.yaw;
      if (mob.companionLaughTimer > 0) {
        const tL = mob.companionLaughTimer;
        mob.group.rotation.x = -0.08 + Math.sin(tL * 14) * 0.06;
        mob.group.position.y = mob.pos.y + Math.abs(Math.sin(tL * 12)) * 0.14 * mob.companionScale;
        if (arm0) { arm0.pivot.rotation.x = 1.45; arm0.pivot.rotation.z = 0.35; }
        if (arm1) { arm1.pivot.rotation.x = 0.35; arm1.pivot.rotation.z = 0.35; }
      } else if (mob.companionPlayAttack && mob.companionPlayAttackTimer > 0) {
        const dur = mob.companionPlayAttackDur || 0.95;
        const p = clamp(1 - mob.companionPlayAttackTimer / dur, 0, 1);
        if (mob.companionPlayAttack === 'play_stomp') {
          const lift = p < 0.5 ? Math.sin((p / 0.5) * (Math.PI / 2)) : Math.max(0, 1 - (p - 0.5) / 0.2);
          if (leg0) leg0.pivot.rotation.x = lift * 1.15;
          mob.group.rotation.x = -lift * 0.12;
        } else if (mob.companionPlayAttack === 'play_toss') {
          const swingUp = p < 0.55 ? (p / 0.55) * 2.1 : 2.1 * (1 - (p - 0.55) / 0.45);
          if (arm0) { arm0.pivot.rotation.x = swingUp; arm0.pivot.rotation.z = 0.2; }
          if (arm1) { arm1.pivot.rotation.x = swingUp; arm1.pivot.rotation.z = -0.2; }
        } else if (mob.companionPlayAttack === 'play_nip') {
          const bend = Math.sin(p * Math.PI) * 0.65;
          mob.group.rotation.x = bend;
          if (arm0) { arm0.pivot.rotation.x = -bend * 0.4; arm0.pivot.rotation.z = -bend * 0.7; }
          if (arm1) { arm1.pivot.rotation.x = -bend * 0.4; arm1.pivot.rotation.z = bend * 0.7; }
        }
      } else {
        mob.group.rotation.x = 0;
      }
    } else if (mob.companionAwakeTimer > 0) {
      const targetYaw = Math.atan2(-dx, -dz);
      mob.yaw = angleLerp(mob.yaw, targetYaw, Math.min(1, 8 * dt));
      mob.group.rotation.y = mob.yaw;
      mob.group.rotation.x = 0.14;
      if (arm0) { arm0.pivot.rotation.x = 0.55; arm0.pivot.rotation.z = 0.22; }
      if (arm1) { arm1.pivot.rotation.x = 0.55; arm1.pivot.rotation.z = -0.22; }
    } else if (mob.companionEvent && mob.companionEventTimer > 0) {
      const dur = mob.companionEventDur || 3.0;
      const p = clamp(1 - mob.companionEventTimer / dur, 0, 1);

      if (mob.companionEvent === 'tease') {
        const targetYaw = Math.atan2(-dx, -dz);
        mob.yaw = angleLerp(mob.yaw, targetYaw, Math.min(1, 9 * dt));
        mob.group.rotation.y = mob.yaw;
        mob.group.rotation.x = Math.sin(p * Math.PI * 4) * 0.08;
        mob.group.position.y = mob.pos.y + Math.abs(Math.sin(p * Math.PI * 4)) * 0.22 * mob.companionScale;
        if (arm0) { arm0.pivot.rotation.x = 0.25; arm0.pivot.rotation.z = -0.42; }
        if (arm1) { arm1.pivot.rotation.x = 1.65 + Math.sin(p * Math.PI * 10) * 0.28; arm1.pivot.rotation.z = 0.25; }
      } else if (mob.companionEvent === 'wave_smile') {
        const targetYaw = Math.atan2(-dx, -dz);
        mob.yaw = angleLerp(mob.yaw, targetYaw, Math.min(1, 9 * dt));
        mob.group.rotation.y = mob.yaw;
        mob.group.rotation.x = 0;
        if (arm1) { arm1.pivot.rotation.x = 2.45; arm1.pivot.rotation.z = 0.35 + Math.sin(p * Math.PI * 10) * 0.30; }
      } else if (mob.companionEvent === 'gentle_hold_pat') {
        const targetYaw = Math.atan2(-dx, -dz);
        mob.yaw = angleLerp(mob.yaw, targetYaw, Math.min(1, 8 * dt));
        mob.group.rotation.y = mob.yaw;
        const lift = p < 0.2 ? (p / 0.2) : p > 0.85 ? ((1 - p) / 0.15) : 1;
        mob.group.rotation.x = 0.08 * lift;
        if (arm0) { arm0.pivot.rotation.x = 1.42 * lift; arm0.pivot.rotation.z = 0.22 * lift; }
        if (arm1) {
          if (mob.companionPatChance && p >= 0.35 && p <= 0.82) {
            arm1.pivot.rotation.x = 1.72 + Math.sin(p * Math.PI * 16) * 0.20;
            arm1.pivot.rotation.z = -0.26;
          } else {
            arm1.pivot.rotation.x = 1.38 * lift;
            arm1.pivot.rotation.z = -0.22 * lift;
          }
        }
        if (player && !dead && lift > 0.05) {
          const fwdX = -Math.sin(mob.yaw);
          const fwdZ = -Math.cos(mob.yaw);
          const holdDist = mob.width * 1.05 + 0.75;
          const holdY = mob.pos.y + (mob.height * 0.72) * lift + (1 - lift) * 0.2;
          player.pos.set(mob.pos.x + fwdX * holdDist, holdY, mob.pos.z + fwdZ * holdDist);
          player.vel.set(0, 0, 0);
          /* Плавно поворачиваем игрока лицом к улыбающейся Свити Фокс */
          const faceYaw = Math.atan2(fwdX, fwdZ);
          player.yaw = angleLerp(player.yaw, faceYaw, Math.min(1, 6 * dt));
        }
      } else if (mob.companionEvent === 'accidental_step') {
        const targetYaw = Math.atan2(-dx, -dz);
        mob.yaw = angleLerp(mob.yaw, targetYaw, Math.min(1, 8 * dt));
        mob.group.rotation.y = mob.yaw;
        if (p < 0.35) {
          const stepLift = Math.sin((p / 0.35) * Math.PI);
          if (leg0) leg0.pivot.rotation.x = stepLift * 0.95;
          mob.group.rotation.x = -stepLift * 0.10;
        } else {
          const apol = Math.sin(((p - 0.35) / 0.65) * Math.PI);
          mob.group.rotation.x = apol * 0.24;
          if (arm0) { arm0.pivot.rotation.x = 1.15 * apol; arm0.pivot.rotation.z = 0.34 * apol; }
          if (arm1) { arm1.pivot.rotation.x = 1.15 * apol; arm1.pivot.rotation.z = -0.34 * apol; }
        }
      } else if (mob.companionEvent === 'carry_ride') {
        mob.group.rotation.x = 0.04;
        if (player && !dead) {
          const fwdX = -Math.sin(mob.yaw);
          const fwdZ = -Math.cos(mob.yaw);
          const rightX = Math.cos(mob.yaw);
          const rightZ = -Math.sin(mob.yaw);
          if (mob.companionRideMode === 'chest') {
            const off = mob.width * 0.42 + 0.32;
            player.pos.set(mob.pos.x + fwdX * off, mob.pos.y + mob.height * 0.60, mob.pos.z + fwdZ * off);
            if (arm0) { arm0.pivot.rotation.x = 0.85; arm0.pivot.rotation.z = 0.25; }
            if (arm1) { arm1.pivot.rotation.x = 0.85; arm1.pivot.rotation.z = -0.25; }
          } else {
            const sideSign = mob.companionRideMode === 'shoulder_r' ? 1 : -1;
            const sideOff = sideSign * (mob.width * 0.48 + 0.18);
            player.pos.set(mob.pos.x + rightX * sideOff, mob.pos.y + mob.height * 0.72, mob.pos.z + rightZ * sideOff);
            const supportArm = sideSign > 0 ? arm1 : arm0;
            if (supportArm) { supportArm.pivot.rotation.x = 0.65; supportArm.pivot.rotation.z = -sideSign * 0.18; }
          }
          player.vel.set(0, 0, 0);
        }
      }
    } else if (mob.companionRideAttackTimer > 0) {
      /* Автономная 3D-анимация атаки без игрока верхом */
      const aP = clamp(1 - mob.companionRideAttackTimer / 0.55, 0, 1);
      const slam = aP < 0.4 ? (aP / 0.4) : (1 - (aP - 0.4) / 0.6);
      mob.group.rotation.x = slam * 0.32;
      if (arm0) { arm0.pivot.rotation.x = 2.4 - aP * 1.9; arm0.pivot.rotation.z = -0.25 * slam; }
      if (arm1) { arm1.pivot.rotation.x = 2.4 - aP * 1.9; arm1.pivot.rotation.z = 0.25 * slam; }
    } else {
      mob.group.rotation.x = 0;
    }
  }

  if (((mob.hostile && mob.provoked && !spiderDayCalm) || golemAggro) && !dead && !player.flying) {
    if (def.explodes) {
      if (distXZ < 2.8 && Math.abs(dy) < 2.2 && mobCanSeePlayer(mob)) {
        if (!mob.hissed) {
          mob.hissed = true;
          playSound('hiss');
        }
        mob.fuse -= dt;
        const pulse = 1 + Math.sin((mob.fuseMax - mob.fuse) * 22) * 0.07;
        mob.group.scale.setScalar(pulse);
        if (mob.fuse <= 0) {
          explodeMob(mob);
          return;
        }
      } else {
        mob.fuse = mob.fuseMax;
        mob.hissed = false;
        mob.group.scale.setScalar(1);
      }
    } else if (def.ranged) {
      if (distXZ < 15 && distXZ > 2.2 && Math.abs(dy) < 6 && mob.attackCooldown <= 0 && mobCanSeePlayer(mob)) {
        const origin = new THREE.Vector3(mob.pos.x, mob.pos.y + 1.45, mob.pos.z);
        const target = new THREE.Vector3(player.pos.x, player.pos.y + 1.15, player.pos.z);
        spawnArrow(origin, target);
        mob.attackCooldown = 2.2;
      } else if (distXZ <= 2.2 && Math.abs(dy) < 1.8 && mob.attackCooldown <= 0 && mobCanSeePlayer(mob)) {
        const atkDmg = mob.slimeDamage !== undefined ? mob.slimeDamage : def.damage;
        if (damagePlayer(atkDmg)) {
          if (typeof playMobSound === 'function') playMobSound(mob.type, 'attack');
          const len = distXZ || 1;
          player.vel.x += dx / len * 4;
          player.vel.z += dz / len * 4;
          player.vel.y = Math.max(player.vel.y, 2.2);
        }
        mob.attackCooldown = 1.4;
      }
    } else if (distXZ < (mob.type === 'iron_golem' ? 2.5 : 1.7) && Math.abs(dy) < 2.2 && mob.attackCooldown <= 0 && mobCanSeePlayer(mob)) {
      const atkDmg = mob.type === 'iron_golem' ? 8 : (mob.slimeDamage !== undefined ? mob.slimeDamage : def.damage);
      if (damagePlayer(atkDmg)) {
        if (typeof playMobSound === 'function') playMobSound(mob.type, 'attack');
        const len = distXZ || 1;
        player.vel.x += dx / len * (mob.type === 'iron_golem' ? 6.0 : 4.5);
        player.vel.z += dz / len * (mob.type === 'iron_golem' ? 6.0 : 4.5);
        player.vel.y = Math.max(player.vel.y, mob.type === 'iron_golem' ? 7.2 : 2.5);
      }
      mob.attackCooldown = 1.2;
    }
  } else if (def.explodes && mob.fuse < mob.fuseMax) {
    mob.fuse = mob.fuseMax;
    mob.hissed = false;
    mob.group.scale.setScalar(1);
  }

  if (def.burns) {
    mob.envTimer -= dt;
    if (mob.envTimer <= 0) {
      mob.envTimer = 0.6;
      mob.exposed = sunElevation() > 0.05 && isSkyExposed(mob.pos, mob.height);
    }
    if (mob.exposed) {
      if (!mob.fireMesh) {
        mob.fireMesh = createMobFireMesh(mob.width, mob.height);
        mob.group.add(mob.fireMesh);
      }
      mob.fireMesh.visible = true;
      mob.fireAnimTime = (mob.fireAnimTime || 0) + dt;
      const flick = Math.sin(mob.fireAnimTime * 22 + mob.pos.x);
      mob.fireMesh.scale.set(1 + flick * 0.07, 0.92 + Math.abs(Math.sin(mob.fireAnimTime * 17)) * 0.24, 1 - flick * 0.07);
      mob.fireMesh.rotation.y += dt * 1.4;
      if (Math.random() < dt * 9) {
        const col = Math.random() < 0.65 ? 0xff7a1a : (Math.random() < 0.6 ? 0xffe04a : 0x45454a);
        spawnColoredParticles(mob.pos.x, mob.pos.y + mob.height * (0.35 + Math.random() * 0.55), mob.pos.z, col, 1, 0.45, 1.8);
      }
      mob.burnTimer += dt;
      if (mob.burnTimer > 1) {
        mob.burnTimer = 0;
        spawnColoredParticles(mob.pos.x, mob.pos.y + mob.height * 0.8, mob.pos.z, 0xff7a1a, 4, 0.4, 2.2);
        damageMob(mob, 1);
        if (!mob.alive) return;
      }
    } else {
      if (mob.fireMesh) mob.fireMesh.visible = false;
      mob.burnTimer = 0;
    }
  }
}

let sharedMobFireMat = null;
function getMobFireMaterial() {
  if (sharedMobFireMat) return sharedMobFireMat;
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 16, 16);
  const cols = [
    [1, 10, 2, 6, '#e84118'], [3, 6, 3, 10, '#ff6b1a'], [6, 3, 4, 13, '#ff9f1a'],
    [10, 5, 3, 11, '#ff6b1a'], [13, 9, 2, 7, '#e84118'],
    [4, 9, 2, 7, '#ffd32a'], [6, 7, 4, 9, '#fff275'], [10, 10, 2, 6, '#ffd32a'],
    [7, 11, 2, 5, '#ffffff'],
  ];
  for (const [x, y, w, h, col] of cols) {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  sharedMobFireMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  return sharedMobFireMat;
}

function createMobFireMesh(w, h) {
  const g = new THREE.Group();
  const mat = getMobFireMaterial();
  const fw = Math.max(0.85, w * 1.45);
  const fh = Math.max(1.25, h * 0.85);
  const geom = new THREE.PlaneGeometry(fw, fh);
  const p1 = new THREE.Mesh(geom, mat);
  p1.position.y = fh * 0.48;
  p1.rotation.y = Math.PI * 0.25;
  const p2 = new THREE.Mesh(geom, mat);
  p2.position.y = fh * 0.48;
  p2.rotation.y = -Math.PI * 0.25;
  g.add(p1, p2);
  return g;
}

function updateMobs(dt) {
  if (!player) return;

  for (let i = mobs.length - 1; i >= 0; i--) {
    const mob = mobs[i];
    if (!mob.alive || (peacefulMode && mob.hostile)) {
      cleanupMobAt(i);
      continue;
    }

    /* Анимация смерти: моб краснеет, падает на бок, затем взрывается частицами дыма и выбрасывает дроп */
    if (mob.dying) {
      mob.deathTimer -= dt;
      const t = clamp(1 - mob.deathTimer / 0.65, 0, 1);
      const ease = t * t;
      mob.group.rotation.z = mob.deathDir * (Math.PI / 2) * ease;
      mob.vel.y = Math.max(-20, mob.vel.y - 24 * dt);
      moveMobAxis(mob, 'y', mob.vel.y * dt);
      mob.group.position.set(mob.pos.x, mob.pos.y + ease * 0.14, mob.pos.z);
      if (mob.deathTimer <= 0) {
        spawnColoredParticles(mob.pos.x, mob.pos.y + mob.height * 0.4, mob.pos.z, 0xeef3f7, 18, 0.9, 2.8);
        spawnMobDeathDrops(mob);
        mob.alive = false;
        if (currentMob === mob) currentMob = null;
        cleanupMobAt(i);
      }
      continue;
    }

    const dx = player.pos.x - mob.pos.x;
    const dz = player.pos.z - mob.pos.z;
    const dy = player.pos.y - mob.pos.y;
    const distXZ = Math.hypot(dx, dz);

    if (mob.pos.y < MIN_Y - 12) {
      if (mob.def && mob.def.isCompanion) {
        mob.pos.set(player.pos.x + 2.5, player.pos.y, player.pos.z + 2.5);
        mob.vel.set(0, 0, 0);
        mob.group.position.copy(mob.pos);
      } else {
        cleanupMobAt(i);
        continue;
      }
    }

    const dist3D = Math.hypot(dx, dy, dz);
    if (distXZ > 64 && mob.def && mob.def.isCompanion) {
      mob.pos.set(player.pos.x + 2.5, player.pos.y, player.pos.z + 2.5);
      mob.vel.set(0, 0, 0);
      mob.group.position.copy(mob.pos);
    } else if (dist3D > 128) {
      /* Враждебные мобы дальше 128 блоков деспавнятся (как в оригинальном Minecraft) */
      if (mob.hostile && !mob.persistent && !(mob.def && mob.def.isBoss)) {
        cleanupMobAt(i);
        continue;
      }
      if (distXZ > 144) continue;
    }

    /* Телепортация моба при заходе в портал Нижнего мира */
    if (mob.portalCooldown > 0) mob.portalCooldown = Math.max(0, mob.portalCooldown - dt);
    const mFoot = getBlock(Math.floor(mob.pos.x), Math.floor(mob.pos.y + 0.25), Math.floor(mob.pos.z));
    const mBody = getBlock(Math.floor(mob.pos.x), Math.floor(mob.pos.y + Math.min(1.0, mob.height * 0.6)), Math.floor(mob.pos.z));
    if ((mFoot === B.NETHER_PORTAL || mBody === B.NETHER_PORTAL) && mob.portalCooldown <= 0) {
      if (typeof teleportMobThroughPortal === 'function' && teleportMobThroughPortal(mob, i)) {
        continue;
      }
    }

    updateMob(mob, dt, dx, dz, dy, distXZ);

    if (!mob.alive) cleanupMobAt(i);
  }
}

function findMobUnderCrosshair(maxDist) {
  if (!camera || !player) return null;

  mobRay.origin.copy(camera.position);
  mobRay.direction.copy(viewDirection());

  let best = null;
  let bestDist = maxDist;

  for (const mob of mobs) {
    if (!mob.alive || mob.dying) continue;
    const half = mob.width / 2;
    mobBox.min.set(mob.pos.x - half, mob.pos.y, mob.pos.z - half);
    mobBox.max.set(mob.pos.x + half, mob.pos.y + mob.height, mob.pos.z + half);

    const hit = mobRay.intersectBox(mobBox, mobPoint);
    if (!hit) continue;
    const dist = camera.position.distanceTo(hit);
    if (dist < bestDist) {
      bestDist = dist;
      best = mob;
    }
  }

  return best ? { mob: best, distance: bestDist } : null;
}
