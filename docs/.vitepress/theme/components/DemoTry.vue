<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { useData } from 'vitepress'
import { openDemoDrawer } from '../demo-drawer'

const props = defineProps<{ id: string }>()

const { lang } = useData()
let button: HTMLButtonElement | null = null
let heading: HTMLElement | null = null

function label() {
  return lang.value?.startsWith('en') ? 'Try it' : '试一试'
}

function onClick(e: Event) {
  e.preventDefault()
  e.stopPropagation()
  void openDemoDrawer(props.id)
}

function findHeading(self: HTMLElement): HTMLElement | null {
  let node: Element | null = self.previousElementSibling
  while (node && !/^H[1-6]$/.test(node.tagName)) {
    node = node.previousElementSibling
  }
  if (node && /^H[1-6]$/.test(node.tagName)) return node as HTMLElement

  let cur: Element | null = self
  const host = self.closest('.vp-doc')
  while (cur && cur !== host) {
    let prev = cur.previousElementSibling
    while (prev) {
      if (/^H[1-6]$/.test(prev.tagName)) return prev as HTMLElement
      prev = prev.previousElementSibling
    }
    cur = cur.parentElement
  }
  return null
}

onMounted(() => {
  const self = document.querySelector(
    `[data-demo-try="${CSS.escape(props.id)}"]`,
  ) as HTMLElement | null
  if (!self) return

  heading = findHeading(self)
  if (!heading) return
  if (heading.querySelector(`[data-demo-try-btn="${CSS.escape(props.id)}"]`)) return

  // Keep heading as block (VitePress h2 border-top). Label via ::after so
  // outline textContent stays clean.
  const text = label()
  button = document.createElement('button')
  button.type = 'button'
  button.className = 'demo-try-btn'
  button.dataset.demoTryBtn = props.id
  button.dataset.label = text
  button.setAttribute('aria-label', text)
  button.addEventListener('click', onClick)
  heading.appendChild(button)
})

onBeforeUnmount(() => {
  if (button) {
    button.removeEventListener('click', onClick)
    button.remove()
    button = null
  }
  heading = null
})
</script>

<template>
  <span class="demo-try-marker" :data-demo-try="id" hidden aria-hidden="true" />
</template>

<style>
.demo-try-btn {
  display: inline-flex;
  align-items: center;
  margin-left: 10px;
  padding: 2px 10px;
  border: 1px solid var(--vp-c-brand-1);
  border-radius: 4px;
  background: transparent;
  color: var(--vp-c-brand-1);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.6;
  vertical-align: middle;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.demo-try-btn::after {
  content: attr(data-label);
}

.demo-try-btn:hover {
  background: var(--vp-c-brand-soft, color-mix(in srgb, var(--vp-c-brand-1) 12%, transparent));
}
</style>
