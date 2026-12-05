import * as THREE from "three";

export type FacadeTextures = {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
};

function makeSeededRandom(seed: number) {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

/**
 * Generates an equirectangular night-sky & horizon glow environment texture
 * so PBR wet asphalt, window glazing, car clear-coat, and metal trims reflect
 * realistic cool midnight zenith tones and warm urban horizon glow instead of black.
 */
export function createNightEnvironmentTexture(): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0.0, "#101c36");
    skyGrad.addColorStop(0.32, "#1c335c");
    skyGrad.addColorStop(0.49, "#36507d");
    skyGrad.addColorStop(0.52, "#463932");
    skyGrad.addColorStop(0.65, "#1d2230");
    skyGrad.addColorStop(1.0, "#0c101a");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle warm city horizon bounce clusters for wet reflections
    for (let i = 0; i < 18; i++) {
      const gx = (i / 18) * width + (i % 3) * 11;
      const gy = height * 0.49 + ((i % 5) - 2) * 3;
      const rad = 16 + (i % 4) * 8;
      const g = ctx.createRadialGradient(gx, gy, 1, gx, gy, rad);
      g.addColorStop(
        0,
        i % 3 === 0 ? "rgba(255, 198, 128, 0.35)" : "rgba(135, 180, 235, 0.28)",
      );
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(gx - rad, gy - rad, rad * 2, rad * 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

/**
 * Physically based damp NYC asphalt texture with visible aggregate grain, subtle wheel wear,
 * crisp lane markings, weathered tar seams, paired roughness puddles, and asphalt bump map.
 */
export function createAvenueRoadTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext("2d");

  const rand = makeSeededRandom(4109);

  if (ctx && rctx && bctx) {
    // Legible charcoal asphalt base so lane paint and grain read clearly at night
    const grad = ctx.createLinearGradient(0, 0, size, 0);
    grad.addColorStop(0.0, "#242b3a");
    grad.addColorStop(0.14, "#2d3648");
    grad.addColorStop(0.5, "#343f54");
    grad.addColorStop(0.86, "#2d3648");
    grad.addColorStop(1.0, "#242b3a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Base neutral bump
    bctx.fillStyle = "#808080";
    bctx.fillRect(0, 0, size, size);

    // Rich micro aggregate stone grain across road & bump
    for (let i = 0; i < 16000; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const lum = Math.floor(28 + rand() * 38);
      const sz = rand() < 0.7 ? 2 : 3;
      ctx.fillStyle = `rgba(${lum}, ${lum + 6}, ${lum + 14}, 0.28)`;
      ctx.fillRect(x, y, sz, sz);

      const bv = Math.floor(96 + rand() * 64);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x, y, sz, sz);
    }

    // Subtle dark rubber tire-wear tracks along lanes
    ctx.fillStyle = "rgba(15, 19, 28, 0.35)";
    ctx.fillRect(size * 0.22, 0, size * 0.11, size);
    ctx.fillRect(size * 0.67, 0, size * 0.11, size);

    // Hairline dark tar repair seams
    ctx.strokeStyle = "rgba(12, 16, 24, 0.52)";
    ctx.lineWidth = 3;
    for (let s = 0; s < 5; s++) {
      const sy = 140 + s * 190;
      ctx.beginPath();
      ctx.moveTo(rand() * 200, sy);
      ctx.bezierCurveTo(
        size * 0.35,
        sy + (rand() - 0.5) * 32,
        size * 0.65,
        sy + (rand() - 0.5) * 32,
        size - rand() * 140,
        sy + (rand() - 0.5) * 20,
      );
      ctx.stroke();
    }

    // Subtle cast-iron manhole cover off-center
    ctx.fillStyle = "#19202b";
    ctx.beginPath();
    ctx.arc(size * 0.36, size * 0.68, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#394458";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Crisp NYC double amber centerlines (slightly weathered)
    ctx.fillStyle = "#d99d3f";
    ctx.fillRect(size * 0.487, 0, 8, size);
    ctx.fillRect(size * 0.506, 0, 8, size);

    // Crisp white dashed lane dividers
    ctx.fillStyle = "rgba(220, 228, 238, 0.8)";
    for (let y = 36; y < size; y += 256) {
      ctx.fillRect(size * 0.245, y, 7, 108);
      ctx.fillRect(size * 0.748, y, 7, 108);
    }

    // Subtle pale curb gutter lines
    ctx.fillStyle = "rgba(182, 196, 218, 0.32)";
    ctx.fillRect(8, 0, 5, size);
    ctx.fillRect(size - 13, 0, 5, size);

    // Paired roughness map: realistic damp coarse asphalt (#c8c8c8) with subtle elongated wet sheen bands
    rctx.fillStyle = "#c8c8c8";
    rctx.fillRect(0, 0, size, size);

    const sheenGradLeft = rctx.createLinearGradient(size * 0.14, 0, size * 0.42, 0);
    sheenGradLeft.addColorStop(0, "rgba(86, 86, 86, 0)");
    sheenGradLeft.addColorStop(0.5, "rgba(82, 82, 82, 0.5)");
    sheenGradLeft.addColorStop(1, "rgba(86, 86, 86, 0)");
    rctx.fillStyle = sheenGradLeft;
    rctx.fillRect(size * 0.14, 0, size * 0.28, size);

    const sheenGradRight = rctx.createLinearGradient(size * 0.58, 0, size * 0.86, 0);
    sheenGradRight.addColorStop(0, "rgba(86, 86, 86, 0)");
    sheenGradRight.addColorStop(0.5, "rgba(82, 82, 82, 0.5)");
    sheenGradRight.addColorStop(1, "rgba(86, 86, 86, 0)");
    rctx.fillStyle = sheenGradRight;
    rctx.fillRect(size * 0.58, 0, size * 0.28, size);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, roughnessMap, bumpMap };
}

/**
 * Concrete NYC flagstone sidewalk texture with expansion joints, granite curb lip & subtle damp patches.
 */
export function createSidewalkTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext("2d");

  const rand = makeSeededRandom(5512);

  if (ctx && rctx && bctx) {
    ctx.fillStyle = "#364054";
    ctx.fillRect(0, 0, size, size);
    rctx.fillStyle = "#c8c8c8";
    rctx.fillRect(0, 0, size, size);
    bctx.fillStyle = "#909090";
    bctx.fillRect(0, 0, size, size);

    // Subtle concrete flagstone pavers (3 across x 4 deep)
    const cols = 3;
    const rows = 4;
    const cw = size / cols;
    const rh = size / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const shade = Math.floor((rand() - 0.5) * 14);
        ctx.fillStyle = `rgb(${55 + shade}, ${65 + shade}, ${84 + shade})`;
        ctx.fillRect(c * cw + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }

    // Fine speckle + crisp expansion joint grooves
    for (let i = 0; i < 3200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const v = Math.floor(35 + rand() * 35);
      ctx.fillStyle = `rgba(${v}, ${v + 8}, ${v + 16}, 0.22)`;
      ctx.fillRect(x, y, 2, 2);
    }

    ctx.strokeStyle = "rgba(15, 20, 30, 0.72)";
    ctx.lineWidth = 3;
    bctx.strokeStyle = "#323232";
    bctx.lineWidth = 4;
    for (let c = 0; c <= cols; c++) {
      ctx.beginPath();
      ctx.moveTo(c * cw, 0);
      ctx.lineTo(c * cw, size);
      ctx.stroke();
      bctx.beginPath();
      bctx.moveTo(c * cw, 0);
      bctx.lineTo(c * cw, size);
      bctx.stroke();
    }
    for (let r = 0; r <= rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * rh);
      ctx.lineTo(size, r * rh);
      ctx.stroke();
      bctx.beginPath();
      bctx.moveTo(0, r * rh);
      bctx.lineTo(size, r * rh);
      bctx.stroke();
    }

    // Subtle damp concrete shading near curb without sharp spot puddles
    const curbDamp = rctx.createLinearGradient(0, 0, size * 0.45, 0);
    curbDamp.addColorStop(0, "rgba(105, 105, 105, 0.55)");
    curbDamp.addColorStop(1, "rgba(194, 194, 194, 0)");
    rctx.fillStyle = curbDamp;
    rctx.fillRect(0, 0, size * 0.45, size);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, roughnessMap, bumpMap };
}

