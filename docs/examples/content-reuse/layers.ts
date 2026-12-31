import { ElDialog } from 'element-plus'
import { createLayer } from 'vue-layerx'

export const useDialog = createLayer(ElDialog, {
  props: {
    width: '480px',
    destroyOnClose: true,
    appendToBody: true,
  },
  // 内容统一投递 action，映射到 ElDialog 的 footer
  adapter: (fragment) => {
    const { action, ...slots } = fragment.container.slots ?? {}
    return {
      ...fragment,
      container: {
        ...fragment.container,
        slots: action ? { ...slots, footer: action } : slots,
      },
    }
  },
})
