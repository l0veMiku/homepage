/**
 * Generate AI summaries for writing posts with an OpenAI-compatible endpoint.
 *
 * Usage:
 *   npm run generate:summaries
 *   npm run generate:summaries:force
 *
 * Environment:
 *   SUMMARY_API_BASE_URL  default http://127.0.0.1:1234/v1/  (LM Studio)
 *   SUMMARY_API_KEY       default lm-studio
 *   SUMMARY_MODEL         default qwen/qwen3-4b-2507
 *
 * Posts with a manual `summary` field are skipped unless --force is passed,
 * because the UI gives the manual summary priority.
 */

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { generateText } from '@xsai/generate-text';
import { glob } from 'glob';
import matter from 'gray-matter';
import { remark } from 'remark';
import strip from 'strip-markdown';

const CONTENT_GLOB = 'src/content/writing/**/*.md';
const CACHE_FILE = '.cache/summaries-cache.json';
const OUTPUT_FILE = 'src/assets/summaries.json';
const CACHE_VERSION = '1';

const API_BASE_URL = process.env.SUMMARY_API_BASE_URL ?? 'http://127.0.0.1:1234/v1/';
const API_KEY = process.env.SUMMARY_API_KEY ?? 'lm-studio';
const DEFAULT_MODEL = process.env.SUMMARY_MODEL ?? 'qwen/qwen3-4b-2507';

interface PostData {
  slug: string;
  title: string;
  text: string;
  hash: string;
}

interface CacheEntry {
  hash: string;
  title: string;
  summary: string;
  generatedAt: string;
}

interface SummariesCache {
  version: string;
  model: string;
  entries: Record<string, CacheEntry>;
}

interface SummaryOutput {
  title: string;
  summary: string;
}

function parseArgs(): { model: string; force: boolean } {
  const args = process.argv.slice(2);
  let model = DEFAULT_MODEL;
  let force = false;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--model' && args[i + 1]) {
      model = args[i + 1];
      i++;
    } else if (args[i] === '--force') {
      force = true;
    }
  }

  return { model, force };
}

async function loadCache(): Promise<SummariesCache | null> {
  try {
    return JSON.parse(await fs.readFile(CACHE_FILE, 'utf-8')) as SummariesCache;
  } catch {
    return null;
  }
}

async function saveCache(cache: SummariesCache): Promise<void> {
  await fs.mkdir(path.dirname(CACHE_FILE), { recursive: true });
  await fs.writeFile(CACHE_FILE, JSON.stringify(cache, null, 2));
}

async function getPlainText(markdown: string): Promise<string> {
  const result = await remark().use(strip).process(markdown);

  return String(result)
    .replace(/^import\s+.*$/gm, '')
    .replace(/^export\s+.*$/gm, '')
    .replace(/^\s*(TLDR|Introduction|Conclusion|Summary|References?|Footnotes?)\s*$/gim, '')
    .replace(/^[A-Z\s]{4,}$/gm, '')
    .replace(/^\|.*\|$/gm, '')
    .replace(/^:::.*/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

async function checkApiRunning(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL.replace(/\/?$/, '/')}models`);
    return response.ok;
  } catch {
    return false;
  }
}

async function generateSummary(title: string, text: string, model: string): Promise<string> {
  const truncatedText = text.slice(0, 6000);

  const { text: summary } = await generateText({
    apiKey: API_KEY,
    baseURL: API_BASE_URL,
    model,
    messages: [
      {
        role: 'system',
        content:
          '你是一个文章总结助手。请用中文，用 2-3 句话简洁地总结文章的核心内容。只输出总结，不要有任何前缀、解释或思考过程。',
      },
      {
        role: 'user',
        content: `标题：${title}\n\n正文：\n${truncatedText}`,
      },
    ],
    temperature: 0.3,
    maxTokens: 200,
  });

  if (!summary?.trim()) {
    throw new Error('No summary received from LLM response');
  }

  return summary.trim();
}

async function processFile(filePath: string, force: boolean): Promise<PostData | null> {
  const content = await fs.readFile(filePath, 'utf-8');
  const { data: frontmatter, content: body } = matter(content);

  if (frontmatter.draft) return null;
  if (!frontmatter.title) {
    console.warn(`Skipping ${filePath}: no title`);
    return null;
  }
  if (frontmatter.excludeFromSummary === true) return null;
  if (frontmatter.summary && !force) return null;

  return {
    slug: filePath
      .replace(/^src\/content\/writing\//, '')
      .replace(/\.md$/, '')
      .toLowerCase(),
    title: frontmatter.title as string,
    text: await getPlainText(body),
    hash: crypto.createHash('md5').update(content).digest('hex'),
  };
}

async function main(): Promise<void> {
  const { model, force } = parseArgs();
  const startTime = Date.now();

  console.log('=== AI Summary Generator ===');
  console.log(`Model: ${model}`);
  console.log(`API: ${API_BASE_URL}`);

  if (!(await checkApiRunning())) {
    console.error(
      `\nError: LLM API is not running at ${API_BASE_URL}.\n` +
        'Start LM Studio (or set SUMMARY_API_BASE_URL), then run this command again.',
    );
    process.exitCode = 1;
    return;
  }

  let cache = force ? null : await loadCache();
  if (cache && (cache.version !== CACHE_VERSION || cache.model !== model)) {
    console.log('Cache invalidated (model changed); regenerating.');
    cache = null;
  }

  const files = await glob(CONTENT_GLOB);
  if (files.length === 0) {
    console.log('No markdown files found.');
    return;
  }

  const posts = (await Promise.all(files.map((file) => processFile(file, force)))).filter(
    (post): post is PostData => post !== null,
  );

  if (posts.length === 0) {
    await fs.writeFile(OUTPUT_FILE, '{}\n');
    console.log('No posts need summaries (manual summaries are skipped unless --force).');
    return;
  }

  const cachedEntries = cache?.entries ?? {};
  const entries: Record<string, CacheEntry> = {};
  let cached = 0;
  let generated = 0;
  let errors = 0;

  for (const post of posts) {
    const cachedEntry = cachedEntries[post.slug];

    if (cachedEntry && cachedEntry.hash === post.hash) {
      entries[post.slug] = cachedEntry;
      cached++;
      console.log(`cached: ${post.slug}`);
      continue;
    }

    try {
      const summary = await generateSummary(post.title, post.text, model);
      entries[post.slug] = {
        hash: post.hash,
        title: post.title,
        summary,
        generatedAt: new Date().toISOString(),
      };
      generated++;
      console.log(`generated: ${post.slug}`);
    } catch (error) {
      errors++;
      console.error(`error: ${post.slug}`, error);
      if (cachedEntry) entries[post.slug] = cachedEntry;
    }
  }

  await saveCache({ version: CACHE_VERSION, model, entries });

  const output: Record<string, SummaryOutput> = {};
  for (const [slug, entry] of Object.entries(entries)) {
    output[slug] = { title: entry.title, summary: entry.summary };
  }

  await fs.writeFile(OUTPUT_FILE, `${JSON.stringify(output, null, 2)}\n`);

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\nDone in ${elapsed}s — cached: ${cached}, generated: ${generated}, errors: ${errors}`);
  console.log(`Output: ${OUTPUT_FILE}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
