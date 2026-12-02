<script setup lang="ts">
import { watch } from 'vue'
import { demoDrawer, setDrawerLocale } from '../demo-drawer'
import { useIsEn } from '../locale'
import { syncSiteLocale } from '../i18n'

/** 挂在 layout-bottom：给模块级 demoDrawer 绑定 VitePress / Element Plus 上下文 */
demoDrawer.bindHost()

// 同步站点语言：vue-i18n 全局 locale（demo 文案）+ 抽屉标题、报错
const isEn = useIsEn()
watch(
  isEn,
  (v) => {
    syncSiteLocale(v)
    setDrawerLocale(v)
  },
  { immediate: true },
)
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
