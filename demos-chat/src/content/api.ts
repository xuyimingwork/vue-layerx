import { delay } from './mock'

export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'cancelled'

export interface OrderDetail {
  orderId: string
  customer: string
  amount: string
  status: OrderStatus
  createdAt: string
}

export type ShipmentStatus = 'delivering' | 'signed'

export interface ShipmentDetail {
  trackingNo: string
  carrier: string
  status: ShipmentStatus
  active: number
  steps: { title: string; description: string; time: string }[]
}

export type RefundStatus = 'none' | 'submitted' | 'refunded'

export interface RefundDetail {
  orderId: string
  maxAmount: number
  status: RefundStatus
  amount?: number
  reason?: string
}

export type ApprovalStatus = 'pending' | 'approved' | 'rejected'

export interface ApprovalDetail {
  requestId: string
  applicant: string
  summary: string
  amount: string
  status: ApprovalStatus
}

export interface CustomerFormSeed {
  company: string
}

export interface CustomerDetail {
  customerId: string
  name: string
  company: string
}

function clone<T>(value: T): T {
  return structuredClone(value)
}

const ORDERS: Record<string, OrderDetail> = {
  'LX-20260317-008': {
    orderId: 'LX-20260317-008',
    customer: '层序科技',
    amount: '¥12,800.00',
    status: 'pending',
    createdAt: '2026-03-17 09:42',
  },
}

const SHIPMENTS: Record<string, ShipmentDetail> = {
  SF1429983765: {
    trackingNo: 'SF1429983765',
    carrier: '顺丰速运',
    status: 'delivering',
    active: 2,
    steps: [
      { title: '已揽收', description: '深圳转运中心', time: '03-17 10:12' },
      { title: '运输中', description: '已发往上海', time: '03-17 18:40' },
      { title: '派送中', description: '快递员正在派送', time: '03-18 09:05' },
      { title: '已签收', description: '待签收', time: '—' },
    ],
  },
}

const REFUNDS: Record<string, RefundDetail> = {
  'LX-20260317-008': {
    orderId: 'LX-20260317-008',
    maxAmount: 12800,
    status: 'none',
  },
}

const APPROVALS: Record<string, ApprovalDetail> = {
  'AP-88421': {
    requestId: 'AP-88421',
    applicant: '陈晨',
    summary: '采购显示器与支架',
    amount: '¥6,400.00',
    status: 'pending',
  },
}

const CUSTOMERS: Record<string, CustomerDetail> = {}
let customerSeq = 0

export const orderStatusLabel: Record<OrderStatus, string> = {
  pending: '待确认',
  confirmed: '已确认',
  shipped: '已发货',
  cancelled: '已取消',
}

export const orderStatusTagType: Record<
  OrderStatus,
  'warning' | 'success' | 'primary' | 'info'
> = {
  pending: 'warning',
  confirmed: 'primary',
  shipped: 'success',
  cancelled: 'info',
}

export const shipmentStatusLabel: Record<ShipmentStatus, string> = {
  delivering: '派送中',
  signed: '已签收',
}

export const refundStatusLabel: Record<RefundStatus, string> = {
  none: '未申请',
  submitted: '审核中',
  refunded: '已退款',
}

export const approvalStatusLabel: Record<ApprovalStatus, string> = {
  pending: '待审批',
  approved: '已同意',
  rejected: '已驳回',
}

export const approvalStatusTagType: Record<
  ApprovalStatus,
  'warning' | 'success' | 'danger'
> = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
}

export async function getOrderApi(orderId: string): Promise<OrderDetail> {
  await delay(550)
  const row = ORDERS[orderId]
  if (!row) {
    return {
      orderId,
      customer: '未知客户',
      amount: '—',
      status: 'cancelled',
      createdAt: '—',
    }
  }
  return clone(row)
}

export async function confirmOrderApi(orderId: string): Promise<void> {
  await delay(600)
  const row = ORDERS[orderId]
  if (!row || row.status !== 'pending') return
  row.status = 'confirmed'
}

