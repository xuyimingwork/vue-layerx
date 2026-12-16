/**
 * Shared markdown scrubbing for LLM-facing docs.
 */

/**
 * @param {string} md
 * @param {{ docsUrl?: string }} [opts]
 */
export function stripVitePressChrome(md, opts = {}) {
  const docsUrl = String(opts.docsUrl || '').replace(/\/+$/, '')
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
    if (docsUrl && slug) {
      return `[${label}](${docsUrl}/en/guide/reference/api#${slug})`
    }
    return `\`${label}\``
  })

  // Collapse blank runs left by removed tags.
  s = s.replace(/\n{3,}/g, '\n\n')
  return s.trim() + '\n'
}

export function demoteHeadings(md) {
  return md.replace(/^(#{1,5})(\s)/gm, (_, hashes, space) => `#${hashes}${space}`)
}

function attr(attrs, name) {
  const m = String(attrs).match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, 'i'))
    || String(attrs).match(new RegExp(`\\b${name}\\s*=\\s*'([^']*)'`, 'i'))
  return m ? m[1] : ''
}
