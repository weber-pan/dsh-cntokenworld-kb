/**
 * Render the real panel against the real host tokens, and screenshot it.
 *
 * The panel is mounted from `dist/web.js` with the same React the host uses,
 * inside jsdom, with the bridge endpoints answered from fixtures. The whole
 * document is then serialised — which carries the plugin's own injected
 * stylesheets along with it — and handed to a headless browser together with
 * the host's token layers. What comes out is the panel as it actually looks,
 * not an imitation of it.
 *
 *   node .preview/render.mjs                 every scenario, both themes
 *   node .preview/render.mjs docs grid       only those scenarios
 *   node .preview/render.mjs --theme dark    only the dark theme
 *   node .preview/render.mjs --list          print the scenario names
 */

import { JSDOM, VirtualConsole } from 'jsdom'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const cache = path.join(here, 'cache')
const outDir = path.join(here, 'out')
const require = createRequire(path.join(here, 'package.json'))

const React = require('react')

// react-dom decides whether it is in a browser when it is first loaded, and it
// reads `window.event` on every update, so the globals have to exist before the
// require and be re-pointed at each document the harness mounts.
const seed = new JSDOM('<!doctype html><html><body></body></html>')

/**
 * Point the module-scope globals at a document. Node exposes some of them as
 * getter-only properties, so they have to be redefined rather than assigned.
 * @param {object} window - the jsdom window to install.
 * @returns {void}
 */
function useDocument(window) {
  for (const [key, value] of [
    ['window', window],
    ['document', window.document],
    ['navigator', window.navigator],
  ])
    Object.defineProperty(globalThis, key, { value, writable: true, configurable: true })
}

useDocument(seed.window)

const { createRoot } = require('react-dom/client')
const act = React.act ?? require('react-dom/test-utils').act

const EDGE = '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
const WIDTH = 1180
const HEIGHT = 760

/* ------------------------------------------------------------------ *
 * Host tokens
 * ------------------------------------------------------------------ */

if (!existsSync(path.join(cache, 'dsw-light.css'))) {
  console.log('host tokens missing, extracting them from the app bundle')
  execFileSync(process.env.DSH_NODE_EXECUTABLE ?? 'node', [path.join(here, 'extract-tokens.cjs')], {
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
    stdio: 'inherit',
  })
}
const hostLight = readFileSync(path.join(cache, 'dsw-light.css'), 'utf8')
const hostDark = readFileSync(path.join(cache, 'dsw-dark.css'), 'utf8')

/* ------------------------------------------------------------------ *
 * Fixtures
 * ------------------------------------------------------------------ */

const kb = (id, name, description, knowledgeCount, capabilities, extra = {}) => ({
  id,
  name,
  description,
  chunkCount: knowledgeCount * 31,
  knowledgeCount,
  type: 'document',
  embeddingModelId: 'bge-m3',
  summaryModelId: 'qwen-plus',
  chunkingConfig: {},
  extractConfig: {},
  questionGenerationConfig: {},
  imageProcessingConfig: {},
  asrConfig: {},
  autoTagConfig: {},
  capabilities,
  createdAt: '2026-09-01T08:00:00Z',
  ...extra,
})

const BASES = [
  kb('kb-law', '法律法规', '国家与地方现行法规、实施细则与司法解释汇编，按发布机关与效力层级归档。', 238, { wiki: true, graph: true, keyword: true, vector: true }),
  kb('kb-prod', '2026 年度产品规划', '', 17, { wiki: true, vector: true }, { embeddingModelId: '' }),
  kb('kb-meet', '会议录音转写', '', 31, { keyword: true, vector: true }),
  kb('kb-contract', '供应商合同与报价', '近三年采购合同、报价单与补充协议，含付款节点与违约条款摘录。', 64, { wiki: true, graph: true, keyword: true, vector: true }),
  kb('kb-ops', '运维手册与故障复盘', '', 9, { keyword: true }),
  kb('kb-hr', '人力资源制度', '考勤、假期、绩效与晋升流程的现行版本。', 12, { wiki: true, keyword: true }),
]

/**
 * The settings of one knowledge base, in the shape the bridge hands them
 * over: the plugin's own camelCase draft, the two bindings, and the facts
 * that go with them.
 */
const KB_SETTINGS_VIEW = {
  id: 'kb-law',
  name: '法律法规',
  type: 'document',
  draft: {
    strategy: 'auto',
    chunkSize: 512,
    chunkOverlap: 0,
    separators: ['\n\n', '\n', '。', '；'],
    enableParentChild: true,
    parentChunkSize: 4096,
    childChunkSize: 384,
    parserEngineRules: [{ fileTypes: ['pdf', 'docx'], engine: 'markitdown', xlsxFirstRowAsHeader: null }],
    vectorEnabled: true,
    keywordEnabled: true,
    wikiEnabled: true,
    graphEnabled: true,
    autoGenerate: true,
    extractionGranularity: 'standard',
    wikiSynthesisModelId: '',
    questionModelId: '',
    autoTagModelId: '',
    profileModelId: '',
    embeddingModelId: 'bge-m3',
    summaryModelId: 'local-qa',
    storageBackendId: 'backend-1',
    vectorStoreId: 'store-1',
  },
  vectorStore: {
    id: 'store-1',
    name: '生产向量库',
    source: 'user',
    engineType: 'postgres',
    status: 'active',
  },
  storageBackend: { id: 'backend-1' },
  capabilities: { wiki: true, graph: true, faq: false, keyword: true, vector: true },
}

/**
 * The same knowledge base before either binding was made: the service holds no
 * vector store and no storage backend, so the storage group is where a person
 * picks them for the first time.
 */
const KB_SETTINGS_UNBOUND = {
  ...KB_SETTINGS_VIEW,
  draft: {
    ...KB_SETTINGS_VIEW.draft,
    storageBackendId: '',
    vectorStoreId: '',
  },
  vectorStore: { id: '', name: '', source: '', engineType: '', status: '' },
  storageBackend: { id: '' },
}

/**
 * The FAQ knowledge base.
 *
 * It is kept out of the list of the other bases on purpose: a FAQ base has
 * its own panel, and the folder list of the other scenarios should look the
 * way it always looked.
 */
const FAQ_BASE = kb('kb-faq', '客服问答库', '产品常见问题的标准问、相似问与对应答案。', 1, { faq: true, keyword: true, vector: true }, { type: 'faq', faqConfig: { index_mode: 'question_answer', question_index_mode: 'combined' } })

/**
 * The FAQ entries of the FAQ knowledge base.
 *
 * They carry the names the bridge hands over, camelCase and all: the bridge
 * reads the service row that the client already renamed, so a fixture written
 * in snake_case would quietly empty every field.
 */
