'use strict';

/* ============================================================
   CUBECRAFT — Хотбар, творческий инвентарь (drag-drop), сердца, броня, F3 и initUI
   ============================================================ */

function buildHotbarUI() {
  ui.hotbar.innerHTML = '';
  for (let i = 0; i < 9; i++) {
    const slotEl = document.createElement('div');
    slotEl.className = 'slot';

    const num = document.createElement('span');
    num.className = 'num';
    num.textContent = String(i + 1);

    const icon = document.createElement('canvas');
    icon.width = icon.height = 48;

    const countEl = document.createElement('span');
    countEl.className = 'slot-count';

    const durBar = document.createElement('div');
    durBar.className = 'dur-bar hidden';
    const durFill = document.createElement('div');
    durFill.className = 'dur-fill';
    durBar.append(durFill);

    slotEl.append(icon, num, countEl, durBar);
    ui.hotbar.append(slotEl);
  }
}

function renderHotbar() {
  if (!ui.hotbar) return;
  Array.from(ui.hotbar.children).forEach((el, i) => {
    el.classList.toggle('selected', i === slot);
    const id = isCreative() ? hotbar[i] : (invSlots[i] ? invSlots[i].id : 0);
    drawIcon(el.querySelector('canvas'), id);
    const cnt = el.querySelector('.slot-count');
    const durBar = el.querySelector('.dur-bar');
    if (cnt) {
      cnt.textContent = (!isCreative() && invSlots[i] && invSlots[i].count > 1)
        ? String(invSlots[i].count) : '';
    }
    if (durBar) {
      const st = !isCreative() ? invSlots[i] : null;
      const it = st ? ITEMS.get(st.id) : null;
      if (it && it.durability && st.dur !== undefined && st.dur < it.durability) {
        durBar.classList.remove('hidden');
        const fill = durBar.querySelector('.dur-fill');
        const pct = clamp(st.dur / it.durability, 0, 1);
        if (fill) {
          fill.style.width = `${Math.round(pct * 100)}%`;
          fill.style.background = pct > 0.5 ? '#6ee05a' : pct > 0.25 ? '#f0c442' : '#e5484d';
        }
      } else {
        durBar.classList.add('hidden');
      }
    }
  });
}

function playPickItemSound(id) {
  if (!id) return;
  if (isSpawnEgg(id)) playSound('spawnEgg');
  else if (id === ITEM_WATER_BUCKET) playBlockSound('place', B.WATER);
  else playBlockSound('place', BLOCKS[id] ? id : B.IRON_BLOCK);
}

function setCreativeHotbarSlot(index, itemId) {
  if (index < 0 || index >= 9) return;
  hotbar[index] = isHotbarItemValid(itemId) ? itemId : 0;
  scheduleSave();
  renderHotbar();
  renderCreativeHotbar();
  renderInventory();
  updateHandBlock();
  if (itemId) {
    showToast(getItemName(itemId));
    playPickItemSound(itemId);
  }
}

function renderCreativeHotbar() {
  if (!ui.creativeHotbarGrid) return;
  ui.creativeHotbarGrid.innerHTML = '';
  for (let i = 0; i < 9; i++) {
    const el = document.createElement('div');
    el.className = 'inv-slot' + (i === slot ? ' selected-hotbar' : '');
    const id = hotbar[i] || 0;
    renderSlotVisual(el, id ? { id, count: 1 } : null, i + 1);
    el.draggable = !!id;

    el.addEventListener('dragstart', (e) => {
      if (!hotbar[i]) { e.preventDefault(); return; }
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', `slot:${i}:${hotbar[i]}`);
    });
    el.addEventListener('dragover', (e) => {
      e.preventDefault();
      el.classList.add('drag-over');
    });
    el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
    el.addEventListener('drop', (e) => {
      e.preventDefault();
      el.classList.remove('drag-over');
      const payload = e.dataTransfer ? e.dataTransfer.getData('text/plain') : '';
      if (payload.startsWith('slot:')) {
        const parts = payload.split(':');
        const fromIdx = Number(parts[1]);
        const draggedId = Number(parts[2]);
        if (Number.isInteger(fromIdx) && fromIdx >= 0 && fromIdx < 9 && fromIdx !== i) {
          const prev = hotbar[i];
          hotbar[i] = draggedId;
          hotbar[fromIdx] = prev;
          creativePickedId = 0;
          updateCursorSlotEl();
          scheduleSave();
          renderHotbar();
          renderCreativeHotbar();
          renderInventory();
          updateHandBlock();
          playPickItemSound(draggedId);
        }
      } else {
        const droppedId = Number(payload) || creativePickedId;
        if (droppedId) {
          creativePickedId = 0;
          updateCursorSlotEl();
          setCreativeHotbarSlot(i, droppedId);
        }
      }
    });

    el.addEventListener('mouseenter', () => {
      hoveredInvTarget = { kind: 'creativeHotbar', idx: i };
    });
    el.addEventListener('mouseleave', () => {
      if (hoveredInvTarget && hoveredInvTarget.kind === 'creativeHotbar' && hoveredInvTarget.idx === i) {
        hoveredInvTarget = null;
      }
    });

    el.addEventListener('mousedown', (e) => {
      e.preventDefault();
      if (e.button === 1) {
        if (hotbar[i]) {
          creativePickedId = hotbar[i];
          if (ui.cursorSlot) {
            ui.cursorSlot.style.left = e.clientX + 'px';
            ui.cursorSlot.style.top = e.clientY + 'px';
          }
          updateCursorSlotEl();
          renderInventory();
          playPickItemSound(creativePickedId);
        }
        return;
      }
      if (e.button === 2) {
        if (creativePickedId) {
          creativePickedId = 0;
          updateCursorSlotEl();
          renderInventory();
        } else {
          setCreativeHotbarSlot(i, 0);
        }
        return;
      }
      if (e.button !== 0) return;
      if (e.shiftKey) {
        setCreativeHotbarSlot(i, 0);
        return;
      }
      if (creativePickedId) {
        const prev = hotbar[i] || 0;
        const putId = creativePickedId;
        creativePickedId = (prev && prev !== putId) ? prev : 0;
        if (ui.cursorSlot && creativePickedId) {
          ui.cursorSlot.style.left = e.clientX + 'px';
          ui.cursorSlot.style.top = e.clientY + 'px';
        }
        updateCursorSlotEl();
        setCreativeHotbarSlot(i, putId);
      } else if (hotbar[i]) {
        creativePickedId = hotbar[i];
        hotbar[i] = 0;
        if (ui.cursorSlot) {
          ui.cursorSlot.style.left = e.clientX + 'px';
          ui.cursorSlot.style.top = e.clientY + 'px';
        }
        scheduleSave();
        updateCursorSlotEl();
        renderHotbar();
        renderCreativeHotbar();
        renderInventory();
        updateHandBlock();
      }
    });

    ui.creativeHotbarGrid.append(el);
  }
}

