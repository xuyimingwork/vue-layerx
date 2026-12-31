/**
 * Collect Vitest suite counts (+ merged coverage + SLOC) for the docs testing page.
 *
 * Usage:
 *   node scripts/collect-test-stats.mjs              # run suites, write real stats
 *   node scripts/collect-test-stats.mjs --aggregate   # read existing reports only (CI)
 *   node scripts/collect-test-stats.mjs --placeholder # docs:dev / docs:build ensure:
 *       full sources → aggregate; coverage + existing JSON → refresh coverage;
 *       else keep existing / write stub if missing.
 *       Failed or unreadable sources only warn (keep existing / write stub).
 *
 * Output: docs/data/test-stats.json
 */
import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'docs/data')
const outFile = join(outDir, 'test-stats.json')
const reportsDir = join(root, 'reports/test-stats')
const coverageSummaryFile = join(root, 'coverage/coverage-summary.json')

const placeholderMode = process.argv.includes('--placeholder')
const aggregateOnly = process.argv.includes('--aggregate')

const SKIP_DIRS = new Set(['node_modules', 'dist', 'coverage', '.git'])

const unitReport = join(reportsDir, 'unit.json')
const vue3Report = join(reportsDir, 'vue3.json')
const vue3vaporReport = join(reportsDir, 'vue3vapor.json')
const vue2Report = join(reportsDir, 'vue2.json')
const suiteReports = [unitReport, vue3Report, vue3vaporReport, vue2Report]

function emptyTier() {
  return { runtime: 0, types: 0 }
}

function emptyStats(isPlaceholder) {
  return {
    generatedAt: null,
    commit: null,
    placeholder: isPlaceholder,
    total: 0,
    suites: {
      unit: emptyTier(),
      vue3: emptyTier(),
      vue3vapor: emptyTier(),
      vue2: emptyTier(),
    },
    coverage: { lines: 0, statements: 0, functions: 0, branches: 0 },
    loc: { source: 0, test: 0, testPerSource: 0 },
  }
}

function readCommit() {
  const result = spawnSync('git', ['rev-parse', 'HEAD'], {
    cwd: root,
    encoding: 'utf8',
    shell: false,
  })
  const sha = result.status === 0 ? result.stdout.trim() : ''
  if (/^[0-9a-f]{7,40}$/i.test(sha)) return sha
  const envSha = (process.env.GITHUB_SHA ?? '').trim()
  return /^[0-9a-f]{7,40}$/i.test(envSha) ? envSha : null
}

function writeStats(stats) {
  mkdirSync(outDir, { recursive: true })
  writeFileSync(outFile, `${JSON.stringify(stats, null, 2)}\n`, 'utf8')
  console.log(`[collect-test-stats] wrote ${relative(root, outFile)}`)
}

function run(label, command, args) {
  console.log(`[collect-test-stats] ${label}`)
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: 'inherit',
    env: process.env,
    shell: false,
  })
  if (result.status !== 0) {
    console.error(`[collect-test-stats] ${label} failed (exit ${result.status ?? 1})`)
    process.exit(result.status ?? 1)
  }
}

function isTypeTestFile(filePath) {
  return /\.test-d\.[cm]?[jt]sx?$/.test(filePath ?? '')
}

/** Expected source problem; reported without a stack trace. */
class StatsSourceError extends Error {}

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    throw new StatsSourceError(`cannot read ${relative(root, file)}: ${error.message}`)
  }
}

/** Split Vitest JSON into runtime vs typecheck (`.test-d.ts`) counts. */
function readVitestJson(file) {
  if (!existsSync(file)) {
    throw new StatsSourceError(`missing report ${relative(root, file)}`)
  }
  const report = readJson(file)
  const total = Number(report.numTotalTests ?? 0)
  const failed = Number(report.numFailedTests ?? 0)
  if (report.success === false || failed > 0) {
    throw new StatsSourceError(
      `${relative(root, file)} has failures (failed=${failed}, success=${report.success})`,
    )
  }

  let types = 0
  for (const suite of report.testResults ?? []) {
    if (!isTypeTestFile(suite.name)) continue
    types += Array.isArray(suite.assertionResults) ? suite.assertionResults.length : 0
  }

  return { runtime: total - types, types }
}

