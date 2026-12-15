const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const rootDir = path.join(__dirname, '..');
const buildDir = path.join(rootDir, 'build');
const electronDir = path.join(rootDir, 'electron');
const publicDir = path.join(rootDir, 'public');
const pluginImagesDir = path.join(rootDir, 'dalamud-plugin', 'images');
const distPluginImagesDir = path.join(rootDir, 'dist-plugin', 'images');

for (const dir of [buildDir, electronDir, publicDir, pluginImagesDir, distPluginImagesDir]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// -----------------------------------------------------------------------------
// CRC32 + PNG Encoder / Decoder (Pure Node.js, cross-platform)
// -----------------------------------------------------------------------------
const crcTable = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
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

function encodeRgbaPng(width, height, rgba) {
  const rowSize = width * 4 + 1;
  const rawData = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * rowSize;
    rawData[rowStart] = 0; // Filter: None
    Buffer.from(rgba.buffer, rgba.byteOffset + y * width * 4, width * 4).copy(rawData, rowStart + 1);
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
  ihdr.writeUInt8(8, 8); // 8-bit depth
  ihdr.writeUInt8(6, 9); // RGBA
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

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePngRgba(filePath) {
  const fileBuf = fs.readFileSync(filePath);
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i++) {
    if (fileBuf[i] !== sig[i]) {
      throw new Error(`Invalid PNG signature in ${filePath}`);
    }
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idatChunks = [];
  let palette = null;

  while (offset + 8 <= fileBuf.length) {
    const length = fileBuf.readUInt32BE(offset);
    const type = fileBuf.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    const chunkData = fileBuf.subarray(dataStart, dataEnd);

    if (type === 'IHDR') {
      width = chunkData.readUInt32BE(0);
      height = chunkData.readUInt32BE(4);
      bitDepth = chunkData.readUInt8(8);
      colorType = chunkData.readUInt8(9);
      interlace = chunkData.readUInt8(12);
    } else if (type === 'PLTE') {
      palette = chunkData;
    } else if (type === 'IDAT') {
      idatChunks.push(chunkData);
    } else if (type === 'IEND') {
      break;
    }

    offset = dataEnd + 4; // skip CRC
  }

  if (bitDepth !== 8 || interlace !== 0) {
    throw new Error(`Unsupported PNG format (bitDepth=${bitDepth}, interlace=${interlace}) in ${filePath}`);
  }

  const channelsByType = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const bpp = channelsByType[colorType];
  if (!bpp) {
    throw new Error(`Unsupported PNG colorType=${colorType} in ${filePath}`);
  }

  const inflated = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = width * bpp;
  const reconstructed = Buffer.alloc(height * stride);

  let inIdx = 0;
  for (let y = 0; y < height; y++) {
    const filter = inflated[inIdx++];
    const rowOutStart = y * stride;
    const prevRowOutStart = (y - 1) * stride;

    for (let x = 0; x < stride; x++) {
      const raw = inflated[inIdx++];
      const a = x >= bpp ? reconstructed[rowOutStart + x - bpp] : 0;
      const b = y > 0 ? reconstructed[prevRowOutStart + x] : 0;
      const c = y > 0 && x >= bpp ? reconstructed[prevRowOutStart + x - bpp] : 0;

      let val = raw;
      if (filter === 1) val = (raw + a) & 0xFF;
      else if (filter === 2) val = (raw + b) & 0xFF;
      else if (filter === 3) val = (raw + ((a + b) >> 1)) & 0xFF;
      else if (filter === 4) val = (raw + paethPredictor(a, b, c)) & 0xFF;

      reconstructed[rowOutStart + x] = val;
    }
  }

  const rgba = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const outIdx = i * 4;
    if (colorType === 6) {
      rgba[outIdx] = reconstructed[i * 4];
      rgba[outIdx + 1] = reconstructed[i * 4 + 1];
      rgba[outIdx + 2] = reconstructed[i * 4 + 2];
      rgba[outIdx + 3] = reconstructed[i * 4 + 3];
    } else if (colorType === 2) {
      rgba[outIdx] = reconstructed[i * 3];
      rgba[outIdx + 1] = reconstructed[i * 3 + 1];
      rgba[outIdx + 2] = reconstructed[i * 3 + 2];
      rgba[outIdx + 3] = 255;
    } else if (colorType === 0) {
      const v = reconstructed[i];
      rgba[outIdx] = v;
      rgba[outIdx + 1] = v;
      rgba[outIdx + 2] = v;
      rgba[outIdx + 3] = 255;
    } else if (colorType === 4) {
      const v = reconstructed[i * 2];
      rgba[outIdx] = v;
      rgba[outIdx + 1] = v;
      rgba[outIdx + 2] = v;
      rgba[outIdx + 3] = reconstructed[i * 2 + 1];
    } else if (colorType === 3 && palette) {
      const pIdx = reconstructed[i] * 3;
      rgba[outIdx] = palette[pIdx] || 0;
      rgba[outIdx + 1] = palette[pIdx + 1] || 0;
      rgba[outIdx + 2] = palette[pIdx + 2] || 0;
      rgba[outIdx + 3] = 255;
    }
  }

  return { width, height, rgba };
}

// High-quality area-box resampler (for crisp downsampling across all .ico sizes)
function resizeRgba(srcRgba, srcW, srcH, dstW, dstH) {
  const dst = Buffer.alloc(dstW * dstH * 4);
  const scaleX = srcW / dstW;
  const scaleY = srcH / dstH;

  for (let dy = 0; dy < dstH; dy++) {
    const sy0 = dy * scaleY;
    const sy1 = (dy + 1) * scaleY;
    const yMin = Math.floor(sy0);
    const yMax = Math.min(srcH - 1, Math.floor(sy1 - 1e-6));

    for (let dx = 0; dx < dstW; dx++) {
      const sx0 = dx * scaleX;
      const sx1 = (dx + 1) * scaleX;
      const xMin = Math.floor(sx0);
      const xMax = Math.min(srcW - 1, Math.floor(sx1 - 1e-6));

      let rAcc = 0;
      let gAcc = 0;
      let bAcc = 0;
      let aAcc = 0;
      let weightAcc = 0;

      for (let sy = yMin; sy <= yMax; sy++) {
        const wy = Math.min(sy + 1, sy1) - Math.max(sy, sy0);
        for (let sx = xMin; sx <= xMax; sx++) {
          const wx = Math.min(sx + 1, sx1) - Math.max(sx, sx0);
          const w = wx * wy;
          const idx = (sy * srcW + sx) * 4;
          const a = srcRgba[idx + 3] / 255;
          rAcc += srcRgba[idx] * a * w;
          gAcc += srcRgba[idx + 1] * a * w;
          bAcc += srcRgba[idx + 2] * a * w;
          aAcc += a * w;
          weightAcc += w;
        }
      }

      const outIdx = (dy * dstW + dx) * 4;
      if (aAcc > 0 && weightAcc > 0) {
        dst[outIdx] = Math.min(255, Math.round(rAcc / aAcc));
        dst[outIdx + 1] = Math.min(255, Math.round(gAcc / aAcc));
        dst[outIdx + 2] = Math.min(255, Math.round(bAcc / aAcc));
        dst[outIdx + 3] = Math.min(255, Math.round((aAcc / weightAcc) * 255));
      }
    }
  }

  return dst;
}

function applyRoundedSquareMask(rgba, size, radius, hairlineRgba) {
  const out = Buffer.from(rgba);
  const center = size / 2;
  const half = size / 2 - 0.5;
  const r = Math.max(1.5, radius);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = Math.abs(x + 0.5 - center) - half + r;
      const dy = Math.abs(y + 0.5 - center) - half + r;
      const dist = Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
      const edgeAlpha = Math.max(0, Math.min(1, 0.5 - dist));
      const idx = (y * size + x) * 4;
      if (hairlineRgba && dist <= 0.5 && dist >= -1.25) {
        const ringAlpha = hairlineRgba[3] * edgeAlpha;
        out[idx] = Math.round(hairlineRgba[0] * ringAlpha + out[idx] * (1 - ringAlpha));
        out[idx + 1] = Math.round(hairlineRgba[1] * ringAlpha + out[idx + 1] * (1 - ringAlpha));
        out[idx + 2] = Math.round(hairlineRgba[2] * ringAlpha + out[idx + 2] * (1 - ringAlpha));
      }
      out[idx + 3] = Math.round(out[idx + 3] * edgeAlpha);
    }
  }
  return out;
}