function createScaledFacadeCanvases(virtualW: number, virtualH: number, mainScale = 0.5, auxScale = 0.25) {
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = Math.round(virtualW * mainScale);
  colorCanvas.height = Math.round(virtualH * mainScale);
  const ctx = colorCanvas.getContext("2d");
  if (ctx) ctx.scale(mainScale, mainScale);

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = Math.round(virtualW * auxScale);
  roughCanvas.height = Math.round(virtualH * auxScale);
  const rctx = roughCanvas.getContext("2d");
  if (rctx) rctx.scale(auxScale, auxScale);

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = Math.round(virtualW * auxScale);
  bumpCanvas.height = Math.round(virtualH * auxScale);
  const bctx = bumpCanvas.getContext("2d");
  if (bctx) bctx.scale(auxScale, auxScale);

  const emissiveCanvas = document.createElement("canvas");
  emissiveCanvas.width = Math.round(virtualW * mainScale);
  emissiveCanvas.height = Math.round(virtualH * mainScale);
  const ectx = emissiveCanvas.getContext("2d");
  if (ectx) ectx.scale(mainScale, mainScale);

  return { colorCanvas, ctx, roughCanvas, rctx, bumpCanvas, bctx, emissiveCanvas, ectx };
}

/**
 * Architectural pre-war NYC brick/stone residential facade with NON-UNIFORM window bay rhythms,
 * paired double-hung sashes, carved limestone sills/lintels, brick relief bump & roughness maps,
 * and understated interior illumination.
 */
