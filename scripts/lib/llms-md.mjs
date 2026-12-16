/**
 * Shared markdown scrubbing for LLM-facing docs.
 */
export function stripVitePressChrome(md) {
  let s = md.replace(/^\uFEFF/, '')
  s = s.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, '')
  s = s.replace(/^<!--[\s\S]*?-->\r?\n*/, '')
  s = s.replace(/^<script\b[^>]*>[\s\S]*?<\/script>\r?\n*/i, '')
  s = s.replace(/<DemoTry\b[^>]*\/>/g, '')
  s = s.replace(/<DemoTry\b[^>]*>[\s\S]*?<\/DemoTry>/g, '')
  return s.trim() + '\n'
}

export function demoteHeadings(md) {
  return md.replace(/^(#{1,5})(\s)/gm, (_, hashes, space) => `#${hashes}${space}`)
}
