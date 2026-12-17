'use strict';

/* ============================================================
   CUBECRAFT — Инвентарь выживания, стаки, броня и крафт 2×2 / 3×3 (69 рецептов)
   ============================================================ */

/* ------------------------------------------------------------------
   Инвентарь выживания, стаки, броня и система крафта (2×2 и 3×3)
   ------------------------------------------------------------------ */
const ANY_LOG = 'ANY_LOG';
const ANY_PLANKS = 'ANY_PLANKS';
const ANY_WOOL = 'ANY_WOOL';
function matchesIngredient(itemId, req) {
  if (!req) return !itemId;
  if (req === ANY_LOG) return itemId === B.LOG || itemId === B.BIRCH_LOG || itemId === B.SPRUCE_LOG || itemId === B.FOX_LOG;
  if (req === ANY_PLANKS) return itemId === B.PLANKS || itemId === B.CHERRY_PLANKS || itemId === B.FOX_PLANKS;
  if (req === ANY_WOOL) return itemId === B.WOOL_RED || itemId === B.WOOL_BLUE || itemId === B.WOOL_GREEN || itemId === B.WOOL_YELLOW;
  return itemId === req;
}
function displayIdForReq(req) {
  if (req === ANY_LOG) return B.LOG;
  if (req === ANY_PLANKS) return B.PLANKS;
  if (req === ANY_WOOL) return B.WOOL_RED;
  return req;
}

const CRAFT_RECIPES = [];
function addShapedRecipe(pattern, key, outId, outCount = 1) {
  const h = pattern.length;
  const w = pattern[0].length;
  const grid = [];
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const ch = pattern[r][c];
      grid.push(ch === ' ' ? null : key[ch]);
    }
  }
  CRAFT_RECIPES.push({ type: 'shaped', w, h, grid, outId, outCount });
}
function addShapelessRecipe(ingredients, outId, outCount = 1) {
  CRAFT_RECIPES.push({ type: 'shapeless', ingredients, outId, outCount });
}

/* Базовые рецепты (2×2 и 3×3) */
addShapelessRecipe([ANY_LOG], B.PLANKS, 4);
addShapelessRecipe([B.CHERRY_LOG], B.CHERRY_PLANKS, 4);
addShapelessRecipe([B.FOX_LOG], B.FOX_PLANKS, 4);
addShapedRecipe(['P', 'P'], { P: ANY_PLANKS }, I.STICK, 4);
addShapedRecipe(['PP', 'PP'], { P: ANY_PLANKS }, B.CRAFTING_TABLE, 1);
addShapedRecipe(['CCC', 'C C', 'CCC'], { C: B.COBBLE }, B.FURNACE, 1);
addShapedRecipe(['PPP', 'P P', 'PPP'], { P: ANY_PLANKS }, B.CHEST, 1);
addShapedRecipe(['I I', 'ISI', 'I I'], { I: I.IRON_INGOT, S: I.STICK }, B.RAIL, 16);
addShapelessRecipe([I.IRON_INGOT, B.GRAVEL], I.FLINT_AND_STEEL, 1);
addShapelessRecipe([I.BLAZE_ROD], I.BLAZE_POWDER, 2);
addShapedRecipe(['FFF', 'BBB'], { F: I.FOX_STONE, B: I.BLAZE_ROD }, B.GOLD_FOX_STATUE, 1);
addShapedRecipe(['SSS', 'SWS', 'SSS'], { S: I.STICK, W: B.WOOL_RED }, I.PAINTING, 1);
addShapedRecipe(['NN', 'NN'], { N: B.NETHERRACK }, B.NETHER_BRICKS, 4);
addShapedRecipe(['C', 'S'], { C: I.COAL, S: I.STICK }, B.TORCH, 4);
addShapedRecipe(['CC', 'CC'], { C: B.COBBLE }, B.STONE_BRICKS, 4);
addShapedRecipe(['SS', 'SS'], { S: B.SAND }, B.SANDSTONE, 1);
addShapedRecipe(['PSP', 'PSP'], { P: B.PLANKS, S: I.STICK }, B.OAK_FENCE, 3);
addShapedRecipe(['I I', ' I '], { I: I.IRON_INGOT }, I.BUCKET, 1);
addShapedRecipe(['WWW', 'PPP'], { W: ANY_WOOL, P: ANY_PLANKS }, B.BED, 1);
addShapedRecipe(['PP', 'PP', 'PP'], { P: ANY_PLANKS }, B.OAK_DOOR, 3);
addShapedRecipe(['WWW'], { W: I.WHEAT }, I.BREAD, 1);
addShapedRecipe(['WWW', 'WWW', 'WWW'], { W: I.WHEAT }, B.HAY_BALE, 1);
addShapelessRecipe([B.HAY_BALE], I.WHEAT, 9);
addShapedRecipe(['PPP', 'LLL', 'PPP'], { P: B.PLANKS, L: I.LEATHER }, B.BOOKSHELF, 1);
addShapedRecipe(['III', 'III', 'III'], { I: I.IRON_INGOT }, B.IRON_BLOCK, 1);
addShapelessRecipe([B.IRON_BLOCK], I.IRON_INGOT, 9);
addShapedRecipe(['GGG', 'GGG', 'GGG'], { G: I.GOLD_INGOT }, B.GOLD_BLOCK, 1);
addShapelessRecipe([B.GOLD_BLOCK], I.GOLD_INGOT, 9);
addShapedRecipe(['DDD', 'DDD', 'DDD'], { D: I.DIAMOND }, B.DIAMOND_BLOCK, 1);
addShapelessRecipe([B.DIAMOND_BLOCK], I.DIAMOND, 9);
addShapedRecipe(['RS', 'SR'], { R: I.REDSTONE, S: B.SAND }, B.TNT, 1);
addShapedRecipe(['GCG', 'CGC', 'GCG'], { G: I.GOLD_INGOT, C: I.COAL }, B.GLOWSTONE, 1);

