import type { InjectionKey } from 'vue'

export const ContainerInjectKey: InjectionKey<string> = Symbol('container-inject')
export const TemplateInjectKey: InjectionKey<string> = Symbol('template-inject')
