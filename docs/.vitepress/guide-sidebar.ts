import guideToc from '../shared/guide-toc.json'

type Locale = 'zh' | 'en'

export function guideSidebar(locale: Locale, linkPrefix: string) {
  return guideToc.sections.map((section) => ({
    text: section.title[locale],
    items: section.pages.map((page) => ({
      text: page.title[locale],
      link: `${linkPrefix}/${page.path}`,
    })),
  }))
}
