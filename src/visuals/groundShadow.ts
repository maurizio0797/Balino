// Boden-Schatten ohne Tiefen-Texturen (für Geräte, deren Treiber bei Shadow-Maps abstürzen):
// Alle Schattenwerfer werden aus Sonnen-Sicht als weiße Silhouette in eine normale Farb-Textur gemalt.
// Die Fahrbahn liegt unter allen Werfern -> kein Tiefen-Vergleich nötig, die Silhouette IST der Schatten.
import * as THREE from 'three';
import { GROUND_SHADOW } from './comicMaterial';

const LAYER = 1;
const SIZE = 1024;

export interface GroundShadow {
  update(): void;
}

export function createGroundShadow(renderer: THREE.WebGLRenderer, scene: THREE.Scene, sun: THREE.DirectionalLight): GroundShadow {
  const rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false });
  // gleiche Fläche wie die frühere Schatten-Kamera: quer ±9.5 m, längs ±29 m um das Sonnen-Ziel
  const cam = new THREE.OrthographicCamera(-9.5, 9.5, 29, -29, 8, 60);
  cam.up.set(0, 0, -1);
  cam.layers.set(LAYER);
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

  // Werfer: feste Toon-Teile der Figuren (castShadow) + die instanzierten Hindernisse
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const mm = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshToonMaterial;
    const inst = (m as unknown as THREE.InstancedMesh).isInstancedMesh === true;
    if (m.castShadow || (inst && mm.isMeshToonMaterial && !mm.transparent)) m.layers.enable(LAYER);
  });

  GROUND_SHADOW.uGsMap.value = rt.texture;
  GROUND_SHADOW.uGsStrength.value = 1;

  return {
    update() {
      cam.position.copy(sun.position);
      cam.lookAt(sun.target.position);
      cam.updateMatrixWorld();
      GROUND_SHADOW.uGsMatrix.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).premultiply(bias);
      const prev = scene.overrideMaterial;
      scene.overrideMaterial = mat;
      renderer.setRenderTarget(rt);
      renderer.render(scene, cam);
      renderer.setRenderTarget(null);
      scene.overrideMaterial = prev;
    },
  };
}
