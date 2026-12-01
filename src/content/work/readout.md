---
title: Readout
summary: 把问卷导出的 Excel/CSV 变成可分享的统计分析报告。
role: 独立开发
year: "2026"
stack: ["TypeScript", "统计", "可视化"]
demo: https://l0vemiku.github.io/Readout/
logo: /projects/readout.svg
repo: https://github.com/l0veMiku/Readout
featured: true
order: 1
---

## 问题

问卷导出的 Excel/CSV 通常要在 Excel、统计脚本和报告工具之间来回搬。Readout 想把这些步骤收进一个浏览器本地的工作流：导入、清洗、统计、出报告。

## 做法

用 TypeScript 在前端完成导入和计算，不依赖后端或账号。自动识别单选、多选、量表、数值和开放题；处理编码、多工作表、平台导出列；提供 Cronbach's α、维度得分、交叉分析、相关分析和区间估计。报告可以导出 HTML 或 PDF，数据默认不离开浏览器。

## 结果

v0.1 原型可用。问卷星、腾讯问卷已用真实导出验证；Qualtrics、Google Forms 做了结构适配。下一步是把真实 API Key 和更多异常数据纳入测试。
