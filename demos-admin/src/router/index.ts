import { createRouter, createWebHistory } from 'vue-router'
import AppRoute from '@/router/AppRoute.vue'
import DetailRoute from '@/router/DetailRoute.vue'
import UserDetail from '@/views/user/UserDetail.vue'
import UserList from '@/views/user/UserList.vue'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: AppRoute,
      children: [
        { path: '', redirect: '/users' },
        {
          path: 'users',
          name: 'users',
          component: UserList,
        },
        {
          path: 'users/:userId',
          component: DetailRoute,
          children: [
            {
              path: '',
              name: 'user-detail',
              component: UserDetail,
              props: true,
            },
          ],
        },
      ],
    },
  ],
})
