export type HostMode = 'inline' | 'dialog' | 'drawer'

export type LayerHostMode = Exclude<HostMode, 'inline'>

export type MessageRole = 'user' | 'assistant'

/** AI / script payload: content file stem + host + props. */
export interface ChatWidget {
  content: string
  props?: Record<string, unknown>
  host: HostMode
  linkLabel?: string
}

export interface ChatMessage {
  id: string
  role: MessageRole
  text: string
  widget?: ChatWidget
}

export interface QuickIntent {
  id: string
  label: string
}
