import type { Component } from 'vue'
import type { DemoFile } from './components/DemoBlock.vue'

export interface SharedDemoEntry {
  load: () => Promise<{
    demo: Component
    files: DemoFile[]
    title?: string
    titleEn?: string
    hint?: string
    hintEn?: string
    width?: number
  }>
}

const gettingStartedRaw = import.meta.glob('../../examples/getting-started/*.{vue,ts}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>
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
const layerTemplateContainerRaw = import.meta.glob(
  '../../examples/layer-template-container/*.{vue,ts}',
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
) as Record<string, string>
const layerTemplateContentRaw = import.meta.glob(
  '../../examples/layer-template-content/*.{vue,ts}',
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
) as Record<string, string>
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

/** For intro: basic uses App.vue; basic-reopen uses ReopenApp.vue — filter source tabs. */
function introFiles(preferApp: string) {
  return filesFrom(introRaw, [preferApp, 'HelloWorld.vue']).filter((f) => {
    if (f.name === 'layers.ts') return false
    if (preferApp === 'App.vue') return f.name !== 'ReopenApp.vue'
    return f.name !== 'App.vue'
  })
}

// scripts/bundle-guide-md.mjs 静态读取这里的 id 和每项唯一的 import() 入口
export const demoRegistry: Record<string, SharedDemoEntry> = {
  'getting-started': {
    async load() {
      const demo = (await import('../../examples/getting-started/App.vue')).default
      return {
        demo,
        title: '快速开始',
        titleEn: 'Getting Started',
        files: filesFrom(gettingStartedRaw, ['App.vue', 'HelloWorld.vue']),
      }
    },
  },
  basic: {
    async load() {
      const demo = (await import('../../examples/intro/App.vue')).default
      return {
        demo,
        title: '基本用法',
        titleEn: 'Basic Usage',
        hint: '先改 mode 再打开才看得到实例默认值；$open 与 open({ props }) 等价，可用 close() 关掉。',
        hintEn:
          'Change mode before open for instance defaults; $open ≡ open({ props }); use close() to dismiss.',
        files: introFiles('App.vue'),
      }
    },
  },
  'basic-reopen': {
    async load() {
      const demo = (await import('../../examples/intro/ReopenApp.vue')).default
      return {
        demo,
        title: '打开中再次 $open',
        titleEn: 'Calling $open Again While Open',
        hint: '先 $open({ id: 1 })，再 $open({ mode: \'create\' })——看内容里 id 被整份替换掉。',
        hintEn:
          'First $open({ id: 1 }), then $open({ mode: \'create\' })—watch id drop from a full replace.',
        files: introFiles('ReopenApp.vue').map((f) =>
          f.name === 'ReopenApp.vue' ? { ...f, name: 'App.vue' } : f,
        ),
      }
    },
  },
  'close-on': {
    async load() {
      const demo = (await import('../../examples/close-on/App.vue')).default
      return {
        demo,
        title: 'closeOn 关闭',
        titleEn: 'closeOn',
        hint: 'cancel 即关；ok 仅 when(valid===true) 时关；也可用外部 close()。看「最近事件」。',
        hintEn:
          'cancel always closes; ok only when when(valid===true); external close() works too. Watch “Last event”.',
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
        titleEn: 'confirm / $confirm',
        hint: 'await $confirm：确定 resolve；取消 reject。弹层开着时可试 busy / $open 忽略。',
        hintEn:
          'await $confirm: OK resolves; cancel rejects. While open, try busy / ignored $open.',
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
        titleEn: 'defineLayer',
        hint: '弹层内 title / closeOn 来自 defineLayer；下方 inline 同一组件不受影响。',
        hintEn:
          'In-layer title/closeOn come from defineLayer; the inline copy below is unaffected.',
        files: filesFrom(defineLayerRaw, ['App.vue', 'Panel.vue', 'layers.ts']),
      }
    },
  },
  'layer-template-container': {
    async load() {
      const demo = (await import('../../examples/layer-template-container/App.vue')).default
      return {
        demo,
        title: '调用方 → 容器',
        titleEn: 'Caller → Container',
        hint: 'LayerTemplate 加 container，把关闭按钮投到 Dialog #footer。',
        hintEn: 'LayerTemplate with container delivers Close into Dialog #footer.',
        files: filesFrom(layerTemplateContainerRaw, ['App.vue', 'BodyContent.vue']),
      }
    },
  },
  'layer-template-content': {
    async load() {
      const demo = (await import('../../examples/layer-template-content/App.vue')).default
      return {
        demo,
        title: '调用方 → 内容',
        titleEn: 'Caller → Content',
        hint: '不加 container 时投递给内容 #extra；打开后正文下方可见附带说明。',
        hintEn: 'Without container, slots go to content #extra—see the note under the body.',
        files: filesFrom(layerTemplateContentRaw, ['App.vue', 'FormContent.vue']),
      }
    },
  },
  'layer-template': {
    async load() {
      const demo = (await import('../../examples/layer-template/App.vue')).default
      return {
        demo,
        title: '内容 → 容器',
        titleEn: 'Content → Container',
        hint: '内容内 :to="defineLayer()"，确定按钮投到容器 #footer。',
        hintEn: 'Inside content, :to="defineLayer()" delivers OK to container #footer.',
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
        titleEn: 'Config Merge Priority',
        hint: '默认 width 来自 define(420)；「覆盖」改写同字段，「合并」open 只加 id。',
        hintEn:
          'Default width is define’s 420; Override rewrites same keys; Merge open only adds id.',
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
        titleEn: 'LayerNoContainer Incremental Migration',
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