/* Рецепты всех 30 инструментов (6 материалов × 5 типов) */
for (const tr of TOOL_TIERS) {
  const M = tr.matId;
  const K = tr.key.toUpperCase();
  addShapedRecipe(['M', 'M', 'S'], { M, S: I.STICK }, I[K + '_SWORD'], 1);
  addShapedRecipe(['MMM', ' S ', ' S '], { M, S: I.STICK }, I[K + '_PICKAXE'], 1);
  addShapedRecipe(['MM', 'MS', ' S'], { M, S: I.STICK }, I[K + '_AXE'], 1);
  addShapedRecipe(['M', 'S', 'S'], { M, S: I.STICK }, I[K + '_SHOVEL'], 1);
  addShapedRecipe(['MM', ' S', ' S'], { M, S: I.STICK }, I[K + '_HOE'], 1);
}

/* Рецепты всей брони (5 материалов × 4 слота) */
for (const ar of ARMOR_TIERS) {
  const M = ar.matId;
  const K = ar.key.toUpperCase();
  addShapedRecipe(['MMM', 'M M'], { M }, I[K + '_HELMET'], 1);
  addShapedRecipe(['M M', 'MMM', 'MMM'], { M }, I[K + '_CHESTPLATE'], 1);
  addShapedRecipe(['MMM', 'M M', 'M M'], { M }, I[K + '_LEGGINGS'], 1);
  addShapedRecipe(['M M', 'M M'], { M }, I[K + '_BOOTS'], 1);
}

function matchCraftingGrid() {
  const size = craftingSize;
  const ids = [];
  let minR = size, maxR = -1, minC = size, maxC = -1;
  const nonEmpty = [];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const s = craftSlots[r * size + c];
      const id = s ? s.id : 0;
      ids.push(id);
      if (id) {
        nonEmpty.push(id);
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
    }
  }
  if (nonEmpty.length === 0) return null;

  const bw = maxC - minC + 1;
  const bh = maxR - minR + 1;

  for (const rec of CRAFT_RECIPES) {
    if (rec.type === 'shapeless') {
      if (nonEmpty.length !== rec.ingredients.length) continue;
      const used = new Array(nonEmpty.length).fill(false);
      let ok = true;
      for (const req of rec.ingredients) {
        let found = false;
        for (let i = 0; i < nonEmpty.length; i++) {
          if (!used[i] && matchesIngredient(nonEmpty[i], req)) {
            used[i] = true;
            found = true;
            break;
          }
        }
        if (!found) { ok = false; break; }
      }
      if (ok) return rec;
    } else {
      if (rec.w !== bw || rec.h !== bh) continue;
      let okNormal = true;
      let okMirror = true;
      for (let r = 0; r < bh; r++) {
        for (let c = 0; c < bw; c++) {
          const id = ids[(minR + r) * size + (minC + c)];
          if (!matchesIngredient(id, rec.grid[r * bw + c])) okNormal = false;
          if (!matchesIngredient(id, rec.grid[r * bw + (bw - 1 - c)])) okMirror = false;
        }
      }
      if (okNormal || okMirror) return rec;
    }
  }
  return null;
}

function makeStack(id, count = 1, dur = undefined) {
  const it = ITEMS.get(id);
  const stack = { id, count };
  if (it && it.durability) {
    stack.dur = Number.isFinite(dur) ? dur : it.durability;
  }
  return stack;
}

function isSurvivalInvActive() {
  return !isCreative() || invCategory === 'survival' || !!activeChestKey || !!activeFurnaceKey;
}

function syncHotbarFromSurvival() {
  if (!isSurvivalInvActive()) return;
  for (let i = 0; i < 9; i++) {
    hotbar[i] = invSlots[i] ? invSlots[i].id : 0;
  }
}

function getArmorDefense() {
  if (isCreative()) return 0;
  let total = 0;
  for (const s of armorSlots) {
    if (!s) continue;
    const it = ITEMS.get(s.id);
    if (it && it.defense) total += it.defense;
  }
  return Math.min(20, total);
}

function damageArmor(amount = 1) {
  if (isCreative()) return;
  let changed = false;
  for (let i = 0; i < 4; i++) {
    const s = armorSlots[i];
    if (!s || s.dur === undefined) continue;
    s.dur -= amount;
    changed = true;
    if (s.dur <= 0) {
      armorSlots[i] = null;
      playBlockSound('break', B.IRON_BLOCK);
      showToast('Броня сломалась!');
    }
  }
  if (changed) {
    renderArmorBar();
    if (inventoryOpen) renderSurvivalUI();
    updatePlayerModelArmor();
    scheduleSave();
  }
}

function addToInventory(id, count = 1, dur = undefined) {
  if (!id || count <= 0) return 0;
  const maxS = getMaxStack(id);
  let left = count;

  if (maxS > 1) {
    for (let i = 0; i < 36 && left > 0; i++) {
      const s = invSlots[i];
      if (s && s.id === id && s.count < maxS) {
        const add = Math.min(maxS - s.count, left);
        s.count += add;
        left -= add;
      }
    }
  }
  for (let i = 0; i < 36 && left > 0; i++) {
    if (!invSlots[i]) {
      const add = Math.min(maxS, left);
      invSlots[i] = makeStack(id, add, dur);
      left -= add;
    }
  }
  syncHotbarFromSurvival();
  renderHotbar();
  updateHandBlock();
  if (inventoryOpen && isSurvivalInvActive()) renderSurvivalUI();
  scheduleSave();
  return left;
}

function consumeHeldItem(amount = 1) {
  if (isCreative()) return;
  const s = invSlots[slot];
  if (!s) return;
  s.count -= amount;
  if (s.count <= 0) invSlots[slot] = null;
  syncHotbarFromSurvival();
  renderHotbar();
  updateHandBlock();
  scheduleSave();
}

function damageHeldTool(amount = 1) {
  if (isCreative()) return;
  const s = invSlots[slot];
  if (!s || s.dur === undefined) return;
  s.dur -= amount;
  if (s.dur <= 0) {
    invSlots[slot] = null;
    playBlockSound('break', B.PLANKS);
    showToast('Инструмент сломался!');
    syncHotbarFromSurvival();
    updateHandBlock();
  }
  renderHotbar();
  scheduleSave();
}

function countInInventory(req) {
  let total = 0;
  for (let i = 0; i < 36; i++) {
    const s = invSlots[i];
    if (s && matchesIngredient(s.id, req)) total += s.count;
  }
  return total;
}

function canCraftRecipeFromBag(rec) {
  if (rec.type === 'shaped' && (rec.w > craftingSize || rec.h > craftingSize)) return false;
  const needs = new Map();
  const list = rec.type === 'shapeless' ? rec.ingredients : rec.grid.filter(Boolean);
  for (const req of list) needs.set(req, (needs.get(req) || 0) + 1);
  for (const [req, qty] of needs) {
    if (countInInventory(req) < qty) return false;
  }
  return true;
}

