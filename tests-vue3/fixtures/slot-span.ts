import { h } from 'vue'

export function slotSpan(className: string, text: string) {
  return () => h('span', { class: className }, text)
}
