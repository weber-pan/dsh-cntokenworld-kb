/**
 * The FAQ panel, rendered.
 *
 * The panel is mounted from `dist/web.js` with the same React the host uses,
 * inside jsdom, with the bridge endpoints answered from fixtures. What comes
 * out is the FAQ surface as it really is: the tabs a FAQ knowledge base
 * offers, the list of its entries, the editor of one entry, the bulk bar and
 * the retrieval with its two knobs.
 *
 * This is the structure of the panel, not its looks: the host's design
 * tokens are not needed to know that the right tabs are there and that the
 * right fields are filled.
 *
 *   node .preview/check-faq.mjs
 */
import { JSDOM, VirtualConsole } from 'jsdom'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const require = createRequire(path.join(here, 'package.json'))

const React = require('react')
const seed = new JSDOM('<!doctype html><html><body></body></html>')
for (const [key, value] of [['window', seed.window], ['document', seed.window.document], ['navigator', seed.window.navigator]])
  Object.defineProperty(globalThis, key, { value, writable: true, configurable: true })
const { createRoot } = require('react-dom/client')
const act = React.act ?? require('react-dom/test-utils').act
// React only lets `act` drive the updates when it is told the environment
// is one that can.
globalThis.IS_REACT_ACT_ENVIRONMENT = true

/* ------------------------------------------------------------------ *
 * The fixtures
 * ------------------------------------------------------------------ */

const BASES = [
  {
    id: 'kb-faq',
    name: '客服问答库',
    description: '产品常见问题的标准问、相似问与对应答案。',
    chunkCount: 31,
    knowledgeCount: 1,
    type: 'faq',
    embeddingModelId: 'bge-m3',
    summaryModelId: 'qwen-plus',
    chunkingConfig: {},
    extractConfig: {},
    questionGenerationConfig: {},
    imageProcessingConfig: {},
    asrConfig: {},
    autoTagConfig: {},
    faqConfig: { index_mode: 'question_answer', question_index_mode: 'combined' },
    capabilities: { wiki: false, graph: false, faq: true, keyword: true, vector: true },
    createdAt: '2026-09-01T08:00:00Z',
  },
  {
    id: 'kb-law',
    name: '法律法规',
    description: '国家与地方现行法规汇编。',
    chunkCount: 7378,
    knowledgeCount: 238,
    type: 'document',
    embeddingModelId: 'bge-m3',
    summaryModelId: 'qwen-plus',
    chunkingConfig: {},
    extractConfig: {},
    questionGenerationConfig: {},
    imageProcessingConfig: {},
    asrConfig: {},
    autoTagConfig: {},
    capabilities: { wiki: true, graph: true, faq: false, keyword: true, vector: true },
    createdAt: '2026-09-01T08:00:00Z',
  },
]

const FAQ_ENTRIES = [
  {
    id: 101,
    standardQuestion: '订单多久发货？',
    similarQuestions: ['什么时候发货', '几天能寄出'],
    negativeQuestions: ['订单取消'],
    answers: ['现货商品在付款后 48 小时内发出。'],
    answerStrategy: 'all',
    tagId: 7,
    tagName: '物流',
    isEnabled: true,
    isRecommended: true,
    updatedAt: '2026-11-28T09:12:00Z',
    createdAt: '2026-09-01T08:00:00Z',
    score: 0,
    matchType: 0,
    matchedQuestion: '',
  },
  {
    id: 102,
    standardQuestion: '可以开发票吗？',
    similarQuestions: ['怎么开发票'],
    negativeQuestions: [],
    answers: ['下单时填写抬头即可开具电子普通发票。'],
    answerStrategy: 'random',
    tagId: 0,
    tagName: '',
    isEnabled: false,
    isRecommended: false,
    updatedAt: '2026-11-26T15:40:00Z',
    createdAt: '2026-09-01T08:00:00Z',
    score: 0,
    matchType: 0,
    matchedQuestion: '',
  },
]

