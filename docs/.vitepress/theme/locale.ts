import { computed } from 'vue'
import { useData } from 'vitepress'

/**
 * 当前页面是否为英文站（/en/ 路由，lang 以 en 开头）。
 * 必须在组件 setup 中调用（依赖 VitePress 的 useData）。
 */
export function useIsEn() {
  const { lang } = useData()
  return computed(() => lang.value?.startsWith('en') ?? false)
}
