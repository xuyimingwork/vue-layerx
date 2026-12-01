import { ElDialog } from 'element-plus'
import { createLayer } from 'vue-layerx'

export const useDialog = createLayer(ElDialog, {
  props: {
    width: '420px',
    appendToBody: true,
    destroyOnClose: true,
  },
})