function takeOneFromBag(req) {
  for (let i = 0; i < 36; i++) {
    const s = invSlots[i];
    if (s && matchesIngredient(s.id, req)) {
      const id = s.id;
      const dur = s.dur;
      s.count--;
      if (s.count <= 0) invSlots[i] = null;
      return makeStack(id, 1, dur);
    }
  }
  return null;
}

const craftGhostSlots = new Array(9).fill(null);
let craftGhostResult = null;

function clearCraftGhost() {
  craftGhostSlots.fill(null);
  craftGhostResult = null;
}

function returnCraftSlotsToBag() {
  clearCraftGhost();
  for (let i = 0; i < craftSlots.length; i++) {
    if (craftSlots[i]) {
      addToInventory(craftSlots[i].id, craftSlots[i].count, craftSlots[i].dur);
      craftSlots[i] = null;
    }
  }
  if (cursorItem) {
    addToInventory(cursorItem.id, cursorItem.count, cursorItem.dur);
    cursorItem = null;
  }
  updateCursorSlotEl();
}

function fillRecipeIntoGrid(rec) {
  returnCraftSlotsToBag();
  const size = craftingSize;
  if (canCraftRecipeFromBag(rec)) {
    if (rec.type === 'shapeless') {
      for (let i = 0; i < rec.ingredients.length; i++) {
        craftSlots[i] = takeOneFromBag(rec.ingredients[i]);
      }
    } else {
      for (let r = 0; r < rec.h; r++) {
        for (let c = 0; c < rec.w; c++) {
          const req = rec.grid[r * rec.w + c];
          if (req) craftSlots[r * size + c] = takeOneFromBag(req);
        }
      }
    }
  } else {
    /* Не хватает ресурсов: показываем полупрозрачную подсказку в сетке крафта,
       недостающие предметы подсвечиваются красным фоном */
    const availCounts = new Map();
    const useOne = (req) => {
      if (!availCounts.has(req)) availCounts.set(req, countInInventory(req));
      const left = availCounts.get(req);
      if (left > 0) {
        availCounts.set(req, left - 1);
        return false; // есть в инвентаре
      }
      return true; // не хватает -> красный фон
    };
    if (rec.type === 'shapeless') {
      for (let i = 0; i < rec.ingredients.length && i < size * size; i++) {
        const req = rec.ingredients[i];
        craftGhostSlots[i] = { id: displayIdForReq(req), missing: useOne(req) };
      }
    } else {
      for (let r = 0; r < rec.h; r++) {
        for (let c = 0; c < rec.w; c++) {
          const req = rec.grid[r * rec.w + c];
          if (req) craftGhostSlots[r * size + c] = { id: displayIdForReq(req), missing: useOne(req) };
        }
      }
    }
    craftGhostResult = { id: rec.outId, count: rec.outCount };
  }
  syncHotbarFromSurvival();
  renderHotbar();
  renderSurvivalUI();
  updateHandBlock();
}

let creativePickedId = 0;
let hoveredInvTarget = null; // { kind: 'slot', arr, idx, filterFn } | { kind: 'creativeHotbar', idx } | { kind: 'catalog', id }
const invDrag = { active: false, button: -1, visited: new Set(), originStack: null, targets: [] };

function updateCursorSlotEl() {
  if (!ui.cursorSlot) return;
  const anyOpen = inventoryOpen || !!activeChestKey || !!activeFurnaceKey;
  const useSurvCursor = isSurvivalInvActive();
  const activeId = useSurvCursor ? (cursorItem ? cursorItem.id : 0) : creativePickedId;
  if (!activeId || !anyOpen) {
    ui.cursorSlot.classList.add('hidden');
    return;
  }
  ui.cursorSlot.classList.remove('hidden');
  drawIcon(ui.cursorSlot.querySelector('canvas'), activeId);
  const cnt = ui.cursorSlot.querySelector('.slot-count');
  if (cnt) cnt.textContent = (useSurvCursor && cursorItem && cursorItem.count > 1) ? String(cursorItem.count) : '';
}

function moveStackIntoRange(stack, start, end) {
  if (!stack || stack.count <= 0) return null;
  const maxS = getMaxStack(stack.id);
  if (maxS > 1) {
    for (let j = start; j < end && stack.count > 0; j++) {
      const dst = invSlots[j];
      if (dst && dst.id === stack.id && dst.count < maxS) {
        const add = Math.min(maxS - dst.count, stack.count);
        dst.count += add;
        stack.count -= add;
      }
    }
  }
  for (let j = start; j < end && stack.count > 0; j++) {
    if (!invSlots[j]) {
      const add = Math.min(maxS, stack.count);
      invSlots[j] = makeStack(stack.id, add, stack.dur);
      stack.count -= add;
    }
  }
  return stack.count > 0 ? stack : null;
}

function collectMatchingToCursor() {
  if (!isSurvivalInvActive() || !cursorItem) return;
  const maxS = getMaxStack(cursorItem.id);
  if (maxS <= 1 || cursorItem.count >= maxS) return;
  const pools = [invSlots, craftSlots];
  if (activeChestKey) {
    const cs = chestInventories.get(activeChestKey);
    if (cs) pools.unshift(cs);
  }
  if (activeFurnaceKey) {
    const fs = furnaceStates.get(activeFurnaceKey);
    if (fs) pools.unshift(fs.slots);
  }
  for (const pool of pools) {
    for (let i = 0; i < pool.length && cursorItem.count < maxS; i++) {
      const s = pool[i];
      if (s && s.id === cursorItem.id) {
        const take = Math.min(maxS - cursorItem.count, s.count);
        cursorItem.count += take;
        s.count -= take;
        if (s.count <= 0) pool[i] = null;
      }
    }
  }
  refreshSurvivalAll();
}

function refreshSurvivalAll() {
  syncHotbarFromSurvival();
  renderArmorBar();
  updatePlayerModelArmor();
  renderHotbar();
  if (inventoryOpen) renderSurvivalUI();
  if (activeChestKey) renderChestUI();
  if (activeFurnaceKey) renderFurnaceUI();
  updateHandBlock();
  updateCursorSlotEl();
  scheduleSave();
}