const FAQ_ENTRIES = [
  {
    id: 101,
    standardQuestion: '订单多久发货？',
    similarQuestions: ['什么时候发货', '几天能寄出', '发货时间是多久'],
    negativeQuestions: ['订单取消'],
    answers: ['现货商品在付款后 48 小时内发出，预售商品以商品页标注的时间为准。'],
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
    similarQuestions: ['怎么开发票', '发票怎么申请'],
    negativeQuestions: [],
    answers: ['下单时填写抬头即可开具电子普通发票，电子专票请联系客服。'],
    answerStrategy: 'random',
    tagId: 7,
    tagName: '物流',
    isEnabled: true,
    isRecommended: false,
    updatedAt: '2026-11-26T15:40:00Z',
    createdAt: '2026-09-01T08:00:00Z',
    score: 0,
    matchType: 0,
    matchedQuestion: '',
  },
  {
    id: 103,
    standardQuestion: '支持货到付款吗？',
    similarQuestions: ['能付现金吗'],
    negativeQuestions: [],
    answers: ['部分地区支持货到付款，下单时在支付方式里选择。'],
    answerStrategy: 'all',
    tagId: 0,
    tagName: '',
    isEnabled: false,
    isRecommended: false,
    updatedAt: '2026-11-24T11:05:00Z',
    createdAt: '2026-09-01T08:00:00Z',
    score: 0,
    matchType: 0,
    matchedQuestion: '',
  },
  {
    id: 104,
    standardQuestion: '退货运费谁承担？',
    similarQuestions: ['退货要运费吗'],
    negativeQuestions: [],
    answers: ['七天无理由退货运费由买家承担，质量问题由卖家承担。'],
    answerStrategy: 'all',
    tagId: 9,
    tagName: '售后',
    isEnabled: true,
    isRecommended: false,
    updatedAt: '2026-11-23T18:22:00Z',
    createdAt: '2026-09-01T08:00:00Z',
    score: 0,
    matchType: 0,
    matchedQuestion: '',
  },
]

const doc = (id, title, fileType, fileSize, parseStatus, createdAt, extra = {}) => ({
  id,
  title,
  fileName: `${title}.${fileType}`,
  fileType,
  fileSize,
  parseStatus,
  summaryStatus: 'done',
  enableStatus: 'enabled',
  description: '',
  folderPath: '',
  filePath: '',
  source: 'upload',
  type: 'file',
  errorMessage: '',
  tags: [],
  profile: { gist: '', docType: '', topics: [], typicalQuestion: '' },
  createdAt,
  updatedAt: createdAt,
  ...extra,
})

const DOCUMENTS = [
  doc('d1', '中华人民共和国数据安全法（2021 修订）.pdf', 'pdf', 1_842_311, 'completed', '2026-11-28T09:12:00Z', {
    tags: [{ id: 't1', name: '法律', color: '#2f6fed' }],
    profile: { gist: '数据分类分级保护、重要数据目录与跨境传输合规要求。', docType: '法律', topics: ['数据安全', '跨境传输'], typicalQuestion: '重要数据出境需要哪些评估？' },
  }),
  doc('d2', '个人信息保护法实施条例.docx', 'docx', 512_884, 'completed', '2026-11-26T15:40:00Z', {
    filePath: 'resource://sample.docx',
    tags: [{ id: 't1', name: '法律', color: '#2f6fed' }, { id: 't2', name: '待复核', color: '#dd8629' }],
  }),
  doc('d3', '2026 年第一季度合规自查表.xlsx', 'xlsx', 288_120, 'completed', '2026-11-24T11:05:00Z'),
  doc('d4', '司法解释汇编（第三版）.pdf', 'pdf', 6_204_775, 'processing', '2026-11-23T18:22:00Z'),
  doc('d5', '数据出境安全评估申报材料模板.docx', 'docx', 96_400, 'failed', '2026-11-21T10:31:00Z', {
    errorMessage: '嵌入模型未配置，无法生成向量索引。',
  }),
  doc('d6', '内部合规培训讲稿.pptx', 'pptx', 3_110_900, 'completed', '2026-11-19T14:02:00Z'),
  doc('d7', '监管问询回复（2026-09）.md', 'md', 18_204, 'completed', '2026-11-15T09:44:00Z'),
  doc('d8', '跨境传输合同标准条款.pdf', 'pdf', 402_551, 'pending', '2026-11-12T16:18:00Z'),
]

const WIKI_PAGES = [
  { slug: 'data-classification', title: '数据分类分级', pageType: 'concept', updatedAt: '2026-11-28T09:12:00Z', summary: '按敏感程度与影响范围把数据分成核心、重要、一般三级。' },
  { slug: 'cross-border-transfer', title: '跨境传输合规路径', pageType: 'summary', updatedAt: '2026-11-26T15:40:00Z', summary: '安全评估、标准合同与认证三条路径的适用条件对比。' },
  { slug: 'personal-information', title: '个人信息处理者义务', pageType: 'entity', updatedAt: '2026-11-24T11:05:00Z', summary: '告知同意、最小必要、单独同意与影响评估。' },
  { slug: 'important-data-catalog', title: '重要数据目录', pageType: 'index', updatedAt: '2026-11-23T18:22:00Z', summary: '行业主管部门确定的重要数据范围与备案要求。' },
  { slug: 'penalty-cases', title: '2024—2026 处罚案例', pageType: 'other', updatedAt: '2026-11-21T10:31:00Z', summary: '近三年数据安全与个人信息保护领域的主要处罚案例。' },
]

const WIKI_PAGE = {
  slug: 'data-classification',
  title: '数据分类分级',
  pageType: 'concept',
  updatedAt: '2026-11-28T09:12:00Z',
  content: [
    '## 分类分级的依据',
    '',
    '《数据安全法》第二十一条要求国家建立数据分类分级保护制度，对关系国家安全、',
    '国民经济命脉、重要民生、重大公共利益的数据实行更严格的管理。',
    '',
    '### 三个层级',
    '',
    '- **核心数据**：一旦泄露或被篡改可能直接危害国家安全的数据。',
    '- **重要数据**：一旦泄露可能危害公共利益或国家安全的数据，需备案并定期评估。',
    '- **一般数据**：其余数据，按常规内控要求管理。',
    '',
    '### 落地步骤',
    '',
    '1. 梳理数据资产清单，标注来源、用途与存储位置。',
    '2. 按行业主管部门发布的重要数据目录判定级别。',
    '3. 为每一级配置访问控制、加密与审计策略。',
    '4. 每年至少复核一次，变更时即时更新。',
    '',
    '> 分级结果应写入数据资产台账，并与权限系统联动，避免出现「定了级但没管控」。',
  ].join('\n'),
  links: ['cross-border-transfer', 'important-data-catalog'],
}

/**
 * The chunks of the opened document, as the panel reads them.
 *
 * A chunk carries its place, its revision and its state, so the list can
 * show at a glance which passage was edited and which one was switched off.
 */
const CHUNKS = [
  {
    id: 'c1',
    index: 0,
    type: 'text',
    content: '第二十一条　国家建立数据分类分级保护制度。根据数据在经济社会发展中的重要程度，以及一旦遭到篡改、破坏、泄露或者非法获取、非法利用，对国家安全、公共利益或者个人、组织合法权益造成的危害程度，对数据实行分类分级保护。',
    revision: 3,
    isEnabled: true,
    indexStatus: 'ready',
    questions: [
      { id: 'q1', question: '数据分类分级保护制度依据什么划分？', revision: 3 },
      { id: 'q2', question: '哪些数据会被纳入重要数据目录？', revision: 3 },
    ],
  },
  {
    id: 'c2',
    index: 1,
    type: 'text',
    content: '第二十七条　开展数据处理活动应当依照法律、法规的规定，建立健全全流程数据安全管理制度，明确数据处理者及相关方的责任与义务，对数据处理活动进行年度风险评估。',
    revision: 1,
    isEnabled: true,
    indexStatus: 'ready',
    questions: [],
  },
  {
    id: 'c3',
    index: 2,
    type: 'image_ocr',
    content: '附件一　重要数据目录（节选）：能源、电信、交通、医疗健康、公共服务领域的重要数据目录由各行业主管部门确定。',
    revision: 0,
    isEnabled: false,
    indexStatus: 'ready',
    questions: [],
  },
]

