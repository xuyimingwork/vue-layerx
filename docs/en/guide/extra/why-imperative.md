# Why Imperative Dialogs

> Imperative dialogs are often questioned for going against Vue's "state-driven UI". Grounded in vue-layerx's design philosophy, this article explains two things: calling a dialog directly expresses business intent, while the UI remains strictly driven by state—the two do not conflict.

## A Common Concern

Vue's core mental model is `UI = f(state)`. Under this model, it feels natural to write a dialog like this:

```vue
<template>
  <el-button @click="visible = true">Edit</el-button>
  <UserDialog v-if="visible" @success="onSuccess" @close="visible = false" />
</template>
```

This is textbook Vue: the toggle is state, and the UI is a projection of that state. Naturally, a concern arises: `userDialog.$confirm()` looks like bypassing state and directly "commanding" the UI—does that violate state-driven design?

The concern is reasonable: if imperative calls truly bypassed state to mutate the UI, that would indeed violate state-driven design. The real question is whether imperative calls *have* to bypass state. Let's first look at why imperative calls fit business logic, and then see why they remain state-driven.

## Imperative Fits Business Thinking

### Business Describes Actions, Not Toggles

In business code, a dialog is never "set `visible` to `true`". It is an intent: "edit this row, get the result, refresh the list." Imperative style expresses this verbatim:

```ts
async function handleEdit(row) {
  const { data } = await userDialog.$confirm({ id: row.id })
  updateRow(data)
}
```

This code reads like the business flow itself: one action, one result, one follow-up.

The awaited result and the dialog closing are the same event: confirming resolves with data, while clicking X, pressing ESC, or unmounting the host component rejects. The Promise always settles when the dialog closes—you never end up with a closed UI and a hanging flow. This is the exact same pattern as `await router.push()` failing when aborted by a navigation guard.

Expressing the same intent declaratively requires splitting it in two: one place sets state to show the dialog, and another handles the result in an `@success` callback. The intent is fragmented across template and callback, forcing you to jump back and forth to read a single workflow.

This is more than a syntax preference; it is a difference in focus: **state-driven design cares about what determines the UI, whereas business logic cares about what happened.** Whether a dialog is open or closed is an intermediate state—business logic doesn't care which `visible` variable backs it.

### We Already Use Imperative Mental Models

Developers and users are already accustomed to issuing commands in Vue, and nobody questions them:

- `router.push('/user/123')`: issue a navigation command, and the page switches;
- `ElMessage.success('Saved')`, `ElMessageBox.confirm(...)`: call a function, and UI appears;
- `formRef.value.validate()`, `formRef.value.resetFields()`: directly command a form component to act.

Dialogs belong to the same category: interactions with a start, an end, and a result. In admin apps, confirmation dialogs already use `ElMessageBox`, and business forms are often wrapped in imperative hooks. The only gap is that functional helpers usually cover lightweight confirmations, and as soon as a form needs validation or complex state, teams fall back to pre-mounted components and `visible` flags. Imperative form dialogs simply complete a mental model that already exists.

### Every Dialog Opening Is a Session

