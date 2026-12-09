// Prozedurale Canvas-Texturen (Visual-1). Jede Textur entsteht genau einmal (Cache);
// `initTextures()` erzeugt alle beim Start, damit im Spiel nichts nachlädt.
import * as THREE from 'three';

let aniso = 4;
const cache = new Map<string, THREE.Texture>();

// Deterministischer Zufall: Texturen sehen bei jedem Start gleich aus
let seed = 7;
const rnd = (): number => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
const rr = (a: number, b: number): number => a + (b - a) * rnd();

function make(key: string, w: number, h: number, color: boolean, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture {
  const hit = cache.get(key);
  if (hit) return hit as THREE.CanvasTexture;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  seed = 7 + key.length * 131 + key.charCodeAt(0);
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  cache.set(key, t);
  return t;
}

/** Feines Rauschen über die ganze Fläche (± amp Helligkeit). */
function grain(g: CanvasRenderingContext2D, w: number, h: number, amp: number): void {
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * 2 * amp;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  g.putImageData(img, 0, 0);
}

/**
 * Asphalt: u = Fahrbahnbreite (0..1), v = Laufrichtung (kachelbar).
 * `laneU` = u-Positionen der Spur-Übergänge.
 */
export function asphaltTexture(laneU: readonly number[] = [0.351, 0.649]): THREE.CanvasTexture {
  return make('asphalt', 512, 512, true, (g, w, h) => {
    g.fillStyle = '#3C4853';
    g.fillRect(0, 0, w, h);
    // Fahrspuren: Mitte minimal heller, Reifenspuren minimal dunkler
    const lanes = [0, ...laneU, 1];
    for (let i = 0; i < lanes.length - 1; i++) {
      const x0 = lanes[i] * w;
      const x1 = lanes[i + 1] * w;
      const gr = g.createLinearGradient(x0, 0, x1, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0.10)');
      gr.addColorStop(0.28, 'rgba(0,0,0,0.05)');
      gr.addColorStop(0.5, 'rgba(120,140,180,0.07)');
      gr.addColorStop(0.72, 'rgba(0,0,0,0.05)');
      gr.addColorStop(1, 'rgba(0,0,0,0.10)');
      g.fillStyle = gr;
      g.fillRect(x0, 0, x1 - x0, h);
    }
    grain(g, w, h, 6);
    // Grobe Körnung: wenige helle und dunkle Sprenkel (ruhig, glitzert nicht in Bewegung)
    for (let i = 0; i < 900; i++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(170,180,195,0.07)' : 'rgba(12,16,22,0.10)';
      const s = rr(1, 2.6);
      g.fillRect(rnd() * w, rnd() * h, s, s);
    }
    // Längs-Speed-Streifen (in v kachelbar: doppelt gezeichnet)
    for (let i = 0; i < 46; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const len = rr(0.25, 0.7) * h;
      const lw = rr(1, 2.4);
      const gr = g.createLinearGradient(0, y, 0, y + len);
      const a = rr(0.04, 0.1);
      const col = rnd() < 0.7 ? '170,190,230' : '10,12,22';
      gr.addColorStop(0, `rgba(${col},0)`);
      gr.addColorStop(0.5, `rgba(${col},${a})`);
      gr.addColorStop(1, `rgba(${col},0)`);
      for (const oy of [0, -h]) {
        g.save();
        g.translate(0, oy);
        g.fillStyle = gr;
        g.fillRect(x, y, lw, len);
        g.restore();
      }
    }
    // Spur-Übergänge: feine dunkle Fuge mit hellem Rand
    for (const u of laneU) {
      g.fillStyle = 'rgba(8,10,18,0.35)';
      g.fillRect(u * w - 1.5, 0, 3, h);
      g.fillStyle = 'rgba(160,175,210,0.10)';
      g.fillRect(u * w + 1.5, 0, 1.5, h);
    }
  });
}

/** Solarpunk-Fassade: Creme-/Sandgold-Platten, bläuliche Fensterreihen, Fugen, warme Innenlichter. Kachel = 4 Fenster × 4 Etagen. */
export function facadeTexture(): THREE.CanvasTexture {
  return make('facade', 512, 512, true, (g, w, h) => {
    g.fillStyle = '#F4ECDA';
    g.fillRect(0, 0, w, h);
    const cols = 4;
    const rows = 4;
    const cw = w / cols;
    const ch = h / rows;
    for (let r = 0; r < rows; r++) {
      // Brüstungsband in Sandgold
      g.fillStyle = r % 2 ? '#E9D3A2' : '#EFDDB6';
      g.fillRect(0, r * ch + ch * 0.78, w, ch * 0.22);
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.fillRect(0, r * ch + ch * 0.78, w, 3);
      g.fillStyle = 'rgba(120,90,40,0.28)';
      g.fillRect(0, (r + 1) * ch - 3, w, 3);
      for (let c = 0; c < cols; c++) {
        // Fenster schmaler als das Feld: zwischen den Fenstern bleibt eine ruhige, zusammenhängende Wandfläche
        const ww = cw * 0.6;
        const wh = ch * 0.56;
        const x = c * cw + (cw - ww) / 2;
        const y = r * ch + ch * 0.13;
        const warm = rnd() < 0.18;
        // Laibung: das Fenster sitzt zurückgesetzt in der Wand (dunkle Kante oben/links, helle unten/rechts)
        const f = 7;
        g.fillStyle = '#B49E76';
        g.fillRect(x - f, y - f, ww + 2 * f, wh + 2 * f);
        g.fillStyle = 'rgba(70,50,25,0.45)';
        g.fillRect(x - f, y - f, ww + 2 * f, f * 0.6);
        g.fillRect(x - f, y - f, f * 0.6, wh + 2 * f);
        g.fillStyle = 'rgba(255,250,235,0.7)';
        g.fillRect(x - f, y + wh + f * 0.4, ww + 2 * f, f * 0.6);
        g.fillRect(x + ww + f * 0.4, y - f, f * 0.6, wh + 2 * f);
        const gr = g.createLinearGradient(x, y, x, y + wh);
        if (warm) {
          gr.addColorStop(0, '#FFE9B0');
          gr.addColorStop(1, '#F2B266');
        } else {
          // ruhiges Türkis statt kräftigem Blau
          gr.addColorStop(0, '#C9ECE8');
          gr.addColorStop(0.5, '#6FC4C1');
          gr.addColorStop(1, '#3F8E94');
        }
        g.fillStyle = gr;
        g.fillRect(x, y, ww, wh);
        g.save();
        g.beginPath();
        g.rect(x, y, ww, wh);
        g.clip();
        // ein einzelner, zurückhaltender Glanzstreifen
        g.fillStyle = warm ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.28)';
        g.beginPath();
        g.moveTo(x + ww * 0.2, y);
        g.lineTo(x + ww * 0.5, y);
        g.lineTo(x + ww * 0.1, y + wh);
        g.lineTo(x - ww * 0.2, y + wh);
        g.fill();
        // Schlagschatten der Laibung auf dem Glas (oben und links) -> Tiefe
        g.fillStyle = 'rgba(20,45,55,0.38)';
        g.fillRect(x, y, ww, wh * 0.12);
        g.fillRect(x, y, ww * 0.09, wh);
        g.restore();
        // Sprosse
        g.fillStyle = '#B49E76';
        g.fillRect(x + ww / 2 - 1.5, y, 3, wh);
        // Fensterbank mit Schatten darunter
        g.fillStyle = '#FBF4E2';
        g.fillRect(x - f - 3, y + wh + f, ww + 2 * f + 6, 5);
        g.fillStyle = 'rgba(90,65,30,0.3)';
        g.fillRect(x - f - 1, y + wh + f + 5, ww + 2 * f + 2, 4);
      }
    }
    // Plattenfugen
    g.fillStyle = 'rgba(110,85,45,0.30)';
    for (let c = 0; c <= cols; c++) g.fillRect(c * cw - 1, 0, 2, h);
    grain(g, w, h, 4);
  });
}

