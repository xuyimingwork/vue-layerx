<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onMounted,
  ref,
  unref,
  watch,
  type ComponentPublicInstance,
} from 'vue'
import {
  ElAlert,
  ElButton,
  ElDescriptions,
  ElDescriptionsItem,
  ElTag,
  useGlobalConfig,
} from 'element-plus'
import { defineLayer, LayerTemplate } from 'vue-layerx'
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { DEMO_SCOPE_KEY } from './context'
import messages from './messages'

const { t } = useDemoI18n(messages)

const emit = defineEmits<{
  close: []
}>()

const scopeSource = inject(DEMO_SCOPE_KEY, null)
const scope = computed(() => unref(scopeSource))
const epSize = useGlobalConfig('size', 'default')

const buttonRef = ref<ComponentPublicInstance | null>(null)
const buttonBox = ref('')

async function measureButton() {
  await nextTick()
  const el = buttonRef.value?.$el as HTMLElement | undefined
  if (!el) {
    buttonBox.value = ''
    return
  }
  buttonBox.value = `${el.offsetWidth} × ${el.offsetHeight}`
}

onMounted(measureButton)
watch(epSize, measureButton, { flush: 'post' })

const layer = defineLayer({
  props: { title: t('dialogTitle'), width: '440px' },
  content: { closeOn: ['close'] },
})
</script>

<template>
  <ElAlert :type="scope ? 'success' : 'warning'" :closable="false" show-icon>
    {{
      scope
        ? `${t('customInjectPrefix')}${scope.label}`
        : t('customInjectMissed')
    }}
  </ElAlert>

  <ElDescriptions :column="1" border size="small" class="meta">
    <ElDescriptionsItem :label="t('customProvide')">
      <ElTag v-if="scope" :type="scope.tagType" effect="dark">{{ scope.label }}</ElTag>
      <span v-else>{{ t('missed') }}</span>
    </ElDescriptionsItem>
    <ElDescriptionsItem label="useGlobalConfig('size')">
      {{ epSize || 'default' }}
    </ElDescriptionsItem>
    <ElDescriptionsItem :label="t('buttonSizeLabel')">
      {{ buttonBox || '…' }}
    </ElDescriptionsItem>
  </ElDescriptions>

  <p class="hint">{{ t('sizeHint') }}</p>
  <ElButton ref="buttonRef" type="primary">{{ t('inheritedSizeBtn') }}</ElButton>

  <LayerTemplate :to="layer" name="footer">
    <ElButton @click="emit('close')">{{ t('close') }}</ElButton>
  </LayerTemplate>
</template>

<style scoped>
.meta {
  margin-top: 12px;
}

.hint {
  margin: 14px 0 8px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
</style>