/** The revisions of the first chunk, newest last. */
const CHUNK_REVISIONS = [
  {
    id: 'rev-2',
    revision: 2,
    content: '第二十一条　国家建立数据分类分级保护制度，对数据实行分类分级保护。（2025 年修订前的表述）',
    isEnabled: true,
    editorId: 'admin',
    editSource: 'manual',
    editedAt: '2026-11-28T09:12:00Z',
  },
  {
    id: 'rev-1',
    revision: 1,
    content: '第二十一条　国家建立数据分类分级保护制度。（首次解析写入）',
    isEnabled: true,
    editorId: 'parser',
    editSource: 'parse',
    editedAt: '2026-11-26T15:40:00Z',
  },
]

const WIKI_GRAPH = {
  nodes: [
    { slug: 'data-classification', title: '数据分类分级', page_type: 'concept', weight: 9 },
    { slug: 'cross-border-transfer', title: '跨境传输合规路径', page_type: 'summary', weight: 7 },
    { slug: 'personal-information', title: '个人信息处理者义务', page_type: 'entity', weight: 8 },
    { slug: 'important-data-catalog', title: '重要数据目录', page_type: 'index', weight: 6 },
    { slug: 'penalty-cases', title: '2024—2026 处罚案例', page_type: 'other', weight: 5 },
    { slug: 'security-assessment', title: '安全评估', page_type: 'concept', weight: 4 },
    { slug: 'standard-contract', title: '标准合同', page_type: 'entity', weight: 4 },
    { slug: 'data-security-law', title: '数据安全法', page_type: 'summary', weight: 10 },
    { slug: 'pipl', title: '个人信息保护法', page_type: 'summary', weight: 9 },
  ],
  edges: [
    { source: 'data-security-law', target: 'data-classification', weight: 3 },
    { source: 'data-security-law', target: 'important-data-catalog', weight: 2 },
    { source: 'data-classification', target: 'important-data-catalog', weight: 3 },
    { source: 'data-classification', target: 'cross-border-transfer', weight: 2 },
    { source: 'cross-border-transfer', target: 'security-assessment', weight: 3 },
    { source: 'cross-border-transfer', target: 'standard-contract', weight: 2 },
    { source: 'pipl', target: 'personal-information', weight: 3 },
    { source: 'personal-information', target: 'cross-border-transfer', weight: 2 },
    { source: 'penalty-cases', target: 'personal-information', weight: 1 },
    { source: 'penalty-cases', target: 'data-classification', weight: 1 },
  ],
}

const GALLERY = Array.from({ length: 12 }, (_, index) => ({
  id: `img${index}`,
  title: `附图 ${index + 1}`,
  url: `https://example.invalid/${index + 1}.png`,
  width: 1200,
  height: 800,
  documentId: DOCUMENTS[index % DOCUMENTS.length].id,
}))

/**
 * The rows the retrieval tab shows.
 *
 * They carry the names the bridge hands over, camelCase and all: the bridge
 * reads the service row that the client already renamed, so a fixture written
 * in snake_case would quietly empty every field.
 */
const HITS = [
  { id: 'h1', knowledgeId: 'd1', chunkIndex: 0, title: '中华人民共和国数据安全法（2021 修订）.pdf', fileName: '中华人民共和国数据安全法（2021 修订）.pdf', score: 0.93, matchType: 0, content: '第二十一条　国家建立数据分类分级保护制度。根据数据在经济社会发展中的重要程度，以及一旦遭到篡改、破坏、泄露或者非法获取、非法利用，对国家安全、公共利益或者个人、组织合法权益造成的危害程度，对数据实行分类分级保护。' },
  { id: 'h2', knowledgeId: 'd2', chunkIndex: 3, title: '个人信息保护法实施条例.docx', fileName: '个人信息保护法实施条例.docx', score: 0.87, matchType: 1, content: '处理者向境外提供个人信息的，应当按照规定进行安全评估、订立标准合同或者通过认证，并在出境前完成相应的合规义务。' },
  { id: 'h3', knowledgeId: 'd5', chunkIndex: 1, title: '数据出境安全评估申报材料模板.docx', fileName: '数据出境安全评估申报材料模板.docx', score: 0.79, matchType: 0, content: '申报材料应当包括数据处理者基本情况、出境数据规模与类型、出境目的与方式、境外接收方情况以及安全保障措施。' },
  { id: 'h4', knowledgeId: 'd7', chunkIndex: 0, title: '监管问询回复（2026-09）.md', fileName: '监管问询回复（2026-09）.md', score: 0.71, matchType: 1, content: '问：重要数据目录是否已按行业要求完成备案？答：已完成，备案编号见附件三。' },
]

/** Endpoints that answer with bytes rather than the JSON envelope. */
const BINARY = new Map([
  ['file', { file: '.preview/cache/sample.docx', contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }],
])

