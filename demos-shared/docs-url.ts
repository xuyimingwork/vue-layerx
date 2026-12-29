import { homepage } from '../package.json'

// 文档站地址以根目录 package.json#homepage 为唯一配置源。
// 部署在 <docs>/demos/<name>/ 时回到同站文档；单独运行时回到线上文档。
const base = import.meta.env.BASE_URL
const demosIndex = base.lastIndexOf('/demos/')

export const docsUrl = demosIndex >= 0 ? base.slice(0, demosIndex + 1) : homepage
