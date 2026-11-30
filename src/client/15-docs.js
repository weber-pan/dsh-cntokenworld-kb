/**
 * The documents tab: the files of one knowledge base.
 *
 * The tab lists the documents with their icons and parse state, and offers
 * the operations the service exposes on them: rename, move, tag, reparse,
 * cancel a running parse, regenerate the summary and delete. Several
 * documents can be picked at once for the bulk operations.
 */

/** The parse status of a document, as a coloured pill. */
function StatusBadge(props) {
  const { status, t } = props
  const key = String(status ?? '').toLowerCase()
  if (key === '')
    return null
  return h('span', { className: 'cwkb-badge', 'data-tone': statusTone(key) }, t(`docs.status.${key}`))
}

/** One entry of a row menu or of the bulk action bar. */
function MenuButton(props) {
  const { label, onClick, tone, disabled } = props
  return h('button', {
    type: 'button',
    className: tone === 'danger' ? 'cwkb-menu-item cwkb-menu-item-danger' : 'cwkb-menu-item',
    disabled: disabled === true,
    onClick,
  }, label)
}

/**
 * The documents tab: the knowledge base's files, the operations on them and
 * a preview of the selected one.
 * @param {object} props - the tab's own props.
 * @returns {object} the rendered tab.
 */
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
  /** Which half of the detail pane is visible: the native preview or the source info. */
  const [detailTab, setDetailTab] = useState('preview')
  /** The object URL of the previewed file, so it can be released again. */
  const previewUrl = useRef('')
  /** The "add document" menu and the dialog it opens. */
  const [menuOpen, setMenuOpen] = useState(false)
  const [modal, setModal] = useState('')
  /** The upload progress and the messages it leaves behind. */
  const [uploading, setUploading] = useState(null)
  const [uploadErrors, setUploadErrors] = useState([])
  const [uploadNote, setUploadNote] = useState('')
  /** The text of the two import dialogs. */
  const [urlValue, setUrlValue] = useState('')
  const [urlTitle, setUrlTitle] = useState('')
  const [manualTitle, setManualTitle] = useState('')
  const [manualContent, setManualContent] = useState('')
  /** The hidden file pickers: one for files, one for a folder. */
  const fileInput = useRef(null)
  const folderInput = useRef(null)
  /** Bumped after a change so the list reloads. */
  const [reload, setReload] = useState(0)
  /** The filters and the order of the list. */
  const [folderPath, setFolderPath] = useState('')
  const [tagId, setTagId] = useState('')
  const [parseStatus, setParseStatus] = useState('')
  const [sortBy, setSortBy] = useState('updated_at')
  const [sortOrder, setSortOrder] = useState('desc')
  const [view, setView] = useState('list')
  /** The documents the user picked for a bulk operation. */
  const [selected, setSelected] = useState([])
  /** The row whose action menu is open. */
  const [rowMenu, setRowMenu] = useState('')
  /** The tags and the folders of the knowledge base. */
  const [tags, setTags] = useState([])
  const [folders, setFolders] = useState([])
  /** The text of the operation dialogs. */
  const [renameValue, setRenameValue] = useState('')
  const [moveValue, setMoveValue] = useState('')
  const [newTagName, setNewTagName] = useState('')
  const [tagChoice, setTagChoice] = useState([])
  /** The documents the open dialog works on. */
  const [targets, setTargets] = useState([])
  /** The folder the rename dialog moves. */
  const [folderFrom, setFolderFrom] = useState('')
  const [folderTo, setFolderTo] = useState('')
  /** The document another tab asked for, opened as soon as it is known. */
  const openedFocus = useRef('')

  useEffect(() => () => {
    if (previewUrl.current)
      URL.revokeObjectURL(previewUrl.current)
  }, [])

  useEffect(() => {
    if (!base?.id)
      return undefined
    let cancelled = false
    setLoading(true)
    bridgeRead('documents', {
      knowledgeBaseId: base.id,
      page,
      pageSize: 50,
      keyword: keyword === '' ? undefined : keyword,
      folderPath: folderPath === '' ? undefined : folderPath,
      folderRecursive: folderPath === '' ? undefined : true,
      tagIds: tagId === '' ? [] : [tagId],
      parseStatus: parseStatus === '' ? undefined : parseStatus,
      sortBy,
      sortOrder,
    })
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
  }, [base?.id, page, keyword, reload, folderPath, tagId, parseStatus, sortBy, sortOrder])

  /** The tags and the folders of the knowledge base, for the filters. */
  useEffect(() => {
    if (!base?.id)
      return undefined
    let cancelled = false
    bridgeRead('tags', { knowledgeBaseId: base.id })
      .then(value => {
        if (!cancelled)
          setTags(Array.isArray(value.tags) ? value.tags : [])
      })
      .catch(() => {
        if (!cancelled)
          setTags([])
      })
    bridgeRead('folders', { knowledgeBaseId: base.id })
      .then(value => {
        if (!cancelled)
          setFolders(Array.isArray(value.folders) ? value.folders : [])
      })
      .catch(() => {
        if (!cancelled)
          setFolders([])
      })
    return () => { cancelled = true }
  }, [base?.id, reload])

  /** Report a failure of an operation in the notice area. */
  const report = failure => setUploadErrors([failure?.message ?? String(failure)])

  /** Announce a finished operation and reload the list. */
  const done = (note, reload_ = true) => {
    setUploadErrors([])
    if (note)
      setUploadNote(note)
    if (reload_)
      setReload(value => value + 1)
  }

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
    if (sent > 0)
      done(t('docs.uploaded', { count: sent }))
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
        done(t('docs.uploaded', { count: 1 }))
      })
      .catch(report)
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
        done(t('docs.uploaded', { count: 1 }))
      })
      .catch(report)
  }

  /** Rename the document the rename dialog was opened for. */
  const renameDocument = () => {
    const title = renameValue.trim()
    if (title === '' || targets.length === 0)
      return
    setUploadErrors([])
    bridgeRead('document-update', { knowledgeId: targets[0], title })
      .then(() => {
        setModal('')
        setRenameValue('')
        done(t('docs.done'))
      })
      .catch(report)
  }

  /**
   * Move documents into a folder of the knowledge base.
   * @param {string[]} ids - the documents to move.
   * @param {string} path - the target folder; an empty path is the root.
   */
  const moveDocuments = (ids, path) => {
    setUploadErrors([])
    bridgeRead('documents-move', { knowledgeBaseId: base.id, knowledgeIds: ids, folderPath: path })
      .then(() => {
        setModal('')
        setMoveValue('')
        done(t('docs.done'))
      })
      .catch(report)
  }

  /**
   * Attach the chosen tags to the documents.
   * @param {string[]} ids - the documents to tag.
   * @param {string[]} chosen - the tags to attach.
   */
  const applyTags = (ids, chosen) => {
    setUploadErrors([])
    bridgeRead('documents-tags', { knowledgeBaseId: base.id, knowledgeIds: ids, tagIds: chosen })
      .then(() => {
        setModal('')
        setTagChoice([])
        done(t('docs.done'))
      })
      .catch(report)
  }

  /** Create a tag in the knowledge base and return it. */
  const createTag = () => {
    const name = newTagName.trim()
    if (name === '') {
      setUploadErrors([t('docs.tagEmpty')])
      return
    }
    setUploadErrors([])
    bridgeRead('tag-create', { knowledgeBaseId: base.id, name })
      .then(value => {
        setNewTagName('')
        setTagChoice(current => current.concat(value.tag?.id ? [value.tag.id] : []))
        done(t('docs.done'))
      })
      .catch(report)
  }

  /** Delete the documents the delete dialog was opened for. */
  const deleteDocuments = () => {
    setUploadErrors([])
    bridgeRead('documents-batch-delete', { knowledgeBaseId: base.id, knowledgeIds: targets })
      .then(() => {
        setModal('')
        setSelected([])
        done(t('docs.done'))
      })
      .catch(report)
  }

  /**
   * Download the picked documents as one ZIP archive. The host bridge
   * fetches the archive, because the browser cannot authenticate itself.
   */
  const downloadSelected = () => {
    if (selected.length === 0)
      return
    setUploadErrors([])
    bridgePostBlob('documents-batch-download', { knowledgeBaseId: base.id, knowledgeIds: selected })
      .then(archive => {
        const anchor = document.createElement('a')
        anchor.href = archive.url
        anchor.download = archive.fileName || 'documents.zip'
        anchor.click()
        setTimeout(() => URL.revokeObjectURL(archive.url), 30000)
        done(t('docs.downloaded', { count: selected.length }))
      })
      .catch(report)
  }

  /**
   * Rename or move a folder with everything under it. The service merges
   * into the target when it already exists.
   */
  const moveFolder = () => {
    const from = folderFrom.trim()
    const to = folderTo.trim()
    if (from === '' || to === '') {
      setUploadErrors([t('docs.folders.hint')])
      return
    }
    setUploadErrors([])
    bridgeRead('folders-move', { knowledgeBaseId: base.id, from, to })
      .then(value => {
        setModal('')
        setFolderFrom('')
        setFolderTo('')
        setReload(current => current + 1)
        done(t('docs.folders.moved', { count: value.movedCount ?? 0 }))
      })
      .catch(report)
  }

  /** Parse the picked documents again. */
  const reparse = (ids) => {
    setUploadErrors([])
    bridgeRead('documents-batch-reparse', { knowledgeBaseId: base.id, knowledgeIds: ids })
      .then(() => {
        setRowMenu('')
        done(t('docs.done'))
      })
      .catch(report)
  }

  /** Stop the parser of a document that is still working. */
  const cancelParse = (id) => {
    setUploadErrors([])
    bridgeRead('document-cancel-parse', { knowledgeId: id })
      .then(() => {
        setRowMenu('')
        done(t('docs.done'))
      })
      .catch(report)
  }

  /** Let the service write a fresh summary of a document. */
  const regenerateSummary = (id) => {
    setUploadErrors([])
    bridgeRead('document-summary', { knowledgeId: id })
      .then(() => {
        setRowMenu('')
        done(t('docs.done'))
      })
      .catch(report)
  }

  /** Close the "add document" menu when the click lands outside of it. */
  useEffect(() => {
    if (!menuOpen && rowMenu === '')
      return undefined
    const close = () => {
      setMenuOpen(false)
      setRowMenu('')
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menuOpen, rowMenu])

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

  /** Show one document with its parsed content. */
  const open = (document_) => {
    setDetailLoading(true)
    setDetailError('')
    setDetail(null)
    setPreview(null)
    setDetailTab('preview')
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

  /**
   * Open the document another tab pointed at, such as a search hit. The
   * document is taken from the list when it is on the page and fetched from
   * the service otherwise.
   */
  useEffect(() => {
    const id = String(props.focusId ?? '').trim()
    if (id === '' || id === openedFocus.current)
      return undefined
    const known = (documents ?? []).find(item => item.id === id)
    if (known) {
      openedFocus.current = id
      open(known)
      return undefined
    }
    let cancelled = false
    setDetailLoading(true)
    setDetailError('')
    bridgeRead('document', { knowledgeId: id })
      .then(value => {
        if (cancelled)
          return
        openedFocus.current = id
        setDetail(value)
        setDetailLoading(false)
        if (value?.document)
          loadPreview(value.document)
      })
      .catch(failure => {
        if (!cancelled) {
          setDetailError(failure?.message ?? String(failure))
          setDetailLoading(false)
        }
      })
    return () => { cancelled = true }
  }, [props.focusId, documents])

  /** Save the original file of the selected document. */  const download = () => {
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

  /** Add or remove one document from the selection. */
  const toggleSelected = (id) => {
    setSelected(current => current.includes(id)
      ? current.filter(item => item !== id)
      : current.concat(id))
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
  const filtersActive = folderPath !== '' || tagId !== '' || parseStatus !== ''

  /** The filter row above the list. */
  const filterBar = h('div', { className: 'cwkb-filters' },
    h('select', {
      className: 'cwkb-panel-select',
      value: folderPath,
      'aria-label': t('docs.filter.folder'),
      onChange: event => setFolderPath(event.target.value),
    },
    h('option', { value: '' }, t('docs.filter.root')),
    folders.map(folder => h('option', { key: folder.path, value: folder.path }, `${folder.name} (${folder.documentCount})`)),
    ),
    h('select', {
      className: 'cwkb-panel-select',
      value: tagId,
      'aria-label': t('docs.filter.tag'),
      onChange: event => setTagId(event.target.value),
    },
    h('option', { value: '' }, t('docs.filter.tag')),
    tags.map(tag => h('option', { key: tag.id, value: tag.id }, `${tag.name} (${tag.knowledgeCount})`)),
    ),
    h('select', {
      className: 'cwkb-panel-select',
      value: parseStatus,
      'aria-label': t('docs.filter.status'),
      onChange: event => setParseStatus(event.target.value),
    },
    h('option', { value: '' }, t('docs.filter.status')),
    h('option', { value: 'completed' }, t('docs.status.completed')),
    h('option', { value: 'processing' }, t('docs.status.processing')),
    h('option', { value: 'pending' }, t('docs.status.pending')),
    h('option', { value: 'failed' }, t('docs.status.failed')),
    h('option', { value: 'cancelled' }, t('docs.status.cancelled')),
    ),
    h('select', {
      className: 'cwkb-panel-select',
      value: sortBy,
      'aria-label': t('docs.sort'),
      onChange: event => setSortBy(event.target.value),
    },
    h('option', { value: 'updated_at' }, t('docs.sort.updated')),
    h('option', { value: 'created_at' }, t('docs.sort.created')),
    h('option', { value: 'file_name' }, t('docs.sort.name')),
    ),
    h('button', {
      type: 'button',
      className: 'cwkb-panel-button',
      title: sortOrder === 'desc' ? t('docs.order.desc') : t('docs.order.asc'),
      onClick: () => setSortOrder(current => (current === 'desc' ? 'asc' : 'desc')),
    }, sortOrder === 'desc' ? '↓' : '↑'),
    h('span', { className: 'cwkb-panel-spacer' }),
    h('button', {
      type: 'button',
      className: 'cwkb-panel-button',
      title: t('docs.folders.manage'),
      onClick: () => {
        setFolderFrom('')
        setFolderTo('')
        setModal('folders')
      },
    }, '📁'),
    h('button', {
      type: 'button',
      className: 'cwkb-panel-button',
      'aria-pressed': view === 'grid' ? 'true' : 'false',
      title: t('docs.view.grid'),
      onClick: () => setView(current => (current === 'grid' ? 'list' : 'grid')),
    }, '▦'),
    filtersActive
      ? h('button', {
        type: 'button',
        className: 'cwkb-panel-button',
        onClick: () => {
          setFolderPath('')
          setTagId('')
          setParseStatus('')
        },
      }, t('docs.filter.all'))
      : null,
  )

  /** The action menu of one row. */
  const rowMenuOf = item => h('div', { className: 'cwkb-row-menu', onClick: event => event.stopPropagation() },
    h(MenuButton, {
      label: t('docs.rename'),
      onClick: () => {
        setTargets([item.id])
        setRenameValue(item.title || item.fileName || '')
        setModal('rename')
        setRowMenu('')
      },
    }),
    h(MenuButton, {
      label: t('docs.bulk.move'),
      onClick: () => {
        setTargets([item.id])
        setMoveValue(item.folderPath || '')
        setModal('move')
        setRowMenu('')
      },
    }),
    h(MenuButton, {
      label: t('docs.bulk.tag'),
      onClick: () => {
        setTargets([item.id])
        setTagChoice((item.tags ?? []).map(tag => tag.id))
        setModal('tags')
        setRowMenu('')
      },
    }),
    h(MenuButton, {
      label: t('docs.reparse'),
      onClick: () => reparse([item.id]),
    }),
    item.parseStatus === 'processing' || item.parseStatus === 'parsing'
      || item.parseStatus === 'finalizing' || item.parseStatus === 'pending'
      ? h(MenuButton, {
        label: t('docs.cancelParse'),
        onClick: () => cancelParse(item.id),
      })
      : null,
    h(MenuButton, {
      label: t('docs.regenerate'),
      onClick: () => regenerateSummary(item.id),
    }),
    h(MenuButton, {
      label: t('docs.delete'),
      tone: 'danger',
      onClick: () => {
        setTargets([item.id])
        setModal('delete')
        setRowMenu('')
      },
    }),
  )

  /** One document of the list. */
  const rowOf = item => h('div', {
    key: item.id,
    className: 'cwkb-row',
    'data-selected': selected.includes(item.id) ? 'true' : 'false',
  },
  h('input', {
    type: 'checkbox',
    className: 'cwkb-check',
    checked: selected.includes(item.id),
    'aria-label': item.title || item.fileName || '',
    onClick: event => event.stopPropagation(),
    onChange: () => toggleSelected(item.id),
  }),
  h('button', {
    type: 'button',
    className: 'cwkb-row-open',
    'aria-selected': detail?.document?.id === item.id ? 'true' : 'false',
    onClick: () => open(item),
  },
  h(FileIcon, { fileType: item.fileType }),
  h('span', { className: 'cwkb-row-main' },
    h('span', { className: 'cwkb-row-title' }, item.title || item.fileName || '—'),
    h('span', { className: 'cwkb-row-meta' }, `${formatSize(item.fileSize)} · ${formatTime(item.updatedAt)}`),
    h('span', { className: 'cwkb-row-tags' },
      (item.tags ?? []).map(tag => h('span', { key: tag.id, className: 'cwkb-chip cwkb-chip-tag' }, tag.name)),
      item.folderPath ? h('span', { className: 'cwkb-chip' }, item.folderPath) : null,
    ),
  ),
  ),
  h(StatusBadge, { status: item.parseStatus, t }),
  h('button', {
    type: 'button',
    className: 'cwkb-row-more',
    'aria-label': t('docs.more'),
    onClick: event => {
      event.stopPropagation()
      setRowMenu(rowMenu === item.id ? '' : item.id)
    },
  }, '⋯'),
  rowMenu === item.id ? rowMenuOf(item) : null,
  )

  /** One document of the card view. */
  const cardOf = item => h('div', {
    key: item.id,
    className: 'cwkb-card',
    'data-selected': selected.includes(item.id) ? 'true' : 'false',
  },
  h('div', { className: 'cwkb-card-head' },
    h(FileIcon, { fileType: item.fileType }),
    h(StatusBadge, { status: item.parseStatus, t }),
  ),
  h('button', {
    type: 'button',
    className: 'cwkb-card-title',
    onClick: () => open(item),
  }, item.title || item.fileName || '—'),
  h('div', { className: 'cwkb-card-meta' }, `${formatSize(item.fileSize)} · ${formatTime(item.updatedAt)}`),
  h('div', { className: 'cwkb-row-tags' },
    (item.tags ?? []).map(tag => h('span', { key: tag.id, className: 'cwkb-chip cwkb-chip-tag' }, tag.name)),
  ),
  )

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
      filterBar,
      selected.length > 0
        ? h('div', { className: 'cwkb-bulk' },
          h('span', null, t('docs.selected', { count: selected.length })),
          h('span', { className: 'cwkb-panel-spacer' }),
          h(MenuButton, {
            label: t('docs.bulk.reparse'),
            onClick: () => reparse(selected),
          }),
          h(MenuButton, {
            label: t('docs.bulk.move'),
            onClick: () => {
              setTargets(selected)
              setMoveValue('')
              setModal('move')
            },
          }),
          h(MenuButton, {
            label: t('docs.bulk.tag'),
            onClick: () => {
              setTargets(selected)
              setTagChoice([])
              setModal('tags')
            },
          }),
          h(MenuButton, {
            label: t('docs.bulk.download'),
            onClick: () => downloadSelected(),
          }),
          h(MenuButton, {
            label: t('docs.bulk.delete'),
            tone: 'danger',
            onClick: () => {
              setTargets(selected)
              setModal('delete')
            },
          }),
          h(MenuButton, {
            label: t('docs.bulk.clear'),
            onClick: () => setSelected([]),
          }),
        )
        : null,
      h('div', { className: 'cwkb-list-scroll' },
        error ? h(Notice, { kind: 'error' }, error) : null,
        uploading ? h(Notice, null, t('docs.uploading', { current: uploading.current, total: uploading.total, name: uploading.name })) : null,
        uploadNote && uploadErrors.length === 0 ? h(Notice, null, uploadNote) : null,
        uploadErrors.map((message, index) => h(Notice, { key: `upload-error-${index}`, kind: 'error' }, message)),
        !error && loading && list.length === 0 ? h(Notice, null, t('common.loading')) : null,
        !error && !loading && list.length === 0
          ? h(Notice, null, filtersActive ? t('docs.emptyFilter') : t('docs.empty'))
          : null,
        view === 'grid'
          ? h('div', { className: 'cwkb-doc-grid' }, list.map(cardOf))
          : list.map(rowOf),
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
          h('div', { className: 'cwkb-tabs cwkb-detail-tabs', role: 'tablist' },
            h('button', {
              type: 'button',
              role: 'tab',
              className: 'cwkb-tab',
              'aria-selected': detailTab === 'preview' ? 'true' : 'false',
              onClick: () => setDetailTab('preview'),
            }, t('docs.preview')),
            h('button', {
              type: 'button',
              role: 'tab',
              className: 'cwkb-tab',
              'aria-selected': detailTab === 'sourceInfo' ? 'true' : 'false',
              onClick: () => setDetailTab('sourceInfo'),
            }, t('docs.sourceInfo')),
          ),
          detailTab === 'preview'
            ? h('div', { className: 'cwkb-detail-tab-body' },
              previewPane === null
                ? h('div', { className: 'cwkb-center' }, t('common.loading'))
                : previewPane,
            )
            : null,
          detailTab === 'sourceInfo'
            ? h('div', { className: 'cwkb-detail-tab-body' },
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
                  detail.document.source
                    ? h('div', { className: 'cwkb-meta-item' }, h('span', { className: 'cwkb-meta-key' }, t('docs.source')), h('span', { className: 'cwkb-meta-value' }, detail.document.source))
                    : null,
                  detail.profile?.docType
                    ? h('div', { className: 'cwkb-meta-item' }, h('span', { className: 'cwkb-meta-key' }, '类型'), h('span', { className: 'cwkb-meta-value' }, detail.profile.docType))
                    : null,
                ),
                detail.document.errorMessage
                  ? h(Notice, { kind: 'error' }, detail.document.errorMessage)
                  : null,
                (detail.document.tags ?? []).length > 0
                  ? h('div', { className: 'cwkb-chips', style: { padding: '10px 0 0' } },
                    detail.document.tags.map(tag => h('span', { key: tag.id, className: 'cwkb-chip cwkb-chip-tag' }, tag.name)))
                  : null,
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
    modal === 'rename'
      ? h(PanelModal, {
        title: t('docs.renameTitle'),
        onClose: () => setModal(''),
        t,
        footer: h('div', { className: 'cwkb-modal-actions' },
          h('button', { type: 'button', className: 'cwkb-panel-button', onClick: () => setModal('') }, t('common.close')),
          h('button', { type: 'button', className: 'cwkb-panel-button cwkb-panel-button-primary', onClick: renameDocument }, t('common.confirm')),
        ),
      },
      h('label', { className: 'cwkb-field' },
        h('span', { className: 'cwkb-field-label' }, t('docs.renameTitle')),
        h('input', {
          className: 'cwkb-input',
          type: 'text',
          value: renameValue,
          onChange: event => setRenameValue(event.target.value),
        }),
      ),
      )
      : null,
    modal === 'move'
      ? h(PanelModal, {
        title: t('docs.moveTitle'),
        onClose: () => setModal(''),
        t,
        footer: h('div', { className: 'cwkb-modal-actions' },
          h('button', { type: 'button', className: 'cwkb-panel-button', onClick: () => setModal('') }, t('common.close')),
          h('button', {
            type: 'button',
            className: 'cwkb-panel-button cwkb-panel-button-primary',
            onClick: () => moveDocuments(targets, moveValue.trim()),
          }, t('common.confirm')),
        ),
      },
      h('label', { className: 'cwkb-field' },
        h('span', { className: 'cwkb-field-label' }, t('docs.folderPath')),
        h('input', {
          className: 'cwkb-input',
          type: 'text',
          value: moveValue,
          placeholder: t('docs.folderPath'),
          onChange: event => setMoveValue(event.target.value),
        }),
      ),
      h('p', { className: 'cwkb-hint' }, t('docs.folderHint')),
      folders.length > 0
        ? h('div', { className: 'cwkb-chip-row' },
          folders.map(folder => h('button', {
            key: folder.path,
            type: 'button',
            className: 'cwkb-chip cwkb-chip-button',
            onClick: () => setMoveValue(folder.path),
          }, folder.name)))
        : null,
      )
      : null,
    modal === 'folders'
      ? h(PanelModal, {
        title: t('docs.folders.title'),
        onClose: () => setModal(''),
        t,
        footer: h('div', { className: 'cwkb-modal-actions' },
          h('button', { type: 'button', className: 'cwkb-panel-button', onClick: () => setModal('') }, t('common.close')),
          h('button', {
            type: 'button',
            className: 'cwkb-panel-button cwkb-panel-button-primary',
            onClick: () => moveFolder(),
          }, t('common.confirm')),
        ),
      },
      h('label', { className: 'cwkb-field' },
        h('span', { className: 'cwkb-field-label' }, t('docs.folders.from')),
        h('input', {
          className: 'cwkb-input',
          type: 'text',
          value: folderFrom,
          placeholder: t('docs.folders.from'),
          onChange: event => setFolderFrom(event.target.value),
        }),
      ),
      h('label', { className: 'cwkb-field' },
        h('span', { className: 'cwkb-field-label' }, t('docs.folders.to')),
        h('input', {
          className: 'cwkb-input',
          type: 'text',
          value: folderTo,
          placeholder: t('docs.folders.to'),
          onChange: event => setFolderTo(event.target.value),
        }),
      ),
      folders.length === 0
        ? h(Notice, null, t('docs.folders.empty'))
        : h('div', { className: 'cwkb-chip-row' },
          folders.map(folder => h('button', {
            key: folder.path,
            type: 'button',
            className: 'cwkb-chip cwkb-chip-button',
            onClick: () => {
              setFolderFrom(folder.path)
              if (folderTo === '')
                setFolderTo(folder.path)
            },
          }, folder.name))),
      h('p', { className: 'cwkb-hint' }, t('docs.folders.hint')),
      )
      : null,
    modal === 'tags'
      ? h(PanelModal, {
        title: t('docs.tagsTitle'),
        onClose: () => setModal(''),
        t,
        footer: h('div', { className: 'cwkb-modal-actions' },
          h('button', { type: 'button', className: 'cwkb-panel-button', onClick: () => setModal('') }, t('common.close')),
          h('button', {
            type: 'button',
            className: 'cwkb-panel-button cwkb-panel-button-primary',
            onClick: () => applyTags(targets, tagChoice),
          }, t('common.confirm')),
        ),
      },
      tags.length === 0
        ? h(Notice, null, t('docs.noTags'))
        : h('div', { className: 'cwkb-tag-list' },
          tags.map(tag => h('label', { key: tag.id, className: 'cwkb-tag-item' },
            h('input', {
              type: 'checkbox',
              checked: tagChoice.includes(tag.id),
              onChange: () => setTagChoice(current => current.includes(tag.id)
                ? current.filter(id => id !== tag.id)
                : current.concat(tag.id)),
            }),
            h('span', null, tag.name),
            h('span', { className: 'cwkb-panel-spacer' }),
            h('span', { className: 'cwkb-row-meta' }, `${tag.knowledgeCount}`),
          ))),
      h('div', { className: 'cwkb-field-row' },
        h('input', {
          className: 'cwkb-input',
          type: 'text',
          value: newTagName,
          placeholder: t('docs.tagName'),
          onChange: event => setNewTagName(event.target.value),
        }),
        h('button', { type: 'button', className: 'cwkb-panel-button', onClick: createTag }, t('docs.tagNew')),
      ),
      )
      : null,
    modal === 'delete'
      ? h(PanelModal, {
        title: t('docs.delete'),
        onClose: () => setModal(''),
        t,
        footer: h('div', { className: 'cwkb-modal-actions' },
          h('button', { type: 'button', className: 'cwkb-panel-button', onClick: () => setModal('') }, t('common.close')),
          h('button', {
            type: 'button',
            className: 'cwkb-panel-button cwkb-panel-button-danger',
            onClick: deleteDocuments,
          }, t('common.confirm')),
        ),
      },
      h('p', null, t('docs.batchDeleteConfirm', { count: targets.length })),
      )
      : null,
  )
}
