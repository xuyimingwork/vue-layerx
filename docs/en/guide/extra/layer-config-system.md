# Deep Dive: Layer Config System

> This article assumes you have read [Usage](/en/guide/basics/usage).

This guide walks through the design of vue-layerx's configuration structure, multi-layer merging, reactivity trade-offs, and how configuration flows into layer rendering.

For why container and content are separated in the first place, see [Container & Content Design Philosophy](/en/guide/extra/split-container-content).

## Treating the Layer as a Whole

The starting point for understanding vue-layerx's config system is to **treat the entire layer as a single cohesive unit (or a standalone component)**. As a whole, it needs one complete configuration to describe and operate it.

Because this unit consists of two parts—**container** and **content**—the configuration naturally splits into two parts:

- `container`: `component`, `props`, `slots`, `model`
- `content`: `component`, `props`, `slots`, `closeOn`

## Why Multiple Config Entries Exist with Different Top-Level Biases

In real-world development, different parts of a layer change at different frequencies, have different concerns, and are often authored by different people:

| Layer | API | Typical Author | Primary Concern |
|---|---|---|---|
| create | `createLayer(Container, …)` | Infra / Project | Global container conventions (UI library shell, default width, theme, etc.) |
| define | `defineLayer(…)` | Content author | Default container config when content opens in a layer (title, width, footer) and close triggers (`closeOn`) |
| use | `useDialog(Content, …)` | Calling page | Page-level conventions for this layer (e.g. `mode`, page-specific title) |
| open | `open(…)` / `confirm(…)` | Interaction point | Concrete data for this specific opening (e.g. selected row `id`) |

Despite different concerns, **every tier should be able to configure the entire layer**—a content author may need to declare a default dialog width, and a calling page may need to temporarily override container props.

For ergonomics, each entry biases its top-level fields toward its primary concern:

- `createLayer` and `defineLayer` focus on the container (global container defaults, or how content wants to look inside a container), so top-level fields belong to `container`, and content options go under `content: { ... }`.
- `useDialog` and `open` focus on the content (callers primarily pass props and listen to content events), so top-level fields belong to `content`, and container options go under `container: { ... }`.
- **`adapter` is neutral and the final authority**, so it has no bias and operates directly on the full `{ container, content }` structure.

Once top-level ergonomics are normalized away, every tier produces the exact same `{ container, content }` structure.

## Multi-Tier Merging & Priority

Since all tiers resolve into one config, they are merged by priority. The rule is straightforward: **the closer a config is to a specific call, the higher its priority** (later overrides earlier):

```text
create → define → use → open
```

- `open` knows the exact context of this interaction and can override all earlier defaults.
- If you need project-wide constraints or final transformations after all tiers merge, use [Adapter](/en/guide/basics/adapter).

### Relationship Between `<LayerTemplate>` and JS Config

At the `define` and `use` tiers, slots can be written either as JSX / render functions in JS config or in template syntax via `<LayerTemplate>`. They are simply **two ways of writing the same tier**, not extra tiers.

If both `<LayerTemplate>` and JS `slots` are provided at the same tier, vue-layerx follows Vue's own convention—**render functions take precedence over templates**—so JS slots override template slots of the same name. The full merge order refines to:

```text
create → define:template → define → use:template → use → open
```

### Field-Level Merge Behavior

Merging is not a wholesale replacement; it is handled per field type so changing one option never wipes out unrelated config from earlier tiers:

- **Direct replacement (`component`, `model`)**: singular values where later replaces earlier.
- **Key-wise merge (`props`, `slots`, `closeOn`)**: only keys with the same name are overridden; other keys are preserved and combined. For example, if `create` sets `width` and `use` only changes `title`, `width` is kept; in `closeOn`, you can cancel an inherited close event by setting `when: 'none'`.
- **Additive preservation (`props.ref`)**: multiple tiers or internal framework logic may all need the component instance, so `ref` callbacks/refs do not overwrite each other—all receive the same instance.

## Why Some Tiers Are Reactive and Others Are Not

Reactivity support splits into two categories:

- **Reactive (`create` / `define` / `use`)**: accept either a plain object or a getter function. Supporting reactivity aligns with Vue's core model and drastically reduces manual syncing when dialogs react to external state or content (dynamic titles, button loading states, form-driven props).
- **Non-reactive (`open` / `confirm`)**: only accept plain objects, captured as a snapshot at call time. The mental model is **`router.push(...)`**—a one-shot action carrying the parameter snapshot for *this* opening, which should not drift when table hover state or external refs change.

## How Config Flows to Rendering

Because the config system is reactive, the most natural way to aggregate all tiers into the final result is via `computed`:

```text
Tier configs → Merged config → adapter → Final config → Layer component rendering
```

1. **Tier configs**: collect configs from `create`, `define`, `use`, and `open` (reactive tiers automatically track dependencies) and normalize them into `{ container, content }`.
2. **Merged config**: merge according to priority and field-level strategies.
3. **adapter**: as the neutral final authority, apply final adjustments to the merged config (see [Adapter](/en/guide/basics/adapter)).
4. **Final config → Layer component**: chain refs, bind container visibility `model`, wire `closeOn` listeners, and hand off to the layer component for rendering. Whenever upstream reactive state changes, the entire pipeline automatically recomputes and updates.
