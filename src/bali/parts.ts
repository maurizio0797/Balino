// Sammelt die Einzelteile eines Knochens und verschmilzt sie je Material zu einem Netz (wenige Draw-Calls).
// Teile mit Kontur bekommen eine gemeinsame, entlang der Normalen aufgeblasene Rückseiten-Hülle.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _c = new THREE.Color();

function indexed(g: THREE.BufferGeometry): THREE.BufferGeometry {
  if (g.index) return g;
  const n = g.getAttribute('position').count;
  const idx = new Uint32Array(n);
  for (let i = 0; i < n; i++) idx[i] = i;
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

/** Einheitliche Vertex-Farbe setzen (für Materialien mit vertexColors). */
export function paint(g: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  _c.set(hex);
  const n = g.getAttribute('position').count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    a[i * 3] = _c.r;
    a[i * 3 + 1] = _c.g;
    a[i * 3 + 2] = _c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

/** Geometrie verschieben / drehen / skalieren (verändert sie und gibt sie zurück). */
export function place(g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx): THREE.BufferGeometry {
  _q.setFromEuler(_e.set(rx, ry, rz));
  g.applyMatrix4(_m.compose(new THREE.Vector3(x, y, z), _q, new THREE.Vector3(sx, sy, sz)));
  return g;
}

/**
 * Detail-Umschalter je Knochen: nah die feine Stufe, fern die sparsame. Anders als THREE.LOD zählt die
 * Bildgröße (Abstand × Brennweite): der Shop schaut von weit weg durch ein Tele und braucht die feine Stufe.
 */
class DetailSwitch extends THREE.LOD {
  override update(camera: THREE.Camera): void {
    const c = camera as THREE.PerspectiveCamera;
    const e = this.matrixWorld.elements;
    const m = camera.matrixWorld.elements;
    let d = Math.hypot(e[12] - m[12], e[13] - m[13], e[14] - m[14]);
    d *= c.isPerspectiveCamera ? Math.tan((c.fov * Math.PI) / 360) / 0.5774 : 9; // auf 60° Blickwinkel normiert
    const near = d < LOD_DIST;
    this.levels[0].object.visible = near;
    if (this.levels.length > 1) this.levels[1].object.visible = !near;
  }
}
const LOD_DIST = 4.1;

export class Parts {
  /** Stufe, in die gerade gebaut wird: -1 = immer sichtbar, 0 = fein (nah), 1 = sparsam (fern) */
  static level = -1;

  private readonly lists = new Map<THREE.Material, THREE.BufferGeometry[]>();
  private readonly hull: THREE.BufferGeometry[] = [];

  constructor(
    private readonly outlineMat: THREE.Material,
    private readonly ow: number,
  ) {}

  /** Teil (bereits im Knochen-Raum) hinzufügen. `outline`: Teil bekommt die dunkle Kontur. */
  add(g: THREE.BufferGeometry, mat: THREE.Material, outline = false): this {
    indexed(g);
    let list = this.lists.get(mat);
    if (!list) {
      list = [];
      this.lists.set(mat, list);
    }
    list.push(g);
    if (outline) {
      const h = new THREE.BufferGeometry();
      const p = g.getAttribute('position');
      const n = g.getAttribute('normal');
      const a = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        a[i * 3] = p.getX(i) + n.getX(i) * this.ow;
        a[i * 3 + 1] = p.getY(i) + n.getY(i) * this.ow;
        a[i * 3 + 2] = p.getZ(i) + n.getZ(i) * this.ow;
      }
      h.setAttribute('position', new THREE.BufferAttribute(a, 3));
      h.setIndex(g.index);
      this.hull.push(h);
    }
    return this;
  }

  /** Alles verschmelzen und an `parent` hängen. Liefert die Zahl der Dreiecke. */
  build(parent0: THREE.Object3D): number {
    let tris = 0;
    let parent = parent0;
    if (Parts.level >= 0) {
      let sw = parent0.userData.detail as DetailSwitch | undefined;
      if (!sw) {
        sw = new DetailSwitch();
        parent0.userData.detail = sw;
        parent0.add(sw);
      }
      if (!sw.levels[Parts.level]) sw.addLevel(new THREE.Group(), Parts.level);
      parent = sw.levels[Parts.level].object;
    }
    this.lists.forEach((list, mat) => {
      // gemeinsame Attribute: was nicht jedes Teil hat, fliegt raus (UV, Farbe)
      const vc = (mat as THREE.MeshToonMaterial).vertexColors === true;
      for (const g of list) {
        if (vc && !g.getAttribute('color')) paint(g, 0xffffff);
        if (!vc && g.getAttribute('color')) g.deleteAttribute('color');
      }
      const uvAll = list.every((g) => g.getAttribute('uv'));
      for (const g of list) {
        if (!uvAll && g.getAttribute('uv')) g.deleteAttribute('uv');
        for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'uv' && name !== 'color') g.deleteAttribute(name);
      }
      const geo = mergeGeometries(list);
      if (!geo) throw new Error('bali: Merge fehlgeschlagen');
      for (const g of list) g.dispose();
      tris += (geo.index as THREE.BufferAttribute).count / 3;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = mat.transparent ? 1 : 0;
      parent.add(mesh);
    });
    if (this.hull.length) {
      const geo = mergeGeometries(this.hull);
      if (!geo) throw new Error('bali: Outline-Merge fehlgeschlagen');
      for (const g of this.hull) g.dispose();
      const mesh = new THREE.Mesh(geo, this.outlineMat);
      parent.add(mesh);
    }
    this.lists.clear();
    this.hull.length = 0;
    return tris;
  }
}
