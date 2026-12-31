/**
 * Bundle guide sidebar markdown into one file,
 * including example sources referenced by each page (and their local imports).
 *
 * Usage: pnpm bundle:docs (runs docs:sync first so gitignored guide pages exist)
 * Output: reports/bundle/docs.md (gitignored via reports/)
 *
 * Sections come from docs/shared/guide-toc.json (same source as VitePress sidebar / llms.txt).
 * Examples come from page <script> imports and from <DemoTry> / <SharedDemo> ids,
 * resolved through docs/.vitepress/theme/demo-registry.ts.
 * Unresolvable example references fail the run.
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { demoteHeadings, mapOutsideFences, stripVitePressChrome } from './lib/llms-md.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const docsDir = join(root, 'docs')
const docsGuide = join(docsDir, 'guide')
const docsExamples = join(docsDir, 'examples')
const demoRegistryFile = join(docsDir, '.vitepress/theme/demo-registry.ts')
const outFile = join(root, 'reports/bundle/docs.md')

const guideToc = JSON.parse(readFileSync(join(root, 'docs/shared/guide-toc.json'), 'utf8'))

/** @type {{ title: string, pages: { title: string, link: string }[] }[]} */
const SECTIONS = guideToc.sections.map((section) => ({
  title: section.title.zh,
  pages: section.pages.map((page) => ({
    title: page.title.zh,
    link: `/guide/${page.path}`,
  })),
}))

const FENCE_LANG = {
  '.vue': 'vue',
  '.ts': 'ts',
  '.tsx': 'tsx',
  '.js': 'js',
  '.jsx': 'jsx',
  '.mjs': 'js',
  '.cjs': 'js',
  '.css': 'css',
  '.scss': 'scss',
  '.html': 'html',
  '.json': 'json',
  '.md': 'md',
}

const TAG_ATTRS = `((?:[^>"'/]|/(?!>)|"[^"]*"|'[^']*')*)`
const DEMO_TAG_RE = new RegExp(
  `<(DemoTry|SharedDemo|DemoBlock)\\b${TAG_ATTRS}(?:/>|>[\\s\\S]*?</\\1>)`,
  'g',
)

function linkToPath(link) {
  let rel = link.replace(/^\/guide\/?/, '')
  rel = rel.replace(/\/$/, '')
  return join(docsGuide, rel.endsWith('.md') ? rel : `${rel}.md`)
}

function toPosix(p) {
  return p.replace(/\\/g, '/')
}

function fromRoot(abs) {
  return toPosix(relative(root, abs))
}

function fail(file, message) {
  throw new Error(`${fromRoot(file)}: ${message}`)
}

function stripQuery(spec) {
  return spec.replace(/[?#].*$/, '')
}

/** Page-level <script>, which may follow frontmatter or a generated-notice comment. */
function extractScriptBlock(md) {
  const head = md
    .replace(/^\uFEFF/, '')
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, '')
    .replace(/^<!--[\s\S]*?-->\r?\n*/, '')
  const m = head.match(/^<script\b[^>]*>([\s\S]*?)<\/script>/i)
  return m ? m[1] : ''
}

function parseTs(code, fileName = 'inline.ts') {
  return ts.createSourceFile(fileName, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
}

/**
 * Static imports, re-exports and dynamic import() calls.
 * @returns {{ spec: string, binding?: string }[]}
 */
function parseImports(code) {
  const imports = []
  const visit = (node) => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
      if (ts.isStringLiteralLike(node.moduleSpecifier)) {
        imports.push({
          spec: node.moduleSpecifier.text,
          binding: ts.isImportDeclaration(node) ? node.importClause?.name?.text : undefined,
        })
      }
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const [arg] = node.arguments
      if (arg && ts.isStringLiteralLike(arg)) imports.push({ spec: arg.text })
    }
    ts.forEachChild(node, visit)
  }
  visit(parseTs(code))
  return imports
}

