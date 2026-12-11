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

/** The file badge of one document: a page in the colour of its type. */
function FileIcon(props) {
  return h(FileTypeIcon, { fileType: props?.fileType, size: props?.size })
}

/** The glyph that carries a notice's tone, so the tone is not colour alone. */
const NOTICE_ICONS = {
  error: 'circleAlert',
  warning: 'triangleAlert',
  success: 'circleCheck',
  info: 'info',
}

/** A short notice used for empty and error states. */
function Notice(props) {
  const kind = props?.kind ?? 'info'
  return h('div', { className: 'cwkb-notice', 'data-kind': kind },
    h(Icon, { name: NOTICE_ICONS[kind] ?? 'info', size: 'md', className: 'cwkb-notice-icon' }),
    props?.children)
}

/** The glyph of an empty state, from the icon set. */
function EmptyGlyph(props) {
  // The empty states speak of a "document"; the icon set calls that glyph
  // "file", so the name is translated here rather than duplicated there.
  const kind = props?.kind ?? 'folder'
  return h(Icon, { name: kind === 'document' ? 'file' : kind, size: 'lg' })
}

/**
 * An empty state: the glyph of what is missing, a line that names it and a
 * hint that says what to do next. A blank screen leaves the user guessing.
 * @param {object} props - the component's properties.
 * @returns {object} the React element of the empty state.
 */
function EmptyState(props) {
  const { kind, title, hint, action } = props
  return h('div', { className: 'cwkb-empty' },
    h('div', { className: 'cwkb-empty-box' },
      h('span', { className: 'cwkb-empty-icon' }, h(EmptyGlyph, { kind })),
      h('span', { className: 'cwkb-empty-title' }, title),
      hint ? h('span', { className: 'cwkb-empty-hint' }, hint) : null,
      action ?? null,
    ),
  )
}

/**
 * The placeholder cards of the folder list, shown while it is still loading.
 * They are shaped like the real cards, so the layout does not jump when the
 * knowledge bases arrive.
 * @param {object} props - the component's properties; `count` is the number of
 * placeholders to draw.
 * @returns {object} the React element of the placeholders.
 */
function KnowledgeBaseSkeletons(props) {
  const count = typeof props?.count === 'number' ? props.count : 6
  return h('div', { className: 'cwkb-kb-grid', 'aria-hidden': 'true' },
    Array.from({ length: count }, (unused, index) => h('div', { key: index, className: 'cwkb-skeleton-card' },
      h('span', { className: 'cwkb-skeleton cwkb-skeleton-head' }),
      h('span', { className: 'cwkb-skeleton cwkb-skeleton-line' }),
      h('span', { className: 'cwkb-skeleton cwkb-skeleton-line' }),
      h('span', { className: 'cwkb-skeleton cwkb-skeleton-foot' }),
    )),
  )
}

/**
 * The placeholder rows of the document list, shown while it is still loading.
 * @param {object} props - the component's properties; `count` is the number of
 * placeholders to draw.
 * @returns {object} the React element of the placeholders.
 */
function DocumentSkeletons(props) {
  const count = typeof props?.count === 'number' ? props.count : 6
  return h('div', { 'aria-hidden': 'true' },
    Array.from({ length: count }, (unused, index) => h('div', { key: index, className: 'cwkb-skeleton-row' },
      h('span', { className: 'cwkb-skeleton cwkb-skeleton-icon' }),
      h('span', { className: 'cwkb-skeleton-main' },
        h('span', { className: 'cwkb-skeleton cwkb-skeleton-line' }),
        h('span', { className: 'cwkb-skeleton cwkb-skeleton-line' }),
      ),
    )),
  )
}

/**
 * The small dialog the panel uses for the two text-driven imports: a web
 * address and a Markdown document typed in place.
 * @param {object} props - the component's properties.
 * @returns {object} the React element of the dialog.
 */
function PanelModal(props) {
  const { title, onClose, children, footer } = props
  const dialogRef = useRef(null)
  // Escape closes the dialog. A dialog that can only be closed with the mouse
  // is a dialog that keeps a keyboard reader inside it.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== 'Escape')
        return
      event.stopPropagation()
      onClose?.()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])
  // The dialog takes the focus when it opens and gives it back when it closes,
  // so the tab order starts inside the dialog and returns to the page after.
  useEffect(() => {
    const previous = document.activeElement
    dialogRef.current?.focus()
    return () => {
      if (previous && typeof previous.focus === 'function')
        previous.focus()
    }
  }, [])
  return h('div', { className: 'cwkb-modal-mask', onClick: onClose },
    h('div', {
      ref: dialogRef,
      className: props.className === undefined ? 'cwkb-modal' : `cwkb-modal ${props.className}`,
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': title,
      tabIndex: -1,
      onClick: event => event.stopPropagation(),
    },
      h('div', { className: 'cwkb-modal-head' },
        h('h3', { className: 'cwkb-modal-title' }, title),
        h('button', {
          type: 'button',
          className: 'cwkb-panel-button cwkb-modal-close',
          title: props.t?.('common.close'),
          'aria-label': props.t?.('common.close'),
          onClick: onClose,
        }, h(Icon, { name: 'close', size: 'md' })),
      ),
      h('div', { className: 'cwkb-modal-body' }, children),
      footer ? h('div', { className: 'cwkb-modal-foot' }, footer) : null,
    ))
}

/** The panel's toolbar row: where the panel is, what it searches, what it does. */
function PanelHeader(props) {
  const { bases, base, baseId, onBaseChange, onBack, search, onSearch, onRefresh, loading, t } = props
  return h('div', { className: 'cwkb-panel-header' },
    // With a knowledge base open the picker is the heading, and the path back to
    // the list is a breadcrumb root rather than a second button with a label:
    // "知识库列表" next to the name of the base says the same thing twice.
    base
      ? h('div', { className: 'cwkb-crumb' },
        h('button', {
          type: 'button',
          className: 'cwkb-crumb-root',
          title: t('kb.back'),
          'aria-label': t('kb.back'),
          onClick: onBack,
        }, h(Icon, { name: 'chevronLeft', size: 'md' }), t('panel.label')),
        h(Icon, { name: 'chevronRight', size: 'sm', className: 'cwkb-crumb-sep' }),
        h('select', {
          className: 'cwkb-panel-select cwkb-panel-select-heading',
          value: baseId,
          'aria-label': t('header.base'),
          onChange: event => onBaseChange(event.target.value),
        }, bases.map(candidate => h('option', { key: candidate.id, value: candidate.id }, candidate.name || candidate.id))),
      )
      : h('h2', { className: 'cwkb-panel-title' }, t('panel.label')),
    h('input', {
      className: 'cwkb-panel-search',
      type: 'search',
      value: search,
      placeholder: props.searchPlaceholder ?? t('header.search'),
      'aria-label': props.searchPlaceholder ?? t('header.search'),
      onChange: event => onSearch(event.target.value),
    }),
    h('span', { className: 'cwkb-panel-spacer' }),
    h('div', { className: 'cwkb-panel-actions' },
      props.actions ?? null,
      h('button', {
        type: 'button',
        className: 'cwkb-panel-button cwkb-panel-button-ghost',
        disabled: loading,
        'aria-busy': loading ? 'true' : undefined,
        onClick: onRefresh,
      }, h(Icon, { name: 'refresh', size: 'md' }), t('header.refresh')),
    ),
  )
}

/** The folder glyph of a knowledge base card. */
function FolderIcon(props) {
  return h(Icon, { name: props?.name ?? 'folder', size: props?.size ?? 20 })
}

/** The capability row of one knowledge base: an icon and a word per capability. */
function CapabilityBadges(props) {
  const { base, t } = props
  const capabilities = base?.capabilities ?? {}
  const order = [
    ['wiki', 'kb.cap.wiki', 'book'],
    ['graph', 'kb.cap.graph', 'network'],
    ['vector', 'kb.cap.vector', 'radar'],
    ['keyword', 'kb.cap.keyword', 'hash'],
    ['faq', 'kb.cap.faq', 'quote'],
  ]
  return order
    .filter(([key]) => capabilities[key] === true)
    .map(([key, label, icon]) => h('span', { key, className: 'cwkb-cap', 'data-key': key, title: t(label) },
      h(Icon, { name: icon, size: 'xs' }), t(label)))
}

/**
 * The strip above the grid: what the workspace holds, before the grid says
 * which one to open.
 *
 * A grid of folders answers "which one do I want" and nothing else, so a
 * workspace of six bases and one of six hundred look the same from the first
 * screen. These three figures are the panel's only summary, and they are
 * computed from the list the panel already has — no extra request.
 * @param {object} props - `bases` is the list, `t` the locale function.
 * @returns {object} the rendered strip.
 */
function KnowledgeOverview(props) {
  const { bases, t } = props
  const list = bases ?? []
  const documents = list.reduce((sum, base) => sum + (Number(base?.knowledgeCount) || 0), 0)
  const unready = list.filter(base => (base?.embeddingModelId ?? '') === '').length
  return h('div', { className: 'cwkb-overview' },
    h('div', { className: 'cwkb-stat' },
      h('span', { className: 'cwkb-stat-icon', 'aria-hidden': true }, h(Icon, { name: 'library', size: 'sm' })),
      h('span', { className: 'cwkb-stat-value' }, String(list.length)),
      h('span', { className: 'cwkb-stat-label' }, t('kb.overview.bases')),
    ),
    h('div', { className: 'cwkb-stat' },
      h('span', { className: 'cwkb-stat-icon', 'aria-hidden': true }, h(Icon, { name: 'fileText', size: 'sm' })),
      h('span', { className: 'cwkb-stat-value' }, String(documents)),
      h('span', { className: 'cwkb-stat-label' }, t('kb.overview.documents')),
    ),
    h('div', { className: 'cwkb-stat', 'data-tone': unready > 0 ? 'warning' : 'success' },
      h('span', { className: 'cwkb-stat-icon', 'aria-hidden': true },
        h(Icon, { name: unready > 0 ? 'triangleAlert' : 'circleCheck', size: 'sm' })),
      h('span', { className: 'cwkb-stat-value' }, String(unready > 0 ? unready : list.length - unready)),
      h('span', { className: 'cwkb-stat-label' }, unready > 0 ? t('kb.overview.unready') : t('kb.overview.ready')),
      // The other two numbers explain themselves. This one does not: a base
      // without an embedding model cannot parse anything, and that is worth a
      // line of its own.
      unready > 0 ? h('span', { className: 'cwkb-stat-hint' }, t('kb.overview.unreadyHint')) : null,
    ),
  )
}

