const Jimp = require('jimp');
const fs = require('fs');
const path = require('path');

const ASSETS_DIR = path.join(__dirname, '..', 'public', 'assets');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

async function savePNG(image, filePath) {
  ensureDir(path.dirname(filePath));
  await image.writeAsync(filePath);
  console.log(`  -> ${path.relative(ASSETS_DIR, filePath)}`);
}

function hexToRGBA(hex, alpha = 255) {
  if (!hex) return 0x00000000;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return Jimp.rgbaToInt(r, g, b, alpha);
}

async function createImage(w, h, color) {
  const img = new Jimp(w, h, color);
  return img;
}

function drawRect(img, x, y, w, h, color) {
  for (let py = y; py < y + h && py < img.bitmap.height; py++) {
    for (let px = x; px < x + w && px < img.bitmap.width; px++) {
      if (px >= 0 && py >= 0) {
        img.setPixelColor(color, px, py);
      }
    }
  }
}

function drawCircle(img, cx, cy, radius, color) {
  for (let py = cy - radius; py <= cy + radius; py++) {
    for (let px = cx - radius; px <= cx + radius; px++) {
      if (px >= 0 && px < img.bitmap.width && py >= 0 && py < img.bitmap.height) {
        const dx = px - cx, dy = py - cy;
        if (dx * dx + dy * dy <= radius * radius) {
          img.setPixelColor(color, px, py);
        }
      }
    }
  }
}

function drawEllipse(img, cx, cy, rx, ry, color) {
  for (let py = cy - ry; py <= cy + ry; py++) {
    for (let px = cx - rx; px <= cx + rx; px++) {
      if (px >= 0 && px < img.bitmap.width && py >= 0 && py < img.bitmap.height) {
        const dx = (px - cx) / rx, dy = (py - cy) / ry;
        if (dx * dx + dy * dy <= 1) {
          img.setPixelColor(color, px, py);
        }
      }
    }
  }
}

function drawTriangle(img, x1, y1, x2, y2, x3, y3, color) {
  const minX = Math.max(0, Math.min(x1, x2, x3));
  const maxX = Math.min(img.bitmap.width - 1, Math.max(x1, x2, x3));
  const minY = Math.max(0, Math.min(y1, y2, y3));
  const maxY = Math.min(img.bitmap.height - 1, Math.max(y1, y2, y3));

  function edge(e1x, e1y, e2x, e2y, px, py) {
    return (e2x - e1x) * (py - e1y) - (e2y - e1y) * (px - e1x);
  }

  for (let py = minY; py <= maxY; py++) {
    for (let px = minX; px <= maxX; px++) {
      const e1 = edge(x1, y1, x2, y2, px, py);
      const e2 = edge(x2, y2, x3, y3, px, py);
      const e3 = edge(x3, y3, x1, y1, px, py);
      if ((e1 >= 0 && e2 >= 0 && e3 >= 0) || (e1 <= 0 && e2 <= 0 && e3 <= 0)) {
        img.setPixelColor(color, px, py);
      }
    }
  }
}

function drawRoundedRect(img, x, y, w, h, r, color) {
  for (let py = y; py < y + h && py < img.bitmap.height; py++) {
    for (let px = x; px < x + w && px < img.bitmap.width; px++) {
      if (px < 0 || py < 0) continue;
      const top = py < y + r, bottom = py >= y + h - r;
      const left = px < x + r, right = px >= x + w - r;

      if (top && left) {
        const dx = px - (x + r), dy = py - (y + r);
        if (dx * dx + dy * dy > r * r) continue;
      } else if (top && right) {
        const dx = px - (x + w - r - 1), dy = py - (y + r);
        if (dx * dx + dy * dy > r * r) continue;
      } else if (bottom && left) {
        const dx = px - (x + r), dy = py - (y + h - r - 1);
        if (dx * dx + dy * dy > r * r) continue;
      } else if (bottom && right) {
        const dx = px - (x + w - r - 1), dy = py - (y + h - r - 1);
        if (dx * dx + dy * dy > r * r) continue;
      }
      img.setPixelColor(color, px, py);
    }
  }
}

function addShadow(img, x, y, w, h, blur, offsetX, offsetY, shadowColor) {
  const shadowImg = new Jimp(w + blur * 2, h + blur * 2, 0x00000000);
  for (let py = blur; py < blur + h; py++) {
    for (let px = blur; px < blur + w; px++) {
      shadowImg.setPixelColor(shadowColor, px, py);
    }
  }
  shadowImg.blur(blur);
  img.composite(shadowImg, x - blur + offsetX, y - blur + offsetY);
}

// --- TERRAIN ---
async function generateTerrain() {
  const dir = path.join(ASSETS_DIR, 'world', 'terrain');
  console.log('Generating Terrain...');

  const tiles = {
    grass_tile_01: { base: '#5a8f4a', dark: '#4a7d3a', light: '#6b9f5a' },
    dirt_tile_01: { base: '#8b7355', dark: '#7a6345', light: '#9a8365' },
    sand_tile_01: { base: '#d4c48a', dark: '#c4b47a', light: '#e4d49a' },
    stone_ground_tile_01: { base: '#8a8a8a', dark: '#7a7a7a', light: '#9a9a9a' },
    snow_tile_01: { base: '#e8e8f0', dark: '#d8d8e0', light: '#f0f0f8' },
    water_tile_01: { base: '#4a7aaa', dark: '#3a6a9a', light: '#5a8aba' },
    lava_tile_01: { base: '#cc4400', dark: '#ff6600', light: '#ffaa00' },
    road_dirt_straight_01: { base: '#9a8a6a', dark: '#8a7a5a', light: '#aa9a7a' },
    road_stone_straight_01: { base: '#7a7a7a', dark: '#6a6a6a', light: '#8a8a8a' },
  };

  for (const [name, cols] of Object.entries(tiles)) {
    const img = await createImage(128, 128, hexToRGBA(cols.base));
    const dark = hexToRGBA(cols.dark);
    const light = hexToRGBA(cols.light);

    for (let i = 0; i < 15; i++) {
      const px = Math.floor(Math.random() * 120);
      const py = Math.floor(Math.random() * 120);
      const c = Math.random() > 0.5 ? dark : light;
      drawRect(img, px, py, 4 + Math.floor(Math.random() * 6), 4 + Math.floor(Math.random() * 6), c);
    }

    if (name.includes('road')) {
      drawRect(img, 48, 0, 32, 128, hexToRGBA('#000000', 25));
      drawRect(img, 50, 0, 28, 128, hexToRGBA('#ffffff', 15));
    }

    if (name === 'water_tile_01') {
      for (let i = 0; i < 4; i++) {
        drawRect(img, Math.floor(Math.random() * 80), Math.floor(Math.random() * 120), 24 + Math.floor(Math.random() * 16), 2, hexToRGBA('#ffffff', 15));
      }
    }

    if (name === 'lava_tile_01') {
      for (let i = 0; i < 6; i++) {
        drawCircle(img, Math.floor(Math.random() * 120) + 4, Math.floor(Math.random() * 120) + 4, 3 + Math.floor(Math.random() * 3), hexToRGBA('#ffcc00', 60));
      }
    }

    await savePNG(img, path.join(dir, `${name}.png`));
  }
}

