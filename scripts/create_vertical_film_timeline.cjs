const sharp = require('sharp');
const fs = require('fs');

async function createVerticalFilmTimeline() {
  const templateImgPath = 'C:/Users/20182468/.gemini/antigravity/brain/f90c6caf-27d7-42ee-85d1-350172920420/.user_uploaded/media_1794535983908.jpg';
  const smoothedFlowerPath = 'C:/Users/20182468/.gemini/antigravity/brain/f90c6caf-27d7-42ee-85d1-350172920420/scratch/smoothed_flower.png';
  const greenCanvasPath = 'public/images/green_canvas_texture.jpg';

  const W = 576, H = 1024;

  // 1. Prepare Vertical Film 1 (Rotated 90 degrees)
  // Original Film 1 crop: left: 242, top: 355, width: 329, height: 302
  const film1Crop = await sharp(templateImgPath)
    .extract({ left: 242, top: 355, width: 329, height: 302 })
    .toBuffer();

  // Rotate 90 deg -> width 302, height 329
  // Let's resize slightly to fit comfortably: width 280, height 306
  const vertFilmRaw = await sharp(film1Crop)
    .rotate(90)
    .resize(280, 306, { fit: 'fill' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const vfW = vertFilmRaw.info.width;
  const vfH = vertFilmRaw.info.height;
  const vfData = Buffer.from(vertFilmRaw.data);

  // In the rotated 280x306 vertical film:
  // Measure borders:
  // Left border with sprockets: ~0..40
  // Right border with sprockets: ~240..280
  // Top border: ~0..14
  // Bottom border: ~292..306
  // Inner window is approx x: 42..238 (width 196), y: 15..291 (height 276) -> Ratio ~ 1 : 1.41 (2:3 portrait!)
  
  // Cut inner window transparent
  for (let y = 14; y <= 292; y++) {
    for (let x = 40; x <= 240; x++) {
      vfData[(y * vfW + x) * 4 + 3] = 0;
    }
  }

  // Clear sprockets (light rectangles along x: 8..32 and x: 248..272)
  for (let y = 0; y < vfH; y++) {
    for (let x = 0; x < vfW; x++) {
      const idx = (y * vfW + x) * 4;
      const r = vfData[idx], g = vfData[idx+1], b = vfData[idx+2];
      // Sprocket holes in side borders
      if ((x < 38 || x > 242) && r > 170 && g > 160 && b > 145) {
        vfData[idx + 3] = 0;
      }
      // Outer 1px edge fringe
      if (x <= 1 || x >= vfW - 2 || y <= 1 || y >= vfH - 2) {
        if (r > 180 && g > 180 && b > 180) vfData[idx + 3] = 0;
      }
    }
  }

  const verticalFilmPng = await sharp(vfData, { raw: { width: vfW, height: vfH, channels: 4 } })
    .png()
    .toBuffer();

  // Position for Vertical Film 1 in master canvas:
  // left: 268, top: 355 (width 280, height 306)
  // Inner window in master canvas:
  // left: 268 + 40 = 308px (308 / 576 = 53.47%)
  // top: 355 + 14 = 369px (369 / 1024 = 36.03%)
  // width: 200px (200 / 576 = 34.72%)
  // height: 278px (278 / 1024 = 27.15%)
  // Aspect ratio: 200 / 278 = 1 : 1.39 ??2:3 vertical portrait!

  // 2. Prepare Base Canvas (Camera + Film 2, without original Film 1)
  const tRaw = await sharp(templateImgPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const tData = Buffer.from(tRaw.data);

  // Clear Camera LCD (x: 74..315, y: 101..281)
  for (let y = 101; y <= 281; y++) {
    for (let x = 74; x <= 315; x++) tData[(y * W + x) * 4 + 3] = 0;
  }
  // Clear old horizontal Film 2 completely (x: 100..475, y: 650..1023)
  for (let y = 650; y < H; y++) {
    for (let x = 100; x <= 475; x++) tData[(y * W + x) * 4 + 3] = 0;
  }
  // Clear old horizontal Film 1 completely (x: 235..575, y: 345..665)
  for (let y = 345; y <= 665; y++) {
    for (let x = 235; x <= 575; x++) tData[(y * W + x) * 4 + 3] = 0;
  }
  // Clear old silver stars completely (x: 0..240, y: 320..670)
  for (let y = 320; y <= 670; y++) {
    for (let x = 0; x <= 240; x++) tData[(y * W + x) * 4 + 3] = 0;
  }

  // Flood fill outer white
  const tVisited = new Uint8Array(W * H);
  const tQueue = [];
  function isTemplateBg(x, y) {
    if (x < 0 || x >= W || y < 0 || y >= H) return false;
    const idx = (y * W + x) * 4;
    const r = tData[idx], g = tData[idx+1], b = tData[idx+2];
    return (r > 230 && g > 230 && b > 230);
  }
  for (let x = 0; x < W; x++) {
    if (isTemplateBg(x, 0)) { tQueue.push(x, 0); tVisited[x] = 1; }
    const bOff = (H - 1) * W + x;
    if (isTemplateBg(x, H - 1)) { tQueue.push(x, H - 1); tVisited[bOff] = 1; }
  }
  for (let y = 0; y < H; y++) {
    const lOff = y * W;
    if (isTemplateBg(0, y) && !tVisited[lOff]) { tQueue.push(0, y); tVisited[lOff] = 1; }
    const rOff = y * W + (W - 1);
    if (isTemplateBg(W - 1, y) && !tVisited[rOff]) { tQueue.push(W - 1, y); tVisited[rOff] = 1; }
  }
  let tHead = 0;
  while (tHead < tQueue.length) {
    const cx = tQueue[tHead++];
    const cy = tQueue[tHead++];
    const nbs = [[cx+1, cy], [cx-1, cy], [cx, cy+1], [cx, cy-1]];
    for (const [nx, ny] of nbs) {
      if (nx >= 0 && nx < W && ny >= 0 && ny < H) {
        const off = ny * W + nx;
        if (!tVisited[off] && isTemplateBg(nx, ny)) {
          tVisited[off] = 1;
          tQueue.push(nx, ny);
        }
      }
    }
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const off = y * W + x;
      if (tVisited[off]) tData[off * 4 + 3] = 0;
    }
  }

  // Clean Film 2 sprockets & edge
  for (let y = 684; y <= 712; y++) {
    for (let x = 125; x <= 450; x++) {
      const idx = (y * W + x) * 4;
      if (tData[idx] > 175 && tData[idx+1] > 165 && tData[idx+2] > 150) tData[idx + 3] = 0;
    }
  }
  for (let y = 944; y <= 972; y++) {
    for (let x = 125; x <= 450; x++) {
      const idx = (y * W + x) * 4;
      if (tData[idx] > 175 && tData[idx+1] > 165 && tData[idx+2] > 150) tData[idx + 3] = 0;
    }
  }
  for (let y = 979; y < H; y++) {
    for (let x = 0; x < W; x++) tData[(y * W + x) * 4 + 3] = 0;
  }
  for (let y = 659; y <= 982; y++) {
    for (let x of [112, 113, 114, 452, 453, 454]) {
      const idx = (y * W + x) * 4;
      if (tData[idx] > 180 && tData[idx+1] > 180 && tData[idx+2] > 180) tData[idx + 3] = 0;
    }
  }

  // Gaussian edge softening on Camera & Film 2
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const idx = (y * W + x) * 4;
      if (tData[idx + 3] > 0) {
        let emptyCount = 0;
        let sumA = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nA = tData[((y + dy) * W + (x + dx)) * 4 + 3];
            sumA += nA;
            if (nA === 0) emptyCount++;
          }
        }
        if (emptyCount >= 2) {
          tData[idx + 3] = Math.round(sumA / 9);
        }
      }
    }
  }

  const H2 = 1220; // extended canvas height to fit a tall (≈1:3) Kodak film strip
  const cameraAndFilm2Png = await sharp(tData, { raw: { width: W, height: H, channels: 4 } })
    .extend({ bottom: H2 - H, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  // 3. Flower Bouquet (Smooth)
  const flowerResized = await sharp(smoothedFlowerPath)
    .resize(215, 500, { fit: 'contain' })
    .toBuffer();

  // 3-b. Kodak Portra 400 frame (user supplied), stretched tall WITHOUT distorting text:
  // scale to 188x316, then insert a repeated middle band so total height = 517.
  const kBase = await sharp('public/images/film2_kodak_frame.jpg')
    .resize(188, 316, { fit: 'fill' })
    .ensureAlpha()
    .png()
    .toBuffer();
  const kW = 188, kH = 517;
  const topPart = await sharp(kBase).extract({ left: 0, top: 0, width: kW, height: 158 }).toBuffer();
  const midPart = await sharp(kBase).extract({ left: 0, top: 86, width: kW, height: kH - 316 }).toBuffer();
  const botPart = await sharp(kBase).extract({ left: 0, top: 158, width: kW, height: 158 }).toBuffer();
  const kTall = await sharp({ create: { width: kW, height: kH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([
      { input: topPart, left: 0, top: 0 },
      { input: midPart, left: 0, top: 158 },
      { input: botPart, left: 0, top: kH - 158 },
    ])
    .raw()
    .toBuffer();
  const kData = Buffer.from(kTall);
  // punch out window: x 14..177, y 13..(kH-25)  => 164 x 480 (≈ 0.34 : 1)
  for (let y = 13; y <= kH - 25; y++) {
    for (let x = 14; x <= 177; x++) kData[(y * kW + x) * 4 + 3] = 0;
  }
  const kodakPng = await sharp(kData, { raw: { width: kW, height: kH, channels: 4 } }).png().toBuffer();

  // 4. Composite: Camera + Vertical Film 1 + Tall Kodak Film 2 + Flower Bouquet
  const compositeForeground = await sharp(cameraAndFilm2Png)
    .composite([
      { input: verticalFilmPng, left: 268, top: 355 },
      { input: kodakPng, left: 270, top: 690 },
      { input: flowerResized, left: 20, top: 315 }
    ])
    .png()
    .toBuffer();

  // 5. Generate Ambient Gaussian Drop Shadow
  const { data: fgData } = await sharp(compositeForeground).raw().toBuffer({ resolveWithObject: true });
  const shadowBuf = Buffer.alloc(W * H2 * 4);

  for (let i = 0; i < W * H2; i++) {
    const a = fgData[i * 4 + 3];
    if (a > 30) {
      shadowBuf[i * 4 + 0] = 6;
      shadowBuf[i * 4 + 1] = 18;
      shadowBuf[i * 4 + 2] = 10;
      shadowBuf[i * 4 + 3] = Math.round(a * 0.58);
    }
  }

  const gaussianShadow = await sharp(shadowBuf, { raw: { width: W, height: H2, channels: 4 } })
    .blur(11)
    .png()
    .toBuffer();

  const finalMasterOverlay = await sharp(gaussianShadow)
    .composite([
      { input: compositeForeground, left: 0, top: 0 }
    ])
    .png()
    .toBuffer();

  fs.writeFileSync('public/images/timeline_retro_template.png', finalMasterOverlay);
  fs.writeFileSync('C:/Users/20182468/.gemini/antigravity/brain/f90c6caf-27d7-42ee-85d1-350172920420/scratch/timeline_retro_template.png', finalMasterOverlay);

  // 6. Preview with Photos on Green Canvas
  const camPhoto = await sharp('public/images/timeline/camera/IMG_0862.jpeg')
    .resize(244, 183, { fit: 'cover', position: 'center' })
    .toBuffer();

  const vertFilmPhoto = await sharp('public/images/timeline/film1/IMG_2640.jpeg')
    .resize(204, 282, { fit: 'cover', position: 'center' })
    .toBuffer();

  const film2Photo = await sharp('public/images/timeline/film2/IMG_7182.jpeg')
    .rotate()
    .resize(164, 480, { fit: 'cover', position: 'center' })
    .toBuffer();

  const greenBase = await sharp(greenCanvasPath)
    .resize(W, H2, { fit: 'cover' })
    .toBuffer();

  await sharp(greenBase)
    .composite([
      { input: camPhoto, left: 73, top: 100 },
      { input: vertFilmPhoto, left: 306, top: 367 },
      { input: film2Photo, left: 284, top: 703 },
      { input: finalMasterOverlay, left: 0, top: 0 }
    ])
    .jpeg({ quality: 94 })
    .toFile('C:/Users/20182468/.gemini/antigravity/brain/f90c6caf-27d7-42ee-85d1-350172920420/scratch/vertical_film_preview.jpg');

  console.log('Vertical Film Timeline generated successfully!');
}

createVerticalFilmTimeline().catch(console.error);
