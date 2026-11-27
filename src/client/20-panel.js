/**
 * The knowledge base panel: a global DSH panel that opens from the sidebar
 * and shows one knowledge base the way the source product does — documents
 * with their file icons, the generated wiki, the link graph and the gallery.
 *
 * The panel reads through the host bridge only, so the API key stays on the
 * host and the browser never talks to the service directly.
 */

/** The sidebar entry's icon. */
function PanelIcon(props) {
  const size = typeof props?.size === 'number' ? props.size : 18
  return h('svg', {
    viewBox: '0 0 24 24',
    width: size,
    height: size,
    'aria-hidden': 'true',
    style: { display: 'block', pointerEvents: 'none' },
  },
  h('path', {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.6',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    d: 'M4 5.5A1.5 1.5 0 0 1 5.5 4H10l2 2.5h6.5A1.5 1.5 0 0 1 20 8v10.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z',
  }),
  h('circle', { cx: '9', cy: '12.5', r: '1.6', fill: 'currentColor' }),
  h('circle', { cx: '15', cy: '12.5', r: '1.6', fill: 'currentColor' }),
  h('path', {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.4',
    strokeLinecap: 'round',
    d: 'M9 12.5h6M15 12.5l2.4 2.6',
  }),
  )
}

/** The file badge of one document: its extension on a coloured card. */
function FileIcon(props) {
  const type = props?.fileType ?? ''
  return h('span', { className: 'cwkb-file-icon', 'data-kind': fileKind(type) }, fileBadge(type))
}

/** A short notice used for empty and error states. */
function Notice(props) {
  return h('div', { className: 'cwkb-notice', 'data-kind': props?.kind ?? 'info' }, props?.children)
}

/** The panel's toolbar row: the knowledge base picker, the search and the actions. */
function PanelHeader(props) {
  const { bases, baseId, onBaseChange, search, onSearch, onRefresh, loading, t } = props
  return h('div', { className: 'cwkb-panel-header' },
    h('h2', { className: 'cwkb-panel-title' }, t('panel.label')),
    h('select', {
      className: 'cwkb-panel-select',
      value: baseId,
      'aria-label': t('header.base'),
      onChange: event => onBaseChange(event.target.value),
    }, bases.map(base => h('option', { key: base.id, value: base.id }, base.name || base.id))),
    h('input', {
      className: 'cwkb-panel-search',
      type: 'search',
      value: search,
      placeholder: props.searchPlaceholder ?? t('header.search'),
      'aria-label': props.searchPlaceholder ?? t('header.search'),
      onChange: event => onSearch(event.target.value),
    }),
    h('span', { className: 'cwkb-panel-spacer' }),
    h('button', {
      type: 'button',
      className: 'cwkb-panel-button',
      disabled: loading,
      onClick: onRefresh,
    }, t('header.refresh')),
  )
}

/** The tab row of the panel. */
function PanelTabs(props) {
  const { tab, onTab, t } = props
  const tabs = [
    ['docs', t('tab.docs')],
    ['wiki', t('tab.wiki')],
    ['graph', t('tab.graph')],
    ['gallery', t('tab.gallery')],
  ]
  return h('div', { className: 'cwkb-tabs', role: 'tablist' },
    tabs.map(([id, label]) => h('button', {
      key: id,
      type: 'button',
      role: 'tab',
      className: 'cwkb-tab',
      'aria-selected': tab === id ? 'true' : 'false',
      onClick: () => onTab(id),
    }, label)),
  )
}

