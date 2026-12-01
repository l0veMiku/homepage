import { MUSIC_MANIFEST_URL, MUSIC_SOURCE, type MusicGroup, type MusicTrack } from '../data/music';

interface LyricLine {
  time: number;
  text: string;
}

interface TreeEntry {
  path: string;
  type: string;
}

type Mode = 'order' | 'random' | 'loop';

const STORAGE_VOLUME = 'homepage:music:volume';
const STORAGE_MODE = 'homepage:music:mode';
const LYRIC_LINE_HEIGHT = 20;
const LRC_CREDIT = /^(作词|作曲|编曲|制作人|监制|出品|词|曲|lyrics?|composer|producer|arranger)\s*[:：]/i;
const AUDIO_EXTENSIONS: Record<string, true> = {
  '.mp3': true,
  '.flac': true,
  '.m4a': true,
  '.aac': true,
  '.ogg': true,
  '.oga': true,
  '.opus': true,
  '.wav': true,
  '.webm': true,
};
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.svg'];
const GITHUB_TREE_URL = `https://api.github.com/repos/${MUSIC_SOURCE.owner}/${MUSIC_SOURCE.repo}/git/trees/${MUSIC_SOURCE.branch}?recursive=1`;
const JSDELIVR_TREE_URL = `https://data.jsdelivr.com/v1/packages/gh/${MUSIC_SOURCE.owner}/${MUSIC_SOURCE.repo}@${MUSIC_SOURCE.branch}?structure=flat`;

const MODE_LABEL: Record<Mode, string> = {
  order: '顺序播放',
  random: '随机播放',
  loop: '单曲循环',
};

function readMode(): Mode {
  try {
    const value = localStorage.getItem(STORAGE_MODE);
    return value === 'random' || value === 'loop' ? value : 'order';
  } catch {
    return 'order';
  }
}

function readVolume(): number {
  try {
    const raw = localStorage.getItem(STORAGE_VOLUME);
    if (raw === null) return 0.7;
    const value = Number(raw);
    if (Number.isFinite(value) && value >= 0 && value <= 1) return value;
  } catch {
    // Ignore unavailable storage.
  }
  return 0.7;
}

function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore unavailable storage.
  }
}

function readGithubTree(data: unknown): TreeEntry[] | null {
  if (typeof data !== 'object' || data === null) return null;
  if (!('tree' in data) || !Array.isArray(data.tree)) return null;

  const tree: unknown[] = data.tree;
  const entries: TreeEntry[] = [];
  for (const item of tree) {
    if (typeof item !== 'object' || item === null) continue;
    if (!('path' in item) || typeof item.path !== 'string') continue;
    if (!('type' in item) || typeof item.type !== 'string') continue;
    entries.push({ path: item.path, type: item.type });
  }
  return entries;
}

function readJsdelivrTree(data: unknown): TreeEntry[] | null {
  if (typeof data !== 'object' || data === null) return null;
  if (!('files' in data) || !Array.isArray(data.files)) return null;

  const files: unknown[] = data.files;
  const entries: TreeEntry[] = [];
  for (const item of files) {
    if (typeof item !== 'object' || item === null) continue;
    if (!('name' in item) || typeof item.name !== 'string') continue;
    entries.push({ path: item.name.replace(/^\/+/, ''), type: 'blob' });
  }
  return entries;
}

async function fetchTree(): Promise<TreeEntry[]> {
  try {
    const response = await fetch(GITHUB_TREE_URL, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
    });
    if (response.ok) {
      const entries = readGithubTree(await response.json());
      if (entries) return entries;
    }
  } catch {
    // Fall through to the jsDelivr mirror.
  }

  const response = await fetch(JSDELIVR_TREE_URL, { cache: 'no-store' });
  if (!response.ok) throw new Error(`jsDelivr ${response.status}`);
  const entries = readJsdelivrTree(await response.json());
  if (!entries) throw new Error('Invalid jsDelivr tree');
  return entries;
}

