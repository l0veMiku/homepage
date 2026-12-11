const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

let controller: AbortController | null = null;

function initProgress(signal: AbortSignal) {
  const bar = document.querySelector<HTMLElement>('.progress span');
  if (!bar) return;

  let frame = 0;
  const update = () => {
    frame = 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    bar.style.transform = `scaleX(${progress})`;
  };
  const request = () => {
    if (frame) return;
    frame = requestAnimationFrame(update);
  };

  window.addEventListener('scroll', request, { passive: true, signal });
  window.addEventListener('resize', request, { signal });
  signal.addEventListener('abort', () => {
    if (frame) cancelAnimationFrame(frame);
  }, { once: true });
  update();
}

function initReveal(signal: AbortSignal) {
  const elements = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (elements.length === 0) return;

  if (reduceMotion()) {
    elements.forEach((element) => element.classList.add('in'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

  elements.forEach((element) => observer.observe(element));
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
}

function initHero(signal: AbortSignal) {
  const title = document.querySelector<HTMLElement>('[data-split]');
  const reduced = reduceMotion();

  if (title && !title.classList.contains('split')) {
    const text = title.textContent ?? '';

    if (!reduced && text) {
      title.textContent = '';
      const fragment = document.createDocumentFragment();

      Array.from(text).forEach((char, index) => {
        const span = document.createElement('span');
        span.className = `char${index === text.length - 1 ? ' char-accent' : ''}`;
        span.style.setProperty('--ci', String(index));
        span.setAttribute('aria-hidden', 'true');
        span.textContent = char === ' ' ? '\u00a0' : char;
        fragment.appendChild(span);
      });

      title.appendChild(fragment);
      title.setAttribute('aria-label', text);
      title.classList.add('split');
    }

    title.classList.add('in');
  }

  const mark = document.querySelector<HTMLElement>('[data-parallax]');
  if (!mark || reduced) return;

  let frame = 0;
  const update = () => {
    frame = 0;
    const y = Math.max(-14, Math.min(14, window.scrollY * 0.045));
    mark.style.setProperty('--py', `${y.toFixed(2)}px`);
  };
  const request = () => {
    if (frame) return;
    frame = requestAnimationFrame(update);
  };

  window.addEventListener('scroll', request, { passive: true, signal });
  window.addEventListener('resize', request, { signal });
  signal.addEventListener('abort', () => {
    if (frame) cancelAnimationFrame(frame);
  }, { once: true });
  update();
}

function initMagnetic(signal: AbortSignal) {
  if (reduceMotion() || !finePointer()) return;

  document.querySelectorAll<HTMLElement>('.social-link, .contact .inline-link').forEach((element) => {
    const move = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      const x = (event.clientX - rect.left - rect.width / 2) * 0.18;
      const y = (event.clientY - rect.top - rect.height / 2) * 0.18;
      element.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
    };
    const reset = () => {
      element.style.transform = '';
    };

    element.addEventListener('pointermove', move, { signal });
    element.addEventListener('pointerleave', reset, { signal });
    element.addEventListener('blur', reset, { signal });
  });
}

function initSectionIndex(signal: AbortSignal) {
  const index = document.querySelector('.section-index');
  const contact = document.querySelector('#contact');
  const sections = Array.from(document.querySelectorAll('#work, #writing, #contact'));
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.section-index a'));
  if (!index || sections.length === 0) return;

  let frame = 0;
  const update = () => {
    frame = 0;
    const marker = window.innerHeight * 0.4;
    let current: string | null = null;

    sections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      if (rect.top <= marker && rect.bottom > marker) current = section.id;
    });

    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      current = 'contact';
    }

    links.forEach((link) => {
      const active = link.getAttribute('data-section') === current;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });

    if (contact) {
      const rect = contact.getBoundingClientRect();
      const mid = window.innerHeight / 2;
      index.classList.toggle('on-dark', rect.top < mid && rect.bottom > mid);
    }
  };
  const request = () => {
    if (frame) return;
    frame = requestAnimationFrame(update);
  };

  window.addEventListener('scroll', request, { passive: true, signal });
  window.addEventListener('resize', request, { signal });
  signal.addEventListener('abort', () => {
    if (frame) cancelAnimationFrame(frame);
  }, { once: true });
  update();
}

