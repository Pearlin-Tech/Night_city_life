import * as THREE from "three";

/**
 * Resolution-independent night sky dome shader with atmospheric city horizon bounce
 * and subtle high-altitude cloud wisps. Never pixelates on 4K/Retina displays.
 */
export function createNightSkyMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.03;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        float y = clamp(vUv.y, 0.0, 1.0);
        vec3 zenith = vec3(0.018, 0.032, 0.072);
        vec3 midSky = vec3(0.048, 0.095, 0.195);
        vec3 horizon = vec3(0.115, 0.195, 0.335);
        vec3 urbanGlow = vec3(0.24, 0.25, 0.34);

        vec3 col = mix(horizon, midSky, smoothstep(0.18, 0.55, y));
        col = mix(col, zenith, smoothstep(0.50, 0.96, y));

        // Subtle warm-cool metropolitan haze glow concentrated along lower city skyline band
        float hBand = exp(-pow((y - 0.18) * 6.5, 2.0));
        col += urbanGlow * hBand * 0.42;

        // Soft drifting night cloud strata
        float c = fbm(vec2(vUv.x * 5.2 + uTime * 0.004, y * 4.5));
        float cloudMask = smoothstep(0.46, 0.78, c) * smoothstep(0.22, 0.65, y) * (1.0 - smoothstep(0.75, 0.98, y));
        col += vec3(0.05, 0.085, 0.15) * cloudMask * 0.55;

        // Subtle crisp pinpoint high-altitude stars
        vec2 starGrid = floor(vUv * vec2(420.0, 220.0));
        float starRnd = hash(starGrid);
        if (starRnd > 0.9965 && y > 0.45) {
          vec2 cellUv = fract(vUv * vec2(420.0, 220.0)) - 0.5;
          float d = length(cellUv);
          float twinkle = 0.65 + 0.35 * sin(uTime * 1.4 + starRnd * 80.0);
          float star = smoothstep(0.32, 0.04, d) * smoothstep(0.45, 0.7, y) * twinkle;
          col += vec3(0.78, 0.88, 1.0) * star * 0.7;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Live animated 3D night river shader with flowing directional wave normals,
 * Fresnel midnight sky reflection, and glittering city/bridge light reflections.
 */
export function createAnimatedRiverMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      // Continuous flowing wave surface height field
      float waveHeight(vec2 p, float t) {
        float h = 0.0;
        h += noise(vec2(p.x * 0.28 + t * 0.16, p.y * 0.75 - t * 0.08)) * 0.55;
        h += noise(vec2(p.x * 0.68 - t * 0.12, p.y * 1.65 + t * 0.14)) * 0.30;
        h += noise(vec2(p.x * 1.45 + t * 0.24, p.y * 3.4 - t * 0.18)) * 0.15;
        return h;
      }

      void main() {
        vec2 uv = vWorldPos.xz * 0.55;
        float eps = 0.12;
        float hC = waveHeight(uv, uTime);
        float hX = waveHeight(uv + vec2(eps, 0.0), uTime);
        float hZ = waveHeight(uv + vec2(0.0, eps), uTime);

        vec3 N = normalize(vec3((hC - hX) * 2.2, 1.0, (hC - hZ) * 2.2));
        vec3 V = normalize(cameraPosition - vWorldPos);

        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.6);
        vec3 deepWater = vec3(0.018, 0.042, 0.085);
        vec3 skyReflect = vec3(0.11, 0.19, 0.34);
        vec3 col = mix(deepWater, skyReflect, clamp(fresnel * 0.85, 0.08, 0.78));

        // Realistic glistening city skyline & waterfront pier light columns broken up by moving waves
        float x = vWorldPos.x;
        float z = vWorldPos.z;
        float waveTilt = N.x * 8.5 + N.z * 5.0;

        // Clustered skyscraper vertical reflection columns along far bank
        float clusterA = exp(-pow((x + 56.0 + waveTilt) * 0.08, 2.0));
        float clusterB = exp(-pow((x + 22.0 + waveTilt) * 0.075, 2.0));
        float clusterC = exp(-pow((x - 16.0 + waveTilt) * 0.075, 2.0));
        float clusterD = exp(-pow((x - 48.0 + waveTilt) * 0.07, 2.0));

        float shimmer = smoothstep(0.12, 0.62, max(N.z, 0.0) * 1.4 + (hC - 0.42));
        float distFade = smoothstep(-290.0, -132.0, z);

        vec3 warmCity = vec3(1.0, 0.72, 0.38);
        vec3 coolTower = vec3(0.55, 0.76, 1.0);

        col += warmCity * (clusterA * 0.34 + clusterC * 0.38) * shimmer * (0.45 + 0.55 * distFade);
        col += coolTower * (clusterB * 0.32 + clusterD * 0.36) * shimmer * (0.45 + 0.55 * distFade);

        // Suspension bridge deck amber shimmer band across left river channel
        float bridgeBand = exp(-pow((z + 168.0) * 0.085, 2.0)) * smoothstep(2.0, -25.0, x);
        col += warmCity * bridgeBand * (0.14 + 0.38 * shimmer);

        // Gentle atmospheric distance blend toward horizon fog
        float fogAmt = 1.0 - exp(-pow(max(0.0, (-z - 125.0) * 0.0028), 2.0));
        col = mix(col, vec3(0.055, 0.098, 0.185), clamp(fogAmt * 0.7, 0.0, 0.68));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Analytic anti-aliased procedural Manhattan skyscraper shader.
 * Evaluates crisp mullions, recessed glazing, uneven office floor lights,
 * mechanical dark floors, and metallic/glass sky reflections per screen pixel (0 MB VRAM).
 */
export function createSkylineTowerMaterial(options: {
  seed: number;
  baseColor: [number, number, number];
  colsPerUnit?: number;
  rowsPerUnit?: number;
  litRatio?: number;
  warmBias?: number;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSeed: { value: options.seed },
      uBaseColor: { value: new THREE.Vector3(...options.baseColor) },
      uColsPerUnit: { value: options.colsPerUnit ?? 0.62 },
      uRowsPerUnit: { value: options.rowsPerUnit ?? 0.32 },
      uLitRatio: { value: options.litRatio ?? 0.28 },
      uWarmBias: { value: options.warmBias ?? 0.62 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vNormalDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormalDir = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uSeed;
      uniform vec3 uBaseColor;
      uniform float uColsPerUnit;
      uniform float uRowsPerUnit;
      uniform float uLitRatio;
      uniform float uWarmBias;

      varying vec3 vWorldPos;
      varying vec3 vNormalDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345) + uSeed * 0.137);
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      void main() {
        vec3 N = normalize(vNormalDir);
        vec3 V = normalize(cameraPosition - vWorldPos);

        // Roof faces remain dark matte concrete/gravel with subtle sky bounce
        if (N.y > 0.5) {
          vec3 roofCol = uBaseColor * 0.72 + vec3(0.025, 0.045, 0.08);
          gl_FragColor = vec4(roofCol, 1.0);
          return;
        }

        // World-space facade mapping keeps texel density crisp regardless of tower scale
        float uCoord = abs(N.x) > 0.5 ? vWorldPos.z : vWorldPos.x;
        float vCoord = vWorldPos.y;

        vec2 cell = vec2(uCoord * uColsPerUnit, vCoord * uRowsPerUnit);
        vec2 cid = floor(cell);
        vec2 cuv = fract(cell);

        // Subtle mechanical dark louver band every 14 floors
        float floorMod = mod(abs(cid.y), 14.0);
        bool isMech = floorMod < 0.5;

        // Analytic anti-aliased crisp window framing (zero pixelation or aliasing shimmer)
        float borderX = max(fwidth(cell.x) * 1.1, 0.12);
        float borderY = max(fwidth(cell.y) * 1.1, 0.16);

        float winMaskX = smoothstep(0.14 - borderX, 0.14 + borderX, cuv.x) *
                         (1.0 - smoothstep(0.86 - borderX, 0.86 + borderX, cuv.x));
        float winMaskY = smoothstep(0.22 - borderY, 0.22 + borderY, cuv.y) *
                         (1.0 - smoothstep(0.88 - borderY, 0.88 + borderY, cuv.y));
        float winMask = winMaskX * winMaskY;

        // Per-floor cluster probability + per-window variation
        float floorRnd = hash21(vec2(floor(cid.y * 0.5), uSeed));
        float officeBand = mix(0.35, 1.45, step(0.42, floorRnd));
        float winRnd = hash21(cid);

        bool isLit = (!isMech) && (winRnd < clamp(uLitRatio * officeBand, 0.03, 0.72));

        // Base structural cladding shading from moon + urban horizon
        float skyBounce = 0.5 + 0.5 * N.z;
        float sideShade = mix(0.62, 1.12, skyBounce);
        vec3 concreteCol = uBaseColor * sideShade + vec3(0.02, 0.038, 0.075) * (1.0 - abs(N.x) * 0.35);

        // Dark reflective glass pane vs warmly/coolly lit interior office
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        vec3 darkGlass = mix(vec3(0.045, 0.078, 0.135), vec3(0.14, 0.24, 0.40), fresnel * 0.75);

        vec3 glassCol = darkGlass;
        if (isLit) {
          float tintRoll = hash21(cid + 19.7);
          float bright = 0.55 + 0.45 * hash21(cid + 73.1);
          vec3 warmCol = vec3(1.0, 0.77, 0.46) * bright;
          vec3 coolCol = vec3(0.68, 0.84, 1.0) * (bright * 0.9);
          glassCol = tintRoll < uWarmBias ? warmCol : coolCol;
          // Subtle partial ceiling drop / Venetian blind realism
          glassCol *= mix(0.72, 1.0, smoothstep(0.22, 0.65, cuv.y));
        }

        vec3 col = mix(concreteCol, glassCol, winMask);

        // Gentle atmospheric distance blend matching sky horizon
        float dist = length(cameraPosition - vWorldPos);
        float fogAmt = 1.0 - exp(-pow(max(0.0, dist - 80.0) * 0.0026, 2.0));
        col = mix(col, vec3(0.075, 0.125, 0.22), clamp(fogAmt * 0.55, 0.0, 0.58));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}