const ROUTES = {
  'knowledge-bases': () => ({ knowledgeBases: BASES }),
  account: () => ({
    account: {
      tenantName: 'weber 的工作区',
      userName: 'weber',
      storageQuota: 1_073_741_824,
      storageUsed: 8_683_624,
    },
  }),
  documents: () => ({ documents: DOCUMENTS, total: DOCUMENTS.length, page: 1, pageSize: 100 }),
  document: body => ({
    document: {
      ...(DOCUMENTS.find(item => item.id === body?.knowledgeId) ?? DOCUMENTS[0]),
      description: '《数据安全法》确立数据分类分级保护制度，明确重要数据目录、风险评估与跨境传输合规要求，并对危害国家安全、公共利益的数据实行更严格管理。',
    },
    // The bridge hands the segments next to the document, not inside it.
    chunks: [
      { id: 'c1', index: 0, type: 'text', content: '第二十一条　国家建立数据分类分级保护制度。根据数据在经济社会发展中的重要程度，以及一旦遭到篡改、破坏、泄露或者非法获取、非法利用，对国家安全、公共利益或者个人、组织合法权益造成的危害程度，对数据实行分类分级保护。' },
      { id: 'c2', index: 1, type: 'text', content: '第二十七条　开展数据处理活动应当依照法律、法规的规定，建立健全全流程数据安全管理制度，明确数据处理者及相关方的责任与义务，对数据处理活动进行年度风险评估。' },
      { id: 'c3', index: 2, type: 'text', content: '第三十一条　关键信息基础设施的运营者在中华人民共和国境内运营中收集和产生的重要数据的出境安全管理，适用《中华人民共和国网络安全法》的规定；其他数据处理者在中华人民共和国境内收集和产生的重要数据的出境安全管理，适用国家网信部门会同国务院有关部门制定的办法。' },
    ],
    chunkTotal: 3,
  }),
  tags: body => (body?.knowledgeBaseId === 'kb-faq'
    ? {
        tags: [
          { id: 't7', seqId: 7, name: '物流', color: '#2f6fed', knowledgeCount: 18 },
          { id: 't9', seqId: 9, name: '售后', color: '#1f9d63', knowledgeCount: 26 },
        ],
        total: 2,
      }
    : { tags: [{ id: 't1', name: '法律', color: '#2f6fed', knowledgeCount: 12 }, { id: 't2', name: '待复核', color: '#dd8629', knowledgeCount: 3 }], total: 2 }),
  'documents-tags': () => ({ ok: true }),
  // The chunks of a document: the list the panel opens, the chunk itself and
  // the questions it carries.
  chunks: () => ({
    chunks: CHUNKS,
    total: CHUNKS.length,
    page: 1,
    pageSize: 50,
  }),
  'chunk-detail': body => ({ chunk: CHUNKS.find(item => item.id === body?.chunkId) ?? CHUNKS[0] }),
  'chunk-update': body => ({ chunk: { ...(CHUNKS.find(item => item.id === body?.chunkId) ?? CHUNKS[0]), content: body?.content, isEnabled: body?.isEnabled, revision: 4 } }),
  'chunk-delete': () => ({ deleted: true }),
  'chunk-revisions': () => ({ revisions: CHUNK_REVISIONS }),
  'chunk-revert': body => ({ chunk: { ...CHUNKS[0], content: CHUNK_REVISIONS.find(item => item.revision === body?.revision)?.content ?? CHUNKS[0].content, revision: 5 } }),
  'chunk-question-save': body => ({ question: { id: 'q-new', question: body?.question ?? '', revision: 4 } }),
  'chunk-question-delete': () => ({ deleted: true }),
  'chunk-questions-regenerate': () => ({ questions: [{ id: 'q-2', question: '数据分类分级保护制度覆盖哪些数据？', revision: 4 }] }),
  folders: () => ({ folders: [] }),
  models: () => ({
    models: [
      { id: 'bge-m3', slug: 'bge-m3', name: 'bge-m3', displayName: 'BAAI/bge-m3', type: 'embedding' },
      { id: 'local-qa', slug: 'local-qa', name: 'Auto-LocalModel', displayName: '本地大模型', type: 'knowledgeqa' },
    ],
  }),
  'knowledge-base-settings': () => ({ base: KB_SETTINGS_VIEW }),
  'knowledge-base-settings-save': () => ({ base: KB_SETTINGS_VIEW, changed: ['chunkSize'] }),
  'vector-stores': () => ({
    vectorStores: [
      { id: 'store-1', name: '生产向量库', engineType: 'postgres', source: 'user', status: 'active', readonly: false },
      { id: '__env_postgres__', name: 'postgres (env)', engineType: 'postgres', source: 'env', status: 'active', readonly: true },
    ],
  }),
  'storage-backends': () => ({
    storageBackends: [
      { id: 'backend-1', name: '对象存储', provider: 'minio', source: 'user', status: 'active' },
    ],
  }),
  'wiki-pages': () => ({ pages: WIKI_PAGES, total: WIKI_PAGES.length, page: 1, pageSize: 50 }),
  'wiki-search': () => ({ pages: WIKI_PAGES.slice(0, 2), total: 2, page: 1, pageSize: 50 }),
  'wiki-stats': () => ({ stats: { pages: WIKI_PAGES.length, concepts: 3, entities: 2, summaries: 2, links: 10 } }),
  'wiki-index': () => ({ pages: WIKI_PAGES }),
  'wiki-page': () => ({ page: WIKI_PAGE }),
  'wiki-graph': () => WIKI_GRAPH,
  'graph-search': () => ({ nodes: WIKI_GRAPH.nodes.slice(0, 3) }),
  gallery: () => ({ images: GALLERY, total: GALLERY.length, page: 1, pageSize: 60 }),
  'hybrid-search': () => ({ hits: HITS, total: HITS.length }),
  'faq-entries': body => {
    // The fixture honours the keyword, so a scenario can show the list as it
    // looks after a search that matched nothing.
    const keyword = String(body?.keyword ?? '').trim()
    const rows = keyword === ''
      ? FAQ_ENTRIES
      : FAQ_ENTRIES.filter(entry => entry.standardQuestion.includes(keyword))
    return {
      entries: rows,
      total: rows.length,
      page: body?.page ?? 1,
      pageSize: 20,
    }
  },
  'faq-entry': body => ({ entry: FAQ_ENTRIES.find(item => item.id === body?.entryId) ?? FAQ_ENTRIES[0] }),
  'faq-search': () => ({
    entries: [
      { ...FAQ_ENTRIES[0], score: 0.86, matchedQuestion: '几天能寄出' },
      { ...FAQ_ENTRIES[1], score: 0.61, matchedQuestion: '怎么开发票' },
    ],
  }),
  'faq-import-progress': () => ({
    progress: {
      taskId: 'task-1',
      status: 'completed',
      progress: 100,
      total: 4,
      processed: 4,
      successCount: 3,
      failedCount: 1,
      failedEntries: [{ index: 2, reason: '与已有条目重复：订单多久发货？', standardQuestion: '订单几天发货' }],
    },
  }),
  'asr-status': () => ({ enabled: false }),
  'session-scope': () => ({ scope: null }),
  'meeting-state': () => ({ session: null }),
}

/** Endpoints that should fail, so the unreachable state can be photographed. */
/** One bound translator per namespace, so `t` keeps its identity across renders. */
const bound = new Map()

const FAILING = new Set()
/** Endpoints the service answers with "this feature is off for this knowledge base". */
const DISABLED = new Map()

/**
 * Answer the bridge with what the live service answered.
 *
 * The fixtures above are written by hand, so they show what the author
 * imagined: tidy names, tidy counts, no awkward length. The live capture
 * holds what the service really returns, long file names included, and the
 * panel has to look right with that. `node .preview/capture-live.mjs` writes
 * the file; `--live` makes the harness use it.
 * @returns {void}
 */
function applyLiveFixtures() {
  if (!process.argv.includes('--live'))
    return
  const file = path.join(here, 'live-fixtures.json')
  if (!existsSync(file))
    throw new Error('run node .preview/capture-live.mjs first')
  const live = JSON.parse(readFileSync(file, 'utf8'))
  const byBase = (table, fallback) => body => table[body?.knowledgeBaseId] ?? fallback
  ROUTES['knowledge-bases'] = () => ({ knowledgeBases: live.knowledgeBases })
  ROUTES.account = () => live.account
  ROUTES.models = () => live.models
  ROUTES['session-scope'] = () => live.sessionScope
  ROUTES.documents = byBase(live.documents, { documents: [], total: 0, page: 1, pageSize: 100 })
  ROUTES.document = body => live.documentsById[body?.knowledgeId] ?? { document: null, chunks: [], chunkTotal: 0 }
  ROUTES.tags = byBase(live.tags, { tags: [], total: 0 })
  ROUTES.folders = byBase(live.folders, { folders: [] })
  ROUTES.gallery = byBase(live.gallery, { images: [], total: 0, page: 1, pageSize: 60 })
  ROUTES['hybrid-search'] = () => ({ hits: live.hits, total: (live.hits ?? []).length })
  console.log(`live fixtures: ${live.knowledgeBases.length} bases, ${(live.hits ?? []).length} hits`)
}

applyLiveFixtures()

/* ------------------------------------------------------------------ *
 * The page
 * ------------------------------------------------------------------ */

