// Nachbearbeitung (Visual-11): Bloom (2 Stufen, kleine Auflösung), Vignette, Farb-Feinschliff,
// leichter Tempo-Farbsaum. Wenige billige Vollbild-Pässe; schaltet sich bei zu langsamen Geräten selbst ab.
import * as THREE from 'three';

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

const BRIGHT = /* glsl */ `
  uniform sampler2D tMap;
  uniform vec2 uTexel;
  varying vec2 vUv;
  vec3 pick(vec2 uv) {
    vec3 c = min(texture2D(tMap, uv).rgb, vec3(1.15));
    float mx = max(c.r, max(c.g, c.b));
    float mn = min(c.r, min(c.g, c.b));
    float sat = (mx - mn) / max(mx, 0.001);
    // Nur echte Leuchtfarben (hell UND satt) glühen; helle Wände, Wolken und Himmel bleiben klar
    float w = smoothstep(0.86, 1.05, mx) * smoothstep(0.3, 0.75, sat);
    return c * w;
  }
  void main() {
    vec3 c = pick(vUv + uTexel * vec2(-1.0, -1.0)) + pick(vUv + uTexel * vec2(1.0, -1.0))
           + pick(vUv + uTexel * vec2(-1.0, 1.0)) + pick(vUv + uTexel * vec2(1.0, 1.0));
    gl_FragColor = vec4(c * 0.25, 1.0);
  }`;

const BLUR = /* glsl */ `
  uniform sampler2D tMap;
  uniform vec2 uDir;
  varying vec2 vUv;
  void main() {
    vec3 c = texture2D(tMap, vUv).rgb * 0.227027;
    c += (texture2D(tMap, vUv + uDir * 1.384615).rgb + texture2D(tMap, vUv - uDir * 1.384615).rgb) * 0.316216;
    c += (texture2D(tMap, vUv + uDir * 3.230769).rgb + texture2D(tMap, vUv - uDir * 3.230769).rgb) * 0.070270;
    gl_FragColor = vec4(c, 1.0);
  }`;

const FINAL = /* glsl */ `
  uniform sampler2D tMap;
  uniform sampler2D tBloomA;
  uniform sampler2D tBloomB;
  uniform float uBoost;
  uniform float uBloom;
  uniform vec2 uTexel;
  varying vec2 vUv;
  void main() {
    vec2 d = vUv - 0.5;
    float r2 = dot(d, d);
    // Farbsaum am Bildrand, nur im Boost
    vec2 off = d * r2 * 0.022 * uBoost;
    vec3 c = vec3(texture2D(tMap, vUv + off).r, texture2D(tMap, vUv).g, texture2D(tMap, vUv - off).b);
    // Nachschärfen: Kanten und Umrisse knackig
    vec3 blurC = (texture2D(tMap, vUv + vec2(uTexel.x, 0.0)).rgb + texture2D(tMap, vUv - vec2(uTexel.x, 0.0)).rgb
                + texture2D(tMap, vUv + vec2(0.0, uTexel.y)).rgb + texture2D(tMap, vUv - vec2(0.0, uTexel.y)).rgb) * 0.25;
    c = clamp(c, 0.0, 1.0);
    c = clamp(c + (c - clamp(blurC, 0.0, 1.0)) * 0.45, 0.0, 1.0);
    c += (texture2D(tBloomA, vUv).rgb * 0.7 + texture2D(tBloomB, vUv).rgb * 0.6) * uBloom;
    // kräftige Comic-Farben: Sättigung leicht anheben, Helligkeit unverändert
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = clamp(mix(vec3(l), c, 1.14), 0.0, 1.0);
    // dezente Vignette
    c *= 1.0 - smoothstep(0.2, 0.62, r2) * 0.16;
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
    // feines Rauschen gegen Farbstufen im Himmel
    gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  }`;

export interface Post {
  /** false: direkt rendern (Gerät zu langsam oder nicht unterstützt) */
  enabled: boolean;
  /** Zu langsam: erst hier nachfragen (true = anders gelöst, z. B. Auflösung gesenkt), sonst abschalten */
  onSlow: (() => boolean) | null;
  /** true: automatische Abschaltung aus (Tests) */
  lock: boolean;
  setSize(w: number, h: number): void;
  render(scene: THREE.Scene, camera: THREE.Camera, dt: number, boost: number): void;
}

