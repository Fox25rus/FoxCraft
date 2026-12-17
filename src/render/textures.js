'use strict';

/* ============================================================
   CUBECRAFT — Процедурный 16×16 атлас, трещины ломания и шейдер освещения
   ============================================================ */

/* ------------------------------------------------------------------
   Процедурный атлас текстур
   ------------------------------------------------------------------ */
function noiseFill(ctx, rng, colors) {
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      ctx.fillStyle = colors[(rng() * colors.length) | 0];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function speckle(ctx, rng, color, count) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    ctx.fillRect((rng() * TILE) | 0, (rng() * TILE) | 0, 1, 1);
  }
}

function drawStoneBase(ctx, rng) {
  const bands = ['#888888', '#7d7d7d', '#919191', '#757575'];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const band = ((y >> 1) + ((x + y * 3) >> 2)) & 3;
      const pick = rng() < 0.55 ? bands[band] : bands[(rng() * bands.length) | 0];
      ctx.fillStyle = pick;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  ctx.fillStyle = '#656565';
  for (let i = 0; i < 6; i++) {
    const x = (rng() * 13) | 0;
    const y = (rng() * 15) | 0;
    ctx.fillRect(x, y, 2 + ((rng() * 3) | 0), 1);
  }
  ctx.fillStyle = '#a3a3a3';
  for (let i = 0; i < 6; i++) {
    const x = (rng() * 14) | 0;
    const y = (rng() * 15) | 0;
    ctx.fillRect(x, y, 2, 1);
  }
}

function drawOreVein(ctx, rng, dark, mid, bright, count) {
  drawStoneBase(ctx, rng);
  for (let i = 0; i < count; i++) {
    const cx = 2 + ((rng() * 12) | 0);
    const cy = 2 + ((rng() * 12) | 0);
    ctx.fillStyle = dark;
    ctx.fillRect(cx - 1, cy, 3, 2);
    ctx.fillRect(cx, cy - 1, 2, 3);
    ctx.fillStyle = mid;
    ctx.fillRect(cx, cy, 2, 2);
    ctx.fillStyle = bright;
    ctx.fillRect(cx, cy, 1, 1);
  }
}

function drawWoolBase(ctx, rng, shades, highlight) {
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const weave = ((x + y) & 1) ? 0 : 1;
      const idx = (weave + ((rng() * 2) | 0)) % shades.length;
      ctx.fillStyle = shades[idx];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  ctx.fillStyle = highlight;
  for (let y = 1; y < TILE; y += 3) {
    for (let x = (y % 2); x < TILE; x += 4) {
      if (rng() > 0.35) ctx.fillRect(x, y, 2, 1);
    }
  }
}

