// Comic-Toon-Material (Visual-1): 4-Stufen-Cel-Shading, Fresnel-Rim-Light, Halftone in Schatten,
// dazu die Horizont-Krümmung – alles über EINEN onBeforeCompile-Hook je Material.
import * as THREE from 'three';
import { CFG } from '../config';

/** Geteiltes Uniform: x = Seitenkurve (world.ts animiert), y = Abfall zum Horizont. */
export const CURVE = { uBend: { value: new THREE.Vector2(0, CFG.BEND_Y) } };

/** Rastergröße der Halftone-Punkte in Geräte-Pixeln (folgt der DPR). */
const DOT = { value: 6 };
const DOT_CSS_PX = 4.5;

export function setComicDpr(dpr: number): void {
  DOT.value = DOT_CSS_PX * dpr;
}

// ---- 4-stufige Gradient-Map, NearestFilter -> messerscharfe Cel-Kanten ----
let gradient: THREE.DataTexture | null = null;

export function comicGradient(): THREE.DataTexture {
  if (gradient) return gradient;
  const steps = [0.34, 0.58, 0.84, 1.0];
  const d = new Uint8Array(4 * 4);
  for (let i = 0; i < 4; i++) {
    const v = Math.round(steps[i] * 255);
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
    d[i * 4 + 3] = 255;
  }
  gradient = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat);
  gradient.minFilter = THREE.NearestFilter;
  gradient.magFilter = THREE.NearestFilter;
  gradient.generateMipmaps = false;
  gradient.needsUpdate = true;
  return gradient;
}

// ---- Weiche Figuren-Rampe: klarer Schattenrand, aber mit sanftem Übergang und zweitem Lichtton ----
let softGrad: THREE.DataTexture | null = null;

export function softGradient(): THREE.DataTexture {
  if (softGrad) return softGrad;
  const N = 64;
  const d = new Uint8Array(N * 4);
  const ss = (a: number, b: number, x: number): number => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  for (let i = 0; i < N; i++) {
    const x = i / (N - 1);
    const v = Math.round((0.44 + 0.1 * ss(0.0, 0.42, x) + 0.3 * ss(0.44, 0.58, x) + 0.16 * ss(0.62, 0.95, x)) * 255);
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
    d[i * 4 + 3] = 255;
  }
  softGrad = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat);
  softGrad.minFilter = THREE.LinearFilter;
  softGrad.magFilter = THREE.LinearFilter;
  softGrad.generateMipmaps = false;
  softGrad.needsUpdate = true;
  return softGrad;
}

export interface ComicOpts {
  /** Figuren-Modus: weiche Licht-Rampe statt harter Stufen */
  soft?: boolean;
  /** Glanzlicht: Farbe, Stärke und Schärfe (höher = kleinerer, härterer Glanzpunkt) */
  spec?: number;
  specStrength?: number;
  gloss?: number;
  /** Weicher Flaum-Schimmer am Rand (Fell, Stoff) */
  fuzz?: number;
  fuzzStrength?: number;
  /** Farbton der Schattenseite (multipliziert), z. B. warmes Rotbraun */
  shade?: number;
  /** Farbe des Konturlichts (0 = kein Rim) */
  rim?: number;
  /** Helligkeit des Konturlichts */
  rimStrength?: number;
  /** Schwelle 0..1: höher = schmalerer Rand */
  rimEdge?: number;
  /** Stärke der Halftone-Punkte in Schatten (0 = aus) */
  halftone?: number;
}

interface TriData {
  map: { value: THREE.Texture };
  scale: { value: number };
  bump: { value: number };
}

interface ComicData {
  rim: { value: THREE.Color };
  edge: { value: number };
  half: { value: number };
  spec: { value: THREE.Color };
  gloss: { value: number };
  fuzz: { value: THREE.Color };
  shade: { value: THREE.Color };
}

const VERT_HEAD = 'uniform vec2 uBend;\n';
function curveBody(maxDist: number, push: number): string {
  const cz = maxDist > 0 ? `max(min(0.0, mvPosition.z), ${(-maxDist).toFixed(1)})` : 'min(0.0, mvPosition.z)';
  return (
    '#include <project_vertex>\n' +
    (push > 0 ? `mvPosition.z -= ${push.toFixed(3)};\n` : '') +
    `float cz = ${cz};\n` +
    'mvPosition.y -= uBend.y * cz * cz;\n' +
    'mvPosition.x += uBend.x * cz * cz;\n' +
    'gl_Position = projectionMatrix * mvPosition;\n'
  );
}

