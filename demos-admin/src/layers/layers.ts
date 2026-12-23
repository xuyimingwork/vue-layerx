import { createLayer } from 'vue-layerx'
import DetailDialog from './DetailDialog.vue'
import DetailDrawer from './DetailDrawer.vue'

function stripProps(props: Record<string, unknown> | undefined, ...keys: string[]) {
  return Object.fromEntries(
    Object.entries(props ?? {}).filter(([key]) => !keys.includes(key)),
  )
}

export const useDialog = createLayer(DetailDialog, {
  props: {
    width: '520px',
    destroyOnClose: true,
    appendToBody: true,
  },
  adapter: (fragment) => ({
    ...fragment,
    container: {
      ...fragment.container,
      props: stripProps(fragment.container?.props, 'direction', 'size'),
    },
  }),
})

export const useDrawer = createLayer(DetailDrawer, {
  props: {
    direction: 'rtl',
    size: '420px',
    destroyOnClose: true,
    appendToBody: true,
  },
  adapter: (fragment) => ({
    ...fragment,
    container: {
      ...fragment.container,
      props: stripProps(fragment.container?.props, 'width'),
    },
  }),
})
