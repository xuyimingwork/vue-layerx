<script setup lang="ts">
import { ref, type Component } from 'vue'
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { ElButton, ElRadioButton, ElRadioGroup } from 'element-plus'
import { useDialog } from '../shared/layers'
import ProfileForm from './ProfileForm.vue'
import NoteForm from './NoteForm.vue'
import messages from './messages'

const { t } = useDemoI18n(messages)

const options: { id: string; labelKey: string; component: Component }[] = [
  { id: 'profile', labelKey: 'profileForm', component: ProfileForm },
  { id: 'note', labelKey: 'noteForm', component: NoteForm },
]

const selected = ref(options[0]!.id)
const layer = useDialog()

function openSelected() {
  const hit = options.find((o) => o.id === selected.value)!
  layer.open({
    component: hit.component,
  })
}
</script>

<template>
  <div class="dynamic-demo">
    <p class="hint">
      {{ t('hint1') }}<code>component</code>{{ t('hint2') }}
    </p>
    <ElRadioGroup v-model="selected" size="small">
      <ElRadioButton v-for="o in options" :key="o.id" :value="o.id">
        {{ t(o.labelKey) }}
      </ElRadioButton>
    </ElRadioGroup>
    <ElButton type="primary" @click="openSelected">{{ t('open') }}</ElButton>
  </div>
</template>

<style scoped>
.dynamic-demo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.hint {
  flex: 1 1 100%;
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--vp-c-text-2);
}

.hint code {
  padding: 1px 4px;
  border-radius: 3px;
  background: var(--vp-c-bg-soft);
  font-size: 12px;
}
</style>