/**
 * The first screen of the panel: the knowledge bases themselves, shown as
 * folders. Opening one enters the documents, wiki, graph and gallery of that
 * knowledge base, the way the WeKnora knowledge base page works.
 */
function KnowledgeBaseGrid(props) {
  const { bases, keyword, onOpen, onAction, onCreate, onRepair, onSettings, repairing, t } = props
  const needle = (keyword ?? '').trim().toLowerCase()
  const list = (bases ?? []).filter(base => needle === ''
    || `${base?.name ?? ''} ${base?.description ?? ''}`.toLowerCase().includes(needle))
  return h('div', { className: 'cwkb-kb-wrap' },
    needle === '' ? h(KnowledgeOverview, { bases: bases ?? [], t }) : null,
    h('div', { className: 'cwkb-kb-toolbar' },
      h('span', null, t('common.total', { count: list.length })),
      h('span', { className: 'cwkb-panel-spacer' }),
      h('button', {
        type: 'button',
        className: 'cwkb-panel-button cwkb-panel-button-primary',
        onClick: onCreate,
      }, h(Icon, { name: 'plus', size: 'md' }), t('kb.new')),
    ),
    list.length === 0
      ? h(EmptyState, {
        kind: 'folder',
        title: t('kb.empty'),
        hint: needle === '' ? t('kb.emptyHint') : null,
      })
      : h('div', { className: 'cwkb-kb-grid' },
        list.map(base => h('div', {
          key: base.id,
          className: 'cwkb-kb-card',
          onClick: () => onOpen(base.id),
        },
          h('button', {
            type: 'button',
            className: 'cwkb-kb-card-open',
            title: t('kb.open'),
            onClick: event => {
              event.stopPropagation()
              onOpen(base.id)
            },
          },
            h('div', { className: 'cwkb-kb-card-head' },
              h('span', {
                className: 'cwkb-kb-icon-tile',
                // The tile takes the colour of the kind of base, so the grid
                // can be read by shape and colour before any name is read.
                'data-base': String(base?.type ?? '') === 'faq' ? 'faq' : 'document',
              }, h(FolderIcon, { size: 'lg', name: String(base?.type ?? '') === 'faq' ? 'message' : 'library' })),
              h('span', { className: 'cwkb-kb-name' }, base.name || base.id),
            ),
            // No description, no line: a placeholder costs a line on every
            // card of a library whose bases were never given one, and says
            // nothing the missing text did not.
            base.description
              ? h('div', { className: 'cwkb-kb-desc' }, base.description)
              : null,
          ),
          // The warning sits between the description and the facts, and it is a
          // sibling of the card's button rather than a child of it: a button
          // inside a button is invalid, and the repair has to be clickable
          // without opening the base. The card itself carries the click, so the
          // whole card still opens.
          (base.embeddingModelId ?? '') === ''
            ? h('div', { className: 'cwkb-kb-warn' },
              h(Icon, { name: 'triangleAlert', size: 'sm' }),
              h('span', null, t('kb.modelMissingShort')),
              onRepair
                ? h('button', {
                  type: 'button',
                  className: 'cwkb-panel-button',
                  disabled: repairing === true,
                  onClick: event => {
                    event.stopPropagation()
                    onRepair(base)
                  },
                }, repairing === true ? t('common.loading') : t('kb.repair'))
                : null,
            )
            : null,
          h('div', { className: 'cwkb-kb-meta' },
            // A FAQ base keeps one pseudo record, so a document count would
            // read as "1 document" and promise a file that is not there.
            h('span', { className: 'cwkb-kb-count' },
              h(Icon, { name: String(base?.type ?? '') === 'faq' ? 'message' : 'fileText', size: 'xs' }),
              String(base?.type ?? '') === 'faq' ? t('kb.faqType') : t('kb.documents', { count: base.knowledgeCount ?? 0 })),
            h('span', { className: 'cwkb-panel-spacer' }),
            h('span', { className: 'cwkb-kb-ops' }, h(CapabilityBadges, { base, t })),
          ),
          h('div', { className: 'cwkb-kb-card-tools' },
            // The settings of a knowledge base have their own entrance: they
            // are not an operation on the base but the configuration of it,
            // and they are reached without opening the base at all.
            h('button', {
              type: 'button',
              className: 'cwkb-row-more',
              title: t('kbSettings.entry'),
              'aria-label': t('kbSettings.entry'),
              onClick: event => {
                event.stopPropagation()
                onSettings?.(base)
              },
            }, h(Icon, { name: 'settings', size: 'md' })),
            h('button', {
              type: 'button',
              className: 'cwkb-row-more',
              'aria-label': t('kb.manage'),
              onClick: event => {
                event.stopPropagation()
                onAction?.(base)
              },
            }, h(Icon, { name: 'more', size: 'md' })),
          ),
        )),
      ),
  )
}

/**
 * The storage quota of the workspace, pinned to the bottom of the panel.
 *
 * The quota lives on the service: it reports how much of the workspace
 * allowance the documents already take, which the panel cannot work out from
 * the document list alone.
 * @param {object} props - the component's props.
 * @returns {object} the rendered footer.
 */
function UsageFooter(props) {
  const { revision, t } = props
  const [account, setAccount] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    bridgeRead('account', {})
      .then(value => {
        if (!live)
          return
        setAccount(value?.account ?? null)
        setFailed(false)
      })
      .catch(() => {
        if (live)
          setFailed(true)
      })
    return () => {
      live = false
    }
  }, [revision])
  if (failed)
    return h('div', { className: 'cwkb-panel-footer' },
      h('span', { className: 'cwkb-foot-label' }, t('kb.quota', '空间额度')),
      h('span', { className: 'cwkb-hint' }, t('kb.quotaUnavailable', '暂时读不到额度')))
  if (!account)
    return null
  const quota = Number(account.storageQuota) || 0
  const used = Number(account.storageUsed) || 0
  const percent = quota > 0 ? Math.min(100, Math.max(0, (used / quota) * 100)) : 0
  return h('div', { className: 'cwkb-panel-footer' },
    h('span', { className: 'cwkb-foot-label' }, t('kb.quota', '空间额度')),
    h('span', { className: 'cwkb-foot-meter' },
      h('span', { className: 'cwkb-foot-meter-fill', style: { width: `${percent.toFixed(1)}%` } })),
    h('span', { className: 'cwkb-foot-value' }, `${formatSize(used)} / ${formatSize(quota)}`),
    h('span', { className: 'cwkb-foot-percent' }, `${percent < 1 && percent > 0 ? '<1' : percent.toFixed(0)}%`),
    h('span', { className: 'cwkb-panel-spacer' }),
    account.tenantName ? h('span', { className: 'cwkb-hint' }, account.tenantName) : null)
}

/** The tab row of the panel. */
function PanelTabs(props) {
  const { tab, onTab, t } = props
  // A FAQ knowledge base holds entries, not documents, so it gets its own
  // two tabs rather than the five of a document base.
  const tabs = props.tabs ?? [
    ['docs', t('tab.docs'), 'fileText'],
    ['wiki', t('tab.wiki'), 'book'],
    ['graph', t('tab.graph'), 'network'],
    ['gallery', t('tab.gallery'), 'image'],
    ['search', t('tab.search'), 'search'],
  ]
  return h('div', { className: 'cwkb-tabs', role: 'tablist' },
    tabs.map(([id, label, icon]) => h('button', {
      key: id,
      type: 'button',
      role: 'tab',
      className: 'cwkb-tab',
      'aria-selected': tab === id ? 'true' : 'false',
      onClick: () => onTab(id),
    }, h(Icon, { name: icon, size: 'md' }), label)),
  )
}

/**
 * The tabs a knowledge base offers.
 *
 * A FAQ knowledge base holds question and answer entries, so the document
 * list has nothing to show: it would offer the single pseudo record such a
 * base keeps and hide every entry behind it.
 * @param {object} base - the open knowledge base.
 * @param {Function} t - the locale function.
 * @returns {Array<Array>} the tabs: an id, a label and an icon.
 */
function panelTabsOf(base, t) {
    if (String(base?.type ?? '') === 'faq')
        return [['faq', t('tab.faq'), 'textQuote'], ['faqSearch', t('tab.faqSearch'), 'search']]
    // A tab the base cannot fill stays out of the row: a wiki tab on a
    // base with wiki indexing off, a graph tab with no extractor, a gallery
    // with no image pipeline — each is an empty page the reader has to
    // discover is empty by opening it.
    const caps = base?.capabilities ?? {}
    const images = String(base?.imageProcessingConfig?.model_id ?? '') !== ''
    return [
        ['docs', t('tab.docs'), 'fileText'],
        ...(caps.wiki === true ? [['wiki', t('tab.wiki'), 'book']] : []),
        ...(caps.graph === true ? [['graph', t('tab.graph'), 'network']] : []),
        ...(images ? [['gallery', t('tab.gallery'), 'image']] : []),
        ['search', t('tab.search'), 'search'],
    ]
}

/**
 * Render a Word document in the browser.
 *
 * The renderer is the vendored `docx-preview`, which turns the `.docx` zip
 * into HTML the panel can show. It needs a container in the document, so the
 * component keeps one and fills it once the file arrives.
 * @param {object} props - the component's properties.
 * @returns {object} the React element of the preview.
 */
