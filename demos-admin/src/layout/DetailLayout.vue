<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { ElButton } from 'element-plus'
import { createLayerLink } from 'vue-layerx'

const route = useRoute()
const router = useRouter()
const { LinkContent, LinkSlot, getLinkProp } = createLayerLink()
</script>

<template>
  <section class="detail-layout">
    <header class="detail-layout__header">
      <h1>{{ getLinkProp('title', route.meta.title ?? '详情') }}</h1>
    </header>
    <div class="detail-layout__body">
      <RouterView v-slot="{ Component }">
        <KeepAlive>
          <LinkContent
            v-if="Component"
            :as="Component"
            :key="route.name"
          />
        </KeepAlive>
      </RouterView>
    </div>
    <footer class="detail-layout__toolbar">
      <ElButton
        @click="
          router.push({
            name: (route.meta.backTo as string | undefined) ?? 'users',
          })
        "
      >
        返回列表
      </ElButton>
      <div class="detail-layout__actions">
        <LinkSlot name="actions" />
      </div>
    </footer>
  </section>
</template>

<style scoped>
.detail-layout {
  display: flex;
  flex-direction: column;
  min-height: 480px;
  max-height: calc(100vh - 88px);
  border: 1px solid var(--el-border-color);
  border-radius: 8px;
  background: var(--el-bg-color);
  overflow: auto;
}

.detail-layout__header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.detail-layout__header h1 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.detail-layout__body {
  flex: 1;
  padding: 16px 16px 8px;
}

.detail-layout__toolbar {
  position: sticky;
  bottom: 16px;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 8px 16px 16px;
  padding: 10px 12px;
  border: 1px solid var(--el-border-color-light);
  border-radius: 10px;
  background: color-mix(in srgb, var(--el-bg-color) 88%, transparent);
  box-shadow:
    0 1px 2px rgb(0 0 0 / 4%),
    0 10px 24px rgb(0 0 0 / 8%);
  backdrop-filter: blur(10px);
}

.detail-layout__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  margin-left: auto;
}
</style>