function endInvDrag() {
  if (!invDrag.active) return;
  invDrag.active = false;
  invDrag.button = -1;
  invDrag.visited.clear();
  invDrag.targets.length = 0;
  invDrag.originStack = null;
}

function applyDragOverSlot(arr, idx, filterFn) {
  const dragSrc = invDrag.button === 0 ? invDrag.originStack : cursorItem;
  if (!invDrag.active || !dragSrc || !isSurvivalInvActive()) return;
  const key = (arr === invSlots ? 'i' : arr === craftSlots ? 'c' : 'a') + ':' + idx;
  if (invDrag.visited.has(key)) return;
  if (filterFn && !filterFn(dragSrc)) return;
  const cur = arr[idx];
  const maxS = getMaxStack(dragSrc.id);
  if (cur && (cur.id !== dragSrc.id || cur.count >= maxS || maxS <= 1)) return;

  invDrag.visited.add(key);

  if (invDrag.button === 2) {
    /* ПКМ-перетаскивание: кладём по 1 предмету в каждую пройденную ячейку */
    if (!cur) arr[idx] = makeStack(cursorItem.id, 1, cursorItem.dur);
    else cur.count += 1;
    cursorItem.count -= 1;
    if (cursorItem.count <= 0) {
      cursorItem = null;
      endInvDrag();
    }
    refreshSurvivalAll();
  } else if (invDrag.button === 0 && invDrag.originStack && maxS > 1) {
    /* ЛКМ-перетаскивание: равномерно распределяем стак по всем пройденным слотам */
    invDrag.targets.push({ arr, idx, baseCount: cur ? cur.count : 0 });
    const n = invDrag.targets.length;
    const total = invDrag.originStack.count;
    const perSlot = Math.floor(total / n);
    if (perSlot <= 0) return;
    let used = 0;
    for (const t of invDrag.targets) {
      const add = Math.min(maxS - t.baseCount, perSlot);
      if (add > 0) {
        t.arr[t.idx] = makeStack(invDrag.originStack.id, t.baseCount + add, invDrag.originStack.dur);
        used += add;
      }
    }
    const rem = total - used;
    cursorItem = rem > 0 ? makeStack(invDrag.originStack.id, rem, invDrag.originStack.dur) : null;
    refreshSurvivalAll();
  }
}

function hotbarSwapHovered(hotbarIdx) {
  if (hotbarIdx < 0 || hotbarIdx >= 9 || !hoveredInvTarget) return false;
  const h = hoveredInvTarget;
  if (!isSurvivalInvActive()) {
    if (h.kind === 'catalog' && h.id) {
      setCreativeHotbarSlot(hotbarIdx, h.id);
      return true;
    }
    if (h.kind === 'creativeHotbar' && h.idx !== hotbarIdx) {
      const tmp = hotbar[hotbarIdx];
      hotbar[hotbarIdx] = hotbar[h.idx];
      hotbar[h.idx] = tmp;
      scheduleSave();
      renderHotbar();
      renderCreativeHotbar();
      renderInventory();
      updateHandBlock();
      return true;
    }
    return false;
  }

  if (h.kind === 'slot') {
    const targetStack = h.arr[h.idx];
    const hotbarStack = invSlots[hotbarIdx];
    if (h.filterFn && hotbarStack && !h.filterFn(hotbarStack)) return false;
    h.arr[h.idx] = hotbarStack;
    invSlots[hotbarIdx] = targetStack;
    refreshSurvivalAll();
    return true;
  }
  return false;
}

function throwItemFromPlayer(id, count = 1, dur = undefined) {
  if (!id || count <= 0 || !player || typeof spawnDroppedItem !== 'function') return;
  const eye = getPlayerEyePos();
  const dir = viewDirection();
  const vel = dir.clone().multiplyScalar(5.4);
  vel.y += 1.6;
  spawnDroppedItem(id, count, eye.x + dir.x * 0.55, eye.y - 0.18 + dir.y * 0.35, eye.z + dir.z * 0.55, vel, 0.85, dur);
}

function dropItemFromInventoryOrHand(dropWholeStack = false) {
  if (inventoryOpen) {
    if (!isSurvivalInvActive()) {
      if (creativePickedId) {
        creativePickedId = 0;
        updateCursorSlotEl();
        renderInventory();
        return true;
      }
      if (hoveredInvTarget && hoveredInvTarget.kind === 'creativeHotbar') {
        setCreativeHotbarSlot(hoveredInvTarget.idx, 0);
        return true;
      }
      return false;
    }
    if (cursorItem) {
      const qty = dropWholeStack ? cursorItem.count : 1;
      throwItemFromPlayer(cursorItem.id, qty, cursorItem.dur);
      if (dropWholeStack || cursorItem.count <= 1) cursorItem = null;
      else cursorItem.count -= 1;
      playBlockSound('step', B.GRAVEL);
      refreshSurvivalAll();
      return true;
    }
    if (hoveredInvTarget && hoveredInvTarget.kind === 'slot') {
      const { arr, idx } = hoveredInvTarget;
      const s = arr[idx];
      if (!s) return false;
      const qty = dropWholeStack ? s.count : 1;
      throwItemFromPlayer(s.id, qty, s.dur);
      if (dropWholeStack || s.count <= 1) arr[idx] = null;
      else s.count -= 1;
      playBlockSound('step', B.GRAVEL);
      refreshSurvivalAll();
      return true;
    }
    return false;
  }

  /* Вне инвентаря: Q выбрасывает 1 шт. из активного слота, Ctrl+Q — весь стак */
  if (isCreative()) {
    if (hotbar[slot]) {
      throwItemFromPlayer(hotbar[slot], 1);
      hotbar[slot] = 0;
      renderHotbar();
      updateHandBlock();
      scheduleSave();
      triggerHandSwing();
      return true;
    }
    return false;
  }
  const st = invSlots[slot];
  if (!st) return false;
  const name = getItemName(st.id);
  const dropped = dropWholeStack ? st.count : 1;
  throwItemFromPlayer(st.id, dropped, st.dur);
  st.count -= dropped;
  if (st.count <= 0) invSlots[slot] = null;
  syncHotbarFromSurvival();
  renderHotbar();
  updateHandBlock();
  triggerHandSwing();
  playBlockSound('step', B.GRAVEL);
  showToast(`Выброшено: ${name}${dropped > 1 ? ' ×' + dropped : ''}`);
  scheduleSave();
  return true;
}