// --- NATURE ---
async function generateNature() {
  const dir = path.join(ASSETS_DIR, 'world', 'nature');
  console.log('Generating Nature...');

  async function treeOak() {
    const img = await createImage(128, 128, 0x00000000);
    const tr = hexToRGBA('#5a3a1a');
    const bg1 = hexToRGBA('#3a8a3a');
    const bg2 = hexToRGBA('#4a9a4a');
    addShadow(img, 52, 40, 24, 36, 6, 2, 3, hexToRGBA('#000000', 50));
    drawRoundedRect(img, 52, 40, 24, 36, 4, tr);
    drawCircle(img, 64, 30, 34, bg1);
    drawCircle(img, 46, 20, 24, bg2);
    drawCircle(img, 82, 22, 22, bg2);
    return img;
  }

  async function treePine() {
    const img = await createImage(128, 128, 0x00000000);
    addShadow(img, 56, 48, 16, 24, 6, 2, 3, hexToRGBA('#000000', 50));
    drawRoundedRect(img, 56, 48, 16, 24, 4, hexToRGBA('#4a2a0a'));
    drawTriangle(img, 64, 14, 28, 62, 100, 62, hexToRGBA('#2a6a2a'));
    drawTriangle(img, 64, 26, 34, 66, 94, 66, hexToRGBA('#3a7a3a'));
    return img;
  }

  async function bush() {
    const img = await createImage(64, 64, 0x00000000);
    addShadow(img, 10, 14, 44, 38, 6, 1, 2, hexToRGBA('#000000', 40));
    drawCircle(img, 32, 38, 22, hexToRGBA('#3a7a3a'));
    drawCircle(img, 20, 30, 16, hexToRGBA('#4a8a4a'));
    drawCircle(img, 44, 30, 16, hexToRGBA('#4a8a4a'));
    drawCircle(img, 32, 38, 14, hexToRGBA('#2a6a2a'));
    return img;
  }

  async function rockSmall() {
    const img = await createImage(64, 64, 0x00000000);
    addShadow(img, 14, 16, 36, 28, 5, 1, 2, hexToRGBA('#000000', 50));
    drawEllipse(img, 32, 36, 18, 12, hexToRGBA('#7a7a7a'));
    drawEllipse(img, 28, 30, 10, 8, hexToRGBA('#8a8a8a'));
    return img;
  }

  async function rockLarge() {
    const img = await createImage(128, 128, 0x00000000);
    addShadow(img, 20, 24, 80, 56, 8, 2, 3, hexToRGBA('#000000', 50));
    drawEllipse(img, 64, 62, 40, 28, hexToRGBA('#6a6a6a'));
    drawEllipse(img, 56, 52, 24, 16, hexToRGBA('#7a7a7a'));
    drawEllipse(img, 48, 44, 12, 10, hexToRGBA('#8a8a8a'));
    return img;
  }

  async function flowerPatch() {
    const img = await createImage(64, 64, 0x00000000);
    drawEllipse(img, 32, 36, 20, 14, hexToRGBA('#3a7a3a'));
    const flowers = [
      [22, 30], [42, 28], [32, 36], [26, 40], [38, 38]
    ];
    for (const [fx, fy] of flowers) {
      const color = Math.random() > 0.5 ? hexToRGBA('#ff6b6b') : hexToRGBA('#ffd93d');
      for (let a = 0; a < 5; a++) {
        const angle = (a / 5) * Math.PI * 2;
        for (let r = 0; r < 4; r++) {
          const px = Math.round(fx + Math.cos(angle) * (2 + r * 0.5));
          const py = Math.round(fy + Math.sin(angle) * (2 + r * 0.5));
          if (px >= 0 && px < 64 && py >= 0 && py < 64) img.setPixelColor(color, px, py);
        }
      }
      drawCircle(img, fx, fy, 3, hexToRGBA('#ffdd44'));
    }
    return img;
  }

  async function mountainSmall() {
    const img = await createImage(128, 128, 0x00000000);
    addShadow(img, 10, 20, 108, 100, 8, 2, 3, hexToRGBA('#000000', 50));
    drawTriangle(img, 64, 14, 16, 118, 112, 118, hexToRGBA('#6a7a5a'));
    drawTriangle(img, 64, 30, 32, 118, 88, 118, hexToRGBA('#7a8a6a'));
    drawTriangle(img, 64, 14, 70, 36, 80, 28, hexToRGBA('#ffffff', 30));
    return img;
  }

  async function mountainLarge() {
    const img = await createImage(256, 256, 0x00000000);
    addShadow(img, 20, 24, 216, 220, 12, 3, 4, hexToRGBA('#000000', 60));
    drawTriangle(img, 128, 20, 30, 240, 226, 240, hexToRGBA('#5a6a4a'));
    drawTriangle(img, 128, 50, 60, 240, 180, 240, hexToRGBA('#6a7a5a'));
    drawTriangle(img, 148, 60, 100, 240, 220, 240, hexToRGBA('#7a8a6a'));
    drawTriangle(img, 128, 20, 140, 50, 155, 40, hexToRGBA('#ffffff', 25));
    return img;
  }

  async function lakeSmall() {
    const img = await createImage(128, 128, 0x00000000);
    drawEllipse(img, 64, 64, 40, 28, hexToRGBA('#3a7aaa'));
    drawEllipse(img, 58, 60, 26, 16, hexToRGBA('#4a8aba'));
    drawEllipse(img, 50, 54, 12, 8, hexToRGBA('#ffffff', 25));
    return img;
  }

  async function riverSegment() {
    const img = await createImage(128, 128, 0x00000000);
    drawEllipse(img, 64, 64, 24, 56, hexToRGBA('#3a7aaa'));
    drawEllipse(img, 64, 64, 16, 48, hexToRGBA('#4a8aba'));
    for (let y = 12; y < 116; y += 12) {
      drawRect(img, 58 + Math.round(Math.sin(y * 0.3) * 4), y, 12, 2, hexToRGBA('#ffffff', 20));
    }
    return img;
  }

  const assets = [
    ['tree_oak_01', treeOak],
    ['tree_pine_01', treePine],
    ['bush_01', bush],
    ['rock_small_01', rockSmall],
    ['rock_large_01', rockLarge],
    ['flower_patch_01', flowerPatch],
    ['mountain_small_01', mountainSmall],
    ['mountain_large_01', mountainLarge],
    ['lake_small_01', lakeSmall],
    ['river_segment_01', riverSegment],
  ];

  for (const [name, fn] of assets) {
    const img = await fn();
    await savePNG(img, path.join(dir, `${name}.png`));
  }
}

// --- BUILDING HELPER ---
async function drawBuilding(w, h, wallColor, roofColor, windows) {
  const img = await createImage(w, h, 0x00000000);
  const wall = hexToRGBA(wallColor);
  const shadow = hexToRGBA('#000000', 50);

  addShadow(img, 6, 8, w - 12, h - 10, 8, 2, 3, shadow);

  if (roofColor) {
    const roof = hexToRGBA(roofColor);
    drawTriangle(img, Math.floor(w / 2), 6, 10, Math.floor(h / 2) - 4, w - 10, Math.floor(h / 2) - 4, roof);
  }

  const roofOffset = roofColor ? Math.floor(h / 2) - 4 : 8;
  drawRoundedRect(img, 8, roofOffset, w - 16, h - roofOffset - 6, 4, wall);

  for (const win of windows) {
    drawRoundedRect(img, win.x, win.y, win.w, win.h, 3, hexToRGBA('#ffdd88'));
    if (win.frame) {
      drawRect(img, win.x + 2, win.y + 2, win.w - 4, win.h - 4, hexToRGBA('#ffeeaa'));
    }
    if (win.bars) {
      drawRect(img, win.x + Math.floor(win.w / 2) - 1, win.y + 2, 2, win.h - 4, hexToRGBA('#000000', 30));
      drawRect(img, win.x + 2, win.y + Math.floor(win.h / 2) - 1, win.w - 4, 2, hexToRGBA('#000000', 30));
    }
  }

  return img;
}

