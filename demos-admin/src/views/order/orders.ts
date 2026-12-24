import { reactive } from 'vue'

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'completed' | 'cancelled'

export type OrderTagType = 'warning' | 'success' | 'primary' | 'info' | 'danger'

export interface Order {
  id: string
  orderNo: string
  customer: string
  product: string
  quantity: number
  amount: number
  status: OrderStatus
  createdAt: string
  address: string
}

export const orders = reactive<Order[]>([
  {
    id: 'o2001',
    orderNo: 'ORD20261224001',
    customer: '陈明',
    product: '企业版年度订阅',
    quantity: 1,
    amount: 12999,
    status: 'pending',
    createdAt: '2026-12-24 09:12',
    address: '上海市浦东新区张江路 88 号',
  },
  {
    id: 'o2002',
    orderNo: 'ORD20261223002',
    customer: '李娜',
    product: '团队版月度订阅',
    quantity: 3,
    amount: 2688,
    status: 'paid',
    createdAt: '2026-12-23 15:40',
    address: '北京市朝阳区建国路 99 号',
  },
  {
    id: 'o2003',
    orderNo: 'ORD20261222003',
    customer: '王浩',
    product: '数据导出插件',
    quantity: 1,
    amount: 599,
    status: 'shipped',
    createdAt: '2026-12-22 11:05',
    address: '深圳市南山区科技园南区',
  },
  {
    id: 'o2004',
    orderNo: 'ORD20261221004',
    customer: '赵欣',
    product: '企业版年度订阅',
    quantity: 2,
    amount: 25998,
    status: 'completed',
    createdAt: '2026-12-21 16:28',
    address: '杭州市西湖区文三路 120 号',
  },
  {
    id: 'o2005',
    orderNo: 'ORD20261220005',
    customer: '周凯',
    product: '团队版月度订阅',
    quantity: 1,
    amount: 896,
    status: 'cancelled',
    createdAt: '2026-12-20 10:16',
    address: '广州市天河区体育西路 66 号',
  },
])

export function getOrder(id: string): Order | undefined {
  return orders.find((order) => order.id === id)
}

function delay(ms = 600) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })
}

export async function payOrder(id: string): Promise<Order | undefined> {
  await delay()
  const order = getOrder(id)
  if (!order || order.status !== 'pending') return undefined
  order.status = 'paid'
  return order
}

export async function cancelOrder(id: string): Promise<Order | undefined> {
  await delay()
  const order = getOrder(id)
  if (!order || order.status !== 'pending') return undefined
  order.status = 'cancelled'
  return order
}

export const orderStatusLabel: Record<OrderStatus, string> = {
  pending: '待支付',
  paid: '已支付',
  shipped: '已发货',
  completed: '已完成',
  cancelled: '已取消',
}

export const orderStatusTagType: Record<OrderStatus, OrderTagType> = {
  pending: 'warning',
  paid: 'success',
  shipped: 'primary',
  completed: 'success',
  cancelled: 'info',
}

export function formatAmount(amount: number): string {
  return `¥${amount.toFixed(2)}`
}
