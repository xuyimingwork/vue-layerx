<script setup lang="ts">
defineProps<{
  id?: number
  mode?: string
}>()
</script>

<template>
  <div class="hello">
    <p class="hello__id">
      id：<strong>{{ id ?? '（未传）' }}</strong>
    </p>
    <p class="hello__mode">
      mode：<code>{{ mode ?? '（无默认）' }}</code>
    </p>
  </div>
</template>

<style scoped>
.hello {
  font-size: 14px;
  line-height: 1.6;
}

.hello__id {
  margin: 0 0 8px;
  font-size: 18px;
}

.hello__mode {
  margin: 0;
  color: var(--el-text-color-secondary);
}

.hello code {
  padding: 1px 6px;
  border-radius: 3px;
  background: var(--el-fill-color-light);
  font-size: 13px;
}
</style>