function tierTotal(tier) {
  return tier.runtime + tier.types
}

function readCoverage() {
  if (!existsSync(coverageSummaryFile)) {
    throw new StatsSourceError(`missing ${relative(root, coverageSummaryFile)}`)
  }
  const summary = readJson(coverageSummaryFile)
  const total = summary.total
  if (!total) {
    throw new StatsSourceError('coverage-summary.json missing total')
  }
  return {
    lines: total.lines.pct,
    statements: total.statements.pct,
    functions: total.functions.pct,
    branches: total.branches.pct,
  }
}

/**
 * SLOC: non-blank lines after stripping block / line comments (and HTML comments in `.vue`).
 * Strings are protected so comment markers inside literals are not stripped.
 */
function slocOf(file) {
  const text = readFileSync(file, 'utf8')
  if (!text) return 0

  const held = []
  let s = text.replace(/(['"`])(?:\\.|(?!\1)[\s\S])*\1/g, (m) => {
    held.push(m)
    return `\0STR${held.length - 1}\0`
  })
  s = s.replace(/\/\*[\s\S]*?\*\//g, '')
  s = s.replace(/(^|[^:])\/\/.*$/gm, '$1')
  if (file.endsWith('.vue')) s = s.replace(/<!--[\s\S]*?-->/g, '')
  s = s.replace(/\0STR(\d+)\0/g, (_, i) => held[Number(i)])

  return s.split(/\r?\n/).filter((line) => line.trim().length > 0).length
}

function isCodeFile(name) {
  // Keep `.test-d.ts` type tests; drop ambient `*.d.ts` / configs.
  if (/\.test-d\.[cm]?[jt]sx?$/.test(name)) return true
  if (/\.d\.[cm]?[jt]sx?$/.test(name)) return false
  if (/\.config\.[cm]?[jt]sx?$/.test(name)) return false
  return /\.(?:[cm]?[jt]sx?|vue)$/.test(name)
}

function walkFiles(dir, out = []) {
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue
    const full = join(dir, name)
    const st = statSync(full)
    if (st.isDirectory()) walkFiles(full, out)
    else if (isCodeFile(name)) out.push(full)
  }
  return out
}

function isUnderTestDir(rel) {
  return (
    rel.includes('/__test__/') ||
    rel.startsWith('tests/') ||
    rel.startsWith('tests-vue3/') ||
    rel.startsWith('tests-vue3vapor/') ||
    rel.startsWith('tests-vue2/')
  )
}

/**
 * Source / test SLOC (effective lines: no blanks, no comment-only).
 * Source = src library code (excluding __test__ dirs).
 * Test = unit (__test__ under src, tests/) + vue3/vue3vapor/vue2 integration packages.
 */
function readLoc() {
  const srcFiles = walkFiles(join(root, 'src')).filter((file) => {
    const rel = relative(root, file).replaceAll('\\', '/')
    return !isUnderTestDir(rel)
  })

  const testFiles = [
    ...walkFiles(join(root, 'src')).filter((file) =>
      isUnderTestDir(relative(root, file).replaceAll('\\', '/')),
    ),
    ...walkFiles(join(root, 'tests')),
    ...walkFiles(join(root, 'tests-vue3')),
    ...walkFiles(join(root, 'tests-vue3vapor')),
    ...walkFiles(join(root, 'tests-vue2')),
  ]

  const source = srcFiles.reduce((sum, file) => sum + slocOf(file), 0)
  const test = testFiles.reduce((sum, file) => sum + slocOf(file), 0)
  const testPerSource = source > 0 ? Math.round((test / source) * 10) / 10 : 0

  return { source, test, testPerSource }
}

function hasAggregateInputs() {
  return suiteReports.every((file) => existsSync(file)) && existsSync(coverageSummaryFile)
}

function writeAggregatedStats() {
  const suites = {
    unit: readVitestJson(unitReport),
    vue3: readVitestJson(vue3Report),
    vue3vapor: readVitestJson(vue3vaporReport),
    vue2: readVitestJson(vue2Report),
  }

  const loc = readLoc()

  const stats = {
    generatedAt: new Date().toISOString(),
    commit: readCommit(),
    placeholder: false,
    total:
      tierTotal(suites.unit) +
      tierTotal(suites.vue3) +
      tierTotal(suites.vue3vapor) +
      tierTotal(suites.vue2),
    suites,
    coverage: readCoverage(),
    loc,
  }

  writeStats(stats)
  console.log(
    `[collect-test-stats] total=${stats.total}` +
      ` (unit=${suites.unit.runtime}+${suites.unit.types}` +
      `, vue3=${suites.vue3.runtime}+${suites.vue3.types}` +
      `, vue3vapor=${suites.vue3vapor.runtime}+${suites.vue3vapor.types}` +
      `, vue2=${suites.vue2.runtime}+${suites.vue2.types})` +
      `; lines=${stats.coverage.lines}%` +
      `; loc source=${loc.source} test=${loc.test} (${loc.testPerSource}:1)`,
  )
}

/** Refresh coverage (+ loc / meta) on an existing stats file when suite JSONs are incomplete. */
function refreshCoverageInStats() {
  const stats = readJson(outFile)
  stats.coverage = readCoverage()
  stats.loc = readLoc()
  stats.generatedAt = new Date().toISOString()
  stats.commit = readCommit()
  stats.placeholder = false
  writeStats(stats)
  console.log(
    `[collect-test-stats] refreshed coverage from ${relative(root, coverageSummaryFile)}` +
      ` (branches=${stats.coverage.branches}%)`,
  )
}

function hasUsableStats() {
  if (!existsSync(outFile)) return false
  try {
    const stats = readJson(outFile)
    return Boolean(stats?.suites && stats?.coverage)
  } catch {
    return false
  }
}

if (placeholderMode) {
  try {
    if (hasAggregateInputs()) {
      writeAggregatedStats()
    } else if (existsSync(coverageSummaryFile) && existsSync(outFile)) {
      refreshCoverageInStats()
    } else if (!existsSync(outFile)) {
      writeStats(emptyStats(true))
    } else {
      console.log(`[collect-test-stats] kept ${relative(root, outFile)} (sources incomplete)`)
    }
  } catch (error) {
    // Best effort: bad local reports must not block docs:dev / docs:build.
    console.warn(`[collect-test-stats] warning: ${error?.message ?? error}`)
    if (hasUsableStats()) {
      console.warn(`[collect-test-stats] kept ${relative(root, outFile)} (sources unusable)`)
    } else {
      writeStats(emptyStats(true))
    }
  }
  process.exit(0)
}

if (!aggregateOnly) {
  mkdirSync(reportsDir, { recursive: true })

  // Dist integration needs a fresh build; coverage:all also rebuilds attribution against src.
  // Vitest configs already write reports/test-stats/*.json via the json reporter.
  run('build', 'pnpm', ['build'])

  run('unit (json)', 'pnpm', ['exec', 'vitest', 'run'])

  run('vue3 integration (json)', 'pnpm', [
    '--filter',
    'tests-vue3',
    'exec',
    'vitest',
    'run',
  ])

  run('vue3vapor integration (json)', 'pnpm', [
    '--filter',
    'tests-vue3vapor',
    'exec',
    'vitest',
    'run',
  ])

  run('vue2 integration (json)', 'pnpm', [
    '--filter',
    'tests-vue2',
    'exec',
    'vitest',
    'run',
  ])

  run('coverage:all', 'pnpm', ['test:coverage:all'])
}

try {
  writeAggregatedStats()
} catch (error) {
  if (!(error instanceof StatsSourceError)) throw error
  console.error(`[collect-test-stats] ${error.message}`)
  process.exit(1)
}
