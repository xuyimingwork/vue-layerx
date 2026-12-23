<script setup lang="ts">
import { useRouter } from 'vue-router/composables'

const router = useRouter()

function openDemo() {
  void router.push({ name: 'router-link-list' })
}
</script>

<template>
  <div>
    <pre class="snippet"><code>&lt;LinkContainer v-if="isContentHost" :as="PageShell"&gt;
  &lt;LinkContent :as="RouterView" /&gt;
&lt;/LinkContainer&gt;
&lt;RouterView v-else /&gt;</code></pre>

    <p class="hint">
      Vue 2 没有 RouterView 插槽 <code>Component</code>。vue-router 3 的
      <code>RouterView</code> 会把 vnode data 转到匹配页上，所以可以把组件本身传给
      <code>:as</code>；<code>defineLayer</code> 仍能识别内容根。
    </p>

    <el-button type="primary" @click="openDemo">打开路由示例</el-button>
  </div>
</template>

<style scoped>
.hint {
  margin: 0 0 16px;
  font-size: 14px;
  line-height: 1.6;
  color: var(--pg-muted);
}
</style>
