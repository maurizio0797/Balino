// Himmels-Dom (Visual-1): Shader-Verlauf Zenit -> Türkis -> warmes Horizontlicht, folgt der Kamera.
import * as THREE from 'three';

export interface Sky {
  mesh: THREE.Mesh;
  top: THREE.Color;
  mid: THREE.Color;
  horizon: THREE.Color;
}

export function createSky(): Sky {
  const top = new THREE.Color(0x1273de);
  const mid = new THREE.Color(0x58d3e8);
  const horizon = new THREE.Color(0xfdeccb);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: top },
      uMid: { value: mid },
      uHor: { value: horizon },
      uGlowDir: { value: new THREE.Vector3(0.22, 0.1, -1).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        // nur die Kamera-Drehung: der Dom bleibt immer um die Kamera, Tiefe = ganz hinten
        vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHor;
      uniform vec3 uGlowDir;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        vec3 c = mix(uHor, uMid, smoothstep(-0.02, 0.11, d.y));
        c = mix(c, uTop, smoothstep(0.08, 0.44, d.y));
        // warmes Gegenlicht tief am Horizont in Laufrichtung
        float s = max(dot(d, uGlowDir), 0.0);
        c += uHor * (pow(s, 48.0) * 0.35 + pow(s, 7.0) * 0.10);
        // schwächeres Gegenstück hinter dem Menü-Bild (Blick nach +z): rahmt den Bösewicht ein
        float s2 = max(dot(d, vec3(-uGlowDir.x, uGlowDir.y, -uGlowDir.z)), 0.0);
        c += uHor * (pow(s2, 30.0) * 0.22 + pow(s2, 6.0) * 0.08);
        // Sonnen-/Mondscheibe knapp über dem Horizont + Comic-Strahlenkranz
        vec3 sd = normalize(uGlowDir + vec3(0.0, 0.1, 0.0));
        float sc = dot(d, sd);
        float ang = atan(d.x - sd.x, d.y - sd.y);
        float rays = 0.5 + 0.5 * sin(ang * 14.0);
        c += uHor * smoothstep(0.9965, 0.9978, sc) * 0.45;
        c += uHor * smoothstep(0.93, 0.9965, sc) * rays * 0.07;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  mat.userData.curved = true; // keine Horizont-Krümmung auf dem Himmel
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  mesh.name = 'sky';
  return { mesh, top, mid, horizon };
}