/** The documents tab: the knowledge base's files, and a preview of one of them. */
function DocsTab(props) {
  const { base, t } = props
  const keyword = String(props.search ?? '').trim()
  const [documents, setDocuments] = useState(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')

  useEffect(() => {
    if (!base?.id)
      return undefined
    let cancelled = false
    setLoading(true)
    bridgeRead('documents', { knowledgeBaseId: base.id, page, pageSize: 50, keyword: keyword === '' ? undefined : keyword })
      .then(value => {
        if (cancelled)
          return
        setDocuments(Array.isArray(value.documents) ? value.documents : [])
        setTotal(typeof value.total === 'number' ? value.total : 0)
        setError('')
      })
      .catch(failure => {
        if (!cancelled)
          setError(failure?.message ?? String(failure))
      })
      .finally(() => {
        if (!cancelled)
          setLoading(false)
      })
    return () => { cancelled = true }
  }, [base?.id, page, keyword])

  const open = (document_) => {    setDetailLoading(true)
    setDetailError('')
    bridgeRead('document', { knowledgeId: document_.id })
      .then(value => {
        setDetail(value)
        setDetailLoading(false)
      })
      .catch(failure => {
        setDetailError(failure?.message ?? String(failure))
        setDetailLoading(false)
      })
  }

  const download = () => {
    const path = detail?.document?.filePath
    if (!path)
      return
    bridgeBlob(path)
      .then(file => {
        const anchor = document.createElement('a')
        anchor.href = file.url
        anchor.download = detail.document.fileName || detail.document.title || 'document'
        anchor.click()
        setTimeout(() => URL.revokeObjectURL(file.url), 30000)
      })
      .catch(failure => setDetailError(failure?.message ?? String(failure)))
  }

  const list = documents ?? []
  return h('div', { className: 'cwkb-panel-body' },
    h('div', { className: 'cwkb-list-pane' },
      h('div', { className: 'cwkb-list-head' },
        h('span', null, t('common.total', { count: total })),
      ),
      h('div', { className: 'cwkb-list-scroll' },
        error ? h(Notice, { kind: 'error' }, error) : null,
        !error && loading && list.length === 0 ? h(Notice, null, t('common.loading')) : null,
        !error && !loading && list.length === 0 ? h(Notice, null, t('docs.empty')) : null,
        list.map(item => h('button', {
          key: item.id,
          type: 'button',
          className: 'cwkb-row',
          'aria-selected': detail?.document?.id === item.id ? 'true' : 'false',
          onClick: () => open(item),
        },
        h(FileIcon, { fileType: item.fileType }),
        h('span', { className: 'cwkb-row-main' },
          h('span', { className: 'cwkb-row-title' }, item.title || item.fileName || '—'),
          h('span', { className: 'cwkb-row-meta' }, `${formatSize(item.fileSize)} · ${statusLabel(item.parseStatus)} · ${formatTime(item.updatedAt)}`),
        ),
        )),
      ),
      total > list.length
        ? h('div', { className: 'cwkb-pager' },
          h('button', {
            type: 'button',
            className: 'cwkb-panel-button',
            disabled: page <= 1,
            onClick: () => setPage(current => Math.max(1, current - 1)),
          }, t('common.prev')),
          h('span', null, `${page} / ${Math.max(1, Math.ceil(total / 50))}`),
          h('button', {
            type: 'button',
            className: 'cwkb-panel-button',
            disabled: page * 50 >= total,
            onClick: () => setPage(current => current + 1),
          }, t('common.next')),
        )
        : null,
    ),
    h('div', { className: 'cwkb-detail-pane' },
      detailError ? h(Notice, { kind: 'error' }, detailError) : null,
      detailLoading ? h('div', { className: 'cwkb-center' }, t('common.loading')) : null,
      !detailLoading && !detail
        ? h('div', { className: 'cwkb-center' }, t('docs.noSelection'))
        : null,
      detail && !detailLoading
        ? h('div', { className: 'cwkb-detail-scroll' },
          h('div', { className: 'cwkb-detail-head', style: { padding: '0 0 12px', borderBottom: 'none' } },
            h(FileIcon, { fileType: detail.document.fileType }),
            h('div', { style: { minWidth: 0 } },
              h('h3', { className: 'cwkb-detail-title' }, detail.document.title || detail.document.fileName),
            ),
            h('div', { className: 'cwkb-detail-actions' },
              detail.document.filePath
                ? h('button', { type: 'button', className: 'cwkb-panel-button', onClick: download }, t('common.download'))
                : null,
            ),
          ),
          h('section', { className: 'cwkb-section' },
            h('h4', { className: 'cwkb-section-title' }, t('docs.info')),
            h('div', { className: 'cwkb-meta-grid' },
              h('div', { className: 'cwkb-meta-item' }, h('span', { className: 'cwkb-meta-key' }, t('docs.type')), h('span', { className: 'cwkb-meta-value' }, (detail.document.fileType || '').toUpperCase() || '—')),
              h('div', { className: 'cwkb-meta-item' }, h('span', { className: 'cwkb-meta-key' }, t('docs.size')), h('span', { className: 'cwkb-meta-value' }, formatSize(detail.document.fileSize))),
              h('div', { className: 'cwkb-meta-item' }, h('span', { className: 'cwkb-meta-key' }, t('docs.status')), h('span', { className: 'cwkb-meta-value' }, statusLabel(detail.document.parseStatus))),
              h('div', { className: 'cwkb-meta-item' }, h('span', { className: 'cwkb-meta-key' }, t('docs.updated')), h('span', { className: 'cwkb-meta-value' }, formatTime(detail.document.updatedAt))),
              detail.document.folderPath
                ? h('div', { className: 'cwkb-meta-item' }, h('span', { className: 'cwkb-meta-key' }, t('docs.folder')), h('span', { className: 'cwkb-meta-value' }, detail.document.folderPath))
                : null,
              detail.profile?.docType
                ? h('div', { className: 'cwkb-meta-item' }, h('span', { className: 'cwkb-meta-key' }, '类型'), h('span', { className: 'cwkb-meta-value' }, detail.profile.docType))
                : null,
            ),
            detail.profile?.topics?.length
              ? h('div', { className: 'cwkb-chips', style: { padding: '10px 0 0' } },
                detail.profile.topics.map(topic => h('span', { key: topic, className: 'cwkb-chip' }, topic)))
              : null,
          ),
          detail.document.description
            ? h('section', { className: 'cwkb-section' },
              h('h4', { className: 'cwkb-section-title' }, t('docs.summary')),
              h('p', { className: 'cwkb-summary-text' }, detail.document.description),
            )
            : null,
          h('section', { className: 'cwkb-section' },
            h('h4', { className: 'cwkb-section-title' }, `${t('docs.content')} · ${t('docs.segments', { count: detail.chunks?.length ?? 0 })}`),
            (detail.chunks ?? []).length === 0
              ? h(Notice, null, t('common.empty'))
              : (detail.chunks ?? []).map(chunk => h('pre', { key: chunk.id, className: 'cwkb-chunk' }, chunk.content)),
          ),
        )
        : null,
    ),
  )
}

/** The wiki tab: the generated pages of a knowledge base and their index. */
function WikiTab(props) {
  const { base, t } = props
  const keyword = String(props.search ?? '').trim()
  const [pages, setPages] = useState(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [stats, setStats] = useState(null)
  const [index, setIndex] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    if (!base?.id)
      return undefined
    let cancelled = false
    setLoading(true)
    const request = keyword === ''
      ? bridgeRead('wiki-pages', { knowledgeBaseId: base.id, page, pageSize: 50 })
      : bridgeRead('wiki-search', { knowledgeBaseId: base.id, keyword, page, pageSize: 50 })
    request
      .then(value => {
        if (cancelled)
          return
        setPages(Array.isArray(value.pages) ? value.pages : [])
        setTotal(typeof value.total === 'number' ? value.total : 0)
        setError('')
      })
      .catch(failure => {
        if (!cancelled)
          setError(failure?.message ?? String(failure))
      })
      .finally(() => {
        if (!cancelled)
          setLoading(false)
      })
    return () => { cancelled = true }
  }, [base?.id, page, keyword])

  useEffect(() => {
    if (!base?.id)
      return undefined
    let cancelled = false
    bridgeRead('wiki-stats', { knowledgeBaseId: base.id })
      .then(value => {
        if (!cancelled)
          setStats(value.stats ?? null)
      })
      .catch(() => {
        if (!cancelled)
          setStats(null)
      })
    bridgeRead('wiki-index', { knowledgeBaseId: base.id })
      .then(value => {
        if (!cancelled)
          setIndex(value ?? null)
      })
      .catch(() => {
        if (!cancelled)
          setIndex(null)
      })
    return () => { cancelled = true }
  }, [base?.id])

  const openPage = (slug) => {
    if (!base?.id || !slug)
      return
    bridgeRead('wiki-page', { knowledgeBaseId: base.id, slug })
      .then(value => setSelected(value.page ?? null))
      .catch(failure => setError(failure?.message ?? String(failure)))
  }

  const list = pages ?? []
  const counters = stats?.pages_by_type ?? {}
  return h('div', { className: 'cwkb-panel-body' },
    h('div', { className: 'cwkb-list-pane cwkb-list-pane-wide' },
      h('div', { className: 'cwkb-list-head' },
        h('span', null, t('common.total', { count: total })),
        stats?.total_links
          ? h('span', { style: { marginLeft: 'auto' } }, `${stats.total_links} ${t('wiki.links')}`)
          : null,
      ),
      h('div', { className: 'cwkb-list-scroll' },
        error ? h(Notice, { kind: 'error' }, error) : null,
        !error && loading && list.length === 0 ? h(Notice, null, t('common.loading')) : null,
        !error && !loading && list.length === 0 ? h(Notice, null, t('wiki.empty')) : null,
        list.map(item => h('button', {
          key: item.slug,
          type: 'button',
          className: 'cwkb-row',
          'aria-selected': selected?.slug === item.slug ? 'true' : 'false',
          onClick: () => openPage(item.slug),
        },
        h('span', {
          className: 'cwkb-graph-dot',
          style: { background: typeColor(item.pageType), width: '9px', height: '9px' },
        }),
        h('span', { className: 'cwkb-row-main' },
          h('span', { className: 'cwkb-row-title' }, item.title || item.slug),
          h('span', { className: 'cwkb-row-meta' }, `${item.pageType} · ${item.slug}`),
        ),
        )),
      ),
      total > list.length
        ? h('div', { className: 'cwkb-pager' },
          h('button', {
            type: 'button',
            className: 'cwkb-panel-button',
            disabled: page <= 1,
            onClick: () => setPage(current => Math.max(1, current - 1)),
          }, t('common.prev')),
          h('span', null, `${page} / ${Math.max(1, Math.ceil(total / 50))}`),
          h('button', {
            type: 'button',
            className: 'cwkb-panel-button',
            disabled: page * 50 >= total,
            onClick: () => setPage(current => current + 1),
          }, t('common.next')),
        )
        : null,
    ),
    h('div', { className: 'cwkb-detail-pane' },
      selected
        ? h('div', { className: 'cwkb-detail-scroll' },
          h('div', { className: 'cwkb-detail-head', style: { padding: '0 0 12px', borderBottom: 'none' } },
            h('div', { style: { minWidth: 0 } },
              h('h3', { className: 'cwkb-detail-title' }, selected.title || selected.slug),
              h('div', { className: 'cwkb-row-meta' }, `${selected.pageType} · ${selected.slug}`),
            ),
            h('div', { className: 'cwkb-detail-actions' },
              h('button', {
                type: 'button',
                className: 'cwkb-panel-button',
                onClick: () => setSelected(null),
              }, t('wiki.backToIndex')),
            ),
          ),
          selected.summary
            ? h('section', { className: 'cwkb-section' },
              h('h4', { className: 'cwkb-section-title' }, t('docs.summary')),
              h('p', { className: 'cwkb-summary-text' }, selected.summary),
            )
            : null,
          h('section', { className: 'cwkb-section' }, renderWikiText(selected.content, openPage)),
        )
        : h('div', { className: 'cwkb-detail-scroll' },
          index?.intro
            ? h('section', { className: 'cwkb-section' },
              h('h4', { className: 'cwkb-section-title' }, t('wiki.index')),
              h('div', { className: 'cwkb-summary-text' }, index.intro),
            )
            : null,
          Array.isArray(index?.groups) && index.groups.length > 0
            ? h('section', { className: 'cwkb-section' },
              h('h4', { className: 'cwkb-section-title' }, t('wiki.pages')),
              index.groups.map(group => h('div', { key: group.type ?? group.title ?? 'group' },
                h('div', { style: { margin: '10px 0 4px', fontSize: '12px', color: 'var(--dsw-alias-label-secondary)' } }, `${group.title ?? group.type} (${group.total ?? 0})`),
                (group.items ?? []).slice(0, 50).map(item => h('button', {
                  key: item.slug,
                  type: 'button',
                  className: 'cwkb-row',
                  onClick: () => openPage(item.slug),
                },
                h('span', { className: 'cwkb-row-main' },
                  h('span', { className: 'cwkb-row-title' }, item.title),
                  h('span', { className: 'cwkb-row-meta' }, item.summary ?? ''),
                ),
                )),
              )),
            )
            : null,
          !index?.intro && (!index?.groups || index.groups.length === 0)
            ? h('div', { className: 'cwkb-center' }, t('wiki.noSelection'))
            : null,
        ),
    ),
  )
}

