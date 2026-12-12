import { Renderer, Camera, Transform, Plane, Program, Mesh, Texture, Vec2 } from 'ogl';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

interface SceneProject {
  title: string;
  summary: string;
  href: string;
  demo?: string;
  repo?: string;
  year: string;
  logo?: string;
  screenshot: string;
}

const vertex = /* glsl */ `
  attribute vec2 uv;
  attribute vec3 position;
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  uniform float uTime;
  uniform float uProgress;
  uniform float uKind;
  uniform vec2 uPointer;
  varying vec2 vUv;
  varying float vWave;

  void main() {
    vUv = uv;
    vec3 p = position;
    float pointerDistance = distance(uv, uPointer);
    float pointerWave = exp(-pointerDistance * 9.0) * sin(pointerDistance * 24.0 - uTime * 2.2);
    float ambient = sin(p.x * 3.2 + uTime * 0.65) * cos(p.y * 3.8 - uTime * 0.5);
    float strength = mix(1.0, 0.28, uProgress) * mix(1.0, 0.25, uKind);
    vWave = (ambient * 0.055 + pointerWave * 0.1) * strength;
    p.z += vWave;
    p.x += sin(p.y * 2.4 + uTime * 0.35) * 0.018 * (1.0 - uProgress) * (1.0 - uKind);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const fragment = /* glsl */ `
  precision highp float;
  uniform sampler2D tMap;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uProgress;
  uniform float uKind;
  varying vec2 vUv;
  varying float vWave;

  float random(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    vec2 uv = vUv;
    float material = 1.0 - uKind * 0.85;
    float motion = (1.0 - uProgress) * material;
    uv += vec2(
      sin(uv.y * 8.0 + uTime * 0.42),
      cos(uv.x * 7.0 - uTime * 0.34)
    ) * 0.0035 * motion;

    float aberration = (0.0008 + abs(vWave) * 0.018) * material;
    vec4 center = texture2D(tMap, uv);
    vec3 color = vec3(
      texture2D(tMap, uv + vec2(aberration, 0.0)).r,
      center.g,
      texture2D(tMap, uv - vec2(aberration, 0.0)).b
    );

    float edge = abs(center.a - texture2D(tMap, uv + vec2(0.004, 0.0)).a)
               + abs(center.a - texture2D(tMap, uv + vec2(0.0, 0.004)).a);
    float sheen = pow(max(0.0, sin((uv.x - uv.y) * 5.0 + uTime * 0.32)), 18.0);
    color += sheen * vec3(0.62, 0.95, 0.9) * center.a * 0.32 * material;
    color += edge * vec3(0.18, 0.83, 0.76) * 0.6 * material;
    color += (random(uv + uTime * 0.001) - 0.5) * 0.012 * material;
    color += abs(vWave) * vec3(0.2, 0.55, 0.52) * 1.4 * material;

    gl_FragColor = vec4(color, center.a * uOpacity);
  }