/**
 * Pudel-Locken: jede Locke ist eine kleine Spirale aus dunkler Furche und hellem Grat.
 * `tone` liefert je Locke [Furche, Grat]; gleiche Saat -> Farb- und Bump-Karte decken sich.
 */
function ringlets(g: CanvasRenderingContext2D, w: number, h: number, groove: string, ridge: string, tip: string): void {
  seed = 4242;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const spiral = (cx: number, cy: number, R: number, a0: number, turn: number, dir: number, off: number): void => {
    g.beginPath();
    for (let k = 0; k <= 14; k++) {
      const u = k / 14;
      // gekräuselte kurze Strähne statt Spirale: läuft in Richtung a0 und schlängelt quer dazu
      const l = (u - 0.5) * R * 2.6;
      const s = Math.sin(u * turn * 1.5) * R * 0.34 * dir;
      const x = cx + Math.cos(a0) * l - Math.sin(a0) * s + off;
      const y = cy + Math.sin(a0) * l + Math.cos(a0) * s + off;
      if (k === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  };
  for (let i = 0; i < 1300; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const R = rr(6.5, 12);
    const a0 = rnd() * Math.PI * 2;
    const turn = rr(3.6, 5.4);
    const dir = rnd() < 0.5 ? -1 : 1;
    const hi = rnd() < 0.3;
    // an den Rändern gespiegelt zeichnen -> kachelbar
    for (const ox of [0, -w, w]) {
      for (const oy of [0, -h, h]) {
        if ((ox && (x + ox < -R - 4 || x + ox > w + R + 4)) || (oy && (y + oy < -R - 4 || y + oy > h + R + 4))) continue;
        g.strokeStyle = groove;
        g.lineWidth = R * 0.5;
        spiral(x + ox, y + oy, R, a0, turn, dir, 1.2);
        g.strokeStyle = hi ? tip : ridge;
        g.lineWidth = R * 0.26;
        spiral(x + ox, y + oy, R, a0, turn, dir, -0.6);
      }
    }
  }
}

/** Auge: Iris mit feinen Fasern (unten heller), dunkler Rand, große Pupille. Mitte der Textur = Blickachse. */
export function irisTexture(): THREE.CanvasTexture {
  return make('iris', 128, 128, true, (g, w, h) => {
    const c = w / 2;
    g.fillStyle = '#140904';
    g.fillRect(0, 0, w, h);
    // Iris: oben dunkel (Lidschatten), unten bernsteinfarben
    const gr = g.createLinearGradient(0, c - 56, 0, c + 56);
    gr.addColorStop(0, '#3a1c08');
    gr.addColorStop(0.55, '#7a4416');
    gr.addColorStop(1, '#c07a2a');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(c, c, 56, 0, Math.PI * 2);
    g.fill();
    // Fasern
    for (let i = 0; i < 150; i++) {
      const a = rnd() * Math.PI * 2;
      const r0 = rr(22, 30);
      const r1 = rr(40, 55);
      g.strokeStyle = i % 3 === 0 ? 'rgba(255,200,120,0.4)' : 'rgba(40,16,4,0.4)';
      g.lineWidth = rr(0.6, 1.6);
      g.beginPath();
      g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
      g.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
      g.stroke();
    }
    // dunkler Irisrand
    g.strokeStyle = 'rgba(20,8,2,0.9)';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(c, c, 56, 0, Math.PI * 2);
    g.stroke();
    // Pupille mit weichem Rand
    const pg = g.createRadialGradient(c, c, 22, c, c, 29);
    pg.addColorStop(0, '#050202');
    pg.addColorStop(1, 'rgba(5,2,2,0)');
    g.fillStyle = pg;
    g.beginPath();
    g.arc(c, c, 29, 0, Math.PI * 2);
    g.fill();
  });
}

/** Fellbüschel: unten (Ansatz) dunkel, zur Spitze hell, mit feinen Längssträhnen. Zum Multiplizieren. */
export function tuftTexture(): THREE.CanvasTexture {
  return make('tuft', 64, 64, true, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#fffaf0');
    gr.addColorStop(0.45, '#f0dcc4');
    gr.addColorStop(1, '#a06c44');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 22; i++) {
      const x = rnd() * w;
      g.fillStyle = i % 2 ? 'rgba(120,76,44,0.4)' : 'rgba(255,255,255,0.6)';
      for (const ox of [0, -w, w]) g.fillRect(x + ox, 0, rr(1, 2.4), h);
    }
  });
}

