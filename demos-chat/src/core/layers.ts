import { ElDialog, ElDrawer } from 'element-plus'
import { createLayer } from 'vue-layerx'

const MOBILE_MQ = '(max-width: 768px)'

function isMobileViewport() {
  return typeof window !== 'undefined' && window.matchMedia(MOBILE_MQ).matches
}

/** Default Dialog; open({ container: { component: ElDrawer } }) swaps shell and adapts by final container. */
export const useChatLayer = createLayer(ElDialog, {
  props: {
    width: '480px',
    destroyOnClose: true,
    appendToBody: true,
  },
  adapter: (fragment) => {
    const container = fragment.container ?? {}
    const slots = container.slots ?? {}
    const isDrawer = container.component === ElDrawer
    const mobile = isMobileViewport()

    if (isDrawer) {
      const { title, footer, ...rest } = slots
      const props = Object.fromEntries(
        Object.entries(container.props ?? {}).filter(([key]) => key !== 'width'),
      )
      return {
        ...fragment,
        container: {
          ...container,
          props: {
            ...props,
            ...(mobile ? { direction: 'btt', size: '78%' } : {}),
          },
          slots: {
            ...rest,
            ...('title' in slots ? { header: title } : {}),
            ...('footer' in slots ? { footer } : {}),
          },
        },
      }
    }

    const props = Object.fromEntries(
      Object.entries(container.props ?? {}).filter(([key]) => key !== 'direction'),
    )
    return {
      ...fragment,
      container: {
        ...container,
        props: {
          ...props,
          ...(mobile ? { width: '92%' } : {}),
        },
      },
    }
  },
})
