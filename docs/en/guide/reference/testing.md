<script setup>
import stats from '../../../data/test-stats.json'

const pct = (n) => (typeof n === 'number' ? `${n}%` : '—')
const cell = (n) => (typeof n === 'number' ? n : '—')
const tierTotal = (tier) => (tier?.runtime ?? 0) + (tier?.types ?? 0)
const colSum = (key) =>
  (stats.suites.unit?.[key] ?? 0) +
  (stats.suites.vue3?.[key] ?? 0) +
  (stats.suites.vue2?.[key] ?? 0)
const loc = (n) => (typeof n === 'number' && n > 0 ? n.toLocaleString('en-US') : '—')
const ratio = (n) => (typeof n === 'number' && n > 0 ? String(n) : '—')

const generatedLabel = stats.generatedAt
  ? new Date(stats.generatedAt).toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC')
  : null
</script>

# Testing & Coverage

<p class="badge-row">
  <a href="https://github.com/xuyimingwork/vue-layerx/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/xuyimingwork/vue-layerx/ci.yml?branch=main&label=ci" alt="ci" />
  </a>
  <a href="https://codecov.io/gh/xuyimingwork/vue-layerx">
    <img src="https://codecov.io/gh/xuyimingwork/vue-layerx/graph/badge.svg" alt="codecov" />
  </a>
</p>

vue-layerx runs **{{ stats.total }}** test cases across multiple tiers to guarantee **{{ pct(stats.coverage.lines) }}** source line coverage.

> {{ loc(stats.loc?.source) }} lines of source SLOC vs. {{ loc(stats.loc?.test) }} lines of test SLOC—a test-to-source ratio of {{ ratio(stats.loc?.testPerSource) }}:1, well above the typical 1:1–1.5:1 open-source average, ensuring high reliability.

Every release and every CI run executes the full test pipeline:

1. **Unit tests** — test internal modules directly against source code (including type tests).
2. **Integration tests** — `build` the package (`dist`) first, then consume only the public API from separate **standalone Vue 3 and Vue 2.7 projects** simulating real users (including type tests).

Numbers on this page are measured fresh during docs builds (`pnpm docs:stats`): test counts and coverage match `prepublishOnly`; source / test lines are SLOC (non-blank, non-comment lines: `src` library code vs. `src/**/__test__` + `tests*`).

<p v-if="stats.placeholder" class="stats-placeholder">
  If you haven't run <code>pnpm docs:stats</code> locally, these are placeholder numbers. The live site writes measured results during
  <a href="https://github.com/xuyimingwork/vue-layerx/actions/workflows/deploy-pages.yml">Deploy Pages</a>.
</p>

## Test Counts

Broken down by **what** is tested × **how** it is tested: runtime tests verify behavior, type tests lock down TypeScript inference.

| Tier | Runtime | Types | Subtotal |
|------|-------:|-----:|-----:|
| Unit (source) | {{ cell(stats.suites.unit.runtime) }} | {{ cell(stats.suites.unit.types) }} | {{ tierTotal(stats.suites.unit) }} |
| Vue 3 integration (dist) | {{ cell(stats.suites.vue3.runtime) }} | {{ cell(stats.suites.vue3.types) }} | {{ tierTotal(stats.suites.vue3) }} |
| Vue 2.7 integration (dist, critical paths) | {{ cell(stats.suites.vue2.runtime) }} | {{ cell(stats.suites.vue2.types) }} | {{ tierTotal(stats.suites.vue2) }} |
| **Total** | **{{ colSum('runtime') }}** | **{{ colSum('types') }}** | **{{ stats.total }}** |

## Coverage

Merged source coverage (reported to [Codecov](https://codecov.io/gh/xuyimingwork/vue-layerx)):

| Metric | Coverage |
|------|-------:|
| Lines | {{ pct(stats.coverage.lines) }} |
| Statements | {{ pct(stats.coverage.statements) }} |
| Functions | {{ pct(stats.coverage.functions) }} |
| Branches | {{ pct(stats.coverage.branches) }} |

See [Codecov](https://codecov.io/gh/xuyimingwork/vue-layerx) for file-level coverage details.

## Running Locally

```bash
pnpm test:ci          # Same pipeline as CI (typecheck + integration + merged coverage)
pnpm docs:stats       # Measure and refresh data on this page
```

For contributor directory conventions and tier rules, see [TESTING.md](https://github.com/xuyimingwork/vue-layerx/blob/main/TESTING.md).

<p v-if="generatedLabel" class="stats-meta">
  Generated at {{ generatedLabel }}
</p>

<style scoped>
.badge-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
  margin: 0.5rem 0 1.25rem;
}
.badge-row img {
  display: block;
}
.stats-placeholder {
  padding: 0.75rem 1rem;
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 0.9rem;
}
.stats-meta {
  margin-top: 2rem;
  font-size: 0.85rem;
  color: var(--vp-c-text-2);
}
</style>
