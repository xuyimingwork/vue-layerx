/**
 * Bump the Vue versions used by unit / integration tests.
 *
 * Tracks:
 *   - Vue 2.7: npm `v2-latest` (tests-vue2 + root vue2 / compilers)
 *   - Vue 3: npm `latest` (root + tests-vue3). After 3.6 ships this follows 3.6+,
 *     which still covers non-vapor behavior.
 *   - Vue 3 Vapor: newest 3.6 rc while 3.6 is unreleased, then npm `latest`
 *
 * Usage:
 *   node scripts/bump-vue.mjs            # write package.json files
 *   node scripts/bump-vue.mjs --dry-run  # print the plan only
 *   node scripts/bump-vue.mjs --json     # machine-readable summary on stdout
 */
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dryRun = process.argv.includes('--dry-run')
const jsonOut = process.argv.includes('--json')
const VERSION_RE = /^(\d+)\.(\d+)\.(\d+)(?:-([A-Za-z]+)\.(\d+))?$/
const PRE_ORDER = { alpha: 0, beta: 1, rc: 2 }

function log(message) {
  console.error(message)
}

function npmView(args) {
  const result = spawnSync('npm', ['view', ...args, '--json'], {
    encoding: 'utf8',
    cwd: root,
  })
  if (result.status !== 0) {
    throw new Error(result.stderr.trim() || `npm view ${args.join(' ')} failed`)
  }
  return JSON.parse(result.stdout)
}

function parseVersion(version) {
  const match = VERSION_RE.exec(version)
  if (!match) return null
  return {
    raw: version,
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    preTag: match[4] ?? null,
    preNum: match[5] ? Number(match[5]) : null,
  }
}

function compareVersions(a, b) {
  const left = parseVersion(a)
  const right = parseVersion(b)
  if (!left || !right) {
    throw new Error(`Unsupported Vue version: ${!left ? a : b}`)
  }
  for (const key of ['major', 'minor', 'patch']) {
    if (left[key] !== right[key]) return left[key] - right[key]
  }
  if (!left.preTag && !right.preTag) return 0
  if (!left.preTag) return 1
  if (!right.preTag) return -1
  if (left.preTag !== right.preTag) {
    return (PRE_ORDER[left.preTag] ?? -1) - (PRE_ORDER[right.preTag] ?? -1)
  }
  return left.preNum - right.preNum
}

function maxVersion(versions) {
  return versions.reduce((max, version) =>
    compareVersions(version, max) > 0 ? version : max,
  )
}

function readJson(relPath) {
  return JSON.parse(readFileSync(join(root, relPath), 'utf8'))
}

function writeJson(relPath, value) {
  writeFileSync(join(root, relPath), `${JSON.stringify(value, null, 2)}\n`)
}

function floorOf(specifier) {
  return specifier.replace(/^npm:vue@/, '').replace(/^\^/, '')
}

function caret(version) {
  return `^${version}`
}

function vue2Specifier(version) {
  return `npm:vue@^${version}`
}

function resolveVaporTarget(latest, versions) {
  if (compareVersions(latest, '3.6.0') >= 0) return latest
  const rcs = versions.filter((version) => /^3\.6\.\d+-rc\.\d+$/.test(version))
  if (rcs.length === 0) {
    throw new Error('No Vue 3.6 rc versions found on npm')
  }
  return maxVersion(rcs)
}

function newerOrCurrent(current, target) {
  return compareVersions(current, target) >= 0 ? current : target
}

function branchName(vue2, vue3, vapor) {
  return `chore/bump-vue-${vue3}-vapor-${vapor}-vue2-${vue2}`
}

const distTags = npmView(['vue', 'dist-tags'])
const versions = npmView(['vue', 'versions'])
const latestVue3 = distTags.latest
const latestVue2 = distTags['v2-latest'] || distTags.legacy
if (!latestVue3 || !latestVue2) {
  throw new Error('npm dist-tags for vue are missing latest or v2-latest')
}

const rootPkg = readJson('package.json')
const testsVue2 = readJson('tests-vue2/package.json')
const testsVue3 = readJson('tests-vue3/package.json')
const testsVapor = readJson('tests-vue3vapor/package.json')

const current = {
  vue2: floorOf(rootPkg.devDependencies.vue2),
  vue3: floorOf(rootPkg.devDependencies.vue),
  vapor: floorOf(testsVapor.dependencies.vue),
}

const target = {
  vue2: newerOrCurrent(current.vue2, latestVue2),
  vue3: newerOrCurrent(current.vue3, latestVue3),
  vapor: newerOrCurrent(current.vapor, resolveVaporTarget(latestVue3, versions)),
}

const planned = [
  {
    file: 'package.json',
    pkg: rootPkg,
    updates: [
      ['devDependencies', 'vue', caret(target.vue3)],
      ['devDependencies', 'vue2', vue2Specifier(target.vue2)],
      ['devDependencies', 'vue-template-compiler', caret(target.vue2)],
    ],
  },
  {
    file: 'tests-vue2/package.json',
    pkg: testsVue2,
    updates: [
      ['dependencies', 'vue', caret(target.vue2)],
      ['devDependencies', 'vue-template-compiler', caret(target.vue2)],
    ],
  },
  {
    file: 'tests-vue3/package.json',
    pkg: testsVue3,
    updates: [['dependencies', 'vue', caret(target.vue3)]],
  },
  {
    file: 'tests-vue3vapor/package.json',
    pkg: testsVapor,
    updates: [['dependencies', 'vue', caret(target.vapor)]],
  },
]

const changes = []
for (const item of planned) {
  for (const [section, name, next] of item.updates) {
    const prev = item.pkg[section][name]
    if (prev !== next) {
      changes.push({ file: item.file, name, from: prev, to: next })
      item.pkg[section][name] = next
    }
  }
}

const summary = {
  changed: changes.length > 0,
  branch: branchName(target.vue2, target.vue3, target.vapor),
  vue2: { from: current.vue2, to: target.vue2 },
  vue3: { from: current.vue3, to: target.vue3 },
  vapor: { from: current.vapor, to: target.vapor },
  changes,
}

if (!dryRun) {
  for (const item of planned) writeJson(item.file, item.pkg)
}

if (jsonOut) {
  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`)
} else if (!summary.changed) {
  log(
    `Vue already current: 2=${target.vue2} 3=${target.vue3} vapor=${target.vapor}`,
  )
} else {
  log(
    `${dryRun ? 'Would bump' : 'Bumped'} Vue: 2 ${current.vue2}→${target.vue2}, 3 ${current.vue3}→${target.vue3}, vapor ${current.vapor}→${target.vapor}`,
  )
  for (const change of changes) {
    log(`  ${change.file} ${change.name}: ${change.from} → ${change.to}`)
  }
}
