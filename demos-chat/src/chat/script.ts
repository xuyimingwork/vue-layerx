import type { ChatMessage, ChatWidget, HostMode, QuickIntent } from './types'

interface Topic {
  content: string
  /** 业务组件自行 mock 查询；这里只传主键 id */
  props?: Record<string, unknown>
  name: string
  linkLabel: string
  inlineText: string
}

const TOPICS: Record<string, Topic> = {
  order: {
    content: 'OrderDetail',
    name: '订单',
    linkLabel: '查看订单详情',
    inlineText: '正在查询订单…结果会平铺在气泡里。需要更大空间可再点「用弹窗查看」或「用抽屉查看」。',
    props: { orderId: 'LX-20260317-008' },
  },
  shipment: {
    content: 'ShipmentTracker',
    name: '物流',
    linkLabel: '打开物流详情',
    inlineText: '正在查询物流…结果会平铺在气泡里。可用弹窗或抽屉换种方式查看。',
    props: { trackingNo: 'SF1429983765' },
  },
  refund: {
    content: 'RefundForm',
    name: '退款',
    linkLabel: '填写退款申请',
    inlineText: '正在拉取可退金额…表单会平铺在气泡里。字段较多时可改用弹窗或抽屉。',
    props: { orderId: 'LX-20260317-008' },
  },
  approval: {
    content: 'ApprovalCard',
    name: '审批',
    linkLabel: '打开审批详情',
    inlineText: '正在查询审批单…结果会平铺在气泡里。也可改用弹窗或抽屉查看。',
    props: { requestId: 'AP-88421' },
  },
  customer: {
    content: 'CustomerForm',
    name: '客户',
    linkLabel: '打开新建客户表单',
    inlineText: '正在准备客户表单…准备好后平铺在气泡里。需要沉浸填写时可改用弹窗或抽屉。',
  },
}

/** 最近一次业务上下文；「用弹窗/抽屉查看」基于它改 host */
let lastTopic: Topic | null = null

export const QUICK_INTENTS: QuickIntent[] = [
  { id: 'order', label: '看看订单', hint: '业务 · inline' },
  { id: 'shipment', label: '查物流', hint: '业务 · inline' },
  { id: 'refund', label: '申请退款', hint: '业务 · inline' },
  { id: 'approval', label: '审批采购', hint: '业务 · inline' },
  { id: 'customer', label: '新建客户', hint: '业务 · inline' },
  { id: 'as-dialog', label: '用弹窗查看', hint: '改 host · dialog' },
  { id: 'as-drawer', label: '用抽屉查看', hint: '改 host · drawer' },
]

const INTENT_USER_TEXT: Record<string, string> = {
  order: '帮我看看这笔订单',
  shipment: '查一下物流',
  refund: '我要申请退款',
  approval: '帮我审批这笔采购',
  customer: '新建客户资料',
  'as-dialog': '用弹窗查看',
  'as-drawer': '用抽屉查看',
}

let seq = 0

function nextId(prefix: string) {
  seq += 1
  return `${prefix}-${Date.now()}-${seq}`
}

function widgetMessage(text: string, widget: ChatWidget): ChatMessage {
  return {
    id: nextId('assistant'),
    role: 'assistant',
    text,
    widget,
  }
}

function textMessage(text: string): ChatMessage {
  return {
    id: nextId('assistant'),
    role: 'assistant',
    text,
  }
}

function presentInline(topic: Topic): ChatMessage {
  lastTopic = topic
  return widgetMessage(topic.inlineText, {
    content: topic.content,
    host: 'inline',
    props: topic.props ? { ...topic.props } : undefined,
  })
}

function presentAsHost(host: Exclude<HostMode, 'inline'>): ChatMessage {
  if (!lastTopic) {
    return textMessage('先点一个业务（订单 / 物流 / 退款 / 审批 / 客户），再选查看方式。')
  }

  const hostLabel = host === 'dialog' ? '弹窗' : '抽屉'
  return widgetMessage(`好的，改用${hostLabel}查看「${lastTopic.name}」。点链接打开。`, {
    content: lastTopic.content,
    host,
    props: lastTopic.props ? { ...lastTopic.props } : undefined,
    linkLabel: lastTopic.linkLabel,
  })
}

export function createUserMessage(text: string): ChatMessage {
  return {
    id: nextId('user'),
    role: 'user',
    text,
  }
}

export function createWelcomeMessage(): ChatMessage {
  return {
    id: nextId('assistant'),
    role: 'assistant',
    text: '先点业务快捷按钮，我会在气泡里平铺内容；再点「用弹窗查看」或「用抽屉查看」，同一 content 换成链接打开。',
  }
}

export function resolveAssistantReply(input: string): ChatMessage {
  const text = input.trim()
  const lower = text.toLowerCase()

  if (/用弹窗|弹窗查看/.test(text) || (/^弹窗/.test(text) && !/订单|物流|退款|审批|客户/.test(text))) {
    return presentAsHost('dialog')
  }
  if (/用抽屉|抽屉查看|侧栏查看/.test(text) || (/^(抽屉|侧栏)/.test(text) && !/订单|物流|退款|审批|客户/.test(text))) {
    return presentAsHost('drawer')
  }
  if ((/弹窗|dialog/.test(lower) || /弹窗/.test(text)) && !/订单|物流|退款|审批|客户|采购|快递/.test(text)) {
    return presentAsHost('dialog')
  }
  if ((/抽屉|drawer|侧栏/.test(lower) || /抽屉|侧栏/.test(text)) && !/订单|物流|退款|审批|客户|采购|快递/.test(text)) {
    return presentAsHost('drawer')
  }

  if (/客户|资料|新建/.test(text) || lower.includes('customer')) {
    return presentInline(TOPICS.customer)
  }
  if (/退款|refund/.test(lower) || /退款/.test(text)) {
    return presentInline(TOPICS.refund)
  }
  if (/审批|采购|approve/.test(lower) || /审批|采购/.test(text)) {
    return presentInline(TOPICS.approval)
  }
  if (/物流|快递|shipment/.test(lower) || /物流|快递/.test(text)) {
    return presentInline(TOPICS.shipment)
  }
  if (/订单|order|看看/.test(lower) || /订单|看看/.test(text)) {
    return presentInline(TOPICS.order)
  }

  return textMessage('可以点业务快捷按钮，或输入「订单 / 物流 / 退款 / 审批 / 客户」；再用「弹窗」「抽屉」切换查看方式。')
}

export function replyForQuickIntent(id: string): { userText: string; assistant: ChatMessage } {
  const userText = INTENT_USER_TEXT[id] ?? id

  if (id === 'as-dialog') {
    return { userText, assistant: presentAsHost('dialog') }
  }
  if (id === 'as-drawer') {
    return { userText, assistant: presentAsHost('drawer') }
  }

  const topic = TOPICS[id]
  if (topic) {
    return { userText, assistant: presentInline(topic) }
  }

  return {
    userText,
    assistant: resolveAssistantReply(userText),
  }
}