export async function cancelOrderApi(orderId: string): Promise<void> {
  await delay(600)
  const row = ORDERS[orderId]
  if (!row || row.status !== 'pending') return
  row.status = 'cancelled'
}

export async function shipOrderApi(orderId: string): Promise<void> {
  await delay(600)
  const row = ORDERS[orderId]
  if (!row || row.status !== 'confirmed') return
  row.status = 'shipped'
}

export async function getShipmentApi(trackingNo: string): Promise<ShipmentDetail> {
  await delay(600)
  const row = SHIPMENTS[trackingNo]
  if (!row) {
    return {
      trackingNo,
      carrier: '未知承运商',
      status: 'delivering',
      active: 0,
      steps: [{ title: '暂无轨迹', description: '未查到物流信息', time: '—' }],
    }
  }
  return clone(row)
}

export async function refreshShipmentApi(trackingNo: string): Promise<void> {
  await delay(400)
  const row = SHIPMENTS[trackingNo]
  if (!row || row.status !== 'delivering') return
  if (row.active < 2) {
    row.active += 1
    const step = row.steps[row.active]
    if (step && step.time === '—') {
      step.time = '03-18 11:20'
    }
  }
}

export async function signShipmentApi(trackingNo: string): Promise<void> {
  await delay(500)
  const row = SHIPMENTS[trackingNo]
  if (!row || row.status !== 'delivering') return
  row.status = 'signed'
  row.active = row.steps.length
  const last = row.steps[row.steps.length - 1]
  if (last) {
    last.description = '本人签收'
    last.time = '03-18 14:36'
  }
}

export async function getRefundApi(orderId: string): Promise<RefundDetail> {
  await delay(500)
  const row = REFUNDS[orderId]
  if (!row) {
    return { orderId, maxAmount: 1000, status: 'none' }
  }
  return clone(row)
}

export async function submitRefundApi(input: {
  orderId: string
  amount: number
  reason: string
}): Promise<void> {
  await delay(600)
  const row = REFUNDS[input.orderId] ?? {
    orderId: input.orderId,
    maxAmount: input.amount,
    status: 'none' as const,
  }
  if (row.status !== 'none') return
  row.status = 'submitted'
  row.amount = input.amount
  row.reason = input.reason
  REFUNDS[input.orderId] = row
}

export async function cancelRefundApi(orderId: string): Promise<void> {
  await delay(500)
  const row = REFUNDS[orderId]
  if (!row || row.status !== 'submitted') return
  row.status = 'none'
  delete row.amount
  delete row.reason
}

export async function completeRefundApi(orderId: string): Promise<void> {
  await delay(500)
  const row = REFUNDS[orderId]
  if (!row || row.status !== 'submitted') return
  row.status = 'refunded'
}

export async function getApprovalApi(requestId: string): Promise<ApprovalDetail> {
  await delay(520)
  const row = APPROVALS[requestId]
  if (!row) {
    return {
      requestId,
      applicant: '未知',
      summary: '—',
      amount: '—',
      status: 'rejected',
    }
  }
  return clone(row)
}

export async function decideApprovalApi(
  requestId: string,
  action: 'approve' | 'reject',
): Promise<void> {
  await delay(600)
  const row = APPROVALS[requestId]
  if (!row || row.status !== 'pending') return
  row.status = action === 'approve' ? 'approved' : 'rejected'
}

export async function getCustomerFormSeedApi(): Promise<CustomerFormSeed> {
  await delay(400)
  return { company: '层序科技' }
}

export async function createCustomerApi(input: {
  name: string
  company: string
}): Promise<CustomerDetail> {
  await delay(600)
  const customerId = `CU-${String(++customerSeq).padStart(4, '0')}`
  const row: CustomerDetail = {
    customerId,
    name: input.name,
    company: input.company,
  }
  CUSTOMERS[customerId] = row
  return clone(row)
}

export async function getCustomerApi(customerId: string): Promise<CustomerDetail> {
  await delay(400)
  const row = CUSTOMERS[customerId]
  if (!row) {
    return { customerId, name: '未知客户', company: '—' }
  }
  return clone(row)
}