/** Energie-Schlieren für den Boost-Kegel: helle Streifen auf Schwarz (additiv), in v kachelbar. */
export function streakTexture(): THREE.CanvasTexture {
  return make('streak', 128, 256, true, (g, w, h) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const l = rr(50, 150);
      const wd = rr(1.2, 4.5);
      for (const oy of [0, -h, h]) {
        const gr = g.createLinearGradient(0, y + oy, 0, y + oy + l);
        gr.addColorStop(0, 'rgba(255,255,255,0)');
        gr.addColorStop(0.25, `rgba(255,255,255,${rr(0.35, 1).toFixed(2)})`);
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr;
        for (const ox of [0, -w, w]) g.fillRect(x + ox, y + oy, wd, l);
      }
    }
  });
}

/** Nasenleder: feine Noppen als Höhenkarte. */
export function noseTexture(): THREE.CanvasTexture {
  return make('nose', 128, 128, false, (g, w, h) => {
    g.fillStyle = '#6a6a6a';
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 16; j++) {
      for (let i = 0; i < 16; i++) {
        const x = i * 8 + (j & 1 ? 4 : 0) + rr(-1, 1);
        const y = j * 8 + rr(-1, 1);
        const gr = g.createRadialGradient(x, y, 0, x, y, 4.2);
        gr.addColorStop(0, 'rgba(235,235,235,0.95)');
        gr.addColorStop(1, 'rgba(235,235,235,0)');
        g.fillStyle = gr;
        for (const ox of [0, -w, w]) g.fillRect(x + ox - 5, y - 5, 10, 10);
      }
    }
  });
}

