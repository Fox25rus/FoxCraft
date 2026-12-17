# CUBECRAFT C++20 (MinGW) 1-to-1 Port Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a complete 1-to-1 native Windows C++20 port of the entire CUBECRAFT game (~18,000 lines of JS across 22 files) inside `cpp/`, compiled with MinGW-w64 into a single standalone `cubecraft.exe`.

**Architecture:** Mirror the original JS module layout (`core/`, `world/`, `render/`, `entities/`, `audio/`, `ui/`, `storage/`) plus a thin `platform/` layer using native Windows APIs (Win32 + WGL OpenGL 3.3 Core + Raw Input + GDI+ image loading + GDI Cyrillic font atlas + `winmm` PCM audio mixer) and zero third-party SDKs/DLLs. A software `PixelCanvas` engine allows direct 1-to-1 porting of all procedural block, mob, skin, and icon painters.

**Tech Stack:** C++20, WinLibs MinGW-w64 (GCC UCRT POSIX), CMake + Ninja, Win32 API (`user32`, `gdi32`, `opengl32`, `winmm`, `gdiplus`, `comdlg32`, `ole32`, `shell32`), OpenGL 3.3 Core.

**Spec:** `docs/superpowers/specs/2026-12-16-cubecraft-cpp-port-design.md`

## Global Constraints

- Original JS project in repo root (`index.html`, `src/`, `styles/`, `lib/`, `assets/`, `skins/`) MUST NOT be modified; all new code lives under `cpp/`.
- Compiler: `BrechtSanders.WinLibs.POSIX.UCRT` (MinGW-w64) installed via `winget`; C++20 (`-std=c++20 -O2`).
- Static GCC runtime linking (`-static -static-libgcc -static-libstdc++ -Wl,-Bstatic -lwinpthread -Wl,-Bdynamic`): `cubecraft.exe` must depend ONLY on standard Windows system DLLs (`KERNEL32.dll`, `USER32.dll`, `GDI32.dll`, `OPENGL32.dll`, `WINMM.dll`, `gdiplus.dll`, `COMDLG32.dll`, `ole32.dll`, `SHELL32.dll`, `msvcrt.dll` / `api-ms-win-crt-*`).
- Zero third-party C++ libraries or external DLLs.
- World constants verbatim from `src/core/config.js`: `CHUNK_SIZE = 16`, `MIN_Y = -64`, `MAX_Y = 319`, `WORLD_HEIGHT = 384`, `SEA_LEVEL = 62`, `DAY_LENGTH = 600`, `TILE = 16`, `ATLAS_TILES = 16`, `ATLAS_SIZE = 256`, `UV_INSET = 0.35f`, `P_HALF = 0.3f`, `P_HEIGHT = 1.8f`, `EYE_HEIGHT = 1.62f`.
- All user-visible strings, Russian copy, block/item/mob names, tooltips, and dialogues match the original JS files verbatim in UTF-8.
- Note on environment: `git` is not installed on this workstation; each task ends with a build + automated test verification checkpoint instead of a git commit.

## Review Focus

- **Missing MinGW DLLs on standalone launch:** `cubecraft.exe` copied anywhere with `assets/` and `skins/` must start without `libstdc++-6.dll`, `libgcc_s_seh-1.dll`, or `libwinpthread-1.dll` — pinned by DLL import table check in Task 1 and Task 8.
- **Cyrillic UTF-8 rendering, text input, and Unicode file paths on Windows:** Russian world names, inventory search, UI labels, and save files under non-ASCII paths must work cleanly via Win32 `*W` APIs — pinned by font glyph coverage test (Task 8) and UTF-8 JSON/file path roundtrip test (Task 5).
- **Raw Input mouse capture/release on focus loss and modals:** Alt-Tab (`WM_KILLFOCUS`), `Esc`, inventory, chest, furnace, companion wheel, and death screens must never trap the system cursor or leave stale mouse-down/key-down flags — pinned by cursor/input state-machine unit test in Task 1.
- **Executable-relative asset & save resolution regardless of CWD:** Launching `cubecraft.exe` from Explorer, `cpp/build/`, or repo root must always locate `assets/paintings/sf_1..9.jpg`, `skins/`, and `saves/` relative to `GetModuleFileNameW` (with fallback to `../../assets`) — pinned by path-resolver test in Task 1.
- **Audio stability with extreme filter parameters or missing audio device:** `AudioEngine` must stay finite (no NaN/Inf, clamped to `[-1, 1]`) for all block/mob/explosion sounds and degrade silently without crashing if `waveOutOpen` fails — pinned by offline PCM synthesis test in Task 7.

