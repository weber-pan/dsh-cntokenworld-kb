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

/**
 * The small dialog the panel uses for the two text-driven imports: a web
 * address and a Markdown document typed in place.
 * @param {object} props - the component's properties.
 * @returns {object} the React element of the dialog.
 */
function PanelModal(props) {
  const { title, onClose, children, footer } = props
  return h('div', { className: 'cwkb-modal-mask', onClick: onClose },
    h('div', { className: 'cwkb-modal', onClick: event => event.stopPropagation() },
      h('div', { className: 'cwkb-modal-head' },
        h('h3', { className: 'cwkb-modal-title' }, title),
        h('button', {
          type: 'button',
          className: 'cwkb-panel-button',
          title: props.t?.('common.close'),
          onClick: onClose,
        }, '×'),
      ),
      h('div', { className: 'cwkb-modal-body' }, children),
      footer ? h('div', { className: 'cwkb-modal-foot' }, footer) : null,
    ))
}

/** The panel's toolbar row: the knowledge base picker, the search and the actions. */
function PanelHeader(props) {
  const { bases, base, baseId, onBaseChange, onBack, search, onSearch, onRefresh, loading, t } = props
  return h('div', { className: 'cwkb-panel-header' },
    base
      ? h('button', {
        type: 'button',
        className: 'cwkb-panel-button',
        title: t('kb.back'),
        onClick: onBack,
      }, `‹ ${t('kb.back')}`)
      : null,
    h('h2', { className: 'cwkb-panel-title' }, base ? (base.name || base.id) : t('panel.label')),
    base
      ? h('select', {
        className: 'cwkb-panel-select',
        value: baseId,
        'aria-label': t('header.base'),
        onChange: event => onBaseChange(event.target.value),
      }, bases.map(candidate => h('option', { key: candidate.id, value: candidate.id }, candidate.name || candidate.id)))
      : null,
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

/** The folder glyph of a knowledge base card. */
function FolderIcon(props) {
  return h('svg', {
    className: 'cwkb-kb-icon',
    viewBox: '0 0 24 24',
    width: props?.size ?? 22,
    height: props?.size ?? 22,
    'aria-hidden': 'true',
  }, h('path', {
    d: 'M3 6.8A1.8 1.8 0 0 1 4.8 5h3.9c.5 0 1 .2 1.3.6l1.1 1.1c.3.4.8.6 1.3.6h6.8A1.8 1.8 0 0 1 21 9.1v8.1a1.8 1.8 0 0 1-1.8 1.8H4.8A1.8 1.8 0 0 1 3 17.2V6.8Z',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.4',
    strokeLinejoin: 'round',
  }))
}

/** The capability badges of one knowledge base. */
function CapabilityBadges(props) {
  const { base, t } = props
  const capabilities = base?.capabilities ?? {}
  const order = [
    ['wiki', 'kb.cap.wiki'],
    ['graph', 'kb.cap.graph'],
    ['vector', 'kb.cap.vector'],
    ['keyword', 'kb.cap.keyword'],
    ['faq', 'kb.cap.faq'],
  ]
  return order
    .filter(([key]) => capabilities[key] === true)
    .map(([key, label]) => h('span', { key, className: 'cwkb-kb-badge', 'data-key': key }, t(label)))
}

/**
 * The first screen of the panel: the knowledge bases themselves, shown as
 * folders. Opening one enters the documents, wiki, graph and gallery of that
 * knowledge base, the way the WeKnora knowledge base page works.
 */
function KnowledgeBaseGrid(props) {
  const { bases, keyword, onOpen, t } = props
  const needle = (keyword ?? '').trim().toLowerCase()
  const list = (bases ?? []).filter(base => needle === ''
    || `${base?.name ?? ''} ${base?.description ?? ''}`.toLowerCase().includes(needle))
  if (list.length === 0)
    return h('div', { className: 'cwkb-center' }, t('kb.empty'))
  return h('div', { className: 'cwkb-kb-grid' },
    list.map(base => h('button', {
      key: base.id,
      type: 'button',
      className: 'cwkb-kb-card',
      title: t('kb.open'),
      onClick: () => onOpen(base.id),
    },
      h('div', { className: 'cwkb-kb-card-head' },
        h(FolderIcon, null),
        h('span', { className: 'cwkb-kb-name' }, base.name || base.id),
      ),
      h('div', { className: 'cwkb-kb-desc' }, base.description || t('kb.noDescription')),
      h('div', { className: 'cwkb-kb-meta' },
        h('span', { className: 'cwkb-kb-count' }, t('kb.documents', { count: base.knowledgeCount ?? 0 })),
        h('span', { className: 'cwkb-panel-spacer' }),
        h(CapabilityBadges, { base, t }),
      ),
    )),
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
  const [preview, setPreview] = useState(null)
  /** The object URL of the previewed file, so it can be released again. */
  const previewUrl = useRef('')
  /** The "add document" menu and the dialog it opens. */
  const [menuOpen, setMenuOpen] = useState(false)
  const [modal, setModal] = useState('')
  /** The upload progress and the messages it leaves behind. */
  const [uploading, setUploading] = useState(null)
  const [uploadErrors, setUploadErrors] = useState([])
  const [uploadNote, setUploadNote] = useState('')
  /** The text of the two dialogs. */
  const [urlValue, setUrlValue] = useState('')
  const [urlTitle, setUrlTitle] = useState('')
  const [manualTitle, setManualTitle] = useState('')
  const [manualContent, setManualContent] = useState('')
  /** The hidden file pickers: one for files, one for a folder. */
  const fileInput = useRef(null)
  const folderInput = useRef(null)
  /** Bumped after an upload so the list reloads. */
  const [reload, setReload] = useState(0)

  useEffect(() => () => {
    if (previewUrl.current)
      URL.revokeObjectURL(previewUrl.current)
  }, [])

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
  }, [base?.id, page, keyword, reload])

  /**
   * Send the picked files to the knowledge base, one after the other. The
   * service ingests a document per request, so the files queue up instead of
   * racing each other.
   * @param {FileList} files - the files the user picked.
   * @param {boolean} asFolder - whether the folder path is kept.
   * @returns {Promise<void>} resolves when every file was sent.
   */
  const uploadFiles = async (files, asFolder) => {
    const list = Array.from(files ?? [])
    if (list.length === 0)
      return
    setUploadErrors([])
    setUploadNote('')
    const failures = []
    let sent = 0
    for (const file of list) {
      if (file.size > 50 * 1024 * 1024) {
        failures.push(t('docs.uploadFailed', { name: file.name, reason: t('docs.tooLarge') }))
        continue
      }
      setUploading({ current: sent + 1, total: list.length, name: file.name })
      try {
        await bridgeUploadFile(file, {
          knowledgeBaseId: base.id,
          displayName: asFolder && file.webkitRelativePath ? file.webkitRelativePath : undefined,
        })
        sent += 1
      }
      catch (failure) {
        failures.push(t('docs.uploadFailed', { name: file.name, reason: failure?.message ?? String(failure) }))
      }
    }
    setUploading(null)
    setUploadErrors(failures)
    if (sent > 0) {
      setUploadNote(t('docs.uploaded', { count: sent }))
      setReload(value => value + 1)
    }
  }

  /**
   * Hand the files of a picker to the upload queue and reset the picker, so
   * the same file can be picked again later.
   * @param {object} event - the change event of the file input.
   * @param {boolean} asFolder - whether the folder path is kept.
   */
  const onFilesPicked = (event, asFolder) => {
    const files = event.target.files
    event.target.value = ''
    uploadFiles(files, asFolder)
  }

  /** Import a web page as a document of the knowledge base. */
  const importUrl = () => {
    const url = urlValue.trim()
    if (url === '')
      return
    setUploadErrors([])
    bridgeRead('upload-url', { knowledgeBaseId: base.id, url, title: urlTitle.trim() === '' ? undefined : urlTitle.trim() })
      .then(() => {
        setModal('')
        setUrlValue('')
        setUrlTitle('')
        setUploadNote(t('docs.uploaded', { count: 1 }))
        setReload(value => value + 1)
      })
      .catch(failure => setUploadErrors([failure?.message ?? String(failure)]))
  }

  /**
   * Create a document from the Markdown typed in the dialog.
   * @param {string} status - `draft` keeps it out of the index.
   */
  const createManual = (status) => {
    const title = manualTitle.trim()
    if (title === '' || manualContent.trim() === '') {
      setUploadErrors([t('docs.manualEmpty')])
      return
    }
    setUploadErrors([])
    bridgeRead('manual-document', { knowledgeBaseId: base.id, title, content: manualContent, status })
      .then(() => {
        setModal('')
        setManualTitle('')
        setManualContent('')
        setUploadNote(t('docs.uploaded', { count: 1 }))
        setReload(value => value + 1)
      })
      .catch(failure => setUploadErrors([failure?.message ?? String(failure)]))
  }

  /** Close the "add document" menu when the click lands outside of it. */
  useEffect(() => {
    if (!menuOpen)
      return undefined
    const close = () => setMenuOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menuOpen])

  /**
   * Fetch the original file and show what the browser can render of it.
   * Images are shown as images, PDFs in the built-in reader, Word documents
   * through the vendored renderer and plain text as text. The remaining
   * Office formats have no browser renderer, so the parsed content the
   * service stored takes their place.
   * @param {object} document_ - the document row that was clicked.
   */
  const loadPreview = (document_) => {
    const path = document_.filePath
    const kind = fileKind(document_.fileType)
    const extension = fileExtension(document_.fileType)
    const renderable = kind === 'image' || kind === 'pdf' || kind === 'text' || extension === 'docx'
    if (!path || !renderable) {
      setPreview({ kind: 'none' })
      return
    }
    setPreview({ kind: 'loading' })
    bridgeBlob(path)
      .then(async file => {
        if (previewUrl.current)
          URL.revokeObjectURL(previewUrl.current)
        previewUrl.current = file.url
        if (kind === 'text') {
          const text = await file.blob.text()
          setPreview({ kind: 'text', text })
          return
        }
        if (extension === 'docx') {
          setPreview({ kind: 'docx', blob: file.blob })
          return
        }
        setPreview({ kind, url: file.url })
      })
      .catch(failure => setPreview({ kind: 'error', error: failure?.message ?? String(failure) }))
  }

  const open = (document_) => {
    setDetailLoading(true)
    setDetailError('')
    setDetail(null)
    setPreview(null)
    bridgeRead('document', { knowledgeId: document_.id })
      .then(value => {
        setDetail(value)
        setDetailLoading(false)
      })
      .catch(failure => {
        setDetailError(failure?.message ?? String(failure))
        setDetailLoading(false)
      })
    loadPreview(document_)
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

  /** The preview block of the detail pane. */
  const previewPane = preview === null
    ? null
    : preview.kind === 'loading'
      ? h('div', { className: 'cwkb-center' }, t('common.loading'))
      : preview.kind === 'error'
        ? h(Notice, { kind: 'error' }, preview.error)
        : preview.kind === 'image'
          ? h('img', { className: 'cwkb-preview-image', src: preview.url, alt: detail?.document?.title ?? '' })
          : preview.kind === 'pdf'
            ? h('iframe', {
              className: 'cwkb-preview-frame',
              src: preview.url,
              title: detail?.document?.fileName ?? t('docs.preview'),
            })
            : preview.kind === 'docx'
              ? h(DocxPreview, { blob: preview.blob, t })
              : preview.kind === 'text'
                ? h('pre', { className: 'cwkb-preview-text' }, preview.text)
                : h(Notice, null, t('docs.noNativePreview'))

  const list = documents ?? []
  return h('div', { className: 'cwkb-panel-body' },
    h('div', { className: 'cwkb-list-pane' },
      h('div', { className: 'cwkb-list-head' },
        h('span', null, t('common.total', { count: total })),
        h('span', { className: 'cwkb-panel-spacer' }),
        h('div', { className: 'cwkb-add' },
          h('button', {
            type: 'button',
            className: 'cwkb-panel-button cwkb-panel-button-primary',
            disabled: uploading !== null,
            onClick: () => setMenuOpen(value => !value),
          }, `+ ${t('docs.add')}`),
          menuOpen
            ? h('div', { className: 'cwkb-add-menu' },
              h('button', {
                type: 'button',
                onClick: () => {
                  setMenuOpen(false)
                  fileInput.current?.click()
                },
              }, t('docs.addFile')),
              h('button', {
                type: 'button',
                onClick: () => {
                  setMenuOpen(false)
                  folderInput.current?.click()
                },
              }, t('docs.addFolder')),
              h('button', {
                type: 'button',
                onClick: () => {
                  setMenuOpen(false)
                  setModal('url')
                },
              }, t('docs.addUrl')),
              h('button', {
                type: 'button',
                onClick: () => {
                  setMenuOpen(false)
                  setModal('manual')
                },
              }, t('docs.addManual')),
            )
            : null,
        ),
      ),
      h('div', { className: 'cwkb-list-scroll' },
        error ? h(Notice, { kind: 'error' }, error) : null,
        uploading ? h(Notice, null, t('docs.uploading', { current: uploading.current, total: uploading.total, name: uploading.name })) : null,
        uploadNote && uploadErrors.length === 0 ? h(Notice, null, uploadNote) : null,
        uploadErrors.map((message, index) => h(Notice, { key: `upload-error-${index}`, kind: 'error' }, message)),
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
          previewPane === null
            ? null
            : h('section', { className: 'cwkb-section' },
              h('h4', { className: 'cwkb-section-title' }, t('docs.preview')),
              previewPane,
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
    h('input', {
      ref: fileInput,
      type: 'file',
      multiple: true,
      className: 'cwkb-hidden-input',
      onChange: event => onFilesPicked(event, false),
    }),
    h('input', {
      ref: folderInput,
      type: 'file',
      multiple: true,
      webkitdirectory: '',
      className: 'cwkb-hidden-input',
      onChange: event => onFilesPicked(event, true),
    }),
    modal === 'url'
      ? h(PanelModal, {
        title: t('docs.urlTitle'),
        onClose: () => setModal(''),
        t,
        footer: h('div', { className: 'cwkb-modal-actions' },
          h('button', { type: 'button', className: 'cwkb-panel-button', onClick: () => setModal('') }, t('common.close')),
          h('button', { type: 'button', className: 'cwkb-panel-button cwkb-panel-button-primary', onClick: importUrl }, t('common.confirm')),
        ),
      },
      h('label', { className: 'cwkb-field' },
        h('span', { className: 'cwkb-field-label' }, t('docs.urlLabel')),
        h('input', {
          className: 'cwkb-input',
          type: 'text',
          value: urlValue,
          placeholder: t('docs.urlPlaceholder'),
          onChange: event => setUrlValue(event.target.value),
        }),
      ),
      h('p', { className: 'cwkb-hint' }, t('docs.urlHint')),
      )
      : null,
    modal === 'manual'
      ? h(PanelModal, {
        title: t('docs.manualTitle'),
        onClose: () => setModal(''),
        t,
        footer: h('div', { className: 'cwkb-modal-actions' },
          h('button', { type: 'button', className: 'cwkb-panel-button', onClick: () => setModal('') }, t('common.close')),
          h('button', { type: 'button', className: 'cwkb-panel-button', onClick: () => createManual('draft') }, t('docs.manualDraft')),
          h('button', { type: 'button', className: 'cwkb-panel-button cwkb-panel-button-primary', onClick: () => createManual('publish') }, t('docs.manualPublish')),
        ),
      },
      h('label', { className: 'cwkb-field' },
        h('span', { className: 'cwkb-field-label' }, t('docs.manualName')),
        h('input', {
          className: 'cwkb-input',
          type: 'text',
          value: manualTitle,
          onChange: event => setManualTitle(event.target.value),
        }),
      ),
      h('textarea', {
        className: 'cwkb-textarea',
        rows: 12,
        value: manualContent,
        placeholder: t('docs.manualPlaceholder'),
        onChange: event => setManualContent(event.target.value),
      }),
      )
      : null,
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

  // A page can also be opened from another tab, for instance by clicking a
  // node of the graph.
  useEffect(() => {
    const slug = props.openSlug
    if (!slug)
      return
    openPage(slug)
  }, [props.openSlug, base?.id])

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
    .force('charge', D3_FORCE.forceManyBody().strength(-90).distanceMax(420))
    .force('collide', D3_FORCE.forceCollide().radius(node => nodeRadius(node) + 3).strength(0.85))
    .force('center', D3_FORCE.forceCenter(width / 2, height / 2))
    .force('x', D3_FORCE.forceX(width / 2).strength(0.035))
    .force('y', D3_FORCE.forceY(height / 2).strength(0.035))
    .alphaDecay(0.02)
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
function drawGraph(canvas, state, view, hover) {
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
  for (const link of simLinks) {
    const source = link.source
    const target = link.target
    if (!source?.x || !target?.x)
      continue
    const sourceSlug = source.slug ?? source
    const targetSlug = target.slug ?? target
    const lit = hover !== null && (sourceSlug === hover.slug || targetSlug === hover.slug)
    context.strokeStyle = lit ? 'rgba(47, 111, 237, .75)' : 'rgba(140, 150, 170, .26)'
    context.beginPath()
    context.moveTo(source.x, source.y)
    context.lineTo(target.x, target.y)
    context.stroke()
  }
  for (const node of simNodes) {
    if (node.x === undefined || node.y === undefined)
      continue
    const lit = hover !== null && neighbours.has(node.slug)
    const radius = nodeRadius(node) * (lit ? 1.35 : 1)
    context.beginPath()
    context.fillStyle = typeColor(node.page_type)
    context.globalAlpha = hover === null || lit ? 1 : 0.35
    context.arc(node.x, node.y, radius, 0, Math.PI * 2)
    context.fill()
    context.globalAlpha = 1
    if (node.fx !== null && node.fx !== undefined) {
      context.strokeStyle = 'rgba(47, 111, 237, .9)'
      context.lineWidth = 1.5 / view.scale
      context.beginPath()
      context.arc(node.x, node.y, radius + 2.5 / view.scale, 0, Math.PI * 2)
      context.stroke()
    }
  }
  const maxLinks = simNodes.reduce((max, node) => Math.max(max, Number(node.link_count ?? 0)), 1)
  context.fillStyle = 'rgba(60, 68, 84, .85)'
  context.font = `${11 / view.scale}px system-ui, -apple-system, sans-serif`
  context.textAlign = 'center'
  for (const node of simNodes) {
    if (node.x === undefined || node.y === undefined)
      continue
    if (Number(node.link_count ?? 0) < maxLinks * 0.45)
      continue
    context.fillText(node.title ?? node.slug, node.x, node.y + 14 / view.scale)
  }
  context.restore()
}

/** The graph canvas: the wiki's link graph, drawn and explorable. */
function GraphCanvas(props) {
  const { nodes, edges, onSelect, apiRef } = props
  const canvasRef = useRef(null)
  const viewRef = useRef({ scale: 1, x: 0, y: 0 })
  const dragRef = useRef(null)
  const stateRef = useRef(null)
  const hoverRef = useRef(null)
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
    const paint = () => drawGraph(canvasRef.current, stateRef.current, viewRef.current, hoverRef.current)
    state.simulation.on('tick', paint)
    state.simulation.alpha(1).restart()
    paint()
    if (apiRef)
      apiRef.current = {
        reheat: () => {
          state.simulation.alpha(1).restart()
        },
        stop: () => {
          state.simulation.stop()
        },
      }
    return () => {
      state.simulation.on('tick', null)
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
    drawGraph(canvasRef.current, stateRef.current, viewRef.current, hoverRef.current)
  }

  return h('div', { className: 'cwkb-graph-wrap' },
    h('canvas', {
      ref: canvasRef,
      className: 'cwkb-graph-canvas',
      onWheel: (event) => {
        event.preventDefault()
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
  /** The running simulation, so the toolbar can reheat it. */
  const simApi = useRef(null)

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
  // The filtered graph is memoised: the simulation is rebuilt whenever these
  // arrays change, so they must keep their identity between renders.
  const shown = useMemo(() => (filter === ''
    ? nodes
    : nodes.filter(node => String(node.title ?? '').toLowerCase().includes(filter) || String(node.slug ?? '').toLowerCase().includes(filter))), [nodes, filter])
  const shownEdges = useMemo(() => {
    const slugs = new Set(shown.map(node => node.slug))
    return edges.filter(edge => slugs.has(edge.source) && slugs.has(edge.target))
  }, [edges, shown])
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
      h('button', {
        type: 'button',
        className: 'cwkb-panel-button',
        onClick: () => simApi.current?.reheat?.(),
      }, t('graph.relayout')),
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
          apiRef: simApi,
          onSelect: (slug) => {
            props.onSelectNode?.(slug)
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
  /** The wiki page another tab asked for, for instance by clicking a node. */
  const [wikiSlug, setWikiSlug] = useState('')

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
  const searchPlaceholder = base
    ? (tab === 'wiki' ? t('wiki.search') : t('header.search'))
    : t('header.searchBases')
  /** Entering a knowledge base clears the search, which meant something else. */
  const openBase = (id) => {
    setBaseId(id)
    setSearch('')
  }
  /** Leaving a knowledge base returns to the folder list. */
  const closeBase = () => {
    setBaseId('')
    setSearch('')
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
      t,
    }),
    base === null ? null : h(PanelTabs, { tab, onTab: setTab, t }),
    error
      ? h(Notice, { kind: 'error' }, `${t('error.title')}: ${error}`)
      : null,
    bases === null
      ? h('div', { className: 'cwkb-center' }, t('common.loading'))
      : base === null
        ? h(KnowledgeBaseGrid, { bases: bases ?? [], keyword: search, onOpen: openBase, t })
        : tab === 'docs'
          ? h(DocsTab, { base, search, t })
          : tab === 'wiki'
            ? h(WikiTab, { base, search, openSlug: wikiSlug, t })
            : tab === 'graph'
              ? h(GraphTab, {
                base,
                t,
                onSelectNode: (slug) => {
                  setWikiSlug(slug)
                  setTab('wiki')
                },
              })
              : h(GalleryTab, { base, t }),
  )
}
