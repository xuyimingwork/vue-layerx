/**
 * Merge unit + integration (src-alias) Istanbul JSON into ./coverage.
 *
 * Usage: node scripts/merge-coverage.mjs
 * Expects:
 *   coverage/unit/coverage-final.json
 *   coverage/integration/coverage-final.json
 *   coverage/integration-vue2/coverage-final.json
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import libCoverage from 'istanbul-lib-coverage'
import libReport from 'istanbul-lib-report'
import reports from 'istanbul-reports'

const { createCoverageMap } = libCoverage
const { createContext } = libReport
const { create: createReport } = reports

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const inputs = [
  path.join(root, 'coverage/unit/coverage-final.json'),
  path.join(root, 'coverage/integration/coverage-final.json'),
  path.join(root, 'coverage/integration-vue2/coverage-final.json'),
]
const outDir = path.join(root, 'coverage')

const map = createCoverageMap({})
for (const file of inputs) {
  if (!fs.existsSync(file)) {
    console.error(`[merge-coverage] missing ${path.relative(root, file)}`)
    process.exit(1)
  }
  map.merge(JSON.parse(fs.readFileSync(file, 'utf8')))
}

fs.mkdirSync(outDir, { recursive: true })

const context = createContext({
  dir: outDir,
  coverageMap: map,
  defaultSummarizer: 'nested',
})

for (const type of ['json', 'json-summary', 'lcov', 'html', 'text', 'text-summary']) {
  createReport(type, {}).execute(context)
}

console.log(`[merge-coverage] wrote reports under ${path.relative(root, outDir)}/`)

/** CI gate on the merged report. Per-suite runs stay below this; only the merge is gated. */
const GATES = [
  { key: 'statements', op: '>=', min: 100 },
  { key: 'functions', op: '>=', min: 100 },
  { key: 'lines', op: '>=', min: 100 },
  { key: 'branches', op: '>=', min: 97 },
]

const summary = map.getCoverageSummary().toJSON()
const failures = []
for (const gate of GATES) {
  const pct = summary[gate.key].pct
  const requireLabel = `${gate.op} ${gate.min}%`
  const ok = typeof pct === 'number' && (gate.op === '>' ? pct > gate.min : pct >= gate.min)
  console.log(
    `[merge-coverage] ${gate.key.padEnd(11)} ${String(pct).padStart(6)}%  require ${requireLabel}${ok ? '' : '  FAIL'}`,
  )
  if (!ok) failures.push(`${gate.key} ${pct}% (require ${requireLabel})`)
}

if (failures.length > 0) {
  console.error(`[merge-coverage] CI coverage gate failed:\n${failures.map((line) => `  - ${line}`).join('\n')}`)
  process.exit(1)
}

// Keep docs/data/test-stats.json coverage in sync when the file already exists
// (docs:dev / docs:build also refresh via docs:stats:ensure).
const statsFile = path.join(root, 'docs/data/test-stats.json')
if (fs.existsSync(statsFile)) {
  const refresh = spawnSync(process.execPath, ['scripts/collect-test-stats.mjs', '--placeholder'], {
    cwd: root,
    stdio: 'inherit',
    env: process.env,
    shell: false,
  })
  if (refresh.status !== 0) {
    console.warn(
      `[merge-coverage] docs stats refresh failed (exit ${refresh.status ?? 1}); coverage gate still passed`,
    )
  }
}