---

### Task 1: MinGW Toolchain Setup, CMake Skeleton & Platform Layer

**Files:**
- Create: `cpp/CMakeLists.txt`
- Create: `cpp/build.bat`
- Create: `cpp/src/platform/paths.h`, `cpp/src/platform/paths.cpp`
- Create: `cpp/src/platform/gl_loader.h`, `cpp/src/platform/gl_loader.cpp`
- Create: `cpp/src/platform/image_io.h`, `cpp/src/platform/image_io.cpp`
- Create: `cpp/src/platform/win32_window.h`, `cpp/src/platform/win32_window.cpp`
- Create: `cpp/src/main.cpp` (minimal bootstrap stub that opens/verifies GL window)
- Create: `cpp/tests/test_main.cpp`, `cpp/tests/test_platform.cpp`

**Interfaces:**
- Produces:
  - `std::filesystem::path platform::exeDir();`
  - `std::filesystem::path platform::resolveAssetPath(const std::string& relPath);`
  - `std::filesystem::path platform::savesDir();`
  - `struct RGBAImage { int width = 0; int height = 0; std::vector<uint8_t> pixels; };`
  - `bool platform::loadImageFile(const std::filesystem::path& path, RGBAImage& out);`
  - `bool platform::openPngFileDialog(HWND owner, std::filesystem::path& outPath);`
  - `bool gl::loadOpenGL33();` (loads all GL 3.3 Core functions used across the project)
  - `class Win32Window` with `create(titleUtf8, width, height)`, `pollEvents()`, `swapBuffers()`, `setMouseCaptured(bool)`, `isMouseCaptured() const`, `consumeMouseDelta(float& dx, float& dy)`, `consumeScrollDelta()`, `consumeTypedChars()`, `keyDown(int vk)`, `mouseButtonDown(int btn)`, `width()`, `height()`, `shouldClose()`, `handleFocusLost()`.

- [ ] **Step 1: Install WinLibs MinGW-w64 via `winget` and verify toolchain**
  - Run: `winget install --id BrechtSanders.WinLibs.POSIX.UCRT -e --accept-package-agreements --accept-source-agreements`
  - Locate installed `bin` directory (`g++`, `cmake`, `ninja`, `objdump`) and verify `g++ --version` and `cmake --version` succeed.

- [ ] **Step 2: Create `cpp/CMakeLists.txt` and `cpp/build.bat`**
  - Configure two targets: `cubecraft` (Win32 GUI/console-optional executable) and `cubecraft_tests` (console test runner sharing core/platform sources as `cubecraft_lib`).
  - Enable C++20, `-O2`, `-Wall -Wextra -Wno-unused-parameter`, static GCC runtime link flags, Windows libs (`opengl32 gdi32 user32 winmm gdiplus comdlg32 ole32 shell32`), and a post-build step copying `../assets` and `../skins` into `<build>/assets` and `<build>/skins`.

- [ ] **Step 3: Write failing platform tests in `cpp/tests/test_main.cpp` and `cpp/tests/test_platform.cpp`**
  - `test_resolve_assets`: verifies `resolveAssetPath("assets/paintings/sf_1.jpg")` and `resolveAssetPath("skins/sweetie_fox.png")` return existing files.
  - `test_gdiplus_load_jpg_and_png`: loads `sf_1.jpg` and `sweetie_fox.png`, asserting `width > 0`, `height > 0`, `pixels.size() == width * height * 4`.
  - `test_cursor_capture_state_machine`: verifies `Win32Window::InputState` releases capture and clears pressed keys/mouse buttons when `onFocusLost()` is triggered.

- [ ] **Step 4: Implement `paths`, `image_io`, `gl_loader`, `win32_window`, and bootstrap `main.cpp`**
  - `paths.cpp`: `GetModuleFileNameW`, searches `<exeDir>/<rel>`, `<exeDir>/../<rel>`, `<exeDir>/../../<rel>`.
  - `image_io.cpp`: GDI+ `GdiplusStartup`, `Gdiplus::Bitmap::FromFile`, `LockBits` into RGBA8 (`PixelFormat32bppARGB` swizzled to RGBA); `GetOpenFileNameW` for `.png`.
  - `gl_loader.cpp`: creates dummy WGL context to fetch `wglCreateContextAttribsARB`, creates OpenGL 3.3 Core context, loads VAO/VBO/EBO/shader/program/texture/FBO/blend/cull/uniform functions via `wglGetProcAddress` with `opengl32.dll` fallback.
  - `win32_window.cpp`: Unicode `RegisterClassExW`/`CreateWindowExW`, registers Raw Input (`HID_USAGE_GENERIC_MOUSE`), translates `WM_INPUT` relative motion, `WM_CHAR` UTF-16 -> UTF-8, `WM_MOUSEWHEEL`, `WM_KILLFOCUS` clearing keys/buttons and releasing `ClipCursor`.

