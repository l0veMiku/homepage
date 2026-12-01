export interface MusicTrack {
  name: string;
  artist: string;
  url: string;
  pic: string;
  lrc: string;
}

export interface MusicGroup {
  title: string;
  tracks: MusicTrack[];
}

/**
 * 播放器运行时扫描这个 GitHub 仓库目录。
 * 音源在站点自己的 public/music/，所以 baseUrl 是站内路径。
 *
 * 独立音乐仓库示例：
 * owner: 'l0veMiku', repo: 'music', branch: 'main', path: 'tracks',
 * baseUrl: 'https://cdn.jsdelivr.net/gh/l0veMiku/music@main/tracks'
 */
export const MUSIC_MANIFEST_URL = '/music/manifest.json';

export const MUSIC_SOURCE = {
  owner: 'l0veMiku',
  repo: 'homepage',
  branch: 'main',
  path: 'public/music',
  baseUrl: '/music',
} as const;
