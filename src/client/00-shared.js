/**
 * Shared constants, copy and helpers for the CntokenWorld KB browser half.
 *
 * The browser never holds the API key: every read goes through the host
 * bridge, which authenticates with the saved credential on the host side.
 */

const NS = 'dsh-cntokenworld-kb'
/** The panel id: the sidebar entry, the main panel key and the bridge prefix share it. */
const PANEL_ID = 'cntokenworld-kb'
const BRIDGE_PATH = 'api/dsh-cntokenworld-kb'
/** The React hooks the panel uses, taken from the browser's React instance. */
const { useEffect, useMemo, useRef, useState } = React

/** Every visible string of the panel, in the two baseline languages. */
const DICT = {
  zh: {
    'panel.label': '知识库',
    'tab.docs': '文档',
    'tab.wiki': 'Wiki',
    'tab.graph': '图谱',
    'tab.gallery': '画廊',
    'header.base': '知识库',
    'header.search': '搜索文件名',
    'header.searchBases': '搜索知识库',
    'header.refresh': '刷新',
    'header.settings': '插件配置',
    'kb.back': '知识库列表',
    'kb.empty': '还没有可见的知识库',
    'kb.noDescription': '暂无描述',
    'kb.documents': '{count} 个文档',
    'kb.open': '打开',
    'kb.cap.wiki': 'Wiki',
    'kb.cap.graph': '图谱',
    'kb.cap.vector': '向量检索',
    'kb.cap.keyword': '关键词检索',
    'kb.cap.faq': '问答',
    'common.loading': '加载中…',
    'common.retry': '重试',
    'common.empty': '暂无内容',
    'common.close': '关闭',
    'common.total': '共 {count} 条',
    'common.prev': '上一页',
    'common.next': '下一页',
    'common.download': '下载原文件',
    'common.copy': '复制链接',
    'common.copied': '已复制',
    'common.unknown': '未知',
    'common.confirm': '确定',
    'docs.hint': '点击文件可预览原文件内容',
    'docs.summary': '摘要',
    'docs.preview': '文件预览',
    'docs.noNativePreview': '浏览器无法直接渲染该格式，下面显示的是服务端解析出的内容',
    'docs.content': '解析内容',
    'docs.info': '文件信息',
    'docs.size': '大小',
    'docs.type': '类型',
    'docs.status': '解析状态',
    'docs.updated': '更新时间',
    'docs.created': '创建时间',
    'docs.folder': '目录',
    'docs.segments': '共 {count} 个分段',
    'docs.empty': '这个知识库里还没有文件',
    'docs.noSelection': '在左侧选择一个文件查看详情',
    'docs.add': '添加文档',
    'docs.addFile': '上传文档',
    'docs.addFolder': '上传文件夹',
    'docs.addUrl': '导入网页',
    'docs.addManual': '在线编辑',
    'docs.uploading': '正在上传 {current}/{total}：{name}',
    'docs.uploaded': '已上传 {count} 个文件',
    'docs.uploadFailed': '上传失败：{name} — {reason}',
    'docs.tooLarge': '文件超过 50 MB，无法上传',
    'docs.urlTitle': '导入网页',
    'docs.urlLabel': '网页地址',
    'docs.urlPlaceholder': '请输入网页 URL，例如：https://example.com',
    'docs.urlHint': '服务端会抓取该网页并解析其中的文本内容',
    'docs.manualTitle': '在线编辑 Markdown 知识',
    'docs.manualName': '标题',
    'docs.manualPlaceholder': '支持 Markdown 语法，可使用 # 标题、列表、代码块等',
    'docs.manualDraft': '存为草稿',
    'docs.manualPublish': '发布入库',
    'docs.manualEmpty': '请先输入标题和内容',
    'docs.inProgress': '正在上传…',
    'wiki.search': '搜索 Wiki 页面',
    'wiki.all': '全部',
    'wiki.index': '索引',
    'wiki.summary': '摘要',
    'wiki.entity': '实体',
    'wiki.concept': '概念',
    'wiki.pages': '页面',
    'wiki.links': '链接',
    'wiki.orphans': '孤立页面',
    'wiki.empty': '这个知识库里还没有 Wiki 页面',
    'wiki.noSelection': '在左侧选择一个页面查看内容',
    'wiki.backToIndex': '返回索引',
    'graph.hint': '拖动空白处平移，滚轮缩放，拖动节点会带动邻居，点击节点打开页面',
    'graph.relayout': '重新布局',
    'graph.search': '搜索实体名称',
    'graph.entityGraph': '加载实体图谱',
    'graph.disabled': '该知识库没有开启知识图谱',
    'graph.empty': '这个知识库里没有可展示的图谱数据',
    'graph.nodes': '{count} 个节点',
    'graph.edges': '{count} 条关系',
    'graph.legend.index': '索引',
    'graph.legend.summary': '摘要',
    'graph.legend.entity': '实体',
    'graph.legend.concept': '概念',
    'gallery.hint': '知识库中的图片资产',
    'gallery.empty': '这个知识库里还没有图片',
    'gallery.ocr': 'OCR 文本',
    'gallery.source': '来源文档',
    'gallery.loading': '正在加载图片…',
    'error.title': '出错了',
    'error.hint': '请在插件配置里检查服务地址与 API Key',
  },
  en: {
    'panel.label': 'Knowledge base',
    'tab.docs': 'Documents',
    'tab.wiki': 'Wiki',
    'tab.graph': 'Graph',
    'tab.gallery': 'Gallery',
    'header.base': 'Knowledge base',
    'header.search': 'Search file names',
    'header.searchBases': 'Search knowledge bases',
    'header.refresh': 'Refresh',
    'header.settings': 'Plugin settings',
    'kb.back': 'Knowledge bases',
    'kb.empty': 'No knowledge base is visible yet',
    'kb.noDescription': 'No description',
    'kb.documents': '{count} documents',
    'kb.open': 'Open',
    'kb.cap.wiki': 'Wiki',
    'kb.cap.graph': 'Graph',
    'kb.cap.vector': 'Vector search',
    'kb.cap.keyword': 'Keyword search',
    'kb.cap.faq': 'Q&A',
    'common.loading': 'Loading…',
    'common.retry': 'Retry',
    'common.empty': 'Nothing here yet',
    'common.close': 'Close',
    'common.total': '{count} items',
    'common.prev': 'Previous',
    'common.next': 'Next',
    'common.download': 'Download the original file',
    'common.copy': 'Copy link',
    'common.copied': 'Copied',
    'common.unknown': 'Unknown',
    'common.confirm': 'Confirm',
    'docs.hint': 'Click a file to preview it',
    'docs.summary': 'Summary',
    'docs.preview': 'File preview',
    'docs.noNativePreview': 'The browser cannot render this format; the content parsed by the service is shown below',
    'docs.content': 'Parsed content',
    'docs.info': 'File info',
    'docs.size': 'Size',
    'docs.type': 'Type',
    'docs.status': 'Parse status',
    'docs.updated': 'Updated',
    'docs.created': 'Created',
    'docs.folder': 'Folder',
    'docs.segments': '{count} segments',
    'docs.empty': 'This knowledge base has no files yet',
    'docs.noSelection': 'Pick a file on the left to see its details',
    'docs.add': 'Add document',
    'docs.addFile': 'Upload a file',
    'docs.addFolder': 'Upload a folder',
    'docs.addUrl': 'Import a web page',
    'docs.addManual': 'Write online',
    'docs.uploading': 'Uploading {current}/{total}: {name}',
    'docs.uploaded': '{count} file(s) uploaded',
    'docs.uploadFailed': 'Upload failed: {name} — {reason}',
    'docs.tooLarge': 'The file is larger than 50 MB and cannot be uploaded',
    'docs.urlTitle': 'Import a web page',
    'docs.urlLabel': 'Page address',
    'docs.urlPlaceholder': 'Enter the page URL, for example https://example.com',
    'docs.urlHint': 'The service fetches the page and parses its text',
    'docs.manualTitle': 'Write a Markdown document',
    'docs.manualName': 'Title',
    'docs.manualPlaceholder': 'Markdown is supported: # headings, lists, code blocks',
    'docs.manualDraft': 'Save as draft',
    'docs.manualPublish': 'Publish',
    'docs.manualEmpty': 'Enter a title and some content first',
    'docs.inProgress': 'Uploading…',
    'wiki.search': 'Search wiki pages',
    'wiki.all': 'All',
    'wiki.index': 'Index',
    'wiki.summary': 'Summary',
    'wiki.entity': 'Entity',
    'wiki.concept': 'Concept',
    'wiki.pages': 'Pages',
    'wiki.links': 'Links',
    'wiki.orphans': 'Orphan pages',
    'wiki.empty': 'This knowledge base has no wiki pages yet',
    'wiki.noSelection': 'Pick a page on the left to read it',
    'wiki.backToIndex': 'Back to the index',
    'graph.hint': 'Drag to pan, scroll to zoom, drag a node to move its neighbours, click a node to open its page',
    'graph.relayout': 'Re-layout',
    'graph.search': 'Search an entity name',
    'graph.entityGraph': 'Load the entity graph',
    'graph.disabled': 'This knowledge base has no knowledge graph',
    'graph.empty': 'This knowledge base has no graph data to show',
    'graph.nodes': '{count} nodes',
    'graph.edges': '{count} relations',
    'graph.legend.index': 'Index',
    'graph.legend.summary': 'Summary',
    'graph.legend.entity': 'Entity',
    'graph.legend.concept': 'Concept',
    'gallery.hint': 'Image assets of the knowledge base',
    'gallery.empty': 'This knowledge base has no images yet',
    'gallery.ocr': 'OCR text',
    'gallery.source': 'Source document',
    'gallery.loading': 'Loading images…',
    'error.title': 'Something went wrong',
    'error.hint': 'Check the service address and API key in the plugin settings',
  },
}

