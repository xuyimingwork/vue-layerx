<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import {
  ElButton,
  ElDescriptions,
  ElDescriptionsItem,
  ElMessage,
  ElTag,
} from 'element-plus'
import { useAsync } from 'vue-asyncx'
import { defineLayer, LayerTemplate } from 'vue-layerx'
import {
  disableUser,
  getUser,
  resetUserPassword,
  statusLabel,
} from './users'

const props = defineProps<{
  userId: string
}>()

const emit = defineEmits<{
  updated: [userId: string]
}>()

const router = useRouter()
const user = computed(() => getUser(props.userId))

function openBareDetail() {
  void router.push({ name: 'user-bare-detail', params: { userId: props.userId } })
}

const layer = defineLayer(() => ({
  props: {
    title: user.value ? `${user.value.name} · 用户详情` : '用户详情',
    width: '520px',
    direction: 'rtl',
    size: '420px',
  },
  content: { closeOn: ['updated'] },
}))

const { resetPassword, resetPasswordLoading } = useAsync('resetPassword', () => {
  if (!user.value) return
  const id = user.value.id
  const name = user.value.name
  return resetUserPassword(id).then(() => {
    ElMessage.success(`已重置 ${name} 的密码`)
    emit('updated', id)
  })
})

const { disableAccount, disableAccountLoading } = useAsync('disableAccount', () => {
  if (!user.value) return
  const id = user.value.id
  const name = user.value.name
  return disableUser(id).then(() => {
    ElMessage.success(`已停用 ${name}`)
    emit('updated', id)
  })
})
</script>

<template>
  <div class="user-detail">
    <ElDescriptions v-if="user" :column="1" border>
      <ElDescriptionsItem label="账号">{{ user.account }}</ElDescriptionsItem>
      <ElDescriptionsItem label="姓名">{{ user.name }}</ElDescriptionsItem>
      <ElDescriptionsItem label="角色">{{ user.role }}</ElDescriptionsItem>
      <ElDescriptionsItem label="部门">{{ user.dept }}</ElDescriptionsItem>
      <ElDescriptionsItem label="手机">{{ user.phone }}</ElDescriptionsItem>
      <ElDescriptionsItem label="状态">
        <ElTag :type="user.status === 'active' ? 'success' : 'info'" size="small">
          {{ statusLabel[user.status] }}
        </ElTag>
      </ElDescriptionsItem>
    </ElDescriptions>
    <p v-else class="user-detail__empty">未找到该用户。</p>
    <ElButton class="user-detail__bare-link" @click="openBareDetail">
      切到无 LayerTemplate 详情页
    </ElButton>
  </div>

  <LayerTemplate :to="layer" name="actions">
    <ElButton
      :loading="resetPasswordLoading"
      :disabled="!user || disableAccountLoading"
      @click="resetPassword"
    >
      重置密码
    </ElButton>
    <ElButton
      type="danger"
      plain
      :loading="disableAccountLoading"
      :disabled="!user || user.status === 'disabled' || resetPasswordLoading"
      @click="disableAccount"
    >
      停用
    </ElButton>
  </LayerTemplate>
</template>

<style scoped>
.user-detail {
  min-height: 160px;
}

.user-detail__empty {
  margin: 0;
  color: var(--el-text-color-secondary);
}

.user-detail__bare-link {
  margin-top: 12px;
}
</style>
