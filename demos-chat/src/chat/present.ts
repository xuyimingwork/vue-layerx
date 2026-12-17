import { ElDialog, ElDrawer } from 'element-plus'
import { useDialog } from '@/core/layers'
import { loadContent } from '@/content/registry'
import type { ChatWidget } from './types'

const layer = useDialog()

export async function openWidget(widget: ChatWidget) {
  if (widget.host === 'inline') return

  const component = await loadContent(widget.content)
  const isDrawer = widget.host === 'drawer'

  layer.open({
    component,
    props: widget.props,
    container: {
      component: isDrawer ? ElDrawer : ElDialog,
      props: isDrawer
        ? { size: '420px', direction: 'rtl' }
        : { width: '480px' },
    },
  })
}