/**
 * Ask the host for knowledge base data. The API key never reaches the
 * browser: the host performs the request with the saved credential.
 * @param {string} endpoint - the bridge endpoint, without the prefix.
 * @param {object} body - the request payload.
 * @returns {Promise<object>} the endpoint's value.
 */
async function bridgeRead(endpoint, body) {
  const response = await fetch(new URL(`${BRIDGE_PATH}/${endpoint}`, document.baseURI).toString(), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body ?? {}),
    signal: AbortSignal.timeout(30000),
  })
  const text = await response.text()
  let payload
  try {
    payload = JSON.parse(text)
  }
  catch {
    throw new Error(`宿主桥接返回了非 JSON 响应（HTTP ${response.status}）`)
  }
  if (!response.ok)
    throw new Error(payload?.error ?? `宿主桥接请求失败（HTTP ${response.status}）`)
  if (payload?.ok === false)
    throw new Error(payload?.error ?? '宿主桥接请求失败')
  return payload?.value ?? {}
}

/**
 * Read one stored file through the host bridge.
 * @param {string} path - the storage handle, such as `resource://…`.
 * @returns {Promise<{url: string, contentType: string, blob: Blob}>} the bytes, as a blob and an object URL.
 */
async function bridgeBlob(path) {
  const response = await fetch(new URL(`${BRIDGE_PATH}/file`, document.baseURI).toString(), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ path }),
    signal: AbortSignal.timeout(60000),
  })
  const contentType = response.headers.get('content-type') ?? ''
  if (!response.ok || contentType.includes('application/json')) {
    const text = await response.text()
    let message = `宿主桥接读取文件失败（HTTP ${response.status}）`
    try {
      message = JSON.parse(text)?.error ?? message
    }
    catch {
      // Keep the generic message: the body was not the bridge's envelope.
    }
    throw new Error(message)
  }
  const blob = await response.blob()
  return { url: URL.createObjectURL(blob), contentType, blob }
}

