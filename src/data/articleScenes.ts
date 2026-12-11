import qqDaily from './qqDaily.json';

export interface SceneBin {
  a: number;
  b: number;
}

export interface ArticleSceneData {
  mega: string;
  kicker: string;
  topRight: string;
  quote: { lines: string[]; cite: string };
  split: [{ value: string; label: string }, { value: string; label: string }];
  caption: string;
  range: [string, string];
  bins: SceneBin[];
}

interface SceneSeries {
  bins: SceneBin[];
  range: [string, string];
}

interface SceneDefinition {
  mega: string;
  kicker: string;
  topRight: string;
  quote: { lines: string[]; cite: string };
  split: [{ value: string; label: string }, { value: string; label: string }];
  caption: string;
  series: SceneSeries;
  binCount: number;
}

function buildBins(values: SceneBin[], count: number): SceneBin[] {
  const chunk = Math.ceil(values.length / count);
  return Array.from({ length: count }, (_, index) => {
    const from = index * chunk;
    const to = Math.min(values.length, from + chunk);
    let a = 0;
    let b = 0;
    for (let i = from; i < to; i += 1) {
      a += values[i]?.a ?? 0;
      b += values[i]?.b ?? 0;
    }
    return { a, b };
  });
}

const dailySeries: SceneSeries = {
  bins: qqDaily.daily.labels.map((_, index) => ({
    a: qqDaily.daily.private[index] ?? 0,
    b: qqDaily.daily.group[index] ?? 0,
  })),
  range: [qqDaily.daily.labels[0], qqDaily.daily.labels.at(-1) ?? ''],
};

const monthlySeries: SceneSeries = {
  bins: qqDaily.monthly.labels.map((_, index) => ({
    a: qqDaily.monthly.private[index] ?? 0,
    b: qqDaily.monthly.group[index] ?? 0,
  })),
  range: [qqDaily.monthly.labels[0], qqDaily.monthly.labels.at(-1) ?? ''],
};

const definitions: Record<string, SceneDefinition> = {
  messages: {
    mega: '77,922',
    kicker: 'Messages / private & group',
    topRight: 'QQ · 77,922 messages',
    quote: {
      lines: ['悟已往之不谏，', '知来者之可追'],
      cite: '陶渊明《归去来兮辞》· 群聊引用',
    },
    split: [
      { value: '49,146', label: '私聊 · 63.1%' },
      { value: '28,776', label: '群聊 · 36.9%' },
    ],
    caption: '把注意力拆开之后，学习和技术只占表面的一层。',
    series: dailySeries,
    binCount: 84,
  },
  channels: {
    mega: '93.2%',
    kicker: 'Channels / structural break',
    topRight: '904 days · 77,671 messages',
    quote: {
      lines: ['不是每天此消彼长，', '而是阶段换了'],
      cite: '数据结论 · 2026-06 结构换挡',
    },
    split: [
      { value: '6.7%', label: '2026.05 · 私聊主导' },
      { value: '93.2%', label: '2026.06 · 群聊接管' },
    ],
    caption: '日级负相关消失之后，剩下的是阶段差异。',
    series: monthlySeries,
    binCount: 30,
  },
};

export function getArticleScene(scene?: string): ArticleSceneData | null {
  if (!scene) return null;
  const definition = definitions[scene];
  if (!definition) return null;
  return {
    mega: definition.mega,
    kicker: definition.kicker,
    topRight: definition.topRight,
    quote: definition.quote,
    split: definition.split,
    caption: definition.caption,
    range: definition.series.range,
    bins: buildBins(definition.series.bins, definition.binCount),
  };
}