// --- MEDIEVAL ---
async function generateMedieval() {
  const dir = path.join(ASSETS_DIR, 'world', 'medieval');
  console.log('Generating Medieval...');

  const wh = [
    ['medieval_house_wood_01', 256, 256, '#8b6b4a', '#6b3a2a', [
      { x: 36, y: 138, w: 28, h: 32, frame: true },
      { x: 192, y: 138, w: 28, h: 32, frame: true },
      { x: 116, y: 150, w: 24, h: 36, frame: false, bars: false },
    ]],
    ['medieval_house_stone_01', 256, 256, '#7a7a7a', '#5a4a4a', [
      { x: 34, y: 136, w: 24, h: 30, frame: true },
      { x: 198, y: 136, w: 24, h: 30, frame: true },
      { x: 118, y: 148, w: 20, h: 34, frame: false, bars: false },
    ]],
    ['medieval_farm_01', 256, 128, '#7a5a3a', '#8a6a4a', [
      { x: 40, y: 42, w: 20, h: 20, frame: true },
      { x: 196, y: 42, w: 20, h: 20, frame: true },
    ]],
  ];

  for (const [name, w, h, wall, roof, wins] of wh) {
    const img = await drawBuilding(w, h, wall, roof, wins);

    if (name.includes('farm')) {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 6; c++) {
          const col = r % 2 ? '#5a8a3a' : '#6a9a4a';
          drawRect(img, 28 + c * 36, 72 + r * 20, 28, 14, hexToRGBA(col));
        }
      }
    }

    await savePNG(img, path.join(dir, `${name}.png`));
  }

  async function tower() {
    const img = await createImage(256, 256, 0x00000000);
    addShadow(img, 92, 16, 72, 220, 10, 2, 3, hexToRGBA('#000000', 60));
    drawRoundedRect(img, 96, 28, 64, 200, 6, hexToRGBA('#7a6a5a'));
    for (let y = 48; y < 220; y += 20) {
      drawRect(img, 100, y, 56, 1, hexToRGBA('#6a5a4a'));
    }
    drawTriangle(img, 128, 16, 84, 38, 172, 38, hexToRGBA('#5a4a3a'));
    for (let i = 0; i < 4; i++) {
      drawRect(img, 116 + i * 8, 64 + i * 20, 6, 10, hexToRGBA('#ffdd88'));
    }
    await savePNG(img, path.join(dir, 'medieval_tower_01.png'));
  }

  async function wall() {
    const img = await createImage(256, 128, 0x00000000);
    addShadow(img, 4, 16, 248, 64, 6, 2, 3, hexToRGBA('#000000', 50));
    drawRoundedRect(img, 6, 24, 244, 56, 6, hexToRGBA('#7a6a5a'));
    for (let x = 24; x < 240; x += 36) {
      drawRect(img, x, 28, 28, 14, hexToRGBA('#8a7a6a'));
    }
    drawRect(img, 6, 26, 244, 6, hexToRGBA('#6a5a4a'));
    await savePNG(img, path.join(dir, 'medieval_wall_straight_01.png'));
  }

  async function gate() {
    const img = await createImage(256, 256, 0x00000000);
    addShadow(img, 8, 16, 240, 220, 8, 2, 3, hexToRGBA('#000000', 50));
    drawRoundedRect(img, 10, 24, 236, 208, 6, hexToRGBA('#6a5a4a'));
    drawTriangle(img, 128, 8, 10, 24, 246, 24, hexToRGBA('#5a4a3a'));
    drawRoundedRect(img, 106, 120, 44, 100, 6, hexToRGBA('#3a2a1a'));
    drawRect(img, 16, 32, 24, 10, hexToRGBA('#8a7a6a'));
    drawRect(img, 216, 32, 24, 10, hexToRGBA('#8a7a6a'));
    await savePNG(img, path.join(dir, 'medieval_gate_01.png'));
  }

  async function castleKeep() {
    const img = await createImage(256, 256, 0x00000000);
    addShadow(img, 18, 16, 220, 220, 12, 3, 4, hexToRGBA('#000000', 60));
    drawRoundedRect(img, 22, 48, 212, 190, 8, hexToRGBA('#6a5a4a'));
    drawRoundedRect(img, 88, 20, 80, 54, 6, hexToRGBA('#5a4a3a'));
    for (let x = 32; x < 228; x += 30) {
      drawRect(img, x, 50, 22, 12, hexToRGBA('#7a6a5a'));
    }
    drawRect(img, 120, 80, 16, 28, hexToRGBA('#ffdd88'));
    drawRect(img, 58, 120, 24, 30, hexToRGBA('#ffdd88'));
    drawRect(img, 174, 120, 24, 30, hexToRGBA('#ffdd88'));
    drawRect(img, 30, 200, 60, 28, hexToRGBA('#5a4a3a'));
    drawRect(img, 166, 200, 60, 28, hexToRGBA('#5a4a3a'));
    await savePNG(img, path.join(dir, 'medieval_castle_keep_01.png'));
  }

  async function bridge() {
    const img = await createImage(256, 128, 0x00000000);
    addShadow(img, 4, 50, 248, 44, 6, 2, 3, hexToRGBA('#000000', 50));
    drawRoundedRect(img, 6, 54, 244, 36, 6, hexToRGBA('#7a6a5a'));
    for (let x = 24; x < 240; x += 28) {
      drawRect(img, x, 58, 20, 8, hexToRGBA('#8a7a6a'));
    }
    for (let x = 20; x < 240; x += 44) {
      drawRect(img, x, 68, 4, 14, hexToRGBA('#6a5a4a'));
    }
    await savePNG(img, path.join(dir, 'medieval_bridge_01.png'));
  }

  async function marketStall() {
    const img = await createImage(128, 128, 0x00000000);
    addShadow(img, 8, 60, 112, 56, 6, 2, 3, hexToRGBA('#000000', 40));
    drawRect(img, 14, 68, 100, 32, hexToRGBA('#8b6b4a'));
    drawRect(img, 62, 70, 4, 28, hexToRGBA('#7a5a3a'));
    drawRect(img, 34, 70, 4, 28, hexToRGBA('#7a5a3a'));
    drawRect(img, 90, 70, 4, 28, hexToRGBA('#7a5a3a'));
    drawTriangle(img, 64, 10, 8, 68, 120, 68, hexToRGBA('#d4a44a'));
    drawRect(img, 30, 54, 68, 6, hexToRGBA('#e4b45a'));
    await savePNG(img, path.join(dir, 'medieval_market_stall_01.png'));
  }

  await tower(); await wall(); await gate(); await castleKeep(); await bridge(); await marketStall();
}