const ROUTES = {
  'knowledge-bases': () => ({ knowledgeBases: BASES }),
  account: () => ({ account: { tenantName: 'weber 的工作区', userName: 'weber', storageQuota: 1_073_741_824, storageUsed: 8_683_624 } }),
  models: () => ({ models: [{ id: 'bge-m3', name: 'bge-m3', type: 'embedding' }] }),
  'session-scope': () => ({ scope: null }),
  tags: body => (body?.knowledgeBaseId === 'kb-faq'
    ? { tags: [{ id: 't7', seqId: 7, name: '物流', color: '#2f6fed', knowledgeCount: 18 }], total: 1 }
    : { tags: [], total: 0 }),
  // The keyword travels to the service, so the fixture honours it: a search
  // that matches nothing has to come back empty, or the empty state of the
  // list can never be seen.
  'faq-entries': body => {
    const keyword = String(body?.keyword ?? '').trim()
    const rows = keyword === ''
      ? FAQ_ENTRIES
      : FAQ_ENTRIES.filter(entry => [entry.standardQuestion, ...entry.similarQuestions, ...entry.answers]
        .some(text => String(text).includes(keyword)))
    return { entries: rows, total: rows.length, page: 1, pageSize: 20 }
  },
  'faq-entry': body => ({ entry: FAQ_ENTRIES.find(item => item.id === body?.entryId) ?? FAQ_ENTRIES[0] }),
  'faq-search': () => ({
    entries: [
      { ...FAQ_ENTRIES[0], score: 0.86, matchedQuestion: '几天能寄出' },
      { ...FAQ_ENTRIES[1], score: 0.61, matchedQuestion: '怎么开发票' },
    ],
  }),
}

/* ------------------------------------------------------------------ *
 * The mount
 * ------------------------------------------------------------------ */

const dom = new JSDOM('<!doctype html><html lang="zh-CN"><head></head><body><div id="root"></div></body></html>', {
  url: 'http://127.0.0.1:49414/',
  pretendToBeVisual: true,
  runScripts: 'outside-only',
  virtualConsole: new VirtualConsole(),
})
dom.virtualConsole.on('jsdomError', error => console.log('jsdomError:', error.message))
const { window } = dom
for (const [key, value] of [['window', window], ['document', window.document], ['navigator', window.navigator]])
  Object.defineProperty(globalThis, key, { value, writable: true, configurable: true })

window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }
window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return [] } }
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })
window.URL.createObjectURL = () => 'blob:preview'
window.URL.revokeObjectURL = () => {}
window.requestAnimationFrame = callback => window.setTimeout(() => callback(Date.now()), 0)
window.cancelAnimationFrame = handle => window.clearTimeout(handle)
window.Response = Response
window.Headers = Headers
window.Request = Request
if (typeof window.AbortSignal.timeout !== 'function') {
  window.AbortSignal.timeout = (ms) => {
    const controller = new window.AbortController()
    window.setTimeout(() => controller.abort(), ms)
    return controller.signal
  }
}

const asked = []
window.fetch = async (input, init) => {
  const url = new URL(String(input), window.document.baseURI)
  const endpoint = url.pathname.split('/').pop()
  let body = null
  try {
    body = typeof init?.body === 'string' ? JSON.parse(init.body) : null
  }
  catch {
    // Not every call carries JSON.
  }
  asked.push({ endpoint, body })
  const route = ROUTES[endpoint]
  if (!route)
    return new Response(JSON.stringify({ ok: false, error: `no fixture for ${endpoint}` }), { status: 404, headers: { 'content-type': 'application/json' } })
  return new Response(JSON.stringify({ ok: true, value: route(body) }), { status: 200, headers: { 'content-type': 'application/json' } })
}

let factory = null
window.__ModuleLoader__ = { load: (definition) => { factory = definition.factory } }
window.eval(readFileSync(path.join(root, 'dist/web.js'), 'utf8'))
if (!factory)
  throw new Error('the bundle did not register a factory')

const module = factory((name) => {
  if (name === 'react')
    return React
  throw new Error(`the preview cannot provide ${name}`)
})

const slots = []
const dictionaries = {}
const activeLocale = 'zh'
const ctx = {
  slots: {
    inject: (_name, register) => { register(); return () => {} },
    register: (definition, render) => { slots.push({ definition, render }); return () => {} },
  },
  locale: {
    register: (namespace, dictionary) => { dictionaries[namespace] = dictionary; return () => {} },
    // The plugin hands over a dictionary of languages, so the lookup has to
    // pick the active language out of it — the host does the same.
    bind: namespace => (key, params) => {
      const languages = dictionaries[namespace] ?? {}
      const table = languages[activeLocale] ?? languages.zh ?? {}
      const text = table[key]
      if (typeof text !== 'string')
        return key
      if (!params)
        return text
      return text.replace(/\{(\w+)\}/g, (match, name) => (params[name] === undefined ? match : String(params[name])))
    },
  },
  effect: (fn) => { const dispose = fn(); return () => { if (typeof dispose === 'function') dispose() } },
}
module.apply(ctx)

const main = slots.find(slot => slot.definition.name === 'main')
if (!main)
  throw new Error('the bundle did not register the main panel')

const rootNode = createRoot(window.document.getElementById('root'))
await act(async () => { rootNode.render(main.render({ t: ctx.locale.bind('dsh-cntokenworld-kb'), ctx })) })
await settle(window)

