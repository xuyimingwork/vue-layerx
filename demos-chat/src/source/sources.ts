const loaders = import.meta.glob<string>('../content/*.vue', {
  query: '?raw',
  import: 'default',
})

export async function loadContentSource(name: string) {
  const loader = loaders[`../content/${name}.vue`]
  if (!loader) throw new Error(`Unknown content source: ${name}`)
  return (await loader()).trimEnd()
}

export interface MarkedRange {
  kind: 'defineLayer' | 'LayerTemplate'
  start: number
  end: number
}

/** 找出详情组件里声明宿主配置和操作按钮的代码块（0 起始行号）。 */
export function findLayerRanges(code: string): MarkedRange[] {
  const lines = code.split('\n')
  const ranges: MarkedRange[] = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (/\bdefineLayer\(/.test(line)) {
      let end = i
      while (end < lines.length - 1 && !/^\}\)/.test(lines[end])) end++
      ranges.push({ kind: 'defineLayer', start: i, end })
      i = end
    } else if (/<LayerTemplate\b/.test(line)) {
      let end = i
      while (end < lines.length - 1 && !lines[end].includes('</LayerTemplate>')) end++
      ranges.push({ kind: 'LayerTemplate', start: i, end })
      i = end
    }
  }

  return ranges
}
