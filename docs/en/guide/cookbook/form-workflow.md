<script setup>
import DemoBlock from '@docs/.vitepress/theme/components/DemoBlock.vue'
import Demo from '@docs/examples/form-workflow/App.vue'
import AppSource from '@docs/examples/form-workflow/App.vue?raw'
import FormSource from '@docs/examples/form-workflow/UserForm.vue?raw'
import AuditSource from '@docs/examples/form-workflow/UserAudit.vue?raw'
import DialogSource from '@docs/examples/form-workflow/BaseDialog.vue?raw'
import DrawerSource from '@docs/examples/form-workflow/BaseDrawer.vue?raw'
import LayersSource from '@docs/examples/form-workflow/layers.ts?raw'
import MessagesSource from '@docs/examples/form-workflow/messages.ts?raw'
</script>

# Form & Approval Workflow

This example brings together the capabilities from previous chapters into a typical admin workflow: **Create / Edit / Detail / Approval**. For the responsibility and event contract principles, see [Container & Content Design Philosophy](/en/guide/extra/split-container-content). Key concepts demonstrated: container/content split, `LayerTemplate` slot delivery, `defineLayer` / `closeOn`, and per-scenario instances. Async state is handled with [vue-asyncx](https://vue-asyncx.js.org/).

Highlights:

- **Business logic lives in content**: API calls, validation, `closeOn`, and action buttons stay inside content components; the list page only listens for `*Done` events to refresh.
- **Unified `action` slot on shells**: `BaseDialog` renders it in the footer (alongside its built-in Cancel button) and `BaseDrawer` renders it on the right of the header; content always uses `LayerTemplate name="action"`. In `view` mode, detail content still delivers a warning icon with tooltip alongside the shell's Cancel button—content augments the shell rather than replacing it.
- **Leave confirmation via shell `beforeClose`**: `UserForm` passes `ElDialog`'s `beforeClose` through `defineLayer` (dirty-form confirmation). `BaseDialog`'s Cancel button calls `handleClose()`, taking the same path as the X icon and backdrop click so `beforeClose` runs—never bypass it with `emit(false)`. Successful saves still use content `emit` + `closeOn`, bypassing `beforeClose`; if you don't want to close, simply don't `emit`.
- **Per-scenario instances (in this example)**: `userCreate` / `userEdit` / `userDetail` / `userAudit`, with `mode` and callbacks configured in the second argument of `use`. In real projects, you can also use a single `UserForm` instance and pass `mode` in `open`.
- **Approval reusable inline**: `UserAudit`'s `action` uses `visible-outside` (same action bar in two places); the inline review mode embeds the component directly without a Drawer. When inline and layer shells differ, or each host has its own action area, see [Content Reuse Across Hosts](./content-reuse).

```vue
<LayerTemplate :to="layer" name="action">…</LayerTemplate>
```

<DemoBlock
  :demo="Demo"
  :files="[
    { name: 'App.vue', code: AppSource },
    { name: 'UserForm.vue', code: FormSource },
    { name: 'UserAudit.vue', code: AuditSource },
    { name: 'BaseDialog.vue', code: DialogSource },
    { name: 'BaseDrawer.vue', code: DrawerSource },
    { name: 'layers.ts', code: LayersSource },
    { name: 'messages.ts', code: MessagesSource },
  ]"
/>

## Why Split This Way

Organize files and instances by **domain boundaries**, not by "whether it's a dialog":

- **User profile (one domain)**: Create, edit, and detail all operate on the same user data and form, so they live in `UserForm`, distinguished by `mode` (editable vs. read-only).
- **Approval (another domain)**: Approve / reject, confirmation prompts, and result states belong to an approval workflow rather than a variant of form saving, so `UserAudit` is a separate component (which can embed a read-only `UserForm` to display fields) instead of adding `mode: 'audit'` to the form.
- **List (page domain)**: `App` only manages its own list; it doesn't care how APIs are called inside layers and simply calls `queryUsers()` upon `createDone` / `updateDone` / `auditDone`.

Splitting layer instances by scenario (`userCreate` / `userEdit` / `userDetail` / `userAudit`) aligns with these domain boundaries; consolidating into fewer instances is also fine.

## Structure

| Content | Responsibility | Container |
|------|------|------|
| `UserForm` | `create` / `edit` / `view` (read-only), API, `closeOn`, `action` | Dialog |
| `UserAudit` | Embeds `UserForm mode="view"`; reject/approve & result state | Drawer, or inline on page |
| `App` | List display; `on*Done` → refresh; optionally embeds `UserAudit` | — |

When the approval API succeeds, `auditDone` fires (refreshing the list); clicking "Done" inside the layer emits `finish` to close it. Inline mode also emits `finish`, letting the page decide whether to reset or unmount the card. The `UserForm` nested inside `UserAudit` is simply used as a regular read-only form.
