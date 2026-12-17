<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { ChatMessage } from './types'
import MessageBubble from './MessageBubble.vue'

const props = defineProps<{
  messages: ChatMessage[]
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
        <span class="message-list__role">{{ message.role === 'user' ? '你' : '助手' }}</span>
        <MessageBubble :message="message" />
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

@media (max-width: 768px) {
  .message-list {
    padding: 12px 16px 8px;
  }
}
</style>