const FRAG_HEAD = 'uniform vec3 uRim;\nuniform float uRimEdge;\nuniform float uHalf;\nuniform float uDot;\nuniform vec3 uSpec;\nuniform float uGloss;\nuniform vec3 uFuzz;\nuniform vec3 uShade;\n';
// Sitzt direkt vor <opaque_fragment>: `normal`, `vViewPosition`, `diffuseColor`, `reflectedLight` sind dort gültig.
const FRAG_BODY = /* glsl */ `
{
  float cDist = length(vViewPosition);
  #if NUM_DIR_LIGHTS > 0
  // Anteil des direkten Lichts (Cel-Stufe × Schatten), unabhängig von Farbe und Sonnenstärke
  vec3 cFull = diffuseColor.rgb * directionalLights[0].color * RECIPROCAL_PI;
  float cSum = cFull.r + cFull.g + cFull.b;
  float cLit = (reflectedLight.directDiffuse.r + reflectedLight.directDiffuse.g + reflectedLight.directDiffuse.b) / max(cSum, 0.0001);
  float cDark = (1.0 - smoothstep(0.38, 0.56, cLit)) * step(0.004, cSum) * (1.0 - smoothstep(16.0, 40.0, cDist));
  vec2 cP = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / uDot;
  float cDots = 1.0 - smoothstep(0.27, 0.36, length(fract(cP) - 0.5));
  outgoingLight *= 1.0 - uHalf * cDark * cDots;
  // Schattenseite einfärben, Glanzlicht nur im Licht
  float cSun = smoothstep(0.3, 0.8, cLit);
  outgoingLight *= mix(uShade, vec3(1.0), cSun);
  vec3 cH = normalize(directionalLights[0].direction + vViewPosition / max(cDist, 0.0001));
  float cS = pow(saturate(dot(normal, cH)), uGloss);
  outgoingLight += uSpec * (smoothstep(0.35, 0.6, cS) * 0.7 + cS * 0.3) * cSun;
  #endif
  float cF = 1.0 - saturate(dot(normal, vViewPosition / max(cDist, 0.0001)));
  outgoingLight += uFuzz * cF * cF * cF;
  outgoingLight += uRim * smoothstep(uRimEdge - 0.05, uRimEdge + 0.05, cF);
}
#include <opaque_fragment>
`;

/** Geteilte Uniforms des Boden-Schattens (siehe groundShadow.ts); Stärke 0 = aus. */
export const GROUND_SHADOW = {
  uGsMap: { value: null as THREE.Texture | null },
  uGsMatrix: { value: new THREE.Matrix4() },
  uGsStrength: { value: 0 },
};
const GS_FRAG = /* glsl */ `
{
  vec2 g = vGs.xy;
  float gt = 1.6 / 1024.0;
  float gs = texture2D(uGsMap, g).r * 0.36
    + (texture2D(uGsMap, g + vec2(gt, gt)).r + texture2D(uGsMap, g + vec2(-gt, gt)).r
     + texture2D(uGsMap, g + vec2(gt, -gt)).r + texture2D(uGsMap, g + vec2(-gt, -gt)).r) * 0.16;
  gs *= step(0.0, g.x) * step(g.x, 1.0) * step(0.0, g.y) * step(g.y, 1.0) * uGsStrength;
  outgoingLight *= mix(vec3(1.0), vec3(0.36, 0.4, 0.56), gs);
}
#include <opaque_fragment>
`;

/** Material empfängt den Boden-Schatten (nur flache Fahrbahn). */
export function applyGroundShadow(mat: THREE.Material): void {
  mat.userData.gshadow = true;
  install(mat);
}

