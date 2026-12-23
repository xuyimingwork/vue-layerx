<script setup lang="ts">
const users = [
  { id: 'u1001', name: '张三' },
  { id: 'u1002', name: '李四' },
]
</script>

<template>
  <section class="user-list">
    <p class="user-list__hint">
      列表页走普通 <code>&lt;RouterView /&gt;</code>。点开详情后，宿主切到
      <code>LinkContent :as="RouterView"</code>。
    </p>
    <ul>
      <li v-for="user in users" :key="user.id">
        <span>{{ user.name }}</span>
        <router-link
          :to="{ name: 'router-link-detail', params: { userId: user.id } }"
        >
          查看详情
        </router-link>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.user-list {
  padding: 16px;
  border: 1px solid var(--pg-border);
  border-radius: 8px;
  background: var(--pg-surface);
}

.user-list__hint {
  margin: 0 0 12px;
  font-size: 13px;
  color: var(--pg-muted);
  line-height: 1.55;
}

.user-list ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.user-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 0;
  border-top: 1px solid var(--pg-border);
}

.user-list a {
  color: var(--pg-accent);
  text-decoration: none;
}
</style>