/**
 * Lay a graph out with a small force simulation. The result is a stable
 * picture of the knowledge base's links, drawn on a canvas.
 * @param {Array} nodes - the graph's nodes.
 * @param {Array} edges - the graph's edges, as `{source, target}` pairs.
 * @param {number} width - the drawing area's width.
 * @param {number} height - the drawing area's height.
 * @returns {Array} the nodes with their computed `x` and `y`.
 */
function layoutGraph(nodes, edges, width, height) {
  const count = nodes.length
  if (count === 0)
    return []
  const radius = Math.min(width, height) / 2 - 40
  const placed = nodes.map((node, index) => {
    const angle = (index / count) * Math.PI * 2
    return {
      ...node,
      x: width / 2 + Math.cos(angle) * radius,
      y: height / 2 + Math.sin(angle) * radius,
      vx: 0,
      vy: 0,
    }
  })
  const index = new Map(placed.map(node => [node.slug, node]))
  const links = edges
    .map(edge => ({ from: index.get(edge.source), to: index.get(edge.target) }))
    .filter(link => link.from !== undefined && link.to !== undefined)
  const k = Math.sqrt((width * height) / count) * 0.6
  let temperature = Math.min(width, height) / 8
  for (let step = 0; step < 160 && temperature > 0.4; step += 1) {
    for (let i = 0; i < count; i += 1) {
      const node = placed[i]
      node.vx = 0
      node.vy = 0
    }
    for (let i = 0; i < count; i += 1) {
      const a = placed[i]
      for (let j = i + 1; j < count; j += 1) {
        const b = placed[j]
        let dx = a.x - b.x
        let dy = a.y - b.y
        let distance = Math.sqrt(dx * dx + dy * dy)
        if (distance < 0.01) {
          dx = (i % 2 === 0 ? 1 : -1) * 0.1
          dy = 0.1
          distance = 0.14
        }
        const force = (k * k) / distance
        const fx = (dx / distance) * force
        const fy = (dy / distance) * force
        a.vx += fx
        a.vy += fy
        b.vx -= fx
        b.vy -= fy
      }
    }
    for (const link of links) {
      const dx = link.to.x - link.from.x
      const dy = link.to.y - link.from.y
      const distance = Math.max(0.01, Math.sqrt(dx * dx + dy * dy))
      const force = (distance * distance) / k
      const fx = (dx / distance) * force
      const fy = (dy / distance) * force
      link.from.vx += fx
      link.from.vy += fy
      link.to.vx -= fx
      link.to.vy -= fy
    }
    for (const node of placed) {
      node.vx += (width / 2 - node.x) * 0.004
      node.vy += (height / 2 - node.y) * 0.004
      const speed = Math.sqrt(node.vx * node.vx + node.vy * node.vy)
      const limit = Math.min(speed, temperature)
      if (speed > 0) {
        node.x += (node.vx / speed) * limit
        node.y += (node.vy / speed) * limit
      }
    }
    temperature *= 0.96
  }
  return placed
}

