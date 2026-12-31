---
layout: home

hero:
  name: Vue Layerx
  text: '<span class="hero-en-line">Open dialogs like routing</span><span class="hero-en-line hero-en-phrase"><span>Reuse dialog content</span><span>as regular components</span></span>'
  tagline: Adapt your existing Dialog / Drawer / Popup components
  actions:
    - theme: brand
      text: Get Started
      link: /en/guide/start/getting-started
    - theme: alt
      text: Comparison
      link: /en/guide/start/comparison
    - theme: alt
      text: AI / llms.txt
      link: /llms.txt

features:
  - icon: 🚀
    title: Open with one line
    details: No more visible + template placeholders. Pass parameters to open() and it works like route navigation.
  - icon: ⏳
    title: Await results with Promises
    details: await dialog.$confirm() returns confirm / cancel like a function call—no event-callback glue.
    link: /en/guide/basics/usage#open-with-a-promise-and-await-the-result
  - icon: ✂️
    title: Container and content fully decoupled
    details: Forms only contain business logic; Dialog / Drawer only act as the shell. The same content can be shown in a dialog, a drawer, or embedded in the page.
  - icon: 📋
    title: Deliver slots to the layer
    details: Use the familiar &lt;template&gt; to pass footer / header to the outer layer, without forcing JSX.
  - icon: 🔌
    title: Works with existing component libraries
    details: Adapts existing Dialog / Drawer components from Element Plus, Naive UI, Ant Design Vue and more, with zero external dependencies.
  - icon: 🔀
    title: Vue 3 and Vue 2.7
    details: Same package, same API names. Safe for Vue 2.7; see the compatibility notes for differences.
    link: /en/guide/start/vue2
  - icon: ✅
    title: Engineering-grade quality
    details: 100% test coverage, SSR support, and full TypeScript type inference.
  - icon: 🤖
    title: AI / Agent friendly
    details: Ships llms.txt index and llms-full.txt with mental model and pitfalls so coding agents can consume the docs directly.
    link: /llms.txt
---