- [ ] **Step 5: Build, run `cubecraft_tests`, and verify static MinGW DLL imports**
  - Run: `cmake --build cpp/build` and `cpp/build/cubecraft_tests.exe` -> Expected: all platform tests PASS.
  - Run: `objdump -p cpp/build/cubecraft.exe | Select-String "DLL Name"` -> Expected: zero `libstdc++`, `libgcc`, or `libwinpthread` DLL entries.

---

### Task 2: Core Math, Config, Blocks, Items & GameState

**Files:**
- Create: `cpp/src/core/config.h`
- Create: `cpp/src/core/math.h`, `cpp/src/core/math.cpp`
- Create: `cpp/src/core/blocks.h`, `cpp/src/core/blocks.cpp`
- Create: `cpp/src/core/items.h`, `cpp/src/core/items.cpp`
- Create: `cpp/src/core/state.h`, `cpp/src/core/state.cpp`
- Create: `cpp/tests/test_core.cpp`

**Interfaces:**
- Consumes: standard C++20 (`<cstdint>`, `<vector>`, `<string>`, `<unordered_map>`, `<unordered_set>`, `<optional>`, `<array>`).
- Produces:
  - Constants from `src/core/config.js` in `namespace cfg`.
  - `struct Vec2`, `struct Vec3`, `struct Vec4`, `struct Mat4` (`perspective`, `lookAt`, `translate`, `rotateX/Y/Z`, `scale`, `ortho`), `mulberry32`, `hash2i(int, int)`, `hash3i(int, int, int)`, `smoothstep`, `clamp`, `lerp`, `class PerlinNoise` (`noise2`, `noise3`, `fbm2`, `fbm3`, `ridged2`) matching `src/core/math.js` 1:1.
  - `namespace B` (all block IDs `0..123`), `enum class BlockShape`, `enum class TileId` (all 120 tiles), `struct BlockDef`, `const BlockDef& getBlockDef(uint8_t id)`, `extern std::array<uint8_t, 256> LIGHT_LEVEL`, `isSolid(uint8_t)`, `isFullCube(uint8_t)`, `isOccluding(uint8_t)`, `getTile(uint8_t, FaceKind, const int dir[3])`, `FACES[6]` with `aoOffsets`, `AO_CURVE[4]`.
  - `namespace I` (all resource, food, tool `300..329`, armor `400..419`, spawn egg `500+` IDs), `struct ItemDef`, `const ItemDef* getItemDef(int id)`, `struct HarvestRule`, `const HarvestRule* getHarvestRule(uint8_t blockId)`, `struct ItemStack { int id = 0; int count = 0; int dur = -1; }`.
  - `struct GameState` holding all global game state from `src/core/state.js` (dimensions `Overworld`/`Nether`/`SweetieFox`, edits maps, chunks map, water/lava levels & queues, player, mobs, particles, arrows, primed TNTs, dropped items, paintings, chests, furnaces, inventories `invSlots[36]`, `armorSlots[4]`, `craftSlots[9]`, `cursorItem`, difficulty presets, settings, timers, UI screen enum).

- [ ] **Step 1: Write failing core tests in `cpp/tests/test_core.cpp`**
  - `test_perlin_and_prng_determinism`: same seed `12345` produces identical `PerlinNoise::fbm2`, `ridged2`, `noise3`, and `hash2i` values across calls and matches JS reference samples computed from `src/core/math.js`.
  - `test_blocks_and_ao`: verifies all 100+ block definitions (`B::GRASS`, `B::DEEPSLATE_EMERALD_ORE`, `B::SWEETIE_CORE`, `B::WHEAT_3`), `LIGHT_LEVEL[B::TORCH] == 14`, `LIGHT_LEVEL[B::GLOWSTONE] == 15`, `isSolid`/`isFullCube`/`isOccluding` flags, and `FACES[6]` `aoOffsets`.
  - `test_items_tools_armor_harvest`: verifies 30 tools (6 tiers × 5 types, exact speed/damage/durability from `src/core/items.js`), 20 armor pieces (exact defense sum for full diamond = 20), and `BLOCK_HARVEST[B::DIAMOND_ORE].minTier == 3`.

