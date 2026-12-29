export type SourceLang = 'vue' | 'typescript' | 'template'

export interface Token {
  text: string
  kind?: 'keyword' | 'string' | 'comment' | 'number' | 'tag' | 'attr' | 'fn' | 'type'
}

const KEYWORDS = new Set([
  'import', 'from', 'export', 'const', 'let', 'var', 'function', 'return', 'if', 'else',
  'async', 'await', 'new', 'type', 'interface', 'typeof', 'true', 'false', 'null',
  'undefined', 'void', 'for', 'of', 'in', 'as', 'throw', 'try', 'catch', 'default',
])

type Rule = [RegExp, Token['kind'] | ((text: string) => Token['kind'])]

function tokenize(code: string, rules: Rule[]): Token[] {
  const tokens: Token[] = []
  let plain = ''
  let i = 0
  outer: while (i < code.length) {
    for (const [re, kind] of rules) {
      re.lastIndex = i
      const match = re.exec(code)
      if (match && match[0]) {
        if (plain) tokens.push({ text: plain })
        plain = ''
        tokens.push({ text: match[0], kind: typeof kind === 'function' ? kind(match[0]) : kind })
        i += match[0].length
        continue outer
      }
    }
    plain += code[i++]
  }
  if (plain) tokens.push({ text: plain })
  return tokens
}

function script(code: string): Token[] {
  return tokenize(code, [
    [/\/\/[^\n]*|\/\*[\s\S]*?\*\//y, 'comment'],
    [/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/y, 'string'],
    [/\b\d+(?:\.\d+)?\b/y, 'number'],
    [
      /[A-Za-z_$][\w$]*/y,
      (word) => (KEYWORDS.has(word) ? 'keyword' : /^[A-Z]/.test(word) ? 'type' : undefined),
    ],
  ]).map((token, index, all) =>
    !token.kind && /^[A-Za-z_$]/.test(token.text) && all[index + 1]?.text.startsWith('(')
      ? { ...token, kind: 'fn' as const }
      : token,
  )
}

function tag(code: string): Token[] {
  return tokenize(code, [
    [/^<\/?[\w.-]+|<\/?[\w.-]+(?=[\s/>]|$)/y, 'tag'],
    [/"[^"]*"|'[^']*'/y, 'string'],
    [/[^\s=<>/"']+/y, 'attr'],
  ])
}

function template(code: string): Token[] {
  const tokens: Token[] = []
  const re = /<!--[\s\S]*?-->|<\/?[A-Za-z](?:"[^"]*"|'[^']*'|[^>"'])*>|\{\{[\s\S]*?\}\}/g
  let last = 0
  for (const match of code.matchAll(re)) {
    if (match.index > last) tokens.push({ text: code.slice(last, match.index) })
    const text = match[0]
    if (text.startsWith('<!--')) tokens.push({ text, kind: 'comment' })
    else if (text.startsWith('{{')) {
      tokens.push({ text: '{{', kind: 'keyword' }, ...script(text.slice(2, -2)), { text: '}}', kind: 'keyword' })
    } else tokens.push(...tag(text))
    last = match.index + text.length
  }
  if (last < code.length) tokens.push({ text: code.slice(last) })
  return tokens
}

function style(code: string): Token[] {
  return tokenize(code, [
    [/\/\*[\s\S]*?\*\//y, 'comment'],
    [/[\w-]+(?=\s*:)/y, 'attr'],
    [/\.[\w-]+/y, 'tag'],
    [/\b\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw|s)?/y, 'number'],
  ])
}

function sfc(code: string): Token[] {
  const tokens: Token[] = []
  const re = /^<(script|template|style)\b[^>]*>([\s\S]*?)^<\/\1>/gm
  let last = 0
  for (const match of code.matchAll(re)) {
    if (match.index > last) tokens.push({ text: code.slice(last, match.index) })
    const [whole, name, body] = match
    const open = whole.slice(0, whole.indexOf('>') + 1)
    const inner = name === 'script' ? script(body) : name === 'style' ? style(body) : template(body)
    tokens.push(...tag(open), ...inner, ...tag(`</${name}>`))
    last = match.index + whole.length
  }
  if (last < code.length) tokens.push({ text: code.slice(last) })
  return tokens
}

/** 轻量高亮，按行返回 token。 */
export function highlight(code: string, lang: SourceLang): Token[][] {
  const tokens = lang === 'vue' ? sfc(code) : lang === 'template' ? template(code) : script(code)
  const lines: Token[][] = [[]]
  for (const token of tokens) {
    token.text.split('\n').forEach((text, index) => {
      if (index > 0) lines.push([])
      if (text) lines[lines.length - 1].push({ text, kind: token.kind })
    })
  }
  return lines
}