function showItemTooltip(text, x, y) {
  if (!ui.itemTooltip) return;
  if (!text) {
    ui.itemTooltip.classList.add('hidden');
    return;
  }
  ui.itemTooltip.textContent = text;
  ui.itemTooltip.classList.remove('hidden');
  if (Number.isFinite(x) && Number.isFinite(y)) {
    const pad = 14;
    const maxW = (typeof window !== 'undefined' ? window.innerWidth : 1280) - 240;
    ui.itemTooltip.style.left = Math.min(x + pad, maxW) + 'px';
    ui.itemTooltip.style.top = Math.max(8, y - 34) + 'px';
  }
}

function hideItemTooltip() {
  if (ui.itemTooltip) ui.itemTooltip.classList.add('hidden');
}

function addInventoryItem(id, labelText, titleText) {
  const btn = document.createElement('button');
  btn.className = 'inv-item';
  btn.dataset.id = String(id);
  btn.dataset.tooltip = titleText || labelText;
  btn.setAttribute('aria-label', titleText || labelText);
  btn.draggable = true;

  const icon = document.createElement('canvas');
  icon.width = icon.height = 48;
  drawIcon(icon, id);

  btn.append(icon);
  btn.addEventListener('dragstart', (e) => {
    e.dataTransfer.effectAllowed = 'copy';
    e.dataTransfer.setData('text/plain', String(id));
    creativePickedId = id;
    hideItemTooltip();
    renderInventory();
  });
  btn.addEventListener('dragend', () => {
    creativePickedId = 0;
    updateCursorSlotEl();
    renderInventory();
  });
  btn.addEventListener('mouseenter', (e) => {
    hoveredInvTarget = { kind: 'catalog', id };
    showItemTooltip(titleText || labelText, e.clientX, e.clientY);
  });
  btn.addEventListener('mousemove', (e) => {
    showItemTooltip(titleText || labelText, e.clientX, e.clientY);
  });
  btn.addEventListener('mouseleave', () => {
    if (hoveredInvTarget && hoveredInvTarget.kind === 'catalog' && hoveredInvTarget.id === id) {
      hoveredInvTarget = null;
    }
    hideItemTooltip();
  });
  btn.addEventListener('click', (e) => {
    if (e.shiftKey) {
      let targetIdx = hotbar.indexOf(0);
      if (targetIdx < 0) targetIdx = slot;
      creativePickedId = 0;
      updateCursorSlotEl();
      setCreativeHotbarSlot(targetIdx, id);
      return;
    }
    creativePickedId = creativePickedId === id ? 0 : id;
    if (ui.cursorSlot && creativePickedId) {
      ui.cursorSlot.style.left = e.clientX + 'px';
      ui.cursorSlot.style.top = e.clientY + 'px';
    }
    updateCursorSlotEl();
    renderInventory();
    if (creativePickedId) playPickItemSound(id);
  });

  ui.invGrid.append(btn);
}

function getCreativeTabs() {
  return [
    { cat: 'all', name: 'Все предметы', iconId: B.BOOKSHELF },
    { cat: 'build', name: 'Строительные блоки', iconId: B.BRICK },
    { cat: 'nature', name: 'Природные блоки', iconId: B.GRASS },
    { cat: 'tools', name: 'Инструменты и оружие', iconId: I.DIAMOND_PICKAXE },
    { cat: 'armor', name: 'Броня и снаряжение', iconId: I.DIAMOND_CHESTPLATE },
    { cat: 'special', name: 'Особые и механизмы', iconId: B.TNT },
    { cat: 'mobs', name: 'Яйца призыва мобов', iconId: MOB_TYPE_TO_EGG.get('creeper') || B.JACK_LANTERN },
    { cat: 'survival', name: 'Инвентарь выживания', iconId: B.CRAFTING_TABLE, isSurvival: true },
  ];
}

function buildCreativeTabsUI() {
  if (!ui.invTabs) return;
  ui.invTabs.innerHTML = '';
  const tabs = getCreativeTabs();
  for (const tab of tabs) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'inv-tab-btn' + (tab.isSurvival ? ' survival-tab' : '') + (invCategory === tab.cat ? ' active' : '');
    btn.dataset.cat = tab.cat;
    btn.title = tab.name;
    btn.setAttribute('aria-label', tab.name);
    const icon = document.createElement('canvas');
    icon.width = icon.height = 32;
    drawIcon(icon, tab.iconId);
    btn.append(icon);
    ui.invTabs.append(btn);
  }
  const activeTab = tabs.find((t) => t.cat === invCategory) || tabs[0];
  if (ui.invCategoryTitle && activeTab) ui.invCategoryTitle.textContent = activeTab.name;
}

function syncSurvivalHotbarFromCreative() {
  for (let i = 0; i < 9; i++) {
    const id = hotbar[i] || 0;
    if (!id) {
      invSlots[i] = null;
    } else if (!invSlots[i] || invSlots[i].id !== id) {
      invSlots[i] = makeStack(id, 1);
    }
  }
}

function switchCreativeCategory(cat) {
  const tabs = getCreativeTabs();
  const target = tabs.find((t) => t.cat === cat) || tabs[0];
  if (invCategory === 'survival' && target.cat !== 'survival') {
    endInvDrag();
    returnCraftSlotsToBag();
    syncHotbarFromSurvival();
  }
  invCategory = target.cat;
  hoveredInvTarget = null;

  if (ui.invTabs) {
    for (const el of ui.invTabs.children) {
      el.classList.toggle('active', el.dataset.cat === invCategory);
    }
  }
  if (ui.invCategoryTitle) ui.invCategoryTitle.textContent = target.name;

  const showSurv = invCategory === 'survival';
  if (ui.invGrid) ui.invGrid.classList.toggle('hidden', showSurv);
  if (ui.invSearch) ui.invSearch.classList.toggle('hidden', showSurv);
  if (ui.creativeHotbarWrap) ui.creativeHotbarWrap.classList.toggle('hidden', showSurv);

  if (showSurv) {
    creativePickedId = 0;
    syncSurvivalHotbarFromCreative();
    if (ui.survivalInvView) ui.survivalInvView.classList.remove('hidden');
    renderSurvivalUI();
  } else {
    if (ui.survivalInvView) ui.survivalInvView.classList.add('hidden');
    buildInventoryUI();
    renderCreativeHotbar();
  }

  updateCursorSlotEl();
  renderHotbar();
  updateHandBlock();
}

function buildInventoryUI() {
  if (!ui.invGrid) return;
  if (invCategory === 'survival') return;
  ui.invGrid.innerHTML = '';
  const q = invSearchQuery.trim().toLowerCase();

  if (invCategory !== 'mobs' && invCategory !== 'tools' && invCategory !== 'armor') {
    for (const def of BLOCKS) {
      if (!def || def.id === B.AIR || !def.placeable) continue;
      if (invCategory !== 'all' && def.cat !== invCategory) continue;
      if (q && !def.name.toLowerCase().includes(q)) continue;
      addInventoryItem(def.id, def.name, def.name);
    }
  }

  for (const it of ITEMS.values()) {
    if (invCategory !== 'all' && it.cat !== invCategory) continue;
    if (q && !it.name.toLowerCase().includes(q)) continue;
    addInventoryItem(it.id, it.name, it.name);
  }

  if (invCategory === 'all' || invCategory === 'mobs') {
    const matchingEggs = [];
    for (const egg of SPAWN_EGGS.values()) {
      if (q && !egg.name.toLowerCase().includes(q)) continue;
      matchingEggs.push(egg);
    }
    if (matchingEggs.length > 0) {
      if (invCategory === 'all' && ui.invGrid.children.length > 0) {
        const header = document.createElement('div');
        header.className = 'inv-section';
        header.textContent = 'Яйца призыва мобов';
        ui.invGrid.append(header);
      }
      for (const egg of matchingEggs) {
        addInventoryItem(egg.id, egg.name, egg.name);
      }
    }
  }

  renderInventory();
}