function mount(slot = { name: 'main' }) {
  // Errors thrown inside an event handler never reach the console otherwise,
  // and a handler that silently does nothing looks exactly like a slow load.
  const dom = new JSDOM('<!doctype html><html lang="zh-CN"><head></head><body><div id="root"></div></body></html>', {
    url: 'http://127.0.0.1:49414/',
    pretendToBeVisual: true,
    runScripts: 'outside-only',
    virtualConsole: new VirtualConsole(),
  })
  dom.virtualConsole.on('jsdomError', error => console.log('jsdomError:', error.message))
  const { window } = dom

  // Point react-dom at this document for the duration of the mount.
  useDocument(window)

  // jsdom has no layout engine, so everything that needs one has to be told
  // that the answer is "nothing to report" rather than left to throw.
  window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }
  window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return [] } }
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })
  window.URL.createObjectURL = () => 'blob:preview'
  window.URL.revokeObjectURL = () => {}
  window.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: () => () => {}, set: () => true })
  window.requestAnimationFrame = callback => window.setTimeout(() => callback(Date.now()), 0)
  window.cancelAnimationFrame = handle => window.clearTimeout(handle)
  if (!window.crypto?.randomUUID)
    window.crypto = { ...window.crypto, randomUUID: () => `id-${Math.random().toString(36).slice(2)}` }

  // jsdom ships no fetch stack, so the bridge answers come from Node's.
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

  window.fetch = async (input, init) => {
    const url = new URL(String(input), window.document.baseURI)
    const endpoint = url.pathname.split('/').pop()
    let body = null
    try {
      body = typeof init?.body === 'string' ? JSON.parse(init.body) : null
    }
    catch {
      // Not every call carries JSON; the routes that need it will say so.
    }
    if (BINARY.has(endpoint)) {
      const entry = BINARY.get(endpoint)
      const bytes = readFileSync(path.join(root, entry.file))
      // jsdom's FileReader only reads jsdom's Blob, and Node's Response.blob()
      // hands back a Node one — which is what made docx-preview fail here while
      // it works in the browser. Hand the bytes over in the realm the document
      // lives in instead.
      return {
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': entry.contentType }),
        blob: async () => new window.Blob([bytes], { type: entry.contentType }),
        text: async () => String(bytes),
        json: async () => JSON.parse(String(bytes)),
      }
    }
    if (DISABLED.has(endpoint)) {
      return new Response(JSON.stringify({ ok: false, error: DISABLED.get(endpoint) }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      })
    }
    if (FAILING.has(endpoint)) {
      return new Response(JSON.stringify({ ok: false, error: `GET /${endpoint} failed: fetch failed` }), {
        status: 502,
        headers: { 'content-type': 'application/json' },
      })
    }
    const route = ROUTES[endpoint]
    if (!route) {
      return new Response(JSON.stringify({ ok: false, error: `no fixture for ${endpoint}` }), {
        status: 404,
        headers: { 'content-type': 'application/json' },
      })
    }
    return new Response(JSON.stringify({ ok: true, value: route(body) }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }

  // The bundle registers itself through the host's module loader.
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
  const locale = 'zh'
  const ctx = {
    slots: {
      inject: (_name, register) => { register(); return () => {} },
      register: (definition, render) => { slots.push({ definition, render }); return () => {} },
    },
    locale: {
      // The plugin hands its own dictionary over on registration, so the
      // harness can answer `t()` with the real copy instead of an empty
      // string — without it every label renders as a blank box.
      register: (namespace, dictionary) => { dictionaries[namespace] = dictionary; return () => {} },
      // The same function per namespace: a fresh closure on every call would
      // make `t` a new dependency on every render, and the effects that list it
      // (the docx preview among them) would tear their own output down again.
      bind: namespace => (bound.get(namespace) ?? bound.set(namespace, (key, params) => {
        const table = dictionaries[namespace] ?? {}
        const value = table[locale]?.[key] ?? table.zh?.[key] ?? table.en?.[key] ?? key
        if (typeof value !== 'string')
          return String(value)
        return params === undefined
          ? value
          : value.replace(/\{(\w+)\}/g, (whole, name) => (name in params ? String(params[name]) : whole))
      }).get(namespace)),
      subscribe: () => () => {},
    },
    effect: (fn) => { fn(); return () => {} },
    configForms: {
      get: () => ({
        getSnapshot: () => ({ value: { baseUrl: 'http://122.228.13.80:10001', apiKey: '' }, revision: 1 }),
        subscribe: () => () => {},
        mutate: async () => {},
      }),
      describe: () => ({ getSnapshot: () => ({ view: { namespaces: [{ ns: 'dsh-cntokenworld-kb', secrets: [] }] } }) }),
    },
  }
  module.apply(ctx)

  const wanted = slots.find(entry => entry.definition.name === slot.name
    && (!slot.idSuffix || String(entry.definition.id ?? '').endsWith(slot.idSuffix)))
  if (!wanted)
    throw new Error(`the plugin did not register ${slot.name}${slot.idSuffix ? ` (${slot.idSuffix})` : ''}`)
  return { dom, window, render: props => wanted.render(props ?? {}) }
}

/* ------------------------------------------------------------------ *
 * Serialisation
 * ------------------------------------------------------------------ */

/**
 * React drives controlled inputs through the DOM *property*, so `outerHTML`
 * still carries whatever attribute the element was mounted with and a browser
 * re-parsing the snapshot would show every checkbox as it was at first paint.
 * Copy the live state onto the attributes before serialising.
 */
function syncFormState(window) {
  for (const input of window.document.querySelectorAll('input')) {
    if (input.type === 'checkbox' || input.type === 'radio') {
      if (input.checked)
        input.setAttribute('checked', '')
      else
        input.removeAttribute('checked')
      if (input.indeterminate)
        input.setAttribute('data-indeterminate', 'true')
      else
        input.removeAttribute('data-indeterminate')
    }
    if (input.type !== 'checkbox' && input.type !== 'radio')
      input.setAttribute('value', input.value)
  }
  for (const option of window.document.querySelectorAll('option')) {
    if (option.selected)
      option.setAttribute('selected', '')
    else
      option.removeAttribute('selected')
  }
  for (const area of window.document.querySelectorAll('textarea'))
    area.textContent = area.value
}

function page(dom, theme) {
  const dark = theme === 'dark'
  syncFormState(dom.window)
  const html = dom.window.document.documentElement.outerHTML
  const head = [
    '<meta charset="utf-8">',
    `<style>${hostLight}</style>`,
    dark ? `<style>${hostDark}</style>` : '',
    `<style>
      html, body { margin: 0; padding: 0; height: 100%; }
      body { background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary);
             font-family: "Inter", "Geist", -apple-system, BlinkMacSystemFont, "PingFang SC",
                          "Hiragino Sans GB", "Microsoft YaHei", sans-serif; }
      #root { width: ${WIDTH}px; height: ${HEIGHT}px; }
    </style>`,
  ].join('\n')
  // The host's dark layer is scoped to body[data-ds-dark-theme], so the
  // attribute has to be on the element or the overrides never match.
  const body = dark
    ? html.replace('<body', '<body data-ds-dark-theme="true"')
    : html
  return `<!doctype html>\n${body.replace('<head>', `<head>${head}`)}`
}

function shoot(html, file) {
  const htmlFile = file.replace(/\.png$/, '.html')
  writeFileSync(htmlFile, html)
  // The budget lets the page's own animations run to their end before the
  // capture, so a state that arrives with a 200ms fade is not photographed
  // halfway through it.
  execFileSync(EDGE, [
    '--headless',
    '--disable-gpu',
    '--hide-scrollbars',
    '--virtual-time-budget=2000',
    '--force-device-scale-factor=2',
    `--window-size=${WIDTH},${HEIGHT}`,
    `--screenshot=${file}`,
    `file://${htmlFile}`,
  ], { stdio: 'ignore' })
  return file
}

/* ------------------------------------------------------------------ *
 * Scenarios
 * ------------------------------------------------------------------ */

const settle = async (window, times = 6) => {
  for (let index = 0; index < times; index += 1)
    await act(async () => { await new Promise(resolve => window.setTimeout(resolve, 10)) })
}

const click = async (window, selector, text) => {
  const nodes = [...window.document.querySelectorAll(selector)]
  const node = text === undefined
    ? nodes[0]
    : nodes.find(candidate => candidate.textContent.includes(text))
  if (!node)
    throw new Error(`no ${selector}${text ? ` containing ${text}` : ''} to click`)
  await act(async () => { node.click() })
  await settle(window, 3)
}

/** Type into a field the way a person does, so React sees the change. */
const type = async (window, selector, value) => {
  const node = window.document.querySelector(selector)
  if (!node)
    throw new Error(`no ${selector} to type into`)
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
    setter.call(node, value)
    node.dispatchEvent(new window.Event('input', { bubbles: true }))
  })
  await settle(window, 4)
}

