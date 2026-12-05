import * as THREE from "three";

function makeRand(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

function finalizeTex(
  canvas: HTMLCanvasElement,
  srgb = true,
  repeat = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  return tex;
}

/**
 * Warm quarter-sawn white oak plank texture (diffuse + subtle bump/roughness) for floor & desk.
 */
export function createOakWoodTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bctx = bumpCanvas.getContext("2d");

  const rand = makeRand(731);

  if (ctx && bctx) {
    ctx.fillStyle = "#5c3f2b";
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = "#909090";
    bctx.fillRect(0, 0, 256, 256);

    const rows = 8;
    const plankH = size / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * plankH;
      const tone = (rand() - 0.5) * 18;
      const baseR = Math.round(92 + tone);
      const baseG = Math.round(64 + tone * 0.72);
      const baseB = Math.round(42 + tone * 0.52);

      ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
      ctx.fillRect(0, y + 2, size, plankH - 3);

      // Subtle wood grain streaks
      for (let g = 0; g < 22; g++) {
        const gy = y + 3 + rand() * (plankH - 6);
        const alpha = 0.08 + rand() * 0.14;
        ctx.fillStyle = `rgba(38, 22, 12, ${alpha})`;
        ctx.fillRect(0, gy, size, 1 + rand() * 1.4);
      }

      // Plank longitudinal seam
      ctx.fillStyle = "#2b1c12";
      ctx.fillRect(0, y, size, 2);
      bctx.fillStyle = "#363636";
      bctx.fillRect(0, y * 0.5, 256, 1.5);

      // End joint offset
      const jx = ((r * 173 + 91) % 380) + 48;
      ctx.fillStyle = "#2e1f14";
      ctx.fillRect(jx, y, 2, plankH);
      bctx.fillStyle = "#3a3a3a";
      bctx.fillRect(jx * 0.5, y * 0.5, 1.5, plankH * 0.5);
    }
  }

  return {
    map: finalizeTex(colorCanvas, true, true),
    bumpMap: finalizeTex(bumpCanvas, false, true),
  };
}

/**
 * Rich espresso walnut wood grain for bookcase, bed frame, console, and tripod legs.
 */
export function createWalnutWoodTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const rand = makeRand(919);

  if (ctx) {
    ctx.fillStyle = "#3b2619";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 64; i++) {
      const y = rand() * size;
      ctx.fillStyle =
        rand() < 0.65 ? "rgba(22, 13, 8, 0.28)" : "rgba(92, 62, 42, 0.16)";
      ctx.fillRect(0, y, size, 1 + rand() * 2.5);
    }
  }
  return finalizeTex(canvas, true, true);
}

/**
 * Textured grey-oatmeal flatweave wool area rug beneath the bed and workspace chair.
 */
export function createWovenRugTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  const bCanvas = document.createElement("canvas");
  bCanvas.width = size;
  bCanvas.height = size;
  const bctx = bCanvas.getContext("2d");

  const rand = makeRand(312);

  if (ctx && bctx) {
    ctx.fillStyle = "#48494c";
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = "#808080";
    bctx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 4) {
      for (let x = 0; x < size; x += 6) {
        const lum = Math.round(68 + (rand() - 0.5) * 18);
        ctx.fillStyle = `rgb(${lum + 2},${lum + 2},${lum + 4})`;
        ctx.fillRect(x, y, 5, 3);
        const bv = Math.round(115 + rand() * 48);
        bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bctx.fillRect(x, y, 5, 3);
      }
    }
  }

  return {
    map: finalizeTex(canvas, true, true),
    bumpMap: finalizeTex(bCanvas, false, true),
  };
}

/**
 * Warm neutral matte bedroom drywall plaster with restrained architectural stipple (no orange plastic wash).
 */
export function createWallPlasterTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const rand = makeRand(402);

  if (ctx) {
    ctx.fillStyle = "#5c5750";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 3500; i++) {
      const v = Math.round(78 + rand() * 26);
      ctx.fillStyle = `rgba(${v + 6}, ${v + 3}, ${v}, 0.25)`;
      ctx.fillRect(rand() * size, rand() * size, 2, 2);
    }
  }
  return finalizeTex(canvas, true, true);
}

/**
 * Heavyweight slate-cotton duvet weave texture for bed quilt and pillow fabric.
 */
