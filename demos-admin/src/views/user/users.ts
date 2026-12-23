import { reactive } from 'vue'

export type UserStatus = 'active' | 'disabled'

export interface User {
  id: string
  account: string
  name: string
  role: string
  dept: string
  phone: string
  status: UserStatus
}

export const users = reactive<User[]>([
  {
    id: 'u1001',
    account: 'chen.ming',
    name: '陈明',
    role: '管理员',
    dept: '信息中心',
    phone: '13800001001',
    status: 'active',
  },
  {
    id: 'u1002',
    account: 'li.na',
    name: '李娜',
    role: '运营',
    dept: '客户成功',
    phone: '13800001002',
    status: 'active',
  },
  {
    id: 'u1003',
    account: 'wang.hao',
    name: '王浩',
    role: '财务',
    dept: '财务部',
    phone: '13800001003',
    status: 'disabled',
  },
  {
    id: 'u1004',
    account: 'zhao.xin',
    name: '赵欣',
    role: '人事',
    dept: '人力资源',
    phone: '13800001004',
    status: 'active',
  },
  {
    id: 'u1005',
    account: 'zhou.kai',
    name: '周凯',
    role: '销售',
    dept: '华东销售',
    phone: '13800001005',
    status: 'active',
  },
])

export function getUser(id: string): User | undefined {
  return users.find((user) => user.id === id)
}

function delay(ms = 600) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })
}

export async function disableUser(id: string): Promise<User | undefined> {
  await delay()
  const user = getUser(id)
  if (!user) return undefined
  user.status = 'disabled'
  return user
}

export async function resetUserPassword(id: string): Promise<User | undefined> {
  await delay()
  return getUser(id)
}

export const statusLabel: Record<UserStatus, string> = {
  active: '启用',
  disabled: '停用',
}
