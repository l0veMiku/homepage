---
title: RAG QA Generator
summary: 从文档自动生成知识库问答。
role: 工具实验
year: "2025"
stack: ["Python", "RAG", "LLM"]
repo: https://github.com/l0veMiku/RAG-QA-Generator
featured: true
order: 3
---

## 问题

给 RAG 系统准备高质量问答对，通常比搭检索链更耗时间。这个工具把文档读取、问答生成和入库串成一条可重复的流程。

## 做法

基于开源项目做二次开发，保留可替换的模型与向量库接口；重点放在生成结果的结构化、去重和可回查。

## 结果

用于个人知识库的实验管线。后续会补上生成质量评估，而不是只看生成了多少条。
