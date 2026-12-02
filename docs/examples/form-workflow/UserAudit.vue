<script setup lang="ts">
import { ref } from 'vue'
import {
  ElButton,
  ElMessage,
  ElMessageBox,
  ElResult,
} from 'element-plus'
import { useAsync } from 'vue-asyncx'
import { defineLayer, LayerTemplate } from 'vue-layerx'
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { ApiError, auditUserApi, type User } from './api'
import UserForm from './UserForm.vue'
import messages from './messages'

const { t } = useDemoI18n(messages)

function formatApiError(e: unknown) {
  if (e instanceof ApiError) {
    if (e.code === 'userNotFound') {
      return `${t('errUserNotFoundPrefix')}${e.meta.id}${t('errUserNotFoundSuffix')}`
    }
    if (e.code === 'cannotAudit') {
      return `${t('errCannotAuditPrefix')}${e.meta.id}${t('errCannotAuditMid')}${e.meta.status}${t('errCannotAuditSuffix')}`
    }
  }
  return e instanceof Error ? e.message : t('auditFailed')
}

const props = defineProps<{
  userId: number
}>()

const emit = defineEmits<{
  auditDone: [user: User]
  finish: []
}>()

const layer = defineLayer({
  props: {
    title: t('auditUserTitle'),
  },
  content: {
    // 接口成功 emit auditDone（列表刷新）；点「完成」emit finish 关层
    closeOn: ['finish'],
  },
})

type Phase = 'form' | 'result'
const phase = ref<Phase>('form')
const result = ref<User | null>(null)

function isConfirmCancel(e: unknown) {
  return e === 'cancel' || e === 'close'
}

function auditUser(type: 'approve' | 'reject') {
  return auditUserApi(props.userId, type).then((row) => {
    result.value = row
    phase.value = 'result'
    emit('auditDone', row)
  })
}

const { rejectUser, rejectUserLoading } = useAsync('rejectUser', () =>
  ElMessageBox.confirm(t('rejectConfirm'), t('doubleConfirm'), {
    type: 'warning',
    confirmButtonText: t('reject'),
    cancelButtonText: t('back'),
  })
    .then(() => auditUser('reject'))
    .then(() => ElMessage.success(t('statusRejected')))
    .catch((e) => {
      if (isConfirmCancel(e)) return
      ElMessage.error(formatApiError(e))
    }),
)

const { approveUser, approveUserLoading } = useAsync('approveUser', () =>
  ElMessageBox.confirm(t('approveConfirm'), t('doubleConfirm'), {
    type: 'success',
    confirmButtonText: t('approve'),
    cancelButtonText: t('back'),
  })
    .then(() => auditUser('approve'))
    .then(() => ElMessage.success(t('statusActive')))
    .catch((e) => {
      if (isConfirmCancel(e)) return
      ElMessage.error(formatApiError(e))
    }),
)
</script>

<template>
  <template v-if="phase === 'form'">
    <!-- 把 UserForm 当成普通组件使用 -->
    <UserForm :user-id="userId" mode="view" />
  </template>

  <ElResult
    v-else
    :icon="result?.status === 'active' ? 'success' : 'warning'"
    :title="result?.status === 'active' ? t('auditApproved') : t('statusRejected')"
    :sub-title="`${result?.name} · ${result?.title}`"
  />

  <!-- 弹层投进壳的 action；页内因 visible-outside 就地渲染。样式两边一致。 -->
  <LayerTemplate :to="layer" name="action" visible-outside>
    <div class="action">
      <template v-if="phase === 'form'">
        <ElButton
          type="warning"
          :loading="rejectUserLoading"
          @click="rejectUser"
        >
          {{ t('reject') }}
        </ElButton>
        <ElButton
          type="primary"
          :loading="approveUserLoading"
          @click="approveUser"
        >
          {{ t('approve') }}
        </ElButton>
      </template>
      <ElButton v-else type="primary" @click="emit('finish')">{{ t('finish') }}</ElButton>
    </div>
  </LayerTemplate>
</template>

<style scoped>
.action {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
}
</style>
