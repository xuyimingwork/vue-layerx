<script setup lang="ts">
import { computed } from 'vue'
import { ElDialog } from 'element-plus'
import { createLayer } from 'vue-layerx'
import { useIsEn } from '../locale'
import HomeHeroHello from './HomeHeroHello.vue'

const isEn = useIsEn()

const copy = computed(() =>
  isEn.value
    ? {
        file: 'App.vue',
        caption: 'Three lines to open',
        run: 'Open dialog',
        hint: 'HelloWorld stays a regular component',
        dialogTitle: 'Opened like a route',
        comments: ['Bind the container', 'Bind the content', 'Open imperatively'],
      }
    : {
        file: 'App.vue',
        caption: '三行代码上手',
        run: '打开弹窗',
        hint: 'HelloWorld 仍是普通组件，可单独复用',
        dialogTitle: '像路由一样打开',
        comments: ['绑定容器', '绑定内容', '命令式打开'],
      },
)

const useDialog = createLayer(ElDialog, () => ({
  props: {
    title: copy.value.dialogTitle,
    width: 'min(420px, calc(100vw - 32px))',
    appendToBody: true,
    destroyOnClose: true,
  },
}))

const dialog = useDialog(HomeHeroHello, () => ({
  props: { isEn: isEn.value },
}))

function open() {
  dialog.$open()
}
</script>

<template>
  <div class="hero-demo">
    <div class="hero-demo__glow" aria-hidden="true" />
    <div class="hero-demo__card">
      <div class="hero-demo__bar">
        <span class="hero-demo__dots" aria-hidden="true">
          <i /><i /><i />
        </span>
        <span class="hero-demo__file">{{ copy.file }}</span>
        <span class="hero-demo__caption">{{ copy.caption }}</span>
      </div>

      <ol class="hero-demo__code">
        <li>
          <span class="hero-demo__comment">// {{ copy.comments[0] }}</span>
          <code>
            <span class="tok-kw">const</span>
            useDialog
            <span class="tok-op">=</span><wbr>
            <span class="hero-demo__nowrap"><span class="tok-fn">createLayer</span><span class="tok-op">(</span>ElDialog<span class="tok-op">)</span></span>
          </code>
        </li>
        <li>
          <span class="hero-demo__comment">// {{ copy.comments[1] }}</span>
          <code>
            <span class="tok-kw">const</span>
            dialog
            <span class="tok-op">=</span><wbr>
            <span class="hero-demo__nowrap"><span class="tok-fn">useDialog</span><span class="tok-op">(</span>HelloWorld<span class="tok-op">)</span></span>
          </code>
        </li>
        <li>
          <span class="hero-demo__comment">// {{ copy.comments[2] }}</span>
          <button type="button" class="hero-demo__line" @click="open">
            <code>
              dialog.<span class="tok-fn">$open</span><span class="tok-op">()</span>
            </code>
          </button>
        </li>
      </ol>

      <div class="hero-demo__footer">
        <button type="button" class="hero-demo__run" @click="open">
          {{ copy.run }}
        </button>
        <p class="hero-demo__hint">{{ copy.hint }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hero-demo {
  position: relative;
  width: min(100%, 428px);
  margin: 0 auto;
  text-align: left;
}

.hero-demo__glow {
  position: absolute;
  inset: -6% -10% -10%;
  border-radius: 42%;
  background:
    radial-gradient(circle at 32% 28%, rgba(66, 184, 131, 0.42), transparent 64%),
    radial-gradient(circle at 80% 74%, rgba(53, 132, 228, 0.16), transparent 60%);
  filter: blur(32px);
  pointer-events: none;
}

.hero-demo__card {
  position: relative;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--vp-c-divider) 80%, transparent);
  border-radius: 16px;
  background: color-mix(in srgb, var(--vp-c-bg) 92%, var(--vp-c-bg-soft));
  box-shadow:
    0 1px 0 rgba(255, 255, 255, 0.6) inset,
    0 18px 40px rgba(15, 23, 42, 0.08),
    0 2px 8px rgba(15, 23, 42, 0.04);
}

