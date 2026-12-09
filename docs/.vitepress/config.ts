import { defineConfig } from 'vitepress'
import { resolve } from 'node:path'
import playgroundLinks from '../shared/playground-links.json'

// 文档站地址以 package.json#homepage 为唯一配置源
// 本地 dev/preview 用 '/'；CI 从 homepage 派生 DOCS_BASE 注入
const base = process.env.DOCS_BASE || '/'
const demosVue3Link = process.env.DOCS_BASE
  ? '/demos/vue3/'
  : 'http://localhost:5173'
const demosVue2Link = process.env.DOCS_BASE
  ? '/demos/vue2/'
  : 'http://localhost:5174'

const sharedNav = [
  {
    text: 'Demos',
    items: [
      { text: 'Vue 3 + Element Plus', link: demosVue3Link, target: '_blank' },
      { text: 'Vue 2.7 + Element UI', link: demosVue2Link, target: '_blank' },
    ],
  },
  {
    text: 'Playground',
    items: [
      { text: 'Element Plus', link: playgroundLinks.elementPlus, target: '_blank' },
      { text: 'Vuetify', link: playgroundLinks.vuetify, target: '_blank' },
    ],
  },
]

export default defineConfig({
  title: 'Vue Layerx',
  description: '让弹窗组件通过命令方式调用',
  lang: 'zh-CN',
  base,
  cleanUrls: true,
  srcExclude: ['shared/**'],
  locales: {
    root: { label: '简体中文', lang: 'zh-CN' },
    en: {
      label: 'English',
      lang: 'en-US',
      link: '/en/',
      description: 'Summon dialogs imperatively, like routing',
      themeConfig: {
        nav: [
          {
            text: 'Docs',
            items: [
              { text: 'Getting Started', link: '/en/guide/start/getting-started' },
              { text: 'Usage', link: '/en/guide/basics/usage' },
              { text: 'Cookbook', link: '/en/guide/cookbook/action-dual-host' },
              { text: 'API', link: '/en/guide/reference/api' },
              { text: 'Changelog', link: '/en/changelog' },
            ],
          },
          ...sharedNav,
        ],
        sidebar: {
          '/en/guide/': [
            {
              text: 'Start',
              items: [
                { text: 'Getting Started', link: '/en/guide/start/getting-started' },
                { text: 'Comparison', link: '/en/guide/start/comparison' },
                { text: 'Vue 2.7', link: '/en/guide/start/vue2' },
              ],
            },
            {
              text: 'Guide',
              items: [
                { text: 'Usage', link: '/en/guide/basics/usage' },
                { text: 'Context & Lifecycle', link: '/en/guide/basics/context-lifecycle' },
                { text: 'Adapter', link: '/en/guide/basics/adapter' },
              ],
            },
            {
              text: 'Cookbook',
              items: [
                { text: 'Dual-Host Action Area', link: '/en/guide/cookbook/action-dual-host' },
                { text: 'Form & Approval Workflow', link: '/en/guide/cookbook/form-workflow' },
                { text: 'Nested Self-Referencing Detail', link: '/en/guide/cookbook/nested-self' },
                { text: 'Dynamic Content', link: '/en/guide/cookbook/dynamic-content' },
              ],
            },
            {
              text: 'Reference',
              items: [
                { text: 'API', link: '/en/guide/reference/api' },
                { text: 'SSR & Limitations', link: '/en/guide/reference/ssr' },
                { text: 'Testing & Coverage', link: '/en/guide/reference/testing' },
              ],
            },
            {
              text: 'More',
              items: [
                { text: 'Why Imperative Dialogs', link: '/en/guide/extra/why-imperative' },
                { text: 'Container & Content Design Philosophy', link: '/en/guide/extra/split-container-content' },
                { text: 'Deep Dive: Layer Config System', link: '/en/guide/extra/layer-config-system' },
              ],
            },
          ],
        },
      },
    },
  },
  // /demos/* 由 site:build 在 docs 构建后拷入，VitePress 源树里不存在对应页面
  ignoreDeadLinks: [/DESIGN$/, /TESTING$/, /README$/, /^\/demos\//],
  themeConfig: {
    nav: [
      {
        text: '文档',
        items: [
          { text: '快速开始', link: '/guide/start/getting-started' },
          { text: '基础用法', link: '/guide/basics/usage' },
          { text: '实践示例', link: '/guide/cookbook/action-dual-host' },
          { text: '接口参考', link: '/guide/reference/api' },
          { text: '更新日志', link: '/changelog' },
        ],
      },
      ...sharedNav,
    ],
    sidebar: {
      '/guide/': [
        {
          text: '上手',
          items: [
            { text: '快速开始', link: '/guide/start/getting-started' },
            { text: '与传统写法对比', link: '/guide/start/comparison' },
            { text: 'Vue 2.7', link: '/guide/start/vue2' },
          ],
        },
        {
          text: '指南',
          items: [
            { text: '用法', link: '/guide/basics/usage' },
            { text: '上下文与生命周期', link: '/guide/basics/context-lifecycle' },
            { text: 'Adapter', link: '/guide/basics/adapter' },
          ],
        },
        {
          text: '实践',
          items: [
            { text: '操作区双宿主', link: '/guide/cookbook/action-dual-host' },
            { text: '表单与审批', link: '/guide/cookbook/form-workflow' },
            { text: '嵌套同款详情', link: '/guide/cookbook/nested-self' },
            { text: '动态内容', link: '/guide/cookbook/dynamic-content' },
          ],
        },
        {
          text: '参考',
          items: [
            { text: 'API', link: '/guide/reference/api' },
            { text: 'SSR 与限制', link: '/guide/reference/ssr' },
            { text: '测试与覆盖率', link: '/guide/reference/testing' },
          ],
        },
        {
          text: '其它',
          items: [
            { text: '为什么是命令式弹窗', link: '/guide/extra/why-imperative' },
            { text: '容器与内容的设计哲学', link: '/guide/extra/split-container-content' },
            { text: '深入配置体系', link: '/guide/extra/layer-config-system' },
          ],
        },
      ],
    },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/xuyimingwork/vue-layerx' },
    ],
    footer: {
      message: 'MIT Licensed',
      copyright: 'Copyright © 2026 vue-layerx',
    },
    search: { provider: 'local' },
  },
  vite: {
    resolve: {
      alias: {
        'vue-layerx': resolve(__dirname, '../../src/index.ts'),
        '@': resolve(__dirname, '../../src'),
        '@docs': resolve(__dirname, '..'),
      },
    },
    optimizeDeps: {
      include: ['markdown-it'],
    },
  },
})