function buildGroups(entries: TreeEntry[]): MusicGroup[] {
  const root = MUSIC_SOURCE.path.replace(/^\/+|\/+$/g, '');
  const prefix = root ? `${root}/` : '';
  const audioFiles: string[] = [];
  const images = new Map<string, string>();
  const lyrics = new Map<string, string>();

  for (const entry of entries) {
    if (entry.type !== 'blob' || !entry.path.startsWith(prefix)) continue;
    const rel = entry.path.slice(prefix.length);
    if (!rel) continue;
    const dot = rel.lastIndexOf('.');
    const ext = dot >= 0 ? rel.slice(dot).toLowerCase() : '';
    if (AUDIO_EXTENSIONS[ext] === true) audioFiles.push(rel);
    else if (IMAGE_EXTENSIONS.includes(ext)) images.set(rel.toLowerCase(), rel);
    else if (ext === '.lrc') lyrics.set(rel.toLowerCase(), rel);
  }

  audioFiles.sort((a, b) => a.localeCompare(b, 'zh-Hans-CN', { numeric: true, sensitivity: 'base' }));

  const baseUrl = MUSIC_SOURCE.baseUrl.replace(/\/+$/, '');
  const fileUrl = (rel: string) => `${baseUrl}/${rel.split('/').map(encodeURIComponent).join('/')}`;
  const groups = new Map<string, MusicTrack[]>();

  for (const rel of audioFiles) {
    const segments = rel.split('/');
    const filename = segments.pop() ?? rel;
    const dir = segments.join('/');
    const dot = filename.lastIndexOf('.');
    const base = dot >= 0 ? filename.slice(0, dot) : filename;
    const groupTitle = dir === '' ? 'GitHub 音乐' : dir.split('/').join(' / ');
    const name = base.replace(/^\s*\d{1,3}\s*[-._)\]]\s*/, '').trim() || base;
    const dirPrefix = dir ? `${dir}/` : '';
    let pic = '';

    for (const candidate of ['cover', 'folder', 'front', base]) {
      for (const ext of IMAGE_EXTENSIONS) {
        const found = images.get(`${dirPrefix}${candidate}${ext}`.toLowerCase());
        if (found) {
          pic = fileUrl(found);
          break;
        }
      }
      if (pic) break;
    }

    const lrcFile = lyrics.get(`${dirPrefix}${base}.lrc`.toLowerCase());
    const track: MusicTrack = {
      name,
      artist: dir === '' ? '' : groupTitle,
      url: fileUrl(rel),
      pic,
      lrc: lrcFile ? fileUrl(lrcFile) : '',
    };

    if (!groups.has(groupTitle)) groups.set(groupTitle, []);
    groups.get(groupTitle)?.push(track);
  }

  return [...groups.entries()]
    .map(([title, tracks]) => ({ title, tracks }))
    .sort((a, b) => {
      if (a.title === 'GitHub 音乐') return -1;
      if (b.title === 'GitHub 音乐') return 1;
      return a.title.localeCompare(b.title, 'zh-Hans-CN', { numeric: true, sensitivity: 'base' });
    });
}

function parseManifest(data: unknown): MusicGroup[] {
  if (typeof data !== 'object' || data === null) return [];
  if (!('groups' in data) || !Array.isArray(data.groups)) return [];

  const groups: unknown[] = data.groups;
  return groups.flatMap((group): MusicGroup[] => {
    if (typeof group !== 'object' || group === null) return [];
    if (!('title' in group) || typeof group.title !== 'string') return [];
    if (!('tracks' in group) || !Array.isArray(group.tracks)) return [];

    const tracks: unknown[] = group.tracks;
    const parsedTracks = tracks.flatMap((track): MusicTrack[] => {
      if (typeof track !== 'object' || track === null) return [];
      if (!('name' in track) || typeof track.name !== 'string') return [];
      if (!('url' in track) || typeof track.url !== 'string') return [];
      return [{
        name: track.name,
        artist: 'artist' in track && typeof track.artist === 'string' ? track.artist : '',
        url: track.url,
        pic: 'pic' in track && typeof track.pic === 'string' ? track.pic : '',
        lrc: 'lrc' in track && typeof track.lrc === 'string' ? track.lrc : '',
      }];
    });

    return parsedTracks.length > 0 ? [{ title: group.title, tracks: parsedTracks }] : [];
  });
}

async function loadGroups(): Promise<MusicGroup[]> {
  try {
    const response = await fetch(MUSIC_MANIFEST_URL, { cache: 'no-store' });
    if (response.ok) {
      const groups = parseManifest(await response.json());
      if (groups.length > 0) return groups;
    }
  } catch {
    // Fall through to the GitHub tree.
  }

  return buildGroups(await fetchTree());
}