Almost every dialog component provides `destroy-on-close` (such as Element Plus `ElDialog`'s `destroyOnClose`). It defines a dialog as "each opening is a fresh session; closing destroys it, and the next opening starts from scratch."

This matches business semantics: "create user" is a session—the inputs, validation state, and awaited result all belong to this session. `open()` starts the session and `close()` ends it. Imperative calls express session boundaries directly rather than indirectly through `visible` and component lifecycles.

### Three Costs of the Declarative Approach

- **Boilerplate**: every dialog needs its own `visible` ref and pre-mounted template tag; with many dialogs, this becomes repetitive noise.
- **Fragmented flow**: "open → input → submit → refresh" is split across template bindings and multiple callbacks.
- **Convention-based lifecycle**: you must remember to set `destroy-on-close` on every component, or stale state leaks into the next opening.

## Why Imperative Is Still State-Driven

### What State-Driven Actually Constrains

`UI = f(state)` constrains **the relationship between view and state**: the view is determined by state, and the only way to change the view is to change state. It does *not* dictate:

- which component holds the state;
- whether state transitions must be written as template expressions rather than function calls.

Therefore, we can check whether a design is state-driven using three testable criteria:

1. **Single source of truth**: one fact is stored in one place. Only one state decides "is this dialog open?".
2. **View as a projection of state**: rendering only reads state; commands never mutate the DOM directly.
3. **Converged state transitions**: whether triggered by code, user clicks, backdrop, ESC, or component unmount, every change goes through the same state transition path.

Writing `v-model="visible"` in a template satisfies these three criteria—and `open()` satisfies them just as well.

### How the Runtime Implements This

vue-layerx has only one core piece of state:

```ts
const state = reactive({ visible: false })

const open = (config) => {
  store.open = toFragmentFromContent(config) // Snapshot of this call's config
  state.visible = true
}

const close = (payload = {}) => {
  // If a confirm() Promise is pending, resolve / reject it here
  state.visible = false
}
```

- `open()` does not mount or touch the DOM—it only updates state. Mounting is a side effect of state: the instance watches `state.visible` and mounts the first time it becomes `true`.
- Rendering only reads `visible`: `LayerView` uses it to control container visibility.
- Transitions converge: X, backdrop, and ESC write back via the container's `v-model`; programmatic `close()` and host unmount also go through `close()`.

Here, imperative calls are simply the entry point for state transitions; the view remains a pure projection of state.

### Router Follows the Exact Same Pattern

`router.push` does not break Vue's state-driven model—not because it's a function call, but because there is a single `currentRoute` state: `push`, `replace`, and browser back/forward all feed into it, and `<router-view>` only reads it to render. Dialogs map directly onto this:

| Dimension | Vue Router | vue-layerx |
| --- | --- | --- |
| State | `currentRoute` | Instance `state.visible` |
| Imperative entry | `push` / `replace` | `open()` / `$open()` / `confirm()` / `$confirm()` |
| Other transition entries | Browser back / forward | Container X, backdrop, ESC |
| Projection | `<router-view>` | `LayerView` reads `visible` to render the container |

### What Actually Violates State-Driven Design

Imperative style itself is not the problem; these three patterns are:

- **Dual source of truth**: maintaining a separate local `const visible = ref(false)` and updating it alongside `open()`. Closing via backdrop immediately desyncs them.
- **View detached from state**: bypassing reactive rendering to toggle visibility or insert/remove DOM nodes directly.
- **Divergent close paths**: writing separate cleanup logic for X, backdrop, ESC, and programmatic close.

All three **bypass state**. As long as imperative calls go through state, they stay fully state-driven.

## Trade-Offs and Boundaries

The imperative approach comes with two main trade-offs:

- **Traceability**: because the layer toggle is no longer in the template, finding "who opens this layer" requires reading call sites in script code.
- **Detached from the caller's component tree**: to be summonable from anywhere, layers mount in an independent portal rather than naturally sitting inside the caller's subtree. Consequently, `provide / inject` context inheritance and automatic cleanup on host unmount cannot rely on Vue's default tree hierarchy and must be explicitly managed by the library (see [Context & Lifecycle](/en/guide/basics/context-lifecycle)).

These costs buy freedom of invocation while keeping state as the single source of truth.

## Summary

- **Imperative fits business logic**: business describes "actions and results", and imperative calls express a session as one continuous flow instead of scattering it across templates and callbacks.
- **Imperative does not violate state-driven UI**: as long as single source of truth, view-as-projection, and converged transitions hold, `open()` and `v-model` are equally valid state transition entries.
- **Avoid bypassing state**: never dual-write `visible`, manually mount DOM, or split close paths.

Related: [Context & Lifecycle](/en/guide/basics/context-lifecycle), [SSR & Limitations](/en/guide/reference/ssr)