/**
 * Haar-Karte: sehr viele feine Einzelhaare laufen vom Ansatz (u = 1) zur Spitze (u = 0). Jedes Haar hat seinen eigenen
 * Ton, dazwischen liegen dunkle Lücken -> eine Strähne liest sich als Bündel feiner Haare. Ansatz dunkel, Spitze golden.
 * Helle Multiplikations-Karte: der Farbton kommt je Locke aus der Vertex-Farbe.
 */
export function hairCardTexture(): THREE.CanvasTexture {
  return make('hairCard', 256, 256, true, (g, w, h) => {
    g.fillStyle = '#D9BC9C';
    g.fillRect(0, 0, w, h);
    g.lineCap = 'butt';
    const hair = (y0: number, lw: number, style: string, amp: number, ph: number, fr: number): void => {
      g.strokeStyle = style;
      g.lineWidth = lw;
      for (const oy of [0, -h, h]) {
        if (oy && (y0 + oy < -6 || y0 + oy > h + 6)) continue;
        g.beginPath();
        for (let x = -8; x <= w + 8; x += 16) {
          const y = y0 + oy + Math.sin(x * fr + ph) * amp;
          if (x === -8) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.stroke();
      }
    };
    // Haarbündel: breite, weiche Bahnen -> bleiben auch aus der Ferne als Strähnen lesbar
    for (let i = 0; i < 70; i++) {
      const v = Math.round(255 * rr(0.78, 1.0));
      hair(rnd() * h, rr(4, 9), `rgba(${v},${Math.round(v * 0.9)},${Math.round(v * 0.76)},${rr(0.35, 0.7).toFixed(2)})`, rr(1, 3), rnd() * 6.28, rr(0.012, 0.03));
    }
    // Einzelhaare: dicht an dicht, jedes etwas heller oder dunkler
    for (let i = 0; i < 500; i++) {
      const l = rr(0.7, 1.0);
      const v = Math.round(255 * l);
      const warm = rr(0.82, 0.95);
      hair(rnd() * h, rr(0.7, 1.7), `rgba(${v},${Math.round(v * warm)},${Math.round(v * warm * warm * 0.92)},${rr(0.3, 0.75).toFixed(2)})`, rr(0.5, 2.2), rnd() * 6.28, rr(0.012, 0.035));
    }
    // dunkle Lücken zwischen Haarbündeln und einzelne Glanzhaare
    for (let i = 0; i < 22; i++) hair(rnd() * h, rr(1.5, 3), 'rgba(96,58,34,0.32)', rr(1, 3), rnd() * 6.28, rr(0.012, 0.03));
    for (let i = 0; i < 40; i++) hair(rnd() * h, rr(0.7, 1.3), 'rgba(255,250,236,0.85)', rr(0.5, 2), rnd() * 6.28, rr(0.012, 0.035));
    // Verlauf: Ansatz (rechts, u = 1) dunkel, Mitte satt, Spitze (links) hell
    g.globalCompositeOperation = 'multiply';
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#FFFFFF');
    gr.addColorStop(0.35, '#F6E6D4');
    gr.addColorStop(0.72, '#C9A07C');
    gr.addColorStop(1, '#8E6240');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
  });
}

/** Kurzes Gesichtsfell: viele feine, kurze Striche (meist nach unten gekämmt). */
function shortHair(g: CanvasRenderingContext2D, w: number, h: number, dark: string, light: string): void {
  seed = 5151;
  g.lineCap = 'round';
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const a = Math.PI / 2 + rr(-0.55, 0.55);
    const l = rr(5, 11);
    g.strokeStyle = i % 3 === 0 ? light : dark;
    g.lineWidth = rr(0.8, 1.6);
    for (const ox of [0, -w, w]) {
      for (const oy of [0, -h, h]) {
        if ((ox && (x + ox < -12 || x + ox > w + 12)) || (oy && (y + oy < -12 || y + oy > h + 12))) continue;
        g.beginPath();
        g.moveTo(x + ox, y + oy);
        g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l);
        g.stroke();
      }
    }
  }
}

