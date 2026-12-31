---
layout: home

hero:
  name: Vue Layerx
  text: '<span class="hero-line"><span class="hero-mute">像</span><span class="hero-key">路由导航</span><span class="hero-mute">一样</span><span class="hero-key">打开弹窗</span></span><span class="hero-line"><span class="hero-mute">像</span><span class="hero-key">普通组件</span><span class="hero-mute">一样</span><span class="hero-key">复用弹窗内容</span></span>'
  tagline: 适配已有 Dialog / Drawer / Popup 组件
  actions:
    - theme: brand
      text: 快速开始
      link: /guide/start/getting-started
    - theme: alt
      text: 用法指南
      link: /guide/basics/usage
    - theme: alt
      text: AI / llms.txt
      link: /llms.txt

features:
  - icon: 🚀
    title: 一行代码唤起
    details: 告别 visible + 模板预埋。open() 传参即开，体验接近路由跳转。
  - icon: ⏳
    title: Promise 式等待结果
    details: await dialog.$confirm()，像调用函数一样拿到确认 / 取消结果，告别事件回调拼装。
    link: /guide/basics/usage#promise-式打开弹窗并等待结果
  - icon: ✂️
    title: 容器与内容彻底解耦
    details: 表单只写业务，Dialog / Drawer 只做外壳。同一内容可弹窗、可抽屉、可页内嵌入。
  - icon: 📋
    title: 向弹层投递插槽
    details: 用熟悉的 &lt;template&gt; 把 footer / header 投递到外层，无需强制 JSX。
  - icon: 🔌
    title: 适配已有组件库
    details: 适配 Element Plus、Naive UI、Ant Design Vue 等现有 Dialog / Drawer，零外部依赖。
  - icon: 🔀
    title: Vue 3 与 Vue 2.7
    details: 同包、同名 API；Vue 2.7 可放心使用；差异见兼容说明。
    link: /guide/start/vue2
  - icon: ✅
    title: 工程级保障
    details: 测试覆盖 100%，支持 SSR；TypeScript 完整类型推导。
  - icon: 🤖
    title: AI / Agent 友好
    details: 提供 llms.txt 索引与 llms-full.txt 全文，含心智模型与防错清单，编码 Agent 可直接消费。
    link: /llms.txt
---
