import Vue, { defineComponent, h } from 'vue'
import VueRouter from 'vue-router'
import { describe, expect, it } from 'vitest'
import { flushPromises } from '../helpers/dom'
import RouterLinkDetail from '../fixtures/router-link-detail.vue'
import RouterLinkLayout from '../fixtures/router-link-layout.vue'

Vue.use(VueRouter)

const UserList = defineComponent({
  name: 'RouterLinkUserList',
  setup() {
    return () => h('div', { class: 'user-list' }, 'list')
  },
})

describe('createLayerLink with Vue 2 RouterView :as', () => {
  it('should project routed content defineLayer and LayerTemplate through LinkContent :as=RouterView', async () => {
    const router = new VueRouter({
      mode: 'abstract',
      routes: [
        { path: '/', redirect: '/list' },
        { path: '/list', name: 'router-link-list', component: UserList },
        {
          path: '/detail/:userId',
          name: 'router-link-detail',
          component: RouterLinkDetail,
          props: true,
          meta: { contentHost: true },
        },
      ],
    })

    const vm = new Vue({
      router,
      render: (createElement: (component: unknown) => unknown) =>
        createElement(RouterLinkLayout),
    } as never).$mount()
    document.body.appendChild(vm.$el)

    try {
      await router.push('/list')
      await flushPromises()
      expect(vm.$el.querySelector('.user-list')?.textContent).toBe('list')

      await router.push('/detail/u1001')
      await flushPromises()
      const shell = vm.$el.querySelector('.page-shell')
      expect(shell?.getAttribute('data-title')).toBe('u1001 · 用户详情')
      expect(
        shell?.querySelector('.page-shell__body .detail-user')?.textContent,
      ).toBe('u1001')
      expect(
        shell?.querySelector('.page-shell__actions .router-link-action')
          ?.textContent,
      ).toBe('mark')

      await router.push('/detail/u1002')
      await flushPromises()
      expect(vm.$el.querySelector('.page-shell')?.getAttribute('data-title')).toBe(
        'u1002 · 用户详情',
      )
      expect(
        vm.$el.querySelector('.page-shell__body .detail-user')?.textContent,
      ).toBe('u1002')
    } finally {
      vm.$destroy()
      vm.$el.remove()
    }
  })
})