export function shortFurTexture(): THREE.CanvasTexture {
  return make('shortFur', 256, 256, true, (g, w, h) => {
    g.fillStyle = '#F3E8DA';
    g.fillRect(0, 0, w, h);
    shortHair(g, w, h, 'rgba(150,104,74,0.34)', 'rgba(255,252,244,0.8)');
  });
}

export function shortFurBumpTexture(): THREE.CanvasTexture {
  return make('shortFurBump', 256, 256, false, (g, w, h) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, w, h);
    shortHair(g, w, h, 'rgba(30,30,30,0.7)', 'rgba(240,240,240,0.8)');
  });
}

/**
 * Fell: Locken-Karte zum Multiplizieren. Die Apricot-, Karamell- und Goldtöne kommen je Büschel
 * aus den Vertex-Farben; die Karte legt nur Furchen und helle Grate darüber.
 */
export function furTexture(): THREE.CanvasTexture {
  return make('fur', 512, 512, true, (g, w, h) => {
    g.fillStyle = '#F0E3D4';
    g.fillRect(0, 0, w, h);
    // ruhig gehalten: die Lockenform kommt aus der Geometrie, die Karte deutet nur feine Kräusel an
    ringlets(g, w, h, 'rgba(150,104,74,0.2)', 'rgba(255,246,232,0.3)', 'rgba(255,255,255,0.22)');
  });
}

/** Fell: passende Bump-Karte (hell = erhaben). */
export function furBumpTexture(): THREE.CanvasTexture {
  return make('furBump', 512, 512, false, (g, w, h) => {
    g.fillStyle = '#707070';
    g.fillRect(0, 0, w, h);
    ringlets(g, w, h, 'rgba(30,30,30,0.8)', 'rgba(235,235,235,0.9)', 'rgba(255,255,255,1)');
  });
}