function renderSlotVisual(el, stack, showNum = null) {
  el.innerHTML = '';
  if (stack) {
    const c = document.createElement('canvas');
    c.width = c.height = 48;
    drawIcon(c, stack.id);
    el.append(c);
    if (stack.count > 1) {
      const cnt = document.createElement('span');
      cnt.className = 'slot-count';
      cnt.textContent = String(stack.count);
      el.append(cnt);
    }
    const it = ITEMS.get(stack.id);
    if (it && it.durability && stack.dur !== undefined && stack.dur < it.durability) {
      const bar = document.createElement('div');
      bar.className = 'dur-bar';
      const fill = document.createElement('div');
      fill.className = 'dur-fill';
      const pct = clamp(stack.dur / it.durability, 0, 1);
      fill.style.width = `${Math.round(pct * 100)}%`;
      fill.style.background = pct > 0.5 ? '#6ee05a' : pct > 0.25 ? '#f0c442' : '#e5484d';
      bar.append(fill);
      el.append(bar);
    }
    el.title = getItemName(stack.id);
  } else {
    el.title = '';
  }
  if (showNum !== null) {
    const num = document.createElement('span');
    num.className = 'num';
    num.textContent = String(showNum);
    el.append(num);
  }
}

function handleSlotInteract(arr, idx, e, filterFn = null) {
  e.preventDefault();
  if (arr === craftSlots) clearCraftGhost();
  const right = e.button === 2;
  const shift = e.shiftKey;
  const cur = arr[idx];

  if (shift && !right && cur) {
    /* Оригинальный Shift+ЛКМ: быстрый перенос с объединением существующих стаков */
    if (arr === armorSlots || arr === craftSlots) {
      arr[idx] = moveStackIntoRange(cur, 0, 36);
      refreshSurvivalAll();
      return;
    }
    if (activeChestKey && arr === chestInventories.get(activeChestKey)) {
      arr[idx] = moveStackIntoRange(cur, 0, 36);
      refreshSurvivalAll();
      return;
    }
    if (activeFurnaceKey && furnaceStates.get(activeFurnaceKey) && arr === furnaceStates.get(activeFurnaceKey).slots) {
      arr[idx] = moveStackIntoRange(cur, 0, 36);
      refreshSurvivalAll();
      return;
    }
    if (arr === invSlots) {
      if (activeChestKey) {
        const chestArr = chestInventories.get(activeChestKey);
        if (chestArr) {
          const maxS = getMaxStack(cur.id);
          if (maxS > 1) {
            for (let j = 0; j < 27 && cur.count > 0; j++) {
              if (chestArr[j] && chestArr[j].id === cur.id && chestArr[j].count < maxS) {
                const add = Math.min(maxS - chestArr[j].count, cur.count);
                chestArr[j].count += add;
                cur.count -= add;
              }
            }
          }
          for (let j = 0; j < 27 && cur.count > 0; j++) {
            if (!chestArr[j]) {
              const add = Math.min(maxS, cur.count);
              chestArr[j] = makeStack(cur.id, add, cur.dur);
              cur.count -= add;
            }
          }
          arr[idx] = cur.count > 0 ? cur : null;
          refreshSurvivalAll();
          return;
        }
      }
      if (activeFurnaceKey) {
        const f = furnaceStates.get(activeFurnaceKey);
        if (f) {
          const targetIdx = SMELT_RECIPES[cur.id] ? 0 : (FUEL_BURN_TIME[cur.id] ? 1 : -1);
          if (targetIdx >= 0) {
            const dst = f.slots[targetIdx];
            const maxS = getMaxStack(cur.id);
            if (!dst) { f.slots[targetIdx] = cur; arr[idx] = null; refreshSurvivalAll(); return; }
            if (dst.id === cur.id && dst.count < maxS) {
              const add = Math.min(maxS - dst.count, cur.count);
              dst.count += add;
              cur.count -= add;
              arr[idx] = cur.count > 0 ? cur : null;
              refreshSurvivalAll();
              return;
            }
          }
        }
      }
      const it = ITEMS.get(cur.id);
      if (it && it.kind === 'armor' && !armorSlots[it.armorSlot]) {
        armorSlots[it.armorSlot] = cur;
        arr[idx] = null;
        refreshSurvivalAll();
        return;
      }
      const start = idx < 9 ? 9 : 0;
      const end = idx < 9 ? 36 : 9;
      arr[idx] = moveStackIntoRange(cur, start, end);
      refreshSurvivalAll();
      return;
    }
  }

  if (!cursorItem) {
    if (!cur) return;
    if (right && cur.count > 1) {
      const half = Math.ceil(cur.count / 2);
      cursorItem = makeStack(cur.id, half, cur.dur);
      cur.count -= half;
      if (cur.count <= 0) arr[idx] = null;
    } else {
      cursorItem = cur;
      arr[idx] = null;
    }
  } else {
    if (filterFn && !filterFn(cursorItem)) return;
    /* Начало перетаскивания для равномерного распределения (ЛКМ) или выкладки по 1 (ПКМ) */
    const maxS = getMaxStack(cursorItem.id);
    if (maxS > 1 && (!cur || cur.id === cursorItem.id)) {
      invDrag.active = true;
      invDrag.button = right ? 2 : 0;
      invDrag.visited.clear();
      invDrag.targets.length = 0;
      invDrag.originStack = makeStack(cursorItem.id, cursorItem.count, cursorItem.dur);
      applyDragOverSlot(arr, idx, filterFn);
      return;
    }

    if (!cur) {
      if (right) {
        arr[idx] = makeStack(cursorItem.id, 1, cursorItem.dur);
        cursorItem.count--;
        if (cursorItem.count <= 0) cursorItem = null;
      } else {
        arr[idx] = cursorItem;
        cursorItem = null;
      }
    } else if (cur.id === cursorItem.id && maxS > 1) {
      const add = right ? 1 : Math.min(maxS - cur.count, cursorItem.count);
      if (cur.count + add <= maxS) {
        cur.count += add;
        cursorItem.count -= add;
        if (cursorItem.count <= 0) cursorItem = null;
      }
    } else if (!right) {
      arr[idx] = cursorItem;
      cursorItem = cur;
    }
  }

  refreshSurvivalAll();
}

