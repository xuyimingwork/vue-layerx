<script setup lang="ts">
import { computed } from 'vue'
import { highlight, type SourceLang } from './highlight'

const props = defineProps<{
  code: string
  lang: SourceLang
  lineNumbers?: boolean
  marked?: Set<number>
}>()

const lines = computed(() => highlight(props.code, props.lang))
</script>

<template>
  <pre class="code-block"><code><span
    v-for="(tokens, index) in lines"
    :key="index"
    class="code-block__line"
    :class="{ 'code-block__line--marked': marked?.has(index) }"
    :data-line="index"
  ><span v-if="lineNumbers" class="code-block__number" aria-hidden="true">{{ index + 1 }}</span><span
    v-for="(token, tokenIndex) in tokens"
    :key="tokenIndex"
    :class="token.kind && `tok-${token.kind}`"
  >{{ token.text }}</span></span></code></pre>
</template>

<style scoped>
.code-block {
  margin: 0;
  padding: 10px 0;
  min-width: max-content;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.65;
  color: #24292e;
}

.code-block code {
  font-family: inherit;
}

.code-block__line {
  display: block;
  min-height: 1.65em;
  padding: 0 16px;
  border-left: 3px solid transparent;
}

.code-block__line--marked {
  background: rgb(15 118 110 / 7%);
  border-left-color: var(--chat-accent);
}

.code-block__number {
  display: inline-block;
  width: 3ch;
  margin-right: 16px;
  text-align: right;
  color: #a0a8b4;
  user-select: none;
}

.tok-keyword { color: #d73a49; }
.tok-string { color: #032f62; }
.tok-comment { color: #6a737d; }
.tok-number { color: #005cc5; }
.tok-tag { color: #22863a; }
.tok-attr { color: #6f42c1; }
.tok-fn { color: #6f42c1; }
.tok-type { color: #b45309; }
</style>