/** The graph canvas: the wiki's link graph, drawn and explorable. */
function GraphCanvas(props) {
  const { nodes, edges, onSelect } = props
  const canvasRef = useRef(null)
  const viewRef = useRef({ scale: 1, x: 0, y: 0 })
  const dragRef = useRef(null)
  const [tip, setTip] = useState(null)
  const [size, setSize] = useState({ width: 800, height: 600 })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas?.parentElement)
      return undefined
    const observer = new ResizeObserver(() => {
      const rect = canvas.parentElement.getBoundingClientRect()
      setSize({ width: Math.max(320, rect.width), height: Math.max(240, rect.height) })
    })
    observer.observe(canvas.parentElement)
    const rect = canvas.parentElement.getBoundingClientRect()
    setSize({ width: Math.max(320, rect.width), height: Math.max(240, rect.height) })
    return () => observer.disconnect()
  }, [])

  const placed = useMemo(() => layoutGraph(nodes, edges, size.width, size.height), [nodes, edges, size.width, size.height])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas)
      return
    const ratio = window.devicePixelRatio || 1
    canvas.width = Math.floor(size.width * ratio)
    canvas.height = Math.floor(size.height * ratio)
    const context = canvas.getContext('2d')
    if (!context)
      return
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    context.clearRect(0, 0, size.width, size.height)
    const view = viewRef.current
    context.save()
    context.translate(view.x, view.y)
    context.scale(view.scale, view.scale)
    const bySlug = new Map(placed.map(node => [node.slug, node]))
    context.strokeStyle = 'rgba(140, 150, 170, .32)'
    context.lineWidth = 1 / view.scale
    context.beginPath()
    for (const edge of edges) {
      const from = bySlug.get(edge.source)
      const to = bySlug.get(edge.target)
      if (!from || !to)
        continue
      context.moveTo(from.x, from.y)
      context.lineTo(to.x, to.y)
    }
    context.stroke()
    const maxLinks = placed.reduce((max, node) => Math.max(max, node.link_count ?? 0), 1)
    for (const node of placed) {
      const ratio2 = 3 + Math.sqrt((node.link_count ?? 0) / maxLinks) * 9
      context.beginPath()
      context.fillStyle = typeColor(node.page_type)
      context.arc(node.x, node.y, ratio2, 0, Math.PI * 2)
      context.fill()
    }
    context.fillStyle = 'rgba(60, 68, 84, .85)'
    context.font = `${11 / view.scale}px system-ui, -apple-system, sans-serif`
    context.textAlign = 'center'
    for (const node of placed.slice(0, 60)) {
      if ((node.link_count ?? 0) < maxLinks * 0.45)
        continue
      context.fillText(node.title ?? node.slug, node.x, node.y + 14 / view.scale)
    }
    context.restore()
  }, [placed, edges, size.width, size.height])

  const nodeAt = (clientX, clientY) => {
    const canvas = canvasRef.current
    if (!canvas)
      return null
    const rect = canvas.getBoundingClientRect()
    const view = viewRef.current
    const x = (clientX - rect.left - view.x) / view.scale
    const y = (clientY - rect.top - view.y) / view.scale
    let found = null
    let best = Infinity
    for (const node of placed) {
      const distance = Math.hypot(node.x - x, node.y - y)
      if (distance < 12 && distance < best) {
        best = distance
        found = node
      }
    }
    return found
  }

  return h('div', { className: 'cwkb-graph-wrap' },
    h('canvas', {
      ref: canvasRef,
      className: 'cwkb-graph-canvas',
      onWheel: (event) => {
        event.preventDefault()
        const view = viewRef.current
        const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12
        view.scale = Math.min(4, Math.max(0.2, view.scale * factor))
      },
      onMouseDown: (event) => {
        dragRef.current = { x: event.clientX, y: event.clientY, moved: false }
      },
      onMouseMove: (event) => {
        const drag = dragRef.current
        if (drag) {
          const view = viewRef.current
          view.x += event.clientX - drag.x
          view.y += event.clientY - drag.y
          drag.x = event.clientX
          drag.y = event.clientY
          drag.moved = true
          setTip(null)
          return
        }
        const node = nodeAt(event.clientX, event.clientY)
        if (node) {
          const canvas = canvasRef.current
          const rect = canvas.getBoundingClientRect()
          setTip({ node, x: event.clientX - rect.left, y: event.clientY - rect.top })
        }
        else {
          setTip(null)
        }
      },
      onMouseUp: (event) => {
        const drag = dragRef.current
        dragRef.current = null
        if (drag?.moved)
          return
        const node = nodeAt(event.clientX, event.clientY)
        if (node)
          onSelect(node.slug)
      },
      onMouseLeave: () => {
        dragRef.current = null
        setTip(null)
      },
    }),
    tip
      ? h('div', { className: 'cwkb-graph-tip', style: { left: `${tip.x}px`, top: `${tip.y}px` } }, `${tip.node.title ?? tip.node.slug} · ${tip.node.page_type ?? ''}`)
      : null,
  )
}