function cropAndToneMatchEmblem(srcRgba, srcW, srcH, cropMargin = 0.1296) {
  const marginX = Math.round(srcW * cropMargin);
  const marginY = Math.round(srcH * cropMargin);
  const outW = Math.max(1, srcW - marginX * 2);
  const outH = Math.max(1, srcH - marginY * 2);
  const out = Buffer.alloc(outW * outH * 4);

  for (let y = 0; y < outH; y++) {
    const sy = y + marginY;
    for (let x = 0; x < outW; x++) {
      const sx = x + marginX;
      const inIdx = (sy * srcW + sx) * 4;
      const outIdx = (y * outW + x) * 4;
      for (let c = 0; c < 3; c++) {
        const toned = (srcRgba[inIdx + c] * 0.82 - 127.5) * 1.18 + 127.5;
        out[outIdx + c] = Math.max(0, Math.min(255, Math.round(toned)));
      }
      out[outIdx + 3] = srcRgba[inIdx + 3];
    }
  }

  return { width: outW, height: outH, rgba: out };
}

// -----------------------------------------------------------------------------
// 24-bit BMP Generator for NSIS Installer Header & Sidebars
// -----------------------------------------------------------------------------
function createBmpBuffer(width, height, drawFn) {
  const rowSize = Math.floor((24 * width + 31) / 32) * 4; // 4-byte aligned
  const pixelArraySize = rowSize * height;
  const fileSize = 54 + pixelArraySize;
  const buf = Buffer.alloc(fileSize);

  buf.write('BM', 0);
  buf.writeUInt32LE(fileSize, 2);
  buf.writeUInt16LE(0, 6);
  buf.writeUInt16LE(0, 8);
  buf.writeUInt32LE(54, 10);

  buf.writeUInt32LE(40, 14);
  buf.writeInt32LE(width, 18);
  buf.writeInt32LE(height, 22);
  buf.writeUInt16LE(1, 26);
  buf.writeUInt16LE(24, 28);
  buf.writeUInt32LE(0, 30);
  buf.writeUInt32LE(pixelArraySize, 34);
  buf.writeInt32LE(2835, 38);
  buf.writeInt32LE(2835, 42);
  buf.writeUInt32LE(0, 46);
  buf.writeUInt32LE(0, 50);

  for (let y = 0; y < height; y++) {
    const actualY = height - 1 - y; // BMP is bottom-up
    const rowOffset = 54 + actualY * rowSize;
    for (let x = 0; x < width; x++) {
      const { r, g, b } = drawFn(x, y, width, height);
      const pixelOffset = rowOffset + x * 3;
      buf[pixelOffset] = b;
      buf[pixelOffset + 1] = g;
      buf[pixelOffset + 2] = r;
    }
  }

  return buf;
}

