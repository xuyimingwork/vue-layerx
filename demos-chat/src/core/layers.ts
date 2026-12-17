import { ElDialog, ElDrawer } from 'element-plus'
import { createLayer } from 'vue-layerx'

/** Default Dialog; open({ container: { component: ElDrawer } }) swaps shell and adapts by final container. */
export const useDialog = createLayer(ElDialog, {
  props: {
    width: '480px',
    destroyOnClose: true,
    appendToBody: true,
  },
  adapter: (fragment) => {
    const container = fragment.container ?? {}
    const slots = container.slots ?? {}
    const isDrawer = container.component === ElDrawer

    if (isDrawer) {
      const { title, footer, ...rest } = slots
      return {
        ...fragment,
        container: {
          ...container,
          props: Object.fromEntries(
            Object.entries(container.props ?? {}).filter(([key]) => key !== 'width'),
          ),
          slots: {
            ...rest,
            ...('title' in slots ? { header: title } : {}),
            ...('footer' in slots ? { footer } : {}),
          },
        },
      }
    }

    return {
      ...fragment,
      container: {
        ...container,
        props: Object.fromEntries(
          Object.entries(container.props ?? {}).filter(([key]) => key !== 'direction'),
        ),
      },
    }
  },
})

export const useDrawer = createLayer(ElDrawer, {
  props: {
    direction: 'rtl',
    size: '360px',
    destroyOnClose: true,
    appendToBody: true,
  },
  adapter: (fragment) => {
    const container = fragment.container ?? {}
    const slots = container.slots ?? {}
    const { title, footer, ...rest } = slots
    return {
      ...fragment,
      container: {
        ...container,
        props: Object.fromEntries(
          Object.entries(container.props ?? {}).filter(([key]) => key !== 'width'),
        ),
        slots: {
          ...rest,
          ...('title' in slots ? { header: title } : {}),
          ...('footer' in slots ? { footer } : {}),
        },
      },
    }
  },
})