function renderInventory() {
  if (!ui.invGrid) return;
  for (const el of ui.invGrid.children) {
    if (!el.dataset.id) continue;
    const itemId = Number(el.dataset.id);
    el.classList.toggle('picked', creativePickedId !== 0 && itemId === creativePickedId);
    el.classList.toggle('active', hotbar.includes(itemId));
  }
}

function buildArmorBarUI() {
  if (!ui.armorBar) return;
  ui.armorBar.innerHTML = '';
  for (let i = 0; i < 10; i++) {
    const p = document.createElement('span');
    p.className = 'armor-pip';
    p.textContent = '🛡';
    ui.armorBar.append(p);
  }
  renderArmorBar();
}

function renderArmorBar() {
  if (!ui.armorBar) return;
  const def = getArmorDefense();
  const show = !isCreative() && def > 0;
  ui.armorBar.classList.toggle('hidden', !show);
  if (!show) return;
  const children = ui.armorBar.children;
  for (let i = 0; i < 10; i++) {
    const v = clamp(def - i * 2, 0, 2);
    children[i].className = 'armor-pip' + (v >= 2 ? ' full' : v >= 1 ? ' half' : '');
  }
}

function buildBubblesUI() {
  if (!ui.bubbles) return;
  ui.bubbles.innerHTML = '';
  for (let i = 0; i < 10; i++) {
    const b = document.createElement('span');
    b.className = 'bubble full';
    b.textContent = '●';
    ui.bubbles.append(b);
  }
  renderBubbles();
}

function renderBubbles() {
  if (!ui.bubbles || !player) return;
  const show = !isCreative() && !player.flying && (player.headInWater || player.oxygen < player.maxOxygen - 0.05);
  ui.bubbles.classList.toggle('hidden', !show);
  if (!show) return;
  const filled = Math.ceil((player.oxygen / player.maxOxygen) * 10);
  const children = ui.bubbles.children;
  for (let i = 0; i < 10; i++) {
    children[i].className = 'bubble' + (i < filled ? ' full' : '');
  }
}

function buildHeartsUI() {
  ui.hearts.innerHTML = '';
  for (let i = 0; i < 10; i++) {
    const heart = document.createElement('span');
    heart.className = 'heart';
    heart.textContent = '♥';
    ui.hearts.append(heart);
  }
  renderHearts();
}

function renderHearts(pulse = false) {
  if (!ui.hearts || !player) return;
  ui.hearts.classList.toggle('hidden', isCreative());
  if (isCreative()) return;
  const hearts = ui.hearts.children;
  for (let i = 0; i < 10; i++) {
    const value = clamp(player.health - i * 2, 0, 2);
    hearts[i].className = 'heart' + (value >= 2 ? ' full' : value >= 1 ? ' half' : '') + (pulse ? ' pulse' : '');
  }
  if (pulse) {
    setTimeout(() => {
      for (const h of hearts) h.classList.remove('pulse');
    }, 160);
  }
}

function showToast(text) {
  if (!ui.toast) return;
  ui.toast.textContent = text;
  ui.toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ui.toast.classList.remove('visible'), 1300);
}

const sweetiePortraitCache = new Map();

