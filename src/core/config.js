'use strict';

/* ============================================================
   CUBECRAFT — Константы и базовые параметры мира
   ============================================================ */

/* ------------------------------------------------------------------
   Константы
   ------------------------------------------------------------------ */
const CHUNK_SIZE = 16;
const MIN_Y = -64;
const MAX_Y = 319;
const WORLD_HEIGHT = MAX_Y - MIN_Y + 1; // 384 блока (-64 .. +319)
const SEA_LEVEL = 62;
let renderDistance = 4;
let mouseSensitivity = 1.0;
let peacefulMode = false;
let villagesEnabled = true;
const DAY_LENGTH = 600;                 // секунд на полный цикл
const SAVE_KEY = 'cubecraft.save.v1';   // устаревший ключ (автомиграция)
const WORLDS_INDEX_KEY = 'cubecraft.worlds.v1';
const WORLD_DATA_PREFIX = 'cubecraft.world.v1.';
const GLOBAL_SETTINGS_KEY = 'cubecraft.settings.v1';
const TILE = 16;
const ATLAS_TILES = 16;
const ATLAS_SIZE = TILE * ATLAS_TILES;
const UV_INSET = 0.35;

const P_HALF = 0.3;
const P_HEIGHT = 1.8;
const EYE_HEIGHT = 1.62;
