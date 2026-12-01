# GitHub 音乐

当前包含 1 首公有领域曲目：Scott Joplin —《The Entertainer》。来源与许可见 [CREDITS.md](./CREDITS.md)。

音乐文件放在这个 GitHub 目录。线上构建（GitHub Actions 的 `npm run build`）会扫描仓库里的 `public/music/`，生成 `manifest.json`，播放器读取部署后的清单。

本地 `npm run dev` 不自动扫描；播放器会先读已生成的清单，读不到就回退到运行时扫描 GitHub 仓库目录。

支持：`.mp3` `.flac` `.m4a` `.aac` `.ogg` `.opus` `.wav` `.webm`

- 子文件夹会变成一个歌单分组，例如 `public/music/Pink Floyd/01.mp3`。
- 标题、歌手优先读 ID3 标签；没有标签时标题取文件名，歌手取文件夹名。
- 歌词：同一目录下的同名 `.lrc`，例如 `01.mp3` + `01.lrc`。
- 封面：优先内嵌封面；也可以放同目录的 `cover.jpg` / `folder.jpg` / 同名 `.jpg` / `.svg`。
- 加完文件后 push 到 GitHub；等 Actions 构建/Pages 部署完成，在播放器里点“重试”或刷新。

需要手动生成本地清单时运行 `npm run generate:music`。

要改用独立的 GitHub 音乐仓库，改 `src/data/music.ts` 里的 `MUSIC_SOURCE`（owner / repo / branch / path / baseUrl），运行时回退会扫它。