function getSweetiePortraitCanvas(mood = 'normal') {
  const key = mood || 'normal';
  if (sweetiePortraitCache.has(key)) return sweetiePortraitCache.get(key);

  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d');

  /* Тёплый фирменный градиентный фон Свити Фокс */
  const bg = ctx.createRadialGradient(48, 44, 6, 48, 48, 62);
  if (key === 'angry') {
    bg.addColorStop(0, '#5a1e22');
    bg.addColorStop(1, '#1e0c14');
  } else if (key === 'sad') {
    bg.addColorStop(0, '#44224a');
    bg.addColorStop(1, '#1b0e1e');
  } else if (key === 'happy') {
    bg.addColorStop(0, '#6a263f');
    bg.addColorStop(1, '#26101e');
  } else {
    bg.addColorStop(0, '#5c2824');
    bg.addColorStop(1, '#200f18');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 96, 96);

  /* Длинные локоны волос по бокам (чёрный -> огненно-рыжий омбре) */
  const hairGrad = ctx.createLinearGradient(0, 30, 0, 96);
  hairGrad.addColorStop(0, '#17131c');
  hairGrad.addColorStop(0.58, '#4e1f18');
  hairGrad.addColorStop(1, '#eb6e24');
  ctx.fillStyle = hairGrad;
  ctx.fillRect(10, 34, 14, 62);
  ctx.fillRect(72, 34, 14, 62);
  ctx.fillRect(16, 76, 64, 20);

  /* Пушистые 3D-ушки лисы сверху */
  const drawEar = (side) => {
    ctx.save();
    ctx.translate(side < 0 ? 27 : 69, 28);
    ctx.rotate(side * 0.22);
    /* Наружный рыжий мех */
    ctx.fillStyle = '#eb6e24';
    ctx.beginPath();
    ctx.moveTo(-12, 8);
    ctx.lineTo(0, -20);
    ctx.lineTo(12, 8);
    ctx.closePath();
    ctx.fill();
    /* Тёмный кончик ушка */
    ctx.fillStyle = '#1b141c';
    ctx.beginPath();
    ctx.moveTo(-5, -9);
    ctx.lineTo(0, -20);
    ctx.lineTo(5, -9);
    ctx.closePath();
    ctx.fill();
    /* Кремовый пух внутри */
    ctx.fillStyle = '#ffe5cc';
    ctx.beginPath();
    ctx.moveTo(-6, 6);
    ctx.lineTo(0, -9);
    ctx.lineTo(6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawEar(-1);
  drawEar(1);

  /* Само квадратное лицо Свити Фокс с нужной эмоцией из MOB_TEX_PAINTERS */
  const faceTexName = key === 'sad' ? 'sfox_face_sad'
    : key === 'smug' ? 'sfox_face_smug'
      : key === 'happy' ? 'sfox_face_happy'
        : key === 'angry' ? 'sfox_face_angry'
          : 'sfox_face';
  if (typeof MOB_TEX_PAINTERS !== 'undefined' && MOB_TEX_PAINTERS[faceTexName]) {
    const fc = document.createElement('canvas');
    fc.width = fc.height = 512;
    const fctx = fc.getContext('2d');
    let hash = 1337;
    for (let i = 0; i < faceTexName.length; i++) hash = Math.imul(hash, 31) + faceTexName.charCodeAt(i);
    MOB_TEX_PAINTERS[faceTexName](fctx, mulberry32(hash));
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(fc, 18, 28, 60, 60);
  }

  /* Тонкая рамка-блик вокруг лица */
  ctx.strokeStyle = 'rgba(255, 198, 160, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(18.5, 28.5, 59, 59);

  sweetiePortraitCache.set(key, c);
  return c;
}

function showSweetieDialogue(text, opts = {}) {
  if (!ui.sweetieDialogue) {
    showToast(text);
    return;
  }
  const mood = opts.mood || 'normal';
  const speaker = opts.speaker || 'Свити Фокс';
  const action = opts.action || '';
  const duration = Number.isFinite(opts.duration) ? opts.duration : 3800;

  if (ui.sweetieDlgSpeaker) ui.sweetieDlgSpeaker.textContent = speaker;
  if (ui.sweetieDlgAction) ui.sweetieDlgAction.textContent = action;
  if (ui.sweetieDlgText) ui.sweetieDlgText.textContent = text;

  if (ui.sweetieDlgPortrait) {
    const pctx = ui.sweetieDlgPortrait.getContext('2d');
    const src = getSweetiePortraitCanvas(mood);
    pctx.clearRect(0, 0, ui.sweetieDlgPortrait.width, ui.sweetieDlgPortrait.height);
    pctx.imageSmoothingEnabled = false;
    pctx.drawImage(src, 0, 0, ui.sweetieDlgPortrait.width, ui.sweetieDlgPortrait.height);
  }

  ui.sweetieDialogue.classList.remove('mood-normal', 'mood-happy', 'mood-smug', 'mood-sad', 'mood-angry');
  ui.sweetieDialogue.classList.add('mood-' + mood, 'visible');

  clearTimeout(sweetieDialogueTimer);
  sweetieDialogueTimer = setTimeout(() => {
    if (ui.sweetieDialogue) ui.sweetieDialogue.classList.remove('visible');
  }, duration);
}

function selectSlot(i) {
  slot = ((i % 9) + 9) % 9;
  renderHotbar();
  renderInventory();
  updateHandBlock();
  scheduleSave();
  const label = getItemName(hotbar[slot]);
  if (label) showToast(label);
}

function openInventory(craftSize = 2) {
  if (!playing || dead) return;
  inventoryOpen = true;
  playing = false;
  creativePickedId = 0;
  hoveredInvTarget = null;
  endInvDrag();
  craftingSize = craftSize === 3 ? 3 : 2;
  if (document.pointerLockElement) document.exitPointerLock();

  if (isCreative()) {
    if (ui.creativeInvView) ui.creativeInvView.classList.remove('hidden');
    if (ui.invTitle) ui.invTitle.textContent = 'Инвентарь (Творческий)';
    switchCreativeCategory(craftingSize === 3 ? 'survival' : (invCategory || 'all'));
  } else {
    if (ui.creativeInvView) ui.creativeInvView.classList.add('hidden');
    if (ui.survivalInvView) ui.survivalInvView.classList.remove('hidden');
    renderSurvivalUI();
  }
  updateCursorSlotEl();
  showOverlay(ui.inventory);
}

function closeInventory() {
  endInvDrag();
  hoveredInvTarget = null;
  if (isSurvivalInvActive()) returnCraftSlotsToBag();
  creativePickedId = 0;
  inventoryOpen = false;
  updateCursorSlotEl();
  hideOverlay(ui.inventory);
  if (started && !dead) {
    if (unlockedPlay) {
      playing = true;
    } else {
      requestLock();
      setTimeout(() => {
        if (!document.pointerLockElement && !dead && !inventoryOpen && !unlockedPlay) showOverlay(ui.pause);
      }, 300);
    }
  }
}

function compassString(yaw) {
  const dirs = ['С', 'СЗ', 'З', 'ЮЗ', 'Ю', 'ЮВ', 'В', 'СВ'];
  const norm = (((yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
  const idx = Math.round(norm / (Math.PI / 4)) % 8;
  return dirs[idx];
}

function updateDebug() {
  if (!ui.debug || !player || ui.debug.classList.contains('hidden')) return;
  const p = player.pos;
  const bx = Math.floor(p.x), by = Math.floor(p.y), bz = Math.floor(p.z);
  const cx = Math.floor(bx / CHUNK_SIZE), cz = Math.floor(bz / CHUNK_SIZE);
  const mode = player.flying ? 'полёт' : player.inWater ? 'плавание' : player.onGround ? 'ходьба' : 'падение';
  const biome = biomeNameAt(bx, bz, terrainHeight(bx, bz));
  const gmStr = isCreative() ? 'Творческий' : 'Выживание';
  const diffName = (typeof getDifficultyPreset === 'function') ? getDifficultyPreset().name : 'Обычная';
  const dimStr = currentDimension === 'nether' ? 'minecraft:the_nether' : currentDimension === 'sweetie_fox' ? 'foxcraft:sweetie_fox' : 'minecraft:overworld';
  const target = currentMob
    ? `${currentMob.def.name} (${Math.ceil(currentMob.health)}/${currentMob.maxHealth})`
    : currentHit && BLOCKS[currentHit.id]
      ? `${BLOCKS[currentHit.id].name} [${currentHit.x}, ${currentHit.y}, ${currentHit.z}]`
      : '—';
  const village = nearestVillageInfo(bx, bz);
  const leftLines = [
    `FOXCRAFT 1.0 (${gmStr} / ${diffName})`,
    `${fps} fps  C: ${chunks.size}  D: ${renderDistance}`,
    `E: ${mobs.length}  Dim: ${dimStr}`,
    `XYZ: ${p.x.toFixed(3)} / ${p.y.toFixed(5)} / ${p.z.toFixed(3)}`,
    `Block: ${bx} ${by} ${bz}`,
    `Chunk: ${((bx % 16) + 16) % 16} ${by} ${((bz % 16) + 16) % 16} in ${cx} ${cz}`,
    `Facing: ${compassString(player.yaw)} (${((player.yaw * 180 / Math.PI) % 360).toFixed(1)} / ${(player.pitch * 180 / Math.PI).toFixed(1)})`,
    `Biome: ${biome}`,
    `Time: ${clockString()}  Move: ${mode}`,
  ];
  const rightLines = [
    `Seed: ${seed}`,
    `Target: ${target}`,
    `HP: ${Math.ceil(player.health)}/20  Food: ${Math.ceil(player.hunger !== undefined ? player.hunger : 20)}/20`,
    village && village.dist <= 260 ? `Village: ${Math.round(village.dist)}m (${village.v.vx}, ${village.v.vz})` : '',
  ].filter(Boolean);

  ui.debug.innerHTML =
    `<div class="f3-col f3-left">${leftLines.map((l) => `<div class="f3-line">${l}</div>`).join('')}</div>` +
    `<div class="f3-col f3-right">${rightLines.map((l) => `<div class="f3-line">${l}</div>`).join('')}</div>`;
}

function updateHUD(dt) {
  fpsFrames++;
  fpsTime += dt;
  if (fpsTime >= 0.5) {
    fps = Math.round(fpsFrames / fpsTime);
    fpsFrames = 0;
    fpsTime = 0;
  }

  hudTimer += dt;
  if (hudTimer > 0.15) {
    hudTimer = 0;
    updateDebug();
  }

  if (ui.mobBar) {
    if (currentMob && currentMob.alive && playing && !inventoryOpen && !dead) {
      ui.mobBar.classList.remove('hidden');
      if (currentMob.def && currentMob.def.isCompanion) {
        const lvl = currentMob.companionLevel || 1;
        const aff = currentMob.companionAffinity || 0;
        if (ui.mobBarName) ui.mobBarName.textContent = `${currentMob.def.name} · Ур. ${lvl}/10 · Отношения ${aff}%`;
        if (ui.mobBarFill) ui.mobBarFill.style.width = `${clamp(aff, 6, 100)}%`;
      } else {
        const hp = Math.max(0, Math.ceil(currentMob.health));
        if (ui.mobBarName) ui.mobBarName.textContent = `${currentMob.def.name}  ${hp}/${currentMob.maxHealth}`;
        if (ui.mobBarFill) ui.mobBarFill.style.width = `${clamp((currentMob.health / currentMob.maxHealth) * 100, 0, 100)}%`;
      }
    } else {
      ui.mobBar.classList.add('hidden');
    }
  }

  if (ui.underwater) ui.underwater.classList.toggle('visible', !!(player && player.headInWater));
}

function buildHungerBarUI() {
  if (!ui.hungerBar) return;
  ui.hungerBar.innerHTML = '';
  for (let i = 0; i < 10; i++) {
    const el = document.createElement('div');
    el.className = 'food-pip full';
    ui.hungerBar.append(el);
  }
}

function renderHungerBar() {
  if (!ui.hungerBar || !player) return;
  ui.hungerBar.classList.toggle('hidden', isCreative());
  const h = Number.isFinite(player.hunger) ? player.hunger : 20;
  Array.from(ui.hungerBar.children).forEach((el, i) => {
    const v = h - i * 2;
    el.className = 'food-pip ' + (v >= 2 ? 'full' : v >= 1 ? 'half' : 'empty');
  });
}

function renderPeacefulBtn() {
  renderDifficultyUI();
}

function renderDifficultyUI() {
  if (ui.pauseDifficultyChips) {
    for (const btn of ui.pauseDifficultyChips.children) {
      btn.classList.toggle('active', btn.dataset.diff === difficulty);
    }
  }
  if (ui.cwDifficulty) {
    for (const btn of ui.cwDifficulty.children) {
      btn.classList.toggle('active', btn.dataset.val === difficulty);
    }
  }
}

function setDifficulty(nextDiff, announce = true) {
  const key = DIFFICULTY_PRESETS[nextDiff] ? nextDiff : 'normal';
  difficulty = key;
  peacefulMode = !!DIFFICULTY_PRESETS[key].peaceful;
  renderDifficultyUI();
  if (peacefulMode) {
    for (let i = mobs.length - 1; i >= 0; i--) {
      if (mobs[i].hostile) cleanupMobAt(i);
    }
  }
  scheduleSave();
  if (announce) showToast('Сложность: ' + DIFFICULTY_PRESETS[key].name);
}

function drawRecipeBookIcon(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const s = canvas.width / 16;
  const px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x * s, y * s, w * s, h * s); };
  /* Классическая зелёная книга рецептов Minecraft (16×16) */
  px(2, 3, 12, 11, '#1a2e12');
  px(3, 2, 10, 11, '#3c8f29');
  px(4, 3, 8, 8, '#52b83a');
  px(5, 4, 6, 2, '#7ce05e');
  px(3, 11, 10, 2, '#f2e8cf'); // страницы
  px(4, 12, 8, 1, '#cfc2a3');
  px(3, 2, 2, 10, '#2a6b1c'); // корешок
  px(7, 6, 3, 3, '#f7d147'); // золотая застёжка
}

function setRecipeBookOpen(open) {
  recipeBookOpen = !!open;
  if (ui.survRecipesPanel) ui.survRecipesPanel.classList.toggle('hidden', !recipeBookOpen);
  if (ui.recipeBookToggleBtn) ui.recipeBookToggleBtn.classList.toggle('active', recipeBookOpen);
  const invPanel = ui.inventory ? ui.inventory.querySelector('.inv-panel') : null;
  if (invPanel) invPanel.classList.toggle('book-open', recipeBookOpen);
  if (recipeBookOpen && typeof renderRecipeBook === 'function') renderRecipeBook();
}

function renderPauseGameModeUI() {
  if (!ui.pauseGameModeChips) return;
  for (const btn of ui.pauseGameModeChips.children) {
    btn.classList.toggle('active', btn.dataset.mode === gameMode);
  }
}

function setGameMode(nextMode) {
  const mode = nextMode === 'creative' ? 'creative' : 'survival';
  if (gameMode === mode) return;
  gameMode = mode;
  if (mode === 'survival') {
    if (player) player.flying = false;
    syncHotbarFromSurvival();
  } else {
    if (hotbar.every((id) => !id)) hotbar = DEFAULT_HOTBAR.slice();
  }
  if (ui.pauseSeed) {
    ui.pauseSeed.textContent = `Мир: ${currentWorldName}  ·  ${isCreative() ? 'Творческий' : 'Выживание'}  ·  Сид: ${seed}`;
  }
  renderPauseGameModeUI();
  renderHotbar();
  renderHearts();
  renderHungerBar();
  renderArmorBar();
  renderBubbles();
  updatePlayerModelArmor();
  updateHandBlock();
  updateDebug();
  saveGame();
  showToast(isCreative() ? 'Режим: Творческий' : 'Режим: Выживание');
}

function openCompanionWheel(mob) {
  if (!mob || !mob.def || !mob.def.isCompanion || !ui.companionWheel) return false;
  companionWheelTarget = mob;
  companionWheelOpen = true;
  playing = false;
  mouseDown[0] = mouseDown[1] = mouseDown[2] = false;
  if (document.pointerLockElement === canvas && document.exitPointerLock) {
    try { document.exitPointerLock(); } catch (_) {}
  }

  const lvl = mob.companionLevel || 1;
  const aff = mob.companionAffinity || 0;
  if (ui.cwCenterMeta) ui.cwCenterMeta.textContent = `Ур. ${lvl}/10 · Отношения ${aff}%`;

  const isRiding = ridingCompanion === mob;
  if (ui.cwRideBtn) {
    ui.cwRideBtn.classList.toggle('active', isRiding);
    const t = ui.cwRideBtn.querySelector('.wheel-title');
    const s = ui.cwRideBtn.querySelector('.wheel-sub');
    if (t) t.textContent = isRiding ? 'Слезть' : 'Катание';
    if (s) s.textContent = isRiding ? 'Спуститься на землю' : 'На голову: управление и атака';
  }
  const isAngry = !!mob.companionPlayAngry;
  if (ui.cwAngryBtn) {
    ui.cwAngryBtn.classList.toggle('active', isAngry);
    const t = ui.cwAngryBtn.querySelector('.wheel-title');
    const s = ui.cwAngryBtn.querySelector('.wheel-sub');
    if (t) t.textContent = isAngry ? 'Успокойся' : 'Разозлись';
    if (s) s.textContent = isAngry ? 'Стать доброй снова' : 'Смеётся и игриво злится';
  }
  const curOutfit = mob.companionOutfit || (mob.companionLatex ? 'latex' : 'normal');
  if (ui.cwOutfitRow) {
    for (const btn of ui.cwOutfitRow.querySelectorAll('button[data-outfit]')) {
      btn.classList.toggle('active', btn.dataset.outfit === curOutfit);
    }
  }

  showOverlay(ui.companionWheel);
  return true;
}

function closeCompanionWheel(resume = true) {
  if (!companionWheelOpen) return;
  companionWheelOpen = false;
  companionWheelTarget = null;
  hideOverlay(ui.companionWheel);
  if (resume && started && !dead && !inventoryOpen) {
    playing = true;
    if (!unlockedPlay && canvas && canvas.requestPointerLock) {
      try { canvas.requestPointerLock(); } catch (_) {}
    }
  }
}

function initCompanionWheelUI() {
  if (!ui.companionWheel) return;
  if (ui.cwCloseBtn) ui.cwCloseBtn.addEventListener('click', () => closeCompanionWheel(true));
  if (ui.cwRideBtn) {
    ui.cwRideBtn.addEventListener('click', () => {
      const m = companionWheelTarget;
      closeCompanionWheel(true);
      if (!m || !m.alive) return;
      if (ridingCompanion === m) dismountCompanionHead();
      else mountCompanionHead(m);
    });
  }
  if (ui.cwAngryBtn) {
    ui.cwAngryBtn.addEventListener('click', () => {
      const m = companionWheelTarget;
      closeCompanionWheel(true);
      if (m && m.alive) toggleCompanionPlayAngry(m);
    });
  }
  if (ui.cwAffectionBtn) {
    ui.cwAffectionBtn.addEventListener('click', () => {
      const m = companionWheelTarget;
      closeCompanionWheel(true);
      if (!m || !m.alive) return;
      if (ridingCompanion === m) dismountCompanionHead();
      m.companionPlayAngry = false;
      triggerCompanionEvent(m, Math.random() < 0.55 ? 'gentle_hold_pat' : 'carry_ride');
    });
  }
  if (ui.cwPetBtn) {
    ui.cwPetBtn.addEventListener('click', () => {
      const m = companionWheelTarget;
      closeCompanionWheel(true);
      if (m && m.alive) interactWithCompanion(m, true);
    });
  }
  if (ui.cwOutfitRow) {
    ui.cwOutfitRow.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-outfit]');
      if (!btn) return;
      const m = companionWheelTarget;
      const mode = btn.dataset.outfit || 'normal';
      closeCompanionWheel(true);
      if (m && m.alive && typeof setCompanionOutfit === 'function') setCompanionOutfit(m, mode);
    });
  }
}