- [ ] **Step 2: Implement `config.h`, `math.h/.cpp`, `blocks.h/.cpp`, `items.h/.cpp`, `state.h/.cpp`**
  - Direct 1:1 port of `src/core/config.js`, `src/core/math.js`, `src/core/blocks.js`, `src/core/items.js`, `src/core/state.js`.

- [ ] **Step 3: Build & run `cubecraft_tests`**
  - Run: `cmake --build cpp/build` and `cpp/build/cubecraft_tests.exe` -> Expected: all platform + core tests PASS.

---

### Task 3: World Generation (All 3 Dimensions), Chunks, BFS Lighting & Water/Lava Physics

**Files:**
- Create: `cpp/src/world/generator.h`, `cpp/src/world/generator.cpp`
- Create: `cpp/src/world/generator_structures.cpp` (villages, nether fortresses, sweetie fox temples/torii)
- Create: `cpp/src/world/water.h`, `cpp/src/world/water.cpp`
- Create: `cpp/src/world/chunks.h`, `cpp/src/world/chunks.cpp`
- Create: `cpp/tests/test_world.cpp`

**Interfaces:**
- Consumes: `core/config.h`, `core/math.h`, `core/blocks.h`, `core/state.h`.
- Produces:
  - `int world::terrainHeight(const GameState& gs, int x, int z);`
  - `BiomeId world::biomeAt(const GameState& gs, int x, int z, int hOpt = INT_MIN);`
  - `std::string world::biomeNameAt(const GameState& gs, int x, int z, int h);`
  - `void world::generateChunkData(GameState& gs, Chunk& chunk);` (handles `overworld`, `nether`, `sweetie_fox`, overlays saved edits)
  - `uint8_t world::getBlock(const GameState& gs, int wx, int wy, int wz);`
  - `void world::setBlock(GameState& gs, int wx, int wy, int wz, uint8_t id, bool recordEdit = true);`
  - `void world::rebuildChunkMesh(GameState& gs, Chunk& chunk);` (computes BFS block light grid `48×384×48` + builds CPU vertex buffers `ChunkMeshData` for opaque, cutout, transparent, emissive, emissiveCutout, water, netherPortal, sweetiePortal)
  - `void world::updateChunks(GameState& gs, float dt);`
  - `void world::updateWaterPhysics(GameState& gs, float dt);`
  - `void world::updateLavaPhysics(GameState& gs, float dt);`
  - `void world::updateWorldTicks(GameState& gs, float dt);` (leaf decay, crop growth, furnace background ticks).

- [ ] **Step 1: Write failing world tests in `cpp/tests/test_world.cpp`**
  - `test_generate_all_three_dimensions`: generates chunk `(0,0)` in `overworld`, `nether`, and `sweetie_fox` with fixed seed `42`; verifies bedrock floor, non-empty terrain blocks, nether ceiling/netherrack/lava, and fox grass/stone in `sweetie_fox`.
  - `test_bfs_block_lighting`: places `B::TORCH` at `(8, 70, 8)` in an air-filled chunk and checks BFS light decays from `14` at source to `13` at Manhattan distance 1 and `0` at distance 15.
  - `test_water_and_lava_flow`: places a water source at `(8, 75, 8)` above solid stone, steps `updateWaterPhysics` 20 times, asserts horizontal spread with decreasing level (`8 -> 7 -> 6...`) and vertical fall into an adjacent hole; tests lava spread similarly.
  - `test_chunk_mesh_generation`: builds `ChunkMeshData` for a chunk containing cube, cross (`B::POPPY`), torch (`B::TORCH`), fence (`B::OAK_FENCE`), rail (`B::RAIL`), water, and portal; asserts non-empty vertex arrays per layer and valid AO values in `[0.56, 1.0]`.

- [ ] **Step 2: Implement `generator.h/.cpp`, `generator_structures.cpp`, `water.h/.cpp`, `chunks.h/.cpp`**
  - Direct 1:1 port of `src/world/generator.js` (2,019 lines: Overworld biomes/mountains/rivers/caves/ores/trees/villages/cherry/ice/mineshafts, Nether terrain/fortresses, Sweetie Fox dimension/temples/statues/portals), `src/world/water.js`, and `src/world/chunks.js` (all custom shapes + BFS lighting + streaming).

- [ ] **Step 3: Build & run `cubecraft_tests`**
  - Run: `cmake --build cpp/build` and `cpp/build/cubecraft_tests.exe` -> Expected: all world tests PASS.

---