function install(mat: THREE.Material): void {
  const u = mat.userData;
  mat.onBeforeCompile = (sh) => {
    if (u.curved) {
      sh.uniforms.uBend = CURVE.uBend;
      sh.vertexShader = VERT_HEAD + sh.vertexShader.replace('#include <project_vertex>', curveBody(u.curveMax as number, (u.push as number | undefined) ?? 0));
    }
    if (u.gshadow) {
      sh.uniforms.uGsMap = GROUND_SHADOW.uGsMap;
      sh.uniforms.uGsMatrix = GROUND_SHADOW.uGsMatrix;
      sh.uniforms.uGsStrength = GROUND_SHADOW.uGsStrength;
      sh.vertexShader =
        'uniform mat4 uGsMatrix;\nvarying vec3 vGs;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGs = (uGsMatrix * modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader =
        'uniform sampler2D uGsMap;\nuniform float uGsStrength;\nvarying vec3 vGs;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', GS_FRAG);
    }
    const fs = u.furShell as { layer: { value: number }; len: { value: number } } | undefined;
    if (fs) {
      // Haar-Schicht: entlang der Normalen aufgeblasen, Haar-Zellen aus der Ruhe-Position ausgestanzt
      sh.uniforms.uFurLayer = fs.layer;
      sh.uniforms.uFurLen = fs.len;
      sh.vertexShader =
        'uniform float uFurLayer;\nuniform float uFurLen;\nvarying vec3 vFurP;\n' +
        sh.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvFurP = position;\n' +
            'transformed += objectNormal * (uFurLen * uFurLayer);\n' +
            // Locken-Schwung: Spitzen kippen seitlich weg und hängen leicht nach unten
            'transformed += vec3(sin(position.y * 55.0 + position.z * 31.0), -0.55, cos(position.x * 55.0 + position.y * 27.0)) * (uFurLen * 0.55 * uFurLayer * uFurLayer);',
        );
      sh.fragmentShader =
        'uniform float uFurLayer;\nvarying vec3 vFurP;\n' +
        sh.fragmentShader
          .replace(
            '#include <map_fragment>',
            /* glsl */ `#include <map_fragment>
{
  vec3 fp = vFurP * 150.0;
  vec3 fc = floor(fp);
  float fh = fract(sin(dot(fc, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  float fd = length(fract(fp) - 0.5);
  // Haar wird zur Spitze dünner; kürzere Haare enden früher
  if (fd > 0.62 * (1.0 - uFurLayer * 0.78) || fh * 0.75 + 0.25 < uFurLayer) discard;
  diffuseColor.rgb *= 0.62 + 0.5 * uFurLayer + (fh - 0.5) * 0.16;
}`,
          );
    }
    const tri = u.tri as TriData | undefined;
    if (tri) {
      // Triplanar: Textur aus der Ruhe-Position (Objekt-Raum) von drei Seiten aufgelegt -> keine UVs, keine Nähte.
      // Die Helligkeit der Textur dient zugleich als Relief (Normalen-Störung über Bildschirm-Ableitungen).
      sh.uniforms.uTriMap = tri.map;
      sh.uniforms.uTriScale = tri.scale;
      sh.uniforms.uTriBump = tri.bump;
      sh.vertexShader =
        'varying vec3 vTriP;\nvarying vec3 vTriN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTriP = position;\nvTriN = normal;');
      sh.fragmentShader =
        'uniform sampler2D uTriMap;\nuniform float uTriScale;\nuniform float uTriBump;\nvarying vec3 vTriP;\nvarying vec3 vTriN;\nfloat gTriH;\n' +
        sh.fragmentShader
          .replace(
            '#include <map_fragment>',
            /* glsl */ `#include <map_fragment>
{
  vec3 tw = pow(abs(normalize(vTriN)), vec3(4.0));
  tw /= tw.x + tw.y + tw.z;
  vec3 tp = vTriP * uTriScale;
  vec3 tc = texture2D(uTriMap, tp.zy).rgb * tw.x + texture2D(uTriMap, tp.xz).rgb * tw.y + texture2D(uTriMap, tp.xy).rgb * tw.z;
  diffuseColor.rgb *= tc;
  gTriH = dot(tc, vec3(0.333));
}`,
          )
          .replace(
            '#include <normal_fragment_maps>',
            /* glsl */ `#include <normal_fragment_maps>
{
  vec3 tdx = dFdx(-vViewPosition);
  vec3 tdy = dFdy(-vViewPosition);
  vec3 tr1 = cross(tdy, normal);
  vec3 tr2 = cross(normal, tdx);
  float tdet = dot(tdx, tr1);
  vec3 tg = sign(tdet) * (dFdx(gTriH) * tr1 + dFdy(gTriH) * tr2);
  normal = normalize(abs(tdet) * normal - uTriBump * tg);
}`,
          );
    }
    const c = u.comic as ComicData | undefined;
    if (c) {
      sh.uniforms.uRim = c.rim;
      sh.uniforms.uRimEdge = c.edge;
      sh.uniforms.uHalf = c.half;
      sh.uniforms.uDot = DOT;
      sh.uniforms.uSpec = c.spec;
      sh.uniforms.uGloss = c.gloss;
      sh.uniforms.uFuzz = c.fuzz;
      sh.uniforms.uShade = c.shade;
      sh.fragmentShader = FRAG_HEAD + sh.fragmentShader.replace('#include <opaque_fragment>', FRAG_BODY);
    }
  };
  mat.customProgramCacheKey = () => (u.curved ? 'curve' + u.curveMax + 'p' + (u.push ?? 0) : 'flat') + (u.comic ? '|comic' : '') + (u.gshadow ? '|gs' : '') + (u.furShell ? '|fur' : '') + (u.tri ? '|tri' : '');
  mat.needsUpdate = true;
}

