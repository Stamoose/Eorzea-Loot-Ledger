const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const buildDir = path.join(__dirname, '..', 'build');
if (!fs.existsSync(buildDir)) {
  fs.mkdirSync(buildDir, { recursive: true });
}
const distPluginDir = path.join(__dirname, '..', 'dist-plugin');
if (!fs.existsSync(distPluginDir)) {
  fs.mkdirSync(distPluginDir, { recursive: true });
}

// 24-bit BMP generator without external dependencies
function createBmpBuffer(width, height, drawFn) {
  const rowSize = Math.floor((24 * width + 31) / 32) * 4; // 4-byte aligned
  const pixelArraySize = rowSize * height;
  const fileSize = 54 + pixelArraySize;

  const buf = Buffer.alloc(fileSize);

  // BMP Header
  buf.write('BM', 0); // Type
  buf.writeUInt32LE(fileSize, 2); // File size
  buf.writeUInt16LE(0, 6); // Reserved 1
  buf.writeUInt16LE(0, 8); // Reserved 2
  buf.writeUInt32LE(54, 10); // Offset to pixel data

  // DIB Header (BITMAPINFOHEADER)
  buf.writeUInt32LE(40, 14); // Header size
  buf.writeInt32LE(width, 18); // Width
  buf.writeInt32LE(height, 22); // Height (positive = bottom-up)
  buf.writeUInt16LE(1, 26); // Planes
  buf.writeUInt16LE(24, 28); // Bit count (24 bit RGB)
  buf.writeUInt32LE(0, 30); // Compression (0 = BI_RGB)
  buf.writeUInt32LE(pixelArraySize, 34); // Image size
  buf.writeInt32LE(2835, 38); // X pixels per meter (~72 DPI)
  buf.writeInt32LE(2835, 42); // Y pixels per meter
  buf.writeUInt32LE(0, 46); // Colors used
  buf.writeUInt32LE(0, 50); // Important colors

  // Draw pixels
  for (let y = 0; y < height; y++) {
    // BMP is bottom-up
    const actualY = height - 1 - y;
    const rowOffset = 54 + actualY * rowSize;
    for (let x = 0; x < width; x++) {
      const { r, g, b } = drawFn(x, y, width, height);
      const pixelOffset = rowOffset + x * 3;
      buf[pixelOffset] = b; // BMP is BGR
      buf[pixelOffset + 1] = g;
      buf[pixelOffset + 2] = r;
    }
  }

  return buf;
}

// CRC32 table for PNG chunk generation
const crcTable = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = ((c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1));
  }
  crcTable[i] = c;
}

function crc32(buf) {
  let crc = 0 ^ (-1);
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ buf[i]) & 0xFF];
  }
  return (crc ^ (-1)) >>> 0;
}

function createPngBuffer(width, height, drawFn) {
  const rowSize = width * 4 + 1; // 1 filter byte (0) + RGBA
  const rawData = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * rowSize;
    rawData[rowStart] = 0; // Filter: None
    for (let x = 0; x < width; x++) {
      const { r, g, b, a } = drawFn(x, y, width, height);
      const px = rowStart + 1 + x * 4;
      rawData[px] = r;
      rawData[px + 1] = g;
      rawData[px + 2] = b;
      rawData[px + 3] = a !== undefined ? a : 255;
    }
  }

  const compressed = zlib.deflateSync(rawData);

  function makeChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type);
    const crcBuf = Buffer.alloc(4);
    const crcVal = crc32(Buffer.concat([typeBuf, data]));
    crcBuf.writeUInt32BE(crcVal, 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.writeUInt8(8, 8); // 8-bit depth
  ihdr.writeUInt8(6, 9); // RGBA
  ihdr.writeUInt8(0, 10); // compression
  ihdr.writeUInt8(0, 11); // filter
  ihdr.writeUInt8(0, 12); // interlace

  const pngSig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    pngSig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0))
  ]);
}

