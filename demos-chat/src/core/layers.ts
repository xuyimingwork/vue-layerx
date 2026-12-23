import { createLayer } from 'vue-layerx'
import ChatDialog from './ChatDialog.vue'
import ChatDrawer from './ChatDrawer.vue'

const MOBILE_MQ = '(max-width: 768px)'

function isMobileViewport() {
  return typeof window !== 'undefined' && window.matchMedia(MOBILE_MQ).matches
}

/** Default Dialog; open({ container: { component: ChatDrawer } }) swaps shell and adapts by final container. */
export const useChatLayer = createLayer(ChatDialog, {
  props: {
    width: '480px',
    destroyOnClose: true,
    appendToBody: true,
  },
  adapter: (fragment) => {
    const container = fragment.container ?? {}
    const isDrawer = container.component === ChatDrawer
    const mobile = isMobileViewport()

    if (isDrawer) {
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
        },
      }
    }

    const props = Object.fromEntries(
      Object.entries(container.props ?? {}).filter(
        ([key]) => key !== 'direction' && key !== 'size',
      ),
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

export { ChatDialog, ChatDrawer }