function DocxPreview(props) {
  const { blob, t } = props
  const container = useRef(null)
  const styles = useRef(null)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const target = container.current
    const renderer = DOCX_PREVIEW_LIB?.DOCX_PREVIEW
    if (!target || !blob)
      return undefined
    if (!renderer?.renderAsync) {
      setError(t('docs.noNativePreview'))
      return undefined
    }
    let cancelled = false
    target.innerHTML = ''
    if (styles.current)
      styles.current.innerHTML = ''
    setReady(false)
    setError('')
    renderer.renderAsync(blob, target, styles.current ?? undefined, {
      inWrapper: true,
      breakPages: true,
      renderHeaders: true,
      renderFooters: true,
      renderFootnotes: true,
      renderEndnotes: true,
      renderChanges: false,
      useBase64URL: true,
    })
      .then(() => {
        if (!cancelled)
          setReady(true)
      })
      .catch(failure => {
        if (!cancelled)
          setError(failure?.message ?? String(failure))
      })
    return () => {
      cancelled = true
    }
  }, [blob, t])

  return h('div', { className: 'cwkb-preview-docx' },
    error ? h(Notice, { kind: 'error' }, error) : null,
    !error && !ready ? h('div', { className: 'cwkb-center' }, t('common.loading')) : null,
    h('div', { ref: styles, className: 'cwkb-preview-docx-styles' }),
    h('div', { ref: container, className: 'cwkb-preview-docx-body' }),
  )
}


/** The wiki tab: the generated pages of a knowledge base and their index. */
function WikiTab(props) {
  const { base, t } = props
  /** The wiki search box keeps its own state; the panel's search prop seeds it. */
  const [keyword, setKeyword] = useState(() => String(props.search ?? '').trim())
  useEffect(() => {
    setKeyword(String(props.search ?? '').trim())
  }, [props.search])
  const [pages, setPages] = useState(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [stats, setStats] = useState(null)
  const [index, setIndex] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  /** The wiki dialogs: the editor, the history, the link check, the delete. */
  const [dialog, setDialog] = useState('')
  /** The message a finished dialog leaves behind. */
  const [notice, setNotice] = useState('')
  /** Bumped after a write, so the page list reloads. */
  const [reload, setReload] = useState(0)
  /** The official wiki browser splits the tree into 知识 / 摘要. */
  const [viewMode, setViewMode] = useState('knowledge')
  /** Expanded category groups in the tree view, like the official wiki browser. */
  const [expanded, setExpanded] = useState(() => new Set())
  /** The index page shows first, like the official browser does. */
  const [indexOpened, setIndexOpened] = useState(false)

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
  }, [base?.id, page, keyword, reload])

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
        // The official browser opens on the index page; so do we, once.
        if (!cancelled && !indexOpened && base?.id) {
          setIndexOpened(true)
          bridgeRead('wiki-page', { knowledgeBaseId: base.id, slug: 'index' })
            .then(loaded => setSelected(loaded.page ?? null))
            .catch(() => {})
        }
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

  // A page can also be opened from another tab, for instance by clicking a
  // node of the graph.
  useEffect(() => {
    const slug = props.openSlug
    if (!slug)
      return
    openPage(slug)
  }, [props.openSlug, base?.id])

  const list = pages ?? []
  /** The index groups the tree walks; empty until the index call lands. */
  const groups = Array.isArray(index?.groups) ? index.groups : []
  /** Official-style tree: 知识 = every non-summary page bucketed by its
   * category_path; 摘要 = the summary pages flat. */
  const knowledgeItems = []
  const summaryItems = []
  for (const group of groups) {
    for (const item of group.items ?? []) {
      if (group.type === 'summary')
        summaryItems.push(item)
      else
        knowledgeItems.push({
          ...item,
          category: (Array.isArray(item.category_path) && item.category_path[0]) || wikiTypeLabel(t, group.type) || t('wiki.type.other'),
        })
    }
  }
  /** Category buckets keep first-seen order, like the official directory. */
  const categoryOrder = []
  const categoryMap = new Map()
  for (const item of knowledgeItems) {
    if (!categoryMap.has(item.category)) {
      categoryMap.set(item.category, [])
      categoryOrder.push(item.category)
    }
    categoryMap.get(item.category).push(item)
  }
  const searching = keyword !== ''
  /** One shared row renderer for flat lists (search results, summaries). */
  const wikiRow = (item) => h('button', {
    key: item.slug,
    type: 'button',
    className: 'cwkb-row',
    'aria-selected': selected?.slug === item.slug ? 'true' : 'false',
    onClick: () => openPage(item.slug),
  },
    h('span', {
      className: 'cwkb-graph-dot',
      style: { background: typeColor(item.pageType || (item.slug || '').split('/')[0]), width: '9px', height: '9px' },
    }),
    h('span', { className: 'cwkb-row-main' },
      h('span', { className: 'cwkb-row-title' }, item.title || item.slug),
      h('span', { className: 'cwkb-row-meta' }, item.summary ?? ''),
    ),
  )
  // An unconfigured feature is not a failure to report in red: the service says
  // so in plain words, and the tab says what would turn it on.
  if (featureDisabled(error))
    return h('div', { className: 'cwkb-panel-body' },
      h(EmptyState, {
        kind: 'document',
        title: t('wiki.disabled'),
        hint: t('wiki.disabledHint'),
      }),
    )

  return h('div', { className: 'cwkb-panel-body' },
    h('div', { className: 'cwkb-list-pane' },
      h('div', { className: 'cwkb-list-scroll', 'aria-label': t('wiki.list') },
        h('button', {
          type: 'button',
          className: 'cwkb-wiki-index-entry' + (selected?.slug === 'index' ? ' active' : ''),
          onClick: () => openPage('index'),
        },
          h('span', { className: 'cwkb-wiki-index-icon', 'aria-hidden': true }, h(Icon, { name: 'listTree', size: 'sm' })),
          t('wiki.type.index'),
        ),
        h('div', { className: 'cwkb-wiki-mode-tabs', role: 'tablist' },
          h('button', {
            type: 'button',
            role: 'tab',
            className: 'cwkb-wiki-mode-tab' + (viewMode === 'knowledge' ? ' active' : ''),
            'aria-selected': viewMode === 'knowledge' ? 'true' : 'false',
            onClick: () => setViewMode('knowledge'),
          }, t('wiki.filter.knowledge'), h('span', { className: 'cwkb-count' }, String(knowledgeItems.length))),
          h('button', {
            type: 'button',
            role: 'tab',
            className: 'cwkb-wiki-mode-tab' + (viewMode === 'summary' ? ' active' : ''),
            'aria-selected': viewMode === 'summary' ? 'true' : 'false',
            onClick: () => setViewMode('summary'),
          }, t('wiki.type.summary'), h('span', { className: 'cwkb-count' }, String(summaryItems.length))),
        ),
        h('div', { className: 'cwkb-wiki-search' },
          h('span', { className: 'cwkb-wiki-search-icon', 'aria-hidden': true }, h(Icon, { name: 'search', size: 'sm' })),
          h('input', {
            type: 'search',
            value: keyword,
            placeholder: t('wiki.searchPlaceholder'),
            'aria-label': t('wiki.searchPlaceholder'),
            onChange: event => setKeyword(event.target.value),
          })),
        searching
          ? (
            (() => {
              const pageCount = Math.max(1, Math.ceil(total / 50))
              return [
                !error && !loading && list.length === 0
                  ? h(EmptyState, { kind: 'document', title: t('wiki.empty') })
                  : null,
                ...list.map(wikiRow),
                h('nav', { className: 'cwkb-pager', 'aria-label': t('wiki.pager'), key: 'pager' },
                  h('button', {
                    type: 'button',
                    className: 'cwkb-panel-button',
                    disabled: page === 1 || loading,
                    onClick: () => setPage(current => current - 1),
                  }, t('common.previous')),
                  h('span', null, `${page} / ${pageCount}`),
                  h('button', {
                    type: 'button',
                    className: 'cwkb-panel-button',
                    disabled: page === pageCount || loading,
                    onClick: () => setPage(current => current + 1),
                  }, t('common.next')),
                ),
              ]
            })()
          )
          : viewMode === 'knowledge'
            ? (categoryOrder.length === 0 && !loading
                ? h(EmptyState, { kind: 'document', title: t('wiki.empty') })
                : categoryOrder.map(category => {
                    const open = expanded.has(category)
                    const items = categoryMap.get(category)
                    return h('div', { key: category, className: 'cwkb-wiki-group' },
                      h('button', {
                        type: 'button',
                        className: 'cwkb-wiki-group-head',
                        'aria-expanded': open,
                        onClick: () => setExpanded(current => {
                          const next = new Set(current)
                          if (next.has(category))
                            next.delete(category)
                          else
                            next.add(category)
                          return next
                        }),
                      },
                        h('span', { className: 'cwkb-wiki-caret' },
                          h(Icon, { name: open ? 'chevronDown' : 'chevronRight', size: 'sm' })),
                        h('span', { className: 'cwkb-row-title' }, category),
                        h('span', { className: 'cwkb-row-meta' }, String(items.length)),
                      ),
                      open
                        ? items.map(wikiRow)
                        : null,
                    )
                  }))
            : (summaryItems.length === 0 && !loading
                ? h(EmptyState, { kind: 'document', title: t('wiki.empty') })
                : summaryItems.map(wikiRow)),
      ),
    ),
    h('div', { className: 'cwkb-detail-pane', 'aria-label': t('wiki.detail') },
        error
          ? h(EmptyState, { kind: 'error', title: t('common.error'), text: error, action: h('button', { type: 'button', className: 'cwkb-panel-button', onClick: () => refresh() }, t('common.retry')) })
          : !index
            ? h(EmptyState, { kind: 'document', title: t('wiki.empty'), text: t('wiki.notIndexed') })
            : !selected
              ? h('div', { className: 'cwkb-wiki-empty-detail' },
                  h('p', t('wiki.selectHint')),
                )
              : loading
                ? h('div', { className: 'cwkb-wiki-detail-loading cwkb-center', role: 'status' },
                    h(Icon, { name: 'loader', size: 'lg' }), t('common.loading'))
                : !selected
                  ? h(EmptyState, { kind: 'empty', title: t('wiki.pageEmpty'), text: t('wiki.pageEmptyHint') })
                  : h('article', { className: 'cwkb-wiki-article' },
                      h('header', { className: 'cwkb-wiki-article-head' },
                        h('div', { className: 'cwkb-wiki-article-title' },
                          h('h2', null, selected.title),
                          selected.subtitle ? h('p', { className: 'cwkb-wiki-article-subtitle' }, selected.subtitle) : null,
                        ),
                        h('div', { className: 'cwkb-wiki-article-meta' },
                          h('span', {
                            className: 'cwkb-wiki-type-badge',
                            // The badge wears the colour of its page type, the
                            // same colour the type carries in the tree and in
                            // the graph: one page type, one colour, everywhere.
                            style: { '--cwkb-type-color': typeColor(selected.type || (selected.slug || '').split('/')[0]) },
                          }, h(Icon, { name: wikiTypeIcon(selected.type || (selected.slug || '').split('/')[0]), size: 'xs' }),
                            wikiTypeLabel(t, selected.type || (selected.slug || '').split('/')[0])),
                          h('span', { className: 'cwkb-wiki-article-path' }, selected.path),
                          h('span', { className: 'cwkb-wiki-article-updated' }, t('wiki.updatedAt', { time: formatTime(selected.updatedAt ?? selected.updated_at) })),
                          // The service keeps the index page off the graph
                          // canvas (it is a directory, not a subject), so
                          // the view-in-graph button only shows on pages
                          // the graph actually carries.
                          selected.slug && selected.slug !== 'index'
                            ? h('button', {
                                type: 'button',
                                className: 'cwkb-wiki-graph-btn',
                                title: t('wiki.viewInGraph'),
                                onClick: () => props.onViewGraph?.(selected.slug),
                              }, h(Icon, { name: 'waypoints', size: 'sm' }), t('wiki.viewInGraph'))
                            : null,
                        ),
                      ),
                      ...renderWikiText(selected.content, (slug) => openPage(slug)),
                    ),
      ),
    dialog === 'editor'
      ? h(WikiEditorDialog, {
        base,
        page: selected,
        onClose: () => setDialog(''),
        onDone: note => {
          setDialog('')
          setReload(current => current + 1)
          if (selected)
            openPage(selected.slug)
          setNotice(note)
        },
        onError: message => setError(message),
        t,
      })
      : null,
    dialog === 'history'
      ? h(WikiHistoryDialog, {
        base,
        slug: selected?.slug ?? '',
        onClose: () => setDialog(''),
        t,
      })
      : null,
    dialog === 'lint'
      ? h(WikiLintPanel, {
        base,
        onClose: () => setDialog(''),
        onDone: note => {
          setReload(current => current + 1)
          setNotice(note)
        },
        onError: message => setError(message),
        t,
      })
      : null,
    dialog === 'delete'
      ? h(WikiDeleteDialog, {
        base,
        page: selected,
        onClose: () => setDialog(''),
        onDone: note => {
          setDialog('')
          setSelected(null)
          setReload(current => current + 1)
          setNotice(note)
        },
        onError: message => setError(message),
        t,
      })
      : null,
  )
}

