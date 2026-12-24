<script lang="ts">
export default { name: 'RouterLinkPageShell' }
</script>

<script setup lang="ts">
defineProps<{ title?: string }>()
</script>

<template>
  <section class="page-shell" :data-title="title">
    <header class="page-shell__toolbar">
      <h1>{{ title || '用户详情' }}</h1>
      <div class="page-shell__actions">
        <slot name="actions" />
      </div>
    </header>
    <div class="page-shell__body">
      <slot />
    </div>
  </section>
</template>
