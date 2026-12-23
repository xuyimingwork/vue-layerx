<template>
  <el-container class="app-layout">
    <el-aside width="180px" class="app-layout__aside">
      <div class="app-layout__brand">运营后台</div>
      <el-menu :default-active="'/users'" router>
        <el-menu-item index="/users">用户管理</el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="app-layout__header">
        <span>用户管理</span>
        <span class="app-layout__hint">
          同一份 UserDetail：详情页底部浮动 toolbar、Dialog footer、Drawer header-end
        </span>
      </el-header>

      <el-main class="app-layout__main">
        <slot />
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
  border-bottom: 1px solid var(--el-border-color-lighter);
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