function initUI() {
  ui.hud = document.getElementById('hud');
  ui.crosshair = document.getElementById('crosshair');
  ui.menu = document.getElementById('menu');
  ui.worlds = document.getElementById('worlds');
  ui.worldsList = document.getElementById('worldsList');
  ui.createWorld = document.getElementById('createWorld');
  ui.credits = document.getElementById('credits');
  ui.skinScreen = document.getElementById('skinScreen');
  ui.skinStageCanvas = document.getElementById('skinStageCanvas');
  ui.skinCurrentLabel = document.getElementById('skinCurrentLabel');
  ui.skinPresetsGrid = document.getElementById('skinPresetsGrid');
  ui.skinFileInput = document.getElementById('skinFileInput');
  ui.skinUploadBtn = document.getElementById('skinUploadBtn');
  ui.skinUploadStatus = document.getElementById('skinUploadStatus');
  ui.skinBackBtn = document.getElementById('skinBackBtn');
  ui.exitScreen = document.getElementById('exitScreen');
  ui.pause = document.getElementById('pause');
  ui.inventory = document.getElementById('inventory');
  ui.death = document.getElementById('death');
  ui.hotbar = document.getElementById('hotbar');
  ui.hearts = document.getElementById('hearts');
  ui.hungerBar = document.getElementById('hungerBar');
  ui.armorBar = document.getElementById('armorBar');
  ui.bubbles = document.getElementById('bubbles');
  ui.chestModal = document.getElementById('chestModal');
  ui.chestTitle = document.getElementById('chestTitle');
  ui.chestCloseBtn = document.getElementById('chestCloseBtn');
  ui.chestGrid = document.getElementById('chestGrid');
  ui.chestBackpackGrid = document.getElementById('chestBackpackGrid');
  ui.chestHotbarGrid = document.getElementById('chestHotbarGrid');
  ui.furnaceModal = document.getElementById('furnaceModal');
  ui.furnaceTitle = document.getElementById('furnaceTitle');
  ui.furnaceCloseBtn = document.getElementById('furnaceCloseBtn');
  ui.furnaceInputSlot = document.getElementById('furnaceInputSlot');
  ui.furnaceFuelSlot = document.getElementById('furnaceFuelSlot');
  ui.furnaceOutputSlot = document.getElementById('furnaceOutputSlot');
  ui.furnaceFlameFill = document.getElementById('furnaceFlameFill');
  ui.furnaceProgFill = document.getElementById('furnaceProgFill');
  ui.furnaceBackpackGrid = document.getElementById('furnaceBackpackGrid');
  ui.furnaceHotbarGrid = document.getElementById('furnaceHotbarGrid');
  ui.debug = document.getElementById('debug');
  if (ui.debug) ui.debug.classList.add('hidden');
  ui.toast = document.getElementById('blockToast');
  ui.sweetieDialogue = document.getElementById('sweetieDialogue');
  ui.sweetieDlgSpeaker = document.getElementById('sweetieDlgSpeaker');
  ui.sweetieDlgAction = document.getElementById('sweetieDlgAction');
  ui.sweetieDlgText = document.getElementById('sweetieDlgText');
  ui.sweetieDlgPortrait = document.getElementById('sweetieDlgPortrait');
  ui.underwater = document.getElementById('underwater');
  ui.damageFlash = document.getElementById('damageFlash');
  ui.portalOverlay = document.getElementById('portalOverlay');
  ui.sleepOverlay = document.getElementById('sleepOverlay');
  ui.chatBox = document.getElementById('chatBox');
  ui.chatLog = document.getElementById('chatLog');
  ui.chatInputWrap = document.getElementById('chatInputWrap');
  ui.chatInput = document.getElementById('chatInput');
  ui.mobBar = document.getElementById('mobBar');
  ui.mobBarName = document.getElementById('mobBarName');
  ui.mobBarFill = document.getElementById('mobBarFill');
  ui.companionWheel = document.getElementById('companionWheel');
  ui.cwRideBtn = document.getElementById('cwRideBtn');
  ui.cwAngryBtn = document.getElementById('cwAngryBtn');
  ui.cwAffectionBtn = document.getElementById('cwAffectionBtn');
  ui.cwPetBtn = document.getElementById('cwPetBtn');
  ui.cwCloseBtn = document.getElementById('cwCloseBtn');
  ui.cwOutfitRow = document.getElementById('cwOutfitRow');
  ui.cwCenterTitle = document.getElementById('cwCenterTitle');
  ui.cwCenterMeta = document.getElementById('cwCenterMeta');
  ui.invTitle = document.getElementById('invTitle');
  ui.creativeInvView = document.getElementById('creativeInvView');
  ui.creativeHotbarWrap = document.getElementById('creativeHotbarWrap');
  ui.creativeHotbarGrid = document.getElementById('creativeHotbarGrid');
  ui.invCategoryTitle = document.getElementById('invCategoryTitle');
  ui.creativeTrashBtn = document.getElementById('creativeTrashBtn');
  ui.survivalInvView = document.getElementById('survivalInvView');
  ui.armorSlots = document.getElementById('armorSlots');
  ui.skinPreviewCanvas = document.getElementById('skinPreviewCanvas');
  ui.armorDefLabel = document.getElementById('armorDefLabel');
  ui.craftTitle = document.getElementById('craftTitle');
  ui.craftGrid = document.getElementById('craftGrid');
  ui.craftResult = document.getElementById('craftResult');
  ui.recipeBookList = document.getElementById('recipeBookList');
  ui.survRecipesPanel = document.getElementById('survRecipesPanel');
  ui.recipeBookToggleBtn = document.getElementById('recipeBookToggleBtn');
  ui.recipeBookIcon = document.getElementById('recipeBookIcon');
  ui.backpackGrid = document.getElementById('backpackGrid');
  ui.invHotbarGrid = document.getElementById('invHotbarGrid');
  ui.cursorSlot = document.getElementById('cursorSlot');
  ui.itemTooltip = document.getElementById('itemTooltip');
  ui.invGrid = document.getElementById('invGrid');
  ui.invTabs = document.getElementById('invTabs');
  ui.invSearch = document.getElementById('invSearch');
  ui.seedLine = document.getElementById('seedLine');
  ui.mcSplash = document.getElementById('mcSplash');
  if (ui.mcSplash) {
    const splashes = [
      'Сделано Fox25rus!',
      'Свити Фокс ждёт!',
      '100% пиксели!',
      'Найди Лисий храм!',
      'Оранжевая магия!',
      'Гладь маленького лисика!',
    ];
    ui.mcSplash.textContent = splashes[(Math.random() * splashes.length) | 0];
  }
  ui.pauseSeed = document.getElementById('pauseSeed');
  ui.playBtn = document.getElementById('playBtn');
  ui.creditsBtn = document.getElementById('creditsBtn');
  ui.skinBtn = document.getElementById('skinBtn');
  ui.exitBtn = document.getElementById('exitBtn');
  ui.createWorldBtn = document.getElementById('createWorldBtn');
  ui.worldsBackBtn = document.getElementById('worldsBackBtn');
  ui.creditsBackBtn = document.getElementById('creditsBackBtn');
  ui.exitReturnBtn = document.getElementById('exitReturnBtn');
  ui.cwName = document.getElementById('cwName');
  ui.cwSeed = document.getElementById('cwSeed');
  ui.cwRandomSeedBtn = document.getElementById('cwRandomSeedBtn');
  ui.cwSeedPresets = document.getElementById('cwSeedPresets');
  ui.cwGameMode = document.getElementById('cwGameMode');
  ui.cwDifficulty = document.getElementById('cwDifficulty');
  ui.cwVillages = document.getElementById('cwVillages');
  ui.cwRenderDist = document.getElementById('cwRenderDist');
  ui.cwRenderDistValue = document.getElementById('cwRenderDistValue');
  ui.cwCancelBtn = document.getElementById('cwCancelBtn');
  ui.cwSubmitBtn = document.getElementById('cwSubmitBtn');
  ui.lockHint = document.getElementById('lockHint');
  ui.lockHintText = document.getElementById('lockHintText');
  ui.fallbackPlayBtn = document.getElementById('fallbackPlayBtn');
  ui.resumeBtn = document.getElementById('resumeBtn');
  ui.toMenuBtn = document.getElementById('toMenuBtn');
  ui.invCloseBtn = document.getElementById('invCloseBtn');
  ui.respawnBtn = document.getElementById('respawnBtn');
  ui.renderDistRange = document.getElementById('renderDistRange');
  ui.renderDistValue = document.getElementById('renderDistValue');
  ui.sensRange = document.getElementById('sensRange');
  ui.sensValue = document.getElementById('sensValue');
  ui.timeChips = document.getElementById('timeChips');
  ui.pauseGameModeChips = document.getElementById('pauseGameModeChips');
  ui.pauseDifficultyChips = document.getElementById('pauseDifficultyChips');

  updateMenuWorldCounter();
  if (ui.pauseSeed) ui.pauseSeed.textContent = 'Сид мира: ' + seed;

  if (ui.renderDistRange) ui.renderDistRange.value = String(renderDistance);
  if (ui.renderDistValue) ui.renderDistValue.textContent = String(renderDistance);
  if (ui.cwRenderDist) ui.cwRenderDist.value = String(renderDistance);
  if (ui.cwRenderDistValue) ui.cwRenderDistValue.textContent = String(renderDistance);
  if (ui.sensRange) ui.sensRange.value = String(mouseSensitivity);
  if (ui.sensValue) ui.sensValue.textContent = mouseSensitivity.toFixed(1) + '×';
  renderDifficultyUI();
  renderPauseGameModeUI();
  drawRecipeBookIcon(ui.recipeBookIcon);
  setRecipeBookOpen(false);

  buildHotbarUI();
  buildCreativeTabsUI();
  buildInventoryUI();
  buildHeartsUI();
  buildHungerBarUI();
  buildArmorBarUI();
  buildBubblesUI();
  initCompanionWheelUI();
  renderHotbar();
  updateHandBlock();
  setHUDVisible(false);
}

