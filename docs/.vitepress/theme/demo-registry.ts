import type { Component } from 'vue'
import type { DemoFile } from './components/DemoBlock.vue'

export interface SharedDemoEntry {
  load: () => Promise<{
    demo: Component
    files: DemoFile[]
    title?: string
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
        files: filesFrom(noContainerRaw, ['App.vue', 'MonolithDefine.vue', 'MonolithFactory.vue']),
      }
    },
  },
}