/**
 * The radius a node wears in the graph: the hubs read as landmarks.
 * @param {object} node - the node, with its `link_count`.
 * @returns {number} the radius in pixels.
 */
function nodeRadius(node) {
  return 3 + Math.sqrt(Math.max(0, Number(node?.link_count ?? 0))) * 1.5
}

/**
 * Build the live force simulation of a link graph.
 *
 * d3-force runs the physics: the nodes repel each other, the springs of the
 * links pull them back together and the whole thing cools down into a stable
 * picture. The simulation stays alive, so dragging a node moves its
 * neighbours and the graph can be reheated on demand.
 * @param {Array} nodes - the graph's nodes.
 * @param {Array} edges - the graph's edges, as `{source, target}` pairs.
 * @param {number} width - the drawing area's width.
 * @param {number} height - the drawing area's height.
 * @returns {object} the simulation with its nodes and links.
 */
function createSimulation(nodes, edges, width, height) {
  const count = nodes.length
  const ring = Math.min(width, height) / 2 - 30
  const simNodes = nodes.map((node, index) => {
    const angle = (index / Math.max(1, count)) * Math.PI * 2
    return {
      ...node,
      x: width / 2 + Math.cos(angle) * ring,
      y: height / 2 + Math.sin(angle) * ring,
    }
  })
  const bySlug = new Map(simNodes.map(node => [node.slug, node]))
  const simLinks = edges
    .map(edge => ({ source: edge.source, target: edge.target }))
    .filter(link => bySlug.has(link.source) && bySlug.has(link.target))
  const simulation = D3_FORCE.forceSimulation(simNodes)
    .force('link', D3_FORCE.forceLink(simLinks)
      .id(node => node.slug)
      .distance(link => 24 + Math.min(70, Math.sqrt((link.source?.link_count ?? 0) + (link.target?.link_count ?? 0)) * 7))
      .strength(0.35))
    .force('charge', D3_FORCE.forceManyBody().strength(-230).distanceMax(600))
    .force('collide', D3_FORCE.forceCollide().radius(node => nodeRadius(node) + 3).strength(0.85))
    .force('center', D3_FORCE.forceCenter(width / 2, height / 2))
    .force('x', D3_FORCE.forceX(width / 2).strength(0.035))
    .force('y', D3_FORCE.forceY(height / 2).strength(0.035))
    .alphaDecay(0.05)
    .alphaMin(0.015)
    .velocityDecay(0.42)
  return { simulation, simNodes, simLinks }
}

/**
 * Draw the simulated graph on its canvas.
 * @param {HTMLCanvasElement} canvas - the canvas to draw on.
 * @param {object} state - the simulation state, with its nodes and links.
 * @param {object} view - the pan and zoom of the view.
 * @param {object} hover - the hovered node, if any.
 */
/**
 * Andrew's monotone chain convex hull, used for the soft cluster backgrounds.
 * @param {Array<{x:number,y:number}>} points - the points to bound.
 * @returns {Array<{x:number,y:number}>} the hull, in winding order.
 */
function convexHull(points) {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y)
  if (sorted.length < 3)
    return sorted
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
  const lower = []
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0)
      lower.pop()
    lower.push(p)
  }
  const upper = []
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    const p = sorted[i]
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0)
      upper.pop()
    upper.push(p)
  }
  lower.pop()
  upper.pop()
  return lower.concat(upper)
}

/**
 * Group the linked nodes into connected components, so each cluster paints
 * its own hull. Isolated nodes never join one.
 * @param {Array} nodes - the simulated nodes.
 * @param {Array} links - the simulated links.
 * @returns {Array<Array>} the components.
 */
function graphComponents(nodes, links) {
  const adjacency = new Map(nodes.map(node => [node.slug, []]))
  for (const link of links) {
    const a = link.source?.slug ?? link.source
    const b = link.target?.slug ?? link.target
    adjacency.get(a)?.push(b)
    adjacency.get(b)?.push(a)
  }
  const seen = new Set()
  const components = []
  for (const node of nodes) {
    if (seen.has(node.slug))
      continue
    const component = []
    const queue = [node.slug]
    seen.add(node.slug)
    while (queue.length > 0) {
      const slug = queue.pop()
      const member = nodes.find(candidate => candidate.slug === slug)
      if (member)
        component.push(member)
      for (const next of adjacency.get(slug) ?? []) {
        if (!seen.has(next)) {
          seen.add(next)
          queue.push(next)
        }
      }
    }
    if (component.length >= 3)
      components.push(component)
  }
  return components
}

