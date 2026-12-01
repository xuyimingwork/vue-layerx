<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElButton, ElMessage, ElSpace, ElTag } from 'element-plus'
import { LayerConfirmError } from 'vue-layerx'
import { useDialog } from '../shared/layers'
import MemberPicker from './MemberPicker.vue'
import { members, type Member } from './members'

const selectedIds = ref<string[]>(['1'])
const lastResult = ref('尚未调用 $confirm()')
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
    lastResult.value = `resolve · ${picked.map((m) => m.name).join('、')}`
    ElMessage.success('已获取弹层结果')
  } catch (e) {
    if (!(e instanceof LayerConfirmError)) throw e
    if (e.code === 'busy') {
      lastResult.value = 'reject · busy'
      ElMessage.warning('busy：选择器已打开')
      return
    }
    lastResult.value = `reject · ${e.code}`
    ElMessage.info('未选择')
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
      ElMessage.warning('busy：选择器已打开')
    }
  }
}

function tryOpenWhileConfirming() {
  picker.$open({ modelValue: ['2'] })
  lastResult.value = 'confirm 中 $open 已被忽略'
  ElMessage.info('$open 已忽略')
}
</script>

<template>
  <div class="confirm">
    <div class="result">
      <span>当前成员：</span>
      <ElTag v-for="m in selectedMembers" :key="m.id" size="small">{{ m.name }}</ElTag>
      <span v-if="!selectedMembers.length" class="empty">（无）</span>
    </div>

    <ElSpace wrap>
      <ElButton type="primary" :loading="awaiting" :disabled="open" @click="pickInDialog">
        {{ awaiting ? '等待 settled…' : 'await $confirm()' }}
      </ElButton>
      <ElButton :disabled="!open" @click="tryConfirmWhileOpen">
        打开中再 $confirm → busy
      </ElButton>
      <ElButton :disabled="!open" @click="tryOpenWhileConfirming">
        confirm 中 $open → 忽略
      </ElButton>
    </ElSpace>

    <p class="last">
      最近结果：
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