/**
 * Hängt die Krümmung hinter `#include <project_vertex>` (idempotent).
 * `maxDist` > 0 deckelt die Tiefe (ferne Kulisse/Wolken sollen nicht unter den Horizont sacken).
 */
export function applyCurve(mat: THREE.Material, maxDist = 0): void {
  if (mat.userData.curved) return;
  mat.userData.curved = true;
  mat.userData.curveMax = maxDist;
  install(mat);
}

/**
 * Outline-Material in der Tiefe zurückschieben (m, Blickrichtung): die Hülle zeigt sich dann nur noch
 * an der äußeren Silhouette, nicht mehr als schwarze Striche zwischen eng liegenden Teilen (Locken).
 * Vor `applyCurve` aufrufen.
 */
export function pushBack<T extends THREE.Material>(mat: T, dist: number): T {
  mat.userData.push = dist;
  return mat;
}

/** Rim-Light + Halftone auf ein Toon-Material (idempotent; erneuter Aufruf ändert nur die Werte). */
export function applyComic<T extends THREE.MeshToonMaterial>(mat: T, o: ComicOpts = {}): T {
  if (o.soft) mat.gradientMap = softGradient();
  else if (!mat.gradientMap) mat.gradientMap = comicGradient();
  const strength = o.rim ? (o.rimStrength ?? 0.55) : 0;
  let c = mat.userData.comic as ComicData | undefined;
  if (!c) {
    c = {
      rim: { value: new THREE.Color() },
      edge: { value: 0.62 },
      half: { value: 0 },
      spec: { value: new THREE.Color(0) },
      gloss: { value: 30 },
      fuzz: { value: new THREE.Color(0) },
      shade: { value: new THREE.Color(0xffffff) },
    };
    mat.userData.comic = c;
    install(mat);
  }
  c.rim.value.set(o.rim ?? 0).multiplyScalar(strength);
  c.edge.value = o.rimEdge ?? 0.62;
  c.half.value = o.halftone ?? (o.soft ? 0 : 0.16);
  c.spec.value.set(o.spec ?? 0).multiplyScalar(o.spec ? (o.specStrength ?? 0.5) : 0);
  c.gloss.value = o.gloss ?? 30;
  c.fuzz.value.set(o.fuzz ?? 0).multiplyScalar(o.fuzz ? (o.fuzzStrength ?? 0.4) : 0);
  c.shade.value.set(o.shade ?? 0xffffff);
  return mat;
}

/** Macht aus einem Material eine Haar-Schicht (layer 0..1 = Wurzel..Spitze, len = Haarlänge in m). */
export function applyFurShell<T extends THREE.Material>(mat: T, layer: number, len: number): T {
  mat.userData.furShell = { layer: { value: layer }, len: { value: len } };
  install(mat);
  return mat;
}

/**
 * Triplanar-Textur (multipliziert die Farbe, Helligkeit = Relief): für geformte Körper ohne UVs.
 * `scale` = Kacheln je m, `bump` = Relief-Stärke.
 */
export function applyTriplanar<T extends THREE.Material>(mat: T, map: THREE.Texture, scale: number, bump = 0): T {
  mat.userData.tri = { map: { value: map }, scale: { value: scale }, bump: { value: bump } } satisfies TriData;
  install(mat);
  return mat;
}

/** Fertiges Comic-Toon-Material. */
export function comicToon(params: THREE.MeshToonMaterialParameters, o: ComicOpts = {}): THREE.MeshToonMaterial {
  return applyComic(new THREE.MeshToonMaterial(params), o);
}

/** Konturlicht-Farben der Figuren. */
export const RIM = {
  bali: 0xffb347, // warmes Gold/Orange
  villain: 0x6f9bd8, // kühles Stahlblau
  villainHot: 0xff3344, // rote Kanten
} as const;