### Task 4: `PixelCanvas`, Procedural Textures, Skins, Icons, Sky & OpenGL 3.3 Renderer

**Files:**
- Create: `cpp/src/render/pixel_canvas.h`, `cpp/src/render/pixel_canvas.cpp`
- Create: `cpp/src/render/textures.h`, `cpp/src/render/textures.cpp`
- Create: `cpp/src/render/sky.h`, `cpp/src/render/sky.cpp`
- Create: `cpp/src/ui/skins.h`, `cpp/src/ui/skins.cpp`
- Create: `cpp/src/ui/icons.h`, `cpp/src/ui/icons.cpp`
- Create: `cpp/src/render/renderer.h`, `cpp/src/render/renderer.cpp`
- Create: `cpp/tests/test_render.cpp`

**Interfaces:**
- Consumes: `platform/gl_loader.h`, `platform/image_io.h`, `core/*`, `world/chunks.h`.
- Produces:
  - `class PixelCanvas` (`width`, `height`, `RGBA8` buffer, `clear`, `fillRect`, `strokeRect`, `drawLine`, `fillCircle`, `setPixel`, `blit`, `parseColor(const char*)`, `globalAlpha`).
  - `struct AtlasData` (256×256 block atlas, 10×16×16 crack textures, animated water 16×16 updater, animated nether & sweetie portal textures).
  - `skins::generateDefaultSkin(const std::string& key)` (5 skins: `steve`, `alex`, `fox`, `knight`, `ender`), `skins::loadCustomSkin(const std::filesystem::path& path)` (supports both 64×64 and legacy 64×32 Minecraft skin sheets).
  - `icons::buildItemIconAtlas()` (16×16 2D icons for all blocks, tools, armor, resources, food, bucket, paintings, and all 20 spawn eggs).
  - `sky::updateSky(GameState& gs, float dt)` (computes `skyColor`, `dayLight`, fog distance, sun/moon transforms, cloud drift).
  - `class WorldRenderer` (`init`, `shutdown`, `uploadChunkMesh`, `freeChunkMesh`, `renderWorld(const GameState& gs, int fbW, int fbH)`, `renderSkinPreviewToFbo(const std::string& skinKey, const std::array<ItemStack, 4>& armor, float yaw, float pitch, float time, int w, int h)` returning GL texture ID).

- [ ] **Step 1: Write failing render/texture tests in `cpp/tests/test_render.cpp`**
  - `test_pixel_canvas_colors_and_alpha`: parses `#ff8800`, `rgba(255,0,0,0.5)`, blends onto white background and verifies RGBA output.
  - `test_block_atlas_and_cracks`: generates full 256×256 block atlas covering all 120 tiles and 10 crack stages; asserts every tile has non-zero alpha/content (no blank unported tile).
  - `test_skins_and_legacy_64x32`: generates all 5 preset skins (64×64) and verifies a 64×32 synthetic skin upgrades cleanly to 64×64 layout.
  - `test_icon_atlas_coverage`: verifies every valid block, tool (30), armor (20), resource/food, and spawn egg (20) resolves to a valid icon UV rect.

- [ ] **Step 2: Implement `pixel_canvas`, `textures`, `sky`, `skins`, `icons`, and `renderer`**
  - Port `src/render/textures.js` (all 120 tile painters, 10 crack stages, animated water/portals, vertex-color + dual sky/block light warm-tint GLSL shaders), `src/render/sky.js`, `src/render/scene.js` (3D player model with armor + 1st-person hand + clouds + paintings + highlights + particles), `src/ui/skins.js`, and `src/ui/icons.js`.

- [ ] **Step 3: Build & run `cubecraft_tests`**
  - Run: `cmake --build cpp/build` and `cpp/build/cubecraft_tests.exe` -> Expected: all render/texture tests PASS.

---

### Task 5: Player Physics, Interaction, Crafting, Containers & JSON Persistence

**Files:**
- Create: `cpp/src/entities/player.h`, `cpp/src/entities/player.cpp`
- Create: `cpp/src/entities/interaction.h`, `cpp/src/entities/interaction.cpp`
- Create: `cpp/src/ui/crafting.h`, `cpp/src/ui/crafting.cpp`
- Create: `cpp/src/storage/json.h`, `cpp/src/storage/json.cpp`
- Create: `cpp/src/storage/saves.h`, `cpp/src/storage/saves.cpp`
- Create: `cpp/tests/test_gameplay.cpp`