// --- MODERN ---
async function generateModern() {
  const dir = path.join(ASSETS_DIR, 'world', 'modern');
  console.log('Generating Modern...');

  const buildings = [
    ['modern_house_01', 256, 256, '#d4c8a8', '#e8dcc8', [
      { x: 30, y: 138, w: 28, h: 28, frame: true },
      { x: 198, y: 138, w: 28, h: 28, frame: true },
    ]],
    ['modern_building_small_01', 256, 256, '#8a9aaa', null, [
      { x: 24, y: 40, w: 24, h: 26, frame: true },
      { x: 68, y: 40, w: 24, h: 26, frame: true },
      { x: 164, y: 40, w: 24, h: 26, frame: true },
      { x: 208, y: 40, w: 24, h: 26, frame: true },
      { x: 24, y: 86, w: 24, h: 26, frame: true },
      { x: 68, y: 86, w: 24, h: 26, frame: true },
      { x: 164, y: 86, w: 24, h: 26, frame: true },
      { x: 208, y: 86, w: 24, h: 26, frame: true },
    ]],
    ['small_shop_01', 256, 256, '#c8b8a0', null, [
      { x: 36, y: 64, w: 48, h: 42, frame: true },
      { x: 172, y: 64, w: 48, h: 42, frame: true },
    ]],
  ];

  for (const [name, w, h, wall, roof, wins] of buildings) {
    const img = await drawBuilding(w, h, wall, roof, wins);

    if (name === 'modern_house_01') {
      drawRect(img, 120, 156, 16, 28, hexToRGBA('#5a3a2a'));
      drawRect(img, 122, 158, 12, 8, hexToRGBA('#ffdd88'));
    }
    if (name === 'modern_building_small_01') {
      drawRect(img, 8, 226, 240, 12, hexToRGBA('#5a6a7a'));
    }
    if (name === 'small_shop_01') {
      drawRect(img, 8, 18, 240, 22, hexToRGBA('#4a6a8a'));
      drawRect(img, 116, 104, 20, 46, hexToRGBA('#5a3a2a'));
      drawRect(img, 106, 140, 40, 12, hexToRGBA('#7a4a2a'));
    }

    await savePNG(img, path.join(dir, `${name}.png`));
  }

  async function buildingTall() {
    const img = await createImage(128, 384, 0x00000000);
    addShadow(img, 6, 6, 116, 372, 10, 3, 4, hexToRGBA('#000000', 60));
    drawRoundedRect(img, 8, 8, 112, 368, 6, hexToRGBA('#6a7a8a'));
    drawRect(img, 12, 12, 104, 12, hexToRGBA('#7a8a9a'));
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 3; c++) {
        const x = 20 + c * 36;
        const y = 40 + r * 32;
        drawRect(img, x, y, 24, 20, hexToRGBA('#aaddff'));
        drawRect(img, x + 2, y + 2, 20, 16, hexToRGBA('#88bbdd'));
      }
    }
    await savePNG(img, path.join(dir, 'modern_building_tall_01.png'));
  }

  async function streetLamp() {
    const img = await createImage(64, 64, 0x00000000);
    drawRect(img, 30, 12, 4, 38, hexToRGBA('#4a4a4a'));
    drawRect(img, 18, 12, 28, 4, hexToRGBA('#4a4a4a'));
    drawRect(img, 29, 8, 6, 6, hexToRGBA('#4a4a4a'));
    drawCircle(img, 32, 10, 6, hexToRGBA('#ffdd44'));
    await savePNG(img, path.join(dir, 'street_lamp_01.png'));
  }

  async function parkBench() {
    const img = await createImage(64, 64, 0x00000000);
    addShadow(img, 6, 16, 52, 24, 4, 1, 2, hexToRGBA('#000000', 40));
    drawRect(img, 8, 22, 48, 8, hexToRGBA('#5a3a1a'));
    drawRect(img, 8, 32, 48, 8, hexToRGBA('#5a3a1a'));
    drawRect(img, 12, 40, 6, 12, hexToRGBA('#5a3a1a'));
    drawRect(img, 46, 40, 6, 12, hexToRGBA('#5a3a1a'));
    drawRect(img, 8, 18, 48, 8, hexToRGBA('#6a4a2a'));
    await savePNG(img, path.join(dir, 'park_bench_01.png'));
  }

  async function roadAsphalt() {
    const img = await createImage(256, 128, hexToRGBA('#3a3a3a'));
    for (let y = 0; y < 128; y += 16) {
      for (let x = 0; x < 256; x += 32) {
        drawRect(img, x, y, 16, 8, hexToRGBA('#ffffff', 6));
      }
    }
    for (let x = 0; x < 256; x += 32) {
      drawRect(img, x, 62, 16, 4, hexToRGBA('#ffdd44'));
    }
    await savePNG(img, path.join(dir, 'road_asphalt_straight_01.png'));
  }

  async function carParked() {
    const img = await createImage(128, 64, 0x00000000);
    addShadow(img, 6, 10, 116, 36, 6, 2, 3, hexToRGBA('#000000', 50));
    drawRoundedRect(img, 8, 14, 112, 28, 8, hexToRGBA('#cc4444'));
    drawRoundedRect(img, 28, 12, 44, 16, 6, hexToRGBA('#aa3333'));
    drawRect(img, 16, 16, 16, 10, hexToRGBA('#88bbdd'));
    drawRect(img, 64, 16, 16, 10, hexToRGBA('#88bbdd'));
    drawCircle(img, 26, 44, 6, hexToRGBA('#222222'));
    drawCircle(img, 102, 44, 6, hexToRGBA('#222222'));
    await savePNG(img, path.join(dir, 'car_parked_01.png'));
  }

  async function cityTree() {
    const img = await createImage(128, 128, 0x00000000);
    addShadow(img, 48, 52, 32, 60, 6, 2, 3, hexToRGBA('#000000', 50));
    drawRect(img, 60, 64, 8, 32, hexToRGBA('#5a3a1a'));
    drawRect(img, 56, 88, 16, 8, hexToRGBA('#5a3a1a'));
    drawCircle(img, 64, 48, 28, hexToRGBA('#4a8a4a'));
    drawCircle(img, 54, 36, 20, hexToRGBA('#5a9a5a'));
    await savePNG(img, path.join(dir, 'city_tree_01.png'));
  }

  await buildingTall(); await streetLamp(); await parkBench();
  await roadAsphalt(); await carParked(); await cityTree();
}

