---
title: HoloCard
summary: 把 GitHub、笔记、书影音和作品编译成一张可交换的个人名片。
role: 独立开发
year: "2025"
stack: ["TypeScript", "Vite", "GitHub API"]
demo: https://l0vemiku.github.io/HoloCard/
logo: /projects/holocard.svg
repo: https://github.com/l0veMiku/HoloCard
featured: true
order: 2
---

## 问题

个人资料散在 GitHub、笔记、书影音和作品里，很难变成一张能直接分享、又不会泄露隐私的卡。HoloCard 想把这些数据在本地编译成一张年度名片。

## 做法

同一份 Profile 有年度、求职、同好三种面孔；数据从表单或本地 CSV 进入，按 GitHub 用户名存在浏览器。导出 PNG 或单文件 HTML，不需要服务器。两张卡可以在本机合并成交集卡；导入只读卡内 JSON，不执行脚本，也不上传数据。

## 结果

M2 交换和 M3 多面已完成，线上版可直接试用。token 和数据只留在访问者浏览器里。