**Interfaces:**
- Consumes: `core/*`, `world/*`, `platform/paths.h`.
- Produces:
  - `player::initPlayer(GameState& gs)`, `player::updatePlayer(GameState& gs, float dt)`, `player::damagePlayer(GameState& gs, float amount, const char* cause)`, `player::toggleFly(GameState& gs)`, `player::respawnPlayer(GameState& gs)`.
  - `interaction::viewDirection(const Player& p)`, `interaction::raycastVoxel(...)`, `interaction::updateInteraction(GameState& gs, float dt)`, `interaction::updateDroppedItems(GameState& gs, float dt)`, `interaction::tryIgnitePortal(GameState& gs, int bx, int by, int bz, bool sweetie)`, `interaction::updatePortals(GameState& gs, float dt)`, `interaction::placePainting(GameState& gs, ...)`.
  - `crafting::initRecipes()`, `crafting::matchCraftOutput(const GameState& gs)`, `crafting::takeCraftOutput(GameState& gs, bool shiftAll)`, `crafting::autofillRecipe(GameState& gs, int recipeIdx)`, `crafting::addItemToInventory(GameState& gs, int id, int count, int dur = -1)`, `crafting::updateFurnaces(GameState& gs, float dt)`, `crafting::openChest/openFurnace`.
  - `json::Value` (`parse`, `stringify`), `saves::loadGlobalSettings`, `saves::saveGlobalSettings`, `saves::loadWorldsIndex`, `saves::createWorldRecord`, `saves::deleteWorldRecord`, `saves::saveGame`, `saves::loadWorld`.

- [ ] **Step 1: Write failing gameplay & persistence tests in `cpp/tests/test_gameplay.cpp`**
  - `test_all_69_crafting_recipes`: verifies `CRAFT_RECIPES.size() >= 69`, tests shaped (diamond pickaxe, furnace, gold fox statue, torch, crafting table) and shapeless (planks from any log, flint & steel, blaze powder) matching and consumption.
  - `test_furnace_smelting`: inserts `I::RAW_IRON` + `I::COAL` into a furnace, steps `updateFurnaces`, verifies `I::IRON_INGOT` output and fuel consumption.
  - `test_player_aabb_and_raycast`: places a stone floor and wall, verifies player falls and rests cleanly on `y = top`, cannot walk through solid wall, and `raycastVoxel` hits exact face normal.
  - `test_json_save_load_roundtrip_cyrillic`: creates a world with Russian name `"Мой мир — Свити Фокс"`, edits in all 3 dimensions, chest inventory, furnace state, armor, hotbar, paintings, saves to a temp `saves/` dir, reloads into fresh `GameState`, and asserts exact equality.

- [ ] **Step 2: Implement `player`, `interaction`, `crafting`, `json`, and `saves`**
  - Direct 1:1 port of `src/entities/player.js`, `src/entities/interaction.js`, `src/ui/crafting.js`, and `src/storage/saves.js` (JSON files in `saves/`).

- [ ] **Step 3: Build & run `cubecraft_tests`**
  - Run: `cmake --build cpp/build` and `cpp/build/cubecraft_tests.exe` -> Expected: all gameplay & persistence tests PASS.

---

### Task 6: All 20 Mobs, Procedural 64×64 Mob Textures, AI, Arrows, TNT & Companion System

**Files:**
- Create: `cpp/src/entities/mobs.h`
- Create: `cpp/src/entities/mobs_data.cpp` (all 20 `MOB_TYPES`, spawn eggs, model box hierarchies)
- Create: `cpp/src/entities/mobs_textures.cpp` (all 64×64 procedural `MOB_TEX_PAINTERS` via `PixelCanvas`)
- Create: `cpp/src/entities/mobs_companion.cpp` (Sweetie Fox outfits/latex, wheel actions, head riding, crater, block smash, painting placement, dialogues)
- Create: `cpp/src/entities/mobs_ai.cpp` (spawning, physics, AI for all 20 mobs + bosses, arrows, TNT + chain explosions, damage & drops)
- Create: `cpp/tests/test_mobs.cpp`