function drawGraph(canvas, state, view, hover, showArrows, highlight) {
  if (!canvas || !state)
    return
  const context = canvas.getContext('2d')
  if (!context)
    return
  const ratio = window.devicePixelRatio || 1
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight)
  const { simNodes, simLinks } = state
  const neighbours = new Set()
  if (hover) {
    neighbours.add(hover.slug)
    for (const link of simLinks) {
      const source = link.source?.slug ?? link.source
      const target = link.target?.slug ?? link.target
      if (source === hover.slug)
        neighbours.add(target)
      if (target === hover.slug)
        neighbours.add(source)
    }
  }
  context.save()
  context.translate(view.x, view.y)
  context.scale(view.scale, view.scale)
  context.lineWidth = 1 / view.scale
  // The palette follows the host theme: the tokens are read from the canvas
  // itself, so a light or dark host paints a readable graph.
  const edgeColor = resolveCssColor(canvas, '--cwkb-graph-edge', 'rgba(140, 150, 170, .26)')
  const edgeActiveColor = resolveCssColor(canvas, '--cwkb-graph-edge-active', 'rgba(47, 111, 237, .75)')
  const accentColor = resolveCssColor(canvas, '--cwkb-graph-accent', 'rgba(47, 111, 237, .9)')
  const labelColor = resolveCssColor(canvas, '--cwkb-graph-label', 'rgba(60, 68, 84, .85)')
  // The official wiki paints a soft hull behind each cluster; we follow it.
  const hullColor = resolveCssColor(canvas, '--cwkb-graph-hull', 'rgba(160, 170, 190, .13)')
  for (const component of graphComponents(simNodes, simLinks)) {
    const points = component
      .filter(node => node.x !== undefined && node.y !== undefined)
      .map(node => ({ x: node.x, y: node.y }))
    const hull = convexHull(points)
    if (hull.length < 3)
      continue
    const pad = 30
    const centroid = points.reduce((sum, p) => ({ x: sum.x + p.x / points.length, y: sum.y + p.y / points.length }), { x: 0, y: 0 })
    context.fillStyle = hullColor
    context.beginPath()
    hull.forEach((point, i) => {
      // Inflate each hull vertex away from the centroid, so the blob clears
      // the node circles and labels instead of hugging them.
      const dx = point.x - centroid.x
      const dy = point.y - centroid.y
      const length = Math.hypot(dx, dy) || 1
      const x = point.x + (dx / length) * pad
      const y = point.y + (dy / length) * pad
      if (i === 0)
        context.moveTo(x, y)
      else
        context.lineTo(x, y)
    })
    context.closePath()
    context.fill()
  }
  for (const link of simLinks) {
    const source = link.source
    const target = link.target
    if (!source?.x || !target?.x)
      continue
    const sourceSlug = source.slug ?? source
    const targetSlug = target.slug ?? target
    const lit = (hover !== null && (sourceSlug === hover.slug || targetSlug === hover.slug))
      || (highlight !== null
        && (highlight.edges.has(`${sourceSlug}\u0019${targetSlug}`) || highlight.edges.has(`${targetSlug}\u0019${sourceSlug}`)))
    context.strokeStyle = lit ? edgeActiveColor : edgeColor
    context.beginPath()
    context.moveTo(source.x, source.y)
    context.lineTo(target.x, target.y)
    context.stroke()
    // The arrowhead lands on the target's rim, not its centre, so the line
    // does not poke through the node it points at.
    if (showArrows) {
      const radius = nodeRadius(target)
      const dx = target.x - source.x
      const dy = target.y - source.y
      const length = Math.hypot(dx, dy) || 1
      const ux = dx / length
      const uy = dy / length
      const tipX = target.x - ux * radius
      const tipY = target.y - uy * radius
      const head = 7 / view.scale
      const wing = 3.5 / view.scale
      context.fillStyle = lit ? edgeActiveColor : edgeColor
      context.beginPath()
      context.moveTo(tipX, tipY)
      context.lineTo(tipX - ux * head - uy * wing, tipY - uy * head + ux * wing)
      context.lineTo(tipX - ux * head + uy * wing, tipY - uy * head - ux * wing)
      context.closePath()
      context.fill()
    }
  }
  for (const node of simNodes) {
    if (node.x === undefined || node.y === undefined)
      continue
    const lit = (hover !== null && neighbours.has(node.slug)) || (highlight !== null && highlight.nodes.has(node.slug))
    const isCenter = highlight !== null && node.slug === highlight.center
    const radius = nodeRadius(node) * (lit ? 1.35 : 1) + (isCenter ? 2 : 0)
    context.beginPath()
    context.fillStyle = typeColorResolved(canvas, node.page_type)
    // A lit picture dims the rest of the graph; hover alone only dims the
    // unlit neighbours a little. Both effects never stack.
    const dimmed = hover !== null ? !neighbours.has(node.slug) : (highlight !== null && !highlight.nodes.has(node.slug))
    context.globalAlpha = dimmed ? 0.16 : 1
    context.arc(node.x, node.y, radius, 0, Math.PI * 2)
    context.fill()
    context.globalAlpha = 1
    if (isCenter) {
      // The focused page gets the amber ring, so the eye lands on it first.
      context.strokeStyle = resolveCssColor(canvas, '--cwkb-accent', '#D97A1F')
      context.lineWidth = 2 / view.scale
      context.beginPath()
      context.arc(node.x, node.y, radius + 4 / view.scale, 0, Math.PI * 2)
      context.stroke()
    }
    else if (node.fx !== null && node.fx !== undefined) {
      context.strokeStyle = accentColor
      context.lineWidth = 1.5 / view.scale
      context.beginPath()
      context.arc(node.x, node.y, radius + 2.5 / view.scale, 0, Math.PI * 2)
      context.stroke()
    }
  }
  const maxLinks = simNodes.reduce((max, node) => Math.max(max, Number(node.link_count ?? 0)), 1)
  const labelSize = 11 / view.scale
  context.font = `${labelSize}px system-ui, -apple-system, sans-serif`
  context.textAlign = 'center'
  context.textBaseline = 'alphabetic'
  const haloColor = resolveCssColor(canvas, '--cwkb-graph-label-halo', 'rgba(255, 255, 255, .82)')
  // The labels are drawn in the order of their importance, and a label that
  // would land on another one is left out. A name under another name is
  // noise, and the node it belongs to is still a dot the reader can click.
  const ordered = [...simNodes].sort((left, right) => {
    const leftCenter = highlight !== null && left.slug === highlight.center ? 1 : 0
    const rightCenter = highlight !== null && right.slug === highlight.center ? 1 : 0
    if (leftCenter !== rightCenter)
      return rightCenter - leftCenter
    return Number(right.link_count ?? 0) - Number(left.link_count ?? 0)
  })
  const placed = []
  for (const node of ordered) {
    if (node.x === undefined || node.y === undefined)
      continue
    // The official wiki labels every node, so we do too: the degree only
    // dims the label of a peripheral node, it never hides it.
    const ratio = Number(node.link_count ?? 0) / Math.max(1, maxLinks)
    const dimmedLabel = hover !== null
      ? !neighbours.has(node.slug)
      : (highlight !== null && !highlight.nodes.has(node.slug))
    const isCenter = highlight !== null && node.slug === highlight.center
    const isHovered = hover !== null && hover.slug === node.slug
    // Zoomed far out, the names would be a fog; only the page in focus keeps
    // its name, and the rest of the cloud is read as shapes.
    if (view.scale < 0.55 && !isCenter && !isHovered)
      continue
    const text = node.title ?? node.slug
    const width = context.measureText(text).width
    const baseline = node.y + nodeRadius(node) + 12 / view.scale
    const box = {
      left: node.x - width / 2,
      right: node.x + width / 2,
      top: baseline - labelSize,
      bottom: baseline + labelSize * 0.32,
    }
    const clash = placed.some(other => !(box.right < other.left
      || box.left > other.right
      || box.bottom < other.top
      || box.top > other.bottom))
    if (clash && !isCenter)
      continue
    placed.push(box)
    context.globalAlpha = dimmedLabel ? 0.16 : (ratio < 0.45 ? 0.72 : 1)
    // A halo of the page colour keeps the name readable where it crosses an
    // edge or a neighbouring node.
    context.lineJoin = 'round'
    context.lineWidth = 3 / view.scale
    context.strokeStyle = haloColor
    context.strokeText(text, node.x, baseline)
    context.fillStyle = labelColor
    context.fillText(text, node.x, baseline)
    context.globalAlpha = 1
  }
  context.restore()
}

