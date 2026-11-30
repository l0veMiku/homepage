---
title: 这个站是怎么搭的
description: 用 Astro 7 和原生 CSS 搭一个尽量轻的个人主页。
summary: 新站用 Astro 7 和原生 CSS 实现，没有引入 React 或动效库。文章页的目录、阅读进度、代码复制和图片预览都由小脚本完成，内容则放在 Astro 的 content collections 里统一管理。
date: 2026-11-29
tags: ["Astro", "博客"]
---

新主页用 Astro 7 和原生 CSS 搭，没有 React、Tailwind 或动效库。文章页的目录、阅读进度、代码复制和图片预览都是小的原生脚本。

## 结构

```text
src/
  components/
  content/
  pages/
  styles/
```

## 内容

作品和文章都放在 `src/content` 下，用 frontmatter 描述；页面只负责排序和渲染。

```ts
const work = await getCollection('work');
const posts = await getCollection('writing');
```

## 字标

<figure class="brand-figure">
  <img src="/miku-mark-960.webp" alt="江无没有月的字标" />
  <figcaption>字标 / 2026 · 点击查看大图</figcaption>
</figure>

这张图先用透明背景的 WebP。首页展示 320px，文章里点开可以看大图。