/* ------------------------------------------------------------------
   Чат (T / /) и команда /locate
   ------------------------------------------------------------------ */
function addChatMessage(text, kind = '') {
  if (!ui.chatLog) return;
  const el = document.createElement('div');
  el.className = 'chat-msg' + (kind ? ' ' + kind : '');
  el.textContent = text;
  ui.chatLog.append(el);
  while (ui.chatLog.children.length > 24) ui.chatLog.removeChild(ui.chatLog.firstChild);
  ui.chatLog.scrollTop = ui.chatLog.scrollHeight;
  setTimeout(() => {
    el.classList.add('faded');
  }, 8000);
}

function openChat(prefill = '') {
  if (!started || !worldLoaded || dead || inventoryOpen || activeChestKey || activeFurnaceKey || companionWheelOpen) return;
  chatOpen = true;
  playing = false;
  mouseDown[0] = mouseDown[1] = mouseDown[2] = false;
  if (document.pointerLockElement === canvas && document.exitPointerLock) {
    try { document.exitPointerLock(); } catch (_) {}
  }
  if (ui.chatBox) ui.chatBox.classList.add('open');
  if (ui.chatInputWrap) ui.chatInputWrap.classList.remove('hidden');
  if (ui.chatInput) {
    ui.chatInput.value = prefill;
    setTimeout(() => {
      if (ui.chatInput) {
        ui.chatInput.focus();
        ui.chatInput.setSelectionRange(prefill.length, prefill.length);
      }
    }, 0);
  }
}

