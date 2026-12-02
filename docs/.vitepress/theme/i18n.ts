import { createI18n } from 'vue-i18n'

/**
 * 站点级 vue-i18n 实例（app.use 安装）。
 * 全局 locale 由 DemoDrawerHost 按 VitePress 的 lang 同步；demo 组件内用
 * `useI18n({ messages })` 注册自己的局部文案，局部实例会继承全局 locale。
 *
 * 抽屉里的 demo 运行在 vue-layerx 的 layer app 中，layer app 会继承宿主 app 的插件标记，
 * 因此在抽屉内同样可以直接使用 useI18n()。
 */
export const siteI18n = createI18n({
  legacy: false,
  locale: 'zh',
  fallbackLocale: 'zh',
  messages: {},
})

export function syncSiteLocale(isEn: boolean) {
  siteI18n.global.locale.value = isEn ? 'en' : 'zh'
}
