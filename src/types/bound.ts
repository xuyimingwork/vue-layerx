import type { AnyComponent } from './component-props'
import type { LayerProps, LayerSlotRender } from './config'

/** bind output node — props include closeOn / model bindings, ready for h() */
export interface LayerBoundNode {
  /** May still be a string name; resolveDynamicComponent runs at render. */
  component: AnyComponent
  props: LayerProps
  slots: Record<string, LayerSlotRender>
}

export interface LayerBound {
  content?: LayerBoundNode
  /** Absent when merge produced no container.component — renderers return null. */
  container?: LayerBoundNode
}