function parseLrc(text: string): LyricLine[] {
  const lines: LyricLine[] = [];

  for (const raw of text.split(/\r?\n/)) {
    const stamps = [...raw.matchAll(/\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g)];
    if (stamps.length === 0) continue;

    const content = raw.replace(/\[[^\]]*\]/g, '').trim();
    if (!content || LRC_CREDIT.test(content)) continue;

    for (const stamp of stamps) {
      const minutes = Number(stamp[1]);
      const seconds = Number(stamp[2]);
      const fraction = (stamp[3] ?? '0').padEnd(3, '0');
      lines.push({
        time: (minutes * 60 + seconds) * 1000 + Number(fraction),
        text: content,
      });
    }
  }

  return lines.sort((a, b) => a.time - b.time);
}

function formatTime(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}

function showSvg(element: SVGElement, visible: boolean): void {
  element.style.display = visible ? '' : 'none';
}

function initMusicPlayer(): void {
  const root = document.querySelector<HTMLElement>('[data-music-player]');
  if (!root || root.dataset.ready === 'true') return;

  const find = <T extends Element>(selector: string): T => {
    const element = root.querySelector<T>(selector);
    if (!element) throw new Error(`Music player is missing ${selector}`);
    return element;
  };

  const audio = find<HTMLAudioElement>('[data-music-audio]');
  const toggle = find<HTMLButtonElement>('[data-music-toggle]');
  const dot = find<HTMLElement>('[data-music-dot]');
  const panel = find<HTMLElement>('[data-music-panel]');
  const closeButton = find<HTMLButtonElement>('[data-music-close]');
  const coverImg = find<HTMLImageElement>('[data-music-cover-img]');
  const coverFallback = find<SVGElement>('.music-cover-fallback');
  const trackEl = find<HTMLElement>('[data-music-track]');
  const artistEl = find<HTMLElement>('[data-music-artist]');
  const lyricsEl = find<HTMLElement>('[data-music-lyrics]');
  const lyricsInner = find<HTMLElement>('[data-music-lyrics-inner]');
  const currentEl = find<HTMLElement>('[data-music-current]');
  const durationEl = find<HTMLElement>('[data-music-duration]');
  const seek = find<HTMLInputElement>('[data-music-seek]');
  const playButton = find<HTMLButtonElement>('[data-music-play]');
  const prevButton = find<HTMLButtonElement>('[data-music-prev]');
  const nextButton = find<HTMLButtonElement>('[data-music-next]');
  const modeButton = find<HTMLButtonElement>('[data-music-mode]');
  const muteButton = find<HTMLButtonElement>('[data-music-mute]');
  const volume = find<HTMLInputElement>('[data-music-volume]');
  const tabs = find<HTMLElement>('[data-music-tabs]');
  const list = find<HTMLElement>('[data-music-list]');
  const status = find<HTMLElement>('[data-music-status]');
  const statusText = find<HTMLElement>('[data-music-status-text]');
  const retryButton = find<HTMLButtonElement>('[data-music-retry]');
  const playIcon = find<SVGElement>('[data-play-icon]');
  const pauseIcon = find<SVGElement>('[data-pause-icon]');
  const loadingIcon = find<SVGElement>('[data-loading-icon]');
  const modeOrder = find<SVGElement>('[data-mode-order]');
  const modeShuffle = find<SVGElement>('[data-mode-shuffle]');
  const modeRepeat = find<SVGElement>('[data-mode-repeat]');
  const volumeIcon = find<SVGElement>('[data-volume-icon]');
  const muteIcon = find<SVGElement>('[data-mute-icon]');

  root.dataset.ready = 'true';
  const playerRoot = root;

  let groups: MusicGroup[] = [];
  let flat: MusicTrack[] = [];
  let activeGroup = 0;
  let current = -1;
  let loadedList = false;
  let listPromise: Promise<void> | null = null;
  let panelOpen = false;
  let mode: Mode = readMode();
  let lastVolume = readVolume();
  let lyricLines: LyricLine[] = [];
  let lyricIndex = -2;
  let lyricToken = 0;

  audio.volume = lastVolume;
  volume.value = String(Math.round(lastVolume * 100));

  function setStatus(message: string, retryVisible = false): void {
    status.hidden = message === '';
    statusText.textContent = message;
    retryButton.hidden = !retryVisible;
  }

  function applyMode(): void {
    showSvg(modeOrder, mode === 'order');
    showSvg(modeShuffle, mode === 'random');
    showSvg(modeRepeat, mode === 'loop');
    modeButton.setAttribute('aria-label', MODE_LABEL[mode]);
    modeButton.title = MODE_LABEL[mode];
  }

  function updateVolumeUi(): void {
    const silent = audio.muted || audio.volume === 0;
    showSvg(volumeIcon, !silent);
    showSvg(muteIcon, silent);
    muteButton.setAttribute('aria-label', silent ? '取消静音' : '静音');
    muteButton.title = silent ? '取消静音' : '静音';
    volume.value = String(Math.round((silent ? 0 : audio.volume) * 100));
    volume.style.setProperty('--fill', `${(silent ? 0 : audio.volume) * 100}%`);
  }

  function updatePlayUi(): void {
    const loading = playButton.dataset.loading === 'true';
    const playing = !audio.paused && !audio.ended;

    showSvg(playIcon, !loading && !playing);
    showSvg(pauseIcon, !loading && playing);
    showSvg(loadingIcon, loading);

    playButton.setAttribute('aria-label', loading ? '加载中' : playing ? '暂停' : '播放');
    playButton.title = loading ? '加载中' : playing ? '暂停' : '播放';
    playerRoot.dataset.playing = String(playing);
    dot.hidden = !playing;
  }

  function updateTrack(track: MusicTrack): void {
    trackEl.textContent = track.name || '未知曲目';
    artistEl.textContent = track.artist || '未知艺术家';

    if (track.pic) {
      coverImg.src = track.pic;
      coverImg.hidden = false;
      coverFallback.style.display = 'none';
    } else {
      coverImg.hidden = true;
      coverImg.removeAttribute('src');
      coverFallback.style.display = '';
    }
  }

  function updateLyric(time: number): void {
    if (lyricLines.length === 0) return;

    let index = -1;
    for (let i = 0; i < lyricLines.length; i += 1) {
      if (lyricLines[i].time <= time * 1000 + 50) index = i;
      else break;
    }

    if (index === lyricIndex) return;
    lyricIndex = index;

    const offset = Math.max(0, index - 1);
    lyricsInner.style.transform = `translateY(${-offset * LYRIC_LINE_HEIGHT}px)`;
    const lines = lyricsInner.children;
    for (let i = 0; i < lines.length; i += 1) {
      lines[i].classList.toggle('current', i === index);
    }
  }

  function updateProgress(): void {
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    const time = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
    const percent = duration > 0 ? Math.min(100, (time / duration) * 100) : 0;

    seek.value = String(Math.round(percent * 10));
    seek.style.setProperty('--fill', `${percent}%`);
    currentEl.textContent = formatTime(time);
    durationEl.textContent = formatTime(duration);

    if (duration > 0) {
      seek.disabled = false;
      seek.setAttribute('aria-valuetext', `${formatTime(time)} / ${formatTime(duration)}`);
    }

    updateLyric(time);
  }

  async function loadLyrics(track: MusicTrack): Promise<void> {
    const token = ++lyricToken;
    lyricLines = [];
    lyricIndex = -2;
    lyricsEl.dataset.empty = 'true';
    lyricsInner.replaceChildren();
    lyricsInner.style.transform = 'translateY(0)';

    const placeholder = document.createElement('p');
    placeholder.textContent = '暂无歌词';
    lyricsInner.append(placeholder);

    if (!track.lrc) return;

    try {
      const response = await fetch(track.lrc);
      if (!response.ok) return;
      const text = await response.text();
      if (token !== lyricToken) return;

      const lines = parseLrc(text);
      if (lines.length === 0) return;

      lyricLines = lines;
      lyricsEl.dataset.empty = 'false';
      const fragment = document.createDocumentFragment();
      for (const line of lines) {
        const element = document.createElement('p');
        element.textContent = line.text;
        fragment.append(element);
      }
      lyricsInner.replaceChildren(fragment);
      updateLyric(audio.currentTime);
    } catch {
      // Keep the placeholder when the lyric cannot be fetched.
    }
  }

  function playIndex(index: number): void {
    const track = flat[index];
    if (!track) return;

    if (index === current) {
      if (audio.paused) {
        void audio.play().catch(() => {
          playButton.dataset.loading = 'false';
          updatePlayUi();
          setStatus('无法播放这首曲目。');
        });
      } else {
        audio.pause();
      }
      return;
    }

    current = index;
    setStatus('');
    audio.src = track.url;
    audio.load();
    playButton.dataset.loading = 'true';
    updatePlayUi();
    seek.disabled = true;
    seek.value = '0';
    seek.style.setProperty('--fill', '0%');
    currentEl.textContent = '0:00';
    durationEl.textContent = '0:00';
    updateTrack(track);
    void loadLyrics(track);
    renderList();

    try {
      const promise = audio.play();
      if (promise) {
        void promise.catch(() => {
          playButton.dataset.loading = 'false';
          updatePlayUi();
          setStatus('无法播放这首曲目。');
        });
      }
    } catch {
      playButton.dataset.loading = 'false';
      updatePlayUi();
      setStatus('无法播放这首曲目。');
    }
  }

  function nextTrack(): void {
    if (flat.length === 0) return;

    if (mode === 'random' && flat.length > 1) {
      let next = current;
      while (next === current) next = Math.floor(Math.random() * flat.length);
      playIndex(next);
      return;
    }

    playIndex((current + 1) % flat.length);
  }

  function prevTrack(): void {
    if (flat.length === 0) return;

    if (current < 0) {
      playIndex(0);
      return;
    }

    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      updateProgress();
      return;
    }

    playIndex((current - 1 + flat.length) % flat.length);
  }

  function togglePlay(): void {
    if (!loadedList) {
      void ensureList();
      return;
    }

    if (current < 0) {
      playIndex(0);
      return;
    }

    if (audio.paused) {
      void audio.play().catch(() => setStatus('无法播放这首曲目。'));
    } else {
      audio.pause();
    }
  }

  function renderTabs(): void {
    tabs.replaceChildren();

    groups.forEach((group, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'music-tab';
      button.textContent = group.title;
      button.setAttribute('aria-pressed', String(index === activeGroup));
      button.addEventListener('click', () => {
        activeGroup = index;
        renderTabs();
        renderList();
      });
      tabs.append(button);
    });
  }

  function renderList(): void {
    list.replaceChildren();

    const group = groups[activeGroup];
    if (!group) return;

    let start = 0;
    for (let i = 0; i < activeGroup; i += 1) start += groups[i].tracks.length;

    group.tracks.forEach((track, localIndex) => {
      const globalIndex = start + localIndex;
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'music-row';
      if (globalIndex === current) row.setAttribute('aria-current', 'true');

      const indexEl = document.createElement('span');
      indexEl.className = 'music-row-index';
      indexEl.textContent = String(localIndex + 1).padStart(2, '0');

      const titleEl = document.createElement('span');
      titleEl.className = 'music-row-title';
      titleEl.textContent = track.name;

      const rowArtist = document.createElement('span');
      rowArtist.className = 'music-row-artist';
      rowArtist.textContent = track.artist;

      row.append(indexEl, titleEl, rowArtist);
      row.addEventListener('click', () => playIndex(globalIndex));
      list.append(row);
    });
  }

  function ensureList(): Promise<void> {
    if (loadedList) return Promise.resolve();
    if (listPromise) return listPromise;

    listPromise = (async () => {
      setStatus('正在读取音乐…');
      try {
        const nextGroups = await loadGroups();

        if (nextGroups.length === 0) {
          setStatus(`GitHub 的 ${MUSIC_SOURCE.path} 里还没有音频。`, true);
          return;
        }

        groups = nextGroups;
        flat = [];
        groups.forEach((group) => {
          group.tracks.forEach((track) => {
            flat.push(track);
          });
        });

        loadedList = true;
        activeGroup = 0;
        setStatus('');
        renderTabs();
        renderList();
      } catch {
        setStatus('无法读取 GitHub 音乐目录。', true);
      }
    })().finally(() => {
      listPromise = null;
    });

    return listPromise;
  }

  function setPanel(open: boolean, focus = true): void {
    if (panelOpen === open) return;
    panelOpen = open;
    toggle.setAttribute('aria-expanded', String(open));

    if (open) {
      panel.hidden = false;
      panel.dataset.open = 'false';
      requestAnimationFrame(() => {
        if (panelOpen) panel.dataset.open = 'true';
      });
      void ensureList();
      if (focus) closeButton.focus();
      return;
    }

    panel.dataset.open = 'false';
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      panel.hidden = true;
    } else {
      window.setTimeout(() => {
        if (!panelOpen) panel.hidden = true;
      }, 180);
    }
    if (focus) toggle.focus();
  }

  toggle.addEventListener('click', () => setPanel(!panelOpen));
  closeButton.addEventListener('click', () => setPanel(false));

  document.addEventListener('pointerdown', (event) => {
    if (!panelOpen) return;
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (panel.contains(target) || toggle.contains(target)) return;
    setPanel(false, false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && panelOpen) setPanel(false);
  });

  playButton.addEventListener('click', togglePlay);
  prevButton.addEventListener('click', prevTrack);
  nextButton.addEventListener('click', nextTrack);

  modeButton.addEventListener('click', () => {
    mode = mode === 'order' ? 'random' : mode === 'random' ? 'loop' : 'order';
    writeStorage(STORAGE_MODE, mode);
    applyMode();
  });

  muteButton.addEventListener('click', () => {
    if (audio.muted || audio.volume === 0) {
      audio.muted = false;
      audio.volume = lastVolume > 0 ? lastVolume : 0.7;
    } else {
      lastVolume = audio.volume;
      audio.muted = true;
    }
    updateVolumeUi();
  });

  volume.addEventListener('input', () => {
    const nextVolume = Number(volume.value) / 100;
    lastVolume = nextVolume;
    audio.muted = false;
    audio.volume = nextVolume;
    writeStorage(STORAGE_VOLUME, String(nextVolume));
    updateVolumeUi();
  });

  seek.addEventListener('input', () => {
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const percent = Number(seek.value) / 1000;
    audio.currentTime = percent * audio.duration;
    seek.style.setProperty('--fill', `${percent * 100}%`);
    currentEl.textContent = formatTime(audio.currentTime);
    updateLyric(audio.currentTime);
  });

  retryButton.addEventListener('click', () => {
    loadedList = false;
    groups = [];
    flat = [];
    activeGroup = 0;
    current = -1;
    tabs.replaceChildren();
    list.replaceChildren();
    setStatus('');
    void ensureList();
  });

  coverImg.addEventListener('error', () => {
    coverImg.hidden = true;
    coverFallback.style.display = '';
  });

  audio.addEventListener('loadstart', () => {
    playButton.dataset.loading = 'true';
    updatePlayUi();
  });

  audio.addEventListener('playing', () => {
    playButton.dataset.loading = 'false';
    setStatus('');
    updatePlayUi();
  });

  audio.addEventListener('canplay', () => {
    if (playButton.dataset.loading === 'true') {
      playButton.dataset.loading = 'false';
      updatePlayUi();
    }
  });

  audio.addEventListener('waiting', () => {
    playButton.dataset.loading = 'true';
    updatePlayUi();
  });

  audio.addEventListener('play', updatePlayUi);
  audio.addEventListener('pause', updatePlayUi);

  audio.addEventListener('timeupdate', updateProgress);
  audio.addEventListener('durationchange', updateProgress);
  audio.addEventListener('loadedmetadata', updateProgress);
  audio.addEventListener('seeked', updateProgress);

  audio.addEventListener('ended', () => {
    if (flat.length === 0) return;
    if (mode === 'loop') {
      audio.currentTime = 0;
      void audio.play();
      return;
    }
    nextTrack();
  });

  audio.addEventListener('error', () => {
    playButton.dataset.loading = 'false';
    updatePlayUi();
    setStatus('无法播放这首曲目。');
  });

  audio.addEventListener('volumechange', updateVolumeUi);

  applyMode();
  updateVolumeUi();
  updatePlayUi();
  updateProgress();
  setStatus('');
}

document.addEventListener('astro:page-load', initMusicPlayer);

if (document.readyState === 'complete') {
  initMusicPlayer();
} else {
  document.addEventListener('DOMContentLoaded', initMusicPlayer, { once: true });
}
