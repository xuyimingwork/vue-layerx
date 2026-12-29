<script setup lang="ts">
import { defineAsyncComponent, onBeforeUnmount, ref } from 'vue'
import { ElButton, ElInput } from 'element-plus'
import MessageList from './MessageList.vue'
import {
  createUserMessage,
  createWelcomeMessage,
  QUICK_INTENTS,
  replyForHostSwitch,
  replyForQuickIntent,
  resolveAssistantReply,
} from './script'
import type { ChatMessage, LayerHostMode } from './types'
import { docsUrl } from '../../../demos-shared/docs-url'

const SourcePanel = defineAsyncComponent(() => import('@/source/SourcePanel.vue'))

const messages = ref<ChatMessage[]>([createWelcomeMessage()])
const draft = ref('')
const activeId = ref<string>()

const wideQuery = window.matchMedia('(min-width: 1200px)')
const wide = ref(wideQuery.matches)
const onWideChange = (event: MediaQueryListEvent) => {
  wide.value = event.matches
}
wideQuery.addEventListener('change', onWideChange)
onBeforeUnmount(() => wideQuery.removeEventListener('change', onWideChange))

let queue: Promise<void> = Promise.resolve()

function pushTurn(userText: string, assistant: ChatMessage | Promise<ChatMessage>) {
  queue = queue.then(async () => {
    messages.value.push(createUserMessage(userText))
    const reply = await assistant
    messages.value.push(reply)
    if (reply.widget) activeId.value = reply.id
  })
}

function switchHost(message: ChatMessage, host: LayerHostMode) {
  if (!message.widget) return
  const { userText, assistant } = replyForHostSwitch(message.widget.content, host)
  pushTurn(userText, assistant)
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
  <div class="workspace" :class="{ 'workspace--wide': wide }">
    <div class="chat">
      <header class="chat__header">
        <div>
          <h1 class="chat__title">
            <a class="chat__docs" :href="docsUrl" title="返回文档">Vue Layerx</a> · AI Chat
          </h1>
          <p class="chat__subtitle">
            业务内容默认平铺在气泡里；点详情下方的「弹窗」或「抽屉」，同一
            <code>content</code> 改 <code>host</code>（按次切
            <code>container</code>）。
          </p>
        </div>
      </header>

      <MessageList
        class="chat__messages"
        :messages="messages"
        :inspectable="wide"
        :active-id="activeId"
        @inspect="activeId = $event"
        @switch-host="switchHost"
      />

      <footer class="chat__footer">
        <div class="chat__intents">
          <ElButton
            v-for="intent in QUICK_INTENTS"
            :key="intent.id"
            size="small"
            round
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

    <SourcePanel v-if="wide" :messages="messages" :active-id="activeId" />
  </div>
</template>

<style scoped>
.workspace {
  display: flex;
  justify-content: center;
  gap: 20px;
  width: 100%;
  height: 100%;
  margin: 0 auto;
}

.workspace--wide {
  max-width: 1440px;
}

.workspace--wide .chat {
  flex: 1 1 520px;
  min-width: 0;
  max-width: 720px;
  width: auto;
  margin: 0;
}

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

.chat__docs {
  color: var(--chat-accent);
  text-decoration: none;
}

.chat__docs:hover,
.chat__docs:focus-visible {
  text-decoration: underline;
  text-underline-offset: 3px;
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