/** Rüstung: mattschwarzes Metall, Panel-Linien, stahlgraue Kanten-Highlights. */
export function armorTexture(): THREE.CanvasTexture {
  return make('armor', 256, 256, true, (g, w, h) => {
    g.fillStyle = '#161922';
    g.fillRect(0, 0, w, h);
    grain(g, w, h, 5);
    // gebürstetes Metall: feine waagrechte Striche
    for (let i = 0; i < 260; i++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(46,53,71,0.30)' : 'rgba(0,0,0,0.25)';
      g.fillRect(rnd() * w, rnd() * h, rr(12, 60), 1);
    }
    const line = (x0: number, y0: number, x1: number, y1: number): void => {
      g.strokeStyle = '#07080c';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
      g.strokeStyle = '#2E3547';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(x0 + 2, y0 + 2);
      g.lineTo(x1 + 2, y1 + 2);
      g.stroke();
    };
    // Panel-Raster mit abgeschrägten Ecken (kachelbar: Linien laufen über den Rand)
    line(0, 64, w, 64);
    line(0, 192, w, 192);
    line(128, 0, 128, 64);
    line(64, 64, 64, 192);
    line(192, 64, 192, 192);
    line(128, 192, 128, h);
    line(64, 128, 96, 96);
    line(192, 128, 160, 160);
    // Nieten
    for (const [x, y] of [[20, 20], [236, 20], [20, 236], [236, 236], [128, 128]] as const) {
      g.fillStyle = '#2E3547';
      g.beginPath();
      g.arc(x, y, 3.2, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#5b667f';
      g.beginPath();
      g.arc(x - 1, y - 1, 1.2, 0, Math.PI * 2);
      g.fill();
    }
  });
}

/** Radialer Soft-Glow (weiß -> transparent) für AdditiveBlending: Auren, Scheinwerfer, Augen, Energie-Spuren. */
/** Anzug-Stoff: feines Waben-Gewebe mit Nähten (hell, wird mit der Anzugfarbe multipliziert). */
export function suitTexture(): THREE.CanvasTexture {
  return make('suit', 256, 256, true, (g, w, h) => {
    g.fillStyle = '#f4f1ee';
    g.fillRect(0, 0, w, h);
    grain(g, w, h, 4);
    // Waben (kachelbar: 8 x 8 Zellen)
    const R = 16;
    const dx = 32;
    const dy = 32;
    for (let j = -1; j <= 8; j++) {
      for (let i = -1; i <= 8; i++) {
        const cx = i * dx + (j & 1 ? dx / 2 : 0);
        const cy = j * dy;
        g.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
          const x = cx + Math.cos(a) * R * 1.12;
          const y = cy + Math.sin(a) * R * 1.12;
          if (k) g.lineTo(x, y);
          else g.moveTo(x, y);
        }
        g.closePath();
        g.fillStyle = (i + j) % 3 === 0 ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.03)';
        g.fill();
        g.strokeStyle = 'rgba(40,10,10,0.17)';
        g.lineWidth = 1.4;
        g.stroke();
      }
    }
    // Nähte: dunkle Linie + helle Steppstiche
    for (const y of [64, 192]) {
      g.fillStyle = 'rgba(30,8,8,0.42)';
      g.fillRect(0, y - 2.5, w, 5);
      g.fillStyle = 'rgba(255,255,255,0.8)';
      for (let x = 4; x < w; x += 16) g.fillRect(x, y - 0.8, 8, 1.6);
    }
  });
}