function handleCraftResultClick(e) {
  e.preventDefault();
  const rec = matchCraftingGrid();
  if (!rec) return;

  const craftOnce = () => {
    const outStack = makeStack(rec.outId, rec.outCount);
    if (e.shiftKey) {
      if (addToInventory(outStack.id, outStack.count, outStack.dur) > 0) return false;
    } else if (!cursorItem) {
      cursorItem = outStack;
    } else if (cursorItem.id === outStack.id && cursorItem.count + outStack.count <= getMaxStack(outStack.id)) {
      cursorItem.count += outStack.count;
    } else {
      return false;
    }
    const maxCells = craftingSize * craftingSize;
    for (let i = 0; i < maxCells; i++) {
      if (craftSlots[i]) {
        craftSlots[i].count--;
        if (craftSlots[i].count <= 0) craftSlots[i] = null;
      }
    }
    return true;
  };

  if (e.shiftKey) {
    let crafted = 0;
    while (crafted < 64 && matchCraftingGrid() === rec && craftOnce()) crafted++;
  } else {
    craftOnce();
  }

  playBlockSound('place', B.PLANKS);
  refreshSurvivalAll();
}

function renderRecipeBook() {
  if (!ui.recipeBookList) return;
  ui.recipeBookList.innerHTML = '';
  const sorted = CRAFT_RECIPES.slice().sort((a, b) => Number(canCraftRecipeFromBag(b)) - Number(canCraftRecipeFromBag(a)));
  for (const rec of sorted) {
    if (rec.type === 'shaped' && (rec.w > craftingSize || rec.h > craftingSize)) continue;
    const can = canCraftRecipeFromBag(rec);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'recipe-btn' + (can ? '' : ' dim');
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    drawIcon(c, rec.outId);
    const span = document.createElement('span');
    span.textContent = getItemName(rec.outId) + (rec.outCount > 1 ? ` ×${rec.outCount}` : '');
    btn.append(c, span);
    btn.addEventListener('click', () => fillRecipeIntoGrid(rec));
    ui.recipeBookList.append(btn);
  }
}

function bindSurvivalSlotEvents(el, arr, idx, filterFn = null) {
  el.addEventListener('mouseenter', () => {
    hoveredInvTarget = { kind: 'slot', arr, idx, filterFn };
    if (invDrag.active) applyDragOverSlot(arr, idx, filterFn);
  });
  el.addEventListener('mouseleave', () => {
    if (hoveredInvTarget && hoveredInvTarget.arr === arr && hoveredInvTarget.idx === idx) {
      hoveredInvTarget = null;
    }
  });
  el.addEventListener('mousedown', (e) => handleSlotInteract(arr, idx, e, filterFn));
  el.addEventListener('dblclick', (e) => {
    e.preventDefault();
    endInvDrag();
    if (!cursorItem && arr[idx]) {
      cursorItem = arr[idx];
      arr[idx] = null;
    }
    collectMatchingToCursor();
  });
}

function renderSurvivalUI() {
  if (!ui.survivalInvView || !isSurvivalInvActive()) return;

  if (ui.craftTitle) ui.craftTitle.textContent = craftingSize === 3 ? 'Верстак 3×3' : 'Крафт 2×2';
  if (ui.invTitle) {
    ui.invTitle.textContent = isCreative()
      ? 'Инвентарь (Творческий)'
      : (craftingSize === 3 ? 'Верстак' : 'Инвентарь (Выживание)');
  }
  if (ui.creativeTrashBtn) {
    ui.creativeTrashBtn.classList.toggle('hidden', !isCreative());
  }

  // Слоты брони
  if (ui.armorSlots) {
    ui.armorSlots.innerHTML = '';
    const placeholders = ['⛑', '🛡', '👖', '🥾'];
    for (let i = 0; i < 4; i++) {
      const el = document.createElement('div');
      el.className = 'inv-slot' + (armorSlots[i] ? '' : ' armor-empty');
      el.dataset.placeholder = placeholders[i];
      renderSlotVisual(el, armorSlots[i]);
      bindSurvivalSlotEvents(el, armorSlots, i, (st) => {
        const it = ITEMS.get(st.id);
        return !!(it && it.kind === 'armor' && it.armorSlot === i);
      });
      ui.armorSlots.append(el);
    }
  }

  // Сетка крафта 2×2 или 3×3
  if (ui.craftGrid) {
    ui.craftGrid.className = 'craft-grid size-' + craftingSize;
    ui.craftGrid.innerHTML = '';
    const count = craftingSize * craftingSize;
    for (let i = 0; i < count; i++) {
      const el = document.createElement('div');
      const ghost = !craftSlots[i] ? craftGhostSlots[i] : null;
      el.className = 'inv-slot' + (ghost ? (ghost.missing ? ' ghost-missing' : ' ghost-ok') : '');
      if (craftSlots[i]) {
        renderSlotVisual(el, craftSlots[i]);
      } else if (ghost) {
        renderSlotVisual(el, { id: ghost.id, count: 1 });
      }
      bindSurvivalSlotEvents(el, craftSlots, i);
      ui.craftGrid.append(el);
    }
  }

  // Слот результата крафта
  if (ui.craftResult) {
    const rec = matchCraftingGrid();
    ui.craftResult.classList.toggle('ghost-ok', !rec && !!craftGhostResult);
    renderSlotVisual(ui.craftResult, rec ? makeStack(rec.outId, rec.outCount) : (craftGhostResult ? makeStack(craftGhostResult.id, craftGhostResult.count) : null));
    ui.craftResult.onmousedown = handleCraftResultClick;
  }

  // Рюкзак (9..35)
  if (ui.backpackGrid) {
    ui.backpackGrid.innerHTML = '';
    for (let i = 9; i < 36; i++) {
      const el = document.createElement('div');
      el.className = 'inv-slot';
      renderSlotVisual(el, invSlots[i]);
      bindSurvivalSlotEvents(el, invSlots, i);
      ui.backpackGrid.append(el);
    }
  }

  // Хотбар (0..8)
  if (ui.invHotbarGrid) {
    ui.invHotbarGrid.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const el = document.createElement('div');
      el.className = 'inv-slot';
      renderSlotVisual(el, invSlots[i], i + 1);
      bindSurvivalSlotEvents(el, invSlots, i);
      ui.invHotbarGrid.append(el);
    }
  }

  renderSkinPreview();
  renderRecipeBook();
}

