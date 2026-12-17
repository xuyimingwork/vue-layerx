<script setup lang="ts">
import { ref } from 'vue'
import { ElButton, ElInput } from 'element-plus'
import MessageList from './MessageList.vue'
import {
  createUserMessage,
  createWelcomeMessage,
  QUICK_INTENTS,
  replyForQuickIntent,
  resolveAssistantReply,
} from './script'
import type { ChatMessage } from './types'

const messages = ref<ChatMessage[]>([createWelcomeMessage()])
const draft = ref('')

function pushTurn(userText: string, assistant: ChatMessage) {
  messages.value.push(createUserMessage(userText), assistant)
}

function runQuickIntent(id: string) {
  const { userText, assistant } = replyForQuickIntent(id)
  pushTurn(userText, assistant)
}

function send() {
  const text = draft.value.trim()
  if (!text) return
  draft.value = ''
  pushTurn(text, resolveAssistantReply(text))
}
</script>

<template>
  <div class="chat">
    <header class="chat__header">
      <div>
        <h1 class="chat__title">vue-layerx · AI Chat</h1>
        <p class="chat__subtitle">
          业务按钮默认气泡平铺；再点「用弹窗 / 抽屉查看」同一
          <code>content</code> 改 <code>host</code>（按次切
          <code>container</code>）。
        </p>
      </div>
    </header>

    <MessageList class="chat__messages" :messages="messages" />

    <footer class="chat__footer">
      <div class="chat__intents">
        <ElButton
          v-for="intent in QUICK_INTENTS.filter((i) => !i.id.startsWith('as-'))"
          :key="intent.id"
          size="small"
          round
          @click="runQuickIntent(intent.id)"
        >
          {{ intent.label }}
        </ElButton>
        <span class="chat__intents-sep" aria-hidden="true" />
        <ElButton
          v-for="intent in QUICK_INTENTS.filter((i) => i.id.startsWith('as-'))"
          :key="intent.id"
          size="small"
          round
          plain
          @click="runQuickIntent(intent.id)"
        >
          {{ intent.label }}
        </ElButton>
      </div>
      <div class="chat__composer">
        <ElInput
          v-model="draft"
          placeholder="输入消息，或点上方快捷意图…"
          clearable
          @keyup.enter="send"
        />
        <ElButton type="primary" @click="send">发送</ElButton>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.chat {
  display: flex;
  flex-direction: column;
  width: min(720px, 100%);
  height: 100%;
  margin: 0 auto;
  background: var(--chat-surface);
  border: 1px solid var(--chat-border);
  border-radius: 16px;
  box-shadow: 0 12px 40px rgb(15 23 42 / 8%);
  overflow: hidden;
}

.chat__header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px 16px;
  padding: 18px 20px 12px;
  border-bottom: 1px solid var(--chat-border);
}

.chat__title {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.chat__subtitle {
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--chat-muted);
  max-width: 56ch;
}

.chat__subtitle code {
  font-size: 12px;
  padding: 1px 4px;
  border-radius: 4px;
  background: #f3f4f6;
  color: var(--chat-accent);
}

.chat__messages {
  min-height: 0;
  flex: 1;
}

.chat__footer {
  border-top: 1px solid var(--chat-border);
  background: #fafafa;
}

.chat__intents {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 12px 20px 0;
}

.chat__intents-sep {
  width: 1px;
  height: 20px;
  margin: 0 4px;
  background: var(--chat-border);
}

.chat__composer {
  display: flex;
  gap: 10px;
  padding: 12px 20px 18px;
}

@media (max-width: 768px) {
  .chat {
    width: 100%;
    border: none;
    border-radius: 0;
    box-shadow: none;
  }

  .chat__header {
    padding: 14px 16px 10px;
  }

  .chat__intents {
    padding: 12px 16px 0;
  }

  .chat__composer {
    padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px));
  }
}
</style>
