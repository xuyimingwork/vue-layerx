<script setup lang="ts">
import { useDemoI18n } from '../../.vitepress/theme/demo-i18n'
import { ElButton, ElDialog, ElTag } from 'element-plus'
import { createLayer, LayerNoContainer } from 'vue-layerx'
import MonolithDefine from './MonolithDefine.vue'
import MonolithFactory from './MonolithFactory.vue'
import { definePathSetupCount, factoryPathSetupCount } from './stats'
import messages from './messages'

const { t } = useDemoI18n(messages)

/** A：工厂仍是 ElDialog，内容里 defineLayer 换成 LayerNoContainer */
const useDialog = createLayer(ElDialog, {
  props: {
    width: '480px',
    destroyOnClose: true,
    appendToBody: true,
  },
})

/** B：工厂直接是 LayerNoContainer，打开前就定好容器 */
const useNoContainer = createLayer(LayerNoContainer, {
  props: {
    width: '480px',
  },
})

const viaDefine = useDialog(MonolithDefine)
const viaFactory = useNoContainer(MonolithFactory, { closeOn: ['success'] })

function openDefine() {
  viaDefine.open({
    props: {
      mode: 'edit',
      initialName: 'Ada',
      title: t('defineTitle'),
    },
  })
}

function openFactory() {
  viaFactory.open({
    props: {
      mode: 'edit',
      initialName: 'Ada',
      title: 'createLayer(LayerNoContainer)',
    },
  })
}
</script>

<template>
  <div class="no-container-demo">
    <p class="no-container-demo__hint">
      {{ t('hint') }}
    </p>
    <div class="no-container-demo__actions">
      <ElButton type="primary" @click="openDefine">
        {{ t('btnDefine') }}
      </ElButton>
      <ElButton @click="openFactory">
        B · createLayer(LayerNoContainer)
      </ElButton>
    </div>
    <div class="no-container-demo__stats">
      <ElTag effect="plain">{{ t('setupA') }}{{ definePathSetupCount }}</ElTag>
      <ElTag effect="plain" type="info">{{ t('setupB') }}{{ factoryPathSetupCount }}</ElTag>
    </div>
  </div>
</template>

<style scoped>
.no-container-demo__hint {
  margin: 0 0 12px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--vp-c-text-2);
}

.no-container-demo__actions,
.no-container-demo__stats {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.no-container-demo__stats {
  margin-top: 12px;
}
</style>