/* ------------------------------------------------------------------
   Печь (переплавка руд, мяса и блоков) и Сундук (27 слотов + анимация/звук)
   ------------------------------------------------------------------ */
const SMELT_RECIPES = {
  [I.RAW_IRON]: I.IRON_INGOT,
  [I.RAW_COPPER]: I.COPPER_INGOT,
  [I.RAW_GOLD]: I.GOLD_INGOT,
  [B.IRON_ORE]: I.IRON_INGOT,
  [B.COPPER_ORE]: I.COPPER_INGOT,
  [B.GOLD_ORE]: I.GOLD_INGOT,
  [B.DEEPSLATE_IRON_ORE]: I.IRON_INGOT,
  [B.DEEPSLATE_COPPER_ORE]: I.COPPER_INGOT,
  [B.DEEPSLATE_GOLD_ORE]: I.GOLD_INGOT,
  [B.SAND]: B.GLASS,
  [B.RED_SAND]: B.GLASS,
  [B.COBBLE]: B.STONE,
  [B.CLAY]: B.BRICK,
  [B.WET_SPONGE]: B.SPONGE,
  [B.LOG]: I.COAL,
  [B.BIRCH_LOG]: I.COAL,
  [B.SPRUCE_LOG]: I.COAL,
  [B.CHERRY_LOG]: I.COAL,
  [I.RAW_PORKCHOP]: I.COOKED_PORKCHOP,
  [I.RAW_BEEF]: I.COOKED_BEEF,
  [I.RAW_MUTTON]: I.COOKED_MUTTON,
  [I.RAW_CHICKEN]: I.COOKED_CHICKEN,
};

const FUEL_BURN_TIME = {
  [I.LAVA_BUCKET]: 1000,
  [I.COAL]: 80,
  [I.BLAZE_ROD]: 120,
  [B.PLANKS]: 15,
  [B.CHERRY_PLANKS]: 15,
  [B.FOX_PLANKS]: 15,
  [B.LOG]: 15,
  [B.BIRCH_LOG]: 15,
  [B.SPRUCE_LOG]: 15,
  [B.CHERRY_LOG]: 15,
  [B.FOX_LOG]: 15,
  [B.CRAFTING_TABLE]: 15,
  [B.CHEST]: 15,
  [B.OAK_FENCE]: 15,
  [B.BOOKSHELF]: 15,
  [I.STICK]: 5,
  [B.OAK_SAPLING]: 5,
  [B.BIRCH_SAPLING]: 5,
  [B.SPRUCE_SAPLING]: 5,
  [B.CHERRY_SAPLING]: 5,
};
const SMELT_DURATION = 8.0; // секунд на 1 предмет

function getContainerKey(x, y, z) {
  return `${currentDimension}:${x},${y},${z}`;
}

function getOrCreateFurnace(x, y, z) {
  const key = getContainerKey(x, y, z);
  let f = furnaceStates.get(key);
  if (!f) {
    f = {
      dim: currentDimension,
      x, y, z,
      slots: [null, null, null], // 0: input, 1: fuel, 2: output
      burnTime: 0,
      burnMax: 0,
      cookTime: 0,
    };
    furnaceStates.set(key, f);
  }
  return { key, f };
}

function getOrCreateChest(x, y, z, isMinecart = false) {
  const key = getContainerKey(x, y, z);
  let slots = chestInventories.get(key);
  if (!slots) {
    slots = new Array(27).fill(null);
    /* Если сундук сгенерирован в мире (деревня/шахта/крепость) — наполняем лутом при первом открытии */
    const lootKey = `${x},${y},${z}`;
    if (!lootedChests.has(lootKey)) {
      lootedChests.add(lootKey);
      const ck = `${Math.floor(x / CHUNK_SIZE)},${Math.floor(z / CHUNK_SIZE)}`;
      const isNatural = !edits.has(ck) || isMinecart;
      if (isNatural || isMinecart) {
        const pool = isMinecart
          ? [
              [I.RAW_IRON, 4], [I.COAL, 6], [B.RAIL, 8], [B.TORCH, 6],
              [I.RAW_GOLD, 3], [I.BREAD, 3], [I.WHEAT_SEEDS, 4], [I.DIAMOND, 1],
            ]
          : [
              [I.BREAD, 4], [I.APPLE, 3], [I.WHEAT, 5], [I.COAL, 5],
              [I.IRON_INGOT, 2], [I.EMERALD, 1], [I.WHEAT_SEEDS, 4], [B.TORCH, 6],
            ];
        const rolls = 3 + ((Math.abs(x * 31 + z * 17 + y * 13) % 4));
        for (let r = 0; r < rolls; r++) {
          const pick = pool[Math.floor(Math.random() * pool.length)];
          const pos = Math.floor(Math.random() * 27);
          if (!slots[pos]) slots[pos] = makeStack(pick[0], 1 + Math.floor(Math.random() * pick[1]));
        }
      }
    }
    chestInventories.set(key, slots);
  }
  return { key, slots };
}

function openChestUI(x, y, z, isMinecart = false) {
  const { key } = getOrCreateChest(x, y, z, isMinecart);
  activeChestKey = key;
  activeFurnaceKey = null;
  inventoryOpen = false;
  hideOverlay(ui.inventory);
  hideOverlay(ui.furnaceModal);
  if (ui.chestTitle) ui.chestTitle.textContent = isMinecart ? 'Вагонетка с сундуком' : 'Сундук';
  if (typeof playChestSound === 'function') playChestSound(true);
  if (typeof spawnBlockParticles === 'function') spawnBlockParticles(x, y + 0.55, z, B.PLANKS, 7);
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  playing = false;
  showOverlay(ui.chestModal);
  renderChestUI();
  updateCursorSlotEl();
}

function openFurnaceUI(x, y, z) {
  const { key } = getOrCreateFurnace(x, y, z);
  activeFurnaceKey = key;
  activeChestKey = null;
  inventoryOpen = false;
  hideOverlay(ui.inventory);
  hideOverlay(ui.chestModal);
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  playing = false;
  showOverlay(ui.furnaceModal);
  renderFurnaceUI();
  updateCursorSlotEl();
}

