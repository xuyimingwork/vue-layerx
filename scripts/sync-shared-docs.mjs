/**
 * Sync docs/shared → README(.en).md + docs(/en)/guide/{examples,comparison,api}.md
 * + ApiRef JSON for VitePress.
 *
 * Usage:
 *   node scripts/sync-shared-docs.mjs
 *   node scripts/sync-shared-docs.mjs --check
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const check = process.argv.includes('--check')

const LOCALES = [
  {
    id: 'zh',
    readme: 'README.md',
    docsLabel: '文档',
    guideDir: 'docs/guide',
    chapters: {
      examples: { title: '示例', file: 'examples.md' },
      comparison: { title: '对比', file: 'comparison.md' },
      api: { title: 'API', file: 'api.md' },
    },
  },
  {
    id: 'en',
    readme: 'README.en.md',
    docsLabel: 'Docs',
    guideDir: 'docs/en/guide',
    chapters: {
      examples: { title: 'Examples', file: 'examples.md' },
      comparison: { title: 'Comparison', file: 'comparison.md' },
      api: { title: 'API', file: 'api.md' },
    },
  },
]

const DEMO_RE = /^[ \t]*<!--\s*demo:\s*([a-z0-9-]+)\s*-->[ \t]*\n?/gim
const BADGES_START = '<!-- shared:badges -->'
const BADGES_END = '<!-- /shared:badges -->'

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/[`*_~]/g, '')
    .trim()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
    .replace(/ /g, '-')
}

function collectHeadingSlugs(markdown, minLevel = 2, maxLevel = 4) {
  const slugs = new Map() // slug -> { level, text }
  const seen = new Map()
  let fence = null
  for (const line of markdown.split('\n')) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/)
    if (fenceMatch) {
      if (!fence) fence = fenceMatch[1]
      else if (fenceMatch[1][0] === fence[0] && fenceMatch[1].length >= fence.length) fence = null
      continue
    }
    if (fence) continue
    const match = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/)
    if (!match) continue
    const level = match[1].length
    if (level < minLevel || level > maxLevel) continue
    const text = match[2].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*_~]/g, '').trim()
    const base = slugify(text)
    const count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    const slug = count ? `${base}-${count}` : base
    slugs.set(slug, { level, text })
  }
  return slugs
}

function stripDemoMarkers(md) {
  return md.replace(DEMO_RE, '').replace(/\n{3,}/g, '\n\n')
}

function expandDemos(md) {
  return md.replace(DEMO_RE, (_m, id) => `<SharedDemo id="${id}" />\n\n`)
}

/** Demote all ATX headings by 1 (##→#, ###→##, …) after stripping chapter H2. */
function toSitePage(sharedMd, title) {
  let body = sharedMd
  const h2 = body.match(/^##\s+(.+)\n/)
  if (h2) body = body.slice(h2[0].length).replace(/^\n+/, '')
  body = body
    .split('\n')
    .map((line) => {
      const m = line.match(/^(#{2,6})\s+(.*)$/)
      if (!m) return line
      return `${'#'.repeat(m[1].length - 1)} ${m[2]}`
    })
    .join('\n')
  return `# ${title}\n\n${expandDemos(body).replace(/\n{3,}/g, '\n\n')}`
}

/**
 * Rewrite markdown links for the site:
 * - API chapter slugs → <ApiRef label="…" slug="…" />
 * - Other cross-chapter usage slugs → /guide/{page}#slug (or /en/guide/…)
 * - Same-page slugs keep #slug
 */
function rewriteSiteLinks(md, { apiSlugs, pageSlugs, otherChapterSlugs, guidePrefix }) {
  return md.replace(/\[([^\]]+)\]\((#[^)]+)\)/g, (full, label, hash) => {
    const slug = hash.slice(1)
    if (apiSlugs.has(slug)) {
      const safe = label.replace(/"/g, '&quot;')
      return `<ApiRef label="${safe}" slug="${slug}" />`
    }
    const other = otherChapterSlugs.get(slug)
    if (other && !pageSlugs.has(slug)) {
      return `[${label}](${guidePrefix}/${other}#${slug})`
    }
    return full
  })
}

function extractApiRefData(apiMd) {
  /** @type {Record<string, { title: string, markdown: string }>} */
  const data = {}
  const lines = apiMd.split('\n')
  let fence = null
  let current = null
  let buf = []

  function flush() {
    if (!current) return
    let markdown = buf.join('\n').trim()
    // Truncate: keep signature fence + first table or ~40 lines
    const parts = []
    let n = 0
    let inFence = false
    let tables = 0
    for (const line of markdown.split('\n')) {
      parts.push(line)
      n++
      if (/^\s*(```|~~~)/.test(line)) inFence = !inFence
      if (!inFence && /^\s*\|/.test(line)) {
        // count table blocks loosely
      }
      if (!inFence && line.startsWith('| ---')) tables++
      if (!inFence && tables >= 1 && n > 12 && !/^\s*\|/.test(line) && line.trim() !== '') {
        break
      }
      if (n >= 48) break
    }
    markdown = parts.join('\n').trim()
    if (markdown.length > 2400) markdown = `${markdown.slice(0, 2400).trim()}\n\n…`
    data[current.slug] = { title: current.title, markdown }
    current = null
    buf = []
  }

  const seen = new Map()
  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/)
    if (fenceMatch) {
      if (!fence) fence = fenceMatch[1]
      else if (fenceMatch[1][0] === fence[0] && fenceMatch[1].length >= fence.length) fence = null
      if (current) buf.push(line)
      continue
    }
    if (fence) {
      if (current) buf.push(line)
      continue
    }
    const hm = line.match(/^(#{3,4})\s+(.+?)\s*$/)
    if (hm) {
      flush()
      const title = hm[2].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*_~]/g, '').trim()
      const base = slugify(title)
      const count = seen.get(base) ?? 0
      seen.set(base, count + 1)
      current = { slug: count ? `${base}-${count}` : base, title, level: hm[1].length }
      buf = []
      continue
    }
    if (current) buf.push(line)
  }
  flush()
  return data
}

function replaceMarkedBlock(source, start, end, content) {
  const a = source.indexOf(start)
  const b = source.indexOf(end)
  if (a === -1 || b === -1 || b < a) {
    throw new Error(`missing markers ${start} … ${end}`)
  }
  return `${source.slice(0, a)}${start}\n${content}\n${end}${source.slice(b + end.length)}`
}

function ensureReadmeMarkers(locale) {
  const path = join(root, locale.readme)
  let md = readFileSync(path, 'utf8')

  // Badges: wrap existing block if not marked
  if (!md.includes(BADGES_START)) {
    const npm = md.indexOf('<p align="center">\n  <a href="https://www.npmjs.com/package/vue-layerx">')
    const after = md.indexOf('</p>', md.indexOf('Ask DeepWiki'))
    if (npm === -1 || after === -1) throw new Error(`${locale.readme}: badges block not found`)
    md = `${md.slice(0, npm)}${BADGES_START}\n${md.slice(npm, after + 4)}\n${BADGES_END}\n${md.slice(after + 4)}`
  }

  for (const key of ['examples', 'comparison', 'api']) {
    const start = `<!-- shared:${key} -->`
    const end = `<!-- /shared:${key} -->`
    if (md.includes(start)) continue
    const shared = readFileSync(join(root, 'docs/shared', locale.id, `${key}.md`), 'utf8')
    const titleLine = shared.match(/^##\s+.+$/m)?.[0]
    if (!titleLine) throw new Error(`no H2 in shared ${locale.id}/${key}`)
    // Find current chapter in README (without markers) by H2 title
    const h2 = titleLine
    const startIdx = md.indexOf(`${h2}\n`)
    if (startIdx === -1) throw new Error(`${locale.readme}: missing ${h2}`)
    // End at next ## that is 贡献/Contributing/License — use chapter ends from known next titles
    const nextTitles =
      key === 'examples'
        ? [locale.id === 'zh' ? '## 对比\n' : '## Comparison\n']
        : key === 'comparison'
          ? ['## API\n']
          : [locale.id === 'zh' ? '## 贡献\n' : '## Contributing\n']
    let endIdx = -1
    for (const t of nextTitles) {
      endIdx = md.indexOf(t, startIdx + h2.length)
      if (endIdx !== -1) break
    }
    if (endIdx === -1) throw new Error(`${locale.readme}: end of ${key} not found`)
    md = `${md.slice(0, startIdx)}${start}\n${md.slice(startIdx, endIdx)}${end}\n${md.slice(endIdx)}`
  }

  writeFileSync(path, md)
}

function writeIfChanged(path, content) {
  const next = content.endsWith('\n') ? content : `${content}\n`
  if (existsSync(path) && readFileSync(path, 'utf8') === next) return false
  if (check) return true
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, next)
  return true
}

function buildChapterSlugIndex(locale) {
  /** @type {Map<string, string>} slug -> page file basename without .md */
  const map = new Map()
  for (const [key, meta] of Object.entries(locale.chapters)) {
    const raw = stripDemoMarkers(readFileSync(join(root, 'docs/shared', locale.id, `${key}.md`), 'utf8'))
    // Site page demotes headings; slugs are computed on demoted text for page-local,
    // but README-style links in shared still use pre-demote slugs from ### under ## chapter.
    // Keep shared (README) slug space: collect from shared as stored.
    for (const slug of collectHeadingSlugs(raw, 2, 4).keys()) {
      map.set(slug, key)
    }
  }
  return map
}

let stale = false

for (const locale of LOCALES) {
  ensureReadmeMarkers(locale)

  const badgesTpl = readFileSync(join(root, 'docs/shared/readme-badges.md'), 'utf8')
  const badges = badgesTpl.replaceAll('{{docsLabel}}', locale.docsLabel).trimEnd()

  const shared = {}
  for (const key of Object.keys(locale.chapters)) {
    shared[key] = readFileSync(join(root, 'docs/shared', locale.id, `${key}.md`), 'utf8')
  }

  const apiSlugs = collectHeadingSlugs(stripDemoMarkers(shared.api), 3, 4)
  const chapterIndex = buildChapterSlugIndex(locale)
  const guidePrefix = locale.id === 'zh' ? '/guide' : '/en/guide'

  // README inject
  let readme = readFileSync(join(root, locale.readme), 'utf8')
  readme = replaceMarkedBlock(readme, BADGES_START, BADGES_END, badges)
  for (const key of Object.keys(locale.chapters)) {
    const body = stripDemoMarkers(shared[key]).trimEnd()
    readme = replaceMarkedBlock(readme, `<!-- shared:${key} -->`, `<!-- /shared:${key} -->`, body)
  }
  if (writeIfChanged(join(root, locale.readme), readme)) {
    stale = true
    if (!check) console.log(`${locale.readme}: synced`)
  }

  // Site pages
  for (const [key, meta] of Object.entries(locale.chapters)) {
    let page = toSitePage(shared[key], meta.title)
    const otherChapterSlugs = new Map()
    for (const [slug, pageKey] of chapterIndex) {
      if (pageKey !== key) otherChapterSlugs.set(slug, pageKey)
    }
    // API page keeps in-page # anchors; other pages turn API anchors into ApiRef.
    page = rewriteSiteLinks(page, {
      apiSlugs: key === 'api' ? new Map() : apiSlugs,
      pageSlugs: collectHeadingSlugs(stripDemoMarkers(shared[key]), 2, 4),
      otherChapterSlugs,
      guidePrefix,
    })
    const out = join(root, locale.guideDir, meta.file)
    if (writeIfChanged(out, page)) {
      stale = true
      if (!check) console.log(`${locale.guideDir}/${meta.file}: synced`)
    }
  }

  // ApiRef data
  const apiData = extractApiRefData(stripDemoMarkers(shared.api))
  const dataPath = join(root, 'docs/.vitepress', `api-ref-data.${locale.id}.json`)
  if (writeIfChanged(dataPath, `${JSON.stringify(apiData, null, 2)}\n`)) {
    stale = true
    if (!check) console.log(`api-ref-data.${locale.id}.json: synced`)
  }
}

if (!check) {
  const toc = spawnSync(process.execPath, [join(root, 'scripts/gen-readme-toc.mjs')], {
    cwd: root,
    stdio: 'inherit',
  })
  if (toc.status !== 0) process.exit(toc.status ?? 1)
} else {
  const toc = spawnSync(process.execPath, [join(root, 'scripts/gen-readme-toc.mjs'), '--check'], {
    cwd: root,
    stdio: 'inherit',
  })
  if (toc.status !== 0) process.exit(toc.status ?? 1)
}

if (check && stale) {
  console.error('docs:sync is out of date, run `pnpm docs:sync`')
  process.exit(1)
}

if (!check) console.log('docs:sync done')