export function glowTexture(): THREE.CanvasTexture {
  const t = make('glow', 128, 128, true, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.18, 'rgba(255,255,255,0.75)');
    gr.addColorStop(0.45, 'rgba(255,255,255,0.22)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/**
 * Cape-Leuchtmuster (emissiveMap): Pfoten-Emblem + zwei Blitz-Linien auf Schwarz.
 * u = quer, Canvas oben = Ansatz am Hals, unten = Saum.
 */
export function capeTexture(): THREE.CanvasTexture {
  const t = make('cape', 256, 256, true, (g, w, h) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff';
    g.strokeStyle = '#fff';
    g.lineJoin = 'miter';
    // Blitz-Linien links/rechts, laufen zum Saum
    for (const s of [-1, 1]) {
      const x = w / 2 + s * w * 0.3;
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(x - s * 26, h * 0.06);
      g.lineTo(x + s * 4, h * 0.3);
      g.lineTo(x - s * 16, h * 0.36);
      g.lineTo(x + s * 10, h * 0.62);
      g.lineTo(x - s * 8, h * 0.66);
      g.lineTo(x + s * 14, h * 0.95);
      g.stroke();
    }
    // Pfote: Ballen + 4 Zehen
    const cx = w / 2;
    const cy = h * 0.4;
    g.beginPath();
    g.ellipse(cx, cy + 14, 30, 24, 0, 0, Math.PI * 2);
    g.fill();
    for (let k = 0; k < 4; k++) {
      const a = -0.95 + k * 0.63;
      g.beginPath();
      g.ellipse(cx + Math.sin(a) * 40, cy - Math.cos(a) * 34 + 2, 11, 14, a * 0.5, 0, Math.PI * 2);
      g.fill();
    }
    // Blitz im Ballen (ausgespart)
    g.fillStyle = '#000';
    g.beginPath();
    g.moveTo(cx + 8, cy - 4);
    g.lineTo(cx - 12, cy + 16);
    g.lineTo(cx - 1, cy + 16);
    g.lineTo(cx - 8, cy + 32);
    g.lineTo(cx + 12, cy + 10);
    g.lineTo(cx + 1, cy + 10);
    g.closePath();
    g.fill();
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/**
 * Balis Cape: `body` = Stoff (hell, weiche Längsfalten; Saum und Kanten ausgespart),
 * `hem` = Leuchtmaske für den Goldsaum. Canvas oben = Ansatz am Kragen, unten = Saum.
 */
export function capeClothTexture(kind: 'body' | 'hem'): THREE.CanvasTexture {
  const t = make('capeCloth-' + kind, 128, 128, kind === 'body', (g, w, h) => {
    const hem = h * 0.1;
    const edge = w * 0.045;
    if (kind === 'body') {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#d9d2d2');
      gr.addColorStop(1, '#ffffff');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      // weiche Längsfalten
      for (let k = 0; k < 4; k++) {
        const x = w * (0.2 + k * 0.2);
        const f = g.createLinearGradient(x - 9, 0, x + 9, 0);
        f.addColorStop(0, 'rgba(0,0,0,0)');
        f.addColorStop(0.5, 'rgba(0,0,0,0.14)');
        f.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = f;
        g.fillRect(x - 9, h * 0.08, 18, h);
      }
      g.fillStyle = '#000';
    } else {
      g.fillStyle = '#000';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff';
    }
    g.fillRect(0, h - hem, w, hem);
    g.fillRect(0, 0, edge, h);
    g.fillRect(w - edge, 0, edge, h);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** Weicher Kontakt-Schatten: 'round' unter Figuren, 'box' unter langen Hindernissen (Zug). */
export function shadowTexture(kind: 'round' | 'box'): THREE.CanvasTexture {
  const t = make('shadow-' + kind, 64, 64, false, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    if (kind === 'round') {
      const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.45, 'rgba(255,255,255,0.78)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    } else {
      // weiche Kanten ringsum, Mitte voll (gestapelte Rechtecke, kein Canvas-Filter nötig)
      g.fillStyle = 'rgba(255,255,255,0.14)';
      for (let i = 0; i < 12; i++) {
        const m = 2 + i * 1.6;
        g.fillRect(m, m, w - 2 * m, h - 2 * m);
      }
    }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** Lack-Rüstung: sehr feine Schlieren und einzelne Kratzer (hell = Multiplikation/erhaben). */
export function plateTexture(): THREE.CanvasTexture {
  return make('plate', 256, 256, true, (g, w, h) => {
    g.fillStyle = '#f2f0ee';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 220; i++) {
      g.strokeStyle = i % 3 ? 'rgba(255,255,255,0.35)' : 'rgba(120,110,110,0.22)';
      g.lineWidth = rr(0.6, 1.6);
      const y = rnd() * h;
      const x = rnd() * w;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + rr(20, 90), y + rr(-3, 3));
      g.stroke();
    }
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = 'rgba(90,80,80,0.3)';
      g.lineWidth = 0.8;
      const x = rnd() * w;
      const y = rnd() * h;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + rr(-14, 14), y + rr(-14, 14));
      g.stroke();
    }
    grain(g, w, h, 3);
  });
}

/** Alle Texturen einmalig beim Start erzeugen. */
export function initTextures(maxAnisotropy: number): void {
  aniso = Math.max(1, Math.min(8, maxAnisotropy));
  asphaltTexture();
  facadeTexture();
  furTexture();
  furBumpTexture();
  hairCardTexture();
  irisTexture();
  noseTexture();
  streakTexture();
  tuftTexture();
  shortFurTexture();
  shortFurBumpTexture();
  plateTexture();
  armorTexture();
  suitTexture();
  glowTexture();
  shadowTexture('round');
  shadowTexture('box');
}
