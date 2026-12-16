<script setup>
import { Warning } from '@element-plus/icons-vue'
import stats from '../../../data/test-stats.json'

const REPO_URL = 'https://github.com/xuyimingwork/vue-layerx'

const pct = (n) => (typeof n === 'number' ? `${n}%` : '—')
const cell = (n) => (typeof n === 'number' ? n : '—')
const tierTotal = (tier) => (tier?.runtime ?? 0) + (tier?.types ?? 0)
const colSum = (key) =>
  (stats.suites.unit?.[key] ?? 0) +
  (stats.suites.vue3?.[key] ?? 0) +
  (stats.suites.vue3vapor?.[key] ?? 0) +
  (stats.suites.vue2?.[key] ?? 0)
const loc = (n) => (typeof n === 'number' && n > 0 ? n.toLocaleString('en-US') : '—')
const ratio = (n) => (typeof n === 'number' && n > 0 ? String(n) : '—')

const generatedLabel = stats.generatedAt
  ? new Date(stats.generatedAt).toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC')
  : null
const commitShort = stats.commit ? String(stats.commit).slice(0, 8) : null
const commitUrl = stats.commit ? `${REPO_URL}/commit/${stats.commit}` : null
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

<blockquote v-if="generatedLabel">
  <p>
    Generated at {{ generatedLabel }}<template v-if="commitUrl"> (<a :href="commitUrl" target="_blank" rel="noreferrer"><code>{{ commitShort }}</code></a>)</template><el-tooltip
      content="Live site: CI aggregates Vitest JSON + merged coverage into an artifact; Deploy Pages only consumes it. Locally, docs:dev/build refreshes from sources when present; coverage runs sync too. Full remeasure: pnpm docs:stats."
      placement="top"
    ><el-icon class="meta-tip-icon" tabindex="0" aria-label="Measurement details"><Warning /></el-icon></el-tooltip>
  </p>
</blockquote>

vue-layerx runs **{{ stats.total }}** test cases across multiple tiers to guarantee **{{ pct(stats.coverage.lines) }}** source line coverage.

> {{ loc(stats.loc?.source) }} lines of source SLOC vs. {{ loc(stats.loc?.test) }} lines of test SLOC—a test-to-source ratio of {{ ratio(stats.loc?.testPerSource) }}:1, well above the typical 1:1–1.5:1 open-source average, demonstrating a substantial investment in behavioral and type-level verification.<el-tooltip content="Source / test lines are industry-standard SLOC (non-blank, non-comment lines: src library code vs. src/**/__test__ + tests*)" placement="top"><el-icon class="meta-tip-icon" tabindex="0" aria-label="SLOC definition"><Warning /></el-icon></el-tooltip>

Every release and every CI run executes the full test pipeline:

1. **Unit tests** — test internal modules directly against source code (including type tests).
2. **Integration tests** — `build` the package (`dist`) first, then consume only the public API from separate **standalone Vue 3, Vue 3.6 Vapor, and Vue 2.7 projects** simulating real users (including type tests).

<p v-if="stats.placeholder" class="stats-placeholder">
  If you haven't run <code>pnpm docs:stats</code> locally, these are placeholder numbers. The live site uses the
  <a href="https://github.com/xuyimingwork/vue-layerx/actions/workflows/ci.yml">CI</a>
  aggregated artifact, consumed by
  <a href="https://github.com/xuyimingwork/vue-layerx/actions/workflows/deploy-pages.yml">Deploy Pages</a>.
</p>

## Test Counts

Broken down by **what** is tested × **how** it is tested: runtime tests verify behavior, type tests lock down TypeScript inference.

| Tier | Runtime | Types | Subtotal |
|------|-------:|-----:|-----:|
| Unit (source) | {{ cell(stats.suites.unit.runtime) }} | {{ cell(stats.suites.unit.types) }} | {{ tierTotal(stats.suites.unit) }} |
| Vue 3 integration (dist) | {{ cell(stats.suites.vue3.runtime) }} | {{ cell(stats.suites.vue3.types) }} | {{ tierTotal(stats.suites.vue3) }} |
| Vue 3.6 Vapor integration (dist) | {{ cell(stats.suites.vue3vapor?.runtime) }} | {{ cell(stats.suites.vue3vapor?.types) }} | {{ tierTotal(stats.suites.vue3vapor) }} |
| Vue 2.7 integration (dist, critical paths) | {{ cell(stats.suites.vue2.runtime) }} | {{ cell(stats.suites.vue2.types) }} | {{ tierTotal(stats.suites.vue2) }} |
| **Total** | **{{ colSum('runtime') }}** | **{{ colSum('types') }}** | **{{ stats.total }}** |

## Coverage

Merged source coverage (reported to [Codecov](https://codecov.io/gh/xuyimingwork/vue-layerx)):

<table>
  <thead>
    <tr><th>Metric</th><th style="text-align: right">Coverage</th></tr>
  </thead>
  <tbody>
    <tr><td>Lines</td><td style="text-align: right">{{ pct(stats.coverage.lines) }}</td></tr>
    <tr><td>Statements</td><td style="text-align: right">{{ pct(stats.coverage.statements) }}</td></tr>
    <tr><td>Functions</td><td style="text-align: right">{{ pct(stats.coverage.functions) }}</td></tr>
    <tr>
      <td>Branches</td>
      <td style="text-align: right">
        {{ pct(stats.coverage.branches) }}<el-tooltip
          content="Below 100% mainly from defensive fallback branches (filtered upstream, not hit on normal paths) and Source Map branch-mapping differences when merging Vue 2.7/3 reports."
          placement="top"
        ><el-icon class="meta-tip-icon" tabindex="0" aria-label="Branches coverage note"><Warning /></el-icon></el-tooltip>
      </td>
    </tr>
  </tbody>
</table>

See [Codecov](https://codecov.io/gh/xuyimingwork/vue-layerx) for file-level coverage details.

## Running Locally

```bash
pnpm test:ci              # Same pipeline as CI (typecheck + integration + merged coverage)
pnpm docs:stats           # Remeasure and refresh data on this page (local)
pnpm docs:stats:aggregate # Aggregate from existing Vitest JSON / coverage only (CI)
```

For contributor directory conventions and tier rules, see [TESTING.md](https://github.com/xuyimingwork/vue-layerx/blob/main/TESTING.md).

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
.meta-tip-icon {
  margin-left: 0.3rem;
  vertical-align: -0.15em;
  color: var(--vp-c-text-3);
  cursor: help;
  outline: none;
  transition: color 0.2s;
}
.meta-tip-icon:hover,
.meta-tip-icon:focus-visible {
  color: var(--vp-c-brand-1);
}
</style>
