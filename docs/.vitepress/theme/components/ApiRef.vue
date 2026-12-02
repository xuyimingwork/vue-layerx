<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { ElPopover } from 'element-plus'
import MarkdownIt from 'markdown-it'
import zhData from '../../api-ref-data.zh.json'
import enData from '../../api-ref-data.en.json'

const props = defineProps<{
  label: string
  slug: string
}>()

type RefEntry = { title: string; markdown: string }
const catalogs: Record<string, Record<string, RefEntry>> = {
  zh: zhData as Record<string, RefEntry>,
  en: enData as Record<string, RefEntry>,
}

const { lang } = useData()
const md = new MarkdownIt({ html: true, linkify: true })

const locale = computed(() => (lang.value?.startsWith('en') ? 'en' : 'zh'))
const entry = computed(() => catalogs[locale.value]?.[props.slug])
const href = computed(() => withBase(`/guide/reference/api#${props.slug}`))
const html = computed(() => (entry.value ? md.render(entry.value.markdown) : ''))
const moreLabel = computed(() =>
  locale.value === 'en' ? 'View full API →' : '查看完整 API →',
)
</script>

<template>
  <ElPopover
    v-if="entry"
    placement="bottom-start"
    :width="420"
    trigger="hover"
    :show-after="120"
    :hide-after="80"
    popper-class="api-ref-popper"
  >
    <template #reference>
      <a class="api-ref__link" :href="href">{{ label }}</a>
    </template>
    <div class="api-ref__tip">
      <strong class="api-ref__title">{{ entry.title }}</strong>
      <div class="api-ref__body vp-doc" v-html="html" />
      <a class="api-ref__more" :href="href">{{ moreLabel }}</a>
    </div>
  </ElPopover>
  <a v-else class="api-ref__link" :href="href">{{ label }}</a>
</template>

<style scoped>
.api-ref__link {
  font-weight: 500;
  text-decoration: underline;
  text-decoration-style: dotted;
  text-underline-offset: 3px;
}

.api-ref__tip {
  text-align: left;
  font-weight: 400;
}

.api-ref__title {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
}

.api-ref__body {
  font-size: 12px;
  line-height: 1.5;
  max-height: 280px;
  overflow: auto;
}

.api-ref__body :deep(h1),
.api-ref__body :deep(h2),
.api-ref__body :deep(h3),
.api-ref__body :deep(h4) {
  margin: 8px 0 4px;
  font-size: 13px;
}

.api-ref__body :deep(pre) {
  margin: 8px 0;
  padding: 8px 10px;
  font-size: 11px;
  overflow: auto;
}

.api-ref__body :deep(table) {
  display: block;
  overflow: auto;
  font-size: 11px;
}

.api-ref__body :deep(p) {
  margin: 6px 0;
}

.api-ref__more {
  display: inline-block;
  margin-top: 8px;
  font-size: 12px;
}
</style>

<style>
/* Teleported popper — must be unscoped */
.api-ref-popper.el-popover.el-popper {
  max-width: min(420px, 85vw);
  padding: 12px 14px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-elv);
  box-shadow: var(--vp-shadow-3);
  color: var(--vp-c-text-1);
}

.api-ref-popper.el-popover.el-popper .el-popper__arrow::before {
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-elv);
}
</style>
