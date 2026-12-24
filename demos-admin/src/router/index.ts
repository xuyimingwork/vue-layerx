import { createRouter, createWebHistory } from 'vue-router'
import AppLayout from '@/layout/AppLayout.vue'
import DetailLayout from '@/layout/DetailLayout.vue'
import OrderDetail from '@/views/order/OrderDetail.vue'
import OrderList from '@/views/order/OrderList.vue'
import UserBareDetail from '@/views/user/UserBareDetail.vue'
import UserDetail from '@/views/user/UserDetail.vue'
import UserList from '@/views/user/UserList.vue'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: AppLayout,
      children: [
        { path: '', redirect: '/users' },
        {
          path: 'users',
          name: 'users',
          component: UserList,
          meta: { title: '用户管理' },
        },
        {
          path: 'users/:userId',
          component: DetailLayout,
          children: [
            {
              path: '',
              name: 'user-detail',
              component: UserDetail,
              props: true,
              meta: { title: '用户详情', backTo: 'users' },
            },
            {
              path: 'bare',
              name: 'user-bare-detail',
              component: UserBareDetail,
              props: true,
              meta: { backTo: 'users' },
            },
          ],
        },
        {
          path: 'orders',
          name: 'orders',
          component: OrderList,
          meta: { title: '订单管理' },
        },
        {
          path: 'orders/:orderId',
          component: DetailLayout,
          children: [
            {
              path: '',
              name: 'order-detail',
              component: OrderDetail,
              props: true,
              meta: { title: '订单详情', backTo: 'orders' },
            },
          ],
        },
      ],
    },
  ],
})
