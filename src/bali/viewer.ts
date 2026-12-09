// Figuren-Vorschau (nur Entwicklung, nicht Teil des Spiels): Bali allein vor neutralem Grund,
// gleiche Lichter wie im Spiel. Steuerung über `window.__v` (Kamera, Zustand, Zeit) – z. B. für Bildvergleiche.
import * as THREE from 'three';
import type { RigState } from '../config';
import type { SuitId } from '../save';
import { toonify } from '../rigs';
import { initTextures } from '../visuals/textures';
import { buildBali } from './index';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
initTextures(renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd9d9dc);
scene.add(new THREE.HemisphereLight(0x87e0ff, 0xffe2b8, 1.45));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.3);
sun.position.set(5, 10, -3);
scene.add(sun);
const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xc9c9cd }));
floor.position.y = -0.002;
scene.add(floor);

const world = new THREE.Group(); // „Welt": Partikel und Schweife hängen sich an die Eltern des Rigs
scene.add(world);
const bali = buildBali();
world.add(bali.root);
toonify(scene);

const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.05, 50);
const cam = { yaw: 0.5, pitch: 0.08, dist: 4.2, y: 0.62 };
let state: RigState = 'ready';
let speed = 0;
let auto = true;

function render(): void {
  // Bali blickt nach -z; yaw 0 = von vorn
  camera.position.set(Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist, cam.y + Math.sin(cam.pitch) * cam.dist, -Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist);
  camera.lookAt(0, cam.y, 0);
  renderer.render(scene, camera);
}

const api = {
  cam(yaw: number, pitch = 0.08, dist = 4.2, y = 0.62, fov = 30): void {
    Object.assign(cam, { yaw, pitch, dist, y });
    camera.fov = fov;
    camera.updateProjectionMatrix();
  },
  state(s: RigState, sp = 0): void {
    state = s;
    speed = sp;
  },
  suit: (id: SuitId) => bali.setSuit(id),
  /** n Schritte à dt rechnen und ein Bild zeichnen (auto aus) */
  step(n: number, dt = 1 / 60): void {
    auto = false;
    for (let i = 0; i < n; i++) bali.update(dt, state, speed);
    render();
  },
  size(w: number, h: number): void {
    renderer.setPixelRatio(1);
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  },
  root: bali.root,
  info: () => renderer.info.render,
};
(window as unknown as { __v: typeof api }).__v = api;

let last = performance.now();
function loop(now: number): void {
  requestAnimationFrame(loop);
  if (!auto) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  bali.update(dt, state, speed);
  cam.yaw += dt * 0.4;
  render();
}
requestAnimationFrame(loop);
addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});