export function createBeddingWeaveTexture(
  baseRgb: [number, number, number],
  seed: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const rand = makeRand(seed);

  if (ctx) {
    const [br, bg, bb] = baseRgb;
    ctx.fillStyle = `rgb(${br},${bg},${bb})`;
    ctx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 3) {
      for (let x = 0; x < size; x += 3) {
        const d = (rand() - 0.5) * 14;
        ctx.fillStyle = `rgba(${Math.max(12, br + d)}, ${Math.max(12, bg + d)}, ${Math.max(14, bb + d)}, 0.45)`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  return finalizeTex(canvas, true, true);
}

/**
 * Watercolor-blended calico fur coat for the cat curled on the bed (cream, amber-ginger, dark espresso).
 */
export function createCalicoFurTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#efe6d8";
    ctx.fillRect(0, 0, size, size);

    const drawPatch = (
      x: number,
      y: number,
      rx: number,
      ry: number,
      rot: number,
      color: string,
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Ginger dorsal saddles
    drawPatch(105, 86, 58, 38, 0.22, "#c96d2f");
    drawPatch(168, 128, 46, 34, -0.35, "#bf6025");
    drawPatch(84, 170, 42, 26, 0.4, "#cf7434");

    // Rich dark espresso patches overlapping ginger for classic tricolor coat
    drawPatch(142, 72, 34, 24, -0.2, "#241c19");
    drawPatch(72, 118, 30, 26, 0.35, "#1f1816");
    drawPatch(160, 178, 36, 22, 0.15, "#231b18");
  }

  return finalizeTex(canvas, true, false);
}

/**
 * Framed twilight canvas painting of a crimson vintage sports coupe above the bed headboard.
 */
export function createSportsCarPaintingTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 288;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Moody dusk mountain sky gradient (readable crimson sports coupe backdrop under night lighting)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    skyGrad.addColorStop(0, "#2c3b57");
    skyGrad.addColorStop(0.5, "#5c6882");
    skyGrad.addColorStop(0.84, "#a68576");
    skyGrad.addColorStop(1, "#cfa078");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Distant twilight ridge silhouette
    ctx.fillStyle = "#242c3d";
    ctx.beginPath();
    ctx.moveTo(0, 185);
    ctx.quadraticCurveTo(115, 145, 235, 172);
    ctx.quadraticCurveTo(360, 138, 512, 168);
    ctx.lineTo(512, 205);
    ctx.lineTo(0, 205);
    ctx.closePath();
    ctx.fill();

    // Wet dusk asphalt foreground with subtle specular glow
    const roadGrad = ctx.createLinearGradient(0, 198, 0, h);
    roadGrad.addColorStop(0, "#232833");
    roadGrad.addColorStop(0.4, "#151922");
    roadGrad.addColorStop(1, "#0d1016");
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, 198, w, h - 198);

    // Shadow underneath chassis
    ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
    ctx.beginPath();
    ctx.ellipse(262, 228, 128, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Classic sloped fastback crimson sports car silhouette (oriented left->right)
    const paintGrad = ctx.createLinearGradient(140, 148, 370, 214);
    paintGrad.addColorStop(0, "#b8352e");
    paintGrad.addColorStop(0.45, "#9c2521");
    paintGrad.addColorStop(1, "#5c1312");
    ctx.fillStyle = paintGrad;

    ctx.beginPath();
    ctx.moveTo(142, 206); // rear bumper lower
    ctx.lineTo(145, 182); // rear ducktail
    ctx.lineTo(175, 175); // rear decklid + subtle wing tip
    ctx.lineTo(222, 150); // swept fastback roofline
    ctx.lineTo(286, 150); // roof crest
    ctx.lineTo(324, 175); // windshield slope
    ctx.lineTo(378, 184); // sloped hood + front fender hump
    ctx.lineTo(385, 205); // front chin spoiler
    ctx.lineTo(352, 212);
    ctx.lineTo(158, 212);
    ctx.closePath();
    ctx.fill();

    // Sleek greenhouse cabin side glass
    ctx.fillStyle = "#182230";
    ctx.beginPath();
    ctx.moveTo(212, 174);
    ctx.lineTo(234, 155);
    ctx.lineTo(282, 155);
    ctx.lineTo(314, 175);
    ctx.closePath();
    ctx.fill();

    // Soft sky highlight streak along shoulder crease
    ctx.strokeStyle = "rgba(255, 196, 165, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(165, 184);
    ctx.quadraticCurveTo(268, 177, 368, 185);
    ctx.stroke();

    // Deep wheel wells & silver alloy dish rims
    for (const wx of [192, 336]) {
      ctx.fillStyle = "#0b0d12";
      ctx.beginPath();
      ctx.arc(wx, 208, 23, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#a5adba";
      ctx.beginPath();
      ctx.arc(wx, 208, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#2b303a";
      ctx.beginPath();
      ctx.arc(wx, 208, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle warm tail & headlamp glints
    ctx.fillStyle = "#ff5b3e";
    ctx.fillRect(145, 188, 10, 5);
    ctx.fillStyle = "#ffe5a8";
    ctx.beginPath();
    ctx.arc(372, 185, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTex(canvas, true, false);
}

/**
 * Curated charcoal sketches & sunset landscapes for the flanking wall frames around the bed.
 */
export function createWallSketchTexture(variant: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#ded8ce";
    ctx.fillRect(0, 0, size, size);

    if (variant % 3 === 0) {
      // Minimalist charcoal architectural elevation study
      ctx.strokeStyle = "#2b2826";
      ctx.lineWidth = 3;
      ctx.strokeRect(58, 52, 140, 152);
      ctx.lineWidth = 1.5;
      for (let y = 74; y < 190; y += 26) {
        ctx.strokeRect(76, y, 36, 18);
        ctx.strokeRect(144, y, 36, 18);
      }
    } else if (variant % 3 === 1) {
      // Dark dusk mountain study
      const g = ctx.createLinearGradient(0, 24, 0, 232);
      g.addColorStop(0, "#1d2d44");
      g.addColorStop(0.6, "#885c4e");
      g.addColorStop(1, "#181d26");
      ctx.fillStyle = g;
      ctx.fillRect(26, 26, 204, 204);
      ctx.fillStyle = "#10141c";
      ctx.beginPath();
      ctx.moveTo(26, 195);
      ctx.lineTo(106, 118);
      ctx.lineTo(164, 156);
      ctx.lineTo(230, 108);
      ctx.lineTo(230, 230);
      ctx.lineTo(26, 230);
      ctx.closePath();
      ctx.fill();
    } else {
      // Monochrome botanical silhouette sketch
      ctx.strokeStyle = "#32302d";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(128, 218);
      ctx.quadraticCurveTo(120, 130, 134, 48);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const y = 78 + i * 24;
        const dir = i % 2 === 0 ? 1 : -1;
        ctx.beginPath();
        ctx.ellipse(
          128 + dir * 24,
          y,
          24,
          9,
          dir * -0.45,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }
    }
  }
  return finalizeTex(canvas, true, false);
}

/**
 * High-contrast Figma / Frontend IDE dark-mode UI artwork for the 27" desk display.
 */
export function createDeskMonitorTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 288;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#0e1522";
    ctx.fillRect(0, 0, w, h);

    // Top app chrome
    ctx.fillStyle = "#161f30";
    ctx.fillRect(0, 0, w, 24);
    for (const [i, col] of ["#e66b65", "#e2b25c", "#5dbb7b"].entries()) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(14 + i * 12, 12, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Left layer sidebar
    ctx.fillStyle = "#121b2c";
    ctx.fillRect(0, 24, 96, h - 24);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = i === 2 ? "rgba(244,190,102,0.28)" : "rgba(180,198,228,0.16)";
      ctx.fillRect(12, 38 + i * 22, 68 - (i % 3) * 14, 8);
    }

    // Center live design artboard showing a serene night city layout
    ctx.fillStyle = "#090f1a";
    ctx.fillRect(108, 36, 260, 174);
    const artGrad = ctx.createLinearGradient(108, 36, 108, 210);
    artGrad.addColorStop(0, "#172a47");
    artGrad.addColorStop(1, "#0a101d");
    ctx.fillStyle = artGrad;
    ctx.fillRect(114, 42, 248, 120);

    // Mini hero typography lines in UI artboard
    ctx.fillStyle = "#f4f1ea";
    ctx.fillRect(128, 68, 134, 11);
    ctx.fillStyle = "#f4be66";
    ctx.fillRect(128, 86, 84, 5);
    ctx.fillStyle = "#95accf";
    ctx.fillRect(128, 98, 176, 4);

    // Three UI cards below hero inside design canvas
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = "#182336";
      ctx.fillRect(114 + c * 84, 170, 78, 34);
      ctx.fillStyle = c === 1 ? "#f4be66" : "#6282ad";
      ctx.fillRect(120 + c * 84, 177, 42, 4);
    }

    // Bottom code terminal / token editor
    ctx.fillStyle = "#0b111c";
    ctx.fillRect(108, 220, 260, 56);
    const codeRows = [
      ["#79b8ff", 48, "#f4be66", 76],
      ["#b392f0", 36, "#9ecbff", 94],
      ["#85e89d", 52, "#e1e4e8", 68],
    ] as const;
    codeRows.forEach(([c1, w1, c2, w2], idx) => {
      const y = 232 + idx * 14;
      ctx.fillStyle = c1;
      ctx.fillRect(118, y, w1, 5);
      ctx.fillStyle = c2;
      ctx.fillRect(124 + w1, y, w2, 5);
    });

    // Right CSS properties inspector panel
    ctx.fillStyle = "#121b2c";
    ctx.fillRect(380, 24, 132, h - 24);
    for (let r = 0; r < 8; r++) {
      ctx.fillStyle = "rgba(180, 198, 228, 0.25)";
      ctx.fillRect(392, 40 + r * 26, 44, 6);
      ctx.fillStyle = r % 2 === 0 ? "#f4be66" : "#6ea8fe";
      ctx.fillRect(444, 40 + r * 26, 52, 6);
    }
  }

  return finalizeTex(canvas, true, false);
}

/**
 * Quiet original night-city screensaver for the OLED TV when powered on.
 */
export function createTVScreenTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 288;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, "#070c18");
    sky.addColorStop(0.55, "#11223d");
    sky.addColorStop(1, "#1e3759");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Subtle crisp stars
    const rand = makeRand(904);
    ctx.fillStyle = "rgba(218, 232, 255, 0.72)";
    for (let i = 0; i < 42; i++) {
      ctx.fillRect(rand() * w, rand() * (h * 0.45), 1.5, 1.5);
    }

    // Quiet minimalist distant city silhouette across river horizon
    const heights = [38, 62, 48, 86, 54, 96, 44, 72, 58, 84, 46, 66, 42];
    const colW = w / heights.length;
    heights.forEach((bh, idx) => {
      const bx = idx * colW;
      const by = h * 0.66 - bh;
      ctx.fillStyle = idx % 2 === 0 ? "#0a1120" : "#0e172a";
      ctx.fillRect(bx, by, colW - 2, bh);

      for (let wy = by + 8; wy < h * 0.65 - 6; wy += 9) {
        for (let wx = bx + 5; wx < bx + colW - 7; wx += 8) {
          if (rand() < 0.28) {
            ctx.fillStyle =
              rand() < 0.7
                ? "rgba(244, 190, 102, 0.72)"
                : "rgba(156, 198, 245, 0.62)";
            ctx.fillRect(wx, wy, 4, 4);
          }
        }
      }
    });

    // Dark reflecting river lower band with soft vertical light streaks
    const river = ctx.createLinearGradient(0, h * 0.66, 0, h);
    river.addColorStop(0, "#0b1629");
    river.addColorStop(1, "#050912");
    ctx.fillStyle = river;
    ctx.fillRect(0, h * 0.66, w, h * 0.34);

    for (let r = 0; r < 28; r++) {
      const rx = 24 + r * 17;
      const ry = h * 0.68 + rand() * 54;
      ctx.fillStyle =
        r % 3 === 0
          ? "rgba(244, 190, 102, 0.28)"
          : "rgba(130, 178, 238, 0.22)";
      ctx.fillRect(rx, ry, 8 + rand() * 14, 2);
    }
  }

  return finalizeTex(canvas, true, false);
}