function sampleSpritePixel(spriteRgba, spriteW, spriteH, lx, ly) {
  if (lx < 0 || ly < 0 || lx >= spriteW || ly >= spriteH) return null;
  const idx = (ly * spriteW + lx) * 4;
  return {
    r: spriteRgba[idx],
    g: spriteRgba[idx + 1],
    b: spriteRgba[idx + 2],
    a: spriteRgba[idx + 3] / 255,
  };
}

function blendOver(bg, fg) {
  if (!fg || fg.a <= 0) return bg;
  const a = fg.a;
  return {
    r: Math.round(fg.r * a + bg.r * (1 - a)),
    g: Math.round(fg.g * a + bg.g * (1 - a)),
    b: Math.round(fg.b * a + bg.b * (1 - a)),
  };
}

// -----------------------------------------------------------------------------
// Load Master Custom Emblem Artwork (public/logo.png)
// -----------------------------------------------------------------------------
const primaryLogoPath = path.join(publicDir, 'logo.png');
const legacyLogoPath = path.join(publicDir, 'icons', 'logo.png');
const masterLogoPath = fs.existsSync(primaryLogoPath) ? primaryLogoPath : legacyLogoPath;
if (!fs.existsSync(masterLogoPath)) {
  throw new Error(`Master logo artwork not found at ${primaryLogoPath}`);
}

