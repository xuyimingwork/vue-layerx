import { watch } from 'vue'
import { createI18n } from 'vue-i18n'
import { useIsEn } from './locale'

type DemoMessages = Record<'zh' | 'en', Record<string, unknown>>

/**
 * demo 组件用的 vue-i18n 实例，语言跟随 VitePress 的 lang。须在 setup 中调用。
 *
 * 为什么不用全局 app.use(i18n) + useI18n()：
 * 抽屉里的 demo 运行在 vue-layerx 自建的 layer app 中，该 app 没有安装 vue-i18n 插件，
 * useI18n() 会抛出 NOT_INSTALLED。这里每个组件各自 createI18n，不依赖 app 插件。
 */
export function useDemoI18n(messages: DemoMessages) {
  const isEn = useIsEn()
  const i18n = createI18n({
    legacy: false,
    locale: isEn.value ? 'en' : 'zh',
    fallbackLocale: 'zh',
    messages,
  })
  watch(isEn, (v) => {
    i18n.global.locale.value = v ? 'en' : 'zh'
  })
  return i18n.global
}