`;

function smoothstep(min: number, max: number, value: number) {
  const x = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return x * x * (3 - 2 * x);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

type Cleanup = () => void;
let cleanup: Cleanup | null = null;
let initVersion = 0;
let bootingRoot: HTMLElement | null = null;
let arrivedViaSwap = false;
let activeGL: { canvas: HTMLCanvasElement; gl: WebGL2RenderingContext | WebGLRenderingContext } | null =
  null;

function releaseStaleGL(nextCanvas: HTMLCanvasElement | null) {
  if (!activeGL || activeGL.canvas === nextCanvas) return;
  // A canvas still in the document may belong to a running scene.
  if (activeGL.canvas.isConnected) return;
  const { gl } = activeGL;
  activeGL = null;
  gl.getExtension('WEBGL_lose_context')?.loseContext();
}

async function createScene(root: HTMLElement, resetScroll: boolean): Promise<Cleanup> {
  const projects = JSON.parse(root.dataset.projects ?? '[]') as SceneProject[];
  const canvas = root.querySelector<HTMLCanvasElement>('[data-scene-canvas]');
  const stage = root.querySelector<HTMLElement>('.scene-stage');
  const intro = root.querySelector<HTMLElement>('[data-scene-intro]');
  const progressBar = root.querySelector<HTMLElement>('[data-scene-progress]');
  const hint = root.querySelector<HTMLElement>('[data-scene-hint]');
  const label = root.querySelector<HTMLAnchorElement>('[data-scene-label]');
  const projectCopies = Array.from(root.querySelectorAll<HTMLElement>('[data-scene-project]'));
  if (!canvas || !stage || !intro || !progressBar || !hint || !label || projects.length === 0) return () => {};

  let destroyed = false;
  let tornDown = false;
  let targetScene = 0;
  let frame = 0;
  let start = 0;
  let lastFrame = 0;
  let inView = true;
  let observer: IntersectionObserver | null = null;
  const refreshTimers: number[] = [];
  const controller = new AbortController();
  const { signal } = controller;
  const count = projects.length;
  const scrollStep = window.innerWidth < 760 ? 100 : 150;
  const sectionIndex = document.querySelector<HTMLElement>('.section-index');

  const updateCopy = (value: number) => {
    const introOut = smoothstep(0.12, 0.42, value);
    intro.style.opacity = String(1 - introOut);
    intro.style.transform = `translate3d(0, ${-28 * introOut}px, 0)`;
    projectCopies.forEach((copy, index) => {
      const enter = smoothstep(index + 0.2, index + 0.5, value);
      const exit = index < count - 1 ? smoothstep(index + 1.15, index + 1.45, value) : 0;
      const opacity = enter * (1 - exit);
      copy.style.opacity = String(opacity);
      copy.style.transform = `translate3d(0, ${28 * (1 - enter) - 24 * exit}px, 0)`;
      copy.style.pointerEvents = opacity > 0.72 ? 'auto' : 'none';
      copy.classList.toggle('is-visible', opacity > 0.72);
      copy.inert = opacity <= 0.72;
      copy.setAttribute('aria-hidden', String(opacity <= 0.72));
    });
    progressBar.style.transform = `scaleX(${value / count})`;
    const activeIndex = Math.max(0, Math.min(count - 1, Math.floor(value - 0.2)));
    if (value < 0.2) {
      label.textContent = 'ZLT / Digital object';
      label.href = '/work/';
    } else {
      label.textContent = `0${activeIndex + 1} / ${projects[activeIndex].title} ↗`;
      label.href = projects[activeIndex].href;
    }
    hint.textContent = value > count - 0.45 ? 'Continue to work' : 'Scroll to transform';
    const sceneActive = value / count < 0.96;
    sectionIndex?.classList.toggle('scene-hidden', sceneActive);
    if (sectionIndex) sectionIndex.inert = sceneActive;
  };

  // Pin before the textures land so the page reaches its final height right away.
  const trigger = ScrollTrigger.create({
    trigger: root,
    start: 'top top',
    end: `+=${count * scrollStep}%`,
    pin: stage,
    pinSpacing: true,
    scrub: 0.75,
    anticipatePin: 1,
    onUpdate: (self) => {
      targetScene = self.progress * count;
      updateCopy(targetScene);
    },
  });
  // A rebuilt scene is appended after existing triggers; measure in document order.
  ScrollTrigger.sort();
  sectionIndex?.classList.add('scene-hidden');
  updateCopy(0);
  root.dataset.layout = 'true';

  const teardown = () => {
    if (tornDown) return;
    tornDown = true;
    destroyed = true;
    controller.abort();
    trigger.kill();
    observer?.disconnect();
    sectionIndex?.classList.remove('scene-hidden');
    if (sectionIndex) sectionIndex.inert = false;
    if (frame) cancelAnimationFrame(frame);
    refreshTimers.forEach((timer) => window.clearTimeout(timer));
  };
  cleanup = teardown;

  const images = await Promise.all([
    loadImage('/miku-mark.webp'),
    ...projects.map((project) => loadImage(project.screenshot)),
  ]);
  if (destroyed || !root.isConnected) return teardown;

  const renderer = new Renderer({
    canvas,
    alpha: true,
    antialias: true,
    dpr: Math.min(
      window.devicePixelRatio || 1,
      window.innerWidth < 760 ? 1.25 : window.innerWidth > 2000 ? 1 : 1.5,
    ),
    powerPreference: 'high-performance',
  });
  const gl = renderer.gl;
  activeGL = { canvas, gl };
  gl.clearColor(0, 0, 0, 0);
  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      root.dataset.ready = 'false';
      window.setTimeout(() => rebuildScene(root), 160);
    },
    { signal },
  );
  const camera = new Camera(gl, { fov: 35 });
  camera.position.set(0, 0, 4);
  const scene = new Transform();
  const geometry = new Plane(gl, { width: 2, height: 2, widthSegments: 72, heightSegments: 72 });

  const makeMesh = (image: HTMLImageElement, kind: number) => {
    const texture = new Texture(gl, { image, generateMipmaps: true });
    const program = new Program(gl, {
      vertex,
      fragment,
      uniforms: {
        tMap: { value: texture },
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uOpacity: { value: kind === 0 ? 1 : 0 },
        uKind: { value: kind },
        uPointer: { value: new Vec2(0.5, 0.5) },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      cullFace: false,
    });
    const mesh = new Mesh(gl, { geometry, program });
    mesh.renderOrder = kind;
    mesh.setParent(scene);
    return mesh;
  };

  const zlt = makeMesh(images[0], 0);
  const projectMeshes = images.slice(1).map((image) => makeMesh(image, 1));
  const projectAspects = images.slice(1).map((image) => image.width / image.height);
  const projectBase = projectMeshes.map(() => ({ w: 1, h: 0.7 }));
  let scenePosition = 0;
  let pointerTarget = new Vec2(0.5, 0.5);
  let pointer = new Vec2(0.5, 0.5);
  start = performance.now();
  lastFrame = start;

  const layout = () => {
    const narrow = stage.clientWidth < 1050;
    return {
      narrow,
      zltX: narrow ? 0 : 0.72,
      zltY: narrow ? 0.55 : 0,
      zltScale: narrow ? 0.46 : 0.98,
      projectX: narrow ? 0 : 0.78,
      projectY: narrow ? 0.55 : 0,
      projectScaleX: narrow ? 0.38 : 1.18,
      projectScaleY: narrow ? 0.25 : 0.79,
    };
  };

  const resize = () => {
    const rect = stage.getBoundingClientRect();
    renderer.setSize(rect.width, rect.height);
    camera.perspective({ aspect: rect.width / rect.height });
    const base = layout();
    zlt.position.set(base.zltX, base.zltY, 0);
    zlt.scale.set(base.zltScale, base.zltScale, 1);
    projectMeshes.forEach((mesh, index) => {
      const aspect = projectAspects[index] || 1.5;
      const width = base.projectScaleX;
      const height = Math.min(base.projectScaleY, width / aspect);
      projectBase[index] = { w: width, h: height };
      mesh.position.set(base.projectX, base.projectY, -1.4);
      mesh.scale.set(width, height, 1);
    });
  };
  resize();
  window.addEventListener('resize', resize, { signal });

  const onPointer = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    pointerTarget.set(
      (event.clientX - rect.left) / rect.width,
      1 - (event.clientY - rect.top) / rect.height,
    );
  };
  canvas.addEventListener('pointermove', onPointer, { signal });
  canvas.addEventListener('pointerleave', () => pointerTarget.set(0.5, 0.5), { signal });

  observer = new IntersectionObserver((entries) => {
    inView = entries[0]?.isIntersecting ?? true;
  }, { threshold: 0 });
  observer.observe(root);

  const tick = (now: number) => {
    if (destroyed) return;
    frame = requestAnimationFrame(tick);
    if (!inView || document.hidden) return;
    const time = (now - start) / 1000;
    const dt = Math.min(120, now - lastFrame);
    lastFrame = now;
    const ease = 1 - Math.exp(-dt * 0.012);
    scenePosition += (targetScene - scenePosition) * ease;
    if (Math.abs(targetScene - scenePosition) < 0.002) scenePosition = targetScene;
    pointer.x += (pointerTarget.x - pointer.x) * Math.min(1, ease * 1.6);
    pointer.y += (pointerTarget.y - pointer.y) * Math.min(1, ease * 1.6);
    const base = layout();

    [zlt, ...projectMeshes].forEach((mesh) => {
      mesh.program.uniforms.uTime.value = time;
      mesh.program.uniforms.uPointer.value.copy(pointer);
    });

    zlt.program.uniforms.uProgress.value = Math.min(1, Math.max(0, scenePosition));
    zlt.position.x = base.zltX + scenePosition * 1.6;
    zlt.position.y = base.zltY + scenePosition * 0.45;
    zlt.rotation.y = scenePosition * 1.35;
    zlt.rotation.z = scenePosition * 0.32;
    const zltScale = base.zltScale * (1 + scenePosition * 0.4);
    zlt.scale.set(zltScale, zltScale, 1);
    zlt.program.uniforms.uOpacity.value = 1 - smoothstep(0.18, 0.58, scenePosition);

    projectMeshes.forEach((mesh, index) => {
      const enter = smoothstep(index + 0.12, index + 0.62, scenePosition);
      const exit = index < count - 1 ? smoothstep(index + 1.12, index + 1.62, scenePosition) : 0;
      mesh.program.uniforms.uProgress.value = Math.min(1, Math.max(0, scenePosition - index));
      mesh.program.uniforms.uOpacity.value = enter * (1 - exit);
      mesh.position.z = -1.4 + enter * 1.4 - exit * 0.9;
      mesh.position.x = base.projectX + exit * 1.3;
      mesh.position.y = base.projectY;
      mesh.rotation.x = -0.65 * (1 - enter) + 0.45 * exit;
      mesh.rotation.y = 0.24 * (1 - enter) - 0.25 * exit;
      mesh.scale.set(
        projectBase[index].w * (1 + exit * 0.2),
        projectBase[index].h * (1 + exit * 0.2),
        1,
      );
    });

    renderer.render({ scene, camera });
  };

  root.dataset.ready = 'true';
  root.dataset.static = 'false';
  updateCopy(targetScene);
  frame = requestAnimationFrame(tick);
  [120, 450, 1000, 1800].forEach((delay) => {
    refreshTimers.push(window.setTimeout(() => ScrollTrigger.refresh(), delay));
  });
  requestAnimationFrame(() => {
    ScrollTrigger.refresh();
    if (resetScroll && window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });
  });

  return teardown;
}

function rebuildScene(root: HTMLElement) {
  if (!root.isConnected || root.dataset.ready === 'true') return;
  const canvas = root.querySelector<HTMLCanvasElement>('[data-scene-canvas]');
  if (!canvas) return;
  const fresh = canvas.cloneNode(false) as HTMLCanvasElement;
  fresh.removeAttribute('width');
  fresh.removeAttribute('height');
  canvas.replaceWith(fresh);
  void initDigitalScene(true);
}

async function initDigitalScene(force = false) {
  const root = document.querySelector<HTMLElement>('[data-digital-scene]');
  if (!root) {
    releaseStaleGL(null);
    return;
  }
  releaseStaleGL(root.querySelector<HTMLCanvasElement>('[data-scene-canvas]'));
  if (!force && (root.dataset.ready === 'true' || bootingRoot === root)) return;
  bootingRoot = root;
  const version = ++initVersion;
  cleanup?.();
  cleanup = null;
  const resetScroll = arrivedViaSwap || force;
  if (resetScroll && window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });
  try {
    const nextCleanup = await createScene(root, resetScroll);
    if (version !== initVersion) {
      nextCleanup();
      return;
    }
    cleanup = nextCleanup;
  } catch {
    root.dataset.static = 'true';
    root.dataset.ready = 'false';
  } finally {
    if (bootingRoot === root) bootingRoot = null;
  }
}

type SceneWindow = Window & { __digitalScene?: boolean };
const sceneWindow = window as SceneWindow;
if (!sceneWindow.__digitalScene) {
  sceneWindow.__digitalScene = true;
  let booted = false;
  const start = () => {
    booted = true;
    void initDigitalScene();
  };
  const resume = () => {
    const root = document.querySelector<HTMLElement>('[data-digital-scene]');
    if (!root) return;
    ScrollTrigger.refresh();
    if (root.dataset.ready !== 'true') {
      start();
      return;
    }
    const canvas = root.querySelector<HTMLCanvasElement>('[data-scene-canvas]');
    if (activeGL && activeGL.canvas === canvas && activeGL.gl.isContextLost()) {
      root.dataset.ready = 'false';
      window.setTimeout(() => rebuildScene(root), 0);
    }
  };

  document.addEventListener('astro:page-load', start);
  document.addEventListener('astro:before-swap', () => {
    arrivedViaSwap = true;
    initVersion += 1;
    cleanup?.();
    cleanup = null;
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) resume();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') resume();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      if (!booted) start();
    }, { once: true });
  } else if (!booted) {
    start();
  }
}

export {};
