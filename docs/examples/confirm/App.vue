<script setup lang="ts">
import { computed, ref } from 'vue'
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { ElButton, ElMessage, ElSpace, ElTag } from 'element-plus'
import { LayerConfirmError } from 'vue-layerx'
import { useDialog } from '../shared/layers'
import MemberPicker from './MemberPicker.vue'
import { members, type Member } from './members'
import messages from './messages'

const { t } = useDemoI18n(messages)

const selectedIds = ref<string[]>(['1'])
const lastResult = ref(t('notCalled'))
const awaiting = ref(false)

const picker = useDialog(MemberPicker)
const open = computed(() => picker.visible)

const selectedMembers = ref<Member[]>(
  members.filter((m) => selectedIds.value.includes(m.id)),
)

async function pickInDialog() {
  awaiting.value = true
  lastResult.value = 'pending…'
  try {
    const result = await picker.$confirm({ modelValue: selectedIds.value })
    const picked = (result.data ?? []) as Member[]
    selectedMembers.value = picked
    selectedIds.value = picked.map((m) => m.id)
    lastResult.value = `${t('resolvePrefix')}${picked.map((m) => m.name).join(t('listSep'))}`
    ElMessage.success(t('gotResult'))
  } catch (e) {
    if (!(e instanceof LayerConfirmError)) throw e
    if (e.code === 'busy') {
      lastResult.value = 'reject · busy'
      ElMessage.warning(t('busyMsg'))
      return
    }
    lastResult.value = `reject · ${e.code}`
    ElMessage.info(t('notSelected'))
  } finally {
    awaiting.value = false
  }
}

async function tryConfirmWhileOpen() {
  try {
    await picker.$confirm()
  } catch (e) {
    if (!(e instanceof LayerConfirmError)) throw e
    if (e.code === 'busy') {
      lastResult.value = 'reject · busy'
      ElMessage.warning(t('busyMsg'))
    }
  }
}

function tryOpenWhileConfirming() {
  picker.$open({ modelValue: ['2'] })
  lastResult.value = t('openIgnoredResult')
  ElMessage.info(t('openIgnoredMsg'))
}
</script>

<template>
  <div class="confirm">
    <div class="result">
      <span>{{ t('currentMembers') }}</span>
      <ElTag v-for="m in selectedMembers" :key="m.id" size="small">{{ m.name }}</ElTag>
      <span v-if="!selectedMembers.length" class="empty">{{ t('empty') }}</span>
    </div>

    <ElSpace wrap>
      <ElButton type="primary" :loading="awaiting" :disabled="open" @click="pickInDialog">
        {{ awaiting ? t('waitingSettled') : 'await $confirm()' }}
      </ElButton>
      <ElButton :disabled="!open" @click="tryConfirmWhileOpen">
        {{ t('confirmWhileOpen') }}
      </ElButton>
      <ElButton :disabled="!open" @click="tryOpenWhileConfirming">
        {{ t('openWhileConfirming') }}
      </ElButton>
    </ElSpace>

    <p class="last">
      {{ t('lastResult') }}
      <ElTag size="small" type="info">{{ lastResult }}</ElTag>
    </p>
  </div>
</template>

<style scoped>
.confirm {
  font-size: 14px;
}

.result {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
}

.empty {
  color: var(--el-text-color-placeholder);
}

.last {
  margin: 12px 0 0;
  font-size: 13px;
  color: var(--el-text-color-regular);
}
</style>