const TILE_PAINTERS = {
  grass_top(ctx, rng) {
    noiseFill(ctx, rng, ['#5ea037', '#559430', '#68ab40', '#4d8a2b']);
    for (let i = 0; i < 14; i++) {
      const x = (rng() * TILE) | 0;
      const y = (rng() * TILE) | 0;
      ctx.fillStyle = '#7ac24e';
      ctx.fillRect(x, y, 1, 1);
      ctx.fillStyle = '#3f7622';
      ctx.fillRect((x + 1) & 15, (y + 1) & 15, 1, 1);
    }
  },
  grass_side(ctx, rng) {
    TILE_PAINTERS.dirt(ctx, rng);
    const greens = ['#5ea037', '#4e8c2c', '#6bb042', '#7ac24e'];
    const profile = [4, 5, 4, 6, 5, 3, 4, 5, 6, 4, 3, 5, 4, 6, 5, 4];
    for (let x = 0; x < TILE; x++) {
      const edge = profile[x];
      for (let y = 0; y < edge; y++) {
        ctx.fillStyle = y === edge - 1 ? '#3f7522' : greens[(rng() * greens.length) | 0];
        ctx.fillRect(x, y, 1, 1);
      }
      ctx.fillStyle = 'rgba(42, 26, 14, 0.45)';
      ctx.fillRect(x, edge, 1, 1);
    }
  },
  dirt(ctx, rng) {
    noiseFill(ctx, rng, ['#7b5539', '#6e4b31', '#876043', '#63432b']);
    speckle(ctx, rng, '#4c321f', 18);
    speckle(ctx, rng, '#987050', 10);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = '#5a3d28';
      ctx.fillRect((rng() * 14) | 0, (rng() * 14) | 0, 2, 2);
    }
  },
  stone(ctx, rng) {
    drawStoneBase(ctx, rng);
  },
  sand(ctx, rng) {
    noiseFill(ctx, rng, ['#e6daaa', '#dcd09e', '#efe4bc', '#d4c68f']);
    for (let y = 2; y < TILE; y += 4) {
      ctx.fillStyle = '#f5ecd0';
      ctx.fillRect((y * 2) % 12, y, 5, 1);
      ctx.fillStyle = '#c8b77d';
      ctx.fillRect(((y * 2) + 4) % 12, y + 1, 4, 1);
    }
    speckle(ctx, rng, '#bfb076', 10);
  },
  water(ctx) {
    /* Оригинальная 16×16 текстура воды Minecraft (water_still) */
    paintMinecraftWaterFrame(ctx, 0);
  },
  log_side(ctx, rng) {
    noiseFill(ctx, rng, ['#6b4a2b', '#5e4024', '#785532', '#52371e']);
    for (let x = 0; x < TILE; x++) {
      if (x % 4 === 1) {
        ctx.fillStyle = '#3e2713';
        for (let y = 0; y < TILE; y++) {
          if (rng() > 0.2) ctx.fillRect(x, y, 1, 1);
        }
      } else if (x % 4 === 2) {
        ctx.fillStyle = '#8b653d';
        for (let y = 0; y < TILE; y++) {
          if (rng() > 0.45) ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  },
  log_top(ctx, rng) {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        if (x === 0 || y === 0 || x === 15 || y === 15) {
          ctx.fillStyle = ((x + y) & 1) ? '#55391f' : '#684729';
        } else {
          const d = Math.hypot(x - 7.5, y - 7.5);
          const ring = Math.floor(d) % 2;
          ctx.fillStyle = ring === 0 ? '#a67f4c' : '#856037';
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#5c3f22';
    ctx.fillRect(7, 7, 2, 2);
  },
  leaves(ctx, rng) {
    noiseFill(ctx, rng, ['#3d7b29', '#326c20', '#498d33', '#275917']);
    for (let i = 0; i < 16; i++) {
      const x = (rng() * 15) | 0;
      const y = (rng() * 15) | 0;
      ctx.fillStyle = '#1d440f';
      ctx.fillRect(x, y, 2, 1);
      ctx.fillStyle = '#62a944';
      ctx.fillRect((x + 1) & 15, (y + 1) & 15, 1, 1);
    }
  },
  planks(ctx, rng) {
    const rows = ['#b58e52', '#a88248', '#be985b', '#9e7942'];
    for (let r = 0; r < 4; r++) {
      const y0 = r * 4;
      for (let y = y0; y < y0 + 4; y++) {
        for (let x = 0; x < TILE; x++) {
          ctx.fillStyle = y === y0 ? '#c8a265' : y === y0 + 3 ? '#6d4c25' : rows[(r + ((rng() * 2) | 0)) & 3];
          ctx.fillRect(x, y, 1, 1);
        }
      }
      const joint = (r * 5 + 3) % 14 + 1;
      ctx.fillStyle = '#5c3c1b';
      ctx.fillRect(joint, y0, 1, 4);
    }
  },
  glass(ctx) {
    ctx.clearRect(0, 0, TILE, TILE);
    ctx.fillStyle = 'rgba(210, 238, 255, 0.96)';
    ctx.fillRect(0, 0, TILE, 1);
    ctx.fillRect(0, TILE - 1, TILE, 1);
    ctx.fillRect(0, 0, 1, TILE);
    ctx.fillRect(TILE - 1, 0, 1, TILE);
    ctx.fillStyle = 'rgba(155, 205, 240, 0.7)';
    ctx.fillRect(1, 1, 1, 1);
    ctx.fillRect(14, 1, 1, 1);
    ctx.fillRect(1, 14, 1, 1);
    ctx.fillRect(14, 14, 1, 1);
    ctx.fillStyle = 'rgba(235, 250, 255, 0.78)';
    for (let i = 0; i < 5; i++) ctx.fillRect(3 + i, 8 - i, 1, 1);
    for (let i = 0; i < 3; i++) ctx.fillRect(10 + i, 12 - i, 1, 1);
  },
  brick(ctx, rng) {
    ctx.fillStyle = '#cfc0ac';
    ctx.fillRect(0, 0, TILE, TILE);
    const palette = ['#a43d2d', '#b34a38', '#943526', '#ac4331'];
    for (let row = 0; row < 4; row++) {
      const y = row * 4;
      const offset = row % 2 ? 4 : 0;
      for (let bx = -8; bx < TILE; bx += 8) {
        ctx.fillStyle = palette[(rng() * palette.length) | 0];
        ctx.fillRect(bx + offset, y, 7, 3);
        ctx.fillStyle = 'rgba(255, 195, 170, 0.25)';
        ctx.fillRect(bx + offset, y, 7, 1);
        ctx.fillStyle = 'rgba(60, 15, 10, 0.28)';
        ctx.fillRect(bx + offset, y + 2, 7, 1);
      }
    }
  },
  cobble(ctx, rng) {
    ctx.fillStyle = '#555555';
    ctx.fillRect(0, 0, TILE, TILE);
    const stones = [
      [0, 0, 5, 4], [6, 0, 5, 3], [12, 0, 4, 5],
      [0, 5, 4, 5], [5, 4, 6, 4], [12, 6, 4, 4],
      [0, 11, 6, 5], [7, 9, 4, 7], [12, 11, 4, 5],
    ];
    const tones = ['#8f8f8f', '#7e7e7e', '#9b9b9b', '#727272'];
    for (const [x, y, w, h] of stones) {
      ctx.fillStyle = tones[(rng() * tones.length) | 0];
      ctx.fillRect(x, y, w - 1, h - 1);
      ctx.fillStyle = '#adadad';
      ctx.fillRect(x, y, w - 1, 1);
      ctx.fillStyle = '#606060';
      ctx.fillRect(x, y + h - 2, w - 1, 1);
    }
  },
  snow(ctx, rng) {
    noiseFill(ctx, rng, ['#f4f9ff', '#ebf3ff', '#ffffff', '#e0ecfa']);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = '#cfe0f2';
      ctx.fillRect((rng() * 14) | 0, (rng() * 15) | 0, 2, 1);
    }
  },
  coal_ore(ctx, rng) {
    drawOreVein(ctx, rng, '#141414', '#262626', '#424242', 5);
  },
  iron_ore(ctx, rng) {
    drawOreVein(ctx, rng, '#9b744d', '#d3ae83', '#f0d5b0', 5);
  },
  bedrock(ctx, rng) {
    noiseFill(ctx, rng, ['#3a3a3a', '#262626', '#4a4a4a', '#191919']);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? '#5d5d5d' : '#121212';
      ctx.fillRect((rng() * 14) | 0, (rng() * 14) | 0, 3, 2);
    }
  },
  glowstone(ctx, rng) {
    ctx.fillStyle = '#8b5718';
    ctx.fillRect(0, 0, TILE, TILE);
    const cells = [
      [1, 1, 4, 4], [6, 1, 4, 3], [11, 1, 4, 5],
      [1, 6, 5, 4], [7, 5, 3, 5], [11, 7, 4, 4],
      [1, 11, 4, 4], [6, 11, 5, 4], [12, 12, 3, 3],
    ];
    for (const [x, y, w, h] of cells) {
      ctx.fillStyle = '#e8b642';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#fff2a6';
      ctx.fillRect(x + 1, y + 1, Math.max(1, w - 2), Math.max(1, h - 2));
    }
  },
  gold_ore(ctx, rng) {
    drawOreVein(ctx, rng, '#b58419', '#f2c83d', '#fff08a', 5);
  },
  diamond_ore(ctx, rng) {
    drawOreVein(ctx, rng, '#1f9aa6', '#4be2eb', '#b0fcff', 4);
  },
  craft_top(ctx, rng) {
    noiseFill(ctx, rng, ['#b08448', '#a3783f', '#bc9052']);
    ctx.fillStyle = '#4a2e14';
    ctx.fillRect(0, 0, TILE, 1);
    ctx.fillRect(0, TILE - 1, TILE, 1);
    ctx.fillRect(0, 0, 1, TILE);
    ctx.fillRect(TILE - 1, 0, 1, TILE);
    for (const p of [5, 10]) {
      ctx.fillRect(p, 1, 1, TILE - 2);
      ctx.fillRect(1, p, TILE - 2, 1);
    }
    ctx.fillStyle = '#d4aa6a';
    for (const y of [2, 7, 12]) {
      for (const x of [2, 7, 12]) ctx.fillRect(x, y, 2, 2);
    }
  },
  craft_side(ctx, rng) {
    TILE_PAINTERS.planks(ctx, rng);
    ctx.fillStyle = '#533519';
    ctx.fillRect(0, 0, TILE, 2);
    ctx.fillRect(0, 0, 2, TILE);
    ctx.fillRect(TILE - 2, 0, 2, TILE);
    ctx.fillRect(0, TILE - 1, TILE, 1);
    ctx.fillStyle = '#8b9aa6';
    ctx.fillRect(4, 4, 2, 6);
    ctx.fillRect(10, 4, 3, 2);
    ctx.fillStyle = '#d0dce4';
    ctx.fillRect(4, 4, 1, 5);
    ctx.fillStyle = '#452b14';
    ctx.fillRect(4, 10, 2, 3);
    ctx.fillRect(11, 6, 1, 6);
  },
  bookshelf(ctx, rng) {
    TILE_PAINTERS.planks(ctx, rng);
    ctx.fillStyle = '#2d1b0c';
    ctx.fillRect(0, 2, TILE, 5);
    ctx.fillRect(0, 9, TILE, 5);
    const books = [
      ['#b5392c', '#df6d5e'], ['#386bb3', '#6b9ce0'],
      ['#468e38', '#75bd66'], ['#c99830', '#edd068'],
      ['#8a4ba3', '#bd7ed6'], ['#cfc9b8', '#ece8dc'],
    ];
    for (const rowY of [2, 9]) {
      for (let x = 0; x < TILE; x += 2) {
        const [body, stripe] = books[(rng() * books.length) | 0];
        const h = 4 + ((rng() * 2) | 0);
        const topY = rowY + (5 - h);
        ctx.fillStyle = body;
        ctx.fillRect(x, topY, 2, h);
        ctx.fillStyle = stripe;
        ctx.fillRect(x, topY + 1, 2, 1);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(x + 1, topY, 1, h);
      }
    }
  },
  obsidian(ctx, rng) {
    noiseFill(ctx, rng, ['#1b132a', '#24193a', '#120c1e', '#2d1f47']);
    for (let i = 0; i < 6; i++) {
      const x = (rng() * 14) | 0;
      const y = (rng() * 14) | 0;
      ctx.fillStyle = '#4f337d';
      ctx.fillRect(x, y, 2, 1);
      ctx.fillStyle = '#09060f';
      ctx.fillRect(x, y + 1, 2, 1);
    }
  },
  cactus_side(ctx, rng) {
    noiseFill(ctx, rng, ['#3a8a31', '#307728', '#469a3b', '#286821']);
    for (const x of [0, 5, 10, 15]) {
      ctx.fillStyle = '#1c4d17';
      ctx.fillRect(x, 0, 1, TILE);
    }
    for (const x of [2, 7, 12]) {
      ctx.fillStyle = '#5bb54e';
      ctx.fillRect(x, 0, 1, TILE);
    }
    for (let y = 2; y < TILE; y += 4) {
      ctx.fillStyle = '#162812';
      ctx.fillRect(5, y, 1, 1);
      ctx.fillRect(10, (y + 2) % TILE, 1, 1);
      ctx.fillStyle = '#dfe8c4';
      ctx.fillRect(4, y, 1, 1);
      ctx.fillRect(11, (y + 2) % TILE, 1, 1);
    }
  },
  cactus_top(ctx, rng) {
    noiseFill(ctx, rng, ['#469a3b', '#3a8a31', '#307728']);
    ctx.fillStyle = '#1d4d17';
    ctx.fillRect(0, 0, TILE, 1);
    ctx.fillRect(0, TILE - 1, TILE, 1);
    ctx.fillRect(0, 0, 1, TILE);
    ctx.fillRect(TILE - 1, 0, 1, TILE);
    ctx.fillStyle = '#62bc56';
    ctx.fillRect(4, 4, 8, 8);
    ctx.fillStyle = '#2c6c24';
    ctx.fillRect(6, 6, 4, 4);
  },
  wool_red(ctx, rng) {
    drawWoolBase(ctx, rng, ['#c93b34', '#b83029', '#d64740', '#a92822'], '#e66b64');
  },
  wool_blue(ctx, rng) {
    drawWoolBase(ctx, rng, ['#3867c4', '#2f5ab0', '#4576d4', '#274d99'], '#6997eb');
  },
  wool_green(ctx, rng) {
    drawWoolBase(ctx, rng, ['#4b9a34', '#3f862a', '#58ab3f', '#357422'], '#79c95e');
  },
  wool_yellow(ctx, rng) {
    drawWoolBase(ctx, rng, ['#e3c036', '#d4b02a', '#efd048', '#c29e20'], '#fff08a');
  },
  sandstone_top(ctx, rng) {
    noiseFill(ctx, rng, ['#dfd29e', '#d6c892', '#e8dca9', '#cbbd86']);
    ctx.fillStyle = '#eee4b8';
    ctx.fillRect(1, 1, 14, 1);
    ctx.fillRect(1, 1, 1, 14);
    ctx.fillStyle = '#bfb079';
    ctx.fillRect(1, 14, 14, 1);
    ctx.fillRect(14, 1, 1, 14);
  },
  sandstone_side(ctx, rng) {
    noiseFill(ctx, rng, ['#dfd29e', '#d5c790', '#e6daa8', '#cabd85']);
    ctx.fillStyle = '#efe5bc';
    ctx.fillRect(0, 0, TILE, 2);
    ctx.fillStyle = '#b7a66e';
    ctx.fillRect(0, 3, TILE, 1);
    ctx.fillRect(0, 8, TILE, 1);
    ctx.fillRect(0, 13, TILE, 1);
    ctx.fillStyle = '#ebe1b5';
    ctx.fillRect(0, 4, TILE, 1);
    ctx.fillRect(0, 9, TILE, 1);
  },
  birch_side(ctx, rng) {
    noiseFill(ctx, rng, ['#e5e2d8', '#dad6ca', '#efede4', '#cecabd']);
    const marks = [[1, 2, 4], [9, 4, 5], [3, 8, 5], [10, 11, 4], [0, 13, 3], [7, 1, 3]];
    for (const [x, y, w] of marks) {
      ctx.fillStyle = '#3b3832';
      ctx.fillRect(x, y, w, 1);
      ctx.fillStyle = '#757066';
      ctx.fillRect(x + 1, y + 1, Math.max(1, w - 2), 1);
    }
  },
  birch_top(ctx) {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        if (x === 0 || y === 0 || x === 15 || y === 15) {
          ctx.fillStyle = ((x + y) & 1) ? '#dcd8cc' : '#4a463f';
        } else {
          const d = Math.hypot(x - 7.5, y - 7.5);
          ctx.fillStyle = Math.floor(d) % 2 === 0 ? '#cdb785' : '#b79f6d';
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#8f784b';
    ctx.fillRect(7, 7, 2, 2);
  },
  birch_leaves(ctx, rng) {
    noiseFill(ctx, rng, ['#62993d', '#558932', '#71aa49', '#487828']);
    for (let i = 0; i < 15; i++) {
      const x = (rng() * 15) | 0;
      const y = (rng() * 15) | 0;
      ctx.fillStyle = '#365f1b';
      ctx.fillRect(x, y, 2, 1);
      ctx.fillStyle = '#8bc462';
      ctx.fillRect((x + 1) & 15, (y + 1) & 15, 1, 1);
    }
  },
  spruce_side(ctx, rng) {
    noiseFill(ctx, rng, ['#462e1a', '#3c2615', '#52361f', '#321f10']);
    for (let x = 1; x < TILE; x += 4) {
      ctx.fillStyle = '#24150a';
      for (let y = 0; y < TILE; y++) if (rng() > 0.22) ctx.fillRect(x, y, 1, 1);
    }
  },
  spruce_top(ctx) {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        if (x === 0 || y === 0 || x === 15 || y === 15) {
          ctx.fillStyle = '#382313';
        } else {
          const d = Math.hypot(x - 7.5, y - 7.5);
          ctx.fillStyle = Math.floor(d) % 2 === 0 ? '#8c663b' : '#6f4e2b';
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
  },
  spruce_leaves(ctx, rng) {
    noiseFill(ctx, rng, ['#2b5a36', '#234c2d', '#346840', '#1b3e24']);
    speckle(ctx, rng, '#4b8357', 16);
    speckle(ctx, rng, '#132d19', 18);
  },
  emerald_ore(ctx, rng) {
    drawOreVein(ctx, rng, '#137a3a', '#2ad668', '#a8ffca', 4);
  },
  sea_lantern(ctx, rng) {
    ctx.fillStyle = '#4e8a84';
    ctx.fillRect(0, 0, TILE, TILE);
    ctx.fillStyle = '#7abcb5';
    ctx.fillRect(1, 1, 14, 14);
    noiseFillSub(ctx, rng, 2, 2, 12, 12, ['#bfece6', '#d8faf5', '#a6dfd8']);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4, 4, 8, 8);
    ctx.fillStyle = '#e2fffb';
    ctx.fillRect(5, 3, 6, 10);
    ctx.fillRect(3, 5, 10, 6);
  },
  pumpkin_top(ctx, rng) {
    noiseFill(ctx, rng, ['#d67e22', '#c8721b', '#e28b2d']);
    for (const p of [3, 7, 12]) {
      ctx.fillStyle = '#a85b12';
      ctx.fillRect(p, 0, 1, TILE);
      ctx.fillRect(0, p, TILE, 1);
    }
    ctx.fillStyle = '#5c6e2a';
    ctx.fillRect(6, 6, 4, 4);
    ctx.fillStyle = '#7d913c';
    ctx.fillRect(7, 7, 2, 2);
  },
  pumpkin_side(ctx, rng) {
    noiseFill(ctx, rng, ['#d98024', '#cc741c', '#e48d30', '#bf6a16']);
    for (const x of [0, 4, 8, 12, 15]) {
      ctx.fillStyle = '#9e530e';
      ctx.fillRect(x, 0, 1, TILE);
    }
  },
  jack_face(ctx, rng) {
    TILE_PAINTERS.pumpkin_side(ctx, rng);
    ctx.fillStyle = '#5c2806';
    ctx.fillRect(2, 3, 4, 4);
    ctx.fillRect(10, 3, 4, 4);
    ctx.fillRect(7, 7, 2, 2);
    ctx.fillRect(2, 10, 12, 4);
    ctx.fillStyle = '#fff394';
    ctx.fillRect(3, 4, 3, 3);
    ctx.fillRect(10, 4, 3, 3);
    ctx.fillRect(7, 8, 2, 1);
    for (const x of [3, 6, 9, 12]) ctx.fillRect(x, 11, 2, 2);
    ctx.fillStyle = '#ffae2b';
    ctx.fillRect(4, 12, 8, 1);
  },
  tnt_side(ctx, rng) {
    for (let x = 0; x < TILE; x++) {
      const shade = (x % 4 === 0) ? '#a6261b' : (x % 2 === 0) ? '#d6392b' : '#c73124';
      ctx.fillStyle = shade;
      ctx.fillRect(x, 0, 1, TILE);
    }
    ctx.fillStyle = '#ecebe6';
    ctx.fillRect(0, 5, TILE, 6);
    ctx.fillStyle = '#b5b2a8';
    ctx.fillRect(0, 5, TILE, 1);
    ctx.fillRect(0, 10, TILE, 1);
    /* Надпись TNT 16×16 */
    ctx.fillStyle = '#181818';
    ctx.fillRect(1, 6, 3, 1); ctx.fillRect(2, 6, 1, 4);
    ctx.fillRect(6, 6, 1, 4); ctx.fillRect(7, 7, 1, 1); ctx.fillRect(8, 8, 1, 1); ctx.fillRect(9, 6, 1, 4);
    ctx.fillRect(12, 6, 3, 1); ctx.fillRect(13, 6, 1, 4);
    speckle(ctx, rng, 'rgba(0,0,0,0.08)', 8);
  },
  tnt_top(ctx, rng) {
    noiseFill(ctx, rng, ['#c93326', '#b82b1f', '#d83d2f']);
    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(1, 1, 14, 14);
    noiseFillSub(ctx, rng, 2, 2, 12, 12, ['#c93326', '#a8251a', '#db4133']);
    ctx.fillStyle = '#202020';
    ctx.fillRect(6, 6, 4, 4);
    ctx.fillStyle = '#e8e4d8';
    ctx.fillRect(7, 7, 2, 2);
  },
  tnt_bottom(ctx, rng) {
    noiseFill(ctx, rng, ['#b82b1f', '#a32318', '#c93326']);
    ctx.fillStyle = '#7a1a12';
    ctx.fillRect(1, 1, 14, 1);
    ctx.fillRect(1, 14, 14, 1);
  },
  torch(ctx) {
    ctx.clearRect(0, 0, TILE, TILE);
    /* Деревянная рукоять */
    ctx.fillStyle = '#7a552e';
    ctx.fillRect(7, 7, 2, 9);
    ctx.fillStyle = '#5c3e1f';
    ctx.fillRect(8, 7, 1, 9);
    /* Уголёк и пламя */
    ctx.fillStyle = '#3b2412';
    ctx.fillRect(7, 6, 2, 1);
    ctx.fillStyle = '#ff7b1c';
    ctx.fillRect(6, 3, 4, 3);
    ctx.fillRect(7, 2, 2, 1);
    ctx.fillStyle = '#ffd84d';
    ctx.fillRect(7, 3, 2, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(7, 4, 2, 1);
  },
  tall_grass(ctx, rng) {
    ctx.clearRect(0, 0, TILE, TILE);
    const blades = [
      [2, 7, 9], [4, 4, 12], [6, 6, 10], [8, 3, 13],
      [10, 5, 11], [12, 4, 12], [14, 8, 8],
    ];
    const greens = ['#4e912e', '#5ea53a', '#6eb846', '#3f7a23'];
    for (const [bx, topY, h] of blades) {
      for (let i = 0; i < h; i++) {
        const y = topY + i;
        if (y >= TILE) break;
        const lean = i < 3 ? ((bx % 4 === 0) ? -1 : 1) : 0;
        ctx.fillStyle = i < 2 ? '#7cc652' : greens[(i + bx + ((rng() * 2) | 0)) & 3];
        ctx.fillRect(clamp(bx + lean, 0, 15), y, 1, 1);
      }
    }
  },
  poppy(ctx) {
    ctx.clearRect(0, 0, TILE, TILE);
    /* Стебель и листья */
    ctx.fillStyle = '#3d7d25';
    ctx.fillRect(7, 8, 2, 8);
    ctx.fillStyle = '#4e9632';
    ctx.fillRect(5, 11, 2, 2);
    ctx.fillRect(9, 12, 2, 2);
    /* Бутон мака */
    ctx.fillStyle = '#b5221b';
    ctx.fillRect(5, 4, 6, 4);
    ctx.fillRect(6, 3, 4, 6);
    ctx.fillStyle = '#e83b31';
    ctx.fillRect(5, 4, 5, 3);
    ctx.fillRect(6, 3, 3, 2);
    ctx.fillStyle = '#241412';
    ctx.fillRect(7, 5, 2, 2);
  },
  dandelion(ctx) {
    ctx.clearRect(0, 0, TILE, TILE);
    ctx.fillStyle = '#438729';
    ctx.fillRect(7, 8, 2, 8);
    ctx.fillStyle = '#56a138';
    ctx.fillRect(5, 12, 2, 2);
    ctx.fillRect(9, 11, 2, 2);
    ctx.fillStyle = '#d9a818';
    ctx.fillRect(5, 4, 6, 4);
    ctx.fillRect(6, 3, 4, 6);
    ctx.fillStyle = '#ffe142';
    ctx.fillRect(6, 4, 4, 3);
    ctx.fillStyle = '#fff59e';
    ctx.fillRect(7, 4, 2, 2);
  },
  stone_bricks(ctx, rng) {
    drawStoneBase(ctx, rng);
    ctx.fillStyle = '#4e4e4e';
    ctx.fillRect(0, 0, TILE, 1);
    ctx.fillRect(0, 8, TILE, 1);
    ctx.fillRect(0, 0, 1, 8);
    ctx.fillRect(8, 8, 1, 8);
    ctx.fillStyle = '#a8a8a8';
    ctx.fillRect(1, 1, 15, 1);
    ctx.fillRect(1, 9, 15, 1);
    ctx.fillStyle = '#5a5a5a';
    ctx.fillRect(11, 3, 2, 2);
    ctx.fillRect(3, 12, 3, 1);
  },
  mossy_cobble(ctx, rng) {
    TILE_PAINTERS.cobble(ctx, rng);
    const moss = ['#4a7a32', '#3d6b28', '#5c913f', '#2f591d'];
    for (let i = 0; i < 42; i++) {
      const x = (rng() * TILE) | 0;
      const y = (rng() * TILE) | 0;
      ctx.fillStyle = moss[(rng() * moss.length) | 0];
      ctx.fillRect(x, y, 1 + ((rng() * 2) | 0), 1);
    }
  },
  hay_side(ctx, rng) {
    for (let x = 0; x < TILE; x++) {
      const shades = ['#d6b038', '#c8a12e', '#e2be46', '#b89124'];
      for (let y = 0; y < TILE; y++) {
        ctx.fillStyle = shades[(x + ((rng() * 2) | 0)) & 3];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#a62c22';
    ctx.fillRect(0, 3, TILE, 2);
    ctx.fillRect(0, 11, TILE, 2);
    ctx.fillStyle = '#d4483b';
    ctx.fillRect(0, 3, TILE, 1);
    ctx.fillRect(0, 11, TILE, 1);
  },
  hay_top(ctx, rng) {
    noiseFill(ctx, rng, ['#d8b33b', '#caa32f', '#e5c14a', '#ba9224']);
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = i % 2 ? '#9c781a' : '#f2d56b';
      ctx.fillRect((rng() * 14) | 0, (rng() * 15) | 0, 2, 1);
    }
  },
  farmland_top(ctx, rng) {
    noiseFill(ctx, rng, ['#5c3c24', '#50341e', '#68452a', '#462c19']);
    for (const y of [2, 6, 10, 14]) {
      ctx.fillStyle = '#362112';
      ctx.fillRect(0, y, TILE, 1);
      ctx.fillStyle = '#734d30';
      ctx.fillRect(0, y - 1, TILE, 1);
    }
  },
  wheat(ctx, rng) {
    ctx.clearRect(0, 0, TILE, TILE);
    for (const x of [2, 5, 8, 11, 13]) {
      const top = 2 + ((x * 3) % 3);
      for (let y = top; y < TILE; y++) {
        ctx.fillStyle = y < 8 ? (y % 2 ? '#f0d258' : '#d9b538') : (y < 12 ? '#b89b32' : '#7b8732');
        ctx.fillRect(x, y, 1, 1);
        if (y < 9 && rng() > 0.35) ctx.fillRect(Math.min(15, x + 1), y, 1, 1);
      }
    }
  },
  clay(ctx, rng) {
    noiseFill(ctx, rng, ['#9ba3b0', '#9199a6', '#a6aebc', '#878f9c']);
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 ? '#b4bcc9' : '#7a828f';
      ctx.fillRect((rng() * 14) | 0, (rng() * 15) | 0, 2, 1);
    }
  },
  gravel(ctx, rng) {
    noiseFill(ctx, rng, ['#8c8782', '#7a7570', '#9c9791', '#696460', '#a8a39d']);
    speckle(ctx, rng, '#54504c', 18);
    speckle(ctx, rng, '#bdb8b2', 14);
  },
  iron_block(ctx, rng) {
    noiseFill(ctx, rng, ['#dfe3e8', '#d5dae0', '#e8ecf0']);
    ctx.fillStyle = '#9ea5ae';
    ctx.fillRect(0, 0, TILE, 1);
    ctx.fillRect(0, 15, TILE, 1);
    ctx.fillRect(0, 0, 1, TILE);
    ctx.fillRect(15, 0, 1, TILE);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1, 1, 14, 1);
    ctx.fillRect(1, 1, 1, 14);
    ctx.fillStyle = '#bcc3cc';
    ctx.fillRect(2, 14, 13, 1);
    ctx.fillRect(14, 2, 1, 13);
  },
  gold_block(ctx, rng) {
    noiseFill(ctx, rng, ['#f5cf3d', '#ebbf2d', '#ffe05c']);
    ctx.fillStyle = '#b38314';
    ctx.fillRect(0, 0, TILE, 1);
    ctx.fillRect(0, 15, TILE, 1);
    ctx.fillRect(0, 0, 1, TILE);
    ctx.fillRect(15, 0, 1, TILE);
    ctx.fillStyle = '#fff5a8';
    ctx.fillRect(1, 1, 14, 1);
    ctx.fillRect(1, 1, 1, 14);
    ctx.fillStyle = '#d49f1e';
    ctx.fillRect(2, 14, 13, 1);
    ctx.fillRect(14, 2, 1, 13);
  },
  diamond_block(ctx, rng) {
    noiseFill(ctx, rng, ['#5cebf2', '#49dae3', '#7cf7fc']);
    ctx.fillStyle = '#2095a1';
    ctx.fillRect(0, 0, TILE, 1);
    ctx.fillRect(0, 15, TILE, 1);
    ctx.fillRect(0, 0, 1, TILE);
    ctx.fillRect(15, 0, 1, TILE);
    ctx.fillStyle = '#d4ffff';
    ctx.fillRect(1, 1, 14, 1);
    ctx.fillRect(1, 1, 1, 14);
    ctx.fillStyle = '#33b5c2';
    ctx.fillRect(2, 14, 13, 1);
    ctx.fillRect(14, 2, 1, 13);
  },
  copper_ore(ctx, rng) {
    TILE_PAINTERS.stone(ctx, rng);
    const spots = [[2, 3], [3, 4], [10, 2], [11, 3], [5, 9], [6, 10], [11, 11], [12, 12], [2, 12]];
    for (const [x, y] of spots) {
      ctx.fillStyle = '#d47448';
      ctx.fillRect(x, y, 2, 2);
      ctx.fillStyle = '#55b38c';
      ctx.fillRect(x + 1, y, 1, 1);
      ctx.fillStyle = '#f2a277';
      ctx.fillRect(x, y + 1, 1, 1);
    }
  },
  redstone_ore(ctx, rng) {
    TILE_PAINTERS.stone(ctx, rng);
    const spots = [[2, 2], [8, 3], [12, 5], [4, 7], [10, 9], [3, 12], [7, 13], [12, 12]];
    for (const [x, y] of spots) {
      ctx.fillStyle = '#b81d18';
      ctx.fillRect(x, y, 2, 2);
      ctx.fillStyle = '#ff4a42';
      ctx.fillRect(x, y, 1, 1);
    }
  },
  lapis_ore(ctx, rng) {
    TILE_PAINTERS.stone(ctx, rng);
    const spots = [[2, 4], [3, 5], [9, 3], [10, 4], [5, 10], [6, 11], [11, 10], [12, 11]];
    for (const [x, y] of spots) {
      ctx.fillStyle = '#1e42ab';
      ctx.fillRect(x, y, 2, 2);
      ctx.fillStyle = '#5b8ef5';
      ctx.fillRect(x, y, 1, 1);
    }
  },
  deepslate(ctx, rng) {
    noiseFill(ctx, rng, ['#494c54', '#3f424a', '#535761', '#363940']);
    for (let y = 0; y < TILE; y += 3) {
      ctx.fillStyle = '#2d3038';
      for (let x = 0; x < TILE; x++) if (rng() > 0.3) ctx.fillRect(x, y, 1, 1);
    }
    speckle(ctx, rng, '#616670', 10);
  },
  cherry_side(ctx, rng) {
    noiseFill(ctx, rng, ['#3b212b', '#311a23', '#472834', '#2a151d']);
    for (let y = 2; y < TILE; y += 4) {
      ctx.fillStyle = '#6e4552';
      const x = (rng() * 10) | 0;
      ctx.fillRect(x, y, 4, 1);
    }
    speckle(ctx, rng, '#573340', 14);
  },
  cherry_top(ctx) {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        if (x === 0 || y === 0 || x === 15 || y === 15) {
          ctx.fillStyle = '#381e28';
        } else {
          const d = Math.hypot(x - 7.5, y - 7.5);
          ctx.fillStyle = Math.floor(d) % 2 === 0 ? '#f0b8c5' : '#dba0ae';
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#b97b8b';
    ctx.fillRect(7, 7, 2, 2);
  },
  cherry_leaves(ctx, rng) {
    noiseFill(ctx, rng, ['#f4a9ca', '#ec95bc', '#f9c2da', '#e282ad']);
    for (let i = 0; i < 18; i++) {
      const x = (rng() * 15) | 0;
      const y = (rng() * 15) | 0;
      ctx.fillStyle = '#ffdceb';
      ctx.fillRect(x, y, 2, 1);
      ctx.fillStyle = '#c96894';
      ctx.fillRect((x + 1) & 15, (y + 1) & 15, 1, 1);
    }
  },
  cherry_planks(ctx, rng) {
    noiseFill(ctx, rng, ['#e8b3be', '#dfA4b1', '#f0c2cc', '#d496a4']);
    for (let y = 0; y < TILE; y += 4) {
      ctx.fillStyle = '#b67887';
      ctx.fillRect(0, y, TILE, 1);
      const seam = ((y / 4) * 5 + 3) % TILE;
      ctx.fillRect(seam, y, 1, 4);
    }
  },
  pink_petals(ctx) {
    ctx.clearRect(0, 0, TILE, TILE);
    const blooms = [[3, 12], [9, 13], [6, 9], [12, 10], [4, 6], [10, 7]];
    for (const [x, y] of blooms) {
      ctx.fillStyle = '#528c3a';
      ctx.fillRect(x, y + 2, 1, 2);
      ctx.fillStyle = '#f59fc6';
      ctx.fillRect(x - 1, y, 3, 2);
      ctx.fillStyle = '#ffd8eb';
      ctx.fillRect(x, y, 1, 1);
      ctx.fillStyle = '#f2d04e';
      ctx.fillRect(x, y + 1, 1, 1);
    }
  },
  terracotta(ctx, rng) {
    noiseFill(ctx, rng, ['#b36143', '#a6573b', '#be6c4d', '#9c4f34']);
    speckle(ctx, rng, '#8c442b', 12);
    speckle(ctx, rng, '#cc7d5e', 10);
  },
  red_sand(ctx, rng) {
    noiseFill(ctx, rng, ['#c96a38', '#bd6030', '#d67642', '#b25729']);
    speckle(ctx, rng, '#e08956', 14);
    speckle(ctx, rng, '#98461e', 12);
  },
  ice(ctx, rng) {
    noiseFill(ctx, rng, ['#8ec8f8', '#9bd2fc', '#7ebcf2', '#a8dbff']);
    ctx.fillStyle = '#dff3ff';
    ctx.fillRect(2, 2, 4, 1);
    ctx.fillRect(3, 3, 3, 1);
    ctx.fillRect(10, 9, 4, 1);
    ctx.fillRect(11, 10, 2, 1);
  },
  rail(ctx) {
    ctx.clearRect(0, 0, TILE, TILE);
    for (const y of [1, 5, 9, 13]) {
      ctx.fillStyle = '#6e4c28';
      ctx.fillRect(1, y, 14, 2);
      ctx.fillStyle = '#8d6438';
      ctx.fillRect(2, y, 12, 1);
    }
    ctx.fillStyle = '#7c848e';
    ctx.fillRect(3, 0, 2, TILE);
    ctx.fillRect(11, 0, 2, TILE);
    ctx.fillStyle = '#c8d0d8';
    ctx.fillRect(3, 0, 1, TILE);
    ctx.fillRect(11, 0, 1, TILE);
  },
  cobweb(ctx) {
    ctx.clearRect(0, 0, TILE, TILE);
    ctx.fillStyle = 'rgba(235, 242, 248, 0.88)';
    for (let i = 0; i < TILE; i++) {
      ctx.fillRect(i, i, 1, 1);
      ctx.fillRect(15 - i, i, 1, 1);
      if (i % 2 === 0) {
        ctx.fillRect(7, i, 2, 1);
        ctx.fillRect(i, 7, 1, 2);
      }
    }
    ctx.fillStyle = 'rgba(220, 232, 242, 0.72)';
    for (const r of [3, 6]) {
      ctx.fillRect(8 - r, 8 - r, r * 2, 1);
      ctx.fillRect(8 - r, 8 + r, r * 2, 1);
      ctx.fillRect(8 - r, 8 - r, 1, r * 2);
      ctx.fillRect(8 + r, 8 - r, 1, r * 2);
    }
  },
  chest_top(ctx, rng) {
    noiseFill(ctx, rng, ['#a67432', '#99692b', '#b3803c']);
    ctx.fillStyle = '#5c3c16';
    ctx.fillRect(0, 0, TILE, 1); ctx.fillRect(0, 15, TILE, 1);
    ctx.fillRect(0, 0, 1, TILE); ctx.fillRect(15, 0, 1, TILE);
  },
  chest_side(ctx, rng) {
    TILE_PAINTERS.chest_top(ctx, rng);
    ctx.fillStyle = '#4a2f10';
    ctx.fillRect(0, 5, TILE, 1);
  },
  chest_front(ctx, rng) {
    TILE_PAINTERS.chest_side(ctx, rng);
    ctx.fillStyle = '#cfd6dc';
    ctx.fillRect(6, 4, 4, 4);
    ctx.fillStyle = '#707882';
    ctx.fillRect(7, 6, 2, 2);
  },
  minecart_side(ctx, rng) {
    noiseFill(ctx, rng, ['#68707a', '#5b626c', '#767f8a']);
    ctx.fillStyle = '#3c424a';
    ctx.fillRect(0, 0, TILE, 2);
    ctx.fillRect(0, 14, TILE, 2);
    ctx.fillRect(0, 0, 2, TILE);
    ctx.fillRect(14, 0, 2, TILE);
    ctx.fillStyle = '#9aa3ad';
    ctx.fillRect(2, 2, 12, 1);
  },
  netherrack(ctx, rng) {
    noiseFill(ctx, rng, ['#6e2b2b', '#5e2222', '#7d3434', '#4d1a1a']);
    speckle(ctx, rng, '#91423e', 16);
    speckle(ctx, rng, '#3a1212', 18);
  },
  nether_bricks(ctx, rng) {
    noiseFill(ctx, rng, ['#3a1a21', '#31151b', '#442028', '#2a1116']);
    ctx.fillStyle = '#1b090d';
    for (const y of [0, 4, 8, 12]) ctx.fillRect(0, y, TILE, 1);
    for (let row = 0; row < 4; row++) {
      const off = (row & 1) ? 4 : 0;
      ctx.fillRect(off, row * 4, 1, 4);
      ctx.fillRect((off + 8) & 15, row * 4, 1, 4);
    }
  },
  soul_sand(ctx, rng) {
    noiseFill(ctx, rng, ['#523f33', '#47362b', '#5e493b', '#3b2c23']);
    ctx.fillStyle = '#291e17';
    ctx.fillRect(3, 3, 2, 2); ctx.fillRect(7, 3, 2, 2); ctx.fillRect(4, 6, 4, 2);
    ctx.fillRect(10, 10, 2, 2); ctx.fillRect(13, 10, 2, 2); ctx.fillRect(11, 13, 3, 2);
  },
  lava(ctx, rng) {
    noiseFill(ctx, rng, ['#e85814', '#d4420d', '#f5781d', '#c23108']);
    for (let i = 0; i < 16; i++) {
      const x = (rng() * 14) | 0;
      const y = (rng() * 14) | 0;
      ctx.fillStyle = i % 3 === 0 ? '#fff066' : '#ffaa24';
      ctx.fillRect(x, y, 2, 2);
    }
  },
  nether_quartz_ore(ctx, rng) {
    TILE_PAINTERS.netherrack(ctx, rng);
    const spots = [[2, 3], [10, 2], [5, 9], [11, 11], [3, 13], [12, 6]];
    for (const [x, y] of spots) {
      ctx.fillStyle = '#cfc6b8';
      ctx.fillRect(x, y, 3, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y, 2, 1);
    }
  },
  nether_gold_ore(ctx, rng) {
    TILE_PAINTERS.netherrack(ctx, rng);
    const spots = [[2, 4], [9, 3], [5, 10], [11, 11], [3, 12], [12, 6]];
    for (const [x, y] of spots) {
      ctx.fillStyle = '#d49a18';
      ctx.fillRect(x, y, 2, 2);
      ctx.fillStyle = '#fff080';
      ctx.fillRect(x, y, 1, 1);
    }
  },
  nether_portal(ctx, rng) {
    noiseFill(ctx, rng, ['#721ed4', '#8b30f2', '#5b14b3', '#a64dff']);
    for (let i = 0; i < 14; i++) {
      const x = (rng() * 14) | 0;
      const y = (rng() * 14) | 0;
      ctx.fillStyle = i % 2 === 0 ? '#d89eff' : '#4a0d94';
      ctx.fillRect(x, y, 2, 3);
    }
  },
  basalt_side(ctx, rng) {
    noiseFill(ctx, rng, ['#49494f', '#3f3f45', '#54545c', '#36363c']);
    for (let x = 0; x < TILE; x += 3) {
      ctx.fillStyle = '#2c2c32';
      for (let y = 0; y < TILE; y++) if (rng() > 0.25) ctx.fillRect(x, y, 1, 1);
    }
  },
  basalt_top(ctx, rng) {
    noiseFill(ctx, rng, ['#525259', '#45454c', '#5e5e66', '#3a3a40']);
    ctx.fillStyle = '#2c2c32';
    ctx.fillRect(0, 0, TILE, 1); ctx.fillRect(0, 15, TILE, 1);
    ctx.fillRect(0, 0, 1, TILE); ctx.fillRect(15, 0, 1, TILE);
  },
  torii_wood(ctx, rng) {
    noiseFill(ctx, rng, ['#c92a22', '#b8221b', '#d9362b', '#a31c16']);
    for (let y = 0; y < TILE; y += 4) {
      ctx.fillStyle = '#871410';
      ctx.fillRect(0, y, TILE, 1);
    }
    ctx.fillStyle = '#e85245';
    ctx.fillRect(0, 1, TILE, 1);
  },
  fox_grass_top(ctx, rng) {
    noiseFill(ctx, rng, ['#e87d28', '#d96c1e', '#f59238', '#c95c16']);
    speckle(ctx, rng, '#ffba66', 14);
    speckle(ctx, rng, '#a6440f', 12);
  },
  fox_grass_side(ctx, rng) {
    TILE_PAINTERS.dirt(ctx, rng);
    for (let x = 0; x < TILE; x++) {
      const drop = 3 + ((rng() * 4) | 0);
      for (let y = 0; y < drop; y++) {
        ctx.fillStyle = y === 0 ? '#f59238' : y === drop - 1 ? '#b85014' : '#e07222';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  },
  fox_stone_block(ctx, rng) {
    noiseFill(ctx, rng, ['#a84e2c', '#944122', '#ba5b36', '#7d3318']);
    ctx.fillStyle = '#f0a83a';
    ctx.fillRect(0, 0, TILE, 1); ctx.fillRect(0, 15, TILE, 1);
    ctx.fillRect(0, 0, 1, TILE); ctx.fillRect(15, 0, 1, TILE);
    speckle(ctx, rng, '#ffd478', 8);
  },
  fox_log_side(ctx, rng) {
    noiseFill(ctx, rng, ['#6e311c', '#5c2715', '#7d3a22', '#4d1f10']);
    for (let x = 1; x < TILE; x += 4) {
      ctx.fillStyle = '#3b1509';
      for (let y = 0; y < TILE; y++) if (rng() > 0.25) ctx.fillRect(x, y, 1, 1);
    }
  },
  fox_log_top(ctx) {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        if (x === 0 || y === 0 || x === 15 || y === 15) ctx.fillStyle = '#5c2715';
        else {
          const d = Math.hypot(x - 7.5, y - 7.5);
          ctx.fillStyle = Math.floor(d) % 2 === 0 ? '#f0a462' : '#d68342';
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
  },
  fox_leaves(ctx, rng) {
    noiseFill(ctx, rng, ['#f27f24', '#e36b19', '#ff993d', '#cf5811']);
    speckle(ctx, rng, '#ffd080', 18);
    speckle(ctx, rng, '#a63b08', 14);
  },
  fox_planks(ctx, rng) {
    noiseFill(ctx, rng, ['#e08f4c', '#d4813f', '#eba05e', '#c47131']);
    for (let y = 0; y < TILE; y += 4) {
      ctx.fillStyle = '#9c521c';
      ctx.fillRect(0, y, TILE, 1);
      ctx.fillRect(((y / 4) * 5 + 2) % TILE, y, 1, 4);
    }
  },
  gold_fox_statue(ctx, rng) {
    TILE_PAINTERS.gold_block(ctx, rng);
    ctx.fillStyle = '#fff9c4';
    ctx.fillRect(3, 3, 10, 10);
    ctx.fillStyle = '#f5b81d';
    ctx.fillRect(4, 4, 8, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(5, 6, 2, 2); ctx.fillRect(9, 6, 2, 2);
    ctx.fillStyle = '#5c3406';
    ctx.fillRect(7, 9, 2, 2);
  },
  stone_fox_statue(ctx, rng) {
    TILE_PAINTERS.stone_bricks(ctx, rng);
    ctx.fillStyle = '#aeb4bc';
    ctx.fillRect(4, 4, 8, 8);
    ctx.fillStyle = '#4a4e54';
    ctx.fillRect(5, 6, 2, 2); ctx.fillRect(9, 6, 2, 2);
    ctx.fillRect(7, 9, 2, 2);
  },
  sweetie_portal(ctx, rng) {
    noiseFill(ctx, rng, ['#ff7e29', '#ff99c2', '#ffb84d', '#e6552e']);
    speckle(ctx, rng, '#fff2b3', 16);
  },
  sweetie_core(ctx, rng) {
    /* Светящееся хрустальное ядро с маленькой Свити Фокс внутри */
    noiseFill(ctx, rng, ['#3b1b38', '#4d2246', '#2e142d', '#5c2848']);
    /* Золото-обсидиановая рамка ядра */
    ctx.fillStyle = '#1b1326';
    ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(0, 0, 1, 16); ctx.fillRect(15, 0, 1, 16);
    ctx.fillStyle = '#f5c43d';
    ctx.fillRect(1, 1, 14, 1); ctx.fillRect(1, 14, 14, 1);
    ctx.fillRect(1, 1, 1, 14); ctx.fillRect(14, 1, 1, 14);
    /* Светящаяся аура внутри кристалла */
    ctx.fillStyle = '#ff8c42';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = '#ffb8d2';
    ctx.fillRect(3, 3, 10, 10);
    ctx.fillStyle = '#ffe8c2';
    ctx.fillRect(4, 4, 8, 8);
    /* Маленькая Свити Фокс внутри ядра: ушки, волосы, лицо, глаза и чёрный костюм */
    ctx.fillStyle = '#d96126'; // лисьи ушки
    ctx.fillRect(5, 3, 2, 2);
    ctx.fillRect(9, 3, 2, 2);
    ctx.fillStyle = '#17131c'; // чёрная чёлка и верх волос
    ctx.fillRect(5, 5, 6, 2);
    ctx.fillStyle = '#fae0d4'; // лицо
    ctx.fillRect(6, 7, 4, 3);
    ctx.fillStyle = '#34a362'; // зелёные глазки
    ctx.fillRect(6, 8, 1, 1);
    ctx.fillRect(9, 8, 1, 1);
    ctx.fillStyle = '#e56f2a'; // рыжие кончики волос по бокам
    ctx.fillRect(5, 7, 1, 4);
    ctx.fillRect(10, 7, 1, 4);
    ctx.fillStyle = '#181a22'; // мини-костюмчик
    ctx.fillRect(6, 10, 4, 3);
    /* Стеклянный блик кристалла */
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, 3, 2, 1);
    ctx.fillRect(3, 4, 1, 1);
  },
  furnace_top(ctx, rng) {
    noiseFill(ctx, rng, ['#7a7c80', '#6d6f73', '#85888c', '#636569']);
    ctx.fillStyle = '#4e5054';
    ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(0, 0, 1, 16); ctx.fillRect(15, 0, 1, 16);
    ctx.fillStyle = '#979a9e';
    ctx.fillRect(1, 1, 14, 1); ctx.fillRect(1, 1, 1, 14);
  },
  furnace_side(ctx, rng) {
    TILE_PAINTERS.cobble(ctx, rng);
    ctx.fillStyle = '#5a5c60';
    ctx.fillRect(0, 0, 16, 2);
    ctx.fillRect(0, 14, 16, 2);
  },
  furnace_front(ctx, rng) {
    TILE_PAINTERS.furnace_side(ctx, rng);
    ctx.fillStyle = '#242528';
    ctx.fillRect(3, 3, 10, 4);
    ctx.fillStyle = '#18191c';
    ctx.fillRect(4, 10, 8, 4);
    ctx.fillStyle = '#46484d';
    ctx.fillRect(2, 8, 12, 1);
  },
  furnace_front_lit(ctx, rng) {
    TILE_PAINTERS.furnace_front(ctx, rng);
    ctx.fillStyle = '#ff6a14';
    ctx.fillRect(4, 10, 8, 4);
    ctx.fillStyle = '#ffb833';
    ctx.fillRect(5, 11, 6, 3);
    ctx.fillStyle = '#fff080';
    ctx.fillRect(6, 12, 4, 2);
  },
  deepslate_coal_ore(ctx, rng) {
    TILE_PAINTERS.deepslate(ctx, rng);
    for (const [x, y] of [[2, 3], [6, 2], [11, 5], [4, 9], [10, 11], [7, 7]]) {
      ctx.fillStyle = '#141518'; ctx.fillRect(x, y, 3, 2);
      ctx.fillStyle = '#2b2d33'; ctx.fillRect(x + 1, y, 1, 1);
    }
  },
  deepslate_copper_ore(ctx, rng) {
    TILE_PAINTERS.deepslate(ctx, rng);
    for (const [x, y] of [[3, 2], [10, 4], [5, 8], [11, 10], [2, 12]]) {
      ctx.fillStyle = '#c96c40'; ctx.fillRect(x, y, 3, 2);
      ctx.fillStyle = '#4da688'; ctx.fillRect(x + 2, y + 1, 1, 1);
    }
  },
  deepslate_iron_ore(ctx, rng) {
    TILE_PAINTERS.deepslate(ctx, rng);
    for (const [x, y] of [[2, 4], [9, 3], [5, 8], [11, 9], [4, 12]]) {
      ctx.fillStyle = '#d4ae84'; ctx.fillRect(x, y, 3, 2);
      ctx.fillStyle = '#f2d9b6'; ctx.fillRect(x, y, 2, 1);
    }
  },
  deepslate_gold_ore(ctx, rng) {
    TILE_PAINTERS.deepslate(ctx, rng);
    for (const [x, y] of [[3, 3], [10, 5], [4, 9], [9, 11], [7, 6]]) {
      ctx.fillStyle = '#f2c83d'; ctx.fillRect(x, y, 3, 2);
      ctx.fillStyle = '#fff299'; ctx.fillRect(x, y, 2, 1);
    }
  },
  deepslate_redstone_ore(ctx, rng) {
    TILE_PAINTERS.deepslate(ctx, rng);
    for (const [x, y] of [[2, 3], [9, 2], [6, 7], [11, 9], [3, 12], [8, 12]]) {
      ctx.fillStyle = '#d92620'; ctx.fillRect(x, y, 2, 2);
      ctx.fillStyle = '#ff6b60'; ctx.fillRect(x, y, 1, 1);
    }
  },
  deepslate_lapis_ore(ctx, rng) {
    TILE_PAINTERS.deepslate(ctx, rng);
    for (const [x, y] of [[3, 4], [10, 3], [5, 9], [10, 11], [2, 11]]) {
      ctx.fillStyle = '#2452cc'; ctx.fillRect(x, y, 3, 2);
      ctx.fillStyle = '#6da6ff'; ctx.fillRect(x + 1, y, 1, 1);
    }
  },
  deepslate_diamond_ore(ctx, rng) {
    TILE_PAINTERS.deepslate(ctx, rng);
    for (const [x, y] of [[3, 3], [10, 5], [5, 10], [11, 12]]) {
      ctx.fillStyle = '#38d8e6'; ctx.fillRect(x, y, 3, 2);
      ctx.fillStyle = '#b8ffff'; ctx.fillRect(x + 1, y, 1, 1);
    }
  },
  deepslate_emerald_ore(ctx, rng) {
    TILE_PAINTERS.deepslate(ctx, rng);
    for (const [x, y] of [[4, 3], [10, 6], [5, 11], [11, 10]]) {
      ctx.fillStyle = '#1ec95b'; ctx.fillRect(x, y, 2, 3);
      ctx.fillStyle = '#8affb0'; ctx.fillRect(x, y, 1, 1);
    }
  },
  oak_sapling(ctx) {
    ctx.clearRect(0, 0, 16, 16);
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(7, 8, 2, 8);
    ctx.fillStyle = '#3f7d2a'; ctx.fillRect(4, 3, 8, 6);
    ctx.fillStyle = '#5ea83b'; ctx.fillRect(5, 2, 6, 4);
  },
  birch_sapling(ctx) {
    ctx.clearRect(0, 0, 16, 16);
    ctx.fillStyle = '#dcd7cc'; ctx.fillRect(7, 8, 2, 8);
    ctx.fillStyle = '#2b2b2b'; ctx.fillRect(7, 10, 1, 1); ctx.fillRect(8, 13, 1, 1);
    ctx.fillStyle = '#63993e'; ctx.fillRect(4, 3, 8, 6);
    ctx.fillStyle = '#85bf58'; ctx.fillRect(5, 2, 6, 4);
  },
  spruce_sapling(ctx) {
    ctx.clearRect(0, 0, 16, 16);
    ctx.fillStyle = '#4a2f1a'; ctx.fillRect(7, 10, 2, 6);
    ctx.fillStyle = '#255231'; ctx.fillRect(4, 8, 8, 4); ctx.fillRect(5, 5, 6, 4); ctx.fillRect(6, 2, 4, 3);
    ctx.fillStyle = '#3b754b'; ctx.fillRect(6, 3, 3, 2);
  },
  cherry_sapling(ctx) {
    ctx.clearRect(0, 0, 16, 16);
    ctx.fillStyle = '#3f2430'; ctx.fillRect(7, 9, 2, 7);
    ctx.fillStyle = '#eb8eb8'; ctx.fillRect(4, 3, 8, 6);
    ctx.fillStyle = '#ffc7e0'; ctx.fillRect(5, 2, 6, 4);
  },
  wheat_0(ctx) {
    ctx.clearRect(0, 0, 16, 16);
    ctx.fillStyle = '#4e962b';
    for (const x of [3, 6, 9, 12]) ctx.fillRect(x, 12, 2, 4);
  },
  wheat_1(ctx) {
    ctx.clearRect(0, 0, 16, 16);
    for (const x of [2, 5, 8, 11, 13]) {
      ctx.fillStyle = '#5ba331'; ctx.fillRect(x, 9, 2, 7);
      ctx.fillStyle = '#82c443'; ctx.fillRect(x, 8, 1, 3);
    }
  },
  wheat_2(ctx) {
    ctx.clearRect(0, 0, 16, 16);
    for (const x of [2, 5, 8, 11, 13]) {
      ctx.fillStyle = '#87a832'; ctx.fillRect(x, 5, 2, 11);
      ctx.fillStyle = '#c7c246'; ctx.fillRect(x, 4, 2, 4);
    }
  },
  wheat_3(ctx) {
    ctx.clearRect(0, 0, 16, 16);
    for (const x of [2, 5, 8, 11, 13]) {
      ctx.fillStyle = '#b89428'; ctx.fillRect(x, 6, 2, 10);
      ctx.fillStyle = '#ebd04b'; ctx.fillRect(x, 2, 2, 6);
      ctx.fillStyle = '#fff08a'; ctx.fillRect(x, 2, 1, 3);
    }
  },
  bed_top(ctx) {
    /* Классическая красная кровать с белой подушкой сверху */
    ctx.fillStyle = '#8b5e34'; ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#c92c2c'; ctx.fillRect(1, 5, 14, 10);
    ctx.fillStyle = '#a32020'; ctx.fillRect(1, 13, 14, 2);
    ctx.fillStyle = '#e04848'; ctx.fillRect(2, 6, 12, 2);
    ctx.fillStyle = '#f2f2f2'; ctx.fillRect(1, 1, 14, 4);
    ctx.fillStyle = '#d4d8de'; ctx.fillRect(2, 4, 12, 1);
  },
  bed_side(ctx) {
    ctx.fillStyle = '#8b5e34'; ctx.fillRect(0, 8, 16, 8);
    ctx.fillStyle = '#6b4423'; ctx.fillRect(0, 12, 3, 4); ctx.fillRect(13, 12, 3, 4);
    ctx.fillStyle = '#c92c2c'; ctx.fillRect(0, 4, 11, 5);
    ctx.fillStyle = '#f2f2f2'; ctx.fillRect(11, 4, 5, 5);
    ctx.fillStyle = '#a32020'; ctx.fillRect(0, 8, 16, 1);
  },
  bed_head_top(ctx) {
    /* Верх изголовья: белая подушка + начало красного одеяла */
    ctx.fillStyle = '#8b5e34'; ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#f4f4f6'; ctx.fillRect(1, 1, 14, 9);
    ctx.fillStyle = '#dfe3ea'; ctx.fillRect(2, 8, 12, 2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(2, 2, 12, 3);
    ctx.fillStyle = '#e04242'; ctx.fillRect(1, 10, 14, 6);
    ctx.fillStyle = '#c92c2c'; ctx.fillRect(1, 12, 14, 4);
  },
  bed_foot_top(ctx) {
    /* Верх изножья: сплошное красное одеяло с мягкими складками */
    ctx.fillStyle = '#8b5e34'; ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#c92c2c'; ctx.fillRect(1, 0, 14, 15);
    ctx.fillStyle = '#dc3c3c'; ctx.fillRect(2, 1, 12, 4);
    ctx.fillStyle = '#b02222'; ctx.fillRect(1, 12, 14, 3);
    ctx.fillStyle = '#991b1b'; ctx.fillRect(1, 14, 14, 1);
  },
  bed_head_side(ctx) {
    /* Боковая сторона изголовья: белая подушка, край одеяла, деревянная рама снизу */
    ctx.fillStyle = '#f0f0f2'; ctx.fillRect(0, 0, 10, 9);
    ctx.fillStyle = '#d4d8e0'; ctx.fillRect(0, 7, 10, 2);
    ctx.fillStyle = '#c92c2c'; ctx.fillRect(10, 0, 6, 9);
    ctx.fillStyle = '#a32020'; ctx.fillRect(10, 7, 6, 2);
    ctx.fillStyle = '#8b5e34'; ctx.fillRect(0, 9, 16, 7);
    ctx.fillStyle = '#6b4423'; ctx.fillRect(0, 13, 16, 3);
  },
  bed_foot_side(ctx) {
    /* Боковая сторона изножья: красное одеяло сверху, деревянная рама снизу */
    ctx.fillStyle = '#c92c2c'; ctx.fillRect(0, 0, 16, 9);
    ctx.fillStyle = '#a32020'; ctx.fillRect(0, 7, 16, 2);
    ctx.fillStyle = '#8b5e34'; ctx.fillRect(0, 9, 16, 7);
    ctx.fillStyle = '#6b4423'; ctx.fillRect(0, 13, 16, 3);
  },
  bed_head_end(ctx) {
    /* Торец изголовья: деревянная спинка + край белой подушки */
    ctx.fillStyle = '#f0f0f2'; ctx.fillRect(1, 0, 14, 8);
    ctx.fillStyle = '#d4d8e0'; ctx.fillRect(1, 6, 14, 2);
    ctx.fillStyle = '#7a522c'; ctx.fillRect(0, 0, 1, 16); ctx.fillRect(15, 0, 1, 16);
    ctx.fillStyle = '#8b5e34'; ctx.fillRect(0, 8, 16, 8);
    ctx.fillStyle = '#63401f'; ctx.fillRect(1, 12, 14, 3);
  },
  bed_foot_end(ctx) {
    /* Торец изножья: свисающее красное одеяло + деревянная рама */
    ctx.fillStyle = '#b82424'; ctx.fillRect(0, 0, 16, 9);
    ctx.fillStyle = '#941a1a'; ctx.fillRect(0, 7, 16, 2);
    ctx.fillStyle = '#8b5e34'; ctx.fillRect(0, 9, 16, 7);
    ctx.fillStyle = '#63401f'; ctx.fillRect(0, 13, 16, 3);
  },
  oak_door(ctx, rng) {
    TILE_PAINTERS.oak_door_top(ctx, rng);
  },
  oak_door_top(ctx, rng) {
    /* Верхняя половина оригинальной дубовой двери Minecraft: 4 прозрачных окошка + ручка и петли */
    ctx.clearRect(0, 0, 16, 16);
    const wood = ['#9c723c', '#8f6632', '#a87d44', '#7d5628'];
    noiseFillSub(ctx, rng, 0, 0, 16, 16, wood);
    /* Тёмная деревянная обвязка и перекладины */
    ctx.fillStyle = '#6b4720';
    ctx.fillRect(0, 0, 16, 2);
    ctx.fillRect(0, 0, 2, 16);
    ctx.fillRect(14, 0, 2, 16);
    ctx.fillRect(7, 2, 2, 14);
    ctx.fillRect(2, 6, 12, 2);
    ctx.fillRect(2, 11, 12, 2);
    /* 4 полностью прозрачных проёма окон (как в оригинале) */
    ctx.clearRect(3, 3, 4, 3);
    ctx.clearRect(9, 3, 4, 3);
    ctx.clearRect(3, 8, 4, 3);
    ctx.clearRect(9, 8, 4, 3);
    /* Железные петли слева */
    ctx.fillStyle = '#5a6068';
    ctx.fillRect(0, 3, 2, 2);
    ctx.fillRect(0, 12, 2, 2);
    /* Железная дверная ручка справа внизу */
    ctx.fillStyle = '#484e56';
    ctx.fillRect(11, 13, 3, 2);
    ctx.fillStyle = '#9aa2ad';
    ctx.fillRect(11, 13, 2, 1);
  },
  oak_door_bottom(ctx, rng) {
    /* Нижняя половина оригинальной дубовой двери Minecraft: филёнки и петли */
    const wood = ['#9c723c', '#8f6632', '#a87d44', '#7d5628'];
    noiseFillSub(ctx, rng, 0, 0, 16, 16, wood);
    ctx.fillStyle = '#6b4720';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 14, 16, 2);
    ctx.fillRect(0, 0, 2, 16);
    ctx.fillRect(14, 0, 2, 16);
    ctx.fillRect(7, 0, 2, 16);
    ctx.fillRect(2, 7, 12, 2);
    /* Углублённые деревянные филёнки */
    for (const [fx, fy] of [[3, 2], [9, 2], [3, 9], [9, 9]]) {
      ctx.fillStyle = '#734d22'; ctx.fillRect(fx, fy, 4, 4);
      ctx.fillStyle = '#8b602e'; ctx.fillRect(fx + 1, fy + 1, 3, 3);
    }
    /* Железные петли слева */
    ctx.fillStyle = '#5a6068';
    ctx.fillRect(0, 2, 2, 2);
    ctx.fillRect(0, 11, 2, 2);
  },
  sponge(ctx, rng) {
    noiseFillSub(ctx, rng, 0, 0, 16, 16, ['#d9c94a', '#e3d55b', '#c7b538', '#ccb93f']);
    const pores = [[2, 2, 2, 2], [9, 1, 3, 2], [13, 5, 2, 3], [5, 6, 3, 3], [1, 10, 3, 2], [10, 10, 2, 3], [5, 13, 2, 2]];
    for (const [px, py, pw, ph] of pores) {
      ctx.fillStyle = '#8f7e1c'; ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#a89626'; ctx.fillRect(px, py, Math.max(1, pw - 1), 1);
    }
  },
  wet_sponge(ctx, rng) {
    noiseFillSub(ctx, rng, 0, 0, 16, 16, ['#9ca644', '#a8b34d', '#869134', '#929c3b']);
    const pores = [[2, 2, 2, 2], [9, 1, 3, 2], [13, 5, 2, 3], [5, 6, 3, 3], [1, 10, 3, 2], [10, 10, 2, 3], [5, 13, 2, 2]];
    for (const [px, py, pw, ph] of pores) {
      ctx.fillStyle = '#56611c'; ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#4e7a6b'; ctx.fillRect(px + pw - 1, py + ph - 1, 1, 1);
    }
  },
  spawner(ctx) {
    /* Оригинальная решётчатая клетка спавнера Minecraft (16×16 с прозрачными просветами) */
    ctx.clearRect(0, 0, 16, 16);
    ctx.fillStyle = '#18232e';
    ctx.fillRect(0, 0, 16, 2); ctx.fillRect(0, 14, 16, 2);
    ctx.fillRect(0, 0, 2, 16); ctx.fillRect(14, 0, 2, 16);
    ctx.fillRect(4, 2, 1, 12); ctx.fillRect(11, 2, 1, 12);
    ctx.fillRect(2, 4, 12, 1); ctx.fillRect(2, 11, 12, 1);
    ctx.fillStyle = '#2d4154';
    ctx.fillRect(1, 1, 14, 1); ctx.fillRect(1, 1, 1, 14);
    ctx.fillRect(6, 6, 4, 4);
    ctx.fillStyle = '#435d75';
    ctx.fillRect(6, 6, 3, 1);
    ctx.fillStyle = '#ff6b1a';
    ctx.fillRect(7, 7, 2, 2);
  },
  /* Оригинальные текстуры лисицы Minecraft (16×16) в золотом и каменном исполнении */
  gold_fox_fur(ctx, rng) {
    noiseFillSub(ctx, rng, 0, 0, 16, 16, ['#e8b628', '#f2c83d', '#d49d1a', '#f7d863']);
  },
  gold_fox_face(ctx, rng) {
    /* Широкая морда оригинальной лисицы Minecraft: глаза по краям, светлые щёчки снизу */
    noiseFillSub(ctx, rng, 0, 0, 16, 16, ['#e8b628', '#f2c83d', '#d9a41e']);
    /* Светлые щёчки снизу по бокам */
    ctx.fillStyle = '#fff5cc';
    ctx.fillRect(0, 12, 6, 4); ctx.fillRect(10, 12, 6, 4);
    ctx.fillStyle = '#ffe999';
    ctx.fillRect(0, 11, 5, 1); ctx.fillRect(11, 11, 5, 1);
    /* Глаза по краям (как у оригинальной лисицы Minecraft: белый край + тёмный зрачок к центру) */
    ctx.fillStyle = '#fff9e0'; ctx.fillRect(1, 8, 2, 3); ctx.fillRect(13, 8, 2, 3);
    ctx.fillStyle = '#3b2606'; ctx.fillRect(3, 8, 2, 3); ctx.fillRect(11, 8, 2, 3);
    /* Надбровные тени */
    ctx.fillStyle = '#b88212'; ctx.fillRect(1, 7, 4, 1); ctx.fillRect(11, 7, 4, 1);
  },
  gold_fox_snout(ctx, rng) {
    noiseFillSub(ctx, rng, 0, 0, 16, 16, ['#f2c83d', '#e5b224']);
    ctx.fillStyle = '#fff3bf'; ctx.fillRect(0, 10, 16, 6);
    ctx.fillStyle = '#2e1d04'; ctx.fillRect(4, 3, 8, 6); // тёмный носик по центру
    ctx.fillStyle = '#5c3c0c'; ctx.fillRect(5, 3, 6, 2);
  },
  gold_fox_tail_tip(ctx, rng) {
    noiseFillSub(ctx, rng, 0, 0, 16, 16, ['#fff6d6', '#fffbeb', '#f7e7b4', '#fff2c2']);
  },
  gold_fox_ear(ctx, rng) {
    noiseFillSub(ctx, rng, 0, 0, 16, 16, ['#e8b628', '#d49d1a']);
    ctx.fillStyle = '#3b2606'; ctx.fillRect(0, 0, 16, 5); // тёмные кончики ушек
    ctx.fillStyle = '#fff2bd'; ctx.fillRect(3, 5, 10, 9); // светлая внутренняя часть
  },
  gold_fox_leg(ctx, rng) {
    noiseFillSub(ctx, rng, 0, 0, 16, 16, ['#d9a41e', '#c99316']);
    ctx.fillStyle = '#3b2606'; ctx.fillRect(0, 11, 16, 5); // тёмные лапки снизу
  },
  stone_fox_fur(ctx, rng) {
    noiseFillSub(ctx, rng, 0, 0, 16, 16, ['#8c9096', '#9a9fa6', '#7d8187', '#a6abb2']);
  },
  stone_fox_face(ctx, rng) {
    noiseFillSub(ctx, rng, 0, 0, 16, 16, ['#8c9096', '#9a9fa6', '#7f838a']);
    ctx.fillStyle = '#d4d8de';
    ctx.fillRect(0, 12, 6, 4); ctx.fillRect(10, 12, 6, 4);
    ctx.fillStyle = '#bec3ca';
    ctx.fillRect(0, 11, 5, 1); ctx.fillRect(11, 11, 5, 1);
    ctx.fillStyle = '#e4e8ee'; ctx.fillRect(1, 8, 2, 3); ctx.fillRect(13, 8, 2, 3);
    ctx.fillStyle = '#25282e'; ctx.fillRect(3, 8, 2, 3); ctx.fillRect(11, 8, 2, 3);
    ctx.fillStyle = '#63676e'; ctx.fillRect(1, 7, 4, 1); ctx.fillRect(11, 7, 4, 1);
  },
  stone_fox_snout(ctx, rng) {
    noiseFillSub(ctx, rng, 0, 0, 16, 16, ['#9a9fa6', '#8a8e94']);
    ctx.fillStyle = '#cfd4db'; ctx.fillRect(0, 10, 16, 6);
    ctx.fillStyle = '#1f2228'; ctx.fillRect(4, 3, 8, 6);
    ctx.fillStyle = '#3e434d'; ctx.fillRect(5, 3, 6, 2);
  },
  stone_fox_tail_tip(ctx, rng) {
    noiseFillSub(ctx, rng, 0, 0, 16, 16, ['#dfe4eb', '#eef2f7', '#cfd5de', '#d8dde6']);
  },
  stone_fox_ear(ctx, rng) {
    noiseFillSub(ctx, rng, 0, 0, 16, 16, ['#8c9096', '#7d8187']);
    ctx.fillStyle = '#25282e'; ctx.fillRect(0, 0, 16, 5);
    ctx.fillStyle = '#cfd4db'; ctx.fillRect(3, 5, 10, 9);
  },
  stone_fox_leg(ctx, rng) {
    noiseFillSub(ctx, rng, 0, 0, 16, 16, ['#7d8187', '#71757a']);
    ctx.fillStyle = '#25282e'; ctx.fillRect(0, 11, 16, 5);
  },
};

function buildCrackTextures() {
  crackTextures.length = 0;
  /* 10 стадий трещин 16×16 для анимации ломания блока */
  const branches = [
    [[8, 8], [7, 7], [6, 7], [5, 6], [4, 5], [3, 5], [2, 4], [1, 3]],
    [[8, 8], [9, 7], [10, 6], [11, 6], [12, 5], [13, 4], [14, 3], [15, 2]],
    [[8, 8], [8, 9], [7, 10], [7, 11], [6, 12], [5, 13], [4, 14], [3, 15]],
    [[8, 8], [9, 9], [10, 10], [11, 11], [12, 12], [13, 13], [14, 14], [15, 15]],
    [[6, 7], [5, 8], [4, 9], [3, 10], [2, 11], [1, 12]],
    [[10, 6], [10, 5], [9, 4], [9, 3], [8, 2], [8, 1]],
    [[10, 10], [11, 9], [12, 9], [13, 8], [14, 8], [15, 7]],
    [[7, 11], [8, 12], [9, 13], [10, 14], [11, 15]],
  ];
  for (let stage = 0; stage < 10; stage++) {
    const c = document.createElement('canvas');
    c.width = c.height = TILE;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, TILE, TILE);
    const activeBranches = Math.min(branches.length, 2 + stage);
    const reach = Math.ceil(((stage + 1) / 10) * 8);
    for (let b = 0; b < activeBranches; b++) {
      const pts = branches[b];
      const len = Math.min(pts.length, reach);
      for (let i = 0; i < len; i++) {
        const [x, y] = pts[i];
        ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
        ctx.fillRect(x, y, 1, 1);
        if (stage >= 5 && i > 0 && i < len - 1) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
          ctx.fillRect(Math.min(15, x + 1), y, 1, 1);
        }
        if (stage >= 8 && i % 2 === 0) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
          ctx.fillRect(x, Math.min(15, y + 1), 1, 1);
        }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    crackTextures.push(tex);
  }
}

function noiseFillSub(ctx, rng, x0, y0, w, h, colors) {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      ctx.fillStyle = colors[(rng() * colors.length) | 0];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function makeTileCanvas(painter, tileSeed) {
  const c = document.createElement('canvas');
  c.width = c.height = TILE;
  const ctx = c.getContext('2d');
  painter(ctx, mulberry32(tileSeed));
  return c;
}

function applyVoxelLightingShader(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uDayLight = dayLightUniform;
    shader.uniforms.uWarmTint = warmTintUniform;
    shader.vertexShader = 'attribute float blockLight;\nvarying float vBlockLight;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvBlockLight = blockLight;'
      );
    shader.fragmentShader = 'uniform float uDayLight;\nuniform vec3 uWarmTint;\nvarying float vBlockLight;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nvec3 skyL = vec3(uDayLight);\nvec3 blkL = uWarmTint * vBlockLight;\ndiffuseColor.rgb *= max(skyL, blkL);'
      );
  };
}

function buildAtlas() {
  atlasCanvas = document.createElement('canvas');
  atlasCanvas.width = atlasCanvas.height = ATLAS_SIZE;
  const ctx = atlasCanvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  TILE_NAMES.forEach((name, i) => {
    const tile = makeTileCanvas(TILE_PAINTERS[name], i * 7919 + 13);
    const col = i % ATLAS_TILES;
    const row = Math.floor(i / ATLAS_TILES);
    ctx.drawImage(tile, col * TILE, row * TILE);
  });

  atlasTexture = new THREE.CanvasTexture(atlasCanvas);
  atlasTexture.magFilter = THREE.NearestFilter;
  atlasTexture.minFilter = THREE.NearestFilter;
  atlasTexture.generateMipmaps = false;
  if (THREE.SRGBColorSpace) atlasTexture.colorSpace = THREE.SRGBColorSpace;

  opaqueMaterial = new THREE.MeshBasicMaterial({
    map: atlasTexture,
    vertexColors: true,
  });
  applyVoxelLightingShader(opaqueMaterial);

  cutoutMaterial = new THREE.MeshBasicMaterial({
    map: atlasTexture,
    vertexColors: true,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });
  applyVoxelLightingShader(cutoutMaterial);

  transparentMaterial = new THREE.MeshBasicMaterial({
    map: atlasTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  applyVoxelLightingShader(transparentMaterial);

  emissiveMaterial = new THREE.MeshBasicMaterial({
    map: atlasTexture,
    vertexColors: true,
  });

  emissiveCutoutMaterial = new THREE.MeshBasicMaterial({
    map: atlasTexture,
    vertexColors: true,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });

  buildPortalMaterials();
  buildCrackTextures();
}

function buildPortalMaterials() {
  /* Анимированная текстура фиолетового вихря портала Нижнего мира */
  const nc = document.createElement('canvas');
  nc.width = nc.height = 32;
  const nctx = nc.getContext('2d');
  nctx.imageSmoothingEnabled = false;
  const nrng = mulberry32(9041);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const wave = Math.sin(x * 0.42 + y * 0.28) + Math.cos(y * 0.36 - x * 0.2);
      const r = nrng();
      if (wave > 1.05) nctx.fillStyle = '#e0a6ff';
      else if (wave > 0.35) nctx.fillStyle = r < 0.5 ? '#a84aff' : '#9432f0';
      else if (wave > -0.45) nctx.fillStyle = r < 0.5 ? '#721ed4' : '#6316bd';
      else nctx.fillStyle = '#480b8f';
      nctx.fillRect(x, y, 1, 1);
    }
  }
  netherPortalTexture = new THREE.CanvasTexture(nc);
  netherPortalTexture.magFilter = THREE.NearestFilter;
  netherPortalTexture.minFilter = THREE.NearestFilter;
  netherPortalTexture.wrapS = THREE.RepeatWrapping;
  netherPortalTexture.wrapT = THREE.RepeatWrapping;
  netherPortalTexture.generateMipmaps = false;
  if (THREE.SRGBColorSpace) netherPortalTexture.colorSpace = THREE.SRGBColorSpace;
  netherPortalMaterial = new THREE.MeshBasicMaterial({
    map: netherPortalTexture,
    transparent: true,
    opacity: 0.80,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  /* Анимированная оранжево-розово-золотая текстура портала Свити Фокс */
  const sc = document.createElement('canvas');
  sc.width = sc.height = 32;
  const sctx = sc.getContext('2d');
  sctx.imageSmoothingEnabled = false;
  const srng = mulberry32(8821);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const wave = Math.sin(x * 0.38 - y * 0.28) + Math.cos(y * 0.34 + x * 0.22);
      const r = srng();
      if (wave > 1.0) sctx.fillStyle = '#fff0a6';
      else if (wave > 0.3) sctx.fillStyle = r < 0.5 ? '#ff9944' : '#ff8ec2';
      else if (wave > -0.4) sctx.fillStyle = r < 0.5 ? '#f06424' : '#e85a98';
      else sctx.fillStyle = '#b82e1c';
      sctx.fillRect(x, y, 1, 1);
    }
  }
  sweetiePortalTexture = new THREE.CanvasTexture(sc);
  sweetiePortalTexture.magFilter = THREE.NearestFilter;
  sweetiePortalTexture.minFilter = THREE.NearestFilter;
  sweetiePortalTexture.wrapS = THREE.RepeatWrapping;
  sweetiePortalTexture.wrapT = THREE.RepeatWrapping;
  sweetiePortalTexture.generateMipmaps = false;
  if (THREE.SRGBColorSpace) sweetiePortalTexture.colorSpace = THREE.SRGBColorSpace;
  sweetiePortalMaterial = new THREE.MeshBasicMaterial({
    map: sweetiePortalTexture,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  /* Анимированная 16×16 текстура воды Minecraft (water_still с плавной интерполяцией кадров) */
  waterAnimCanvas = document.createElement('canvas');
  waterAnimCanvas.width = waterAnimCanvas.height = TILE;
  waterAnimCtx = waterAnimCanvas.getContext('2d');
  waterAnimCtx.imageSmoothingEnabled = false;
  paintMinecraftWaterFrame(waterAnimCtx, 0);

  waterTexture = new THREE.CanvasTexture(waterAnimCanvas);
  waterTexture.magFilter = THREE.NearestFilter;
  waterTexture.minFilter = THREE.NearestFilter;
  waterTexture.wrapS = THREE.RepeatWrapping;
  waterTexture.wrapT = THREE.RepeatWrapping;
  waterTexture.generateMipmaps = false;
  if (THREE.SRGBColorSpace) waterTexture.colorSpace = THREE.SRGBColorSpace;

  waterMaterial = new THREE.MeshBasicMaterial({
    map: waterTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  applyVoxelLightingShader(waterMaterial);
}

/* 16×16 бесшовная мозаика оригинальной воды Minecraft (water_still, interpolate: true) */
const MC_WATER_GRID = (() => {
  const rng = mulberry32(41731);
  const g = new Float32Array(16 * 16);
  const p = new Float32Array(16 * 16);
  for (let i = 0; i < 256; i++) {
    g[i] = rng();
    p[i] = rng() * Math.PI * 2;
  }
  return { g, p };
})();

function sampleWaterCell(x, y, phase) {
  const ix = ((x % 16) + 16) & 15;
  const iy = ((y % 16) + 16) & 15;
  const idx = (iy << 4) | ix;
  return 0.5 + 0.5 * Math.sin(phase + MC_WATER_GRID.p[idx]) * 0.55 + (MC_WATER_GRID.g[idx] - 0.5) * 0.45;
}

function paintMinecraftWaterFrame(ctx, phase) {
  if (!ctx) return;
  /* Палитра оригинального Minecraft water_still (оттенок #3F76E4) */
  const pal = [
    [45, 96, 196],
    [54, 108, 212],
    [63, 118, 228],
    [74, 130, 238],
    [89, 146, 246],
    [110, 165, 252],
  ];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      /* Сглаженное 3×3 бесшовное усреднение — характерная мягкая пиксельная мозаика Minecraft */
      const c = sampleWaterCell(x, y, phase) * 0.36
        + sampleWaterCell(x - 1, y, phase) * 0.14
        + sampleWaterCell(x + 1, y, phase) * 0.14
        + sampleWaterCell(x, y - 1, phase) * 0.12
        + sampleWaterCell(x, y + 1, phase) * 0.12
        + sampleWaterCell(x - 1, y - 1, phase) * 0.06
        + sampleWaterCell(x + 1, y + 1, phase) * 0.06;
      const t = clamp((c - 0.24) / 0.52, 0, 1) * (pal.length - 1);
      const i0 = Math.floor(t);
      const i1 = Math.min(pal.length - 1, i0 + 1);
      const f = t - i0;
      const r = Math.round(pal[i0][0] + (pal[i1][0] - pal[i0][0]) * f);
      const g = Math.round(pal[i0][1] + (pal[i1][1] - pal[i0][1]) * f);
      const b = Math.round(pal[i0][2] + (pal[i1][2] - pal[i0][2]) * f);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function updatePortalAnimation(dt) {
  portalAnimTime += dt;
  if (netherPortalTexture && netherPortalMaterial) {
    netherPortalTexture.offset.y = (portalAnimTime * 0.42) % 1;
    netherPortalTexture.offset.x = Math.sin(portalAnimTime * 1.5) * 0.12;
    netherPortalMaterial.opacity = 0.74 + Math.sin(portalAnimTime * 3.8) * 0.10;
  }
  if (sweetiePortalTexture && sweetiePortalMaterial) {
    sweetiePortalTexture.offset.y = (portalAnimTime * 0.38) % 1;
    sweetiePortalTexture.offset.x = Math.cos(portalAnimTime * 1.4) * 0.14;
    sweetiePortalMaterial.opacity = 0.78 + Math.sin(portalAnimTime * 3.4) * 0.10;
  }
  if (waterTexture && waterAnimCtx) {
    waterAnimTimer += dt;
    if (waterAnimTimer >= 0.14) {
      waterAnimTimer = 0;
      paintMinecraftWaterFrame(waterAnimCtx, portalAnimTime * 1.65);
      waterTexture.needsUpdate = true;
    }
  }
}

const TILE_UV_CACHE = new Array(ATLAS_TILES * ATLAS_TILES);
function tileUV(tile) {
  let cached = TILE_UV_CACHE[tile];
  if (cached) return cached;
  const col = tile % ATLAS_TILES;
  const row = Math.floor(tile / ATLAS_TILES);
  const u0 = (col * TILE + UV_INSET) / ATLAS_SIZE;
  const u1 = ((col + 1) * TILE - UV_INSET) / ATLAS_SIZE;
  const v1 = 1 - (row * TILE + UV_INSET) / ATLAS_SIZE;
  const v0 = 1 - ((row + 1) * TILE - UV_INSET) / ATLAS_SIZE;
  cached = [u0, v0, u1, v1];
  TILE_UV_CACHE[tile] = cached;
  return cached;
}