/** The graph canvas: the wiki's link graph, drawn and explorable. */
function GraphCanvas(props) {
  const { nodes, edges, onSelect, apiRef, showArrows, overlay, t } = props
  /** The lit neighbourhood, kept in a ref so every repaint sees the newest. */
  const highlightRef = useRef(null)
  highlightRef.current = props.highlight ?? null
  const canvasRef = useRef(null)
  const viewRef = useRef({ scale: 1, x: 0, y: 0 })
  /** True once the reader pans or zooms by hand: the framing is theirs then. */
  const userMovedRef = useRef(false)
  const dragRef = useRef(null)
  const stateRef = useRef(null)
  const hoverRef = useRef(null)
  const arrowsRef = useRef(Boolean(showArrows))
  arrowsRef.current = Boolean(showArrows)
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

  // The simulation is rebuilt whenever the data changes. It keeps running on
  // its own until the picture cools down, so the graph comes alive instead of
  // appearing as a frozen diagram.
  useEffect(() => {
    if (nodes.length === 0)
      return undefined
    const state = createSimulation(nodes, edges, size.width, size.height)
    stateRef.current = state
    const paint = () => drawGraph(canvasRef.current, stateRef.current, viewRef.current, hoverRef.current, arrowsRef.current, highlightRef.current)
    state.simulation.on('tick', paint)
    state.simulation.alpha(1).restart()
    paint()
    /** Frame every node inside the viewport, with a margin around the cloud. */
    const fit = () => {
      const target = stateRef.current
      const view = viewRef.current
      if (!target || !target.simNodes?.length)
        return
      // The canvas is measured now, not when the effect ran: the pane may have
      // been resized since, and a cloud framed for the wrong width either
      // overflows the page or huddles in the middle of it.
      const canvas = canvasRef.current
      const width = canvas?.clientWidth || size.width
      const height = canvas?.clientHeight || size.height
      let left = Infinity
      let top = Infinity
      let right = -Infinity
      let bottom = -Infinity
      for (const node of target.simNodes) {
        if (node.x === undefined || node.y === undefined)
          continue
        left = Math.min(left, node.x)
        top = Math.min(top, node.y)
        right = Math.max(right, node.x)
        bottom = Math.max(bottom, node.y)
      }
      if (!isFinite(left))
        return
      const spanX = Math.max(1, right - left)
      const spanY = Math.max(1, bottom - top)
      const scale = Math.min(4, Math.max(0.2, Math.min((width - 48) / spanX, (height - 48) / spanY)))
      view.scale = scale
      view.x = width / 2 - ((left + right) / 2) * scale
      view.y = height / 2 - ((top + bottom) / 2) * scale
      drawGraph(canvasRef.current, stateRef.current, viewRef.current, hoverRef.current, arrowsRef.current, highlightRef.current)
    }
    // The cloud is framed once it has settled: a graph that arrives in the
    // middle of a wide canvas, with half the page empty around it, reads as
    // a picture that lost its way.
    let settled = false
    let timer = 0
    const onSettle = () => {
      settled = true
      window.clearTimeout(timer)
      if (!userMovedRef.current)
        fit()
    }
    state.simulation.on('end', onSettle)
    timer = window.setTimeout(() => {
      if (!settled)
        fit()
    }, 2400)
    if (apiRef)
      apiRef.current = {
        reheat: () => {
          state.simulation.alpha(1).restart()
        },
        stop: () => {
          state.simulation.stop()
        },
        fitToView: fit,
      }
    return () => {
      window.clearTimeout(timer)
      state.simulation.on('tick', null)
      state.simulation.on('end', null)
      state.simulation.stop()
      stateRef.current = null
      if (apiRef && apiRef.current)
        apiRef.current = null
    }
  }, [nodes, edges, apiRef])

  // A resized canvas keeps its picture: the forces that pull the graph to the
  // middle are moved to the new centre and the picture is woken up again.
  useEffect(() => {
    const state = stateRef.current
    if (!state)
      return
    state.simulation
      .force('center', D3_FORCE.forceCenter(size.width / 2, size.height / 2))
      .force('x', D3_FORCE.forceX(size.width / 2).strength(0.035))
      .force('y', D3_FORCE.forceY(size.height / 2).strength(0.035))
    state.simulation.alpha(0.35).restart()
  }, [size.width, size.height])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas)
      return
    const ratio = window.devicePixelRatio || 1
    canvas.width = Math.floor(size.width * ratio)
    canvas.height = Math.floor(size.height * ratio)
  }, [size.width, size.height])

  // The host switches its theme with an attribute on the body. The canvas
  // colours are read while drawing, so the picture is repainted when the
  // theme flips, otherwise a settled graph keeps the old palette.
  useEffect(() => {
    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined')
      return undefined
    const observer = new MutationObserver(() => {
      drawGraph(canvasRef.current, stateRef.current, viewRef.current, hoverRef.current, arrowsRef.current, highlightRef.current)
    })
    observer.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme', 'class'] })
    return () => observer.disconnect()
  }, [])

  /** The node under the pointer, if any. */
  const nodeAt = (clientX, clientY) => {
    const canvas = canvasRef.current
    const state = stateRef.current
    if (!canvas || !state)
      return null
    const rect = canvas.getBoundingClientRect()
    const view = viewRef.current
    const x = (clientX - rect.left - view.x) / view.scale
    const y = (clientY - rect.top - view.y) / view.scale
    let found = null
    let best = Infinity
    for (const node of state.simNodes) {
      if (node.x === undefined || node.y === undefined)
        continue
      const distance = Math.hypot(node.x - x, node.y - y)
      if (distance < 14 && distance < best) {
        best = distance
        found = node
      }
    }
    return found
  }

  /** The pointer position in graph coordinates. */
  const graphPoint = (clientX, clientY) => {
    const canvas = canvasRef.current
    if (!canvas)
      return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    const view = viewRef.current
    return {
      x: (clientX - rect.left - view.x) / view.scale,
      y: (clientY - rect.top - view.y) / view.scale,
    }
  }

  const refresh = () => {
    drawGraph(canvasRef.current, stateRef.current, viewRef.current, hoverRef.current, arrowsRef.current, highlightRef.current)
  }

  return h('div', { className: 'cwkb-graph-wrap' },
    h('canvas', {
      ref: canvasRef,
      className: 'cwkb-graph-canvas',
      // The canvas is invisible to a screen reader: give the region a name
      // and a text summary of what it currently shows.
      role: 'img',
      'aria-label': t('graph.canvasLabel', { nodes: nodes.length, edges: edges.length }),
      onWheel: (event) => {
        event.preventDefault()
        userMovedRef.current = true
        const view = viewRef.current
        const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12
        const scale = Math.min(4, Math.max(0.2, view.scale * factor))
        // Keep the point under the cursor where it is while zooming.
        const rect = canvasRef.current.getBoundingClientRect()
        const cx = event.clientX - rect.left
        const cy = event.clientY - rect.top
        view.x = cx - (cx - view.x) * (scale / view.scale)
        view.y = cy - (cy - view.y) * (scale / view.scale)
        view.scale = scale
        refresh()
      },
      onMouseDown: (event) => {
        const node = nodeAt(event.clientX, event.clientY)
        if (node) {
          node.fx = node.x
          node.fy = node.y
          const state = stateRef.current
          state?.simulation?.alphaTarget(0.25).restart()
          dragRef.current = { kind: 'node', node, moved: false }
          return
        }
        dragRef.current = { kind: 'view', x: event.clientX, y: event.clientY, moved: false }
      },
      onMouseMove: (event) => {
        const drag = dragRef.current
        if (drag?.kind === 'node') {
          const point = graphPoint(event.clientX, event.clientY)
          drag.node.fx = point.x
          drag.node.fy = point.y
          drag.moved = true
          return
        }
        if (drag?.kind === 'view') {
          const view = viewRef.current
          view.x += event.clientX - drag.x
          view.y += event.clientY - drag.y
          drag.x = event.clientX
          drag.y = event.clientY
          drag.moved = true
          userMovedRef.current = true
          refresh()
          return
        }
        const node = nodeAt(event.clientX, event.clientY)
        hoverRef.current = node
        if (node) {
          const canvas = canvasRef.current
          const rect = canvas.getBoundingClientRect()
          setTip({ node, x: event.clientX - rect.left, y: event.clientY - rect.top })
        }
        else {
          setTip(null)
        }
        refresh()
      },
      onMouseUp: (event) => {
        const drag = dragRef.current
        dragRef.current = null
        if (!drag)
          return
        if (drag.kind === 'node') {
          const state = stateRef.current
          state?.simulation?.alphaTarget(0)
          // The node is released again: it keeps the place it was dragged to
          // and drifts from there like every other node.
          drag.node.fx = null
          drag.node.fy = null
          if (!drag.moved)
            onSelect?.(drag.node.slug)
          return
        }
        if (!drag.moved) {
          const node = nodeAt(event.clientX, event.clientY)
          if (node)
            onSelect?.(node.slug)
        }
      },
      onMouseLeave: () => {
        const drag = dragRef.current
        if (drag?.kind === 'node') {
          drag.node.fx = null
          drag.node.fy = null
          const state = stateRef.current
          state?.simulation?.alphaTarget(0)
        }
        dragRef.current = null
        hoverRef.current = null
        setTip(null)
        refresh()
      },
    }),
    tip
      ? h('div', { className: 'cwkb-graph-tip', style: { left: `${tip.x}px`, top: `${tip.y}px` } }, `${tip.node.title ?? tip.node.slug} · ${tip.node.page_type ?? ''}`)
      : null,
    overlay ? h('div', { className: 'cwkb-graph-overlay' }, overlay) : null,
  )
}