export function createBrickApartmentTextures(
  seed: number,
  litProbability = 0.24,
  tintHex: [number, number, number] = [66, 56, 62],
  bayPattern: "paired" | "varied" | "classic" = "varied",
): FacadeTextures {
  const width = 1024;
  const height = 2048;

  const {
    colorCanvas,
    ctx,
    roughCanvas,
    rctx,
    bumpCanvas,
    bctx,
    emissiveCanvas,
    ectx,
  } = createScaledFacadeCanvases(width, height);

  const rand = makeSeededRandom(seed);

  if (ctx && rctx && bctx && ectx) {
    const [tr, tg, tb] = tintHex;
    ctx.fillStyle = `rgb(${tr}, ${tg}, ${tb})`;
    ctx.fillRect(0, 0, width, height);

    rctx.fillStyle = "#c8c8c8"; // matte masonry
    rctx.fillRect(0, 0, width, height);

    bctx.fillStyle = "#969696";
    bctx.fillRect(0, 0, width, height);

    ectx.fillStyle = "#000000";
    ectx.fillRect(0, 0, width, height);

    // Realistic brick courses & subtle soot/weathering patina
    for (let y = 0; y < height; y += 12) {
      ctx.fillStyle = "rgba(18, 22, 32, 0.34)";
      ctx.fillRect(0, y, width, 2);
      bctx.fillStyle = "#626262";
      bctx.fillRect(0, y, width, 2);

      const offset = (y / 12) % 2 === 0 ? 0 : 22;
      for (let x = offset; x < width; x += 44) {
        const delta = Math.floor((rand() - 0.5) * 20);
        ctx.fillStyle = `rgba(${Math.max(24, tr + delta)}, ${Math.max(24, tg + delta)}, ${Math.max(28, tb + delta)}, 0.55)`;
        ctx.fillRect(x + 2, y + 2, 40, 9);
      }
    }

    // Subtle vertical rain/weathering streaks down cornice bays
    for (let w = 0; w < 18; w++) {
      const wx = rand() * width;
      const wg = ctx.createLinearGradient(wx, 0, wx, height);
      wg.addColorStop(0, "rgba(12, 16, 26, 0.22)");
      wg.addColorStop(0.5, "rgba(12, 16, 26, 0.06)");
      wg.addColorStop(1, "rgba(12, 16, 26, 0.2)");
      ctx.fillStyle = wg;
      ctx.fillRect(wx, 0, 12 + rand() * 18, height);
    }

    // Define varied non-uniform window column layout per building architectural bay type
    const colSpecs =
      bayPattern === "paired"
        ? [
            { x: 0.07, w: 0.14 },
            { x: 0.23, w: 0.14 },
            { x: 0.43, w: 0.14 },
            { x: 0.63, w: 0.14 },
            { x: 0.79, w: 0.14 },
          ]
        : bayPattern === "classic"
          ? [
              { x: 0.08, w: 0.16 },
              { x: 0.31, w: 0.12 },
              { x: 0.49, w: 0.16 },
              { x: 0.72, w: 0.18 },
            ]
          : [
              { x: 0.06, w: 0.15 },
              { x: 0.27, w: 0.18 },
              { x: 0.52, w: 0.13 },
              { x: 0.71, w: 0.21 },
            ];

    const rows = 8;
    const cellH = height / rows;

    for (let r = 0; r < rows; r++) {
      const topY = r * cellH;
      // Limestone beltcourse every 3rd story for hierarchy
      if (r % 3 === 0) {
        ctx.fillStyle = "#525b6e";
        ctx.fillRect(0, topY, width, 16);
        bctx.fillStyle = "#dcdcdc";
        bctx.fillRect(0, topY, width, 16);
      } else {
        ctx.fillStyle = "rgba(40, 48, 64, 0.55)";
        ctx.fillRect(0, topY, width, 8);
      }

      for (let c = 0; c < colSpecs.length; c++) {
        const spec = colSpecs[c];
        const wx = spec.x * width;
        const winW = spec.w * width;
        const winH = cellH * (r % 4 === 0 ? 0.64 : 0.56);
        const wy = topY + cellH * 0.24;

        // Protruding limestone lintel & deep shadow reveal beneath sill
        ctx.fillStyle = "#576277";
        ctx.fillRect(wx - 8, wy - 14, winW + 16, 14);
        ctx.fillStyle = "#485469";
        ctx.fillRect(wx - 10, wy + winH, winW + 20, 12);
        ctx.fillStyle = "rgba(10, 14, 22, 0.65)";
        ctx.fillRect(wx - 8, wy + winH + 12, winW + 16, 8);

        bctx.fillStyle = "#d0d0d0";
        bctx.fillRect(wx - 8, wy - 14, winW + 16, 14);
        bctx.fillRect(wx - 10, wy + winH, winW + 20, 12);
        bctx.fillStyle = "#282828"; // recessed window depth
        bctx.fillRect(wx, wy, winW, winH);

        // Dark metal/painted wood sash outer frame
        ctx.fillStyle = "#161d29";
        ctx.fillRect(wx, wy, winW, winH);

        const ix = wx + 7;
        const iy = wy + 7;
        const iw = winW - 14;
        const ih = winH - 14;

        // Glass panes smooth in roughness map so street/sky reflections catch glazing cleanly!
        rctx.fillStyle = "#1c1c1c";
        rctx.fillRect(ix, iy, iw, ih);

        const roll = rand();
        if (roll < litProbability) {
          const isWarm = rand() < 0.74;
          const intensity = 0.52 + rand() * 0.45;
          const grad = ctx.createLinearGradient(ix, iy, ix, iy + ih);
          if (isWarm) {
            grad.addColorStop(0, `rgba(255, 224, 174, ${intensity})`);
            grad.addColorStop(0.6, `rgba(228, 162, 88, ${intensity})`);
            grad.addColorStop(1, `rgba(130, 82, 42, ${intensity})`);
          } else {
            grad.addColorStop(0, `rgba(196, 218, 245, ${intensity * 0.85})`);
            grad.addColorStop(0.6, `rgba(122, 160, 208, ${intensity * 0.85})`);
            grad.addColorStop(1, `rgba(54, 78, 114, ${intensity * 0.85})`);
          }
          ctx.fillStyle = grad;
          ctx.fillRect(ix, iy, iw, ih);
          ectx.fillStyle = grad;
          ectx.fillRect(ix, iy, iw, ih);

          // Varied partial blinds / curtains inside lit units
          const shadeDrop = 0.15 + rand() * 0.42;
          ctx.fillStyle = "rgba(18, 22, 32, 0.36)";
          ctx.fillRect(ix, iy, iw, ih * shadeDrop);
          ectx.fillStyle = "rgba(0, 0, 0, 0.48)";
          ectx.fillRect(ix, iy, iw, ih * shadeDrop);
        } else {
          // Dark reflective interior glazing with subtle sky bounce
          const darkGrad = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
          darkGrad.addColorStop(0, "#1d2d45");
          darkGrad.addColorStop(0.5, "#111a2b");
          darkGrad.addColorStop(1, "#0b111d");
          ctx.fillStyle = darkGrad;
          ctx.fillRect(ix, iy, iw, ih);
        }

        // Thin muntin bars (double-hung horizontal meeting rail + single vertical divider only on wider bays)
        ctx.fillStyle = "#161d29";
        ctx.fillRect(ix, iy + ih * 0.48, iw, 5);
        ectx.fillStyle = "#000000";
        ectx.fillRect(ix, iy + ih * 0.48, iw, 5);
        if (winW > 140) {
          ctx.fillRect(ix + iw * 0.5 - 2, iy, 4, ih);
          ectx.fillRect(ix + iw * 0.5 - 2, iy, 4, ih);
        }
      }
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;

  return { map, roughnessMap, bumpMap, emissiveMap };
}

/**
 * Classical New York pale limestone ashlar facade with deep recessed piers & warm subtle office bays
 * (inspired by the limestone avenue buildings on the right of the NYC street reference photo).
 */
export function createLimestoneAshlarTextures(seed: number): FacadeTextures {
  const width = 1024;
  const height = 2048;

  const {
    colorCanvas,
    ctx,
    roughCanvas,
    rctx,
    bumpCanvas,
    bctx,
    emissiveCanvas,
    ectx,
  } = createScaledFacadeCanvases(width, height);

  const rand = makeSeededRandom(seed);

  if (ctx && rctx && bctx && ectx) {
    // Pale cool limestone base (#697385) legible even under blue-hour skylight
    ctx.fillStyle = "#5f697a";
    ctx.fillRect(0, 0, width, height);
    rctx.fillStyle = "#c2c2c2";
    rctx.fillRect(0, 0, width, height);
    bctx.fillStyle = "#b0b0b0";
    bctx.fillRect(0, 0, width, height);
    ectx.fillStyle = "#000000";
    ectx.fillRect(0, 0, width, height);

    // Ashlar cut stone block joints
    for (let y = 0; y < height; y += 32) {
      ctx.fillStyle = "rgba(22, 28, 38, 0.35)";
      ctx.fillRect(0, y, width, 2);
      bctx.fillStyle = "#767676";
      bctx.fillRect(0, y, width, 2);
    }

    const rows = 10;
    const cols = 6;
    const cw = width / cols;
    const ch = height / rows;

    for (let r = 0; r < rows; r++) {
      // Ornate carved stone cornice band every 4 floors
      if (r % 4 === 0) {
        ctx.fillStyle = "#748094";
        ctx.fillRect(0, r * ch, width, 18);
        bctx.fillStyle = "#e4e4e4";
        bctx.fillRect(0, r * ch, width, 18);
      }
      for (let c = 0; c < cols; c++) {
        const wx = c * cw + cw * 0.2;
        const wy = r * ch + ch * 0.22;
        const ww = cw * 0.6;
        const wh = ch * 0.62;

        // Deep limestone reveal shadow & window frame
        ctx.fillStyle = "#2c3442";
        ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
        bctx.fillStyle = "#404040";
        bctx.fillRect(wx, wy, ww, wh);
        rctx.fillStyle = "#1a1a1a";
        rctx.fillRect(wx, wy, ww, wh);

        if (rand() < 0.24) {
          const warm = rand() < 0.72;
          ctx.fillStyle = warm ? "#e3af68" : "#96bce6";
          ectx.fillStyle = warm ? "rgba(224, 168, 92, 0.75)" : "rgba(130, 174, 224, 0.65)";
          ctx.fillRect(wx + 4, wy + 4, ww - 8, wh - 8);
          ectx.fillRect(wx + 4, wy + 4, ww - 8, wh - 8);
        } else {
          ctx.fillStyle = "#182334";
          ctx.fillRect(wx + 4, wy + 4, ww - 8, wh - 8);
        }

        // Crisp double-hung horizontal meeting bar
        ctx.fillStyle = "#252e3c";
        ctx.fillRect(wx, wy + wh * 0.48, ww, 5);
        ectx.fillStyle = "#000000";
        ectx.fillRect(wx, wy + wh * 0.48, ww, 5);
      }
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;

  return { map, roughnessMap, bumpMap, emissiveMap };
}

/**
 * Architectural glass & precast concrete Manhattan curtain-wall facade with realistic
 * mullion fin depth, mechanical louver floors, and restrained varied interior office warmth.
 */
export function createGlassTowerTextures(seed: number): FacadeTextures {
  const width = 1024;
  const height = 2048;

  const {
    colorCanvas,
    ctx,
    roughCanvas,
    rctx,
    bumpCanvas,
    bctx,
    emissiveCanvas,
    ectx,
  } = createScaledFacadeCanvases(width, height);

  const rand = makeSeededRandom(seed);

  if (ctx && rctx && bctx && ectx) {
    // Precast charcoal-concrete structural base
    ctx.fillStyle = "#222b3a";
    ctx.fillRect(0, 0, width, height);
    rctx.fillStyle = "#a8a8a8";
    rctx.fillRect(0, 0, width, height);
    bctx.fillStyle = "#c0c0c0";
    bctx.fillRect(0, 0, width, height);
    ectx.fillStyle = "#000000";
    ectx.fillRect(0, 0, width, height);

    const rows = 28;
    const cols = 12;
    const cw = width / cols;
    const ch = height / rows;

    for (let r = 0; r < rows; r++) {
      const isMechFloor = r % 9 === 0;
      const floorLitBias = isMechFloor ? 0.02 : rand() < 0.45 ? 0.3 : 0.1;

      // Spandrel aluminum/stone band per floor
      ctx.fillStyle = "#2d384c";
      ctx.fillRect(0, r * ch, width, ch * 0.24);
      bctx.fillStyle = "#dadada";
      bctx.fillRect(0, r * ch, width, ch * 0.24);

      if (isMechFloor) {
        // Louver vents on mechanical floor
        ctx.fillStyle = "#171f2d";
        ctx.fillRect(0, r * ch + ch * 0.24, width, ch * 0.76);
        for (let l = 0; l < width; l += 14) {
          ctx.fillStyle = "#0e141f";
          ctx.fillRect(l, r * ch + ch * 0.3, 6, ch * 0.64);
        }
        continue;
      }

      for (let c = 0; c < cols; c++) {
        const x = c * cw + 6;
        const y = r * ch + ch * 0.24;
        const w = cw - 12;
        const h = ch * 0.76 - 2;

        // Smooth specular glass glazing
        rctx.fillStyle = "#141414";
        rctx.fillRect(x, y, w, h);
        bctx.fillStyle = "#505050";
        bctx.fillRect(x, y, w, h);

        if (rand() < floorLitBias) {
          const isWarm = rand() < 0.56;
          const lum = 0.45 + rand() * 0.45;
          const tint = isWarm
            ? `rgba(232, 182, 114, ${lum})`
            : `rgba(154, 190, 232, ${lum * 0.85})`;
          ctx.fillStyle = tint;
          ectx.fillStyle = tint;
          ctx.fillRect(x, y, w, h);
          ectx.fillRect(x, y, w, h);
        } else {
          const skyTint = ctx.createLinearGradient(x, y, x, y + h);
          skyTint.addColorStop(0, "#243754");
          skyTint.addColorStop(1, "#121d2e");
          ctx.fillStyle = skyTint;
          ctx.fillRect(x, y, w, h);
        }
      }
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;

  return { map, roughnessMap, bumpMap, emissiveMap };
}

/**
 * Ground-floor NYC storefronts: limestone piers, dark bronze/wood stall risers, recessed doors,
 * subtle restrained interior lamp glow (NO bright neon slabs washing out sidewalks).
 */
export function createStorefrontTextures(seed: number): FacadeTextures {
  const width = 1024;
  const height = 512;

  const {
    colorCanvas,
    ctx,
    roughCanvas,
    rctx,
    bumpCanvas,
    bctx,
    emissiveCanvas,
    ectx,
  } = createScaledFacadeCanvases(width, height);

  const rand = makeSeededRandom(seed);

  if (ctx && rctx && bctx && ectx) {
    // Ground masonry pier base
    ctx.fillStyle = "#2b3342";
    ctx.fillRect(0, 0, width, height);
    rctx.fillStyle = "#b4b4b4";
    rctx.fillRect(0, 0, width, height);
    bctx.fillStyle = "#b0b0b0";
    bctx.fillRect(0, 0, width, height);
    ectx.fillStyle = "#000000";
    ectx.fillRect(0, 0, width, height);

    // Granite plinth wainscoting along street base
    ctx.fillStyle = "#1b212d";
    ctx.fillRect(0, height - 102, width, 102);

    const bays = 3;
    const bayW = width / bays;
    for (let i = 0; i < bays; i++) {
      const bx = i * bayW + 28;
      const by = 92;
      const bw = bayW - 56;
      const bh = height - 196;

      // Dark bronze/slate fascia cornice & subtle understated brass sign trim (no text)
      ctx.fillStyle = "#161d28";
      ctx.fillRect(bx - 6, 30, bw + 12, 46);
      ctx.fillStyle = "rgba(186, 152, 98, 0.28)";
      ctx.fillRect(bx + 12, 46, bw - 24, 14);

      const shopOpen = rand() < 0.72;
      rctx.fillStyle = "#181818"; // glossy plate glass
      rctx.fillRect(bx, by, bw, bh);
      bctx.fillStyle = "#484848";
      bctx.fillRect(bx, by, bw, bh);

      if (shopOpen) {
        const grad = ctx.createLinearGradient(bx, by, bx, by + bh);
        grad.addColorStop(0, "#75512b");
        grad.addColorStop(0.5, "#ad743b");
        grad.addColorStop(1, "#332215");
        ctx.fillStyle = grad;
        ctx.fillRect(bx, by, bw, bh);

        const eGrad = ectx.createLinearGradient(bx, by, bx, by + bh);
        eGrad.addColorStop(0, "rgba(214, 148, 76, 0.45)");
        eGrad.addColorStop(0.55, "rgba(196, 126, 56, 0.58)");
        eGrad.addColorStop(1, "rgba(62, 36, 16, 0.25)");
        ectx.fillStyle = eGrad;
        ectx.fillRect(bx, by, bw, bh);

        // Two warm Edison pendant accents & subtle table/shelf depth inside cafe window
        for (const px of [bx + bw * 0.34, bx + bw * 0.68]) {
          ctx.fillStyle = "#ffe2a6";
          ctx.beginPath();
          ctx.arc(px, by + 54, 7, 0, Math.PI * 2);
          ctx.fill();
          ectx.fillStyle = "#ffd68a";
          ectx.beginPath();
          ectx.arc(px, by + 54, 9, 0, Math.PI * 2);
          ectx.fill();
        }

        ctx.fillStyle = "rgba(16, 20, 28, 0.62)";
        ctx.fillRect(bx, by + bh * 0.66, bw, bh * 0.34);
        ectx.fillStyle = "rgba(0, 0, 0, 0.72)";
        ectx.fillRect(bx, by + bh * 0.66, bw, bh * 0.34);
      } else {
        // Closed dark evening gallery/lobby foyer
        ctx.fillStyle = "#162236";
        ctx.fillRect(bx, by, bw, bh);
      }

      // Crisp dark metal door jambs & horizontal transom bar
      ctx.fillStyle = "#121822";
      ctx.fillRect(bx, by + 62, bw, 7);
      ctx.fillRect(bx + bw * 0.32, by, 6, bh);
      ctx.fillRect(bx + bw * 0.68, by, 6, bh);
      ectx.fillStyle = "#000000";
      ectx.fillRect(bx, by + 62, bw, 7);
      ectx.fillRect(bx + bw * 0.32, by, 6, bh);
      ectx.fillRect(bx + bw * 0.68, by, 6, bh);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { map, roughnessMap, bumpMap, emissiveMap };
}

/**
 * Hardwood oak floor planks for the cozy studio apartment interior.
 */
export function createWoodPlankTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const rand = makeSeededRandom(8221);

  if (ctx) {
    ctx.fillStyle = "#6c482e";
    ctx.fillRect(0, 0, size, size);

    const plankH = 42;
    for (let y = 0; y < size; y += plankH) {
      const shade = Math.floor((rand() - 0.5) * 18);
      ctx.fillStyle = `rgb(${108 + shade}, ${72 + Math.floor(shade * 0.7)}, ${46 + Math.floor(shade * 0.5)})`;
      ctx.fillRect(0, y, size, plankH - 2);
      ctx.fillStyle = "rgba(38, 22, 12, 0.5)";
      ctx.fillRect(0, y + plankH - 2, size, 2);

      const joinX = Math.floor(rand() * size);
      ctx.fillRect(joinX, y, 2, plankH);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Clean dark-mode UI/wireframe design screen for the studio desk monitor (no invented copy).
 */
export function createMonitorUITexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#0d1626";
    ctx.fillRect(0, 0, 512, 320);

    ctx.fillStyle = "#16233a";
    ctx.fillRect(0, 0, 512, 26);
    ctx.fillStyle = "#f4be66";
    ctx.beginPath();
    ctx.arc(16, 13, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#131f34";
    ctx.fillRect(14, 40, 300, 264);

    const heroGrad = ctx.createLinearGradient(28, 54, 290, 170);
    heroGrad.addColorStop(0, "#1c3358");
    heroGrad.addColorStop(1, "#3d2a22");
    ctx.fillStyle = heroGrad;
    ctx.fillRect(28, 54, 272, 114);

    ctx.fillStyle = "#f4be66";
    ctx.fillRect(46, 86, 110, 10);
    ctx.fillStyle = "rgba(244, 241, 234, 0.65)";
    ctx.fillRect(46, 106, 175, 6);
    ctx.fillRect(46, 120, 140, 6);

    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = "#1d2e4c";
      ctx.fillRect(28 + i * 94, 184, 84, 102);
      ctx.fillStyle = "rgba(154, 185, 224, 0.35)";
      ctx.fillRect(38 + i * 94, 198, 50, 6);
    }

    ctx.fillStyle = "#101a2d";
    ctx.fillRect(326, 40, 172, 264);
    const barColors = ["#6aa9e8", "#f4be66", "#9eb8d6", "#7cc5a6"];
    for (let r = 0; r < 11; r++) {
      ctx.fillStyle = barColors[r % barColors.length];
      ctx.fillRect(340 + (r % 3) * 14, 58 + r * 20, 48 + ((r * 29) % 72), 6);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Clean framed wall poster artwork for the studio bedroom wall (abstract & geometric car silhouette, zero text/brands).
 */
export function createWallArtTexture(
  variant: "coupe" | "geometric",
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 360;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#d9d2c5";
    ctx.fillRect(0, 0, 512, 360);

    if (variant === "coupe") {
      const skyGrad = ctx.createLinearGradient(28, 28, 28, 332);
      skyGrad.addColorStop(0, "#10213d");
      skyGrad.addColorStop(0.55, "#26476d");
      skyGrad.addColorStop(1, "#4a3326");
      ctx.fillStyle = skyGrad;
      ctx.fillRect(28, 28, 456, 304);

      ctx.fillStyle = "#111622";
      ctx.fillRect(28, 232, 456, 100);
      ctx.fillStyle = "#b84534";
      ctx.beginPath();
      ctx.moveTo(118, 238);
      ctx.lineTo(156, 204);
      ctx.lineTo(234, 184);
      ctx.lineTo(324, 190);
      ctx.lineTo(392, 218);
      ctx.lineTo(400, 240);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#0e121c";
      ctx.beginPath();
      ctx.arc(174, 242, 22, 0, Math.PI * 2);
      ctx.arc(348, 242, 22, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "#16243a";
      ctx.fillRect(28, 28, 456, 304);
      ctx.fillStyle = "#e8ad5c";
      ctx.beginPath();
      ctx.arc(256, 168, 72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0e1829";
      ctx.beginPath();
      ctx.moveTo(136, 286);
      ctx.lineTo(256, 134);
      ctx.lineTo(376, 286);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
