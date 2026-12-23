<script setup lang="ts">
import { computed } from 'vue'
import { defineLayer, LayerTemplate } from 'vue-layerx'
import { Message } from 'element-ui'

const props = defineProps<{
  userId: string
}>()

const users: Record<string, string> = {
  u1001: '张三',
  u1002: '李四',
}

const name = computed(() => users[props.userId] ?? '未知用户')

const layer = defineLayer(() => ({
  props: { title: `${name.value} · 用户详情` },
}))
</script>

<template>
  <div class="detail">
    <p>route props <code>userId</code>：{{ userId }}</p>
    <p>姓名：{{ name }}</p>

    <LayerTemplate :to="layer" name="actions">
      <el-button size="mini" @click="Message.success(`已标记 ${name}`)">
        标记
      </el-button>
    </LayerTemplate>
  </div>
</template>

<style scoped>
.detail p {
  margin: 0 0 8px;
  font-size: 14px;
  line-height: 1.6;
}
</style>
