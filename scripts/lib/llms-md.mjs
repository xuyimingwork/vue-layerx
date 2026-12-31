/**
 * Shared markdown scrubbing for LLM-facing docs.
 */

/**
 * @param {string} md
 * @param {{ docsUrl?: string, apiPath?: string }} [opts]
 *   apiPath overrides the ApiRef link target (default: English API page on docsUrl).
 */
export function stripVitePressChrome(md, opts = {}) {
  const docsUrl = String(opts.docsUrl || '').replace(/\/+$/, '')
  const apiPath = opts.apiPath || (docsUrl ? `${docsUrl}/en/guide/reference/api` : '')
  let s = md.replace(/^\uFEFF/, '')
  s = s.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, '')
  // Page-level VitePress script only (imports DemoBlock / demo sources). Keep <script> inside fenced samples.
  s = s.replace(/^<script\b[^>]*>[\s\S]*?<\/script>\r?\n*/i, '')
  s = s.replace(/^<!--[\s\S]*?-->\r?\n*/, '')

  // Interactive demo chrome — keep surrounding prose / fenced samples.
  s = s.replace(/<DemoTry\b[^>]*\/>/g, '')
  s = s.replace(/<DemoTry\b[^>]*>[\s\S]*?<\/DemoTry>/g, '')
  s = s.replace(/<DemoBlock\b[^>]*\/>/g, '')
  s = s.replace(/<DemoBlock\b[^>]*>[\s\S]*?<\/DemoBlock>/g, '')

  // ApiRef → plain markdown link (or bare label when docsUrl is unknown).
  s = s.replace(/<ApiRef\b([^>]*)\/>/gi, (_m, attrs) => {
    const label = attr(attrs, 'label')
    const slug = attr(attrs, 'slug')
    if (!label) return ''
    if (apiPath && slug) {
      return `[${label}](${apiPath}#${slug})`
    }
    return `\`${label}\``
  })

  // Collapse blank runs left by removed tags.
  s = s.replace(/\n{3,}/g, '\n\n')
  return s.trim() + '\n'
}

/**
 * Apply `fn` to markdown outside fenced code blocks; fenced blocks pass through.
 * @param {string} md
 * @param {(text: string) => string} fn
 */
export function mapOutsideFences(md, fn) {
  const out = []
  let buf = []
  let fence = null
  const flush = () => {
    if (buf.length) out.push(fence ? buf.join('\n') : fn(buf.join('\n')))
    buf = []
  }
  for (const line of md.split('\n')) {
    const m = line.match(/^\s*(`{3,}|~{3,})(.*)$/)
    if (!fence && m) {
      flush()
      fence = m[1]
      buf.push(line)
    } else if (fence && m && m[1][0] === fence[0] && m[1].length >= fence.length && !m[2].trim()) {
      buf.push(line)
      flush()
      fence = null
    } else {
      buf.push(line)
    }
  }
  flush()
  return out.join('\n')
}

export function demoteHeadings(md) {
  return mapOutsideFences(md, (text) =>
    text.replace(/^(#{1,5})(\s)/gm, (_, hashes, space) => `#${hashes}${space}`),
  )
}

function attr(attrs, name) {
  const m = String(attrs).match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, 'i'))
    || String(attrs).match(new RegExp(`\\b${name}\\s*=\\s*'([^']*)'`, 'i'))
  return m ? m[1] : ''
}