// --- ANCIENT ---
async function generateAncient() {
  const dir = path.join(ASSETS_DIR, 'world', 'ancient');
  console.log('Generating Ancient...');

  async function column() {
    const img = await createImage(64, 256, 0x00000000);
    addShadow(img, 18, 6, 28, 244, 8, 2, 3, hexToRGBA('#000000', 50));
    drawRoundedRect(img, 22, 8, 20, 238, 6, hexToRGBA('#b8a88a'));
    drawRoundedRect(img, 18, 8, 28, 10, 6, hexToRGBA('#c8b89a'));
    drawRoundedRect(img, 18, 236, 28, 10, 6, hexToRGBA('#c8b89a'));
    for (let y = 28; y < 230; y += 24) {
      drawRect(img, 24, y, 16, 2, hexToRGBA('#a8987a'));
    }
    await savePNG(img, path.join(dir, 'ancient_column_01.png'));
  }

  async function temple() {
    const img = await createImage(256, 256, 0x00000000);
    addShadow(img, 10, 8, 236, 240, 10, 2, 3, hexToRGBA('#000000', 50));
    drawRoundedRect(img, 12, 52, 232, 190, 6, hexToRGBA('#c8b89a'));
    drawTriangle(img, 128, 8, 6, 54, 250, 54, hexToRGBA('#b8a88a'));
    for (let x = 32; x < 230; x += 32) {
      drawRect(img, x, 54, 10, 8, hexToRGBA('#d8c8aa'));
    }
    drawRect(img, 22, 100, 28, 60, hexToRGBA('#a8987a'));
    drawRect(img, 206, 100, 28, 60, hexToRGBA('#a8987a'));
    drawRect(img, 116, 80, 24, 80, hexToRGBA('#a8987a'));
    await savePNG(img, path.join(dir, 'ancient_temple_01.png'));
  }

  async function ruinWall() {
    const img = await createImage(256, 128, 0x00000000);
    addShadow(img, 4, 10, 248, 70, 6, 2, 3, hexToRGBA('#000000', 50));
    drawRoundedRect(img, 6, 14, 244, 62, 6, hexToRGBA('#9a8a7a'));
    for (let x = 20; x < 240; x += 36) {
      drawRect(img, x, 18, 16, 26, hexToRGBA('#aa9a8a'));
    }
    drawRect(img, 116, 22, 24, 40, hexToRGBA('#8a7a6a'));
    await savePNG(img, path.join(dir, 'ancient_ruin_wall_01.png'));
  }

  async function statue() {
    const img = await createImage(128, 128, 0x00000000);
    addShadow(img, 34, 36, 60, 62, 8, 2, 3, hexToRGBA('#000000', 50));
    drawRect(img, 60, 40, 8, 24, hexToRGBA('#a8a090'));
    drawRect(img, 52, 58, 24, 6, hexToRGBA('#a8a090'));
    drawRect(img, 54, 28, 20, 14, hexToRGBA('#a8a090'));
    drawCircle(img, 64, 24, 10, hexToRGBA('#b8b0a0'));
    drawRect(img, 48, 64, 10, 22, hexToRGBA('#c8c0b0'));
    drawRect(img, 70, 64, 10, 22, hexToRGBA('#c8c0b0'));
    drawRect(img, 42, 84, 44, 10, hexToRGBA('#8a8070'));
    await savePNG(img, path.join(dir, 'ancient_statue_01.png'));
  }

  async function stonePath() {
    const img = await createImage(128, 64, 0x00000000);
    for (let x = 6; x < 120; x += 22) {
      addShadow(img, x, 8, 18, 32, 4, 1, 2, hexToRGBA('#000000', 30));
      drawRoundedRect(img, x, 10, 18, 30, 4, hexToRGBA('#9a8a7a'));
    }
    await savePNG(img, path.join(dir, 'stone_path_01.png'));
  }

  async function arch() {
    const img = await createImage(128, 256, 0x00000000);
    addShadow(img, 6, 120, 48, 120, 8, 2, 3, hexToRGBA('#000000', 50));
    drawRoundedRect(img, 8, 128, 44, 110, 6, hexToRGBA('#a8987a'));
    addShadow(img, 74, 120, 48, 120, 8, 2, 3, hexToRGBA('#000000', 50));
    drawRoundedRect(img, 76, 128, 44, 110, 6, hexToRGBA('#a8987a'));
    const arcColor = hexToRGBA('#b8a88a');
    for (let py = 120; py <= 140; py++) {
      for (let px = 40; px <= 88; px++) {
        const dx = px - 64, dy = py - 132;
        if (dx * dx + dy * dy >= 36 * 36 && dx * dx + dy * dy <= 52 * 52) {
          if (px >= 0 && px < 128 && py >= 0 && py < 256) img.setPixelColor(arcColor, px, py);
        }
      }
    }
    await savePNG(img, path.join(dir, 'ruin_arch_01.png'));
  }

  await column(); await temple(); await ruinWall();
  await statue(); await stonePath(); await arch();
}

// --- FANTASY ---
async function generateFantasy() {
  const dir = path.join(ASSETS_DIR, 'world', 'fantasy');
  console.log('Generating Fantasy...');

  async function tower() {
    const img = await createImage(256, 320, 0x00000000);
    addShadow(img, 100, 16, 56, 290, 12, 2, 3, hexToRGBA('#000000', 60));
    drawRoundedRect(img, 104, 24, 48, 272, 8, hexToRGBA('#5a3a7a'));
    drawRoundedRect(img, 96, 12, 64, 20, 6, hexToRGBA('#6a4a8a'));
    for (let y = 48; y < 290; y += 20) {
      drawRect(img, 108, y, 40, 3, hexToRGBA('#7a5a9a'));
    }
    drawCircle(img, 120, 66, 5, hexToRGBA('#aa88dd'));
    drawCircle(img, 136, 92, 5, hexToRGBA('#aa88dd'));
    await savePNG(img, path.join(dir, 'fantasy_tower_01.png'));
  }

  async function portal() {
    const img = await createImage(128, 256, 0x00000000);
    for (let py = 130; py <= 200; py++) {
      for (let px = 20; px <= 108; px++) {
        const dx = px - 64, dy = py - 132;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist >= 36 && dist <= 42 && dy >= 0) {
          img.setPixelColor(hexToRGBA('#2a1040'), px, py);
        }
      }
    }
    drawRect(img, 60, 130, 8, 112, hexToRGBA('#442266'));
    drawEllipse(img, 64, 132, 40, 12, hexToRGBA('#2a1040'));
    drawEllipse(img, 64, 132, 34, 10, hexToRGBA('#4a2a6a'));
    drawEllipse(img, 64, 132, 26, 8, hexToRGBA('#6633aa'));
    drawEllipse(img, 64, 132, 18, 6, hexToRGBA('#8844cc'));
    drawEllipse(img, 64, 132, 10, 4, hexToRGBA('#aa66ee'));
    await savePNG(img, path.join(dir, 'magic_portal_01.png'));
  }

  async function crystals() {
    const img = await createImage(128, 128, 0x00000000);
    const crystalData = [
      [54, 108, 40, '#aa44dd', '#cc66ff'],
      [72, 112, 32, '#8822bb', '#aa44dd'],
      [64, 116, 24, '#cc66ff', '#ee88ff'],
    ];
    for (const [cx, cy, h, c1, c2] of crystalData) {
      drawTriangle(img, cx - 6, cy + 4, cx, cy - h, cx + 6, cy + 4, hexToRGBA(c1));
      drawTriangle(img, cx - 2, cy + 2, cx, cy - h + 4, cx + 2, cy + 2, hexToRGBA(c2));
    }
    await savePNG(img, path.join(dir, 'crystal_cluster_01.png'));
  }

  async function giantTree() {
    const img = await createImage(256, 288, 0x00000000);
    addShadow(img, 112, 190, 32, 80, 10, 3, 4, hexToRGBA('#000000', 60));
    drawRoundedRect(img, 116, 200, 24, 60, 6, hexToRGBA('#4a2a0a'));
    drawCircle(img, 128, 140, 64, hexToRGBA('#3a6a2a'));
    drawCircle(img, 106, 116, 40, hexToRGBA('#4a8a3a'));
    drawCircle(img, 152, 126, 36, hexToRGBA('#4a8a3a'));
    drawCircle(img, 128, 104, 32, hexToRGBA('#4a8a3a'));
    drawCircle(img, 96, 112, 5, hexToRGBA('#ffdd88'));
    drawCircle(img, 132, 108, 5, hexToRGBA('#ffdd88'));
    drawCircle(img, 116, 98, 6, hexToRGBA('#ffdd88'));
    await savePNG(img, path.join(dir, 'giant_tree_01.png'));
  }

  async function elfHouse() {
    const img = await createImage(256, 256, 0x00000000);
    const cy = 230;
    addShadow(img, 72, 180, 112, 60, 10, 2, 3, hexToRGBA('#000000', 50));
    drawEllipse(img, 128, cy, 56, 18, hexToRGBA('#6a8a5a'));
    drawTriangle(img, 88, cy - 10, 128, 16, 168, cy - 10, hexToRGBA('#5a7a4a'));
    drawTriangle(img, 100, cy - 14, 128, 32, 156, cy - 14, hexToRGBA('#7a9a6a'));
    drawCircle(img, 128, cy - 8, 16, hexToRGBA('#ddaa66'));
    drawCircle(img, 128, cy - 8, 10, hexToRGBA('#cc8844'));
    drawRect(img, 124, cy + 6, 8, 14, hexToRGBA('#aa8844'));
    await savePNG(img, path.join(dir, 'elf_house_01.png'));
  }

  async function darkFortress() {
    const img = await createImage(288, 256, 0x00000000);
    addShadow(img, 12, 36, 264, 204, 12, 3, 4, hexToRGBA('#000000', 60));
    drawRoundedRect(img, 16, 44, 256, 192, 8, hexToRGBA('#2a1a3a'));
    for (let x = 24; x < 268; x += 28) {
      drawRect(img, x, 46, 20, 10, hexToRGBA('#3a2a4a'));
    }
    drawRect(img, 124, 20, 40, 34, hexToRGBA('#4a3a5a'));
    drawRoundedRect(img, 132, 56, 24, 40, 6, hexToRGBA('#1a0a2a'));
    drawRect(img, 140, 80, 8, 10, hexToRGBA('#ff4444'));
    drawRect(img, 20, 218, 44, 18, hexToRGBA('#3a2a4a'));
    drawRect(img, 224, 218, 44, 18, hexToRGBA('#3a2a4a'));
    await savePNG(img, path.join(dir, 'dark_fortress_01.png'));
  }

  await tower(); await portal(); await crystals();
  await giantTree(); await elfHouse(); await darkFortress();
}