// Generate Installer Header (150x57) - FFXIV Dark Navy & Gold Filigree Aesthetic
console.log('Generating installerHeader.bmp (150x57)...');
const headerBmp = createBmpBuffer(150, 57, (x, y, w, h) => {
  // Deep obsidian sapphire background with subtle vertical gradient
  const grad = y / h;
  let r = Math.round(11 + grad * 12);
  let g = Math.round(14 + grad * 16);
  let b = Math.round(24 + grad * 28);

  // Gold border frame (1px inner, 1px outer)
  if (x === 0 || x === w - 1 || y === 0 || y === h - 1) {
    return { r: 180, g: 140, b: 50 }; // Antique gold border
  }
  if (x === 2 || x === w - 3 || y === 2 || y === h - 3) {
    return { r: 90, g: 70, b: 25 }; // Shadow gold
  }

  // Right-side Glowing Aether Crystal Motif (centered around x=125, y=28)
  const dx = x - 125;
  const dy = y - 28;
  const dist = Math.sqrt(dx * dx + dy * dy);

  // Crystal diamond shape
  const diamondDist = Math.abs(dx * 1.5) + Math.abs(dy);
  if (diamondDist < 16) {
    if (diamondDist < 6) {
      return { r: 240, g: 255, b: 255 }; // Bright cyan/white core
    } else if (diamondDist < 12) {
      return { r: 56, g: 189, b: 248 }; // Sky blue aether
    } else {
      return { r: 212, g: 175, b: 55 }; // Gold crystal rim
    }
  }

  // Soft aether glow around crystal
  if (dist < 26) {
    const glow = (1 - dist / 26) * 0.45;
    r = Math.min(255, Math.round(r + 30 * glow));
    g = Math.min(255, Math.round(g + 120 * glow));
    b = Math.min(255, Math.round(b + 200 * glow));
  }

  // Subtle gold accent horizontal bar at bottom
  if (y === h - 4 && x > 8 && x < w - 8) {
    return { r: 212, g: 175, b: 55 };
  }

  return { r, g, b };
});
fs.writeFileSync(path.join(buildDir, 'installerHeader.bmp'), headerBmp);

// Generate Installer Sidebar (164x314) - FFXIV Dawntrail Dark Obsidian & Gold filigree
console.log('Generating installerSidebar.bmp (164x314)...');
const sidebarBmp = createBmpBuffer(164, 314, (x, y, w, h) => {
  // Deep void dark gradient
  const vGrad = y / h;
  let r = Math.round(7 + vGrad * 12);
  let g = Math.round(10 + vGrad * 15);
  let b = Math.round(18 + vGrad * 26);

  // Ornate Double Gold Border
  if (x === 0 || x === w - 1 || y === 0 || y === h - 1) {
    return { r: 212, g: 175, b: 55 }; // Outer gold line
  }
  if (x === 3 || x === w - 4 || y === 3 || y === h - 4) {
    return { r: 140, g: 105, b: 35 }; // Inner accent gold
  }

  // Corner decorative flourishes
  const cornerDistTL = Math.hypot(x - 10, y - 10);
  const cornerDistTR = Math.hypot(x - (w - 10), y - 10);
  const cornerDistBL = Math.hypot(x - 10, y - (h - 10));
  const cornerDistBR = Math.hypot(x - (w - 10), y - (h - 10));
  if (cornerDistTL < 6 || cornerDistTR < 6 || cornerDistBL < 6 || cornerDistBR < 6) {
    return { r: 235, g: 195, b: 85 };
  }

  // Central Aether Crystal Crest (Center X: 82, Y: 85)
  const cX = 82;
  const cY = 85;
  const cDx = x - cX;
  const cDy = y - cY;
  const cDist = Math.sqrt(cDx * cDx + cDy * cDy);

  // Aetherial outer glow
  if (cDist < 55) {
    const aetherGlow = Math.pow(1 - cDist / 55, 2);
    r = Math.min(255, Math.round(r + 30 * aetherGlow));
    g = Math.min(255, Math.round(g + 140 * aetherGlow));
    b = Math.min(255, Math.round(b + 230 * aetherGlow));
  }

  // Outer Gold Sun Ring / Astrologian Dial
  if (Math.abs(cDist - 34) < 2) {
    return { r: 230, g: 185, b: 70 };
  }

  // Inner Crystal Diamond
  const diamond = Math.abs(cDx * 1.3) + Math.abs(cDy * 0.9);
  if (diamond < 24) {
    if (diamond < 7) {
      return { r: 255, g: 255, b: 255 }; // Diamond brilliant center
    } else if (diamond < 15) {
      return { r: 56, g: 189, b: 248 }; // Blue aether facet
    } else {
      return { r: 212, g: 175, b: 55 }; // Gold filigree bezel
    }
  }

  // Horizontal Gold Dividers
  if ((y === 165 || y === 167) && x > 20 && x < w - 20) {
    return { r: 212, g: 175, b: 55 };
  }
  if ((y === 265 || y === 267) && x > 20 && x < w - 20) {
    return { r: 180, g: 140, b: 50 };
  }

  // Micro stardust particles
  const noise = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  if ((noise - Math.floor(noise)) > 0.992) {
    return { r: 200, g: 225, b: 255 };
  }

  return { r, g, b };
});
fs.writeFileSync(path.join(buildDir, 'installerSidebar.bmp'), sidebarBmp);
fs.writeFileSync(path.join(buildDir, 'uninstallerSidebar.bmp'), sidebarBmp);

