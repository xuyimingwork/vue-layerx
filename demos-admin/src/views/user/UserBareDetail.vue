<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import {
  ElButton,
  ElDescriptions,
  ElDescriptionsItem,
  ElTag,
} from 'element-plus'
import { getUser, statusLabel } from './users'

const props = defineProps<{
  userId: string
}>()

const router = useRouter()
const user = computed(() => getUser(props.userId))

function backToDetail() {
  void router.push({ name: 'user-detail', params: { userId: props.userId } })
}
</script>

<template>
  <div class="user-bare-detail">
    <p class="user-bare-detail__tip">
      这个页面没有 defineLayer / LayerTemplate，路由也没有 meta.title。
    </p>
    <ElDescriptions v-if="user" :column="1" border>
      <ElDescriptionsItem label="账号">{{ user.account }}</ElDescriptionsItem>
      <ElDescriptionsItem label="姓名">{{ user.name }}</ElDescriptionsItem>
      <ElDescriptionsItem label="角色">{{ user.role }}</ElDescriptionsItem>
      <ElDescriptionsItem label="部门">{{ user.dept }}</ElDescriptionsItem>
      <ElDescriptionsItem label="状态">
        <ElTag :type="user.status === 'active' ? 'success' : 'info'" size="small">
          {{ statusLabel[user.status] }}
        </ElTag>
      </ElDescriptionsItem>
    </ElDescriptions>
    <p v-else class="user-bare-detail__empty">未找到该用户。</p>
    <ElButton @click="backToDetail">回到用户详情</ElButton>
  </div>
</template>

<style scoped>
.user-bare-detail {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 160px;
}

.user-bare-detail__tip {
  margin: 0;
  color: var(--el-text-color-secondary);
}

.user-bare-detail__empty {
  margin: 0;
  color: var(--el-text-color-secondary);
}
</style>
