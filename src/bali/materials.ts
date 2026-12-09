// Bali: Farben, prozedurale Texturen und Materialien.
// Anzug „British Gentleman Speedster": Navy-Funktionsstoff mit Fischgrät, dunkles Sattelleder, British Racing Green, Messing.
import * as THREE from 'three';
import { RIM, applyComic, applyTriplanar } from '../visuals/comicMaterial';
import { glowTexture, shortFurTexture } from '../visuals/textures';

export const COL = {
  // Fell
  face: 0xbd7c4b,
  faceLight: 0xd59a62,
  faceDeep: 0x8a5230,
  muzzle: 0xd9a66f,
  eyeRim: 0x5d3219,
  brow: 0x7a4322,
  hair: 0xa9592a,
  hairLight: 0xe09550,
  hairDeep: 0x5a2a12,
  // Anzug
  navy: 0x2a3e60,
  navyDeep: 0x1a273a,
  leather: 0x523524,
  leatherDeep: 0x3a2417,
  green: 0x23794b,
  brass: 0xb08d45,
  steel: 0x9aa3ad,
  bolt: 0xffd75e,
  sole: 0xe9e2d2,
  rubber: 0x2a2320,
} as const;

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d') as CanvasRenderingContext2D);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
let seed = 11;
const rnd = (): number => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

/** Fischgrät-Köper: schmale Bahnen, deren Schrägrippen abwechselnd steigen und fallen (hell, wird mit Navy multipliziert). */
function herringbone(): THREE.CanvasTexture {
  return canvasTex(128, 128, (g) => {
    g.fillStyle = '#e4e4e4';
    g.fillRect(0, 0, 128, 128);
    const col = 16;
    g.lineWidth = 2.2;
    for (let i = 0; i < 8; i++) {
      const up = i % 2 === 0;
      g.save();
      g.beginPath();
      g.rect(i * col, 0, col, 128);
      g.clip();
      for (let y = -32; y < 160; y += 8) {
        g.strokeStyle = 'rgba(255,255,255,0.6)';
        g.beginPath();
        g.moveTo(i * col, y + (up ? col : 0));
        g.lineTo(i * col + col, y + (up ? 0 : col));
        g.stroke();
        g.strokeStyle = 'rgba(60,66,80,0.4)';
        g.beginPath();
        g.moveTo(i * col, y + 4 + (up ? col : 0));
        g.lineTo(i * col + col, y + 4 + (up ? 0 : col));
        g.stroke();
      }
      g.restore();
      g.fillStyle = 'rgba(40,46,60,0.35)';
      g.fillRect(i * col - 0.6, 0, 1.2, 128);
    }
  });
}

/** Leder-Narbung: feine helle Poren zwischen dunklen Fältchen. */
function leatherGrain(): THREE.CanvasTexture {
  return canvasTex(128, 128, (g) => {
    g.fillStyle = '#dcdcdc';
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) {
      const x = rnd() * 128;
      const y = rnd() * 128;
      const r = 1.2 + rnd() * 2.6;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.2)');
      gr.addColorStop(0.7, 'rgba(255,255,255,0.04)');
      gr.addColorStop(1, 'rgba(100,90,86,0.16)');
      g.fillStyle = gr;
      for (const ox of [-128, 0, 128]) for (const oy of [-128, 0, 128]) {
        g.beginPath();
        g.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
}

/** Sport-Mesh (Schuh): feines Lochgitter. */
function meshWeave(): THREE.CanvasTexture {
  return canvasTex(64, 64, (g) => {
    g.fillStyle = '#f2f2f2';
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = 'rgba(40,46,60,0.7)';
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      g.beginPath();
      g.arc(i * 8 + (j % 2 ? 4 : 0) + 2, j * 8 + 4, 2.1, 0, Math.PI * 2);
      g.fill();
    }
  });
}

/** Haarsträhnen: feine Längslinien entlang der Locke (u quer, v längs). */
function strands(): THREE.CanvasTexture {
  return canvasTex(64, 64, (g) => {
    g.fillStyle = '#d8d8d8';
    g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 26; i++) {
      const x = rnd() * 64;
      const w = 0.8 + rnd() * 2.2;
      g.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.8)' : `rgba(70,40,22,${0.25 + rnd() * 0.35})`;
      for (const ox of [-64, 0, 64]) g.fillRect(x + ox, 0, w, 64);
    }
  });
}

