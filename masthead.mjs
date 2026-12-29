import * as THREE from "three";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import fontData from "three/examples/fonts/helvetiker_bold.typeface.json" with { type: "json" };
import { advanceMotion } from "./masthead-motion.mjs";

export function mastheadShapes(font) {
  const word = "130public";
  const gaps = { "13": .3, "30": .2, "0p": .25, pu: .23, ub: .22, bl: .24, li: .26, ic: .2 };
  const glyphs = [...word].map(character => {
    const shapes = font.generateShapes(character, 2.5);
    const x = shapes.flatMap(shape => shape.getPoints(32).map(point => point.x));
    return { shapes, left: Math.min(...x), right: Math.max(...x) };
  });
  const shapes = [];
  let cursor = 0;
  for (const [index, glyph] of glyphs.entries()) {
    const points = new Set();
    glyph.shapes.forEach(shape => {
      [shape, ...shape.holes].forEach(path => path.curves.forEach(curve => {
        for (const key of ["v1", "v2", "v0", "v3"]) {
          if (curve[key]) points.add(curve[key]);
        }
      }));
    });
    points.forEach(point => { point.x += cursor; });
    shapes.push(...glyph.shapes);
    if (index < glyphs.length - 1) {
      cursor += glyph.right - glyphs[index + 1].left + gaps[word.slice(index, index + 2)];
    }
  }
  return shapes;
}

export function createMasthead(container) {
  const canvas = container.querySelector("canvas");
  const button = container.querySelector("button");
  const error = container.querySelector("[role=alert]");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-8, 8, 8, -8, .1, 10000);
  camera.position.set(10, 11, 30);
  camera.lookAt(0, 4, 0);
  const font = new FontLoader().parse(fontData);
  const shapes = mastheadShapes(font);
  const geometry = new THREE.ExtrudeGeometry(shapes, {
    depth: .08, bevelEnabled: true, bevelThickness: .006,
    bevelSize: .005, bevelSegments: 2, curveSegments: 16
  });
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox;
  geometry.translate(-(bounds.min.x + bounds.max.x) / 2, 0, -.04);
  const face = new THREE.MeshStandardMaterial({ roughness: .84 });
  const edge = new THREE.MeshStandardMaterial({ roughness: .95 });
  const text = new THREE.Mesh(geometry, [face, edge]);
  text.castShadow = true;
  text.renderOrder = 1;
  text.rotation.y = -.15;
  scene.add(text);
  const shadowMaterial = new THREE.ShadowMaterial({ opacity: .24, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), shadowMaterial);
  shadow.rotation.x = -Math.PI / 2;
  shadow.receiveShadow = true;
  scene.add(shadow);
  scene.add(new THREE.AmbientLight("#ffffff", 2));
  const light = new THREE.DirectionalLight("#ffffff", 3);
  light.position.set(11, 12, 8);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: .5, far: 60 });
  light.shadow.bias = -.00002;
  light.shadow.radius = 18;
  light.shadow.blurSamples = 24;
  scene.add(light);
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  let paused = media.matches;
  let pointer = { x: 0, z: 0 };
  let current = { x: 0, z: 0 };
  let time = 0, previous = 0, frame = 0;
  let disposed = false, visible = true, lost = false;
  const render = () => {
    if (!disposed && !lost) renderer.render(scene, camera);
  };
  const animate = now => {
    const dt = previous ? Math.min((now - previous) / 1000, .05) * .25 : 0;
    previous = now;
    time += dt;
    current = advanceMotion(current, {
      x: pointer.x * .35 + Math.sin(time * .19) * .125,
      z: pointer.z * .275 + Math.sin(time * .13) * .1
    }, dt);
    text.position.set(current.x, 0, current.z);
    render();
    frame = requestAnimationFrame(animate);
  };
  const sync = () => {
    cancelAnimationFrame(frame);
    previous = 0;
    button.textContent = paused ? "▶" : "Ⅱ";
    button.setAttribute("aria-label", paused ? "Resume masthead motion" : "Pause masthead motion");
    button.setAttribute("aria-pressed", String(paused));
    if (!disposed && !lost && !paused && !document.hidden && visible) frame = requestAnimationFrame(animate);
  };
  const resize = () => {
    const { width, height } = container.getBoundingClientRect();
    if (!width || !height || disposed) return;
    const aspect = width / height;
    const halfHeight = Math.max(5, (bounds.max.x - bounds.min.x + 2) / 2 / aspect);
    Object.assign(camera, {
      left: -halfHeight * aspect, right: halfHeight * aspect,
      top: halfHeight, bottom: -halfHeight
    });
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  const intersection = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    sync();
  });
  intersection.observe(container);
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: events.signal });
  on(container, "pointermove", event => {
    if (event.pointerType === "touch") return;
    const rect = container.getBoundingClientRect();
    pointer = {
      x: (event.clientX - rect.left) / rect.width * 2 - 1,
      z: (event.clientY - rect.top) / rect.height * 2 - 1
    };
  });
  const reset = () => { pointer = { x: 0, z: 0 }; };
  on(container, "pointerleave", reset);
  on(window, "blur", reset);
  on(button, "click", () => { paused = !paused; sync(); });
  on(media, "change", () => { paused = media.matches; sync(); });
  on(document, "visibilitychange", sync);
  on(canvas, "webglcontextlost", event => {
    event.preventDefault();
    lost = true;
    sync();
    error.hidden = false;
    error.textContent = "The masthead graphics context was lost. Reload to restore it.";
    button.hidden = true;
  });
  container.dataset.ready = "true";
  resize();
  sync();
  return {
    setColors(colors) {
      const background = colors.at(-1);
      const foreground = colors[0];
      face.color.set(foreground);
      edge.color.set(colors[1]);
      shadowMaterial.color.set(background).multiplyScalar(.4);
      container.style.setProperty("--masthead-ink", foreground);
      container.style.setProperty("--masthead-paper", background);
      container.dataset.colors = colors.join(",");
      render();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      events.abort();
      observer.disconnect();
      intersection.disconnect();
      scene.traverse(object => {
        object.geometry?.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach(material => material?.dispose());
      });
      light.shadow.map?.dispose();
      renderer.dispose();
    }
  };
}