// --- SCIFI ---
async function generateScifi() {
  const dir = path.join(ASSETS_DIR, 'world', 'scifi');
  console.log('Generating Sci-fi...');

  async function base() {
    const img = await createImage(256, 256, 0x00000000);
    addShadow(img, 12, 24, 232, 216, 10, 2, 3, hexToRGBA('#000000', 60));
    drawRoundedRect(img, 16, 32, 224, 200, 8, hexToRGBA('#5a6a7a'));
    drawRect(img, 20, 36, 216, 10, hexToRGBA('#4a5a6a'));
    drawRect(img, 108, 44, 40, 8, hexToRGBA('#6a8a9a'));
    for (let y = 60; y < 220; y += 22) {
      drawRect(img, 100, y, 56, 12, hexToRGBA('#7a9aaa'));
    }
    drawRect(img, 124, 140, 8, 20, hexToRGBA('#44aadd'));
    await savePNG(img, path.join(dir, 'scifi_base_01.png'));
  }

  async function platform() {
    const img = await createImage(256, 128, 0x00000000);
    addShadow(img, 8, 44, 240, 40, 8, 2, 3, hexToRGBA('#000000', 50));
    drawRoundedRect(img, 12, 48, 232, 36, 8, hexToRGBA('#6a7a8a'));
    drawRoundedRect(img, 16, 52, 224, 28, 6, hexToRGBA('#7a8a9a'));
    for (let x = 24; x < 240; x += 32) {
      drawRect(img, x, 58, 20, 8, hexToRGBA('#5a6a7a'));
    }
    drawRect(img, 126, 44, 4, 6, hexToRGBA('#44aadd'));
    drawRect(img, 126, 78, 4, 6, hexToRGBA('#44aadd'));
    await savePNG(img, path.join(dir, 'scifi_platform_01.png'));
  }

  async function antenna() {
    const img = await createImage(128, 256, 0x00000000);
    addShadow(img, 56, 210, 16, 30, 6, 2, 3, hexToRGBA('#000000', 50));
    drawRoundedRect(img, 58, 216, 12, 22, 4, hexToRGBA('#4a5a6a'));
    drawRect(img, 62, 16, 4, 208, hexToRGBA('#6a7a8a'));
    drawRect(img, 54, 16, 20, 6, hexToRGBA('#7a8a9a'));
    drawRect(img, 54, 34, 20, 6, hexToRGBA('#7a8a9a'));
    drawCircle(img, 64, 14, 5, hexToRGBA('#44aadd'));
    drawCircle(img, 54, 20, 3, hexToRGBA('#44aadd'));
    drawCircle(img, 74, 20, 3, hexToRGBA('#44aadd'));
    await savePNG(img, path.join(dir, 'scifi_antenna_01.png'));
  }

  async function generator() {
    const img = await createImage(128, 128, 0x00000000);
    addShadow(img, 8, 12, 112, 102, 8, 2, 3, hexToRGBA('#000000', 50));
    drawRoundedRect(img, 12, 16, 104, 96, 8, hexToRGBA('#5a6a7a'));
    drawRoundedRect(img, 16, 20, 96, 88, 6, hexToRGBA('#6a7a8a'));
    drawRect(img, 52, 60, 24, 10, hexToRGBA('#44aadd'));
    drawRect(img, 56, 28, 16, 8, hexToRGBA('#7a9aaa'));
    drawRect(img, 48, 92, 32, 8, hexToRGBA('#7a9aaa'));
    drawRect(img, 62, 44, 4, 6, hexToRGBA('#ff4444'));
    await savePNG(img, path.join(dir, 'scifi_generator_01.png'));
  }

  async function lab() {
    const img = await createImage(256, 256, 0x00000000);
    addShadow(img, 10, 18, 236, 222, 10, 2, 3, hexToRGBA('#000000', 60));
    drawRoundedRect(img, 14, 24, 228, 212, 8, hexToRGBA('#5a7a8a'));
    drawRoundedRect(img, 18, 28, 220, 16, 6, hexToRGBA('#4a6a7a'));
    for (let x = 34; x < 230; x += 44) {
      drawRect(img, x, 56, 28, 20, hexToRGBA('#88ccff'));
    }
    drawRect(img, 28, 84, 200, 3, hexToRGBA('#7a9aaa'));
    drawRect(img, 124, 100, 8, 24, hexToRGBA('#44aadd'));
    await savePNG(img, path.join(dir, 'scifi_lab_01.png'));
  }

  async function turretDecor() {
    const img = await createImage(128, 128, 0x00000000);
    addShadow(img, 46, 64, 36, 30, 8, 2, 3, hexToRGBA('#000000', 50));
    drawRoundedRect(img, 48, 68, 32, 24, 6, hexToRGBA('#5a5a6a'));
    drawTriangle(img, 64, 42, 40, 70, 88, 70, hexToRGBA('#7a7a8a'));
    drawRect(img, 62, 56, 4, 18, hexToRGBA('#6a6a7a'));
    drawCircle(img, 64, 48, 6, hexToRGBA('#44aadd'));
    drawRect(img, 10, 78, 108, 10, hexToRGBA('#4a4a5a'));
    await savePNG(img, path.join(dir, 'scifi_turret_decor_01.png'));
  }

  await base(); await platform(); await antenna();
  await generator(); await lab(); await turretDecor();
}

