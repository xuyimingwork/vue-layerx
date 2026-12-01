<script setup lang="ts">
import { demoDrawer } from '../demo-drawer'

/** 挂在 layout-bottom：给模块级 demoDrawer 绑定 VitePress / Element Plus 上下文 */
demoDrawer.bindHost()
</script>

<template>
  <!-- renderless host for demoDrawer.bindHost() -->
</template>

<style>
.demo-drawer.el-drawer {
  z-index: 40;
}

.demo-drawer .el-drawer__body {
  padding-top: 8px;
}

.demo-drawer .demo-block {
  margin: 0;
}
</style>
