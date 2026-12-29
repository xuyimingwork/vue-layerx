import {
  approvalStatusLabel,
  getApprovalApi,
  getCustomerFormSeedApi,
  getOrderApi,
  getRefundApi,
  getShipmentApi,
  orderStatusLabel,
  shipmentStatusLabel,
} from '@/content/api'
import type { ChatMessage, ChatWidget, LayerHostMode, QuickIntent } from './types'

interface Topic {
  content: string
  /** 业务组件自行 mock 查询；这里只传主键 id */
  props?: Record<string, unknown>
  name: string
  inlineText: string
  /** 模拟 AI 对业务数据的一句话概述 */
  summarize: () => Promise<string>
}

const ORDER_ID = 'LX-20260317-008'
const TRACKING_NO = 'SF1429983765'
const REQUEST_ID = 'AP-88421'

function money(value: number) {
  return `¥${value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

const TOPICS: Record<string, Topic> = {
  order: {
    content: 'OrderDetail',
    name: '订单',
    inlineText: '好的，这是这笔订单的详情：',
    props: { orderId: ORDER_ID },
    summarize: async () => {
      const order = await getOrderApi(ORDER_ID)
      return `客户${order.customer}的订单 ${order.orderId} 创建于 ${order.createdAt}，金额 ${order.amount}，当前状态为${orderStatusLabel[order.status]}。`
    },
  },
  shipment: {
    content: 'ShipmentTracker',
    name: '物流',
    inlineText: '好的，这是这个包裹的物流信息：',
    props: { trackingNo: TRACKING_NO },
    summarize: async () => {
      const shipment = await getShipmentApi(TRACKING_NO)
      const step = shipment.steps[Math.min(shipment.active, shipment.steps.length - 1)]
      return `${shipment.carrier}运单 ${shipment.trackingNo} 当前${shipmentStatusLabel[shipment.status]}，最新动态：${step.description}（${step.time}）。`
    },
  },
  refund: {
    content: 'RefundForm',
    name: '退款',
    inlineText: '好的，可以在这里填写退款申请：',
    props: { orderId: ORDER_ID },
    summarize: async () => {
      const refund = await getRefundApi(ORDER_ID)
      if (refund.status === 'none') {
        return `订单 ${refund.orderId} 还没有提交退款申请，最多可退 ${money(refund.maxAmount)}。`
      }
      const amount = money(refund.amount ?? 0)
      return refund.status === 'submitted'
        ? `订单 ${refund.orderId} 的 ${amount} 退款申请正在审核中，原因是「${refund.reason}」。`
        : `订单 ${refund.orderId} 已退款 ${amount}。`
    },
  },
  approval: {
    content: 'ApprovalCard',
    name: '审批',
    inlineText: '好的，这是这笔采购的审批单：',
    props: { requestId: REQUEST_ID },
    summarize: async () => {
      const approval = await getApprovalApi(REQUEST_ID)
      return `${approval.applicant}提交的审批单 ${approval.requestId} 用于${approval.summary}，金额 ${approval.amount}，当前状态为${approvalStatusLabel[approval.status]}。`
    },
  },
  customer: {
    content: 'CustomerForm',
    name: '客户',
    inlineText: '好的，可以在这里填写客户资料：',
    summarize: async () => {
      const seed = await getCustomerFormSeedApi()
      return `新建客户需要填写联系人姓名，公司已默认填为${seed.company}，可以按需修改。`
    },
  },
}

/** 最近一次业务上下文；输入「弹窗」「抽屉」时基于它改 host */
let lastTopic: Topic | null = null

export const QUICK_INTENTS: QuickIntent[] = [
  { id: 'order', label: '看看订单' },
  { id: 'shipment', label: '查物流' },
  { id: 'refund', label: '申请退款' },
  { id: 'approval', label: '审批采购' },
  { id: 'customer', label: '新建客户' },
]

const INTENT_USER_TEXT: Record<string, string> = {
  order: '帮我看看这笔订单',
  shipment: '查一下物流',
  refund: '我要申请退款',
  approval: '帮我审批这笔采购',
  customer: '新建客户资料',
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

async function presentAsHost(topic: Topic | null | undefined, host: LayerHostMode): Promise<ChatMessage> {
  if (!topic) {
    return textMessage('先点一个业务（订单 / 物流 / 退款 / 审批 / 客户），再选查看方式。')
  }

  lastTopic = topic
  return widgetMessage(await topic.summarize(), {
    content: topic.content,
    host,
    props: topic.props ? { ...topic.props } : undefined,
    linkLabel: '查看详细',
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
    text: '你好，点下方的业务按钮试试。我会先把详情平铺在气泡里，你也可以换成弹窗或抽屉来看。',
  }
}

export function replyForHostSwitch(
  content: string,
  host: LayerHostMode,
): { userText: string; assistant: Promise<ChatMessage> } {
  const topic = Object.values(TOPICS).find((item) => item.content === content)
  const hostLabel = host === 'dialog' ? '弹窗' : '抽屉'
  return {
    userText: `用${hostLabel}展示这个${topic?.name ?? '详情'}`,
    assistant: presentAsHost(topic, host),
  }
}

export function resolveAssistantReply(input: string): ChatMessage | Promise<ChatMessage> {
  const text = input.trim()
  const lower = text.toLowerCase()

  if (/用弹窗|弹窗查看/.test(text) || (/^弹窗/.test(text) && !/订单|物流|退款|审批|客户/.test(text))) {
    return presentAsHost(lastTopic, 'dialog')
  }
  if (/用抽屉|抽屉查看|侧栏查看/.test(text) || (/^(抽屉|侧栏)/.test(text) && !/订单|物流|退款|审批|客户/.test(text))) {
    return presentAsHost(lastTopic, 'drawer')
  }
  if ((/弹窗|dialog/.test(lower) || /弹窗/.test(text)) && !/订单|物流|退款|审批|客户|采购|快递/.test(text)) {
    return presentAsHost(lastTopic, 'dialog')
  }
  if ((/抽屉|drawer|侧栏/.test(lower) || /抽屉|侧栏/.test(text)) && !/订单|物流|退款|审批|客户|采购|快递/.test(text)) {
    return presentAsHost(lastTopic, 'drawer')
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

export function replyForQuickIntent(id: string): {
  userText: string
  assistant: ChatMessage | Promise<ChatMessage>
} {
  const userText = INTENT_USER_TEXT[id] ?? id

  const topic = TOPICS[id]
  if (topic) {
    return { userText, assistant: presentInline(topic) }
  }

  return {
    userText,
    assistant: resolveAssistantReply(userText),
  }
}