// --- DECORATION ---
async function generateDecoration() {
  const dir = path.join(ASSETS_DIR, 'world', 'decoration');
  console.log('Generating Decoration...');

  async function barrel() {
    const img = await createImage(64, 64, 0x00000000);
    addShadow(img, 16, 8, 32, 32, 5, 1, 2, hexToRGBA('#000000', 40));
    drawRoundedRect(img, 18, 12, 28, 28, 5, hexToRGBA('#6a4a2a'));
    drawRect(img, 20, 16, 24, 6, hexToRGBA('#7a5a3a'));
    drawRect(img, 20, 30, 24, 6, hexToRGBA('#7a5a3a'));
    drawRect(img, 18, 24, 28, 3, hexToRGBA('#5a3a1a'));
    drawRect(img, 29, 12, 6, 28, hexToRGBA('#4a2a0a'));
    await savePNG(img, path.join(dir, 'barrel_01.png'));
  }

  async function crate() {
    const img = await createImage(64, 64, 0x00000000);
    addShadow(img, 6, 6, 52, 52, 5, 1, 2, hexToRGBA('#000000', 40));
    drawRoundedRect(img, 8, 8, 48, 48, 5, hexToRGBA('#8a6a3a'));
    drawRect(img, 31, 10, 2, 44, hexToRGBA('#7a5a2a'));
    drawRect(img, 12, 30, 40, 2, hexToRGBA('#7a5a2a'));
    drawRect(img, 10, 10, 44, 3, hexToRGBA('#9a7a4a'));
    await savePNG(img, path.join(dir, 'crate_01.png'));
  }

  async function sign() {
    const img = await createImage(64, 64, 0x00000000);
    drawRect(img, 30, 26, 4, 22, hexToRGBA('#6a4a2a'));
    drawRoundedRect(img, 8, 6, 48, 24, 4, hexToRGBA('#8a6a3a'));
    drawRect(img, 12, 10, 40, 16, hexToRGBA('#9a7a4a'));
    await savePNG(img, path.join(dir, 'sign_wood_01.png'));
  }

  async function fountain() {
    const img = await createImage(128, 128, 0x00000000);
    addShadow(img, 30, 46, 68, 50, 8, 2, 3, hexToRGBA('#000000', 50));
    drawEllipse(img, 64, 72, 34, 24, hexToRGBA('#8a8a8a'));
    drawEllipse(img, 64, 72, 28, 20, hexToRGBA('#9a9a9a'));
    drawEllipse(img, 64, 72, 22, 14, hexToRGBA('#4a8aba'));
    drawRect(img, 60, 62, 8, 16, hexToRGBA('#7a7a7a'));
    drawCircle(img, 64, 58, 6, hexToRGBA('#aaddff'));
    await savePNG(img, path.join(dir, 'fountain_01.png'));
  }

  async function banner() {
    const img = await createImage(64, 128, 0x00000000);
    drawRect(img, 30, 4, 4, 116, hexToRGBA('#4a2a0a'));
    drawRoundedRect(img, 8, 8, 48, 36, 4, hexToRGBA('#cc4444'));
    drawRect(img, 12, 12, 40, 6, hexToRGBA('#dd6666'));
    await savePNG(img, path.join(dir, 'banner_flag_01.png'));
  }

  async function campfire() {
    const img = await createImage(64, 64, 0x00000000);
    drawRect(img, 24, 48, 16, 6, hexToRGBA('#5a3a1a'));
    drawRect(img, 22, 52, 6, 6, hexToRGBA('#5a3a1a'));
    drawRect(img, 36, 52, 6, 6, hexToRGBA('#5a3a1a'));
    drawTriangle(img, 32, 40, 24, 48, 40, 48, hexToRGBA('#ff6600'));
    drawTriangle(img, 32, 42, 28, 48, 36, 48, hexToRGBA('#ffaa00'));
    await savePNG(img, path.join(dir, 'campfire_01.png'));
  }

  async function fence() {
    const img = await createImage(256, 64, 0x00000000);
    for (let x = 14; x < 250; x += 32) {
      drawRect(img, x - 2, 18, 4, 30, hexToRGBA('#6a4a2a'));
    }
    drawRect(img, 4, 22, 248, 6, hexToRGBA('#6a4a2a'));
    drawRect(img, 4, 36, 248, 6, hexToRGBA('#6a4a2a'));
    await savePNG(img, path.join(dir, 'fence_straight_01.png'));
  }

  async function statueSmall() {
    const img = await createImage(64, 64, 0x00000000);
    addShadow(img, 20, 40, 24, 18, 5, 1, 2, hexToRGBA('#000000', 40));
    drawRect(img, 28, 50, 8, 8, hexToRGBA('#9a9a8a'));
    drawRect(img, 26, 48, 12, 4, hexToRGBA('#9a9a8a'));
    drawRect(img, 30, 32, 4, 18, hexToRGBA('#aaa99a'));
    drawCircle(img, 32, 30, 6, hexToRGBA('#baba9a'));
    drawRect(img, 26, 34, 4, 8, hexToRGBA('#8a8a7a'));
    drawRect(img, 34, 34, 4, 8, hexToRGBA('#8a8a7a'));
    await savePNG(img, path.join(dir, 'statue_small_01.png'));
  }

  await barrel(); await crate(); await sign(); await fountain();
  await banner(); await campfire(); await fence(); await statueSmall();
}