/** The graph tab: the knowledge base's link graph, plus an entity lookup. */
function GraphTab(props) {
  const { base, t } = props
  const [graph, setGraph] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [query, setQuery] = useState('')
  const [entity, setEntity] = useState(null)
  const [entityError, setEntityError] = useState('')
  const [legend] = useState(WIKI_TYPES)

  useEffect(() => {
    if (!base?.id)
      return undefined
    let cancelled = false
    setLoading(true)
    bridgeRead('wiki-graph', { knowledgeBaseId: base.id })
      .then(value => {
        if (cancelled)
          return
        setGraph({ nodes: value.nodes ?? [], edges: value.edges ?? [] })
        setError('')
      })
      .catch(failure => {
        if (!cancelled) {
          setGraph(null)
          setError(failure?.message ?? String(failure))
        }
      })
      .finally(() => {
        if (!cancelled)
          setLoading(false)
      })
    return () => { cancelled = true }
  }, [base?.id])

  const searchEntity = () => {
    if (!base?.id || query.trim() === '')
      return
    setEntityError('')
    bridgeRead('graph-search', { knowledgeBaseId: base.id, query: query.trim() })
      .then(value => setEntity(value))
      .catch(failure => setEntityError(failure?.message ?? String(failure)))
  }

  const nodes = graph?.nodes ?? []
  const edges = graph?.edges ?? []
  const filter = String(props.search ?? '').trim().toLowerCase()
  const shown = filter === ''
    ? nodes
    : nodes.filter(node => String(node.title ?? '').toLowerCase().includes(filter) || String(node.slug ?? '').toLowerCase().includes(filter))
  const shownSlugs = new Set(shown.map(node => node.slug))
  const shownEdges = edges.filter(edge => shownSlugs.has(edge.source) && shownSlugs.has(edge.target))
  return h('div', { className: 'cwkb-detail-pane', style: { flex: '1 1 auto' } },
    h('div', { className: 'cwkb-graph-toolbar' },
      h('input', {
        className: 'cwkb-panel-search',
        type: 'search',
        value: query,
        placeholder: t('graph.search'),
        'aria-label': t('graph.search'),
        onChange: event => setQuery(event.target.value),
        onKeyDown: (event) => {
          if (event.key === 'Enter')
            searchEntity()
        },
      }),
      h('button', { type: 'button', className: 'cwkb-panel-button', onClick: searchEntity }, t('graph.entityGraph')),
      h('span', { className: 'cwkb-row-meta' }, t('graph.hint')),
    ),
    error
      ? h(Notice, { kind: 'error' }, error)
      : null,
    entityError
      ? h(Notice, { kind: 'error' }, entityError)
      : null,
    entity
      ? h('div', { className: 'cwkb-list-scroll', style: { maxHeight: '180px', borderBottom: '.5px solid var(--dsw-alias-border-l2)' } },
        h('div', { className: 'cwkb-section-title' }, t('graph.nodes', { count: (entity.entities ?? []).length })),
        (entity.entities ?? []).map(item => h('div', { key: item.id, className: 'cwkb-row-meta' }, `${item.name} · ${item.knowledge_id ?? ''}`)),
      )
      : null,
    h('div', { style: { display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 16px' } },
      h('span', { className: 'cwkb-row-meta' }, t('graph.nodes', { count: shown.length })),
      h('span', { className: 'cwkb-row-meta' }, t('graph.edges', { count: shownEdges.length })),
    ),
    loading
      ? h('div', { className: 'cwkb-center' }, t('common.loading'))
      : shown.length === 0
        ? h('div', { className: 'cwkb-center' }, t('graph.empty'))
        : h(GraphCanvas, {
          nodes: shown,
          edges: shownEdges,
          onSelect: (slug) => {
            setQuery(slug)
          },
        }),
    h('div', { className: 'cwkb-graph-legend' },
      legend.map(type => h('div', { key: type, className: 'cwkb-graph-legend-row' },
        h('span', { className: 'cwkb-graph-dot', style: { background: typeColor(type) } }),
        h('span', null, t(`graph.legend.${type}`)),
      )),
    ),
  )
}

/** The gallery tab: the image assets of a knowledge base. */
function GalleryTab(props) {
  const { base, t } = props
  const [images, setImages] = useState(null)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [urls, setUrls] = useState({})
  const [lightbox, setLightbox] = useState(null)

  useEffect(() => {
    if (!base?.id)
      return undefined
    let cancelled = false
    setLoading(true)
    bridgeRead('gallery', { knowledgeBaseId: base.id, page: 1, pageSize: 60 })
      .then(value => {
        if (cancelled)
          return
        const list = Array.isArray(value.images) ? value.images : []
        setImages(list)
        setTotal(typeof value.total === 'number' ? value.total : list.length)
        setError('')
      })
      .catch(failure => {
        if (!cancelled)
          setError(failure?.message ?? String(failure))
      })
      .finally(() => {
        if (!cancelled)
          setLoading(false)
      })
    return () => { cancelled = true }
  }, [base?.id])

  useEffect(() => {
    const list = images ?? []
    if (list.length === 0)
      return undefined
    let cancelled = false
    const created = []
    Promise.all(list.map(async (image) => {
      const path = image.originalUrl || image.url
      if (!path)
        return null
      if (/^https?:\/\//i.test(path))
        return { id: image.id, url: path }
      const file = await bridgeBlob(path)
      created.push(file.url)
      return { id: image.id, url: file.url }
    }))
      .then(entries => {
        if (cancelled) {
          for (const url of created)
            URL.revokeObjectURL(url)
          return
        }
        const map = {}
        for (const entry of entries) {
          if (entry)
            map[entry.id] = entry.url
        }
        setUrls(current => ({ ...current, ...map }))
      })
      .catch(() => {
        // A single unreadable asset must not empty the gallery.
      })
    return () => { cancelled = true }
  }, [images])

  const list = (images ?? []).filter((image) => {
    const filter = String(props.search ?? '').trim().toLowerCase()
    if (filter === '')
      return true
    return [image.caption, image.title, image.ocrText, image.knowledgeId]
      .some(value => String(value ?? '').toLowerCase().includes(filter))
  })
  return h('div', { className: 'cwkb-detail-pane', style: { flex: '1 1 auto', overflow: 'auto' } },
    h('div', { className: 'cwkb-list-head' },
      h('span', null, t('common.total', { count: total })),
      h('span', { style: { marginLeft: 'auto' } }, t('gallery.hint')),
    ),
    error ? h(Notice, { kind: 'error' }, error) : null,
    loading && list.length === 0 ? h(Notice, null, t('gallery.loading')) : null,
    !loading && list.length === 0 ? h(Notice, null, t('gallery.empty')) : null,
    h('div', { className: 'cwkb-gallery' },
      list.map(image => h('button', {
        key: image.id,
        type: 'button',
        className: 'cwkb-gallery-item',
        onClick: () => setLightbox(image),
      },
      urls[image.id]
        ? h('img', { className: 'cwkb-gallery-image', src: urls[image.id], alt: image.caption || image.title || '' })
        : h('div', { className: 'cwkb-gallery-image' }),
      h('div', { className: 'cwkb-gallery-caption' }, image.caption || image.title || image.knowledgeId || '—'),
      )),
    ),
    lightbox
      ? h('div', {
        className: 'cwkb-lightbox',
        onClick: () => setLightbox(null),
      },
      h('div', { className: 'cwkb-lightbox-inner', onClick: event => event.stopPropagation() },
        urls[lightbox.id]
          ? h('img', { className: 'cwkb-lightbox-image', src: urls[lightbox.id], alt: lightbox.caption || '' })
          : null,
        h('div', { className: 'cwkb-lightbox-bar' },
          h('span', null, lightbox.caption || lightbox.title || ''),
          lightbox.knowledgeId ? h('span', null, `${t('gallery.source')}: ${lightbox.knowledgeId}`) : null,
          h('button', {
            type: 'button',
            className: 'cwkb-panel-button cwkb-lightbox-close',
            onClick: () => setLightbox(null),
          }, t('common.close')),
        ),
      ))
      : null,
  )
}

/**
 * The panel page: the global panel the sidebar entry opens.
 * @param {object} props - the panel's own props; `t` translates its copy.
 * @returns {object} the rendered panel.
 */
function KnowledgePanelPage(props) {
  const t = props.t
  const ctx = props.ctx
  const [bases, setBases] = useState(null)
  const [baseId, setBaseId] = useState('')
  const [tab, setTab] = useState('docs')
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [revision, setRevision] = useState(0)

  // A language switch must repaint the panel's copy.
  useEffect(() => {
    const locale = ctx?.locale
    if (!locale?.subscribe)
      return undefined
    const off = locale.subscribe(() => setRevision(current => current + 1))
    return () => {
      if (typeof off === 'function')
        off()
    }
  }, [ctx])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    bridgeRead('knowledge-bases', {})
      .then(value => {
        if (cancelled)
          return
        const list = Array.isArray(value.knowledgeBases) ? value.knowledgeBases : []
        setBases(list)
        setBaseId(current => (current !== '' && list.some(base => base.id === current) ? current : (list[0]?.id ?? '')))
        setError('')
      })
      .catch(failure => {
        if (!cancelled) {
          setBases([])
          setError(failure?.message ?? String(failure))
        }
      })
      .finally(() => {
        if (!cancelled)
          setLoading(false)
      })
    return () => { cancelled = true }
  }, [revision])

  const base = (bases ?? []).find(candidate => candidate.id === baseId) ?? null
  const searchPlaceholder = tab === 'wiki' ? t('wiki.search') : t('header.search')

  return h('div', { className: 'cwkb-panel' },
    h(PanelHeader, {
      bases: bases ?? [],
      baseId,
      onBaseChange: setBaseId,
      search,
      onSearch: setSearch,
      onRefresh: () => setRevision(current => current + 1),
      loading,
      searchPlaceholder,
      t,
    }),
    h(PanelTabs, { tab, onTab: setTab, t }),
    error
      ? h(Notice, { kind: 'error' }, `${t('error.title')}: ${error}`)
      : null,
    bases === null
      ? h('div', { className: 'cwkb-center' }, t('common.loading'))
      : base === null
        ? h('div', { className: 'cwkb-center' }, t('common.empty'))
        : tab === 'docs'
          ? h(DocsTab, { base, search, t })
          : tab === 'wiki'
            ? h(WikiTab, { base, search, t })
            : tab === 'graph'
              ? h(GraphTab, { base, t })
              : h(GalleryTab, { base, t }),
  )
}