function initToc(signal: AbortSignal) {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]'));
  if (links.length === 0) return;

  const headings = links
    .map((link) => document.getElementById(link.dataset.tocLink ?? ''))
    .filter((heading): heading is HTMLElement => Boolean(heading));
  let frame = 0;

  const update = () => {
    frame = 0;
    if (headings.length === 0) return;
    const marker = window.innerHeight * 0.25;
    let current = headings[0].id;

    headings.forEach((heading) => {
      if (heading.getBoundingClientRect().top <= marker) current = heading.id;
    });

    links.forEach((link) => {
      const active = link.dataset.tocLink === current;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };
  const request = () => {
    if (frame) return;
    frame = requestAnimationFrame(update);
  };

  window.addEventListener('scroll', request, { passive: true, signal });
  window.addEventListener('resize', request, { signal });
  signal.addEventListener('abort', () => {
    if (frame) cancelAnimationFrame(frame);
  }, { once: true });
  update();
}

function initSummary(signal: AbortSignal) {
  const panels = document.querySelectorAll<HTMLElement>('[data-summary-panel]');
  const reduced = reduceMotion();

  panels.forEach((panel) => {
    const button = panel.querySelector<HTMLButtonElement>('.summary-toggle');
    const text = panel.querySelector<HTMLElement>('[data-summary-text]');
    const cursor = panel.querySelector<HTMLElement>('[data-summary-cursor]');
    const full = panel.querySelector('.sr-only')?.textContent?.trim() ?? '';
    if (!button || !text || !cursor || !full) return;

    let frame = 0;
    let started = 0;
    let animated = false;

    const stop = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      cursor.hidden = true;
    };

    const setExpanded = (expanded: boolean) => {
      panel.dataset.expanded = String(expanded);
      button.setAttribute('aria-expanded', String(expanded));
    };

    const type = () => {
      if (reduced || animated) {
        text.textContent = full;
        cursor.hidden = true;
        animated = true;
        return;
      }

      text.textContent = '';
      cursor.hidden = false;
      started = performance.now();

      const step = (now: number) => {
        const count = Math.floor((now - started) / 25);

        if (count < full.length) {
          text.textContent = full.slice(0, count + 1);
          frame = requestAnimationFrame(step);
        } else {
          text.textContent = full;
          cursor.hidden = true;
          animated = true;
          frame = 0;
        }
      };

      frame = requestAnimationFrame(step);
    };

    button.addEventListener('click', () => {
      const expanded = panel.dataset.expanded !== 'true';
      setExpanded(expanded);
      if (expanded) type();
      else stop();
    }, { signal });

    signal.addEventListener('abort', stop, { once: true });
  });
}

function initTypeMeta(signal: AbortSignal) {
  const meta = document.querySelector<HTMLElement>('[data-type-meta]');
  const text = meta?.querySelector<HTMLElement>('[data-type-text]');
  const cursor = meta?.querySelector<HTMLElement>('[data-type-cursor]');
  if (!meta || !text || !cursor) return;

  const full = (meta.dataset.text ?? text.textContent ?? '').trim();
  if (!full) return;

  if (reduceMotion()) {
    text.textContent = full;
    cursor.hidden = true;
    return;
  }

  text.textContent = '';
  cursor.hidden = false;

  let frame = 0;
  let index = 0;
  let nextAt = 0;

  const step = (now: number) => {
    if (now < nextAt) {
      frame = requestAnimationFrame(step);
      return;
    }

    const char = full[index] ?? '';
    text.textContent += char;
    index += 1;

    if (index >= full.length) {
      cursor.hidden = true;
      frame = 0;
      return;
    }

    nextAt = now + (char === '·' ? 140 : char === '/' ? 70 : 26);
    frame = requestAnimationFrame(step);
  };

  const start = () => {
    nextAt = performance.now() + 260;
    frame = requestAnimationFrame(step);
  };

  const header = meta.closest<HTMLElement>('[data-reveal]');
  if (!header || header.classList.contains('in')) {
    start();
  } else {
    const observer = new MutationObserver(() => {
      if (!header.classList.contains('in')) return;
      observer.disconnect();
      start();
    });
    observer.observe(header, { attributes: true, attributeFilter: ['class'] });
    signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  }

  signal.addEventListener('abort', () => {
    if (frame) cancelAnimationFrame(frame);
  }, { once: true });
}