// Generate Full Multi-Resolution Application Icon (.ico & .png) matching Header.tsx rounded-square crystal emblem
console.log('Generating multi-resolution rounded-square emblem icons (build/, electron/, public/)...');

function encodeRgbaPng(width, height, rgba) {
  const rowSize = width * 4 + 1;
  const rawData = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * rowSize;
    rawData[rowStart] = 0;
    rgba.copy(rawData, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(rawData, { level: 9 });

  function makeChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.writeUInt8(8, 8);
  ihdr.writeUInt8(6, 9);
  ihdr.writeUInt8(0, 10);
  ihdr.writeUInt8(0, 11);
  ihdr.writeUInt8(0, 12);

  const pngSig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    pngSig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function renderHeaderEmblemPng(size) {
  const W = size;
  const H = size;
  const SS = size >= 256 ? 2 : 4;
  const SW = W * SS;
  const SH = H * SS;
  const buf = new Float32Array(SW * SH * 4);

  const u = W / 128; // Scale relative to 128px reference layout

  function hex(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function lerp(a, b, t) {
    return a + (b - a) * Math.max(0, Math.min(1, t));
  }
  function lerpRgb(c1, c2, t) {
    return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
  }
  function grad3(c1, c2, c3, t) {
    t = Math.max(0, Math.min(1, t));
    return t < 0.5 ? lerpRgb(c1, c2, t * 2) : lerpRgb(c2, c3, (t - 0.5) * 2);
  }
  function blend(idx, r, g, b, a) {
    if (a <= 0) return;
    const da = buf[idx + 3];
    const outA = a + da * (1 - a);
    if (outA <= 0) return;
    buf[idx] = (r * a + buf[idx] * da * (1 - a)) / outA;
    buf[idx + 1] = (g * a + buf[idx + 1] * da * (1 - a)) / outA;
    buf[idx + 2] = (b * a + buf[idx + 2] * da * (1 - a)) / outA;
    buf[idx + 3] = outA;
  }
  function sdfRoundRect(x, y, cx, cy, hw, hh, r) {
    const dx = Math.abs(x - cx) - hw + r;
    const dy = Math.abs(y - cy) - hh + r;
    return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
  }
  function distSeg(px, py, ax, ay, bx, by) {
    const vx = bx - ax;
    const vy = by - ay;
    const wx = px - ax;
    const wy = py - ay;
    const c1 = vx * wx + vy * wy;
    if (c1 <= 0) return Math.hypot(px - ax, py - ay);
    const c2 = vx * vx + vy * vy;
    if (c2 <= c1) return Math.hypot(px - bx, py - by);
    const b = c1 / c2;
    return Math.hypot(px - (ax + b * vx), py - (ay + b * vy));
  }
  function pointInPoly(px, py, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], yi = pts[i][1];
      const xj = pts[j][0], yj = pts[j][1];
      if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) {
        inside = !inside;
      }
    }
    return inside;
  }

  const C_GOLD1 = hex('#C9A227'), C_CYAN = hex('#06B6D4'), C_GOLD2 = hex('#E5C358');
  const C_BG = hex('#07090E');
  const C_G_RING1 = hex('#E5C358'), C_G_RING2 = hex('#C9A227'), C_G_RING3 = hex('#FDE68A');
  const C_M1 = hex('#CFFAFE'), C_M2 = hex('#22D3EE'), C_M3 = hex('#0891B2');
  const C_D1 = hex('#06B6D4'), C_D2 = hex('#164E63');
  const C_BEVEL = hex('#A5F3FC');
  const C_SPINE = hex('#ECFEFF');
  const C_HORIZ = hex('#67E8F9');
  const C_SHARD = hex('#22D3EE');
  const C_CENTER = hex('#FDE68A');

  const margin = Math.max(0.5, 2 * u);
  const borderWidth = Math.max(1.25, 4.5 * u);
  const outerHw = W / 2 - margin;
  const outerR = Math.max(3, 28 * u);
  const innerHw = outerHw - borderWidth;
  const innerR = Math.max(2, outerR - borderWidth);
  const center = W / 2;

  const svgSpan = (W - margin * 2) * (86 / 124);
  const svgScale = svgSpan / 32;
  const svgOff = (W - svgSpan) / 2;
  const sx = (v) => svgOff + v * svgScale;
  const sy = (v) => svgOff + v * svgScale;

  const leftFacet = [[sx(16), sy(4.2)], [sx(10.6), sy(14.8)], [sx(16), sy(27.8)]];
  const rightFacet = [[sx(16), sy(4.2)], [sx(21.4), sy(14.8)], [sx(16), sy(27.8)]];
  const bevelPoly = [[sx(16), sy(8.2)], [sx(13.1), sy(14.8)], [sx(16), sy(23.2)], [sx(18.9), sy(14.8)]];
  const leftShard = [[sx(6.4), sy(12.2)], [sx(8.1), sy(16)], [sx(6.4), sy(19.8)], [sx(4.7), sy(16)]];
  const rightShard = [[sx(25.6), sy(12.2)], [sx(27.3), sy(16)], [sx(25.6), sy(19.8)], [sx(23.9), sy(16)]];
  const crystalEdges = [
    [[sx(16), sy(4.2)], [sx(21.4), sy(14.8)]],
    [[sx(21.4), sy(14.8)], [sx(16), sy(27.8)]],
    [[sx(16), sy(27.8)], [sx(10.6), sy(14.8)]],
    [[sx(10.6), sy(14.8)], [sx(16), sy(4.2)]],
  ];
  const ticks = [
    [[sx(16), sy(1.8)], [sx(16), sy(4.4)]],
    [[sx(16), sy(27.6)], [sx(16), sy(30.2)]],
    [[sx(1.8), sy(16)], [sx(4.4), sy(16)]],
    [[sx(27.6), sy(16)], [sx(30.2), sy(16)]],
  ];

  const ringR = 12.2 * svgScale;
  const ringStrokeHalf = Math.max(0.45, (0.9 * svgScale) / 2);
  const dashLen = 4.5 * svgScale;
  const gapLen = 2.5 * svgScale;
  const dashPeriod = dashLen + gapLen;
  const tickHalf = Math.max(0.55, (1.25 * svgScale) / 2);
  const outlineHalf = Math.max(0.42, (0.85 * svgScale) / 2);
  const spineHalf = Math.max(0.35, (0.7 * svgScale) / 2);
  const horizHalf = Math.max(0.32, (0.65 * svgScale) / 2);
  const dotR = Math.max(1.1, 1.45 * svgScale);
  const dotStroke = Math.max(0.35, 0.55 * svgScale);

  function goldRingColor(x, y) {
    const den = Math.max(1, 2 * (sx(28) - sx(4)));
    const t = ((x - sx(4)) + (y - sy(4))) / den;
    return grad3(C_G_RING1, C_G_RING2, C_G_RING3, t);
  }

  for (let py = 0; py < SH; py++) {
    const y = (py + 0.5) / SS;
    for (let px = 0; px < SW; px++) {
      const x = (px + 0.5) / SS;
      const idx = (py * SW + px) * 4;

      const dOuter = sdfRoundRect(x, y, center, center, outerHw, outerHw, outerR);
      if (dOuter > 0.5) continue;

      const tBorder = ((x - margin) + (W - margin - y)) / Math.max(1, outerHw * 4);
      const borderRgb = grad3(C_GOLD1, C_CYAN, C_GOLD2, tBorder);
      const outerAlpha = Math.max(0, Math.min(1, 0.5 - dOuter));
      blend(idx, borderRgb[0], borderRgb[1], borderRgb[2], outerAlpha);

      const dInner = sdfRoundRect(x, y, center, center, innerHw, innerHw, innerR);
      if (dInner > 0.5) continue;
      const innerAlpha = Math.max(0, Math.min(1, 0.5 - dInner));
      blend(idx, C_BG[0], C_BG[1], C_BG[2], innerAlpha);

      const distCenter = Math.hypot(x - center, y - center);
      if (distCenter < 50 * u) {
        const auraT = Math.max(0, 1 - distCenter / (46 * u));
        blend(idx, 34, 211, 238, auraT * auraT * 0.28 * innerAlpha);
      }
      const distCrystalGlow = Math.hypot((x - sx(16)) * 1.45, y - sy(15.5));
      if (distCrystalGlow < 26 * u) {
        const gT = 1 - distCrystalGlow / (26 * u);
        blend(idx, 34, 211, 238, gT * gT * 0.30 * innerAlpha);
      }

      const dc = Math.abs(distCenter - ringR);
      if (dc <= ringStrokeHalf + 0.4) {
        const ang = (Math.atan2(y - center, x - center) + Math.PI * 2) % (Math.PI * 2);
        const arc = (ang * ringR) % dashPeriod;
        if (arc <= dashLen) {
          const gCol = goldRingColor(x, y);
          const edgeA = Math.min(1, Math.max(0, ringStrokeHalf + 0.3 - dc));
          blend(idx, gCol[0], gCol[1], gCol[2], 0.68 * edgeA * innerAlpha);
        }
      }

      for (const [a, b] of ticks) {
        const dt = distSeg(x, y, a[0], a[1], b[0], b[1]);
        if (dt <= tickHalf + 0.4) {
          const gCol = goldRingColor(x, y);
          const aT = Math.min(1, Math.max(0, tickHalf + 0.3 - dt));
          blend(idx, gCol[0], gCol[1], gCol[2], 0.9 * aT * innerAlpha);
        }
      }

      if (pointInPoly(x, y, leftShard) || pointInPoly(x, y, rightShard)) {
        blend(idx, C_SHARD[0], C_SHARD[1], C_SHARD[2], 0.88 * innerAlpha);
      }

      if (pointInPoly(x, y, leftFacet)) {
        const t = (y - sy(3)) / (sy(29) - sy(3));
        const c = t < 0.45 ? lerpRgb(C_M1, C_M2, t / 0.45) : lerpRgb(C_M2, C_M3, (t - 0.45) / 0.55);
        blend(idx, c[0], c[1], c[2], innerAlpha);
      } else if (pointInPoly(x, y, rightFacet)) {
        const t = ((y - sy(6)) / (sy(27) - sy(6))) * 0.8 + ((x - sx(16)) / (sx(22) - sx(16))) * 0.2;
        const c = lerpRgb(C_D1, C_D2, t);
        blend(idx, c[0], c[1], c[2], innerAlpha);
      }

      if (pointInPoly(x, y, bevelPoly)) {
        blend(idx, C_BEVEL[0], C_BEVEL[1], C_BEVEL[2], 0.35 * innerAlpha);
      }

      for (const [a, b] of crystalEdges) {
        const de = distSeg(x, y, a[0], a[1], b[0], b[1]);
        if (de <= outlineHalf + 0.3) {
          const aT = Math.min(1, Math.max(0, outlineHalf + 0.25 - de));
          blend(idx, C_BEVEL[0], C_BEVEL[1], C_BEVEL[2], aT * innerAlpha);
        }
      }
      const dSpine = distSeg(x, y, sx(16), sy(4.4), sx(16), sy(27.6));
      if (dSpine <= spineHalf + 0.3) {
        blend(idx, C_SPINE[0], C_SPINE[1], C_SPINE[2], 0.75 * Math.min(1, spineHalf + 0.25 - dSpine) * innerAlpha);
      }
      const dHoriz = distSeg(x, y, sx(10.8), sy(14.8), sx(21.2), sy(14.8));
      if (dHoriz <= horizHalf + 0.3) {
        blend(idx, C_HORIZ[0], C_HORIZ[1], C_HORIZ[2], 0.65 * Math.min(1, horizHalf + 0.25 - dHoriz) * innerAlpha);
      }

      const dcDot = Math.hypot(x - sx(16), y - sy(14.8));
      if (dcDot <= dotR + dotStroke) {
        if (dcDot <= dotR) {
          blend(idx, C_CENTER[0], C_CENTER[1], C_CENTER[2], innerAlpha);
        } else {
          const aT = Math.min(1, Math.max(0, dotR + dotStroke - dcDot));
          blend(idx, C_BG[0], C_BG[1], C_BG[2], aT * innerAlpha);
        }
      }
    }
  }

  const rgba = Buffer.alloc(W * H * 4);
  const samples = SS * SS;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy2 = 0; sy2 < SS; sy2++) {
        for (let sx2 = 0; sx2 < SS; sx2++) {
          const idx = ((y * SS + sy2) * SW + (x * SS + sx2)) * 4;
          const sa = buf[idx + 3];
          r += buf[idx] * sa;
          g += buf[idx + 1] * sa;
          b += buf[idx + 2] * sa;
          a += sa;
        }
      }
      const outA = a / samples;
      const outIdx = (y * W + x) * 4;
      if (outA > 0) {
        rgba[outIdx] = Math.round(Math.min(255, r / a));
        rgba[outIdx + 1] = Math.round(Math.min(255, g / a));
        rgba[outIdx + 2] = Math.round(Math.min(255, b / a));
        rgba[outIdx + 3] = Math.round(Math.min(255, outA * 255));
      }
    }
  }

  return encodeRgbaPng(W, H, rgba);
}