/** @param allow false: Nachbearbeitung von vornherein aus (Grafik-Stufe, siehe main.ts) */
export function createPost(renderer: THREE.WebGLRenderer, allow = true, msaa = true): Post {
  const gl2 = renderer.capabilities.isWebGL2 !== false;
  let ok = gl2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
  if (!allow) ok = false;
  // Kantenglättung im Bild-Ziel; msaa = false ist die Ausweich-Stufe für Treiber, die das nicht können
  // bei sehr hoher Auflösung reichen 2 Proben (spart Speicher)
  const SAMPLES = msaa ? (renderer.getPixelRatio() > 2 ? 2 : 4) : 0;
  const rt = (samples: number): THREE.WebGLRenderTarget =>
    new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Math.max(0, samples), depthBuffer: samples >= 0, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const main = rt(SAMPLES);
  const a1 = rt(-1);
  const a2 = rt(-1);
  const b1 = rt(-1);
  const b2 = rt(-1);

  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const mk = (frag: string, uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial =>
    new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
  const bright = mk(BRIGHT, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() } });
  const blur = mk(BLUR, { tMap: { value: null }, uDir: { value: new THREE.Vector2() } });
  const fin = mk(FINAL, { tMap: { value: main.texture }, tBloomA: { value: a1.texture }, tBloomB: { value: b1.texture }, uBoost: { value: 0 }, uBloom: { value: 0.4 }, uTexel: { value: new THREE.Vector2() } });
  const quad = new THREE.Mesh(tri, bright);
  quad.frustumCulled = false;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  let W = 4;
  let H = 4;
  const pass = (mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null): void => {
    quad.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(quad, cam);
  };
  const blurPass = (src: THREE.WebGLRenderTarget, tmp: THREE.WebGLRenderTarget, spread: number): void => {
    blur.uniforms.tMap.value = src.texture;
    (blur.uniforms.uDir.value as THREE.Vector2).set(spread / src.width, 0);
    pass(blur, tmp);
    blur.uniforms.tMap.value = tmp.texture;
    (blur.uniforms.uDir.value as THREE.Vector2).set(0, spread / src.height);
    pass(blur, src);
  };

  // Selbst-Abschaltung: mittlere Bildzeit über ~3 s zu hoch -> ohne Nachbearbeitung weiter
  let acc = 0;
  let n = 0;
  let boostCur = 0;
  let lastT = 0;
  let frames = 0;
  const gl = renderer.getContext();
  const off = (): void => {
    post.enabled = false;
  };

  const post: Post = {
    enabled: ok,
    lock: false,
    onSlow: null,
    setSize(w, h) {
      W = Math.max(4, Math.floor(w));
      H = Math.max(4, Math.floor(h));
      main.setSize(W, H);
      a1.setSize(W >> 2, H >> 2);
      a2.setSize(W >> 2, H >> 2);
      b1.setSize(W >> 3, H >> 3);
      b2.setSize(W >> 3, H >> 3);
    },
    render(scene, camera, dt, boost) {
      if (!post.enabled) {
        renderer.render(scene, camera);
        return;
      }
      const now = performance.now();
      const real = (now - lastT) / 1000;
      lastT = now;
      if (!post.lock && real > 0 && real < 0.25) {
        acc += real;
        n++;
        if (n >= 180) {
          if (acc / n > 0.024 && !(post.onSlow && post.onSlow())) off();
          acc = 0;
          n = 0;
        }
      }
      boostCur += (boost - boostCur) * Math.min(1, dt * 6);
      renderer.setRenderTarget(main);
      if (frames < 3) {
        // Ziel nicht darstellbar oder Grafik-Fehler -> sofort und dauerhaft direkt rendern
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE || gl.getError() !== gl.NO_ERROR) {
          off();
          renderer.setRenderTarget(null);
          renderer.render(scene, camera);
          return;
        }
      }
      frames++;
      renderer.render(scene, camera);
      bright.uniforms.tMap.value = main.texture;
      (bright.uniforms.uTexel.value as THREE.Vector2).set(1 / W, 1 / H);
      pass(bright, a1);
      blurPass(a1, a2, 1);
      // zweite, breite Stufe aus der ersten
      blur.uniforms.tMap.value = a1.texture;
      (blur.uniforms.uDir.value as THREE.Vector2).set(0, 0);
      pass(blur, b1);
      blurPass(b1, b2, 1.6);
      fin.uniforms.uBoost.value = boostCur;
      (fin.uniforms.uTexel.value as THREE.Vector2).set(1 / W, 1 / H);
      pass(fin, null);
    },
  };
  return post;
}
