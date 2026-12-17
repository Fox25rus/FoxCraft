'use strict';

/* ============================================================
   CUBECRAFT — Глобальное состояние игры, инвентаря и сцен
   ============================================================ */

/* ------------------------------------------------------------------
   Глобальное состояние
   ------------------------------------------------------------------ */
let seed = null;
let noise = null;
let currentWorldId = null;
let currentWorldName = '';
let gameMode = 'survival'; // 'survival' | 'creative'
let playerSkin = 'steve';  // 'steve' | 'alex' | 'fox' | 'knight' | 'ender' | 'custom'
let cameraMode = 0;        // 0: 1-е лицо, 1: 3-е лицо сзади, 2: 3-е лицо спереди
let thirdPerson = false;
let lastWTap = 0;
let playerModel = null;
let worldsIndex = [];
let worldLoaded = false;
let menuOrbitAngle = 0;
const createOpts = { gameMode: 'survival', peacefulMode: false, worldTime: 0.16, villagesEnabled: true };
const lootedChests = new Set();
const chestInventories = new Map();
const furnaceStates = new Map();
const spawnerStates = new Map();
const blockFacings = new Map();
let activeChestKey = null;
let activeFurnaceKey = null;
let chatOpen = false;
const leafDecayQueue = new Set();
const cropPositions = new Set();
const farmlandJumps = new Map();
let worldTickTimer = 0;
let lmbAttackConsumed = false;
const eatingState = { active: false, timer: 0, dur: 0.96, biteTimer: 0, itemId: 0, slotIdx: -1 };
const sleepingState = { active: false, timer: 0, dur: 2.6, bedX: 0, bedY: 0, bedZ: 0, wakeX: 0, wakeY: 0, wakeZ: 0, startWorldTime: 0, advanceSpan: 0 };
const droppedItems = [];
const invSlots = new Array(36).fill(null);   // 0..8 hotbar, 9..35 backpack
const armorSlots = new Array(4).fill(null);  // 0 helmet, 1 chest, 2 legs, 3 boots
const craftSlots = new Array(9).fill(null);  // 2x2 (0..3) or 3x3 (0..8)
let cursorItem = null;
let craftingSize = 2;
const chunks = new Map();
const editsByDim = { overworld: new Map(), nether: new Map(), sweetie_fox: new Map() };
const savedMobsByDim = { overworld: [], nether: [], sweetie_fox: [] };
let edits = editsByDim.overworld;
let currentDimension = 'overworld'; // 'overworld' | 'nether' | 'sweetie_fox'
let portalTimer = 0;
let portalCooldown = 0;
let portalAnimTime = 0;
let portalTravelSoundPlayed = false;
let portalActiveType = null; // 'nether' | 'sweetie' | 'sweetie_return' | null
let lavaDamageTimer = 0;
const waterLevels = new Map();
const waterQueue = new Set();
const lavaLevels = new Map();
const lavaQueue = new Set();
let lavaTickTimer = 0;
let lavaAmbientTimer = 0;
const spawnedVillages = new Set();
const spawnedFortresses = new Set();
const spawnedFoxStructures = new Set();
const paintings = [];
const paintedStructures = new Set();
const placedPaintingsByDim = { overworld: [], nether: [], sweetie_fox: [] };
let waterTickTimer = 0;

let breakOverlayMesh = null;
const crackTextures = [];
const mining = { active: false, x: 0, y: 0, z: 0, id: 0, progress: 0, hitSoundTimer: 0, particleTimer: 0 };

const keys = Object.create(null);
const mouseDown = [false, false, false];

let player = null;
let spawnPoint = null;
const DEFAULT_HOTBAR = [B.GRASS, B.DIRT, B.STONE, B.SAND, B.LOG, B.LEAVES, B.PLANKS, B.GLASS, B.BRICK];
let hotbar = DEFAULT_HOTBAR.slice();
let slot = 0;

let scene = null;
let camera = null;
let renderer = null;
let canvas = null;
let highlight = null;
let stars = null;
let sunMesh = null;
let moonMesh = null;
let cloudGroup = null;
let handGroup = null;
let handMesh = null;
let handSwing = 0;
let handBobPhase = 0;

let atlasCanvas = null;
let atlasTexture = null;
let opaqueMaterial = null;
let cutoutMaterial = null;
let transparentMaterial = null;
let emissiveMaterial = null;
let emissiveCutoutMaterial = null;
let netherPortalTexture = null;
let sweetiePortalTexture = null;
let netherPortalMaterial = null;
let sweetiePortalMaterial = null;
let waterAnimCanvas = null;
let waterAnimCtx = null;
let waterTexture = null;
let waterMaterial = null;
let waterAnimTimer = 0;
const dayLightUniform = { value: 1.0 };
const warmTintUniform = { value: new THREE.Vector3(1.06, 0.92, 0.72) };

const skyColor = new THREE.Color(0x87c5ee);
let worldTime = 0.08;
let invCategory = 'all';
let invSearchQuery = '';

let playing = false;
let unlockedPlay = false;
let draggingLook = false;
let lastDragX = 0;
let lastDragY = 0;
let started = false;
let inventoryOpen = false;
let recipeBookOpen = false;
let companionWheelOpen = false;
let companionWheelTarget = null;
let ridingCompanion = null;
let dead = false;

const DIFFICULTY_PRESETS = {
  peaceful: { id: 'peaceful', name: 'Мирная', dmgMult: 0, hpMult: 1.0, regenRate: 2.8, bossCdMult: 1.4, peaceful: true, hardcore: false },
  easy:     { id: 'easy',     name: 'Лёгкая', dmgMult: 0.6, hpMult: 0.75, regenRate: 1.5, bossCdMult: 1.2, peaceful: false, hardcore: false },
  normal:   { id: 'normal',   name: 'Обычная', dmgMult: 1.0, hpMult: 1.0, regenRate: 1.0, bossCdMult: 1.0, peaceful: false, hardcore: false },
  hard:     { id: 'hard',     name: 'Сложная', dmgMult: 1.5, hpMult: 1.35, regenRate: 0.65, bossCdMult: 0.78, peaceful: false, hardcore: false },
  hardcore: { id: 'hardcore', name: 'Хардкор', dmgMult: 2.0, hpMult: 1.6, regenRate: 0.45, bossCdMult: 0.65, peaceful: false, hardcore: true },
};
let difficulty = 'normal';

function getDifficultyPreset() {
  return DIFFICULTY_PRESETS[difficulty] || DIFFICULTY_PRESETS.normal;
}
let worldReset = false;
let currentHit = null;

let jumpBuffer = 0;
let lastSpaceTap = 0;
let breakCooldown = 0;
let placeCooldown = 0;
let saveTimer = 0;
let toastTimer = 0;
let sweetieDialogueTimer = 0;
let damageFlashTimer = 0;
let hudTimer = 0;
let stepDistance = 0;
let fps = 0;
let fpsFrames = 0;
let fpsTime = 0;

const saved = { player: null, hotbar: null, slot: 0, worldTime: null, settings: null };

const ui = {};
const particles = [];
const arrows = [];
const primedTnts = [];
const mobs = [];
let mobHighlight = null;
let currentMob = null;
let mobSpawnTimer = 0;
let hemiLight = null;
let dirLight = null;