/** The routes as they ship, so each scenario starts from the same fixtures. */
const BASE_ROUTES = { ...ROUTES }

/** The rules docx-preview writes into its style container, plus the inline page size. */
const DOCX_DEFAULT_CSS = `
.docx-wrapper{background:gray;padding:30px;padding-bottom:0px;display:flex;flex-flow:column;align-items:center;}
.docx-wrapper>section.docx{background:white;box-shadow:0 0 10px rgba(0,0,0,0.5);margin-bottom:30px;}
section.docx{box-sizing:border-box;display:flex;flex-flow:column nowrap;position:relative;overflow:hidden;}
`

const SCENARIOS = {
  docxDom: async (app) => {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '法律法规')
    await click(app.window, '.cwkb-row-open', '个人信息保护法实施条例')
    await settle(app.window, 6)
    const doc = app.window.document
    const body = doc.querySelector('.cwkb-preview-docx-body')
    const styles = doc.querySelector('.cwkb-preview-docx-styles')
    if (!body || !styles)
      throw new Error('the docx preview container never rendered')
    const sheet = doc.createElement('style')
    sheet.textContent = DOCX_DEFAULT_CSS
    styles.appendChild(sheet)
    const wrapper = doc.createElement('div')
    wrapper.className = 'docx-wrapper'
    for (const page of [1, 2]) {
      const section = doc.createElement('section')
      section.className = 'docx'
      section.style.width = '794px'
      section.style.minHeight = '560px'
      section.innerHTML = `
        <p style="margin:24px 48px;font-size:20px;font-weight:600">个人信息保护法实施条例</p>
        <p style="margin:12px 48px;font-size:14px;line-height:1.9">第 ${page} 页　为了落实《中华人民共和国个人信息保护法》，制定本条例。</p>
        <p style="margin:12px 48px;font-size:14px;line-height:1.9">处理个人信息应当具有明确、合理的目的，并应当与处理目的直接相关，采取对个人权益影响最小的方式。</p>`
      wrapper.appendChild(section)
    }
    body.appendChild(wrapper)
    await settle(app.window, 4)
  },
  /** The folder list, which is what the panel opens on. */
  async grid(app) {
    await settle(app.window)
  },
  /**
   * A FAQ knowledge base: the entries of the base and the detail of the
   * one that is open.
   */
  async faq(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '客服问答库')
    await settle(app.window, 6)
    await click(app.window, '.cwkb-row-open')
    await settle(app.window, 6)
  },
  /** The same FAQ base with the editor of an entry open. */
  async faqEdit(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '客服问答库')
    await settle(app.window, 6)
    await click(app.window, '.cwkb-row-open')
    await settle(app.window, 6)
    await click(app.window, '.cwkb-detail-actions .cwkb-panel-button')
    await settle(app.window, 6)
  },
  /** The retrieval of a FAQ base, with the hits it answered with. */
  async faqSearch(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '客服问答库')
    await settle(app.window, 6)
    await click(app.window, '.cwkb-tab', '问答检索')
    await settle(app.window, 4)
    await type(app.window, '.cwkb-search-bar .cwkb-panel-search', '几天发货')
    await click(app.window, '.cwkb-search-bar .cwkb-panel-button-primary')
    await settle(app.window, 6)
  },
  /** The FAQ base with the entries picked for a bulk action. */
  async faqBulk(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '客服问答库')
    await settle(app.window, 6)
    await click(app.window, '.cwkb-list-scroll .cwkb-check')
    await settle(app.window, 4)
  },
  /** The FAQ base with the menu of the bulk actions open. */
  async faqBulkMenu(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '客服问答库')
    await settle(app.window, 6)
    await click(app.window, '.cwkb-list-scroll .cwkb-check')
    await settle(app.window, 4)
    await click(app.window, '.cwkb-faq-bulk .cwkb-panel-button-icon')
    await settle(app.window, 4)
  },
  /** The FAQ base after a search that matched nothing. */
  async faqEmpty(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '客服问答库')
    await settle(app.window, 6)
    await type(app.window, '.cwkb-panel-header .cwkb-panel-search', '没有这个条目')
    await settle(app.window, 6)
  },
  /** A knowledge base with its documents, and one document opened. */
  async docs(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '法律法规')
    await click(app.window, '.cwkb-row-open')
  },
  /**
   * The knowledge base settings panel, opened from the card of a knowledge
   * base. The panel is a surface of its own: it is reached without opening
   * the base and without the upload dialog.
   */
  async kbSettings(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-tools .cwkb-row-more')
    await settle(app.window, 4)
    const panel = app.window.document.querySelector('.cwkb-kbset')
    if (!panel)
      throw new Error('the settings panel never rendered')
  },
  /**
   * The lower half of the settings panel: the models, the pipelines, the two
   * bindings and the facts behind them. The parsing group is hidden so the
   * rest fits into one screen.
   */
  async kbSettingsRest(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-tools .cwkb-row-more')
    await settle(app.window, 4)
    const doc = app.window.document
    const panel = doc.querySelector('.cwkb-kbset')
    if (!panel)
      throw new Error('the settings panel never rendered')
    for (const group of [...panel.querySelectorAll('.cwkb-kbset-group')].slice(0, 2))
      group.style.display = 'none'
    await settle(app.window, 2)
  },
  /**
   * The storage group of a knowledge base that has neither binding yet: the
   * picker is where a person makes the first binding, and the vector store
   * stays a read-only fact either way.
   */
  async kbSettingsUnbound(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-tools .cwkb-row-more')
    await settle(app.window, 4)
    const doc = app.window.document
    const panel = doc.querySelector('.cwkb-kbset')
    if (!panel)
      throw new Error('the settings panel never rendered')
    const storage = [...panel.querySelectorAll('.cwkb-kbset-group')]
      .find(group => group.textContent.includes('存储与向量库'))
    if (!storage)
      throw new Error('the storage group never rendered')
    for (const group of panel.querySelectorAll('.cwkb-kbset-group'))
      if (group !== storage)
        group.style.display = 'none'
    if (!storage.querySelector('select'))
      throw new Error('an unbound storage backend offers no picker')
    await settle(app.window, 2)
  },
  /** The chunks of the opened document: where a wrong passage is fixed. */
  async chunks(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '法律法规')
    await click(app.window, '.cwkb-row-open', '个人信息保护法实施条例')
    await settle(app.window, 6)
    await click(app.window, '.cwkb-detail-tabs .cwkb-tab', '分块')
    await settle(app.window, 6)
  },
  /** The workspace of one chunk: its body and the questions it carries. */
  async chunkEditor(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '法律法规')
    await click(app.window, '.cwkb-row-open', '个人信息保护法实施条例')
    await settle(app.window, 6)
    await click(app.window, '.cwkb-detail-tabs .cwkb-tab', '分块')
    await settle(app.window, 6)
    await click(app.window, '.cwkb-chunk-card')
    await settle(app.window, 6)
  },
  /** The questions of one chunk: the other ways of asking for it. */
  async chunkQuestions(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '法律法规')
    await click(app.window, '.cwkb-row-open', '个人信息保护法实施条例')
    await settle(app.window, 6)
    await click(app.window, '.cwkb-detail-tabs .cwkb-tab', '分块')
    await settle(app.window, 6)
    await click(app.window, '.cwkb-chunk-card')
    await settle(app.window, 6)
    await click(app.window, '.cwkb-chunk-tabs .cwkb-tab', '预置问题')
    await settle(app.window, 4)
  },
  /** The history of one chunk: what it said before. */
  async chunkHistory(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '法律法规')
    await click(app.window, '.cwkb-row-open', '个人信息保护法实施条例')
    await settle(app.window, 6)
    await click(app.window, '.cwkb-detail-tabs .cwkb-tab', '分块')
    await settle(app.window, 6)
    await click(app.window, '.cwkb-chunk-card')
    await settle(app.window, 6)
    await click(app.window, '.cwkb-chunk-tabs .cwkb-tab', '历史版本')
    await settle(app.window, 6)
  },
  /** The same list with the .docx open, which the browser renders itself. */
  async docx(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '法律法规')
    await click(app.window, '.cwkb-row-open', '个人信息保护法实施条例')
    // docx-preview unpacks the archive and lays the pages out across several
    // turns, so this one needs real time rather than a few microtask flushes.
    for (let round = 0; round < 12; round += 1) {
      await settle(app.window, 4)
      await act(async () => { await new Promise(resolve => app.window.setTimeout(resolve, 60)) })
      if (app.window.document.querySelector('.cwkb-preview-docx-body .docx-wrapper'))
        break
    }
  },
  /** The knowledge base picker under the composer, opened. */
  async scope(app) {    await settle(app.window)
    await click(app.window, '.cwkb-scope-trigger')
    await settle(app.window, 4)
  },
  /**
   * The same picker with the trigger near the bottom of the window, which is
   * where the composer puts it: the popup has to open upward to stay readable.
   */
  async scopeUp(app) {
    const { window } = app
    const proto = window.Element.prototype
    const native = proto.getBoundingClientRect
    proto.getBoundingClientRect = function measure() {
      if (this.classList?.contains('cwkb-scope-trigger'))
        return { x: 40, y: 700, left: 40, top: 700, right: 203, bottom: 726, width: 163, height: 26 }
      if (this.classList?.contains('cwkb-scope-popup'))
        return { x: 40, y: 0, left: 40, top: 0, right: 340, bottom: 364, width: 300, height: 364 }
      return native.call(this)
    }
    await settle(window)
    await click(window, '.cwkb-scope-trigger')
    await settle(window, 4)
  },
  /** A conversation narrowed to two of the visible knowledge bases. */
  async scopeSome(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-scope-trigger')
    await settle(app.window, 4)
    // Clear everything with the master box, then tick two knowledge bases.
    await click(app.window, '.cwkb-scope-master input')
    await settle(app.window, 4)
    await click(app.window, '.cwkb-scope-list .cwkb-scope-item:nth-of-type(2) input')
    await settle(app.window, 4)
    await click(app.window, '.cwkb-scope-list .cwkb-scope-item:nth-of-type(3) input')
    await settle(app.window, 4)
  },
  /** A conversation that switched knowledge base retrieval off. */
  async scopeOff(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-scope-trigger')
    await settle(app.window, 4)
    await click(app.window, '.cwkb-scope-off input')
    await settle(app.window, 4)
  },
  /** The same list, with a document that failed to parse selected. */
  async failed(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '法律法规')
    await click(app.window, '.cwkb-row-open', '数据出境安全评估')
  },
  /** The wiki of a knowledge base, with a page open. */
  async wiki(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '法律法规')
    await click(app.window, '.cwkb-tab', 'Wiki')
    await settle(app.window, 4)
    const row = app.window.document.querySelector('.cwkb-list-scroll .cwkb-row')
    if (row)
      await click(app.window, '.cwkb-list-scroll .cwkb-row')
  },
  /** The graph of a knowledge base. */
  async graph(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '法律法规')
    await click(app.window, '.cwkb-tab', '图谱')
    await settle(app.window, 8)
  },
  /** The wiki tab of a knowledge base that has wiki generation switched off. */
  async wikiOff(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '法律法规')
    await click(app.window, '.cwkb-tab', 'Wiki')
    await settle(app.window, 4)
  },
  /** The graph tab of the same knowledge base. */
  async graphOff(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '法律法规')
    await click(app.window, '.cwkb-tab', '图谱')
    await settle(app.window, 6)
  },
  /** The gallery of a knowledge base. */
  async gallery(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '法律法规')
    await click(app.window, '.cwkb-tab', '画廊')
    await settle(app.window, 4)
  },
  /** Retrieval inside a knowledge base. */
  async search(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '法律法规')
    await click(app.window, '.cwkb-tab', '检索')
    await settle(app.window, 3)
    const input = app.window.document.querySelector('.cwkb-search-bar .cwkb-panel-search')
    if (input) {
      await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(app.window.HTMLInputElement.prototype, 'value').set
        setter.call(input, '数据出境需要哪些评估')
        input.dispatchEvent(new app.window.Event('input', { bubbles: true }))
      })
      await settle(app.window, 6)
      await click(app.window, '.cwkb-search-bar .cwkb-panel-button-primary')
      await settle(app.window, 6)
    }
  },
  /**
   * A hit whose preview button opens the document it names.
   *
   * The bridge used to read the snake_case names of a row the client had
   * already renamed, so every hit came back without an id and the button led
   * nowhere.
   */
  async searchPreview(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '法律法规')
    await click(app.window, '.cwkb-tab', '检索')
    await settle(app.window, 3)
    await type(app.window, '.cwkb-search-bar .cwkb-panel-search', '数据出境需要哪些评估')
    await click(app.window, '.cwkb-search-bar .cwkb-panel-button-primary')
    await settle(app.window, 6)
    const hit = app.window.document.querySelector('.cwkb-hit')
    if (!hit)
      throw new Error('the retrieval tab found nothing')
    const named = hit.querySelector('.cwkb-hit-title')?.textContent ?? ''
    await click(app.window, '.cwkb-hit .cwkb-panel-button')
    await settle(app.window, 6)
    const doc = app.window.document
    const active = doc.querySelector('.cwkb-tab[aria-selected="true"]')?.textContent ?? ''
    const shown = doc.querySelector('.cwkb-detail-title')?.textContent ?? ''
    if (!active.includes('文档'))
      throw new Error(`the panel stayed on ${active} instead of opening the document`)
    if (!shown.includes(named.slice(0, 6)))
      throw new Error(`the panel opened ${shown} instead of ${named}`)
  },
  /**
   * The retrieval tab keeps its results when another tab is visited.
   *
   * The query and the hits used to live in the tab itself, so they were gone
   * every time the user looked at the documents and came back.
   */
  async searchBack(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '法律法规')
    await click(app.window, '.cwkb-tab', '检索')
    await settle(app.window, 3)
    await type(app.window, '.cwkb-search-bar .cwkb-panel-search', '数据出境需要哪些评估')
    await click(app.window, '.cwkb-search-bar .cwkb-panel-button-primary')
    await settle(app.window, 6)
    const before = app.window.document.querySelectorAll('.cwkb-hit').length
    if (before === 0)
      throw new Error('the retrieval found nothing to keep')
    await click(app.window, '.cwkb-tab', '文档')
    await settle(app.window, 4)
    await click(app.window, '.cwkb-tab', '检索')
    await settle(app.window, 4)
    const after = app.window.document.querySelectorAll('.cwkb-hit').length
    if (after !== before)
      throw new Error(`the retrieval kept ${after} of ${before} hits`)
    const query = app.window.document.querySelector('.cwkb-search-bar .cwkb-panel-search')?.value ?? ''
    if (query !== '数据出境需要哪些评估')
      throw new Error(`the query came back as "${query}"`)
  },
  /** The parsed content of a document, whose segments must wrap inside the card. */
  async parsed(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-kb-card-open', '法律法规')
    await click(app.window, '.cwkb-row-open')
    await settle(app.window, 4)
    await click(app.window, '.cwkb-detail-tabs .cwkb-tab', '解析内容')
    await settle(app.window, 4)
  },
  /** The service cannot be reached. */
  async error(app) {
    await settle(app.window)
  },
  /** The connection form the unreachable state offers. */
  async dialog(app) {
    await settle(app.window)
    await click(app.window, '.cwkb-conn-actions .cwkb-panel-button-primary')
  },
  /** The first paint, before the list arrives. */
  async loading(app) {
    // Nothing is settled, so the skeletons are still on screen.
    await act(async () => { await new Promise(resolve => app.window.setTimeout(resolve, 0)) })
  },
  /** No knowledge base at all. */
  async empty(app) {
    await settle(app.window)
  },
}