function createFullIcoBuffer(pngs) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // Type 1 = Icon
  header.writeUInt16LE(pngs.length, 4); // Count of images

  let offset = 6 + pngs.length * 16;
  const dirEntries = [];
  const imageBuffers = [];

  for (const item of pngs) {
    const dir = Buffer.alloc(16);
    dir.writeUInt8(item.size >= 256 ? 0 : item.size, 0); // Width: 0 indicates 256
    dir.writeUInt8(item.size >= 256 ? 0 : item.size, 1); // Height: 0 indicates 256
    dir.writeUInt8(0, 2); // Color palette count (0 = >=8bpp)
    dir.writeUInt8(0, 3); // Reserved
    dir.writeUInt16LE(1, 4); // Color planes
    dir.writeUInt16LE(32, 6); // Bits per pixel (32-bit RGBA)
    dir.writeUInt32LE(item.data.length, 8); // Size of image buffer
    dir.writeUInt32LE(offset, 12); // Offset in ICO file
    dirEntries.push(dir);
    imageBuffers.push(item.data);
    offset += item.data.length;
  }

  return Buffer.concat([header, ...dirEntries, ...imageBuffers]);
}

const iconSizes = [256, 128, 64, 48, 32, 16];
const renderedPngs = iconSizes.map((size) => ({
  size,
  data: renderHeaderEmblemPng(size),
}));
const icoBuffer = createFullIcoBuffer(renderedPngs);
const png256 = renderedPngs[0].data;

