<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { ChatMessage, HostMode } from '@/chat/types'
import CodeBlock from './CodeBlock.vue'
import type { SourceLang } from './highlight'
import { findLayerRanges, loadContentSource, type MarkedRange } from './sources'

const props = defineProps<{
  messages: ChatMessage[]
  activeId?: string
}>()

const collapsed = ref(false)

const HOSTS: { mode: HostMode; label: string; api: string }[] = [
  { mode: 'inline', label: '气泡平铺', api: 'createLayerLink' },
  { mode: 'dialog', label: '弹窗', api: 'ChatDialog' },
  { mode: 'drawer', label: '抽屉', api: 'ChatDrawer' },
]

const active = computed(
  () => props.messages.find((message) => message.id === props.activeId)?.widget,
)
const content = computed(() => active.value?.content ?? 'OrderDetail')

const usage = computed(() => {
  const counts: Record<HostMode, number> = { inline: 0, dialog: 0, drawer: 0 }
  for (const { widget } of props.messages) {
    if (widget?.content === content.value) counts[widget.host]++
  }
  return counts
})

const totalUsage = computed(() => usage.value.inline + usage.value.dialog + usage.value.drawer)

const host = ref<HostMode>('inline')
watch(
  () => props.activeId,
  () => {
    host.value = active.value?.host ?? 'inline'
  },
  { immediate: true },
)

const usageSnippet = computed<{ code: string; lang: SourceLang }>(() => {
  const name = content.value
  if (host.value === 'inline') {
    return {
      lang: 'template',
      code: [
        '<!-- createLayerLink() 提供 LinkContent 和 LinkSlot -->',
        `<LinkContent :as="${name}" v-bind="props" />`,
        '<LinkSlot name="actions" />',
      ].join('\n'),
    }
  }
  const shell = host.value === 'dialog' ? 'ChatDialog' : 'ChatDrawer'
  return {
    lang: 'typescript',
    code: [
      'layer.open({ // layer = useChatLayer()',
      `  component: ${name}, props,`,
      `  container: { component: ${shell} },`,
      '})',
    ].join('\n'),
  }
})

const source = ref('')
const scrollRef = ref<HTMLElement | null>(null)

watch(
  content,
  async (name) => {
    const code = await loadContentSource(name)
    if (name !== content.value) return
    source.value = code
    await nextTick()
    scrollRef.value?.scrollTo({ top: 0, left: 0 })
  },
  { immediate: true },
)

const ranges = computed(() => findLayerRanges(source.value))

const marked = computed(() => {
  const set = new Set<number>()
  for (const range of ranges.value) {
    for (let i = range.start; i <= range.end; i++) set.add(i)
  }
  return set
})

const jumps = computed(() =>
  (['defineLayer', 'LayerTemplate'] as const)
    .map((kind) => ranges.value.find((range) => range.kind === kind))
    .filter((range): range is MarkedRange => !!range),
)

function jumpTo(range: MarkedRange) {
  const container = scrollRef.value
  const line = container?.querySelector<HTMLElement>(`[data-line="${range.start}"]`)
  if (!container || !line) return
  container.scrollTo({ top: Math.max(0, line.offsetTop - 24), behavior: 'smooth' })
}
</script>

<template>
  <aside
    class="source-panel"
    :class="{ 'source-panel--collapsed': collapsed }"
    aria-label="详情源码"
  >
    <button
      type="button"
      class="source-panel__toggle"
      :aria-expanded="!collapsed"
      aria-controls="source-panel-body"
      :title="collapsed ? '展开源码面板' : '收起源码面板'"
      @click="collapsed = !collapsed"
    >
      <svg class="source-panel__chevron" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M6 3.5 10.5 8 6 12.5" />
      </svg>
      <span class="source-panel__toggle-label">{{ collapsed ? '详情源码' : '收起' }}</span>
    </button>

    <div v-show="!collapsed" id="source-panel-body" class="source-panel__body">
      <header class="source-panel__header">
        <h2 class="source-panel__title">一份详情，多处使用</h2>
        <p class="source-panel__subtitle">
          详情组件只写一次，自己声明标题和操作按钮；放在气泡、弹窗还是抽屉里，由调用方决定。
        </p>
      </header>

      <section class="reuse">
        <div class="reuse__origin">
          <code class="reuse__file">{{ content }}.vue</code>
          <span class="reuse__count">
            {{ totalUsage ? `本次对话已使用 ${totalUsage} 次` : '点左侧业务按钮开始' }}
          </span>
        </div>

        <div class="reuse__hosts" role="tablist" aria-label="使用方式">
          <button
            v-for="item in HOSTS"
            :key="item.mode"
            type="button"
            role="tab"
            class="reuse__host"
            :class="{
              'reuse__host--selected': host === item.mode,
              'reuse__host--used': usage[item.mode] > 0,
            }"
            :aria-selected="host === item.mode"
            @click="host = item.mode"
          >
            <span class="reuse__host-label">
              {{ item.label }}
              <span v-if="usage[item.mode]" class="reuse__badge">×{{ usage[item.mode] }}</span>
            </span>
            <code class="reuse__host-api">{{ item.api }}</code>
          </button>
        </div>

        <div class="reuse__snippet" role="tabpanel">
          <CodeBlock :code="usageSnippet.code" :lang="usageSnippet.lang" />
        </div>
      </section>

      <section class="file">
        <div class="file__bar">
          <code class="file__path">src/content/{{ content }}.vue</code>
          <div class="file__jumps">
            <button
              v-for="range in jumps"
              :key="range.kind"
              type="button"
              class="file__jump"
              @click="jumpTo(range)"
            >
              {{ range.kind }}
            </button>
          </div>
        </div>
        <div ref="scrollRef" class="file__body" tabindex="0">
          <CodeBlock v-if="source" :code="source" lang="vue" line-numbers :marked="marked" />
        </div>
        <p class="file__legend">
          <span class="file__swatch" aria-hidden="true" />
          高亮部分是组件声明的宿主配置和操作按钮，各宿主按自己的布局渲染。
        </p>
      </section>
    </div>
  </aside>
