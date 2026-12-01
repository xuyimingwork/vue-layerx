import type { Component } from 'vue'
import type { DemoFile } from './components/DemoBlock.vue'

export interface SharedDemoEntry {
  load: () => Promise<{
    demo: Component
    files: DemoFile[]
    title?: string
    hint?: string
    hintEn?: string
    width?: number
  }>
}

const introRaw = import.meta.glob('../../examples/intro/*.{vue,ts}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>
const closeOnRaw = import.meta.glob('../../examples/close-on/*.{vue,ts}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>
const confirmRaw = import.meta.glob('../../examples/confirm/*.{vue,ts}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>
const defineLayerRaw = import.meta.glob('../../examples/define-layer/*.{vue,ts}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>
const layerTemplateRaw = import.meta.glob('../../examples/layer-template/*.{vue,ts}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>
const configMergeRaw = import.meta.glob('../../examples/config-merge/*.{vue,ts}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>
const noContainerRaw = import.meta.glob('../../examples/no-container/*.{vue,ts}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

function filesFrom(modules: Record<string, string>, prefer: string[] = []): DemoFile[] {
  const entries = Object.entries(modules).map(([path, code]) => ({
    name: path.slice(path.lastIndexOf('/') + 1),
    code,
  }))
  entries.sort((a, b) => {
    const ai = prefer.indexOf(a.name)
    const bi = prefer.indexOf(b.name)
    if (ai !== -1 || bi !== -1) {
      if (ai === -1) return 1
      if (bi === -1) return -1
      return ai - bi
    }
    if (a.name === 'App.vue') return -1
    if (b.name === 'App.vue') return 1
    return a.name.localeCompare(b.name)
  })
  return entries
}

export const demoRegistry: Record<string, SharedDemoEntry> = {
  basic: {
    async load() {
      const demo = (await import('../../examples/intro/App.vue')).default
      return {
        demo,
        title: '基本用法',
        hint: '$open 传入的 id 会进内容；先改 mode 再打开，才看得到实例级默认值（open 是快照）。',
        hintEn:
          '$open props reach content; change mode before open to see instance defaults (open is a snapshot).',
        files: filesFrom(introRaw, ['App.vue', 'HelloWorld.vue', 'layers.ts']),
      }
    },
  },
  'close-on': {
    async load() {
      const demo = (await import('../../examples/close-on/App.vue')).default
      return {
        demo,
        title: 'closeOn 关闭',
        hint: '调用方 closeOn：cancel 即关；ok 仅在 when(valid===true) 时关。看下方「最近事件」。',
        hintEn:
          'Caller closeOn: cancel always closes; ok closes only when when(valid===true). Watch “Last event”.',
        files: filesFrom(closeOnRaw, ['App.vue', 'UserForm.vue']),
      }
    },
  },
  confirm: {
    async load() {
      const demo = (await import('../../examples/confirm/App.vue')).default
      return {
        demo,
        title: 'confirm / $confirm',
        hint: 'await confirm()：确定 resolve 并带回成员；取消 / 关闭走 reject。',
        hintEn: 'await confirm(): OK resolves with members; cancel/close rejects.',
        width: 640,
        files: filesFrom(confirmRaw, ['App.vue', 'MemberPicker.vue', 'members.ts']),
      }
    },
  },
  'define-layer': {
    async load() {
      const demo = (await import('../../examples/define-layer/App.vue')).default
      return {
        demo,
        title: 'defineLayer',
        hint: '弹层内 title / closeOn 来自 defineLayer；下方 inline 同一组件不受影响。',
        hintEn:
          'In-layer title/closeOn come from defineLayer; the inline copy below is unaffected.',
        files: filesFrom(defineLayerRaw, ['App.vue', 'Panel.vue', 'layers.ts']),
      }
    },
  },
  'layer-template': {
    async load() {
      const demo = (await import('../../examples/layer-template/App.vue')).default
      return {
        demo,
        title: 'LayerTemplate',
        hint: '确定按钮经 LayerTemplate 投到容器 #footer，不在内容根节点。',
        hintEn: 'OK is delivered to the container #footer via LayerTemplate, not the content root.',
        files: filesFrom(layerTemplateRaw, ['App.vue', 'HelloContent.vue']),
      }
    },
  },
  'config-merge': {
    async load() {
      const demo = (await import('../../examples/config-merge/App.vue')).default
      return {
        demo,
        title: '配置合并优先级',
        hint: '对比「默认打开」与「open 覆盖」：同字段高优先级覆盖，不同字段合并。',
        hintEn:
          'Compare default open vs open override: same keys override by priority; different keys merge.',
        width: 640,
        files: filesFrom(configMergeRaw, ['App.vue', 'Panel.vue']),
      }
    },
  },
  'no-container': {
    async load() {
      const demo = (await import('../../examples/no-container/App.vue')).default
      return {
        demo,
        title: 'LayerNoContainer 渐进迁移',
        hint: '单体 Dialog 声明 LayerNoContainer 后即可命令式打开，不必预埋 visible。',
        hintEn:
          'An all-in-one Dialog with LayerNoContainer can open imperatively—no pre-mounted visible.',
        files: filesFrom(noContainerRaw, [
          'App.vue',
          'MonolithDefine.vue',
          'MonolithFactory.vue',
        ]),
      }
    },
  },
}
