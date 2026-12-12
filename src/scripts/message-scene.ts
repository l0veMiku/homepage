import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

type Cleanup = () => void;
let cleanup: Cleanup | null = null;
let initVersion = 0;

function waitForDigitalLayout(): Promise<void> {
  const digital = document.querySelector<HTMLElement>('[data-digital-scene]');
  if (!digital || digital.dataset.layout === 'true') return Promise.resolve();
  return new Promise((resolve) => {
    const observer = new MutationObserver(() => {
      if (digital.dataset.layout === 'true') {
        observer.disconnect();
        resolve();
      }
    });
    observer.observe(digital, { attributes: true, attributeFilter: ['data-layout'] });
    window.setTimeout(() => {
      observer.disconnect();
      resolve();
    }, 8000);
  });
}

async function initMessageScene(): Promise<Cleanup | null> {
  const root = document.querySelector<HTMLElement>('[data-message-scene]');
  if (!root) return null;

  if (root.dataset.variant === 'home') {
    await waitForDigitalLayout();
    if (!root.isConnected) return null;
  }

  const stage = root.querySelector<HTMLElement>('.message-stage');
  const mega = root.querySelector<HTMLElement>('[data-message-mega]');
  const poem = root.querySelector<HTMLElement>('[data-message-poem]');
  const title = root.querySelector<HTMLElement>('[data-message-title]');
  const split = root.querySelector<HTMLElement>('[data-message-split]');
  const caption = root.querySelector<HTMLElement>('[data-message-caption]');
  const strata = root.querySelector<HTMLElement>('[data-message-strata]');
  const progress = root.querySelector<HTMLElement>('[data-message-progress]');
  if (!stage || !mega || !poem || !title || !split || !caption || !strata || !progress) return null;

  root.dataset.static = 'false';
  const scrollLength = Number(root.dataset.scrollLength ?? 135) || 135;
  const effectiveLength = window.innerWidth < 760 ? Math.min(scrollLength, 100) : scrollLength;
  const sectionIndex = document.querySelector<HTMLElement>('.section-index');
  sectionIndex?.classList.add('scene-hidden');
  if (sectionIndex) sectionIndex.inert = true;
  const refreshTimers = [120, 450, 1000, 1800].map((delay) =>
    window.setTimeout(() => ScrollTrigger.refresh(), delay),
  );

  const context = gsap.context(() => {
    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: root,
        start: 'top top',
        end: `+=${effectiveLength}%`,
        pin: stage,
        pinSpacing: true,
        scrub: 0.8,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const hide = self.progress < 0.96;
          sectionIndex?.classList.toggle('scene-hidden', hide);
          if (sectionIndex) sectionIndex.inert = hide;
        },
      },
    });

    timeline
      .to(mega, { scale: 3.1, opacity: 0.05, letterSpacing: '-.14em', ease: 'none', duration: 1 }, 0)
      .fromTo(poem, { opacity: 0, y: 40 }, { opacity: 1, y: 0, ease: 'none', duration: 0.22 }, 0.16)
      .to(title, { opacity: 0, ease: 'none', duration: 0.12 }, 0.16)
      .to(poem, { opacity: 0, y: -24, ease: 'none', duration: 0.14 }, 0.52)
      .to(title, { opacity: 1, ease: 'none', duration: 0.16 }, 0.62)
      .fromTo(split, { opacity: 0, y: 30 }, { opacity: 1, y: 0, ease: 'none', duration: 0.26 }, 0.62)
      .fromTo(caption, { opacity: 0, y: 20 }, { opacity: 1, y: 0, ease: 'none', duration: 0.22 }, 0.72)
      .fromTo(
        strata,
        { opacity: 0, scaleY: 0.25 },
        { opacity: 1, scaleY: 1, ease: 'none', duration: 0.32, transformOrigin: 'bottom center' },
        0.6,
      )
      .fromTo(progress, { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: 1 }, 0);
  }, root);

  requestAnimationFrame(() => ScrollTrigger.refresh());

  return () => {
    context.revert();
    refreshTimers.forEach((timer) => window.clearTimeout(timer));
    sectionIndex?.classList.remove('scene-hidden');
    if (sectionIndex) sectionIndex.inert = false;
  };
}

async function boot() {
  const version = ++initVersion;
  cleanup?.();
  cleanup = null;
  const next = await initMessageScene();
  if (version !== initVersion) {
    next?.();
    return;
  }
  cleanup = next;
}

type SceneWindow = Window & { __messageScene?: boolean };
const sceneWindow = window as SceneWindow;
if (!sceneWindow.__messageScene) {
  sceneWindow.__messageScene = true;
  let booted = false;
  const start = () => {
    booted = true;
    void boot();
  };
  document.addEventListener('astro:page-load', start);
  document.addEventListener('astro:before-swap', () => {
    initVersion += 1;
    cleanup?.();
    cleanup = null;
  });
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    ScrollTrigger.refresh();
    const root = document.querySelector<HTMLElement>('[data-message-scene]');
    if (root && root.dataset.static === 'true') void boot();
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