**Interfaces:**
- Consumes: `core/*`, `world/*`, `render/pixel_canvas.h`, `entities/player.h`, `entities/interaction.h`, `ui/crafting.h`.
- Produces:
  - `mobs::initMobSystem()`, `mobs::spawnMob(GameState& gs, const std::string& typeName, Vec3 pos, ...)`, `mobs::updateMobs(GameState& gs, float dt)`, `mobs::attackMob(GameState& gs, Mob& mob)`, `mobs::damageMob(...)`, `mobs::raycastMob(const GameState& gs, Vec3 origin, Vec3 dir, float maxDist)`.
  - `mobs::igniteTnt(GameState& gs, int bx, int by, int bz, float fuse = 3.0f)`, `mobs::updatePrimedTnts(GameState& gs, float dt)`, `mobs::detonateExplosion(...)`, `mobs::updateArrows(GameState& gs, float dt)`.
  - `mobs::interactWithCompanion(GameState& gs, Mob& mob, bool forcePet = false)`, `mobs::executeCompanionWheelAction(GameState& gs, Mob& mob, const std::string& action)`, `mobs::mountCompanionHead / dismountCompanionHead`, `mobs::triggerCompanionRideAttack`.
  - `mobs::getOrBuildMobTexture(const std::string& texName)` -> `PixelCanvas` (uploaded to GL by `WorldRenderer`).

- [ ] **Step 1: Write failing mob tests in `cpp/tests/test_mobs.cpp`**
  - `test_all_20_mob_types_and_eggs`: verifies all 20 mob types (`pig`, `sheep`, `chicken`, `zombie`, `skeleton`, `creeper`, `cow`, `spider`, `orange_protogen`, `villager`, `iron_golem`, `wolf`, `slime`, `sweetie_fox`, `giant_sweetie_fox`, `blaze`, `zombified_piglin`, `boykisser`, `furry_fox`, `furry_wolf`) exist, have valid spawn egg IDs, and non-empty 3D part lists.
  - `test_mob_procedural_textures`: builds every `MOB_TEX_PAINTERS` entry and verifies valid 64×64 RGBA buffers.
  - `test_tnt_chain_detonation`: places two adjacent `B::TNT` blocks, ignites one, steps `updatePrimedTnts`, asserts first explodes, carves non-blast-resistant blocks (leaving `B::OBSIDIAN`/`B::BEDROCK` intact), and ignites the neighbor.
  - `test_sweetie_fox_companion_actions`: spawns `sweetie_fox`, tests petting/friendship level up, outfit switch (`normal`/`latex`), head-mount & dismount.

- [ ] **Step 2: Implement `mobs.h`, `mobs_data.cpp`, `mobs_textures.cpp`, `mobs_companion.cpp`, `mobs_ai.cpp`**
  - Direct 1:1 port of `src/entities/mobs.js` (4,421 lines) and wire mob rendering/highlight into `WorldRenderer`.

- [ ] **Step 3: Build & run `cubecraft_tests`**
  - Run: `cmake --build cpp/build` and `cpp/build/cubecraft_tests.exe` -> Expected: all mob tests PASS.

---

### Task 7: Procedural Audio Engine (`winmm` PCM Foley Synthesizer) & Particles

**Files:**
- Create: `cpp/src/audio/sound.h`, `cpp/src/audio/sound.cpp`
- Create: `cpp/tests/test_audio.cpp`

**Interfaces:**
- Consumes: `core/blocks.h`, `core/state.h`, `winmm` (`waveOutOpen`, `waveOutPrepareHeader`, `waveOutWrite`, `waveOutClose`).
- Produces:
  - `class AudioEngine`: `init()`, `shutdown()`, `setMuted(bool)`, `renderFramesOffline(float* stereoOut, int frameCount)` (for deterministic testing).
  - `audio::playBlockSound(const char* action, uint8_t blockId)` (`"hit"`, `"break"`, `"place"`, `"step"`).
  - `audio::playWaterSplash()`, `audio::playExplosion()`, `audio::playPortalSound()`, `audio::playMobSound(const std::string& mobType, const char* kind)`, `audio::playHurtSound()`, `audio::playEatSound()`, `audio::playClickSound()`, `audio::playBowShoot()`, `audio::playTntFuse()`.
  - `particles::spawnColoredParticles(...)`, `particles::spawnBreakParticles(...)`, `particles::updateParticles(GameState& gs, float dt)`.

- [ ] **Step 1: Write failing audio tests in `cpp/tests/test_audio.cpp`**
  - `test_noise_and_biquad_offline_synthesis`: initializes `AudioEngine` in offline mode, triggers `playBlockSound("break", B::STONE)`, `playExplosion()`, `playMobSound("creeper", "hiss")`, and `playWaterSplash()`, renders 4096 stereo frames, asserts non-zero RMS energy, zero NaN/Inf samples, and all samples clamped within `[-1.0f, 1.0f]`.
  - `test_extreme_filter_freq_clamping`: triggers biquad noise burst with extreme frequency (`99999 Hz` and `0 Hz`), verifies filter remains stable and finite.
  - `test_mute_silences_output`: with `setMuted(true)`, rendered offline frames remain exact `0.0f`.