const doc = window.document
const text = () => doc.querySelector('#root').textContent

/** Let the pending effects and the fetches finish. */
async function settle(target, rounds = 6) {
  for (let round = 0; round < rounds; round += 1) {
    await act(async () => { await new Promise(resolve => target.setTimeout(resolve, 0)) })
  }
}

/** Click the first element that matches and says the given text. */
async function click(selector, label) {
  const nodes = [...doc.querySelectorAll(selector)]
  const node = label === undefined ? nodes[0] : nodes.find(item => item.textContent.includes(label))
  if (!node)
    throw new Error(`no ${selector} says "${label}"`)
  await act(async () => { node.dispatchEvent(new window.MouseEvent('click', { bubbles: true })) })
  await settle(window)
}

/** Type into a field the way a person would. */
async function type(selector, value) {
  const node = doc.querySelector(selector)
  if (!node)
    throw new Error(`no ${selector} to type into`)
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
    setter.call(node, value)
    node.dispatchEvent(new window.Event('input', { bubbles: true }))
  })
  await settle(window)
}

/** Leave the editor, so a check starts from the list. */
async function closeEditor() {
  if (doc.querySelector('.cwkb-faq-editor') === null)
    return
  await click('.cwkb-faq-editor-actions .cwkb-panel-button', '取消')
}

/* ------------------------------------------------------------------ *
 * The checks
 * ------------------------------------------------------------------ */

const checks = []
const check = (name, run) => checks.push({ name, run })

check('the FAQ knowledge base is on the folder list', () => {
  assert(doc.body.textContent.includes('客服问答库'), 'the FAQ base is missing from the list')
  const card = [...doc.querySelectorAll('.cwkb-kb-card')]
    .find(node => node.textContent.includes('客服问答库'))
  assert(card !== undefined, 'the FAQ base has no card')
  assert(card.textContent.includes('问答型知识库'), 'the FAQ base does not say what it is')
  // A FAQ base must not promise documents: it holds entries.
  assert(!card.textContent.includes('个文档'), 'a FAQ base still counts documents')
})

check('the FAQ base opens on the FAQ panel, not on the document list', async () => {
  await click('.cwkb-kb-card-open', '客服问答库')
  const tabs = [...doc.querySelectorAll('.cwkb-tab')].map(tab => tab.textContent)
  assert(tabs.includes('问答'), 'the FAQ tab is missing')
  assert(tabs.includes('问答检索'), 'the FAQ retrieval tab is missing')
  assert(!tabs.includes('文档'), 'the document tab is still there')
  assert(!tabs.includes('Wiki'), 'the wiki tab is still there')
  assert(!tabs.includes('图谱'), 'the graph tab is still there')
  assert(!tabs.includes('画廊'), 'the gallery tab is still there')
})

check('the entries are listed', () => {
  const rows = [...doc.querySelectorAll('.cwkb-row-title')].map(node => node.textContent)
  assert(rows.includes('订单多久发货？'), 'the first entry is missing')
  assert(rows.includes('可以开发票吗？'), 'the second entry is missing')
  assert(text().includes('共 2 条'), 'the count of the entries is missing')
})

check('the entry that is open shows its answers and its phrasings', async () => {
  await click('.cwkb-row-open', '订单多久发货？')
  assert(text().includes('现货商品在付款后 48 小时内发出。'), 'the answer is missing')
  assert(text().includes('什么时候发货'), 'a similar question is missing')
  assert(text().includes('订单取消'), 'a negative question is missing')
  assert(text().includes('物流'), 'the tag is missing')
  assert(text().includes('推荐'), 'the recommended mark is missing')
})

check('a similar question can be added without rewriting the entry', async () => {
  await type('.cwkb-detail-pane .cwkb-faq-list-row input', '多久能收到货')
  await click('.cwkb-detail-pane .cwkb-faq-list-row .cwkb-panel-button-ghost', '添加相似问')
  const call = asked.filter(item => item.endpoint === 'faq-similar-questions').at(-1)
  assert(call !== undefined, 'the similar-question endpoint was never called')
  assert(call.body?.similarQuestions?.[0] === '多久能收到货', 'the phrasing did not travel')
})