const electronDir = path.join(__dirname, '..', 'electron');
const publicDir = path.join(__dirname, '..', 'public');
fs.mkdirSync(electronDir, { recursive: true });
fs.mkdirSync(publicDir, { recursive: true });

fs.writeFileSync(path.join(buildDir, 'icon.ico'), icoBuffer);
fs.writeFileSync(path.join(buildDir, 'icon.png'), png256);
fs.writeFileSync(path.join(electronDir, 'icon.ico'), icoBuffer);
fs.writeFileSync(path.join(electronDir, 'icon.png'), png256);
fs.writeFileSync(path.join(publicDir, 'icon.ico'), icoBuffer);
fs.writeFileSync(path.join(publicDir, 'favicon.ico'), icoBuffer);
fs.writeFileSync(path.join(publicDir, 'icon.png'), png256);

// Generate Custom NSIS Script
console.log('Generating installer.nsh...');
const nsisScript = `
; Custom NSIS Extensions for Eorzea Loot Ledger

!macro customInstall
  DetailPrint "Configuring Eorzea Loot Ledger FFXIV Companion..."
!macroend

!macro customUnInstall
  DetailPrint "Cleaning up Eorzea Loot Ledger configuration..."
!macroend
`;

fs.writeFileSync(path.join(buildDir, 'installer.nsh'), nsisScript.trim());
console.log('✅ All installer assets and custom NSIS configuration generated successfully in /build!');