- [ ] **Step 2: Implement `sound.h/.cpp`**
  - Direct 1:1 port of `src/audio/sound.js` (757 lines): white/pink/brown noise buffers, 2nd-order biquad filter (`LP`, `BP`, `HP`), oscillator envelopes, entire `BLOCK_SOUNDS` table, all mob & world foley, `winmm` 4×1024-sample stereo streaming thread with graceful silent fallback if no audio device is present, and particle physics.

- [ ] **Step 3: Build & run `cubecraft_tests`**
  - Run: `cmake --build cpp/build` and `cpp/build/cubecraft_tests.exe` -> Expected: all audio tests PASS.

---

### Task 8: 2D UI Renderer, Cyrillic Font Atlas, All Screens/Modals, Main Loop & Final `cubecraft.exe` Verification

**Files:**
- Create: `cpp/src/ui/ui_renderer.h`, `cpp/src/ui/ui_renderer.cpp`
- Create: `cpp/src/ui/hud.h`, `cpp/src/ui/hud.cpp`
- Create: `cpp/src/ui/menus.cpp` (main menu, worlds list, 2-column world creation, skin screen with 3D preview & PNG picker, credits, exit, pause, death screen)
- Create: `cpp/src/ui/modals.cpp` (survival & creative drag-and-drop inventory, tabs & search, recipe book, 3D player preview, chest modal, furnace modal, companion wheel)
- Modify: `cpp/src/main.cpp` (complete game loop, all keybinds/mouse handlers, 3D menu orbit backdrop, spawn column search, camera modes `F5`, autosave)
- Create: `cpp/tests/test_ui.cpp`

**Interfaces:**
- Consumes: every module from Tasks 1–7.
- Produces:
  - `class UiRenderer` (`init`, `beginFrame(fbW, fbH)`, `endFrame`, `drawRect`, `drawBorderRect`, `drawTexture`, `drawIcon`, `drawText`, `measureText`, `pushScissor`/`popScissor`, Cyrillic + ASCII glyph atlas via Win32 GDI `CreateFontW`).
  - `ui::renderAndHandleUI(GameState& gs, UiRenderer& ui, WorldRenderer& wr, Win32Window& win, float dt)` covering 100% of screens, HUD elements, drag-and-drop interactions (`LMB`, `RMB` single item, `Shift+LMB`, `1-9` hotbar swap, `Q`/`Ctrl+Q` drop), tooltips, and modals from `index.html`, `src/ui/hud.js`, `src/ui/crafting.js`, and `src/storage/saves.js`.

- [ ] **Step 1: Write failing UI tests in `cpp/tests/test_ui.cpp`**
  - `test_cyrillic_font_atlas_coverage`: rasterizes font atlas via Win32 GDI (CPU-side bitmap test) and verifies non-empty glyph bitmaps for ASCII (`A-Z`, `0-9`) and full Russian alphabet (`А-Я`, `а-я`, `Ё`, `ё`, `«»`, `—`, `×`).
  - `test_inventory_drag_drop_logic`: tests `LMB` pickup/place/merge, `RMB` split half / place 1, `Shift+LMB` quick transfer between hotbar and backpack, and `1-9` hover hotbar swap.

- [ ] **Step 2: Implement `ui_renderer`, `hud.cpp`, `menus.cpp`, `modals.cpp`, and full `main.cpp`**
  - Wire every gameplay loop, menu transition, world create/load/delete, skin picker (`GetOpenFileNameW`), F3 debug overlay, F5 3-mode camera, companion wheel (`G`), drag-and-drop inventory/crafting/chest/furnace, portal overlay, damage flash, toasts, and autosave.

- [ ] **Step 3: Build Release `cubecraft.exe`, run full test suite, and perform end-to-end verification**
  - Run `cpp/build.bat` -> produces `cpp/build/cubecraft.exe` alongside `cpp/build/assets/` and `cpp/build/skins/`.
  - Run `cpp/build/cubecraft_tests.exe` -> Expected: 100% of unit tests across all modules PASS.
  - Run `objdump -p cpp/build/cubecraft.exe | Select-String "DLL Name"` -> Expected: ONLY standard Windows system DLLs (zero MinGW runtime DLLs).
  - Run live startup smoke test: launch `cubecraft.exe --smoke-test` (creates real Win32 OpenGL 3.3 window, compiles all shaders, generates initial menu backdrop chunks, renders 5 full frames, exits cleanly with code `0`) -> Expected: exit code `0` and zero GL errors.