function initReading(signal: AbortSignal) {
  const copyText = async (value: string) => {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(value);
        return true;
      } catch {
        // Fall through to the legacy path.
      }
    }

    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '0';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    const copied = document.execCommand('copy');
    textarea.remove();
    return copied;
  };

  document.querySelectorAll<HTMLElement>('.prose pre').forEach((pre) => {
    if (pre.parentElement?.classList.contains('code-block')) return;

    const wrapper = document.createElement('div');
    wrapper.className = 'code-block';
    pre.parentElement?.insertBefore(wrapper, pre);
    wrapper.appendChild(pre);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'code-copy';
    button.textContent = '复制';
    wrapper.appendChild(button);

    button.addEventListener('click', async () => {
      const code = pre.querySelector('code')?.innerText ?? pre.innerText;
      const copied = await copyText(code);
      button.textContent = copied ? '已复制' : '复制失败';

      window.setTimeout(() => {
        button.textContent = '复制';
      }, 1600);
    }, { signal });
  });

  const dialog = document.querySelector<HTMLDialogElement>('.lightbox');
  const dialogImage = dialog?.querySelector<HTMLImageElement>('img');

  document.querySelectorAll<HTMLImageElement>('.prose img').forEach((image) => {
    if (image.closest('a')) return;

    image.classList.add('zoomable');
    image.tabIndex = 0;
    image.setAttribute('role', 'button');
    image.setAttribute('aria-label', image.alt ? `查看大图：${image.alt}` : '查看大图');

    const open = () => {
      if (!dialog || !dialogImage) return;
      dialogImage.src = image.currentSrc || image.src;
      dialogImage.alt = image.alt;
      dialog.showModal();
    };

    image.addEventListener('click', open, { signal });
    image.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open();
      }
    }, { signal });
  });

  dialog?.querySelector('.lightbox-close')?.addEventListener('click', () => dialog?.close(), { signal });
  dialog?.addEventListener('click', (event) => {
    if (event.target === dialog) dialog?.close();
  }, { signal });
}

function initComments(signal: AbortSignal) {
  const container = document.querySelector<HTMLElement>('[data-comments]');
  if (!container || container.dataset.loaded === 'true') return;

  const lightTheme = container.dataset.themeLight ?? 'light';
  const darkTheme = container.dataset.themeDark ?? 'dark';
  const theme = () =>
    document.documentElement.dataset.theme === 'dark' ? darkTheme : lightTheme;

  const script = document.createElement('script');
  script.src = 'https://giscus.app/client.js';
  script.async = true;
  script.crossOrigin = 'anonymous';

  const attributes = [
    'data-repo',
    'data-repo-id',
    'data-category',
    'data-category-id',
    'data-mapping',
    'data-strict',
    'data-reactions-enabled',
    'data-emit-metadata',
    'data-input-position',
    'data-lang',
    'data-loading',
  ];

  attributes.forEach((name) => {
    const value = container.getAttribute(name);
    if (value) script.setAttribute(name, value);
  });

  script.setAttribute('data-theme', theme());

  container.dataset.loaded = 'true';
  container.appendChild(script);

  const syncGiscusTheme = () => {
    const iframe = container.querySelector<HTMLIFrameElement>('iframe.giscus-frame');
    iframe?.contentWindow?.postMessage(
      { giscus: { setConfig: { theme: theme() } } },
      'https://giscus.app',
    );
  };

  document.addEventListener('themechange', syncGiscusTheme, { signal });

  signal.addEventListener('abort', () => {
    container.replaceChildren();
    delete container.dataset.loaded;
  }, { once: true });
}

function init() {
  controller?.abort();
  controller = new AbortController();
  const signal = controller.signal;

  initProgress(signal);
  initReveal(signal);
  initHero(signal);
  initMagnetic(signal);
  initSectionIndex(signal);
  initToc(signal);
  initSummary(signal);
  initTypeMeta(signal);
  initReading(signal);
  initComments(signal);
}

let currentUrl = '';
let initialised = false;

const onPageLoad = () => {
  document.documentElement.classList.add('js');
  document.documentElement.dataset.theme = 'dark';
  if (initialised && currentUrl === location.href) return;
  currentUrl = location.href;
  initialised = true;
  init();
};

type MotionWindow = Window & { __homepageMotion?: boolean };
const motionWindow = window as MotionWindow;

if (!motionWindow.__homepageMotion) {
  motionWindow.__homepageMotion = true;
  document.addEventListener('astro:page-load', onPageLoad);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onPageLoad, { once: true });
  } else {
    onPageLoad();
  }
}