function tryResolveFile(base) {
  const candidates = [base]
  for (const ext of ['.vue', '.ts', '.tsx', '.js', '.mjs', '.json', '.css']) {
    candidates.push(base + ext)
  }
  candidates.push(resolve(base, 'index.ts'), resolve(base, 'index.js'))
  for (const c of candidates) {
    if (existsSync(c) && statSync(c).isFile()) return c
  }
  return null
}

function isUnderExamples(abs) {
  const rel = relative(docsExamples, abs)
  return Boolean(rel) && !rel.startsWith('..') && !rel.startsWith('/')
}

/** Absolute base path for a local specifier (relative or `@docs/` alias), else null. */
function localBase(fromFile, spec) {
  const clean = stripQuery(spec)
  if (clean.startsWith('.')) return resolve(dirname(fromFile), clean)
  // Keep in sync with vite.resolve.alias in docs/.vitepress/config.ts
  if (clean.startsWith('@docs/')) return resolve(docsDir, clean.slice('@docs/'.length))
  return null
}

/** Resolve a specifier that points into docs/examples; null for anything else. */
function resolveExample(fromFile, spec) {
  const base = localBase(fromFile, spec)
  if (base && isUnderExamples(base)) {
    return tryResolveFile(base) ?? fail(fromFile, `cannot resolve example import '${spec}'`)
  }
  if (/(^|\/)examples\//.test(spec)) {
    fail(fromFile, `example import '${spec}' does not resolve into docs/examples`)
  }
  return null
}

/** Map demo id → entry file, read from `demoRegistry` in demo-registry.ts. */
function loadDemoRegistry() {
  const sf = parseTs(readFileSync(demoRegistryFile, 'utf8'), demoRegistryFile)
  let registry
  for (const stmt of sf.statements) {
    if (!ts.isVariableStatement(stmt)) continue
    for (const decl of stmt.declarationList.declarations) {
      if (decl.name.getText(sf) === 'demoRegistry') registry = decl.initializer
    }
  }
  if (!registry || !ts.isObjectLiteralExpression(registry)) {
    fail(demoRegistryFile, 'expected `demoRegistry` to be an object literal')
  }

  const entries = new Map()
  for (const prop of registry.properties) {
    if (!ts.isPropertyAssignment(prop) || !(ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name))) {
      fail(demoRegistryFile, `unsupported demoRegistry entry: ${prop.getText(sf).slice(0, 60)}`)
    }
    const id = prop.name.text
    const specs = parseImports(`(${prop.initializer.getText(sf)})`).map((i) => i.spec)
    const entry = specs.length === 1 ? resolveExample(demoRegistryFile, specs[0]) : null
    if (!entry) {
      fail(demoRegistryFile, `demo '${id}' needs exactly one import() of a docs/examples entry`)
    }
    entries.set(id, entry)
  }
  return entries
}

const demoRegistry = loadDemoRegistry()

function tagAttr(attrs, name) {
  const m = attrs.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`))
  return m ? (m[1] ?? m[2]).trim() : ''
}

/**
 * Collect example entry files for a page and swap each demo tag for a pointer
 * to its entry, so the source stays tied to the section that shows it.
 */
function collectPageExamples(mdPath, rawMd) {
  const seeds = []
  const bindings = new Map()
  for (const { spec, binding } of parseImports(extractScriptBlock(rawMd))) {
    const abs = resolveExample(mdPath, spec)
    if (!abs) continue
    seeds.push(abs)
    if (binding) bindings.set(binding, abs)
  }

  const demoSeeds = []
  const md = mapOutsideFences(rawMd, (text) =>
    text.replace(DEMO_TAG_RE, (_tag, name, attrs) => {
      let entry
      if (name === 'DemoBlock') {
        const binding = tagAttr(attrs, ':demo')
        entry = bindings.get(binding)
        if (!entry) {
          fail(mdPath, `<DemoBlock :demo="${binding}"> does not match a default import from docs/examples`)
        }
      } else {
        const id = tagAttr(attrs, 'id')
        entry = demoRegistry.get(id)
        if (!entry) fail(mdPath, `<${name} id="${id}"> is not registered in ${fromRoot(demoRegistryFile)}`)
      }
      demoSeeds.push(entry)
      return `> 示例：\`${fromRoot(entry)}\`（源码见本篇末尾）`
    }),
  )

  return { md, seeds: [...demoSeeds, ...seeds] }
}

