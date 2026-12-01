<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElButton, ElSpace, ElTag } from 'element-plus'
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

/** 预测合并结果：open > use > define > create；列表供对照，非运行时读回 */
const predicted = ref({
  title: 'useLayer 标题',
  width: '420px',
  note: 'useLayer note',
  source: '默认：create + define + use（无 open）',
})

const lines = computed(() => [
  `title → ${predicted.value.title}`,
  `width → ${predicted.value.width}`,
  `note → ${predicted.value.note}`,
])

function openDefault() {
  // use 覆盖 create/define 的 title；width 未被 use 设置 → 取 define 的 420px
  predicted.value = {
    title: 'useLayer 标题',
    width: '420px',
    note: 'useLayer note',
    source: '默认：create + define + use（无 open）',
  }
  dialog.$open()
}

function openOverride() {
  // 同字段：open 覆盖 use/define/create
  predicted.value = {
    title: 'open 标题',
    width: '520px',
    note: 'open note',
    source: '同位置覆盖：open 改写 title / width / note',
  }
  dialog.open({
    props: { note: 'open note' },
    container: { props: { title: 'open 标题', width: '520px' } },
  })
}

function openMerge() {
  // 不同字段合并：open 只加 id，title/width/note 保留下层
  predicted.value = {
    title: 'useLayer 标题',
    width: '420px',
    note: 'useLayer note',
    source: '不同位置合并：open 只加 id，其余保留',
  }
  dialog.open({
    props: { id: 1 },
  })
}
</script>

<template>
  <div class="merge">
    <ElSpace wrap>
      <ElButton type="primary" @click="openDefault">默认打开</ElButton>
      <ElButton @click="openOverride">open 覆盖 title / width / note</ElButton>
      <ElButton @click="openMerge">open 只加 id（合并）</ElButton>
    </ElSpace>
    <p class="merge__source">
      <ElTag size="small" type="info">{{ predicted.source }}</ElTag>
    </p>
    <ul class="merge__keys">
      <li v-for="line in lines" :key="line">{{ line }}</li>
    </ul>
  </div>
</template>

<style scoped>
.merge__source {
  margin: 12px 0 0;
}

.merge__keys {
  margin: 8px 0 0;
  padding: 10px 12px 10px 28px;
  border-radius: 6px;
  background: var(--vp-c-bg-soft);
  font-size: 13px;
  font-family: var(--vp-font-family-mono);
  line-height: 1.6;
  color: var(--vp-c-text-2);
}
</style>
