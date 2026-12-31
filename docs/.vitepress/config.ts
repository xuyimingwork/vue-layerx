import { defineConfig } from 'vitepress'
import { resolve } from 'node:path'
import playgroundLinks from '../shared/playground-links.json'
import { guideSidebar } from './guide-sidebar'

// 文档站地址以 package.json#homepage 为唯一配置源
// 本地 dev/preview 用 '/'；CI 从 homepage 派生 DOCS_BASE 注入
const base = process.env.DOCS_BASE || '/'
const demosVue3Link = process.env.DOCS_BASE
  ? '/demos/vue3/'
  : 'http://localhost:5173'
const demosVue2Link = process.env.DOCS_BASE
  ? '/demos/vue2/'
  : 'http://localhost:5174'
const demosChatLink = process.env.DOCS_BASE
  ? '/demos/chat/'
  : 'http://localhost:5175'
const demosAdminLink = process.env.DOCS_BASE
  ? '/demos/admin/'
  : 'http://localhost:5176'

// VitePress normalizeLink skips withBase for known static extensions (.txt, .pdf, …).
// Bake DOCS_BASE into those paths so home links stay `/llms.txt` like other routes.
function withBaseForStaticAsset(link: string) {
  if (base === '/' || !link.startsWith('/') || !/\.(?:txt|pdf)$/i.test(link)) {
    return link
  }
  return `${base.replace(/\/$/, '')}${link}`
}

function rewriteHomeStaticLinks(frontmatter: Record<string, unknown>) {
  const hero = frontmatter.hero as { actions?: { link?: string }[] } | undefined
  for (const action of hero?.actions ?? []) {
    if (action.link) action.link = withBaseForStaticAsset(action.link)
  }
  const features = frontmatter.features as { link?: string }[] | undefined
  for (const feature of features ?? []) {
    if (feature.link) feature.link = withBaseForStaticAsset(feature.link)
  }
}

const playgroundNavItems = [
  { text: 'Element Plus', link: playgroundLinks.elementPlus, target: '_blank' },
  { text: 'Vuetify', link: playgroundLinks.vuetify, target: '_blank' },
  { text: 'Naive UI', link: playgroundLinks.naiveUi, target: '_blank' },
]

function demosNav(chatLabel: string, adminLabel: string) {
  return {
    text: 'Demos',
    items: [
      { text: 'Vue 3 + Element Plus', link: demosVue3Link, target: '_blank' },
      { text: 'Vue 2.7 + Element UI', link: demosVue2Link, target: '_blank' },
      { text: chatLabel, link: demosChatLink, target: '_blank' },
      { text: adminLabel, link: demosAdminLink, target: '_blank' },
    ],
  }
}

const sharedNavZh = [
  demosNav('AI Chat 场景', '后台管理场景'),
  { text: 'Playground', items: playgroundNavItems },
]

const sharedNavEn = [
  demosNav('AI Chat Scenario', 'Admin Dashboard'),
  { text: 'Playground', items: playgroundNavItems },
]

export default defineConfig({
  title: 'Vue Layerx',
  description: '让弹窗组件通过命令方式调用',
  lang: 'zh-CN',
  base,
  cleanUrls: true,
  srcExclude: ['shared/**', 'issues/**'],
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
              { text: 'Cookbook', link: '/en/guide/cookbook/content-reuse' },
              { text: 'API', link: '/en/guide/reference/api' },
              { text: 'Changelog', link: '/en/changelog' },
            ],
          },
          ...sharedNavEn,
        ],
        sidebar: {
          '/en/guide/': guideSidebar('en', '/en/guide'),
        },
      },
    },
  },
  // /demos/* 由 site:build 在 docs 构建后拷入，VitePress 源树里不存在对应页面
  ignoreDeadLinks: [/TESTING$/, /README$/, /CONTRIBUTING$/, /^\/demos\//, /^\/llms/],
  transformPageData(pageData) {
    if (pageData.relativePath === 'index.md' || pageData.relativePath === 'en/index.md') {
      rewriteHomeStaticLinks(pageData.frontmatter)
    }
  },
  themeConfig: {
    nav: [
      {
        text: '文档',
        items: [
          { text: '快速开始', link: '/guide/start/getting-started' },
          { text: '基础用法', link: '/guide/basics/usage' },
          { text: '实践示例', link: '/guide/cookbook/content-reuse' },
          { text: '接口参考', link: '/guide/reference/api' },
          { text: '更新日志', link: '/changelog' },
        ],
      },
      ...sharedNavZh,
    ],
    sidebar: {
      '/guide/': guideSidebar('zh', '/guide'),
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
