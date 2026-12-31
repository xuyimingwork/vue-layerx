import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import ElementPlus, { ID_INJECTION_KEY } from 'element-plus'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import DemoBlock from './components/DemoBlock.vue'
import SharedDemo from './components/SharedDemo.vue'
import DemoTry from './components/DemoTry.vue'
import DemoDrawerHost from './components/DemoDrawerHost.vue'
import HomeHeroDemo from './components/HomeHeroDemo.vue'
import ApiRef from './components/ApiRef.vue'
import { siteI18n } from './i18n'
import './custom.css'

// GitHub Pages 不支持服务端重定向，改名页面的旧链接在客户端跳转
const movedPages: Record<string, string> = {
  '/guide/cookbook/action-dual-host': '/guide/cookbook/content-reuse',
  '/en/guide/cookbook/action-dual-host': '/en/guide/cookbook/content-reuse',
}

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'layout-bottom': () => h(DemoDrawerHost),
      'home-hero-image': () => h(HomeHeroDemo),
    })
  },
  enhanceApp({ app, router, siteData }) {
    if (typeof window !== 'undefined') {
      router.onBeforeRouteChange = async (href) => {
        const url = new URL(href, location.href)
        const base = siteData.value.base.replace(/\/$/, '')
        const target = movedPages[url.pathname.slice(base.length).replace(/\/$/, '')]
        if (!target) return
        const next = base + target + url.search + url.hash
        // 首次加载用的是精简页面包，依赖服务端 HTML，所以要整页跳转
        if (!router.route.component) {
          location.replace(next)
          await new Promise(() => {})
        }
        await router.go(next)
        return false
      }
    }

    app.use(ElementPlus)
    app.use(siteI18n)
    app.provide(ID_INJECTION_KEY, {
      prefix: 1024,
      current: 0,
    })
    app.component('DemoBlock', DemoBlock)
    app.component('SharedDemo', SharedDemo)
    app.component('DemoTry', DemoTry)
    app.component('ApiRef', ApiRef)
  },
} satisfies Theme