/** The graph tab: the knowledge base's link graph, plus an entity lookup. */
function GraphTab(props) {
  const { base, t } = props
  const [graph, setGraph] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [query, setQuery] = useState('')
  const [notFound, setNotFound] = useState(false)
  /** The page types the legend still shows: clicking a legend row hides that type. */
  const [legend, setLegend] = useState(() => new Set(WIKI_TYPES))
  /**
   * Highlight focus, the official wiki's way of "seeing a page in the graph":
   * the whole graph stays on the canvas, the focused page's neighbourhood
   * lights up and everything else dims. depth is how many hops stay lit:
   * 0 = the page alone (概览), 1, 2, or Infinity = the whole graph.
   */
  const [focusNode, setFocusNode] = useState('')
  const [focusDepth, setFocusDepth] = useState(1)
  /** The running simulation, so the toolbar can reheat it. */
  const simApi = useRef(null)

  // A wiki page asked to be seen in the graph: light up its neighbourhood. The
  // index page never sits on the canvas, so a focus on it stays an overview.
  useEffect(() => {
    const slug = String(props.focus?.slug ?? '').trim()
    if (slug === '' || slug === 'index')
      return
    setFocusNode(slug)
  }, [props.focus?.n])

  const typesParam = useMemo(() => {
    const selected = legend instanceof Set ? legend : new Set(WIKI_TYPES)
    const all = WIKI_TYPES.length > 0 && WIKI_TYPES.every(type => selected.has(type))
    return all ? '' : Array.from(selected).join(',')
  }, [legend])

  useEffect(() => {
    if (!base?.id)
      return undefined
    let cancelled = false
    setLoading(true)
    bridgeRead('wiki-graph', {
      knowledgeBaseId: base.id,
      ...typesParam ? { types: typesParam } : {},
    })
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
  }, [base?.id, typesParam])

  const searchEntity = () => {
    if (query.trim() === '')
      return
    const needle = query.trim().toLowerCase()
    const hit = (graph?.nodes ?? []).find(node => String(node.title ?? '').toLowerCase().includes(needle) || String(node.slug ?? '').toLowerCase().includes(needle))
    if (hit && hit.slug !== 'index') {
      setFocusNode(hit.slug)
      setQuery('')
      setNotFound(false)
    }
    else
      setNotFound(true)
  }

  const nodes = graph?.nodes ?? []
  const edges = graph?.edges ?? []
  /** Degree of a page: how many relations touch it. The hub when no page is focused. */
  const degreeOf = (slug) => edges.reduce((sum, e) => sum + (e.source === slug || e.target === slug ? 1 : 0), 0)
  const filter = String(props.search ?? '').trim().toLowerCase()
  // The filtered graph is memoised: the simulation is rebuilt whenever these
  // arrays change, so they must keep their identity between renders.
  const shown = useMemo(() => (
    filter === ''
      ? nodes
      : nodes.filter(node => String(node.title ?? '').toLowerCase().includes(filter) || String(node.slug ?? '').toLowerCase().includes(filter))
  ), [nodes, filter])
  const shownEdges = useMemo(() => {
    const slugs = new Set(shown.map(node => node.slug))
    return edges.filter(edge => slugs.has(edge.source) && slugs.has(edge.target))
  }, [edges, shown])
  /**
   * The lit neighbourhood, computed on the client so the whole graph stays
   * mounted: a breadth-first walk from the focused page, collecting the nodes
   * and the edges that survive the depth cut.
   */
  const highlight = useMemo(() => {
    if (focusNode === '')
      return null
    const adjacency = new Map()
    for (const edge of edges) {
      const source = String(edge.source ?? '')
      const target = String(edge.target ?? '')
      if (!adjacency.has(source))
        adjacency.set(source, [])
      if (!adjacency.has(target))
        adjacency.set(target, [])
      adjacency.get(source).push({ edge, other: target })
      adjacency.get(target).push({ edge, other: source })
    }
    const litNodes = new Set([focusNode])
    const litEdges = new Set()
    let frontier = [focusNode]
    const hops = focusDepth === Infinity ? Number.MAX_SAFE_INTEGER : focusDepth
    for (let depth = 0; depth < hops && frontier.length > 0; depth += 1) {
      const next = []
      for (const slug of frontier) {
        for (const { edge, other } of adjacency.get(slug) ?? []) {
          litEdges.add(`${String(edge.source)}\u0019${String(edge.target)}`)
          if (!litNodes.has(other)) {
            litNodes.add(other)
            next.push(other)
          }
        }
      }
      frontier = next
    }
    return { center: focusNode, nodes: litNodes, edges: litEdges }
  }, [edges, focusNode, focusDepth])

  // Without wiki pages there is no graph to lay out, and a red banner plus an
  // empty canvas would read as two different problems. One explanation only.
  if (featureDisabled(error))
    return h('div', { className: 'cwkb-detail-pane', style: { flex: '1 1 auto' } },
      h(EmptyState, {
        kind: 'network',
        title: t('graph.disabled'),
        hint: t('graph.disabledHint'),
      }),
    )
  return h('div', { className: 'cwkb-detail-pane', style: { flex: '1 1 auto' } },
    h('div', { className: 'cwkb-graph-toolbar' },
      h('input', {
        className: 'cwkb-panel-search',
        type: 'search',
        value: query,
        placeholder: t('graph.search'),
        'aria-label': t('graph.search'),
        onChange: event => { setQuery(event.target.value); setNotFound(false) },
        onKeyDown: (event) => {
          if (event.key === 'Enter')
            searchEntity()
        },
      }),
      focusNode !== ''
        ? h('button', {
            type: 'button',
            className: 'cwkb-panel-button',
            onClick: () => setFocusNode(''),
          }, t('graph.backToOverview'))
        : null,
      h('button', {
        type: 'button',
        className: 'cwkb-panel-button cwkb-panel-button-icon',
        title: t('graph.fitView'),
        'aria-label': t('graph.fitView'),
        onClick: () => simApi.current?.fitToView?.(),
      }, h(Icon, { name: 'frame', size: 'sm' })),
      h('div', { className: 'cwkb-seg', role: 'group', 'aria-label': t('graph.scope') },
        [
          [0, 'graph.scope.overview'],
          [1, 'graph.scope.d1'],
          [2, 'graph.scope.d2'],
          [Infinity, 'graph.scope.all'],
        ].map(([value, key]) => h('button', {
          key,
          type: 'button',
          className: 'cwkb-seg-item',
          'aria-pressed': focusDepth === value,
          onClick: () => {
            setFocusDepth(value)
            // Picking a depth without a focus lights the busiest page, so
            // the segmented control always answers with a visible change.
            if (value > 0 && focusNode === '') {
              const hub = [...shown]
                .map(node => node.slug)
                .sort((x, y) => degreeOf(y) - degreeOf(x))[0]
              if (hub)
                setFocusNode(hub)
            }
          },
        }, t(key))),
      ),
      h('span', { className: 'cwkb-row-meta cwkb-graph-counts' },
        h('span', null, h('span', { className: 'cwkb-graph-count-num' }, String(shown.length)), ' ', t('graph.nodesUnit')),
        h('span', { className: 'cwkb-graph-count-sep', 'aria-hidden': true }, '·'),
        h('span', null, h('span', { className: 'cwkb-graph-count-num' }, String(shownEdges.length)), ' ', t('graph.edgesUnit')),
      ),
    ),    error
      ? h(Notice, { kind: 'error' }, error)
      : null,
    notFound
      ? h(Notice, { kind: 'error' }, t('graph.notFound'))
      : null,
    loading
      ? h('div', { className: 'cwkb-center' }, t('common.loading'))
      : shown.length === 0
        ? h(EmptyState, { kind: 'search', title: t('graph.empty') })
        : h(GraphCanvas, {
          nodes: shown,
          edges: shownEdges,
          t,
          apiRef: simApi,
          showArrows: true,
          overlay: h('div', { className: 'cwkb-graph-legend' },
            WIKI_TYPES.map(type => h('button', {
              key: type,
              type: 'button',
              className: 'cwkb-graph-legend-row',
              'aria-pressed': legend.has(type),
              onClick: () => setLegend(current => {
                const next = new Set(current)
                if (next.has(type))
                  next.delete(type)
                else
                  next.add(type)
                return next
              }),
            },
            h('span', { className: 'cwkb-graph-dot', style: { background: typeColor(type) } }),
            h(Icon, { name: wikiTypeIcon(type), size: 'xs', className: 'cwkb-graph-legend-icon' }),
            h('span', null, t(`graph.legend.${type}`)),
            )),
            h('span', { className: 'cwkb-row-meta cwkb-graph-hint' }, t('graph.hint')),
          ),
          highlight,
          onSelect: (slug) => {
            // Clicking a node lights its neighbourhood right away, so the
            // depth control always has something to act on.
            setFocusNode(slug)
            props.onSelectNode?.(slug)
          },
        }),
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
    !loading && list.length === 0
      ? h(EmptyState, { kind: 'image', title: t('gallery.empty') })
      : null,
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
 * The panel's answer to a service it cannot reach.
 *
 * An unreachable service is the one failure the user cannot fix from where
 * they are standing, so this state does more than report it: it names the
 * likely cause, offers to try again, and opens the connection form right here
 * instead of sending the user off to hunt for the settings window. The raw
 * message is kept, in a monospace block, because it is what makes a bug report
 * useful.
 * @param {object} props - `message` is the failure, `onRetry` tries again,
 * `onConfigure` opens the connection form, `retrying` disables the retry.
 * @returns {object} the rendered state.
 */
function ConnectionError(props) {
  const { message, onRetry, onConfigure, retrying, t } = props
  return h('div', { className: 'cwkb-conn' },
    h('div', { className: 'cwkb-conn-icon' }, h(Icon, { name: 'wifiOff', size: 'xl' })),
    h('h3', { className: 'cwkb-conn-title' }, t('conn.title')),
    h('p', { className: 'cwkb-conn-hint' }, t('conn.hint')),
    message ? h('pre', { className: 'cwkb-conn-detail' }, message) : null,
    h('div', { className: 'cwkb-conn-actions' },
      h('button', {
        type: 'button',
        className: 'cwkb-panel-button',
        disabled: retrying === true,
        onClick: onRetry,
      },
      h(Icon, { name: 'refresh', size: 'sm' }),
      retrying === true ? t('common.loading') : t('common.retry')),
      h('button', {
        type: 'button',
        className: 'cwkb-panel-button cwkb-panel-button-primary',
        onClick: onConfigure,
      }, h(Icon, { name: 'settings', size: 'sm' }), t('conn.configure'))),
  )
}

/**
 * The connection form, opened from the panel when the service is unreachable.
 *
 * It writes the same two fields the plugin's settings page writes — the
 * service address and the API key — through the same host config service, so
 * there is one source of truth and no second place for a key to be typed. The
 * key is write-only: the form says whether one is set, never what it is.
 * @param {object} props - `ctx` is the browser context, `onClose` dismisses
 * the dialog, `onSaved` runs after a successful save, `t` translates.
 * @returns {object} the rendered dialog.
 */
function ConnectionDialog(props) {
  const { ctx, onClose, onSaved, t } = props
  const [baseUrl, setBaseUrl] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [keyIsSet, setKeyIsSet] = useState(false)
  const [clearKey, setClearKey] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const [revision, setRevision] = useState(null)

  useEffect(() => {
    let off
    try {
      const form = ctx?.configForms?.get?.(NS)
      if (!form)
        return undefined
      const read = () => {
        const snapshot = form.getSnapshot()
        setRevision(snapshot?.revision ?? null)
        setBaseUrl(String(snapshot?.value?.baseUrl ?? ''))
      }
      read()
      off = form.subscribe?.(read)
    }
    catch {
      // A form that is not ready yet leaves the fields empty; the user can
      // still type an address and save it.
    }
    return () => {
      if (typeof off === 'function')
        off()
    }
  }, [ctx])

  useEffect(() => {
    try {
      const view = ctx?.configForms?.describe?.().getSnapshot()?.view
      const secrets = view?.namespaces?.find(entry => entry.ns === NS)?.secrets
      const entry = Array.isArray(secrets)
        ? secrets.find(item => Array.isArray(item.path) && item.path[0] === 'apiKey')
        : null
      setKeyIsSet(entry?.set === true)
    }
    catch {
      // Without the mirror the form simply does not claim a key is set.
    }
  }, [ctx])

  const save = async () => {
    const address = baseUrl.trim()
    if (address === '') {
      setMessage({ kind: 'err', text: t('settings.err.baseUrlEmpty') })
      return
    }
    if (!/^https?:\/\/.+/i.test(address)) {
      setMessage({ kind: 'err', text: t('settings.err.baseUrlInvalid') })
      return
    }
    const ops = [{ op: 'set', path: ['baseUrl'], value: address }]
    if (clearKey)
      ops.push({ op: 'unset', path: ['apiKey'] })
    else if (apiKey.trim() !== '')
      ops.push({ op: 'set', path: ['apiKey'], value: apiKey.trim() })
    setBusy(true)
    try {
      const form = ctx?.configForms?.get?.(NS)
      if (!form)
        throw new Error(t('settings.loadError'))
      const ok = await form.mutate(ops, revision)
      if (!ok)
        throw new Error(t('conn.saveFailed'))
      setApiKey('')
      setClearKey(false)
      onSaved?.()
      onClose?.()
    }
    catch (failure) {
      setMessage({ kind: 'err', text: failure?.message ?? String(failure) })
    }
    finally {
      setBusy(false)
    }
  }

  return h(PanelModal, {
    title: t('conn.dialogTitle'),
    onClose,
    t,
    footer: h(React.Fragment, null,
      message ? h('span', { className: 'cwkb-message', 'data-kind': message.kind === 'err' ? 'err' : 'ok' }, message.text) : null,
      h('div', { className: 'cwkb-modal-actions' },
        h('button', { type: 'button', className: 'cwkb-panel-button', onClick: onClose }, t('common.cancel')),
        h('button', {
          type: 'button',
          className: 'cwkb-panel-button cwkb-panel-button-primary',
          disabled: busy,
          onClick: save,
        }, busy ? t('common.loading') : t('conn.saveAndRetry'))),
    ),
  },
  h('div', { className: 'cwkb-conn-form' },
    h('label', { className: 'cwkb-field' },
      h('span', { className: 'cwkb-field-label' }, t('settings.field.baseUrl')),
      h('input', {
        className: 'cwkb-input',
        type: 'url',
        inputMode: 'url',
        spellCheck: false,
        autoComplete: 'off',
        placeholder: 'http://127.0.0.1:8080',
        value: baseUrl,
        onChange: event => setBaseUrl(event.target.value),
      }),
      h('span', { className: 'cwkb-hint' }, t('settings.field.baseUrlHint'))),
    h('label', { className: 'cwkb-field' },
      h('span', { className: 'cwkb-field-label' }, t('settings.field.apiKey')),
      h('input', {
        className: 'cwkb-input',
        type: 'password',
        autoComplete: 'off',
        placeholder: keyIsSet ? t('settings.field.apiKeySetPlaceholder') : t('settings.field.apiKeyPlaceholder'),
        value: apiKey,
        onChange: event => setApiKey(event.target.value),
      }),
      h('span', { className: 'cwkb-hint' }, keyIsSet ? t('settings.field.apiKeySet') : t('settings.field.apiKeyUnset'))),
    keyIsSet
      ? h('label', { className: 'cwkb-upload-check' },
          h('input', {
            type: 'checkbox',
            className: 'cwkb-check',
            checked: clearKey,
            onChange: event => setClearKey(event.target.checked),
          }),
          h('span', null, t('conn.clearKey')))
      : null,
  ))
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
  /** The wiki page another tab asked for, for instance by clicking a node. */
  const [wikiSlug, setWikiSlug] = useState('')
  /** The wiki page the reader asked to see in the graph: slug plus a nonce. */
  const [graphFocus, setGraphFocus] = useState({ slug: '', n: 0 })
  /** The knowledge base operation the user opened. */
  const [kbAction, setKbAction] = useState('')
  const [kbTarget, setKbTarget] = useState(null)
  const [kbNotice, setKbNotice] = useState('')
  const [kbError, setKbError] = useState('')
  /** The document another tab asked the documents tab to open. */
  const [focusId, setFocusId] = useState('')
  /**
   * The retrieval tab keeps its query and its hits here.
   *
   * The panel shows one tab at a time, so a tab that held them would lose the
   * results every time the user looked at another tab and came back.
   */
  const [searchState, setSearchState] = useState({ query: '', hits: null, total: 0, loading: false, error: '' })
  /** Change one part of the retrieval state without touching the others. */
  const patchSearchState = patch => setSearchState(current => ({ ...current, ...patch }))
  /** The repair of a knowledge base that has no embedding model is running. */
  const [repairing, setRepairing] = useState(false)
  /** The connection form is open, which the unreachable state offers. */
  const [connOpen, setConnOpen] = useState(false)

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
        setBaseId(current => (current !== '' && list.some(base => base.id === current) ? current : ''))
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
  const tabs = panelTabsOf(base, t)
  const searchPlaceholder = base
    ? (String(base.type ?? '') === 'faq'
        ? t('faq.searchPlaceholder')
        : tab === 'wiki' ? t('wiki.search') : t('header.search'))
    : t('header.searchBases')
  /** Entering a knowledge base clears the search, which meant something else. */
  const openBase = (id) => {
    setBaseId(id)
    setSearch('')
  }
  // Switching between a document base and a FAQ base changes what the tabs
  // are, so a tab that the new base does not offer is left behind. The
  // capabilities travel in the list too: turning a pipeline off in the
  // settings leaves its tab behind the same way a type change does.
  useEffect(() => {
    if (base === null)
      return
    if (!tabs.some(([id]) => id === tab))
      setTab(tabs[0][0])
  }, [base?.id, base?.type, base?.capabilities, base?.imageProcessingConfig?.model_id, tab])
  /** Leaving a knowledge base returns to the folder list. */
  const closeBase = () => {
    setBaseId('')
    setSearch('')
  }
  /**
   * A knowledge base without an embedding model cannot parse a single
   * document. The repair takes the embedding model the service offers, writes
   * it to the base and rebuilds the index, so the documents that failed
   * earlier are parsed again.
   * @param {object} target - the knowledge base to repair; the open one by default.
   */
  const repairBase = async (target) => {
    const subject = target ?? base
    if (repairing || subject === null)
      return
    setRepairing(true)
    setKbError('')
    try {
      const value = await bridgeRead('models', {})
      const models = Array.isArray(value?.models) ? value.models : []
      const embedding = models.find(model => String(model?.type ?? '').toLowerCase() === 'embedding')
      if (!embedding)
        throw new Error(t('kb.noEmbeddingModel'))
      await bridgeRead('knowledge-base-update', {
        knowledgeBaseId: subject.id,
        name: subject.name,
        description: subject.description ?? '',
        embeddingModelId: embedding.id,
      })
      await bridgeRead('knowledge-base-rebuild', { knowledgeBaseId: subject.id })
      setKbNotice(t('kb.modelsRepaired'))
      setRevision(current => current + 1)
    }
    catch (failure) {
      setKbError(failure?.message ?? String(failure))
    }
    finally {
      setRepairing(false)
    }
  }

  return h('div', { className: 'cwkb-panel' },
    h(PanelHeader, {
      bases: bases ?? [],
      base,
      baseId,
      onBaseChange: openBase,
      onBack: closeBase,
      search,
      onSearch: setSearch,
      onRefresh: () => setRevision(current => current + 1),
      loading,
      searchPlaceholder,
      // The settings of the open knowledge base have their own entrance in the
      // toolbar: they configure the base rather than operate on it.
      actions: base === null
        ? null
        : h('button', {
          type: 'button',
          className: 'cwkb-panel-button cwkb-panel-button-ghost',
          onClick: () => {
            setKbTarget(base)
            setKbAction('settings')
          },
        }, h(Icon, { name: 'settings', size: 'md' }), t('kbSettings.entry')),
      t,
    }),
    base === null || error ? null : h(PanelTabs, { tab, onTab: setTab, tabs, t }),
    error
      ? h(ConnectionError, {
          message: error,
          retrying: loading,
          onRetry: () => setRevision(current => current + 1),
          onConfigure: () => setConnOpen(true),
          t,
        })
      : null,
    connOpen
      ? h(ConnectionDialog, {
          ctx,
          t,
          onClose: () => setConnOpen(false),
          onSaved: () => setRevision(current => current + 1),
        })
      : null,
    !error && kbNotice ? h(Notice, null, kbNotice) : null,
    !error && kbError ? h(Notice, { kind: 'error' }, kbError) : null,
    !error && base !== null && !base.embeddingModelId
      ? h(Notice, { kind: 'error' },
          h('span', null, `${String(base.type ?? '') === 'faq' ? t('kb.modelMissingFaq') : t('kb.modelMissing')} `),
          h('button', {
            type: 'button',
            className: 'cwkb-panel-button',
            disabled: repairing,
            onClick: () => repairBase(),
          }, repairing ? t('common.loading') : t('kb.modelRepair')))
      : null,
    error
      ? null
      : bases === null
      ? h(KnowledgeBaseSkeletons, { count: 6 })
      : base === null
        ? h(KnowledgeBaseGrid, {
            bases: bases ?? [],
            keyword: search,
            onOpen: openBase,
            onCreate: () => {
              setKbTarget(null)
              setKbAction('create')
            },
            onAction: target => {
              setKbTarget(target)
              setKbAction('manage')
            },
            onSettings: target => {
              setKbTarget(target)
              setKbAction('settings')
            },
            onRepair: repairBase,
            repairing,
            t,
          })
        : tab === 'docs'
          ? h(DocsTab, { base, search, focusId, t })
          : tab === 'faq'
            ? h(FaqPanel, { base, search, onSearchChange: setSearch, t })
            : tab === 'faqSearch'
              ? h(FaqSearchTab, { base, t })
              : tab === 'wiki'
                ? h(WikiTab, {
                  base,
                  search,
                  openSlug: wikiSlug,
                  t,
                  onViewGraph: (slug) => {
                    setGraphFocus({ slug, n: Date.now() })
                    setTab('graph')
                  },
                })
                : tab === 'graph'
                  ? h(GraphTab, {
                    base,
                    t,
                    focus: graphFocus,
                    onSelectNode: (slug) => {
                      setWikiSlug(slug)
                      setTab('wiki')
                    },
                  })
                  : tab === 'search'
                    ? h(SearchTab, {
                      base,
                      t,
                      searchState,
                      patchSearchState,
                      onSelectDocument: id => {
                        setFocusId(id)
                        setTab('docs')
                      },
                    })
                    : h(GalleryTab, { base, t }),
    kbAction === 'create'
      ? h(KnowledgeBaseDialog, {
        mode: 'create',
        onClose: () => setKbAction(''),
        onDone: message => {
          setKbAction('')
          setKbNotice(message)
          setRevision(current => current + 1)
        },
        onError: setKbError,
        t,
      })
      : null,
    kbAction === 'settings'
      ? h(KnowledgeBaseSettingsDialog, {
        base: kbTarget,
        onClose: () => setKbAction(''),
        onDone: message => {
          setKbAction('')
          setKbNotice(message)
          setRevision(current => current + 1)
        },
        onError: setKbError,
        t,
      })
      : null,
    kbAction === 'manage'
      ? h(KnowledgeBaseDialog, {
        mode: 'manage',
        base: kbTarget,
        onClose: () => setKbAction(''),
        onDone: (message, refresh) => {
          setKbAction('')
          setKbNotice(message)
          if (refresh !== false)
            setRevision(current => current + 1)
        },
        onError: setKbError,
        t,
      })
      : null,
    // The quota belongs to the workspace, so it belongs on the screen that
    // lists the workspace's knowledge bases. Inside one base it is a fact about
    // something the user is not looking at, and it cost 40 px of the reading
    // area on every tab.
    base === null ? h(UsageFooter, { revision, t }) : null,
  )
}