// --- UI ASSETS ---
async function generateUI() {
  console.log('Generating UI...');
  const iconsDir = path.join(ASSETS_DIR, 'ui', 'icons');
  const panelsDir = path.join(ASSETS_DIR, 'ui', 'panels');
  const thumbDir = path.join(ASSETS_DIR, 'ui', 'thumbnails');

  const uiIcons = {
    icon_save: (img) => { drawRect(img, 14, 16, 8, 20, hexToRGBA('#ffffff')); drawRect(img, 26, 16, 8, 20, hexToRGBA('#ffffff')); drawRect(img, 14, 28, 20, 4, hexToRGBA('#ffffff')); },
    icon_load: (img) => { drawRect(img, 14, 32, 20, 4, hexToRGBA('#ffffff')); },
    icon_explore: (img) => { drawCircle(img, 24, 26, 6, hexToRGBA('#ffffff')); drawRect(img, 20, 30, 8, 6, hexToRGBA('#ffffff')); },
    icon_edit: (img) => { drawRect(img, 14, 14, 20, 4, hexToRGBA('#ffffff')); drawRect(img, 14, 22, 20, 4, hexToRGBA('#ffffff')); drawRect(img, 14, 30, 20, 4, hexToRGBA('#ffffff')); },
    icon_delete: (img) => { drawRect(img, 14, 22, 20, 4, hexToRGBA('#ffffff')); },
    icon_grid: (img) => { drawCircle(img, 24, 24, 10, hexToRGBA('#ffffff')); drawRect(img, 24, 14, 1, 20, hexToRGBA('#ffffff')); drawRect(img, 14, 24, 20, 1, hexToRGBA('#ffffff')); },
    icon_rotate: (img) => { drawCircle(img, 24, 24, 10, hexToRGBA('#ffffff')); drawRect(img, 24, 14, 1, 10, hexToRGBA('#ffffff')); drawRect(img, 24, 24, 10, 1, hexToRGBA('#ffffff')); },
    icon_scale: (img) => { drawTriangle(img, 24, 14, 14, 34, 34, 34, hexToRGBA('#ffffff')); },
  };

  for (const [name, draw] of Object.entries(uiIcons)) {
    const bgColors = {
      icon_save: '#4a90d9', icon_load: '#4a90d9', icon_explore: '#4caf50',
      icon_edit: '#ff9800', icon_delete: '#f44336', icon_grid: '#666',
      icon_rotate: '#4a90d9', icon_scale: '#4a90d9',
    };
    const img = await createImage(48, 48, 0x00000000);
    drawRoundedRect(img, 4, 4, 40, 40, 8, hexToRGBA(bgColors[name]));
    draw(img);
    await savePNG(img, path.join(iconsDir, `${name}.png`));
  }

  const panelBg = await createImage(256, 256, hexToRGBA('#16213e'));
  for (let i = 0; i < 50; i++) {
    drawRect(panelBg, Math.floor(Math.random() * 250), Math.floor(Math.random() * 250), 2, 2, hexToRGBA('#ffffff', 3 + Math.floor(Math.random() * 5)));
  }
  drawRoundedRect(panelBg, 0, 0, 256, 256, 12, hexToRGBA('#16213e'));
  await savePNG(panelBg, path.join(panelsDir, 'panel_bg.png'));

  const btnPrimary = await createImage(128, 40, 0x00000000);
  drawRoundedRect(btnPrimary, 0, 0, 128, 40, 6, hexToRGBA('#4a90d9'));
  await savePNG(btnPrimary, path.join(panelsDir, 'button_primary.png'));

  const btnSecondary = await createImage(128, 40, 0x00000000);
  drawRoundedRect(btnSecondary, 0, 0, 128, 40, 6, hexToRGBA('#ffffff', 20));
  drawRoundedRect(btnSecondary, 0, 0, 128, 40, 6, hexToRGBA('#ffffff', 20));
  await savePNG(btnSecondary, path.join(panelsDir, 'button_secondary.png'));

  const slotBg = await createImage(64, 64, 0x00000000);
  drawRoundedRect(slotBg, 0, 0, 64, 64, 6, hexToRGBA('#ffffff', 10));
  await savePNG(slotBg, path.join(panelsDir, 'asset_slot_bg.png'));

  const catBg = await createImage(100, 28, 0x00000000);
  drawRoundedRect(catBg, 0, 0, 100, 28, 6, hexToRGBA('#ffffff', 12));
  await savePNG(catBg, path.join(panelsDir, 'category_tab_bg.png'));
}

// --- CHARACTER ---
async function generateCharacter() {
  const charDir = path.join(ASSETS_DIR, 'characters', 'explorer');
  console.log('Generating Character...');

  async function createCharacter(frame, direction) {
    const img = await createImage(64, 64, 0x00000000);
    const walkBob = (frame === 2) ? 1 : 0;

    addShadow(img, 10, 12, 44, 50, 6, 1, 2, hexToRGBA('#000000', 50));

    drawRoundedRect(img, 23, 26 + walkBob, 18, 18, 4, hexToRGBA('#4a7aaa'));

    drawCircle(img, 32, 20 + walkBob, 10, hexToRGBA('#f0d8b0'));

    drawRect(img, 22, 12 + walkBob, 20, 4, hexToRGBA('#3a5a7a'));
    drawRect(img, 26, 6 + walkBob, 12, 8, hexToRGBA('#3a5a7a'));

    if (direction === 'left') {
      drawRect(img, 26, 18 + walkBob, 2, 2, hexToRGBA('#222222'));
    } else if (direction === 'right') {
      drawRect(img, 36, 18 + walkBob, 2, 2, hexToRGBA('#222222'));
    } else {
      drawRect(img, 28, 18 + walkBob, 2, 2, hexToRGBA('#222222'));
      drawRect(img, 34, 18 + walkBob, 2, 2, hexToRGBA('#222222'));
    }

    const legOff = frame === 2 ? 2 : 0;
    drawRect(img, 24, 44 + walkBob, 4, 8 + legOff, hexToRGBA('#2a4a6a'));
    if (frame === 2) {
      drawRect(img, 36, 44 + walkBob - legOff, 4, 8 + legOff, hexToRGBA('#2a4a6a'));
    } else {
      drawRect(img, 36, 44 + walkBob, 4, 8, hexToRGBA('#2a4a6a'));
    }

    const arm = frame === 2 ? 2 : 0;
    drawRect(img, 20, 28 + walkBob + arm, 4, 12, hexToRGBA('#3a6a8a'));
    drawRect(img, 40, 28 + walkBob - arm, 4, 12, hexToRGBA('#3a6a8a'));

    drawRoundedRect(img, 22, 28 + walkBob, 20, 14, 4, hexToRGBA('#3a5a3a'));

    return img;
  }

  const names = [
    'explorer_idle_down', 'explorer_idle_up', 'explorer_idle_left', 'explorer_idle_right',
    'explorer_walk_down_01', 'explorer_walk_down_02',
    'explorer_walk_up_01', 'explorer_walk_up_02',
    'explorer_walk_left_01', 'explorer_walk_left_02',
    'explorer_walk_right_01', 'explorer_walk_right_02',
  ];

  for (const name of names) {
    let direction = 'down';
    let frame = 1;
    if (name.startsWith('idle_')) direction = name.replace('idle_', '');
    else {
      const p = name.replace('walk_', '').split('_');
      direction = p[0];
      frame = parseInt(p[1]);
    }
    const img = await createCharacter(frame, direction);
    await savePNG(img, path.join(charDir, `${name}.png`));
  }
}

// --- THUMBNAILS ---
async function generateThumbnails() {
  console.log('Generating Thumbnails...');
  const catalogPath = path.join(ASSETS_DIR, 'asset_catalog.json');
  if (!fs.existsSync(catalogPath)) {
    console.warn('  [warn] asset_catalog.json not found, skipping thumbnails');
    return;
  }

  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const thumbDir = path.join(ASSETS_DIR, 'ui', 'thumbnails');
  ensureDir(thumbDir);

  for (const asset of catalog) {
    if (asset.type === 'ui') continue;
    const srcPath = path.join(ASSETS_DIR, '..', asset.file);
    const thumbPath = path.join(ASSETS_DIR, '..', asset.thumbnail);
    ensureDir(path.dirname(thumbPath));

    try {
      if (fs.existsSync(srcPath)) {
        const srcImg = await Jimp.read(srcPath);
        const thumb = srcImg.clone().resize(64, 64);
        const canvas = new Jimp(64, 64, hexToRGBA('#16213e', 80));
        canvas.composite(thumb, 0, 0);
        await canvas.writeAsync(thumbPath);
        console.log(`  thumb: ${asset.id}`);
      }
    } catch (e) {
      console.warn(`  [warn] Could not create thumbnail for ${asset.id}`);
    }
  }
}

// --- MAIN ---
async function main() {
  console.log('Generating WorldCanvas assets...\n');
  await generateTerrain();
  await generateNature();
  await generateMedieval();
  await generateModern();
  await generateAncient();
  await generateFantasy();
  await generateScifi();
  await generateDecoration();
  await generateCharacter();
  await generateUI();
  await generateThumbnails();
  console.log('\nAsset generation complete!');
}

main().catch(err => { console.error('Error:', err); process.exit(1); });