function closeContainerModals(returnToPlay = true) {
  const wasChest = !!activeChestKey;
  if (cursorItem) {
    addToInventory(cursorItem.id, cursorItem.count, cursorItem.dur);
    cursorItem = null;
  }
  activeChestKey = null;
  activeFurnaceKey = null;
  endInvDrag();
  hideOverlay(ui.chestModal);
  hideOverlay(ui.furnaceModal);
  updateCursorSlotEl();
  if (wasChest && typeof playChestSound === 'function') playChestSound(false);
  scheduleSave();
  if (returnToPlay && started && !dead) {
    if (unlockedPlay) playing = true;
    else requestLock();
  }
}

function renderChestUI() {
  if (!activeChestKey || !ui.chestGrid) return;
  const slots = chestInventories.get(activeChestKey);
  if (!slots) return;
  ui.chestGrid.innerHTML = '';
  for (let i = 0; i < 27; i++) {
    const el = document.createElement('div');
    el.className = 'inv-slot';
    renderSlotVisual(el, slots[i]);
    bindSurvivalSlotEvents(el, slots, i);
    ui.chestGrid.append(el);
  }
  if (ui.chestBackpackGrid) {
    ui.chestBackpackGrid.innerHTML = '';
    for (let i = 9; i < 36; i++) {
      const el = document.createElement('div');
      el.className = 'inv-slot';
      renderSlotVisual(el, invSlots[i]);
      bindSurvivalSlotEvents(el, invSlots, i);
      ui.chestBackpackGrid.append(el);
    }
  }
  if (ui.chestHotbarGrid) {
    ui.chestHotbarGrid.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const el = document.createElement('div');
      el.className = 'inv-slot';
      renderSlotVisual(el, invSlots[i], i + 1);
      bindSurvivalSlotEvents(el, invSlots, i);
      ui.chestHotbarGrid.append(el);
    }
  }
}

function renderFurnaceUI() {
  if (!activeFurnaceKey) return;
  const f = furnaceStates.get(activeFurnaceKey);
  if (!f) return;

  if (ui.furnaceInputSlot) {
    const el = ui.furnaceInputSlot.cloneNode(false);
    ui.furnaceInputSlot.replaceWith(el);
    ui.furnaceInputSlot = el;
    renderSlotVisual(el, f.slots[0]);
    bindSurvivalSlotEvents(el, f.slots, 0);
  }
  if (ui.furnaceFuelSlot) {
    const el = ui.furnaceFuelSlot.cloneNode(false);
    ui.furnaceFuelSlot.replaceWith(el);
    ui.furnaceFuelSlot = el;
    renderSlotVisual(el, f.slots[1]);
    bindSurvivalSlotEvents(el, f.slots, 1, (st) => !!(FUEL_BURN_TIME[st.id]));
  }
  if (ui.furnaceOutputSlot) {
    const el = ui.furnaceOutputSlot.cloneNode(false);
    ui.furnaceOutputSlot.replaceWith(el);
    ui.furnaceOutputSlot = el;
    renderSlotVisual(el, f.slots[2]);
    bindSurvivalSlotEvents(el, f.slots, 2, () => false);
  }
  updateFurnaceBarsUI(f);

  if (ui.furnaceBackpackGrid) {
    ui.furnaceBackpackGrid.innerHTML = '';
    for (let i = 9; i < 36; i++) {
      const el = document.createElement('div');
      el.className = 'inv-slot';
      renderSlotVisual(el, invSlots[i]);
      bindSurvivalSlotEvents(el, invSlots, i);
      ui.furnaceBackpackGrid.append(el);
    }
  }
  if (ui.furnaceHotbarGrid) {
    ui.furnaceHotbarGrid.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const el = document.createElement('div');
      el.className = 'inv-slot';
      renderSlotVisual(el, invSlots[i], i + 1);
      bindSurvivalSlotEvents(el, invSlots, i);
      ui.furnaceHotbarGrid.append(el);
    }
  }
}

function updateFurnaceBarsUI(f) {
  if (ui.furnaceFlameFill) {
    const pct = f.burnMax > 0 ? clamp((f.burnTime / f.burnMax) * 100, 0, 100) : 0;
    ui.furnaceFlameFill.style.height = `${Math.round(pct)}%`;
  }
  if (ui.furnaceProgFill) {
    const pct = clamp((f.cookTime / SMELT_DURATION) * 100, 0, 100);
    ui.furnaceProgFill.style.width = `${Math.round(pct)}%`;
  }
}

function updateFurnaces(dt) {
  if (furnaceStates.size === 0) return;
  for (const [key, f] of furnaceStates) {
    const inp = f.slots[0];
    const fuel = f.slots[1];
    const out = f.slots[2];
    const resultId = inp ? SMELT_RECIPES[inp.id] : 0;
    const canSmelt = !!(resultId && (!out || (out.id === resultId && out.count < getMaxStack(resultId))));
    const wasLit = f.burnTime > 0;

    if (f.burnTime > 0) {
      f.burnTime = Math.max(0, f.burnTime - dt);
    }

    if (f.burnTime <= 0 && canSmelt && fuel && FUEL_BURN_TIME[fuel.id]) {
      f.burnMax = FUEL_BURN_TIME[fuel.id];
      f.burnTime = f.burnMax;
      fuel.count--;
      if (fuel.count <= 0) f.slots[1] = null;
      if (key === activeFurnaceKey) renderFurnaceUI();
    }

    if (f.burnTime > 0 && canSmelt) {
      f.cookTime += dt;
      if (f.cookTime >= SMELT_DURATION) {
        f.cookTime = 0;
        inp.count--;
        if (inp.count <= 0) f.slots[0] = null;
        if (!f.slots[2]) f.slots[2] = makeStack(resultId, 1);
        else f.slots[2].count++;
        if (key === activeFurnaceKey) renderFurnaceUI();
        scheduleSave();
      }
    } else if (!canSmelt) {
      f.cookTime = 0;
    }

    const isLit = f.burnTime > 0;
    if (isLit !== wasLit && f.dim === currentDimension) {
      const curBlock = getBlock(f.x, f.y, f.z);
      if (curBlock === B.FURNACE || curBlock === B.FURNACE_LIT) {
        setBlock(f.x, f.y, f.z, isLit ? B.FURNACE_LIT : B.FURNACE);
      }
    }
    if (key === activeFurnaceKey) updateFurnaceBarsUI(f);
  }
}
