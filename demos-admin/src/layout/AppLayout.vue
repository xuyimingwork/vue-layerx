<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { docsUrl } from '../../../demos-shared/docs-url'

const route = useRoute()

// 按匹配到的路由记录缓存：同一布局/页面只保留一份实例，
// 不随 params / query 变化拆出多份（例如 /users/u1001 与 /users/u1002）。
const viewKey = computed(() => route.matched[1]?.path ?? route.path)

// 外层只缓存列表页；详情布局不作为 KeepAlive 缓存项，避免失活的布局
// 仍跟随全局路由驱动内部 RouterView。详情页缓存在 DetailLayout 内层。
const cachedViews = ['UserList', 'OrderList']

const activeMenu = computed(() =>
  route.path.startsWith('/orders') ? '/orders' : '/users',
)

const sectionTitle = computed(() =>
  activeMenu.value === '/orders' ? '订单管理' : '用户管理',
)
</script>

<template>
  <el-container class="app-layout">
    <el-aside width="200px" class="app-layout__aside">
      <div class="app-layout__brand">
        <span>
          <a class="app-layout__docs" :href="docsUrl" title="返回文档">Vue Layerx</a> · Admin
        </span>
      </div>
      <el-menu :default-active="activeMenu" router>
        <el-menu-item index="/users">用户管理</el-menu-item>
        <el-menu-item index="/orders">订单管理</el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="app-layout__header">
        <span>{{ sectionTitle }}</span>
        <span class="app-layout__hint">
          同一份 UserDetail / OrderDetail：详情页底部浮动 toolbar、Dialog footer、Drawer header-end
        </span>
      </el-header>

      <el-main class="app-layout__main">
        <RouterView v-slot="{ Component }">
          <KeepAlive :include="cachedViews">
            <component v-if="Component" :is="Component" :key="viewKey" />
          </KeepAlive>
        </RouterView>
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.app-layout {
  height: 100%;
  background: var(--el-bg-color-page);
}

.app-layout__aside {
  border-right: 1px solid var(--el-border-color);
  background: var(--el-bg-color);
}

.app-layout__brand {
  height: 56px;
  display: flex;
  align-items: center;
  padding: 0 20px;
  font-weight: 700;
  white-space: nowrap;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.app-layout__docs {
  color: var(--el-color-primary);
  text-decoration: none;
}

.app-layout__docs:hover,
.app-layout__docs:focus-visible {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.app-layout__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: 56px;
  background: var(--el-bg-color);
  border-bottom: 1px solid var(--el-border-color-lighter);
  font-weight: 600;
}

.app-layout__hint {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 400;
  color: var(--el-text-color-secondary);
}

.app-layout__main {
  padding: 16px;
  overflow: auto;
}
</style>