function closeChat(returnToPlay = true) {
  if (!chatOpen) return;
  chatOpen = false;
  if (ui.chatBox) ui.chatBox.classList.remove('open');
  if (ui.chatInputWrap) ui.chatInputWrap.classList.add('hidden');
  if (ui.chatInput) ui.chatInput.blur();
  if (returnToPlay && started && worldLoaded && !dead) {
    if (unlockedPlay) playing = true;
    else requestLock();
  }
}

function locateStructure(rawQuery) {
  if (!player) return 'Мир не загружен.';
  const q = String(rawQuery || '').trim().toLowerCase();
  const px = Math.floor(player.pos.x);
  const pz = Math.floor(player.pos.z);

  if (!q) {
    return 'Использование: /locate <структура>. Доступно: village (деревня), dungeon (данж/спавнер), mineshaft (шахта), fox_temple (лисий_храм), fortress (крепость), sweetie_temple (храм_свити)';
  }

  const fmt = (label, x, y, z) => {
    const dist = Math.round(Math.hypot(x - px, z - pz));
    const yStr = y === null || y === undefined ? '~' : String(Math.floor(y));
    return `Ближайшая структура «${label}»: [${Math.floor(x)}, ${yStr}, ${Math.floor(z)}] (в ${dist} блоках)`;
  };

  if (q === 'village' || q === 'деревня') {
    if (currentDimension !== 'overworld') return 'Деревни генерируются только в Обычном мире.';
    let best = null;
    const vcx0 = Math.floor(px / VILLAGE_CELL);
    const vcz0 = Math.floor(pz / VILLAGE_CELL);
    for (let r = 0; r <= 10 && !best; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const v = getVillageInCell(vcx0 + dx, vcz0 + dz);
          if (!v) continue;
          const d = Math.hypot(v.vx - px, v.vz - pz);
          if (!best || d < best.d) best = { x: v.vx, y: v.vh + 1, z: v.vz, d };
        }
      }
    }
    return best ? fmt('Деревня', best.x, best.y, best.z) : 'Деревня поблизости не найдена.';
  }

  if (q === 'dungeon' || q === 'spawner' || q === 'данж' || q === 'спавнер') {
    if (currentDimension !== 'overworld') return 'Подземные данжи со спавнерами генерируются в Обычном мире.';
    let best = null;
    const dcx0 = Math.floor(px / DUNGEON_CELL);
    const dcz0 = Math.floor(pz / DUNGEON_CELL);
    for (let r = 0; r <= 8 && !best; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const dg = getDungeonInCell(dcx0 + dx, dcz0 + dz);
          if (!dg) continue;
          const d = Math.hypot(dg.x - px, dg.z - pz);
          if (!best || d < best.d) best = { x: dg.x, y: dg.y, z: dg.z, d };
        }
      }
    }
    return best ? fmt('Данж (Спавнер)', best.x, best.y, best.z) : 'Данж поблизости не найден.';
  }

  if (q === 'mineshaft' || q === 'шахта') {
    if (currentDimension !== 'overworld' || typeof getMineshaftInCell !== 'function') return 'Заброшенные шахты генерируются в Обычном мире.';
    const cell = typeof MINESHAFT_CELL !== 'undefined' ? MINESHAFT_CELL : 96;
    const mcx0 = Math.floor(px / cell);
    const mcz0 = Math.floor(pz / cell);
    let best = null;
    for (let r = 0; r <= 8 && !best; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const ms = getMineshaftInCell(mcx0 + dx, mcz0 + dz);
          if (!ms) continue;
          const d = Math.hypot(ms.mx - px, ms.mz - pz);
          if (!best || d < best.d) best = { x: ms.mx, y: ms.my, z: ms.mz, d };
        }
      }
    }
    return best ? fmt('Заброшенная шахта', best.x, best.y, best.z) : 'Шахта поблизости не найдена.';
  }

  if (q === 'fox_temple' || q === 'лисий_храм' || q === 'храм') {
    if (currentDimension !== 'overworld' || typeof getFoxTemplePos !== 'function') return 'Лисий храм находится в Обычном мире.';
    const ft = getFoxTemplePos();
    return ft ? fmt('Лисий храм', ft.x, ft.y, ft.z) : 'Лисий храм не найден.';
  }

  if (q === 'fortress' || q === 'крепость') {
    if (currentDimension !== 'nether' || typeof getFortressInCell !== 'function') return 'Адские крепости находятся в Нижнем мире.';
    const fcx0 = Math.floor(px / FORTRESS_CELL);
    const fcz0 = Math.floor(pz / FORTRESS_CELL);
    let best = null;
    for (let r = 0; r <= 8 && !best; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const f = getFortressInCell(fcx0 + dx, fcz0 + dz);
          if (!f) continue;
          const d = Math.hypot(f.fx - px, f.fz - pz);
          if (!best || d < best.d) best = { x: f.fx, y: f.fy, z: f.fz, d };
        }
      }
    }
    return best ? fmt('Адская крепость', best.x, best.y, best.z) : 'Крепость поблизости не найдена.';
  }

  if (q === 'sweetie_temple' || q === 'храм_свити') {
    if (currentDimension !== 'sweetie_fox') return 'Храм Свити Фокс находится в измерении Свити Фокс.';
    return fmt('Храм Свити Фокс', 0, 56, 88);
  }

  return `Неизвестная структура «${q}». Доступно: village, dungeon, mineshaft, fox_temple, fortress, sweetie_temple`;
}

