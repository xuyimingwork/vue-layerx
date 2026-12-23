import type { DemoGroup } from './types'
import { filesFor } from './sources'
import BasicDemo from './01-basic/index.vue'
import CrudDemo from './02-crud/index.vue'
import ConfirmDemo from './03-confirm/index.vue'
import AttrsShellDemo from './04-attrs-shell/index.vue'
import RouterLinkDemo from './05-router-link/index.vue'

export const demoGroups: DemoGroup[] = [
  {
    id: 'basics',
    title: 'Element UI · Vue 2.7',
    subtitle: 'model: visible · LayerTemplate · confirm() · RouterView :as',
    items: [
      {
        id: 'basic-open',
        title: '三行打开',
        description:
          'createLayer(Dialog, { model: \'visible\' }) — Element UI 不走 Vue 2 默认 value/input。',
        tags: ['createLayer', 'model: visible', 'defineLayer', 'LayerTemplate'],
        component: BasicDemo,
        files: filesFor('01-basic'),
      },
      {
        id: 'crud',
        title: '列表 CRUD',
        description:
          'open({ props }) 传参 + 调用方 LayerTemplate 注入 content #header；footer 由表单投递。',
        tags: ['open(props)', 'closeOn', 'LayerTemplate'],
        component: CrudDemo,
        files: filesFor('02-crud'),
      },
      {
        id: 'confirm',
        title: 'confirm() Promise',
        description:
          'await dialog.confirm()；confirmed: true 的 closeOn 才会 resolve。',
        tags: ['confirm()', 'LayerConfirmError'],
        component: ConfirmDemo,
        files: filesFor('03-confirm'),
      },
      {
        id: 'attrs-shell',
        title: '$attrs 透传',
        description:
          'ShellDialog 只声明 visible / title。width 与 customClass 经 $attrs 转到内部 el-dialog。',
        tags: ['$attrs', '$listeners', 'model: visible'],
        component: AttrsShellDemo,
        files: filesFor('04-attrs-shell'),
      },
      {
        id: 'router-link',
        title: 'RouterView 作 :as',
        description:
          '详情路由把 RouterView 组件直接交给 LinkContent。defineLayer 的 title / actions 落到 PageShell。',
        tags: ['createLayerLink', 'LinkContent :as', 'RouterView'],
        component: RouterLinkDemo,
        files: filesFor('05-router-link'),
      },
    ],
  },
]