/**
 * Fixture changes a scenario needs. They have to be in place *before* the
 * panel mounts, because the first request goes out during the mount and would
 * otherwise already have succeeded by the time the scenario body runs.
 */
/**
 * Scenarios that mount something other than the panel. The picker under the
 * composer is a slot of its own, so it needs its own registration.
 */
const MOUNT = {
  scope: { name: 'conversation.composer.dock', idSuffix: '-scope', props: { sessionId: 'session-1' } },
  scopeUp: { name: 'conversation.composer.dock', idSuffix: '-scope', props: { sessionId: 'session-1' } },
  scopeSome: { name: 'conversation.composer.dock', idSuffix: '-scope', props: { sessionId: 'session-1' } },
  scopeOff: { name: 'conversation.composer.dock', idSuffix: '-scope', props: { sessionId: 'session-1' } },
}

const PREPARE = {
  error() {
    FAILING.add('knowledge-bases')
    FAILING.add('account')
  },
  dialog() {
    FAILING.add('knowledge-bases')
    FAILING.add('account')
  },
  wikiOff() {
    DISABLED.set('wiki-pages', 'error code: 1000, error message: Wiki feature is not enabled for this knowledge base')
    DISABLED.set('wiki-stats', 'error code: 1000, error message: Wiki feature is not enabled for this knowledge base')
    DISABLED.set('wiki-index', 'error code: 1000, error message: Wiki feature is not enabled for this knowledge base')
  },
  graphOff() {
    DISABLED.set('wiki-graph', 'error code: 1000, error message: Wiki feature is not enabled for this knowledge base')
  },
  empty() {
    ROUTES['knowledge-bases'] = () => ({ knowledgeBases: [] })
  },
  kbSettingsUnbound() {
    ROUTES['knowledge-base-settings'] = () => ({ base: KB_SETTINGS_UNBOUND })
  },
  // The FAQ scenarios need a FAQ base on the folder list. It is added here
  // rather than to the shared list, so the other scenarios keep the folder
  // list they have always had.
  faq() {
    ROUTES['knowledge-bases'] = () => ({ knowledgeBases: [FAQ_BASE, ...BASES] })
  },
  faqEdit() {
    ROUTES['knowledge-bases'] = () => ({ knowledgeBases: [FAQ_BASE, ...BASES] })
  },
  faqSearch() {
    ROUTES['knowledge-bases'] = () => ({ knowledgeBases: [FAQ_BASE, ...BASES] })
  },
  faqBulk() {
    ROUTES['knowledge-bases'] = () => ({ knowledgeBases: [FAQ_BASE, ...BASES] })
  },
  faqBulkMenu() {
    ROUTES['knowledge-bases'] = () => ({ knowledgeBases: [FAQ_BASE, ...BASES] })
  },
  faqEmpty() {
    ROUTES['knowledge-bases'] = () => ({ knowledgeBases: [FAQ_BASE, ...BASES] })
  },
}

