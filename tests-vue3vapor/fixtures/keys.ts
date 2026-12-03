import type { InjectionKey } from 'vue'

export const AncestorKey: InjectionKey<string> = Symbol('ancestor')
export const HostKey: InjectionKey<string> = Symbol('host')
export const VaporUnmountKey: InjectionKey<() => void> = Symbol('vapor-unmount')
