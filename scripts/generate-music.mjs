import { createHash } from 'node:crypto';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, sep } from 'node:path';
import { parseFile } from 'music-metadata';

const ROOT = join(process.cwd(), 'public', 'music');
const COVERS = join(process.cwd(), 'public', 'music-covers');
const MANIFEST = join(ROOT, 'manifest.json');
const AUDIO_EXT = new Set(['.mp3', '.flac', '.m4a', '.aac', '.ogg', '.oga', '.opus', '.wav', '.webm']);
const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.svg']);
const ROOT_GROUP = '本地音乐';

const byName = (a, b) => a.localeCompare(b, 'zh-Hans-CN', { numeric: true, sensitivity: 'base' });

async function walk(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }

  const files = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(full));
    else if (entry.isFile()) files.push(full);
  }
  return files;
}

function urlFor(file) {
  const rel = relative(ROOT, file);
  return `/music/${rel.split(sep).map(encodeURIComponent).join('/')}`;
}

function titleFromFile(file) {
  const raw = basename(file, extname(file));
  return raw.replace(/^\s*\d{1,3}\s*[-._)\]]\s*/, '').trim() || raw;
}

function coverExtension(format) {
  const mime = String(format ?? '').toLowerCase();
  if (mime.includes('png')) return '.png';
  if (mime.includes('webp')) return '.webp';
  if (mime.includes('gif')) return '.gif';
  return '.jpg';
}

async function main() {
  await mkdir(ROOT, { recursive: true });
  await rm(COVERS, { recursive: true, force: true });
  await mkdir(COVERS, { recursive: true });

  const files = (await walk(ROOT)).sort(byName);
  const audioFiles = files.filter((file) => AUDIO_EXT.has(extname(file).toLowerCase()));
  const imageByPath = new Map(
    files
      .filter((file) => IMAGE_EXT.has(extname(file).toLowerCase()))
      .map((file) => [file.toLowerCase(), file]),
  );
  const lrcByPath = new Map(
    files
      .filter((file) => extname(file).toLowerCase() === '.lrc')
      .map((file) => [file.toLowerCase(), file]),
  );

  const groups = new Map();

  for (const file of audioFiles) {
    const dir = dirname(file);
    const relDir = relative(ROOT, dir);
    const groupTitle = relDir === '' ? ROOT_GROUP : relDir.split(sep).join(' / ');
    const rel = relative(ROOT, file);
    const base = basename(file, extname(file));

    let common = {};
    try {
      const metadata = await parseFile(file);
      common = metadata.common;
    } catch (error) {
      console.warn(`[music] cannot read tags: ${rel} (${error instanceof Error ? error.message : error})`);
    }

    const title = String(common.title ?? '').trim() || titleFromFile(file);
    const artist = String(common.artist ?? common.albumartist ?? '').trim()
      || (relDir === '' ? '' : groupTitle);

    let pic = '';
    const picture = common.picture?.[0];
    if (picture) {
      const name = `${createHash('sha1').update(rel).digest('hex').slice(0, 16)}${coverExtension(picture.format)}`;
      await writeFile(join(COVERS, name), picture.data);
      pic = `/music-covers/${name}`;
    }

    if (!pic) {
      for (const candidate of ['cover', 'folder', 'front', base]) {
        for (const ext of IMAGE_EXT) {
          const found = imageByPath.get(join(dir, candidate + ext).toLowerCase());
          if (found) {
            pic = urlFor(found);
            break;
          }
        }
        if (pic) break;
      }
    }

    const lrcFile = lrcByPath.get(join(dir, base + '.lrc').toLowerCase());
    const track = {
      name: title,
      artist,
      url: urlFor(file),
      pic,
      lrc: lrcFile ? urlFor(lrcFile) : '',
    };

    if (!groups.has(groupTitle)) groups.set(groupTitle, []);
    groups.get(groupTitle).push(track);
  }

  const output = [...groups.entries()]
    .map(([title, tracks]) => ({ title, tracks }))
    .sort((a, b) => {
      if (a.title === ROOT_GROUP) return -1;
      if (b.title === ROOT_GROUP) return 1;
      return byName(a.title, b.title);
    });

  await writeFile(MANIFEST, `${JSON.stringify({ groups: output }, null, 2)}\n`);
  console.log(`[music] ${output.length} group(s), ${audioFiles.length} track(s)`);
}

await main();