/* ------------------------------------------------------------------ *
 * Run
 * ------------------------------------------------------------------ */

const args = process.argv.slice(2)
if (args.includes('--list')) {
  console.log(Object.keys(SCENARIOS).join('\n'))
  process.exit(0)
}
const themes = args.includes('--theme')
  ? [args[args.indexOf('--theme') + 1]]
  : ['light', 'dark']
const picked = args.filter(arg => !arg.startsWith('--') && arg !== themes[0])
const names = picked.length > 0 ? picked : Object.keys(SCENARIOS)

mkdirSync(outDir, { recursive: true })
globalThis.IS_REACT_ACT_ENVIRONMENT = true

for (const theme of themes) {
  for (const name of names) {
    const scenario = SCENARIOS[name]
    if (!scenario) {
      console.log(`?? unknown scenario ${name}`)
      continue
    }
    FAILING.clear()
    DISABLED.clear()
    for (const [endpoint, route] of Object.entries(BASE_ROUTES))
      ROUTES[endpoint] = route
    PREPARE[name]?.()
    const mountSpec = MOUNT[name] ?? { name: 'main' }
    const app = mount(mountSpec)
    const container = app.window.document.getElementById('root')
    const rootNode = createRoot(container)
    await act(async () => { rootNode.render(app.render(mountSpec.props ?? {})) })
    await scenario(app)
    const file = shoot(page(app.dom, theme), path.join(outDir, `${name}-${theme}.png`))
    console.log(`ok  ${path.relative(root, file)}`)
    rootNode.unmount()
    app.window.close()
  }
}

// jsdom keeps timers and sockets alive; nothing here waits for them.
process.exit(0)
