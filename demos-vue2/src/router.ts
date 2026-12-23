import VueRouter from 'vue-router'
import CatalogPage from './pages/CatalogPage.vue'
import RouterLinkLayout from './demos/05-router-link/Layout.vue'
import RouterLinkHome from './demos/05-router-link/Home.vue'
import RouterLinkDetail from './demos/05-router-link/DetailContent.vue'

export const router = new VueRouter({
  mode: 'hash',
  base: import.meta.env.BASE_URL,
  routes: [
    {
      path: '/',
      name: 'catalog',
      component: CatalogPage,
    },
    {
      path: '/router-link',
      component: RouterLinkLayout,
      children: [
        {
          path: '',
          name: 'router-link-list',
          component: RouterLinkHome,
        },
        {
          path: 'detail/:userId',
          name: 'router-link-detail',
          component: RouterLinkDetail,
          props: true,
          meta: { contentHost: true },
        },
      ],
    },
  ],
})
