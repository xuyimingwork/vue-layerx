<script setup lang="ts">
import { computed, onDeactivated, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ElButton,
  ElForm,
  ElFormItem,
  ElInput,
  ElOption,
  ElSelect,
  ElTable,
  ElTableColumn,
  ElTag,
} from 'element-plus'
import { useDialog, useDrawer } from '@/layers/layers'
import UserDetail from './UserDetail.vue'
import { statusLabel, users, type User, type UserStatus } from './users'

const router = useRouter()
const dialog = useDialog(UserDetail)
const drawer = useDrawer(UserDetail)

const keyword = ref('')
const status = ref<UserStatus | ''>('')

const filteredUsers = computed(() => {
  const query = keyword.value.trim().toLowerCase()
  return users.filter((user) => {
    const matchKeyword =
      !query ||
      user.name.toLowerCase().includes(query) ||
      user.account.toLowerCase().includes(query) ||
      user.dept.toLowerCase().includes(query)
    const matchStatus = !status.value || user.status === status.value
    return matchKeyword && matchStatus
  })
})

function openPage(user: User) {
  void router.push({ name: 'user-detail', params: { userId: user.id } })
}

function openDialog(user: User) {
  dialog.open({ props: { userId: user.id } })
}

function openDrawer(user: User) {
  drawer.open({ props: { userId: user.id } })
}

onDeactivated(() => {
  dialog.close()
  drawer.close()
})
</script>

<template>
  <section class="user-list">
    <ElForm class="user-list__filters" inline @submit.prevent>
      <ElFormItem label="关键词">
        <ElInput
          v-model="keyword"
          clearable
          placeholder="姓名 / 账号 / 部门"
          style="width: 220px"
        />
      </ElFormItem>
      <ElFormItem label="状态">
        <ElSelect v-model="status" clearable placeholder="全部" style="width: 140px">
          <ElOption label="启用" value="active" />
          <ElOption label="停用" value="disabled" />
        </ElSelect>
      </ElFormItem>
    </ElForm>

    <ElTable :data="filteredUsers" stripe class="user-list__table">
      <ElTableColumn prop="account" label="账号" min-width="120" />
      <ElTableColumn prop="name" label="姓名" min-width="90" />
      <ElTableColumn prop="role" label="角色" min-width="90" />
      <ElTableColumn label="状态" width="80">
        <template #default="{ row }">
          <ElTag :type="row.status === 'active' ? 'success' : 'info'" size="small">
            {{ statusLabel[row.status as UserStatus] }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" min-width="220">
        <template #default="{ row }">
          <ElButton link type="primary" @click="openPage(row)">详情页</ElButton>
          <ElButton link type="primary" @click="openDialog(row)">Dialog</ElButton>
          <ElButton link type="primary" @click="openDrawer(row)">Drawer</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </section>
</template>

<style scoped>
.user-list {
  padding: 16px;
  overflow-x: auto;
  border: 1px solid var(--el-border-color);
  border-radius: 8px;
  background: var(--el-bg-color);
}

.user-list__filters {
  margin-bottom: 8px;
}

.user-list__table {
  width: 100%;
}
</style>