/** Auge: Sklera-Rand, dunkler Limbus, kastanienbraune Iris mit Bernstein-Kranz und Fasern, tiefschwarze Pupille. */
function iris(): THREE.CanvasTexture {
  const t = canvasTex(256, 256, (g) => {
    const c = 128;
    g.fillStyle = '#1c0d06';
    g.fillRect(0, 0, 256, 256);
    const R = 118;
    const gr = g.createRadialGradient(c, c, 34, c, c, R);
    gr.addColorStop(0, '#d9913a');
    gr.addColorStop(0.3, '#b5692a');
    gr.addColorStop(0.72, '#7a3d18');
    gr.addColorStop(1, '#3d1b0a');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(c, c, R, 0, Math.PI * 2);
    g.fill();
    // unten heller (Licht fällt von oben durch die Hornhaut und hellt die Gegenseite auf)
    const lg = g.createLinearGradient(0, c - R, 0, c + R);
    lg.addColorStop(0, 'rgba(30,12,4,0.5)');
    lg.addColorStop(0.5, 'rgba(0,0,0,0)');
    lg.addColorStop(1, 'rgba(255,190,110,0.38)');
    g.fillStyle = lg;
    g.beginPath();
    g.arc(c, c, R, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 260; i++) {
      const a = rnd() * Math.PI * 2;
      const r0 = 44 + rnd() * 16;
      const r1 = 78 + rnd() * 36;
      g.strokeStyle = i % 3 === 0 ? 'rgba(255,205,130,0.4)' : 'rgba(50,20,6,0.42)';
      g.lineWidth = 0.8 + rnd() * 1.8;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
      g.lineTo(c + Math.cos(a + (rnd() - 0.5) * 0.08) * r1, c + Math.sin(a) * r1);
      g.stroke();
    }
    // Limbus
    g.strokeStyle = 'rgba(22,9,3,0.95)';
    g.lineWidth = 14;
    g.beginPath();
    g.arc(c, c, R - 3, 0, Math.PI * 2);
    g.stroke();
    // Pupille
    const pg = g.createRadialGradient(c, c, 44, c, c, 52);
    pg.addColorStop(0, '#030101');
    pg.addColorStop(1, 'rgba(3,1,1,0)');
    g.fillStyle = pg;
    g.beginPath();
    g.arc(c, c, 52, 0, Math.PI * 2);
    g.fill();
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** Weiches Band (hell in der Mitte) für Tempo-Schweife. */
function ribbon(): THREE.CanvasTexture {
  const t = canvasTex(64, 8, (g) => {
    const gr = g.createLinearGradient(0, 0, 64, 0);
    gr.addColorStop(0, '#000');
    gr.addColorStop(0.35, '#777');
    gr.addColorStop(0.5, '#fff');
    gr.addColorStop(0.65, '#777');
    gr.addColorStop(1, '#000');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 8);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export interface BaliMats {
  fur: THREE.MeshToonMaterial; // kurzes Fell (Gesicht, Hals, Fäuste), Vertex-Farben
  hair: THREE.MeshToonMaterial; // Locken-Strähnen, Vertex-Farben
  hairBase: THREE.MeshToonMaterial; // dunkler Grund unter den Locken
  suit: THREE.MeshToonMaterial; // Navy-Stoff
  leather: THREE.MeshToonMaterial;
  piping: THREE.MeshToonMaterial; // British Racing Green
  brass: THREE.MeshToonMaterial;
  steel: THREE.MeshToonMaterial;
  mesh: THREE.MeshToonMaterial; // Schuh-Obermaterial
  sole: THREE.MeshToonMaterial;
  rubber: THREE.MeshToonMaterial;
  bolt: THREE.MeshBasicMaterial; // leuchtendes Blitz-Symbol
  sclera: THREE.MeshPhongMaterial;
  iris: THREE.MeshBasicMaterial;
  cornea: THREE.MeshPhongMaterial;
  glint: THREE.MeshBasicMaterial;
  nose: THREE.MeshPhongMaterial;
  lip: THREE.MeshBasicMaterial;
  mouth: THREE.MeshBasicMaterial;
  teeth: THREE.MeshPhongMaterial;
  outline: THREE.MeshBasicMaterial;
  // Effekte
  arc: THREE.MeshBasicMaterial;
  arcCore: THREE.MeshBasicMaterial;
  trail: THREE.MeshBasicMaterial;
  spark: THREE.MeshBasicMaterial;
  flash: THREE.SpriteMaterial;
  halo: THREE.SpriteMaterial;
  dust: THREE.MeshBasicMaterial;
}

export function baliMaterials(): BaliMats {
  const rim = { rim: RIM.bali, rimStrength: 0.22, rimEdge: 0.7, soft: true };
  const toon = (p: THREE.MeshToonMaterialParameters): THREE.MeshToonMaterial => new THREE.MeshToonMaterial(p);
  const add = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false } as const;

  // Fell: matt, weicher Flaum-Schimmer am Rand, warme Schatten; leichtes Eigenlicht hält das Gesicht lesbar
  const fur = applyTriplanar(
    applyComic(toon({ color: 0xffffff, vertexColors: true, emissive: 0x2a1408, emissiveIntensity: 0.5 }), { ...rim, fuzz: 0xffd9a8, fuzzStrength: 0.24, shade: 0xd9a488 }),
    shortFurTexture(),
    5,
    0.003,
  );
  const hairTex = strands();
  hairTex.repeat.set(1, 1);
  const hair = applyComic(toon({ color: 0xffffff, vertexColors: true, map: hairTex, bumpMap: hairTex, bumpScale: 0.25 }), {
    ...rim,
    rimStrength: 0.14,
    spec: 0xffc890,
    specStrength: 0.16,
    gloss: 9,
    fuzz: 0xffb070,
    fuzzStrength: 0.2,
    shade: 0xc88a70,
  });
  const hairBase = applyComic(toon({ color: COL.hairDeep }), { soft: true, shade: 0xb08070 });

  // Navy-Stoff: sehr matt, feiner kühler Flaum am Rand, Fischgrät als Farbe + Relief
  const suit = applyTriplanar(
    applyComic(toon({ color: COL.navy, emissive: COL.navy, emissiveIntensity: 0.28 }), { ...rim, rimStrength: 0.34, rimEdge: 0.64, rim: 0xa9c2ee, fuzz: 0x7f98c8, fuzzStrength: 0.42, shade: 0xb4bce0 }),
    herringbone(),
    26,
    0.004,
  );
  // Sattelleder: seidenmatter, breiter Glanz
  const leather = applyTriplanar(
    applyComic(toon({ color: COL.leather, emissive: COL.leather, emissiveIntensity: 0.2 }), { ...rim, rimStrength: 0.22, spec: 0xffd9b0, specStrength: 0.26, gloss: 14, shade: 0xc9a08c }),
    leatherGrain(),
    16,
    0.004,
  );
  const piping = applyComic(toon({ color: COL.green, emissive: COL.green, emissiveIntensity: 0.3 }), { ...rim, rimStrength: 0.12, spec: 0xc8ffd8, specStrength: 0.2, gloss: 18 });
  const brass = applyComic(toon({ color: COL.brass }), { ...rim, spec: 0xfff0c0, specStrength: 0.6, gloss: 26, shade: 0xc89860 });
  const steel = applyComic(toon({ color: COL.steel }), { ...rim, spec: 0xffffff, specStrength: 0.7, gloss: 40, shade: 0xa0a8c8 });
  const mesh = applyTriplanar(applyComic(toon({ color: COL.navy, emissive: COL.navy, emissiveIntensity: 0.28 }), { ...rim, rimStrength: 0.3, rim: 0xa9c2ee, fuzz: 0x7f98c8, fuzzStrength: 0.3, shade: 0xb4bce0 }), meshWeave(), 150, 0.004);
  const sole = applyComic(toon({ color: COL.sole }), { soft: true, shade: 0xc8c0d0 });
  const rubber = applyComic(toon({ color: COL.rubber }), { soft: true, spec: 0xffffff, specStrength: 0.12, gloss: 12 });

  return {
    fur,
    hair,
    hairBase,
    suit,
    leather,
    piping,
    brass,
    steel,
    mesh,
    sole,
    rubber,
    bolt: new THREE.MeshBasicMaterial({ color: COL.bolt }),
    sclera: new THREE.MeshPhongMaterial({ color: 0xffffff, vertexColors: true, emissive: 0x554e48, specular: 0x222222, shininess: 20 }),
    iris: new THREE.MeshBasicMaterial({ color: 0xffffff, map: iris() }),
    cornea: new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, specular: 0xffffff, shininess: 140, depthWrite: false }),
    glint: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    nose: new THREE.MeshPhongMaterial({ color: 0x17100e, specular: 0xb8b0a8, shininess: 55 }),
    lip: new THREE.MeshBasicMaterial({ color: 0x2c160c }),
    mouth: new THREE.MeshBasicMaterial({ color: 0x3a1210 }),
    teeth: new THREE.MeshPhongMaterial({ color: 0xfff8ec, emissive: 0x58524a, specular: 0x666666, shininess: 50 }),
    outline: new THREE.MeshBasicMaterial({ color: 0x0c111c, side: THREE.BackSide }),
    arc: new THREE.MeshBasicMaterial({ color: 0xffc93c, opacity: 0.6, side: THREE.DoubleSide, ...add }),
    arcCore: new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, ...add }),
    trail: new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, map: ribbon(), side: THREE.DoubleSide, ...add }),
    spark: new THREE.MeshBasicMaterial({ color: 0xffe08a, side: THREE.DoubleSide, ...add }),
    flash: new THREE.SpriteMaterial({ color: 0xfff1c0, map: glowTexture(), opacity: 0, ...add }),
    halo: new THREE.SpriteMaterial({ color: 0xffc93c, map: glowTexture(), opacity: 0, ...add }),
    dust: new THREE.MeshBasicMaterial({ color: 0xcbb99a, transparent: true, opacity: 0.2, depthWrite: false }),
  };
}
