import { delay } from './mock'

export interface OrderDetail {
  orderId: string
  customer: string
  amount: string
  status: string
  createdAt: string
}

export interface ShipmentDetail {
  trackingNo: string
  carrier: string
  active: number
  steps: { title: string; description: string; time: string }[]
}

export interface RefundSeed {
  orderId: string
  maxAmount: number
}

export interface ApprovalDetail {
  requestId: string
  applicant: string
  summary: string
  amount: string
}

export interface CustomerFormSeed {
  company: string
}

const ORDERS: Record<string, OrderDetail> = {
  'LX-20260317-008': {
    orderId: 'LX-20260317-008',
    customer: '层序科技',
    amount: '¥12,800.00',
    status: '待发货',
    createdAt: '2026-03-17 09:42',
  },
}

const SHIPMENTS: Record<string, ShipmentDetail> = {
  SF1429983765: {
    trackingNo: 'SF1429983765',
    carrier: '顺丰速运',
    active: 2,
    steps: [
      { title: '已揽收', description: '深圳转运中心', time: '03-17 10:12' },
      { title: '运输中', description: '已发往上海', time: '03-17 18:40' },
      { title: '派送中', description: '快递员正在派送', time: '03-18 09:05' },
      { title: '已签收', description: '本人签收', time: '—' },
    ],
  },
}

const REFUNDS: Record<string, RefundSeed> = {
  'LX-20260317-008': {
    orderId: 'LX-20260317-008',
    maxAmount: 12800,
  },
}

const APPROVALS: Record<string, ApprovalDetail> = {
  'AP-88421': {
    requestId: 'AP-88421',
    applicant: '陈晨',
    summary: '采购显示器与支架',
    amount: '¥6,400.00',
  },
}

export async function getOrderApi(orderId: string): Promise<OrderDetail> {
  await delay(550)
  return (
    ORDERS[orderId] ?? {
      orderId,
      customer: '未知客户',
      amount: '—',
      status: '未知',
      createdAt: '—',
    }
  )
}

export async function confirmOrderApi(orderId: string): Promise<void> {
  await delay(600)
  void orderId
}

export async function getShipmentApi(trackingNo: string): Promise<ShipmentDetail> {
  await delay(600)
  return (
    SHIPMENTS[trackingNo] ?? {
      trackingNo,
      carrier: '未知承运商',
      active: 0,
      steps: [{ title: '暂无轨迹', description: '未查到物流信息', time: '—' }],
    }
  )
}

export async function subscribeShipmentApi(trackingNo: string): Promise<void> {
  await delay(400)
  void trackingNo
}

export async function getRefundSeedApi(orderId: string): Promise<RefundSeed> {
  await delay(500)
  return REFUNDS[orderId] ?? { orderId, maxAmount: 1000 }
}

export async function submitRefundApi(input: {
  orderId: string
  amount: number
  reason: string
}): Promise<void> {
  await delay(600)
  void input
}

export async function getApprovalApi(requestId: string): Promise<ApprovalDetail> {
  await delay(520)
  return (
    APPROVALS[requestId] ?? {
      requestId,
      applicant: '未知',
      summary: '—',
      amount: '—',
    }
  )
}

export async function decideApprovalApi(
  requestId: string,
  action: 'approve' | 'reject',
): Promise<void> {
  await delay(600)
  void requestId
  void action
}

export async function getCustomerFormSeedApi(): Promise<CustomerFormSeed> {
  await delay(400)
  return { company: '层序科技' }
}

export async function createCustomerApi(input: {
  name: string
  company: string
}): Promise<void> {
  await delay(600)
  void input
}
