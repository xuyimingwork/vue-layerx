<script setup lang="ts">
import { createLayerLink } from 'vue-layerx'
import { contentComponents } from '@/content/registry'
import { ChatDialog, ChatDrawer, useChatLayer } from '@/core/layers'
import type { ChatMessage, LayerHostMode } from './types'

const props = defineProps<{
  message: ChatMessage
}>()

const emit = defineEmits<{
  open: []
  switchHost: [host: LayerHostMode]
}>()

const layer = useChatLayer()
const { LinkContent, LinkSlot, getLink } = createLayerLink()

function resolveContent(name: string) {
  const component = contentComponents[name]
  if (!component) throw new Error(`Unknown content: ${name}`)
  return component
}

function onOpenLink() {
  const widget = props.message.widget
  if (!widget || widget.host === 'inline') return

  emit('open')
  const isDrawer = widget.host === 'drawer'
  const mobile =
    typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches

  layer.open({
    component: resolveContent(widget.content),
    props: widget.props,
    container: {
      component: isDrawer ? ChatDrawer : ChatDialog,
      props: isDrawer
        ? mobile
          ? { size: '78%', direction: 'btt' }
          : { size: '420px', direction: 'rtl' }
        : { width: mobile ? '92%' : '480px' },
    },
  })
}
</script>

<template>
  <div class="bubble" :class="[`bubble--${message.role}`]">
    <p v-if="message.text" class="bubble__text">{{ message.text }}<button
      v-if="message.widget && message.widget.host !== 'inline'"
      type="button"
      class="bubble__link"
      @click="onOpenLink"
    >{{ message.widget.linkLabel || '查看详细' }}</button></p>

    <template v-if="message.widget?.host === 'inline'">
      <div class="bubble__embed">
        <LinkContent
          :as="resolveContent(message.widget.content)"
          v-bind="message.widget.props ?? {}"
        />
        <div v-if="getLink().slots.actions" class="bubble__actions">
          <LinkSlot name="actions" />
        </div>
      </div>

      <p class="bubble__hint">当前详情组件平铺展示，也可以使用<button
        type="button"
        class="bubble__link"
        @click="emit('switchHost', 'dialog')"
      >弹窗</button>或<button
        type="button"
        class="bubble__link"
        @click="emit('switchHost', 'drawer')"
      >抽屉</button>展示。</p>
    </template>
  </div>
</template>

<style scoped>
.bubble {
  max-width: min(100%, 420px);
  padding: 12px 14px;
  border-radius: 14px;
  font-size: 14px;
  line-height: 1.55;
}

.bubble--user {
  margin-left: auto;
  background: var(--chat-user);
  color: #fff;
  border-bottom-right-radius: 4px;
}

.bubble--assistant {
  margin-right: auto;
  background: var(--chat-assistant);
  color: #111827;
  border-bottom-left-radius: 4px;
}

.bubble__text {
  margin: 0;
  white-space: pre-wrap;
}

.bubble__hint {
  margin: 10px 0 0;
  font-size: 13px;
  color: var(--chat-muted);
}

.bubble__embed {
  margin-top: 12px;
  padding: 12px;
  background: var(--chat-surface);
  border: 1px solid var(--chat-border);
  border-radius: 10px;
}

.bubble__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--el-border-color-lighter);
}

.bubble__link {
  display: inline-block;
  margin: 0 2px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--chat-link);
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
  white-space: nowrap;
  cursor: pointer;
}

.bubble--user .bubble__link {
  color: #dbeafe;
}
</style>