function exampleScript(abs) {
  const ext = extname(abs).toLowerCase()
  if (ext === '.vue') {
    const code = readFileSync(abs, 'utf8')
    return [...code.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join('\n')
  }
  return /^\.[cm]?[jt]sx?$/.test(ext) ? readFileSync(abs, 'utf8') : ''
}

/** Walk local imports within docs/examples, keeping each seed's files together. */
function collectExampleClosure(seeds) {
  const seen = new Set()
  for (const seed of seeds) {
    const queue = [seed]
    while (queue.length) {
      const abs = queue.shift()
      if (seen.has(abs)) continue
      seen.add(abs)
      const deps = parseImports(exampleScript(abs))
        .map(({ spec }) => resolveExample(abs, spec))
        .filter((dep) => dep && !seen.has(dep))
      // Components before the modules that support them.
      const rank = (dep) => (extname(dep) === '.vue' ? 0 : 1)
      queue.push(...deps.sort((a, b) => rank(a) - rank(b)))
    }
  }
  return [...seen]
}

function fenceFor(abs, code) {
  const lang = FENCE_LANG[extname(abs).toLowerCase()] || ''
  return [`#### \`${fromRoot(abs)}\``, '', `\`\`\`${lang}`, code.replace(/\n$/, ''), '```', '']
}

const emittedSources = new Set()

function appendSources(parts, files) {
  if (!files.length) return
  parts.push('### 示例源码', '')
  const repeated = []
  for (const abs of files) {
    const rel = fromRoot(abs)
    if (emittedSources.has(rel)) {
      repeated.push(`> 已收录：\`${rel}\``, '')
      continue
    }
    emittedSources.add(rel)
    const code = readFileSync(abs, 'utf8')
    parts.push(...fenceFor(abs, code))
  }
  parts.push(...repeated)
}

function loadPage(page) {
  const file = linkToPath(page.link)
  let raw
  try {
    raw = readFileSync(file, 'utf8')
  } catch (e) {
    throw new Error(`Missing ${file} (from ${page.link}): ${e.message}`)
  }
  const { md, seeds } = collectPageExamples(file, raw)
  const sources = collectExampleClosure(seeds)
  let body = stripVitePressChrome(md, { apiPath: '/guide/reference/api' })
  body = mapOutsideFences(body, (text) => text.replace(/^<style\b[^>]*>[\s\S]*?<\/style>/gim, ''))
  body = demoteHeadings(body)
  return { file, body, sources }
}

const sectionNames = SECTIONS.map((section) => section.title).join(' / ')

const parts = [
  '# Vue Layerx 指南合集',
  '',
  `> 由 \`pnpm bundle:docs\`（\`scripts/bundle-guide-md.mjs\`）根据侧栏「${sectionNames}」生成。`,
  '> 含各篇引用的 `docs/examples/**` 源码（及示例内的本地引用）；同一文件只全文收录一次。',
  '> 勿手改；已 gitignore。站内链接仍指向原路径，合集内不一定可点。',
  '',
]

let pageCount = 0
let sourceFileCount = 0

for (const section of SECTIONS) {
  parts.push(`# ${section.title}`, '')
  for (const page of section.pages) {
    const { file, body, sources } = loadPage(page)
    pageCount++
    sourceFileCount += sources.length
    parts.push(`<!-- source: ${fromRoot(file)} | ${page.title} -->`, '')
    parts.push(body.trimEnd(), '')
    appendSources(parts, sources)
    parts.push('---', '')
  }
}

mkdirSync(dirname(outFile), { recursive: true })
writeFileSync(outFile, parts.join('\n').replace(/\n{3,}/g, '\n\n'), 'utf8')
console.log(
  `Wrote ${fromRoot(outFile)} (${pageCount} pages, ${emittedSources.size} unique example files, ${sourceFileCount} refs)`,
)