/**
 * Send one file to the host bridge. The bytes travel as the raw request body
 * and the name as a header, so the host can forward them to the service
 * without a multipart parser in the browser.
 * @param {File} file - the file the user picked.
 * @param {object} options - the upload options.
 * @param {string} options.knowledgeBaseId - the target knowledge base.
 * @param {string} [options.displayName] - the folder-relative path.
 * @returns {Promise<object>} the created document.
 */
async function bridgeUploadFile(file, options) {
  const headers = {
    'content-type': file.type || 'application/octet-stream',
    'x-cwkb-kb': encodeURIComponent(options.knowledgeBaseId),
    'x-cwkb-name': encodeURIComponent(file.name),
    'x-cwkb-type': encodeURIComponent(file.type || 'application/octet-stream'),
  }
  if (typeof options.displayName === 'string' && options.displayName !== '')
    headers['x-cwkb-display'] = encodeURIComponent(options.displayName)
  const response = await fetch(new URL(`${BRIDGE_PATH}/upload-file`, document.baseURI).toString(), {
    method: 'POST',
    headers,
    body: file,
    signal: AbortSignal.timeout(300000),
  })
  const text = await response.text()
  let payload
  try {
    payload = JSON.parse(text)
  }
  catch {
    throw new Error(`宿主桥接返回了非 JSON 响应（HTTP ${response.status}）`)
  }
  if (!response.ok)
    throw new Error(payload?.error ?? `宿主桥接请求失败（HTTP ${response.status}）`)
  if (payload?.ok === false)
    throw new Error(payload?.error ?? '宿主桥接请求失败')
  return payload?.value ?? {}
}