console.log(`Loading master emblem artwork from ${masterLogoPath}...`);
const rawMasterLogo = decodePngRgba(masterLogoPath);
const masterLogo = cropAndToneMatchEmblem(rawMasterLogo.rgba, rawMasterLogo.width, rawMasterLogo.height, 0.1296);

// Generate Multi-Resolution Rounded-Square App Icons (.ico & .png)
const iconSizes = [256, 128, 64, 48, 32, 16];
const resizedIcons = new Map();

for (const size of iconSizes) {
  const downsampled = resizeRgba(masterLogo.rgba, masterLogo.width, masterLogo.height, size, size);
  const masked = applyRoundedSquareMask(downsampled, size, size * 0.095);
  resizedIcons.set(size, {
    rgba: masked,
    png: encodeRgbaPng(size, size, masked),
  });
}

function createFullIcoBuffer(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);

  let offset = 6 + entries.length * 16;
  const dirEntries = [];
  const imageBuffers = [];

  for (const item of entries) {
    const dir = Buffer.alloc(16);
    dir.writeUInt8(item.size >= 256 ? 0 : item.size, 0);
    dir.writeUInt8(item.size >= 256 ? 0 : item.size, 1);
    dir.writeUInt8(0, 2);
    dir.writeUInt8(0, 3);
    dir.writeUInt16LE(1, 4);
    dir.writeUInt16LE(32, 6);
    dir.writeUInt32LE(item.data.length, 8);
    dir.writeUInt32LE(offset, 12);
    dirEntries.push(dir);
    imageBuffers.push(item.data);
    offset += item.data.length;
  }

  return Buffer.concat([header, ...dirEntries, ...imageBuffers]);
}

const icoBuffer = createFullIcoBuffer(
  iconSizes.map((size) => ({ size, data: resizedIcons.get(size).png }))
);
const png256 = resizedIcons.get(256).png;
const png128 = resizedIcons.get(128).png;

console.log('Writing multi-resolution .ico and .png app icons (build/, electron/, public/, dalamud-plugin/, dist-plugin/)...');
fs.writeFileSync(path.join(buildDir, 'icon.ico'), icoBuffer);
fs.writeFileSync(path.join(buildDir, 'icon.png'), png256);
fs.writeFileSync(path.join(electronDir, 'icon.ico'), icoBuffer);
fs.writeFileSync(path.join(electronDir, 'icon.png'), png256);
fs.writeFileSync(path.join(publicDir, 'icon.ico'), icoBuffer);
fs.writeFileSync(path.join(publicDir, 'favicon.ico'), icoBuffer);
fs.writeFileSync(path.join(publicDir, 'icon.png'), png256);
fs.writeFileSync(path.join(pluginImagesDir, 'icon.png'), png128);
fs.writeFileSync(path.join(distPluginImagesDir, 'icon.png'), png128);

// -----------------------------------------------------------------------------
// Generate Installer Header (150x57) with Custom Logo Emblem
// -----------------------------------------------------------------------------
console.log('Generating installerHeader.bmp (150x57) with custom emblem...');
const bmpGoldHairline = [245, 190, 55, 0.34];
const headerSpriteSize = 47;
const headerSprite = applyRoundedSquareMask(
  resizeRgba(masterLogo.rgba, masterLogo.width, masterLogo.height, headerSpriteSize, headerSpriteSize),
  headerSpriteSize,
  headerSpriteSize * 0.1,
  bmpGoldHairline
);
const headerSpriteX = 96;
const headerSpriteY = 5;

const headerBmp = createBmpBuffer(150, 57, (x, y, w, h) => {
  const grad = y / h;
  let color = {
    r: Math.round(10 + grad * 6),
    g: Math.round(18 + grad * 10),
    b: Math.round(28 + grad * 12),
  };

  // Antique gold outer frame & shadow inner line
  if (x === 0 || x === w - 1 || y === 0 || y === h - 1) {
    return { r: 180, g: 140, b: 50 };
  }
  if (x === 2 || x === w - 3 || y === 2 || y === h - 3) {
    return { r: 85, g: 66, b: 24 };
  }

  // Soft ambient cyan glow behind right-side emblem
  const dist = Math.hypot(x - (headerSpriteX + headerSpriteSize / 2), y - (headerSpriteY + headerSpriteSize / 2));
  if (dist < 36) {
    const glow = Math.pow(1 - dist / 36, 2) * 0.32;
    color = {
      r: Math.min(255, Math.round(color.r + 36 * glow)),
      g: Math.min(255, Math.round(color.g + 150 * glow)),
      b: Math.min(255, Math.round(color.b + 220 * glow)),
    };
  }

  // Bottom gold rule
  if (y === h - 4 && x > 8 && x < w - 8) {
    color = { r: 212, g: 175, b: 55 };
  }

  const fg = sampleSpritePixel(headerSprite, headerSpriteSize, headerSpriteSize, x - headerSpriteX, y - headerSpriteY);
  return blendOver(color, fg);
});
fs.writeFileSync(path.join(buildDir, 'installerHeader.bmp'), headerBmp);

