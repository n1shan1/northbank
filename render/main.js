import { WebGLPathTracer } from "three-gpu-pathtracer";
import { THREE } from "./lib.js";
import * as scenes from "./scenes.js";

window.draw = async ({ scene: name, w, h, samples, options = {} }) => {
  const { scene, camera, exposure = 1, mask } = scenes[name](options, w / h);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h); renderer.setClearColor(0x000000, 0); renderer.toneMapping = options.flat ? THREE.NoToneMapping : THREE.AgXToneMapping; renderer.toneMappingExposure = exposure; document.body.append(renderer.domElement); let lost = false; renderer.domElement.addEventListener('webglcontextlost', () => { lost = true; });
  let tris = 0; scene.traverse((o) => { if (o.geometry) tris += o.geometry.attributes.position.count / 3; });
  const pt = new WebGLPathTracer(renderer); pt.renderToCanvas = true; pt.rasterizeScene = false; pt.dynamicLowRes = false; pt.fadeDuration = 0; pt.minSamples = 0; pt.bounces = options.bounces ?? 5; pt.filterGlossyFactor = 0.5; pt.textureSize.set(1024, 1024); const t = options.tiles ?? Math.max(2, Math.ceil(Math.sqrt(w * h / 90000))); pt.tiles.set(t, t);
  const t0 = performance.now(); pt.setScene(scene, camera); const built = performance.now() - t0;
  const gl = renderer.getContext(); while (pt.samples < samples) { if (lost) throw new Error('GPU job lost'); pt.renderSample(); gl.finish(); await new Promise((r) => setTimeout(r)); }
  const url = renderer.domElement.toDataURL("image/png"); const info = { tris, built: Math.round(built), total: Math.round(performance.now() - t0) };  renderer.domElement.remove(); return { url, info };
};

/** White where the given layer is what the camera sees, black elsewhere. */
window.maskOf = async ({ scene: name, w, h, options }) => {
  const { scene, camera } = scenes[name](options, w / h); const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); const k = 3; renderer.setPixelRatio(1); renderer.setSize(w * k, h * k); scene.environment = null; scene.background = new THREE.Color(0); const top = Math.max(...scene.children.map((c) => c.userData.layer)); scene.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ color: o.userData.layer === top ? 0xffffff : 0, side: THREE.DoubleSide }); }); renderer.render(scene, camera);
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(renderer.domElement, 0, 0, w, h); return c.toDataURL("image/png");
};
