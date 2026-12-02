<script setup lang="ts">
import { watch } from 'vue'
import { demoDrawer, setDrawerLocale } from '../demo-drawer'
import { useIsEn } from '../locale'

/** 挂在 layout-bottom：给模块级 demoDrawer 绑定 VitePress / Element Plus 上下文 */
demoDrawer.bindHost()

// 同步站点语言到抽屉（标题、报错）
const isEn = useIsEn()
watch(isEn, (v) => setDrawerLocale(v), { immediate: true })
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
