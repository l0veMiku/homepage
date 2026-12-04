import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const base = 'https://home39miku.goatcounter.com/';
const out = 'src/data/visits.json';
const windowDays = 30;

const today = new Date();
const labels = [];
for (let i = windowDays - 1; i >= 0; i--) {
  const date = new Date(today);
  date.setUTCDate(date.getUTCDate() - i);
  labels.push(date.toISOString().slice(0, 10));
}
const start = labels[0];
const end = labels[labels.length - 1];
const url = `${base}?period-start=${start}&period-end=${end}`;

const decode = (value) =>
  value
    .replace(/&#34;/g, '"')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

try {
  const html = execFileSync('curl', ['-sS', '--max-time', '20', url], {
    encoding: 'utf8',
    timeout: 25_000,
    maxBuffer: 8 * 1024 * 1024,
  });

  const days = new Map();
  let charts = 0;

  for (const match of html.matchAll(/data-stats="([^"]+)"/g)) {
    const raw = decode(match[1]);
    if (raw === 'null') continue;

    let stats;
    try {
      stats = JSON.parse(raw);
    } catch {
      continue;
    }
    if (!Array.isArray(stats)) continue;
    charts++;

    for (const item of stats) {
      if (!item?.day) continue;
      days.set(item.day, (days.get(item.day) ?? 0) + Number(item.daily ?? 0));
    }
  }

  const pageviews = labels.map((day) => days.get(day) ?? 0);
  const total = pageviews.reduce((sum, count) => sum + count, 0);
  const allTimeMatch = html.match(/<span class="hide js-total">(\d+)<\/span>/);
  const allTime = allTimeMatch ? Number(allTimeMatch[1]) : total;

  const data = {
    updated: new Date().toISOString(),
    source: 'GoatCounter public dashboard',
    windowDays,
    labels,
    pageviews,
    total,
    allTime,
  };

  writeFileSync(out, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`[visits] ${total} views across ${labels.length} days`);
} catch (error) {
  console.warn(`[visits] fetch failed; keeping existing visits.json: ${error.message}`);
}