function submitChatCommand(raw) {
  const msg = String(raw || '').trim();
  if (!msg) return;
  if (msg.startsWith('/')) {
    const parts = msg.slice(1).trim().split(/\s+/);
    const cmd = (parts[0] || '').toLowerCase();
    if (cmd === 'locate') {
      const res = locateStructure(parts.slice(1).join(' '));
      addChatMessage(res, res.startsWith('Ближайшая') ? 'sys' : 'err');
    } else if (cmd === 'realm') {
      if (!isCreative()) {
        addChatMessage('Команда /realm доступна только в творческом режиме!', 'err');
        return;
      }
      const arg = parts.slice(1).join(' ').trim().toLowerCase();
      if (!arg) {
        addChatMessage('Использование: /realm <измерение>. Доступно: overworld (верхний), nether (незер), sweetie_fox (лисий)', 'sys');
        return;
      }
      let target = null;
      let label = '';
      if (arg === 'overworld' || arg === 'верхний' || arg === 'обычный' || arg === 'world') {
        target = 'overworld'; label = 'Обычный мир';
      } else if (arg === 'nether' || arg === 'незер' || arg === 'ад' || arg === 'нижний') {
        target = 'nether'; label = 'Нижний мир';
      } else if (arg === 'sweetie_fox' || arg === 'sweetie' || arg === 'fox' || arg === 'лисий' || arg === 'свити') {
        target = 'sweetie_fox'; label = 'Измерение Свити Фокс';
      }
      if (!target) {
        addChatMessage(`Неизвестное измерение «${arg}». Доступно: overworld, nether, sweetie_fox`, 'err');
        return;
      }
      if (currentDimension === target) {
        addChatMessage(`Вы уже находитесь в измерении «${label}».`, 'sys');
        return;
      }
      if (typeof enterDimension === 'function' && enterDimension(target)) {
        addChatMessage(`Перемещение в измерение: ${label}`, 'sys');
      }
    } else {
      addChatMessage('Неизвестная команда. Доступны команды: /locate, /realm', 'err');
    }
  } else {
    addChatMessage(`<Игрок> ${msg}`);
  }
}