/** Format a byte count the way the file list shows it. */
function formatSize(bytes) {
  const value = Number(bytes)
  if (!Number.isFinite(value) || value <= 0)
    return '—'
  const units = ['B', 'KB', 'MB', 'GB']
  let size = value
  let unit = 0
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024
    unit += 1
  }
  return `${size >= 100 || unit === 0 ? Math.round(size) : size.toFixed(1)} ${units[unit]}`
}

/** Format a timestamp as a local date and time. */
function formatTime(value) {
  if (typeof value !== 'string' || value === '')
    return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime()))
    return value
  const pad = number => String(number).padStart(2, '0')
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())} ${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`
}

/** The human label of a document's parse status. */
function statusLabel(status) {
  const map = {
    completed: '已解析',
    parsing: '解析中',
    failed: '失败',
    pending: '待处理',
    enabled: '已启用',
    disabled: '已停用',
  }
  return map[status] ?? status ?? ''
}

/** The file-type badge of a document, grouped by the kind of file it is. */
function fileKind(fileType) {
  const type = String(fileType ?? '').toLowerCase()
  if (type === 'pdf')
    return 'pdf'
  if (['doc', 'docx', 'rtf', 'odt', 'wps'].includes(type))
    return 'doc'
  if (['xls', 'xlsx', 'csv', 'ods', 'et'].includes(type))
    return 'sheet'
  if (['ppt', 'pptx', 'odp', 'dps'].includes(type))
    return 'slides'
  if (['md', 'txt', 'markdown', 'json', 'xml', 'yaml', 'yml', 'html', 'htm'].includes(type))
    return 'text'
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'tiff'].includes(type))
    return 'image'
  if (['mp3', 'wav', 'm4a', 'flac', 'aac', 'ogg'].includes(type))
    return 'audio'
  if (['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(type))
    return 'video'
  return 'file'
}

/** The badge text of a document: its extension, or a short label for its kind. */
function fileBadge(fileType) {
  const type = String(fileType ?? '').toLowerCase()
  if (type !== '')
    return type.length > 4 ? type.slice(0, 4) : type
  const kind = fileKind(type)
  return { doc: 'DOC', pdf: 'PDF', sheet: 'XLS', slides: 'PPT', text: 'TXT', image: 'IMG', audio: 'AUD', video: 'VID' }[kind] ?? 'FILE'
}

/** The lower-case extension of a file, without the dot. */
function fileExtension(fileType) {
  return String(fileType ?? '').toLowerCase().replace(/^\./, '')
}

/** The wiki page types the panel knows, in the order the filters show them. */
const WIKI_TYPES = ['index', 'summary', 'entity', 'concept']

/** The colour a wiki page type wears in the graph and in the filters. */
function typeColor(pageType) {
  switch (String(pageType ?? '')) {
    case 'index':
      return '#8b5cf6'
    case 'summary':
      return '#2f6fed'
    case 'entity':
      return '#22a06b'
    case 'concept':
      return '#e8833a'
    default:
      return '#8b93a7'
  }
}

/**
 * Render the markdown-ish wiki text as React nodes. The wiki stores a small
 * dialect: headings, bold text, bullet lists and `[[slug|title]]` links.
 * @param {string} content - the wiki page's markdown.
 * @param {function} onLink - called with a slug when a wiki link is activated.
 * @returns {Array} the rendered blocks.
 */
function renderWikiText(content, onLink) {
  const lines = String(content ?? '').split('\n')
  const blocks = []
  let list = null
  const flushList = () => {
    if (list !== null) {
      blocks.push(h('ul', { className: 'cwkb-wiki-list', key: `list-${blocks.length}` }, list))
      list = null
    }
  }
  for (const line of lines) {
    const trimmed = line.trim()
    if (trimmed === '') {
      flushList()
      continue
    }
    const heading = /^(#{1,4})\s+(.*)$/.exec(trimmed)
    if (heading) {
      flushList()
      const level = heading[1].length
      blocks.push(h(`h${Math.min(level + 2, 6)}`, { className: 'cwkb-wiki-heading', key: `h-${blocks.length}` }, renderWikiInline(heading[2], onLink)))
      continue
    }
    const bullet = /^[-*+]\s+(.*)$/.exec(trimmed)
    if (bullet) {
      list ??= []
      list.push(h('li', { key: `li-${list.length}` }, renderWikiInline(bullet[1], onLink)))
      continue
    }
    const numbered = /^(\d+)[.)]\s+(.*)$/.exec(trimmed)
    if (numbered) {
      list ??= []
      list.push(h('li', { key: `li-${list.length}` }, renderWikiInline(numbered[2], onLink)))
      continue
    }
    flushList()
    blocks.push(h('p', { className: 'cwkb-wiki-paragraph', key: `p-${blocks.length}` }, renderWikiInline(trimmed, onLink)))
  }
  flushList()
  return blocks
}

/**
 * Render the inline marks of one wiki line: bold text and wiki links.
 * @param {string} text - the line's text.
 * @param {function} onLink - called with a slug when a wiki link is activated.
 * @returns {Array} the rendered inline nodes.
 */
function renderWikiInline(text, onLink) {
  const nodes = []
  const pattern = /(\*\*[^*]+\*\*)|(\[\[[^\]]+\]\])/g
  let index = 0
  let match = pattern.exec(text)
  while (match !== null) {
    if (match.index > index)
      nodes.push(text.slice(index, match.index))
    if (match[1] !== undefined) {
      nodes.push(h('strong', { key: `b-${match.index}` }, match[1].slice(2, -2)))
    }
    else {
      const inner = match[2].slice(2, -2)
      const [slug, title] = inner.split('|')
      nodes.push(h('button', {
        key: `l-${match.index}`,
        type: 'button',
        className: 'cwkb-wiki-link',
        onClick: () => onLink(slug.trim()),
      }, (title ?? slug).trim()))
    }
    index = match.index + match[0].length
    match = pattern.exec(text)
  }
  if (index < text.length)
    nodes.push(text.slice(index))
  return nodes
}
