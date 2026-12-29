<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { ChatMessage, LayerHostMode } from './types'
import MessageBubble from './MessageBubble.vue'

const props = defineProps<{
  messages: ChatMessage[]
  inspectable?: boolean
  activeId?: string
}>()

const emit = defineEmits<{
  inspect: [id: string]
  switchHost: [message: ChatMessage, host: LayerHostMode]
}>()

const listRef = ref<HTMLElement | null>(null)
const innerRef = ref<HTMLElement | null>(null)

function scrollToBottom() {
  const el = listRef.value
  if (el) el.scrollTop = el.scrollHeight
}

async function scrollToBottomSoon() {
  await nextTick()
  scrollToBottom()
  requestAnimationFrame(() => {
    requestAnimationFrame(scrollToBottom)
  })
}

watch(
  () => props.messages.length,
  () => {
    void scrollToBottomSoon()
  },
)

let resizeObserver: ResizeObserver | undefined

onMounted(() => {
  const inner = innerRef.value
  if (!inner || typeof ResizeObserver === 'undefined') return
  resizeObserver = new ResizeObserver(() => {
    scrollToBottom()
  })
  resizeObserver.observe(inner)
  void scrollToBottomSoon()
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
})
</script>

<template>
  <div ref="listRef" class="message-list">
    <div ref="innerRef" class="message-list__inner">
      <div
        v-for="message in messages"
        :key="message.id"
        class="message-list__row"
        :class="`message-list__row--${message.role}`"
      >
        <div class="message-list__meta">
          <span class="message-list__role">{{ message.role === 'user' ? '你' : '助手' }}</span>
          <button
            v-if="inspectable && message.widget"
            type="button"
            class="message-list__inspect"
            :class="{ 'message-list__inspect--active': message.id === activeId }"
            :aria-pressed="message.id === activeId"
            @click="emit('inspect', message.id)"
          >
            {{ message.widget.content }} · {{ message.widget.host }}
          </button>
        </div>
        <MessageBubble
          :message="message"
          @open="emit('inspect', message.id)"
          @switch-host="emit('switchHost', message, $event)"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.message-list {
  flex: 1;
  overflow: auto;
  padding: 16px 20px 8px;
  min-height: 0;
}

.message-list__inner {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.message-list__row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.message-list__row--user {
  align-items: flex-end;
}

.message-list__row--assistant {
  align-items: flex-start;
}

.message-list__role {
  font-size: 12px;
  color: var(--chat-muted);
  font-weight: 500;
}

.message-list__meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.message-list__inspect {
  padding: 0 8px;
  border: 1px solid var(--chat-border);
  border-radius: 999px;
  background: #fff;
  color: var(--chat-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  line-height: 18px;
  cursor: pointer;
}

.message-list__inspect:hover,
.message-list__inspect--active {
  border-color: var(--chat-accent);
  color: var(--chat-accent);
}

.message-list__inspect--active {
  background: #f0fdfa;
}

@media (max-width: 768px) {
  .message-list {
    padding: 12px 16px 8px;
  }
}
</style>
