<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  ElButton,
  ElForm,
  ElFormItem,
  ElIcon,
  ElInput,
  ElMessage,
  ElMessageBox,
  ElTooltip,
} from 'element-plus'
import { WarningFilled } from '@element-plus/icons-vue'
import { useAsync, useAsyncData } from 'vue-asyncx'
import { defineLayer, LayerTemplate } from 'vue-layerx'
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import {
  ApiError,
  createUserApi,
  getUserApi,
  updateUserApi,
} from './api'
import messages from './messages'

const { t } = useDemoI18n(messages)

function formatApiError(e: unknown, fallback: string) {
  if (e instanceof ApiError && e.code === 'userNotFound') {
    return `${t('errUserNotFoundPrefix')}${e.meta.id}${t('errUserNotFoundSuffix')}`
  }
  return e instanceof Error ? e.message : fallback
}

const props = defineProps<{
  mode?: 'create' | 'edit' | 'view'
  userId?: number
}>()

const emit = defineEmits<{
  createDone: [id: number]
  updateDone: [id: number]
}>()

const mode = computed(
  () => props.mode ?? (props.userId != null ? 'edit' : 'create'),
)

const name = ref('')
const title = ref('')

// 详情获取
const { user, queryUserLoading } = useAsyncData(
  'user',
  () => {
    if (props.userId == null) return
    return getUserApi(props.userId).catch((e) => {
      ElMessage.error(formatApiError(e, t('loadFailed')))
      return Promise.reject(e)
    })
  },
  {
    watch: () => props.userId,
    immediate: true,
  },
)

// 数据回填；脏检查基线直接对照 user（新建无 user 则相对空串）
watch(user, (row) => {
  name.value = row?.name ?? ''
  title.value = row?.title ?? ''
})

const dirty = computed(
  () =>
    mode.value !== 'view' &&
    (name.value !== (user.value?.name ?? '') ||
      title.value !== (user.value?.title ?? '')),
)

// 壳 beforeClose：挡「取消」/ X / 遮罩。成功关层走 emit + closeOn，不经此钩子。
const layer = defineLayer(() => ({
  props: {
    title:
      mode.value === 'view'
        ? t('userDetailTitle')
        : mode.value === 'edit'
          ? t('editUserTitle')
          : t('addUser'),
    beforeClose: (done: (cancel?: boolean) => void) => {
      if (!dirty.value) {
        done()
        return
      }
      ElMessageBox.confirm(t('unsavedConfirm'), t('confirmTitle'), {
        type: 'warning',
        confirmButtonText: t('discardChanges'),
        cancelButtonText: t('continueEditing'),
      })
        .then(() => done())
        .catch(() => done(true))
    },
  },
  content: {
    closeOn: ['createDone', 'updateDone'],
  },
}))

// 新增
const { createUser, createUserLoading } = useAsync('createUser', () => {
  if (!validate()) return
  return createUserApi({ name: name.value, title: title.value })
    .then((row) => {
      ElMessage.success(t('created'))
      emit('createDone', row.id)
    })
    .catch((e) => {
      ElMessage.error(formatApiError(e, t('createFailed')))
    })
})

// 编辑
const { updateUser, updateUserLoading } = useAsync('updateUser', () => {
  if (props.userId == null || !validate()) return
  return updateUserApi(props.userId, {
    name: name.value,
    title: title.value,
  })
    .then((row) => {
      ElMessage.success(t('saved'))
      emit('updateDone', row.id)
    })
    .catch((e) => {
      ElMessage.error(formatApiError(e, t('saveFailed')))
    })
})

// 保存校验
function validate() {
  if (!name.value.trim()) {
    ElMessage.warning(t('nameRequired'))
    return false
  }
  return true
}
</script>

<template>
  <ElForm
    v-loading="queryUserLoading"
    :disabled="mode === 'view'"
    label-width="72px"
  >
    <ElFormItem v-if="userId != null" label="ID">
      <span>{{ userId }}</span>
    </ElFormItem>
    <ElFormItem :label="t('colName')">
      <ElInput v-model="name" :placeholder="t('namePlaceholder')" />
    </ElFormItem>
    <ElFormItem :label="t('colTitle')">
      <ElInput v-model="title" :placeholder="t('titlePlaceholder')" />
    </ElFormItem>
  </ElForm>

  <!--
    action 始终投递；view 无主按钮时仍留提示图标，与壳上「取消」并存——内容补充外壳，不覆盖。
  -->
  <LayerTemplate :to="layer" name="action">
    <ElButton
      v-if="mode === 'create'"
      type="primary"
      :loading="createUserLoading"
      @click="createUser"
    >
      {{ t('create') }}
    </ElButton>
    <ElButton
      v-else-if="mode === 'edit'"
      type="primary"
      :loading="updateUserLoading"
      @click="updateUser"
    >
      {{ t('save') }}
    </ElButton>
    <ElTooltip :content="t('actionHint')">
      <ElIcon class="action-hint" tabindex="0">
        <WarningFilled />
      </ElIcon>
    </ElTooltip>
  </LayerTemplate>
</template>

<style scoped>
.action-hint {
  margin-right: 6px;
  color: var(--el-color-warning);
  font-size: 16px;
  vertical-align: middle;
  cursor: help;
  outline: none;
}
</style>
