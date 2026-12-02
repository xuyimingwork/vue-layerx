import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import ElementPlus, { ID_INJECTION_KEY } from 'element-plus'
import 'element-plus/dist/index.css'
import DemoBlock from './components/DemoBlock.vue'
import SharedDemo from './components/SharedDemo.vue'
import DemoTry from './components/DemoTry.vue'
import DemoDrawerHost from './components/DemoDrawerHost.vue'
import ApiRef from './components/ApiRef.vue'
import { siteI18n } from './i18n'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'layout-bottom': () => h(DemoDrawerHost),
    })
  },
  enhanceApp({ app }) {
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