.dark .hero-demo__glow {
  background:
    radial-gradient(circle at 32% 28%, rgba(66, 184, 131, 0.28), transparent 64%),
    radial-gradient(circle at 80% 74%, rgba(53, 132, 228, 0.12), transparent 60%);
}

.dark .hero-demo__card {
  background: color-mix(in srgb, var(--vp-c-bg-soft) 88%, #0b1220);
  box-shadow:
    0 1px 0 rgba(255, 255, 255, 0.04) inset,
    0 22px 48px rgba(0, 0, 0, 0.35);
}

.hero-demo__bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--vp-c-divider);
  background: color-mix(in srgb, var(--vp-c-bg-soft) 80%, transparent);
}

.hero-demo__dots {
  display: flex;
  gap: 6px;
}

.hero-demo__dots i {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #d0d7de;
}

.hero-demo__dots i:nth-child(1) {
  background: #ff5f57;
}

.hero-demo__dots i:nth-child(2) {
  background: #febc2e;
}

.hero-demo__dots i:nth-child(3) {
  background: #28c840;
}

.hero-demo__file {
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  color: var(--vp-c-text-2);
}

.hero-demo__caption {
  margin-left: auto;
  font-size: 12px;
  color: var(--vp-c-text-3);
}

.hero-demo__code {
  margin: 12px 12px 4px;
  padding: 8px 10px;
  list-style: none;
  counter-reset: step;
  border-radius: 12px;
  background: var(--vp-code-block-bg);
}

.hero-demo__code li {
  counter-increment: step;
  display: grid;
  grid-template-columns: 18px 1fr;
  column-gap: 8px;
  row-gap: 2px;
  justify-items: start;
  padding: 8px 6px;
  border-radius: 8px;
  text-align: left;
}

.hero-demo__code li:last-child {
  background: color-mix(in srgb, var(--vp-c-brand-1) 12%, transparent);
}

.hero-demo__code li::before {
  content: counter(step);
  grid-row: 1 / span 2;
  padding-top: 3px;
  font-family: var(--vp-font-family-mono);
  font-size: 11px;
  line-height: 1.6;
  color: var(--vp-c-text-3);
}

.hero-demo__comment {
  grid-column: 2;
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  line-height: 1.5;
  text-align: left;
  color: var(--vp-c-text-3);
}

.hero-demo__code code,
.hero-demo__line code {
  grid-column: 2;
  font-family: var(--vp-font-family-mono);
  font-size: 13px;
  line-height: 1.65;
  color: var(--vp-c-text-1);
  text-align: left;
  white-space: nowrap;
}

.hero-demo__nowrap {
  white-space: nowrap;
}

.hero-demo__line {
  grid-column: 2;
  display: block;
  width: fit-content;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.hero-demo__line:hover code,
.hero-demo__line:focus-visible code {
  color: var(--vp-c-brand-1);
}

.tok-kw {
  color: #cf222e;
}

.tok-fn {
  color: #8250df;
}

.tok-op {
  color: var(--vp-c-text-2);
}

.dark .tok-kw {
  color: #ff7b72;
}

.dark .tok-fn {
  color: #d2a8ff;
}

.hero-demo__footer {
  padding: 10px 16px 16px;
}

.hero-demo__run {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 40px;
  border: 0;
  border-radius: 10px;
  background: var(--vp-c-brand-3);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.01em;
  cursor: pointer;
  transition: background-color 0.2s, transform 0.2s;
}

.hero-demo__run:hover {
  background: var(--vp-c-brand-2);
}

.hero-demo__run:active {
  transform: translateY(1px);
}

.hero-demo__run:focus-visible,
.hero-demo__line:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.hero-demo__hint {
  margin: 8px 0 0;
  font-size: 12px;
  line-height: 1.4;
  text-align: center;
  color: var(--vp-c-text-3);
}

@media (max-width: 420px) {
  .hero-demo__code code,
  .hero-demo__line code {
    font-size: 12px;
    white-space: normal;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-demo__run {
    transition: none;
  }
}
</style>