</template>

<style scoped>
.source-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  flex: 0 1 540px;
  min-width: 0;
  height: 100%;
  background: var(--chat-surface);
  border: 1px solid var(--chat-border);
  border-radius: 16px;
  box-shadow: 0 12px 40px rgb(15 23 42 / 8%);
  overflow: hidden;
  transition: flex-basis 0.2s ease;
}

.source-panel--collapsed {
  flex-basis: 52px;
  flex-shrink: 0;
}

.source-panel__body {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 420px;
  min-height: 0;
}

.source-panel__toggle {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px 4px 6px;
  border: 1px solid var(--chat-border);
  border-radius: 999px;
  background: var(--chat-surface);
  color: var(--chat-muted);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.source-panel__toggle:hover {
  border-color: var(--chat-accent);
  color: var(--chat-accent);
}

.source-panel__toggle:focus-visible {
  outline: 2px solid var(--chat-accent);
  outline-offset: -2px;
}

.source-panel__chevron {
  flex: none;
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.source-panel--collapsed .source-panel__toggle {
  inset: 0;
  flex-direction: column;
  justify-content: flex-start;
  gap: 10px;
  padding: 18px 0;
  border: none;
  border-radius: inherit;
  background: transparent;
  font-size: 13px;
  font-weight: 600;
}

.source-panel--collapsed .source-panel__toggle:hover {
  background: #f0fdfa;
}

.source-panel--collapsed .source-panel__chevron {
  transform: rotate(180deg);
}

.source-panel--collapsed .source-panel__toggle-label {
  writing-mode: vertical-rl;
  letter-spacing: 0.2em;
}

@media (prefers-reduced-motion: reduce) {
  .source-panel {
    transition: none;
  }
}

.source-panel__header {
  padding: 18px 20px 12px;
}

.source-panel__title {
  margin: 0;
  padding-right: 72px;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.source-panel__subtitle {
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--chat-muted);
}

.reuse {
  padding: 0 20px 16px;
}

.reuse__origin {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.reuse__file {
  padding: 3px 10px;
  border-radius: 6px;
  background: var(--chat-accent);
  color: #fff;
  font-size: 13px;
  font-weight: 600;
}

.reuse__count {
  font-size: 12px;
  color: var(--chat-muted);
}

.reuse__hosts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.reuse__host {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  min-width: 0;
  padding: 8px 10px;
  border: 1px dashed #d1d5db;
  border-radius: 10px;
  background: #fff;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.reuse__host--used {
  border-style: solid;
  border-color: #99d5cf;
}

.reuse__host--selected {
  border-style: solid;
  border-color: var(--chat-accent);
  background: #f0fdfa;
}

.reuse__host-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
}

.reuse__badge {
  padding: 0 6px;
  border-radius: 999px;
  background: #ccfbf1;
  color: var(--chat-accent);
  font-size: 11px;
}

.reuse__host-api {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  color: var(--chat-muted);
}

.reuse__snippet {
  margin-top: 8px;
  min-height: calc(4 * 1.65 * 12.5px + 22px);
  border: 1px solid var(--chat-border);
  border-radius: 10px;
  background: #f6f8fa;
  overflow-x: auto;
}

.file {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  border-top: 1px solid var(--chat-border);
}

.file__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 20px;
  border-bottom: 1px solid var(--chat-border);
}

.file__path {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  color: var(--chat-muted);
}

.file__jumps {
  display: flex;
  gap: 6px;
}

.file__jump {
  padding: 2px 8px;
  border: 1px solid #99d5cf;
  border-radius: 999px;
  background: #f0fdfa;
  color: var(--chat-accent);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  cursor: pointer;
}

.file__jump:hover {
  border-color: var(--chat-accent);
}

.file__body {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: auto;
  background: #f6f8fa;
}

.file__legend {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding: 8px 20px;
  border-top: 1px solid var(--chat-border);
  font-size: 12px;
  color: var(--chat-muted);
}

.file__swatch {
  flex: none;
  width: 12px;
  height: 12px;
  border-left: 3px solid var(--chat-accent);
  background: rgb(15 118 110 / 12%);
}
</style>
