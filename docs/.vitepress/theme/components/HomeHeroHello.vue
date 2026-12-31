<script setup lang="ts">
defineProps<{
  isEn: boolean
}>()
</script>

<template>
  <div class="hello">
    <p class="hello__lead">
      {{ isEn ? 'Opened with dialog.$open()' : '已通过 dialog.$open() 打开' }}
    </p>
    <p class="hello__body">
      {{
        isEn
          ? 'This is a regular Vue component. Close the dialog and it can still be reused on the page.'
          : '这是一个普通 Vue 组件。关掉弹窗后，它仍然可以在页面里复用。'
      }}
    </p>
  </div>
</template>

<style scoped>
.hello {
  padding: 4px 0 8px;
}

.hello__lead {
  margin: 0 0 8px;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--el-text-color-primary);
}

.hello__body {
  margin: 0;
  font-size: 14px;
  line-height: 1.7;
  color: var(--el-text-color-regular);
}
</style>
