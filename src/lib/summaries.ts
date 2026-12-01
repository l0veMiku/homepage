import type { CollectionEntry } from 'astro:content';
import summaries from '../assets/summaries.json';

export type SummarySource = 'description' | 'ai' | 'auto';

type SummaryData = Record<string, { title: string; summary: string }>;

const data = summaries as SummaryData;
const lowerMap = new Map<string, string>();

for (const key of Object.keys(data)) {
  lowerMap.set(key.toLowerCase(), key);
}

export function getSummary(slug: string): string | null {
  const exact = data[slug]?.summary ?? null;
  if (exact) return exact;

  const originalKey = lowerMap.get(slug.toLowerCase());
  return originalKey ? data[originalKey].summary : null;
}

export function extractTextFromMarkdown(body: string, maxLength = 200): string {
  const text = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/^\s*(?:import|export)\b.*$/gm, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]+\$/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/\*\*|__|\*|_|~~/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return text.length > maxLength ? `${text.slice(0, maxLength).trim()}…` : text;
}

export interface EntrySummary {
  text: string;
  source: SummarySource;
}

/**
 * Priority: manual frontmatter summary > generated AI summary > body excerpt.
 * `description` stays the article lede; `summary` is the collapsible panel.
 */
export function getEntrySummary(entry: CollectionEntry<'writing'>): EntrySummary | null {
  if (entry.data.summary) {
    return { text: entry.data.summary, source: 'description' };
  }

  const ai = getSummary(entry.id);
  if (ai) {
    return { text: ai, source: 'ai' };
  }

  const auto = extractTextFromMarkdown(entry.body ?? '', 200);
  return auto ? { text: auto, source: 'auto' } : null;
}