// -----------------------------------------------------------------------------
// Generate Installer & Uninstaller Sidebars (164x314) with Custom Logo Emblem
// -----------------------------------------------------------------------------
console.log('Generating installerSidebar.bmp and uninstallerSidebar.bmp (164x314) with custom emblem...');
const sidebarSpriteSize = 124;
const sidebarSprite = applyRoundedSquareMask(
  resizeRgba(masterLogo.rgba, masterLogo.width, masterLogo.height, sidebarSpriteSize, sidebarSpriteSize),
  sidebarSpriteSize,
  sidebarSpriteSize * 0.1,
  bmpGoldHairline
);
const sidebarSpriteX = 20;
const sidebarSpriteY = 24;

const sidebarBmp = createBmpBuffer(164, 314, (x, y, w, h) => {
  const vGrad = y / h;
  let color = {
    r: Math.round(9 + vGrad * 6),
    g: Math.round(16 + vGrad * 10),
    b: Math.round(25 + vGrad * 14),
  };

  // Ornate Double Gold Border
  if (x === 0 || x === w - 1 || y === 0 || y === h - 1) {
    return { r: 212, g: 175, b: 55 };
  }
  if (x === 3 || x === w - 4 || y === 3 || y === h - 4) {
    return { r: 140, g: 105, b: 35 };
  }

  // Corner decorative flourishes
  const cornerDistTL = Math.hypot(x - 10, y - 10);
  const cornerDistTR = Math.hypot(x - (w - 10), y - 10);
  const cornerDistBL = Math.hypot(x - 10, y - (h - 10));
  const cornerDistBR = Math.hypot(x - (w - 10), y - (h - 10));
  if (cornerDistTL < 5 || cornerDistTR < 5 || cornerDistBL < 5 || cornerDistBR < 5) {
    return { r: 235, g: 195, b: 85 };
  }

  // Soft ambient aether aura centered behind emblem
  const cX = sidebarSpriteX + sidebarSpriteSize / 2;
  const cY = sidebarSpriteY + sidebarSpriteSize / 2;
  const cDist = Math.hypot(x - cX, y - cY);
  if (cDist < 84) {
    const aetherGlow = Math.pow(1 - cDist / 84, 2) * 0.38;
    color = {
      r: Math.min(255, Math.round(color.r + 36 * aetherGlow)),
      g: Math.min(255, Math.round(color.g + 165 * aetherGlow)),
      b: Math.min(255, Math.round(color.b + 235 * aetherGlow)),
    };
  }

  // Horizontal gold dividers below emblem
  if ((y === 166 || y === 168) && x > 20 && x < w - 20) {
    color = { r: 212, g: 175, b: 55 };
  }
  if ((y === 265 || y === 267) && x > 20 && x < w - 20) {
    color = { r: 180, g: 140, b: 50 };
  }

  // Subtle stardust particles
  const noise = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  if ((noise - Math.floor(noise)) > 0.992) {
    color = { r: 195, g: 225, b: 255 };
  }

  const fg = sampleSpritePixel(sidebarSprite, sidebarSpriteSize, sidebarSpriteSize, x - sidebarSpriteX, y - sidebarSpriteY);
  return blendOver(color, fg);
});
fs.writeFileSync(path.join(buildDir, 'installerSidebar.bmp'), sidebarBmp);
fs.writeFileSync(path.join(buildDir, 'uninstallerSidebar.bmp'), sidebarBmp);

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
console.log('✅ All installer, uninstaller, desktop, web, and Dalamud plugin assets generated from public/logo.png!');
