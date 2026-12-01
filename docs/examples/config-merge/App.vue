<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElButton, ElSpace } from 'element-plus'
import { createLayer } from 'vue-layerx'
import { ElDialog } from 'element-plus'
import Panel from './Panel.vue'

const useDialog = createLayer(ElDialog, {
  props: { width: '360px', appendToBody: true, title: 'createLayer 标题' },
})

const dialog = useDialog(Panel, {
  props: { note: 'useLayer note' },
  container: { props: { title: 'useLayer 标题' } },
})

const effective = ref({
  title: 'useLayer 标题',
  width: '360px',
  note: 'useLayer note',
})

const lines = computed(() => [
  `title → ${effective.value.title}`,
  `width → ${effective.value.width}`,
  `note → ${effective.value.note}`,
])

function openDefault() {
  effective.value = {
    title: 'useLayer 标题',
    width: '360px',
    note: 'useLayer note',
  }
  dialog.$open()
}

function openOverride() {
  effective.value = {
    title: 'open 标题',
    width: '520px',
    note: 'open note',
  }
  dialog.open({
    props: { note: 'open note' },
    container: { props: { title: 'open 标题', width: '520px' } },
  })
}
</script>

<template>
  <div class="merge">
    <ElSpace wrap>
      <ElButton type="primary" @click="openDefault">默认打开（create → define → use）</ElButton>
      <ElButton @click="openOverride">open 覆盖 title / width / note</ElButton>
    </ElSpace>
    <ul class="merge__keys">
      <li v-for="line in lines" :key="line">{{ line }}</li>
    </ul>
  </div>
</template>

<style scoped>
.merge__keys {
  margin: 12px 0 0;
  padding: 10px 12px 10px 28px;
  border-radius: 6px;
  background: var(--vp-c-bg-soft);
  font-size: 13px;
  font-family: var(--vp-font-family-mono);
  line-height: 1.6;
  color: var(--vp-c-text-2);
}
</style>
