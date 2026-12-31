# Contributing Guide

[简体中文](./CONTRIBUTING.md) | English

Thanks for your interest in contributing to vue-layerx! Please take a few minutes to read this guide before submitting.

## Issues

- Search [existing issues](https://github.com/xuyimingwork/vue-layerx/issues) and the [docs](https://vue-layerx.js.org/) first.
- For bugs, include the versions of vue-layerx, Vue, and your dialog component library, plus a **minimal reproduction**. You can fork one of the Playground links at the top of the README, or share a StackBlitz or a repository.
- For feature requests, describe the use case first. Some designs are deliberate trade-offs. See the [ADRs](./docs/adr/README.md).

## Pull Requests

- Branch off `main` and open the PR against `main`.
- Open an issue to discuss new features first. For bug fixes, reference the issue in the PR (`fix #xxx`).
- Every feature or fix should come with tests.
- The same `dist` runs on both Vue 2.7 and Vue 3, so make sure behavior is consistent across both. Version-specific code belongs in `src/compat/vue2|vue3` and `src/runtime/host/vue2|vue3`. Render strategies live in `src/runtime/render/nested.ts` and `teleport.ts`. Bound-node vnodes live in `src/runtime/layer-vnode.ts`. Business files do not branch on `isVue2`.
- Do not add runtime dependencies.
- When changing public API or behavior, update:
  - `docs/shared/**` (single source for the three usage chapters, badges, guide TOC, and llms header; then run `pnpm docs:sync`)
  - Do not hand-edit the README injected chapters. Usage / comparison / API site pages and `docs/.vitepress/api-ref-data.*.json` are gitignored build artifacts written by `docs:sync` / docs build
  - When adding or removing guide pages, edit `docs/shared/guide-toc.json` (drives sidebar, `bundle:docs`, and the llms index); agent preamble lives in `docs/shared/llms-header.md` + `llms-pitfalls-brief.md` / `llms-pitfalls-detail.md`; root `llms.txt` / `llms-full.txt` are gitignored build artifacts (written by `docs:sync` / docs build / npm publish)
  - Interactive examples live under `docs/examples/**`. In the examples chapter, place `<!-- demo: id -->` next to the matching `###` / `####` (or nearby paragraph); the site expands it to a “Try it” control on the nearest heading that opens a right-hand drawer. Each demo must prove the adjacent section claim (a perceptible difference) and be registered in `docs/.vitepress/theme/demo-registry.ts` (`bundle:docs` reads demo entries from there too). One section may have multiple entry points
  - the `Unreleased` section of `CHANGELOG.md`
- Edit README badge chrome only in `docs/shared/readme-badges.md`.
- Follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat` / `fix` / `docs` / `refactor` / `test` / `chore` …). Mark breaking changes with `!` and a `BREAKING CHANGE:` footer. The `release:` prefix is reserved for releases.

## Development Setup

Requires Node.js 20+ and pnpm 9:

```bash
pnpm install   # also enables .githooks, which regenerates the README TOC on commit
```

There is no ESLint or Prettier setup, so match the surrounding code: 2-space indent, single quotes, no semicolons.

## Scripts

```bash
pnpm test                    # short for test:unit
pnpm test:unit               # unit + full-library typecheck (source)
pnpm typecheck               # library source tsc only (already in test:unit)
pnpm build                   # build dist/
pnpm test:integration:vue3   # Vue 3 integration tests (consume dist; build first; short: test:integration)
pnpm test:integration:vue3vapor  # Vue 3.6 Vapor integration tests (consume dist; build first)
pnpm test:integration:vue2   # Vue 2.7 integration tests (consume dist; build first)
pnpm test:integration:all    # build, then vue3 + vue3vapor + vue2 in parallel
pnpm test:ci                 # same gate as CI: typecheck ∥ integration:all ∥ coverage:all
pnpm bump:vue                # bump the Vue test matrix to the current targets
pnpm demos:vue3              # Vue 3 + Element Plus demos (short: demos)
pnpm demos:vue2              # Vue 2.7 + Element UI demos
pnpm demos:chat              # AI chat multi-host scenario
pnpm demos:admin             # Admin multi-host scenario
pnpm docs:dev                # docs site (runs docs:sync first)
pnpm docs:sync               # generate README from docs/shared, plus gitignored site pages / llms.txt
pnpm docs:sync:check         # CI: shared sources match the tracked README outputs
pnpm docs:llms               # run docs:sync, then ensure package-root llms.txt / llms-full.txt (also on publish)
pnpm docs:build              # build docs site and emit llms assets (.md pages) into dist
```


Before opening a PR, make sure `pnpm test:ci` and `pnpm docs:sync:check` pass.

## Project Structure

```
src/            source: api / config / runtime / shared / compat / types
tests-vue3/     Vue 3 integration tests
tests-vue3vapor/ Vue 3.6 Vapor integration tests
tests-vue2/     Vue 2.7 integration tests
demos-vue3/     Vue 3 demos
demos-vue2/     Vue 2.7 demos
demos-chat/     AI chat multi-host scenario demo
demos-admin/    Admin multi-host scenario demo
docs/           docs site and ADRs (usage chapters live in docs/shared; GitHub issue bodies live in docs/issues)
```

`src/` is layered along the data flow. An upper layer may import a lower one:

- `types` depends only on Vue's types
- `shared` depends only on `types`
- `compat` depends only on `types` and `shared`, and only smooths Vue API / instance shape / framework semantics (`h`, `useAttrs`, `toValue`, `DEFAULT_CONTAINER_MODEL`, …)
- `config` may depend on `types`, `shared`, and `compat`, and does not import `runtime` or `api`
- `runtime` does not import `api`. Host bridging lives in `runtime/host`; bound-node vnodes live in `runtime/layer-vnode`; render strategy lives in `runtime/render` (`nested.ts` tree; `teleport.ts` Teleport + parking)
- `api` is the outermost layer and may import every layer above
- Vue 2.7 / 3 forks stay in the `vue2` / `vue3` directories under `compat` and `runtime/host`; render strategies stay in `runtime/render/nested.ts` and `teleport.ts`. Each layer `index` selects an implementation once at load

## Tests

- Unit tests live next to the source in `src/**/__test__/`.
- Integration tests are organized by public API, one file each, and **only consume `dist`**.
- Name test cases `should … when …`.

See [TESTING.md](./TESTING.md) for details. Design decisions are in the [ADRs](./docs/adr/README.md).