/**
 * Multi-volume bookcase spine strip texture (clean matte cloth/paperbacks, realistic muted hues).
 */
export function createCurtainLinenTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    for (let x = 0; x < w; x++) {
      const wave = 0.5 + 0.5 * Math.sin((x / w) * Math.PI * 8);
      const lum = Math.round(168 + wave * 34);
      ctx.fillStyle = `rgb(${lum}, ${Math.round(lum * 0.97)}, ${Math.round(lum * 0.92)})`;
      ctx.fillRect(x, 0, 1, h);
    }
    // Delicate horizontal slub threads
    ctx.fillStyle = "rgba(140, 134, 124, 0.14)";
    for (let y = 0; y < h; y += 5) {
      ctx.fillRect(0, y, w, 1);
    }
  }
  return finalizeTex(canvas, true, false);
}

/**
 * Natural pointed botanical leaf texture with central midrib and soft translucency.
 */
export function createBotanicalLeafTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 8, 0, 248);
    g.addColorStop(0, "#4c7a49");
    g.addColorStop(0.55, "#325b34");
    g.addColorStop(1, "#1e3a21");
    ctx.fillStyle = g;

    ctx.beginPath();
    ctx.moveTo(64, 8);
    ctx.bezierCurveTo(118, 66, 112, 198, 64, 246);
    ctx.bezierCurveTo(16, 198, 10, 66, 64, 8);
    ctx.closePath();
    ctx.fill();

    // Central leaf vein & subtle lateral ribs
    ctx.strokeStyle = "rgba(155, 198, 145, 0.36)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(64, 18);
    ctx.lineTo(64, 244);
    ctx.stroke();

    ctx.lineWidth = 1.2;
    for (let y = 55; y < 210; y += 26) {
      ctx.beginPath();
      ctx.moveTo(64, y);
      ctx.quadraticCurveTo(86, y - 10, 98, y - 18);
      ctx.moveTo(64, y);
      ctx.quadraticCurveTo(42, y - 10, 30, y - 18);
      ctx.stroke();
    }
  }
  return finalizeTex(canvas, true, false);
}