check('the editor of an entry carries every field of the service', async () => {
  await click('.cwkb-detail-actions .cwkb-panel-button', '编辑')
  const question = doc.querySelector('.cwkb-faq-editor textarea')
  assert(question?.value === '订单多久发货？', 'the question did not reach the editor')
  const texts = [...doc.querySelectorAll('.cwkb-faq-list-row input')].map(node => node.value)
  assert(texts.includes('什么时候发货'), 'a similar question did not reach the editor')
  const answers = [...doc.querySelectorAll('.cwkb-faq-list-row textarea')].map(node => node.value)
  assert(answers.includes('现货商品在付款后 48 小时内发出。'), 'the answer did not reach the editor')
  const strategy = doc.querySelector('.cwkb-faq-editor select')
  assert(strategy?.value === 'all', 'the answer strategy did not reach the editor')
})

check('the bulk bar appears when an entry is picked', async () => {
  await closeEditor()
  // The second row, which is not the entry the detail pane holds: what is
  // picked and what is open are two different things.
  await click('.cwkb-list-scroll .cwkb-check[aria-label="可以开发票吗？"]')
  assert(doc.querySelector('.cwkb-bulk') !== null, 'the bulk bar did not appear')
  assert(text().includes('已选 1 项'), 'the bulk bar does not count the selection')
})

check('the bulk actions live in a menu of their own', async () => {
  assert(doc.querySelector('.cwkb-faq-bulk-menu') === null, 'the bulk menu is open before it was asked for')
  await click('.cwkb-faq-bulk .cwkb-panel-button-icon')
  const menu = doc.querySelector('.cwkb-faq-bulk-menu')
  assert(menu !== null, 'the bulk menu did not open')
  const actions = [...menu.querySelectorAll('.cwkb-menu-item')].map(item => item.textContent)
  assert(actions.includes('启用') && actions.includes('停用'), 'the state actions are missing')
  assert(actions.includes('设为推荐') && actions.includes('取消推荐'), 'the recommendation actions are missing')
  assert(actions.includes('打标签'), 'the tag action is missing')
  assert(actions.includes('删除'), 'the delete action is missing')
})

check('the bulk delete asks before it removes', async () => {
  await click('.cwkb-faq-bulk-menu .cwkb-menu-item', '删除')
  assert(doc.querySelector('.cwkb-modal') !== null, 'the delete did not ask')
  // It names the entry that was picked, not the one the detail pane holds.
  assert(text().includes('确定删除「可以开发票吗？」'), 'the confirmation does not name what it removes')
})

check('a search that matched nothing says so and offers the way back', async () => {
  await click('.cwkb-modal-close')
  await type('.cwkb-panel-header .cwkb-panel-search', '没有这个条目')
  assert(text().includes('没有符合筛选条件的问答条目'), 'the empty state does not say it is a filter')
  assert(text().includes('清空筛选'), 'the empty state does not offer to clear the filter')
  assert(doc.querySelector('.cwkb-active-filters') !== null, 'the filter that is in force is not shown')
})

check('the retrieval asks the FAQ search with the two knobs', async () => {
  await closeEditor()
  await click('.cwkb-tab', '问答检索')
  // The threshold is a number with its range in the hint, the count is a
  // segmented control of three sizes.
  const threshold = doc.querySelector('.cwkb-faq-search-controls input[type="number"]')
  assert(threshold !== null, 'the vector threshold is missing')
  const sizes = [...doc.querySelectorAll('.cwkb-faq-search-controls .cwkb-seg-item')].map(item => item.textContent)
  assert(sizes.join(',') === '5,10,20', 'the match count is not a choice of three sizes')
  await type('.cwkb-search-bar input', '几天发货')
  await click('.cwkb-search-bar .cwkb-panel-button-primary', '检索')
  const call = asked.filter(item => item.endpoint === 'faq-search').at(-1)
  assert(call !== undefined, 'the FAQ search was never called')
  assert(call.body.vectorThreshold === 0.3, 'the threshold did not travel')
  assert(call.body.matchCount === 10, 'the match count did not travel')
  assert(text().includes('共 2 条命中'), 'the hits are not shown')
})

check('a document base still opens on the documents', async () => {
  await click('.cwkb-crumb-root')
  await click('.cwkb-kb-card-open', '法律法规')
  const tabs = [...doc.querySelectorAll('.cwkb-tab')].map(tab => tab.textContent)
  assert(tabs.includes('文档'), 'the document tab is gone from a document base')
  assert(!tabs.includes('问答'), 'the FAQ tab leaked into a document base')
})

function assert(condition, message) {
  if (!condition)
    throw new Error(message)
}

let failed = 0
for (const { name, run } of checks) {
  try {
    await run()
    console.log(`  ok   ${name}`)
  }
  catch (error) {
    failed += 1
    console.log(`  FAIL ${name}`)
    console.log(`       ${error?.message ?? error}`)
  }
}
console.log(`\n${checks.length - failed}/${checks.length} checks passed`)
if (failed > 0)
  process.exitCode = 1
