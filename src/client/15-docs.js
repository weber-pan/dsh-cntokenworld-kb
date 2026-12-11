/**
 * The documents tab: the files of one knowledge base.
 *
 * The tab lists the documents with their icons and parse state, and offers
 * the operations the service exposes on them: rename, move, tag, reparse,
 * cancel a running parse, regenerate the summary and delete. Several
 * documents can be picked at once for the bulk operations.
 */

/**
 * The parse status of a document, as a dot and a word.
 *
 * The dot carries the colour and the word carries the meaning, so a list of
 * statuses is readable without relying on hue alone — and a row of tinted
 * pills, which is what this was, makes a document list look like a row of
 * traffic lights.
 * @param {object} props - `status` as the service reports it, `t` the locale.
 * @returns {object|null} the rendered status, or nothing when there is none.
 */
function StatusBadge(props) {
  const { status, t } = props
  const key = String(status ?? '').toLowerCase()
  if (key === '')
    return null
  return h('span', { className: 'cwkb-status', 'data-tone': statusTone(key) }, t(`docs.status.${key}`))
}

/** One entry of a row menu or of the bulk action bar. */
function MenuButton(props) {
  const { label, onClick, tone, disabled } = props
  return h('button', {
    type: 'button',
    className: tone === 'danger' ? 'cwkb-menu-item cwkb-menu-item-danger' : 'cwkb-menu-item',
    disabled: disabled === true,
    // The menu lives inside the row it belongs to, so the click has to stop
    // here instead of reaching the row behind it. The button does that itself
    // rather than the menu around it: a container that swallows clicks is a
    // click target of its own, and a keyboard user cannot reach it.
    onClick: event => {
      event?.stopPropagation?.()
      if (disabled === true)
        return
      onClick?.(event)
    },
  }, label)
}

/**
 * One bulk action as a chip: the design system's chip control with an
 * optional danger tone for destructive actions.
 * @param {object} props - the chip's own props.
 * @returns {object} the rendered chip button.
 */
function BulkChip(props) {
  const { label, onClick, tone, disabled } = props
  return h('button', {
    type: 'button',
    className: tone === 'danger' ? 'cwkb-chip cwkb-chip-danger' : 'cwkb-chip',
    disabled: disabled === true,
    onClick: event => {
      if (disabled === true)
        return
      onClick?.(event)
    },
  }, label)
}

/**
 * The label of one file of the progress card: the state of an upload, or the
 * parse state the service reports for a document.
 * @param {string} state - the file's state.
 * @param {Function} t - the translation function.
 * @returns {string} the label to show.
 */
function progressStateLabel(state, t) {
  const key = String(state ?? '').toLowerCase()
  if (key === 'uploading')
    return t('docs.progressFileUploading')
  if (key === 'uploaded')
    return t('docs.progressFileUploaded')
  if (key === 'upload-failed')
    return t('docs.progressFileFailed')
  const label = t(`docs.status.${key}`)
  if (typeof label !== 'string' || label === '' || label === `docs.status.${key}`)
    return key
  return label
}

/**
 * The floating card that follows an upload: it counts the files on their way
 * to the service and then the documents the service is parsing.
 * @param {object} props - the card's own props.
 * @returns {object} the rendered card.
 */
function UploadProgressCard(props) {
  const { progress, t } = props
  if (!progress)
    return null
  const rows = progress.rows ?? []
  const total = rows.length
  const finished = rows.filter(row => ['completed', 'cancelled', 'failed', 'upload-failed'].includes(row.state)).length
  const failed = rows.filter(row => row.state === 'failed' || row.state === 'upload-failed').length
  const ratio = total > 0 ? Math.round((finished / total) * 100) : 0
  const title = progress.phase === 'upload'
    ? t('docs.progressUploading', { current: progress.current ?? finished, total })
    : progress.phase === 'done'
      ? (failed > 0 ? t('docs.progressFailed', { count: failed }) : t('docs.progressDone', { count: finished }))
      : t('docs.progressParsing', { current: finished, total })
  return h('div', { className: 'cwkb-progress' },
    h('div', { className: 'cwkb-progress-head' },
      h('span', { className: 'cwkb-progress-title' }, title),
      h('span', { className: 'cwkb-progress-ratio' }, `${ratio}%`),
    ),
    h('div', { className: 'cwkb-progress-bar' },
      h('div', { className: 'cwkb-progress-fill', style: { width: `${ratio}%` } })),
    h('div', { className: 'cwkb-progress-rows' },
      rows.map(row => h('div', { key: row.key, className: 'cwkb-progress-row' },
        h('span', { className: 'cwkb-progress-name' }, row.name),
        h('span', {
          className: 'cwkb-progress-state',
          'data-state': row.state,
          ...(progress.phase === 'parse' && row.state === 'pending'
            ? { 'data-pulse': 'true' } : {}),
        }, progressStateLabel(row.state, t)),
      ))),
  )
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
  /** Which half of the detail pane is visible: the native preview, the source info or the chunks. */
  const [detailTab, setDetailTab] = useState('preview')
  /** Preview magnification, 1 = fit width; reset whenever another document opens. */
  const [zoom, setZoom] = useState(1)
  /** The chunk whose workspace is open, if any. */
  const [chunkOpen, setChunkOpen] = useState('')
  /** Bumped after a chunk changed, so the chunk list reads itself again. */
  const [chunkVersion, setChunkVersion] = useState(0)
  /** The object URL of the previewed file, so it can be released again. */
  const previewUrl = useRef('')
  /** The "add document" menu and the dialog it opens. */
  const [menuOpen, setMenuOpen] = useState(false)
  const [modal, setModal] = useState('')
  /** The upload progress and the messages it leaves behind. */
  const [uploading, setUploading] = useState(null)
  const [uploadErrors, setUploadErrors] = useState([])
  const [uploadNote, setUploadNote] = useState('')
  /** The files the user picked, waiting for the confirmation of the dialog. */
  const [pendingFiles, setPendingFiles] = useState([])
  /** Whether the picked files came from the folder picker. */
  const [pendingFolder, setPendingFolder] = useState(false)
  /** The parsing settings of the upload dialog and the ones the user touched. */
  const [uploadConfig, setUploadConfig] = useState({ values: {}, dirty: {} })
  /** The tags the upload dialog attaches to the new documents. */
  const [uploadTagChoice, setUploadTagChoice] = useState([])
  /** The floating card that follows the upload and the parse. */
  const [progress, setProgress] = useState(null)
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
  /** Whether the filter panel is open; the filters are behind it by default. */
  const [filtersOpen, setFiltersOpen] = useState(false)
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
  /** The card that follows an asynchronous task of the service. */
  const { task, runTask, dismissTask } = useTaskRunner(t)
  /** The knowledge bases the picked documents may be moved to. */
  const [moveBases, setMoveBases] = useState([])
  const [moveBaseChoice, setMoveBaseChoice] = useState('')
  /** The document another tab asked for, opened as soon as it is known. */
  const openedFocus = useRef('')
  /** The documents the running upload created, so the card can follow them. */
  const trackedDocs = useRef([])
  /** The progress card's current value, the copy the poller reads. */
  const progressRef = useRef(null)
  /** The timer that hides the finished progress card. */
  const hideTimer = useRef(null)

  useEffect(() => () => {
    if (previewUrl.current)
      URL.revokeObjectURL(previewUrl.current)
    if (hideTimer.current !== null) {
      clearTimeout(hideTimer.current)
      hideTimer.current = null
    }
    trackedDocs.current = []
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
   * Replace the progress card's state and keep the copy the poller reads.
   * @param {object|Function} value - the new state, or a function of the old one.
   */
  const setProgressCard = value => {
    const next = typeof value === 'function' ? value(progressRef.current) : value
    progressRef.current = next
    setProgress(next)
  }

  /**
   * Move one file of the progress card into a new state.
   * @param {string} key - the file's key.
   * @param {string} state - the new state.
   */
  const markRow = (key, state) => {
    setProgressCard(current => current === null
      ? current
      : { ...current, rows: current.rows.map(row => (row.key === key ? { ...row, state } : row)) })
  }

  /** Hide the finished progress card after a few seconds. */
  const scheduleHide = () => {
    if (hideTimer.current !== null)
      clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => {
      hideTimer.current = null
      setProgressCard(null)
    }, 5000)
  }

  /**
   * The parsing settings the knowledge base holds today: the values the
   * upload dialog starts with.
   * @returns {object} the default values of the dialog's fields.
   */
  /** File types an OCR pass makes sense for, matched by extension. */
  const OCR_FILE_TYPES = ['pdf', 'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'tiff', 'tif']

  /** File types an ASR pass makes sense for, matched by extension. */
  const ASR_FILE_TYPES = ['mp3', 'wav', 'm4a', 'aac', 'flac', 'ogg', 'opus', 'wma', 'amr', 'mp4', 'mov', 'm4v', 'webm']

  /**
   * The extension of a picked file, without the dot, in lower case.
   * @param {object} file - one picked file.
   * @returns {string} the extension or an empty string.
   */
  const pickedFileExtension = file => {
    const name = String(file?.name ?? '')
    const dot = name.lastIndexOf('.')
    return dot === -1 ? '' : name.slice(dot + 1).toLowerCase()
  }

  /**
   * The upload dialog's initial values. The knowledge base's current settings
   * are the starting point; OCR and ASR additionally follow the picked files,
   * because a folder of photos obviously wants an OCR pass and an audio file
   * obviously wants a transcription, and asking about either is noise.
   * @param {object[]} files - the picked files.
   * @returns {object} the initial values of the dialog.
   */
  const defaultUploadConfig = files => {
    const question = base?.questionGenerationConfig ?? {}
    const ocr = base?.imageProcessingConfig?.image_actions?.ocr ?? {}
    const hasOcrFile = (files ?? []).some(file => OCR_FILE_TYPES.includes(pickedFileExtension(file)))
    const hasAsrFile = (files ?? []).some(file => ASR_FILE_TYPES.includes(pickedFileExtension(file)))
    return {
      extract: base?.extractConfig?.enabled === true,
      question: question.enabled === true,
      questionCount: Number(question.question_count ?? 3),
      ocr: hasOcrFile ? true : (Array.isArray(ocr.on) ? ocr.on : []).length > 0,
      asr: hasAsrFile ? true : base?.asrConfig?.enabled === true,
    }
  }

  /**
   * Change one field of the upload dialog and remember that the user touched
   * it, so only the settings somebody changed reach the knowledge base.
   * @param {string} key - the field's name.
   * @param {*} value - the field's new value.
   */
  const changeUploadConfig = (key, value) => {
    setUploadConfig(current => ({
      values: { ...current.values, [key]: value },
      dirty: { ...current.dirty, [key]: true },
    }))
  }

  /**
   * Build the per-upload process_config overrides from the upload dialog
   * checkboxes. These ride along with each file as a JSON form field, so
   * they never touch the knowledge base configuration.
   * @returns {object|null} the process_config overrides, or null if none.
   */
  const uploadProcessConfig = () => {
    const values = uploadConfig.values ?? {}
    const dirty = uploadConfig.dirty ?? {}
    const config = {}
    if (dirty.extract === true)
      config.summary_enabled = values.extract === true
    if (dirty.question === true) {
      config.question_generation_config = { enabled: values.question === true }
      if (dirty.questionCount === true)
        config.question_generation_config.question_count = Number(values.questionCount)
    }
    else if (dirty.questionCount === true) {
      config.question_generation_config = { question_count: Number(values.questionCount) }
    }
    if (dirty.ocr === true) {
      const ocr = base?.imageProcessingConfig?.image_actions?.ocr ?? {}
      const actions = Array.isArray(ocr.on) ? ocr.on : []
      config.image_processing_config = {
        ...(base?.imageProcessingConfig ?? {}),
        image_actions: {
          ...(base?.imageProcessingConfig?.image_actions ?? {}),
          ocr: { ...ocr, on: values.ocr === true ? (actions.length > 0 ? actions : ['basic']) : [] },
        },
      }
    }
    if (dirty.asr === true)
      config.asr_config = { ...(base?.asrConfig ?? {}), enabled: values.asr === true }
    return Object.keys(config).length > 0 ? config : null
  }

  /**
   * Read the parse state of the documents the running upload created and move
   * the progress card into its finished state when they are all done.
   * @returns {Promise<void>} resolves when the card was updated.
   */
  const pollParseState = async () => {
    const tracked = trackedDocs.current
    if (tracked.length === 0)
      return
    let value = {}
    try {
      value = await bridgeRead('documents', { knowledgeBaseId: base.id, page: 1, pageSize: 100 })
    }
    catch {
      return
    }
    const list = Array.isArray(value.documents) ? value.documents : []
    const byId = new Map(list.map(item => [item.id, item]))
    const rows = (progressRef.current?.rows ?? []).map(row => {
      const entry = tracked.find(item => item.key === row.key)
      if (!entry)
        return row
      const document = byId.get(entry.id)
      if (!document)
        return row
      const state = String(document.parseStatus ?? document.parse_status ?? 'pending').toLowerCase()
      return { ...row, state }
    })
    const finished = tracked.every(entry => {
      const row = rows.find(item => item.key === entry.key)
      return row !== undefined && ['completed', 'cancelled', 'failed'].includes(row.state)
    })
    setProgressCard(current => current === null ? current : { ...current, rows, phase: finished ? 'done' : 'parse' })
    if (finished) {
      setReload(value => value + 1)
      scheduleHide()
    }
  }

  useEffect(() => {
    if (progress?.phase !== 'parse')
      return undefined
    let cancelled = false
    const timer = setInterval(() => {
      if (!cancelled)
        pollParseState()
    }, 2000)
    pollParseState()
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [progress?.phase, progress?.run])

  /**
   * Send the picked files to the knowledge base, one after the other. The
   * service ingests a document per request, so the files queue up instead of
   * racing each other.
   * @param {Array} entries - the files of the upload dialog.
   * @param {boolean} asFolder - whether the folder path is kept.
   * @param {string[]} tagIds - the tags to attach to the new documents.
   * @param {object|null} processConfig - per-upload processing overrides.
   * @returns {Promise<void>} resolves when every file was sent.
   */
  const uploadFiles = async (entries, asFolder, tagIds = [], processConfig = null) => {
    const list = Array.from(entries ?? [])
    if (list.length === 0)
      return
    setUploadErrors([])
    setUploadNote('')
    const failures = []
    const created = []
    let sent = 0
    setProgressCard({
      phase: 'upload',
      current: 0,
      total: list.length,
      run: (progressRef.current?.run ?? 0) + 1,
      rows: list.map(entry => ({ key: entry.key, name: entry.name, state: 'pending' })),
    })
    for (const entry of list) {
      const file = entry.file
      if (!file)
        continue
      if (file.size > 50 * 1024 * 1024) {
        failures.push(t('docs.uploadFailed', { name: entry.name, reason: t('docs.tooLarge') }))
        markRow(entry.key, 'upload-failed')
        continue
      }
      setUploading({ current: sent + 1, total: list.length, name: entry.name })
      setProgressCard(current => (current === null ? current : { ...current, current: sent + 1 }))
      markRow(entry.key, 'uploading')
      try {
        const value = await bridgeUploadFile(file, {
          knowledgeBaseId: base.id,
          displayName: entry.relativePath ?? undefined,
          processConfig,
        })
        const document = value?.document ?? value ?? {}
        if (document.id)
          created.push({ id: document.id, key: entry.key, name: entry.name })
        sent += 1
        markRow(entry.key, 'uploaded')
      }
      catch (failure) {
        failures.push(t('docs.uploadFailed', { name: entry.name, reason: failure?.message ?? String(failure) }))
        markRow(entry.key, 'upload-failed')
      }
    }
    setUploading(null)
    if (tagIds.length > 0 && created.length > 0) {
      try {
        await bridgeRead('documents-tags', {
          knowledgeBaseId: base.id,
          knowledgeIds: created.map(item => item.id),
          tagIds,
        })
      }
      catch (failure) {
        failures.push(t('docs.uploadTagFailed', { reason: failure?.message ?? String(failure) }))
      }
    }
    trackedDocs.current = created
    setUploadErrors(failures)
    if (sent > 0)
      setUploadNote(t('docs.uploaded', { count: sent }))
    setReload(value => value + 1)
    if (created.length > 0) {
      setProgressCard(current => (current === null ? current : {
        ...current,
        phase: 'parse',
        rows: current.rows.map(row => (created.some(item => item.key === row.key) ? { ...row, state: 'pending' } : row)),
      }))
    }
    else {
      scheduleHide()
    }
  }

  /**
   * Take the files of a picker into the confirmation dialog and reset the
   * picker, so the same file can be picked again later.
   * @param {object} event - the change event of the file input.
   * @param {boolean} asFolder - whether the folder path is kept.
   */
  const onFilesPicked = (event, asFolder) => {
    const picked = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (picked.length === 0)
      return
    setPendingFiles(picked.map((file, index) => ({
      key: `${file.name}-${file.size}-${file.lastModified ?? 0}-${index}`,
      name: asFolder && file.webkitRelativePath ? file.webkitRelativePath : file.name,
      size: file.size,
      file,
      relativePath: asFolder && file.webkitRelativePath ? file.webkitRelativePath : undefined,
    })))
    setPendingFolder(asFolder === true)
    setUploadConfig({ values: defaultUploadConfig(picked), dirty: {} })
    setUploadTagChoice([])
    setModal('upload')
  }

  /** Close the upload dialog and drop the files it was holding. */
  const cancelUpload = () => {
    setModal('')
    setPendingFiles([])
    setUploadTagChoice([])
  }

  /**
   * Apply the parsing settings the user changed, upload the files of the
   * dialog and attach the chosen tags to the documents that were created. A
   * knowledge base update that fails only warns: the upload goes on.
   */
  const confirmUpload = async () => {
    if (uploading !== null || pendingFiles.length === 0)
      return
    const files = pendingFiles
    const chosen = uploadTagChoice
    const folder = pendingFolder
    setModal('')
    setPendingFiles([])
    setUploadTagChoice([])
    let warning = ''
    const processConfig = uploadProcessConfig()
    await uploadFiles(files, folder, chosen, processConfig)
    if (warning !== '')
      setUploadErrors(current => current.concat(warning))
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

  /**
   * Delete the documents the delete dialog was opened for.
   *
   * The service deletes them in the background and keeps no progress record
   * of its own, so the documents are the record: one that is gone has been
   * deleted, and the task is over when every one of them is gone. A document
   * that is still there when the wait is over did not make it, and the card
   * says so instead of dropping it.
   */
  const deleteDocuments = () => {
    if (targets.length === 0)
      return
    setUploadErrors([])
    const ids = [...targets]
    bridgeRead('documents-batch-delete', { knowledgeBaseId: base.id, knowledgeIds: ids })
      .then(() => {
        setModal('')
        setSelected([])
        return runTask({
          title: t('task.deleting'),
          read: () => readTaskDocuments(base.id, ids),
          isFinal: documents => documents.size === 0,
          build: (documents, final) => {
            const left = documents ?? new Map()
            const gone = ids.length - left.size
            // A document that is still there when the task is over was not
            // deleted. The service keeps no reason for that, so the card says
            // what it knows instead of inventing one.
            const leftBehind = final
              ? ids
                .filter(id => left.has(id))
                .map(id => ({
                  name: left.get(id)?.title || left.get(id)?.fileName || id,
                  reason: t('task.notDeleted'),
                }))
              : []
            return {
              percent: ids.length > 0 ? Math.round((gone / ids.length) * 100) : 100,
              processed: gone,
              total: ids.length,
              failedCount: leftBehind.length,
              failed: leftBehind,
              message: '',
              error: '',
            }
          },
        })
      })
      .then(() => {
        setReload(value => value + 1)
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

  /**
   * Parse the picked documents again.
   *
   * The service parses them in the background and keeps no progress record,
   * so the documents are the record. A document that reached a final parse
   * state after the task was submitted is done, and a document that failed
   * says why, in the words of the service.
   */
  const reparse = (ids) => {
    setUploadErrors([])
    const list = [...ids]
    const startedAt = Date.now()
    bridgeRead('documents-batch-reparse', { knowledgeBaseId: base.id, knowledgeIds: list })
      .then(() => {
        setRowMenu('')
        return runTask({
          title: t('task.reparsing'),
          read: () => readTaskDocuments(base.id, list),
          isFinal: documents => list.every(id => isReparsed(documents.get(id), startedAt)),
          build: (documents, final) => {
            const left = documents ?? new Map()
            const done = list.filter(id => isReparsed(left.get(id), startedAt))
            const broken = list
              .filter(id => String(left.get(id)?.parseStatus ?? '').toLowerCase() === 'failed')
              .map(id => ({
                name: left.get(id)?.title || left.get(id)?.fileName || id,
                reason: left.get(id)?.errorMessage ?? '',
              }))
            // A document the service never touched did not fail on its own —
            // it simply never ran, and the card has to say so.
            const untouched = final
              ? list
                .filter(id => !isReparsed(left.get(id), startedAt))
                .map(id => ({
                  name: left.get(id)?.title || left.get(id)?.fileName || id,
                  reason: t('task.notParsed'),
                }))
              : []
            return {
              percent: list.length > 0 ? Math.round((done.length / list.length) * 100) : 100,
              processed: done.length,
              total: list.length,
              failedCount: broken.length + untouched.length,
              failed: broken.concat(untouched),
              message: '',
              error: '',
            }
          },
        })
      })
      .then(() => {
        setReload(value => value + 1)
      })
      .catch(report)
  }

  /**
   * Move the picked documents into another knowledge base.
   *
   * The service moves them in the background and keeps a progress record of
   * its own, so the card follows that record: how many documents it handled,
   * how many failed and the reason it gave.
   */
  const moveToBase = () => {
    if (moveBaseChoice === '')
      return
    setUploadErrors([])
    const ids = [...targets]
    const target = moveBaseChoice
    bridgeRead('documents-move-to-base', {
      knowledgeBaseId: base.id,
      sourceKnowledgeBaseId: base.id,
      targetKnowledgeBaseId: target,
      knowledgeIds: ids,
    })
      .then(value => {
        setModal('')
        setSelected([])
        if (!value.taskId) {
          setUploadErrors([t('docs.moveBaseFailed', { reason: value.message ?? '' })])
          return null
        }
        return runTask({
          title: t('task.moving'),
          read: async () => {
            const progress = await bridgeRead('documents-move-progress', { taskId: value.taskId })
            return progress?.progress ?? {}
          },
          isFinal: record => ['completed', 'failed'].includes(String(record?.status ?? '').toLowerCase()),
          build: record => taskStateFromServerRecord(record),
        })
      })
      .then(() => {
        setReload(value => value + 1)
        props.onBasesChanged?.()
      })
      .catch(report)
  }

  /**
   * Read the knowledge bases the picked documents may be moved to.
   */
  const openMoveBase = () => {
    setTargets(selected)
    setMoveBaseChoice('')
    setModal('moveBase')
    bridgeRead('knowledge-bases', {})
      .then(value => {
        const list = Array.isArray(value?.knowledgeBases) ? value.knowledgeBases : []
        setMoveBases(list.filter(item => item.id !== base.id))
      })
      .catch(failure => {
        setUploadErrors([failure?.message ?? String(failure)])
      })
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
    const close = event => {
      // A press inside a menu belongs to that menu. The browser sends the
      // press, the release and the click as three separate events, so a
      // menu that vanishes with the press takes the item away before its
      // click lands — and the item never reacts at all.
      const target = event?.target
      if (typeof target?.closest === 'function'
        && target.closest('.cwkb-add-menu, .cwkb-row-menu') !== null)
        return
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
    // The list hands the row over as `filePath`; a freshly parsed row can
    // still arrive with the service's own `file_path` spelling, so both are
    // read. Without a path there is nothing to fetch and the preview stays
    // empty instead of failing loudly.
    const path = document_.filePath ?? document_.file_path ?? ''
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
    setZoom(1)
    const path = document_.filePath ?? document_.file_path ?? ''
    const kind = fileKind(document_.fileType)
    const extension = fileExtension(document_.fileType)
    const renderable = kind === 'image' || kind === 'pdf' || kind === 'text' || extension === 'docx'
    // Without a stored original file (uploads excepted) there is nothing to
    // preview natively, so the parsed chunks are the useful view: open on
    // them directly instead of showing an empty preview notice.
    setDetailTab(path !== '' && renderable ? 'preview' : 'chunks')
    setChunkOpen('')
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
   * Read the selected document again.
   *
   * A chunk that was edited or deleted leaves the document's own copy of the
   * chunks behind, so the detail is read again after such a change.
   */
  const reloadDetail = () => {
    const id = String(detail?.document?.id ?? '').trim()
    if (id === '')
      return
    bridgeRead('document', { knowledgeId: id })
      .then(value => setDetail(value))
      .catch(() => {
        // The chunk list carries its own error; the detail keeps what it has.
      })
  }

  /**
   * A chunk was changed in the workspace.
   *
   * The list beside the workspace still shows the chunk as it was, so it is
   * read again; the document detail is read again as well, because it keeps
   * a copy of the chunks of its own.
   */
  const chunkChanged = () => {
    setChunkVersion(current => current + 1)
    reloadDetail()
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
    const path = detail?.document?.filePath ?? detail?.document?.file_path ?? ''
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

  /** The preview block of the detail pane, optionally magnified. */
  const previewBody = preview === null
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
  const zoomable = preview !== null && ['image', 'pdf', 'docx', 'text'].includes(preview.kind)
  const previewPane = previewBody === null
    ? null
    : h('div', { className: 'cwkb-preview-shell' },
      zoomable
        ? h('div', { className: 'cwkb-preview-toolbar' },
          h('button', {
            type: 'button',
            className: 'cwkb-btn cwkb-btn-ghost',
            'aria-label': t('docs.zoomOut'),
            title: t('docs.zoomOut'),
            onClick: () => setZoom(value => Math.max(0.5, Number(value.toFixed(2)) - 0.25)),
          }, h(Icon, { name: 'zoomOut', size: 'md' })),
          h('span', { className: 'cwkb-preview-zoom-label' }, `${Math.round(zoom * 100)}%`),
          h('button', {
            type: 'button',
            className: 'cwkb-btn cwkb-btn-ghost',
            'aria-label': t('docs.zoomIn'),
            title: t('docs.zoomIn'),
            onClick: () => setZoom(value => Math.min(4, Number(value.toFixed(2)) + 0.25)),
          }, h(Icon, { name: 'zoomIn', size: 'md' })),
          h('button', {
            type: 'button',
            className: 'cwkb-btn cwkb-btn-ghost',
            onClick: () => setZoom(1),
          }, t('docs.zoomFit')),
        )
        : null,
      h('div', { className: 'cwkb-preview-zoomwrap' },
        h('div', { className: 'cwkb-preview-zoominner', style: zoom !== 1 ? { transform: `scale(${zoom})` } : null },
          previewBody,
        ),
      ),
    )

  const list = documents ?? []
  const filtersActive = folderPath !== '' || tagId !== '' || parseStatus !== ''
  const activeFilterCount = [folderPath, tagId, parseStatus].filter(value => value !== '').length

  /** One labelled filter row: the label is a caption, never a placeholder. */
  const filterRow = (label, control) => h('div', { className: 'cwkb-filter-row' },
    h('label', null, label),
    control,
  )

  /** The filters, behind the toggle. */
  const filterBar = h('div', { className: 'cwkb-filters' },
    filterRow(t('docs.filter.folder'), h('select', {
      className: 'cwkb-panel-select',
      value: folderPath,
      'aria-label': t('docs.filter.folder'),
      onChange: event => setFolderPath(event.target.value),
    },
    h('option', { key: 'root', value: '' }, t('docs.filter.root')),
    folders.map(folder => h('option', { key: folder.path, value: folder.path }, `${folder.name} (${folder.documentCount})`)),
    )),
    filterRow(t('docs.filter.tag'), h('select', {
      className: 'cwkb-panel-select',
      value: tagId,
      'aria-label': t('docs.filter.tag'),
      onChange: event => setTagId(event.target.value),
    },
    h('option', { key: 'all', value: '' }, t('docs.filter.all')),
    tags.map(tag => h('option', { key: tag.id, value: tag.id }, `${tag.name} (${tag.knowledgeCount})`)),
    )),
    filterRow(t('docs.filter.status'), h('select', {
      className: 'cwkb-panel-select',
      value: parseStatus,
      'aria-label': t('docs.filter.status'),
      onChange: event => setParseStatus(event.target.value),
    },
    h('option', { key: 'all', value: '' }, t('docs.filter.all')),
    h('option', { key: 'completed', value: 'completed' }, t('docs.status.completed')),
    h('option', { key: 'processing', value: 'processing' }, t('docs.status.processing')),
    h('option', { key: 'pending', value: 'pending' }, t('docs.status.pending')),
    h('option', { key: 'failed', value: 'failed' }, t('docs.status.failed')),
    h('option', { key: 'cancelled', value: 'cancelled' }, t('docs.status.cancelled')),
    )),
    filterRow(t('docs.sort'), h('select', {
      className: 'cwkb-panel-select',
      value: sortBy,
      'aria-label': t('docs.sort'),
      onChange: event => setSortBy(event.target.value),
    },
    h('option', { key: 'updated_at', value: 'updated_at' }, t('docs.sort.updated')),
    h('option', { key: 'created_at', value: 'created_at' }, t('docs.sort.created')),
    h('option', { key: 'file_name', value: 'file_name' }, t('docs.sort.name')),
    )),
    filtersActive
      ? h('button', {
        type: 'button',
        className: 'cwkb-panel-button cwkb-panel-button-ghost',
        onClick: () => {
          setFolderPath('')
          setTagId('')
          setParseStatus('')
        },
      }, t('docs.filter.clear'))
      : null,
    // Folder management belongs with the folder filter: it is what the filter
    // reads, and putting it in the toolbar cost the row its width and pushed
    // the primary action onto a second line.
    h('div', { className: 'cwkb-filter-foot' },
      h('span', { className: 'cwkb-hint' }, t('docs.folders.hint')),
      h('button', {
        type: 'button',
        className: 'cwkb-panel-button',
        onClick: () => {
          setFolderFrom('')
          setFolderTo('')
          setModal('folders')
        },
      }, h(Icon, { name: 'folder', size: 'md' }), t('docs.folders.manage')),
    ),
  )

  /* The tools are not filters: they change how the list is arranged rather than
     what it contains, so they sit with the count and the primary action instead
     of taking a row of their own. Every one of them carries a word or an icon
     that names it — an icon alone is a guess, and "is this a folder or a view?"
     is the question the old toolbar made the user ask twice. */
  const toolButtons = [
    h('button', {
      key: 'filters',
      type: 'button',
      className: 'cwkb-filter-toggle',
      'aria-expanded': filtersOpen ? 'true' : 'false',
      'data-active': filtersActive ? 'true' : 'false',
      onClick: () => setFiltersOpen(value => !value),
    },
    h(Icon, { name: 'sliders', size: 'sm' }),
    t('docs.filter.toggle'),
    filtersActive ? h('span', { key: 'n', className: 'cwkb-count' }, String(activeFilterCount)) : null,
    h(Icon, { key: 'c', name: 'chevronDown', size: 'sm', className: 'cwkb-chevron' }),
    ),
    h('span', { key: 'gap', className: 'cwkb-panel-spacer' }),
    h('button', {
      key: 'order',
      type: 'button',
      className: 'cwkb-panel-button cwkb-panel-button-icon',
      title: `${t('docs.sort')}: ${sortOrder === 'desc' ? t('docs.order.desc') : t('docs.order.asc')}`,
      'aria-label': `${t('docs.sort')}: ${sortOrder === 'desc' ? t('docs.order.desc') : t('docs.order.asc')}`,
      onClick: () => setSortOrder(current => (current === 'desc' ? 'asc' : 'desc')),
    }, h(Icon, { name: sortOrder === 'desc' ? 'arrowDownUp' : 'chevronUp', size: 'md' })),
    h('div', {
      key: 'view',
      className: 'cwkb-seg',
      role: 'group',
      'aria-label': t('docs.view.list'),
    },
    h('button', {
      type: 'button',
      className: 'cwkb-seg-item',
      'aria-pressed': view === 'list' ? 'true' : 'false',
      title: t('docs.view.list'),
      'aria-label': t('docs.view.list'),
      onClick: () => setView('list'),
    }, h(Icon, { name: 'list', size: 'sm' })),
    h('button', {
      type: 'button',
      className: 'cwkb-seg-item',
      'aria-pressed': view === 'grid' ? 'true' : 'false',
      title: t('docs.view.grid'),
      'aria-label': t('docs.view.grid'),
      onClick: () => setView('grid'),
    }, h(Icon, { name: 'grid', size: 'sm' })),
    ),
  ]

  /** The action menu of one row. */
  const rowMenuOf = item => h('div', { className: 'cwkb-row-menu' },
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
  const rowOf = item => h('div', {    key: item.id,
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
    title: item.title || item.fileName || '',
    'aria-selected': detail?.document?.id === item.id ? 'true' : 'false',
    onClick: () => open(item),
  },
  h(TypeTile, { fileType: item.fileType }),
  h('span', { className: 'cwkb-row-main' },
    h('span', { className: 'cwkb-row-title', title: item.title || item.fileName || '' }, item.title || item.fileName || '—'),
    h('span', { className: 'cwkb-row-meta' }, joinMeta([formatSizeOrNull(item.fileSize), formatTimeShort(item.updatedAt)])),
    item.parseStatus === 'failed' && item.errorMessage
      ? h('span', { className: 'cwkb-row-error', title: item.errorMessage }, item.errorMessage)
      : null,
    h('span', { className: 'cwkb-row-tags' },
      (item.tags ?? []).map(tag => h('span', { key: tag.id, className: 'cwkb-chip cwkb-chip-tag' }, tag.name)),
      item.folderPath ? h('span', { className: 'cwkb-row-folder', title: item.folderPath }, item.folderPath) : null,
    ),
  ),
  ),
  h(StatusBadge, { status: item.parseStatus, t }),
  h('button', {
    type: 'button',
    className: 'cwkb-row-more',
    'aria-label': t('docs.more'),
    title: t('docs.more'),
    onClick: event => {
      event.stopPropagation()
      setRowMenu(rowMenu === item.id ? '' : item.id)
    },
  }, h(Icon, { name: 'more', size: 'md' })),
  rowMenu === item.id ? rowMenuOf(item) : null,
  )

  /** One document of the card view. */
  const cardOf = item => h('div', {
    key: item.id,
    className: 'cwkb-card',
    'data-selected': selected.includes(item.id) ? 'true' : 'false',
  },
  h('div', { className: 'cwkb-card-head' },
    h(TypeTile, { fileType: item.fileType }),
    h(StatusBadge, { status: item.parseStatus, t }),
  ),
  h('button', {
    type: 'button',
    className: 'cwkb-card-title',
    onClick: () => open(item),
  }, item.title || item.fileName || '—'),
  h('div', { className: 'cwkb-card-meta' }, joinMeta([formatSizeOrNull(item.fileSize), formatTimeShort(item.updatedAt)])),
  item.parseStatus === 'failed' && item.errorMessage
    ? h('div', { className: 'cwkb-row-error', title: item.errorMessage }, item.errorMessage)
    : null,
  h('div', { className: 'cwkb-row-tags' },
    (item.tags ?? []).map(tag => h('span', { key: tag.id, className: 'cwkb-chip cwkb-chip-tag' }, tag.name)),
  ),
  )

  /** The documents that failed to parse, with the reason the service gave. */
  const failed = (documents ?? []).filter(item => item?.parseStatus === 'failed')
  /** A failed document names its reason, so the user can act on it. */
  const failedNotice = failed.length === 0
    ? null
    : h(Notice, { kind: 'error' },
        h('span', null, t('docs.failedNotice', { count: failed.length })),
        h('button', {
          type: 'button',
          className: 'cwkb-panel-button',
          onClick: () => reparse(failed.map(item => item.id)),
        }, t('docs.failedRetry')))

  return h('div', { className: 'cwkb-panel-body' },
    h('div', { className: 'cwkb-list-pane' },
      // Two deliberate rows rather than one that wraps: the count and the
      // primary action own the first, the list-shaping tools own the second.
      // A single row of six controls in a 300–420 px column wraps at whatever
      // width the window happens to be, which is how the primary action ended up
      // alone on a line of its own.
      h('div', { className: 'cwkb-list-head' },
        h('span', null, t('common.total', { count: total })),
        h('span', { className: 'cwkb-panel-spacer' }),
        h('div', { className: 'cwkb-add' },
          h('button', {
            type: 'button',
            className: 'cwkb-panel-button cwkb-panel-button-primary',
            disabled: uploading !== null,
            onClick: () => {
              if (uploading !== null)
                return
              setMenuOpen(value => !value)
            },
          }, h(Icon, { name: 'plus', size: 'md' }), t('docs.add')),
          menuOpen
            ? h('div', { className: 'cwkb-add-menu' },
              h(MenuButton, {
                label: t('docs.addFile'),
                onClick: () => {
                  fileInput.current?.click()
                  setMenuOpen(false)
                },
              }),
              h(MenuButton, {
                label: t('docs.addFolder'),
                onClick: () => {
                  folderInput.current?.click()
                  setMenuOpen(false)
                },
              }),
              h(MenuButton, {
                label: t('docs.addUrl'),
                onClick: () => {
                  setMenuOpen(false)
                  setModal('url')
                },
              }),
              h(MenuButton, {
                label: t('docs.addManual'),
                onClick: () => {
                  setMenuOpen(false)
                  setModal('manual')
                },
              }),
            )
            : null,
        ),
      ),
      h('div', { className: 'cwkb-list-tools' }, toolButtons),
      filtersOpen ? h('div', { className: 'cwkb-filter-panel' }, filterBar) : null,
      failedNotice,      selected.length > 0
        ? h('div', { className: 'cwkb-bulk' },
          h('span', { className: 'cwkb-bulk-count' }, t('docs.selected', { count: selected.length })),
          h(BulkChip, {
            label: t('docs.bulk.reparse'),
            onClick: () => reparse(selected),
          }),
          h(BulkChip, {
            label: t('docs.bulk.move'),
            onClick: () => {
              setTargets(selected)
              setMoveValue('')
              setModal('move')
            },
          }),
          h(BulkChip, {
            label: t('docs.bulk.moveBase'),
            onClick: openMoveBase,
          }),
          h(BulkChip, {
            label: t('docs.bulk.tag'),
            onClick: () => {
              setTargets(selected)
              setTagChoice([])
              setModal('tags')
            },
          }),
          h(BulkChip, {
            label: t('docs.bulk.download'),
            onClick: () => downloadSelected(),
          }),
          h(BulkChip, {
            label: t('docs.bulk.delete'),
            tone: 'danger',
            onClick: () => {
              setTargets(selected)
              setModal('delete')
            },
          }),
          h(BulkChip, {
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
        !error && loading && list.length === 0 ? h(DocumentSkeletons, { count: 6 }) : null,
        !error && !loading && list.length === 0
          ? h(EmptyState, {
            kind: filtersActive || keyword !== '' ? 'search' : 'document',
            title: filtersActive || keyword !== '' ? t('docs.emptyFilter') : t('docs.empty'),
            hint: filtersActive || keyword !== '' ? t('docs.emptyFilterHint') : t('docs.emptyHint'),
          })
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
            onClick: () => setPage(current => Math.min(Math.max(1, Math.ceil(total / 50)), current + 1)),
          }, t('common.next')),
        )
        : null,
    ),
    h('div', { className: 'cwkb-detail-pane' },
      detailError ? h(Notice, { kind: 'error' }, detailError) : null,
      detailLoading ? h('div', { className: 'cwkb-center' }, t('common.loading')) : null,
      !detailLoading && !detail
        ? h(EmptyState, {
          kind: 'document',
          title: t('docs.noSelection'),
          hint: t('docs.noSelectionHint'),
        })
        : null,
      detail && !detailLoading
        ? h('div', { className: 'cwkb-detail-scroll' },
          h('div', { className: 'cwkb-detail-head', style: { padding: '0 0 12px', borderBottom: 'none' } },
            h(TypeTile, { fileType: detail.document.fileType, large: true }),
            h('div', { style: { minWidth: 0 } },
              h('h3', { className: 'cwkb-detail-title' }, detail.document.title || detail.document.fileName),
              h('div', { className: 'cwkb-detail-meta' },
                h(StatusBadge, { status: detail.document.parseStatus, t }),
                formatSizeOrNull(detail.document.fileSize)
                  ? h('span', null, formatSizeOrNull(detail.document.fileSize))
                  : null,
                h('span', null, formatTime(detail.document.updatedAt)),
                detail.document.folderPath ? h('span', { className: 'cwkb-row-folder' }, detail.document.folderPath) : null,
              ),
            ),
            h('div', { className: 'cwkb-detail-actions' },
              detail.document.filePath
                ? h('button', { type: 'button', className: 'cwkb-panel-button', onClick: download }, h(Icon, { name: 'download', size: 'md' }), t('common.download'))
                : null,
            ),
          ),
          (detail.document.tags ?? []).length > 0
            ? h('div', { className: 'cwkb-chips', style: { padding: '0 0 12px' } },
              detail.document.tags.map(tag => h('span', { key: tag.id, className: 'cwkb-chip cwkb-chip-tag' }, tag.name)))
            : null,
          h('div', { className: 'cwkb-tabs cwkb-detail-tabs', role: 'tablist' },
            h('button', {
              type: 'button',
              role: 'tab',
              className: 'cwkb-tab',
              'aria-selected': detailTab === 'preview' ? 'true' : 'false',
              onClick: () => setDetailTab('preview'),
            }, h(Icon, { name: 'eye', size: 'md' }), t('docs.preview')),
            h('button', {
              type: 'button',
              role: 'tab',
              className: 'cwkb-tab',
              'aria-selected': detailTab === 'sourceInfo' ? 'true' : 'false',
              onClick: () => setDetailTab('sourceInfo'),
            }, h(Icon, { name: 'fileSearch', size: 'md' }), t('docs.info')),
            h('button', {
              type: 'button',
              role: 'tab',
              className: 'cwkb-tab',
              'aria-selected': detailTab === 'chunks' ? 'true' : 'false',
              onClick: () => setDetailTab('chunks'),
            }, h(Icon, { name: 'boxes', size: 'md' }), t('chunk.tab')),
          ),
          detailTab === 'preview'
            ? h('div', { className: 'cwkb-detail-tab-body' },
              previewPane === null
                ? h('div', { className: 'cwkb-center' }, t('common.loading'))
                : previewPane,
            )
            : null,
          detailTab === 'chunks'
            ? h('div', { className: 'cwkb-detail-tab-body' },
              h(ChunkList, {
                knowledgeId: detail.document.id,
                version: chunkVersion,
                t,
                onOpen: chunk => setChunkOpen(chunk.id),
                onChanged: reloadDetail,
              }),
            )
            : null,
          detailTab === 'sourceInfo'
            ? h('div', { className: 'cwkb-detail-tab-body' },
              h('section', { className: 'cwkb-section' },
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
    h('div', { className: 'cwkb-progress-stack' },
      h(UploadProgressCard, { progress, t }),
      h(TaskProgressCard, { task, t, onClose: dismissTask }),
    ),
    modal === 'upload'
      ? h(PanelModal, {
        title: t('docs.uploadTitle'),
        onClose: cancelUpload,
        t,
        footer: h('div', { className: 'cwkb-modal-actions' },
          h('button', { type: 'button', className: 'cwkb-panel-button', onClick: cancelUpload }, t('docs.uploadCancel')),
          h('button', {
            type: 'button',
            className: 'cwkb-panel-button cwkb-panel-button-primary',
            disabled: uploading !== null || pendingFiles.length === 0,
            onClick: confirmUpload,
          }, t('docs.uploadStart')),
        ),
      },
      h('section', { className: 'cwkb-upload-files' },
        h('div', { className: 'cwkb-upload-files-head' },
          h('span', null, t('docs.uploadFiles')),
          h('span', { className: 'cwkb-panel-spacer' }),
          h('span', null, t('docs.uploadFilesCount', { count: pendingFiles.length })),
        ),
        h('div', { className: 'cwkb-upload-file-list' },
          pendingFiles.map(entry => h('div', { key: entry.key, className: 'cwkb-upload-file' },
            h('span', { className: 'cwkb-upload-file-name' }, entry.name),
            h('span', { className: 'cwkb-upload-file-size' }, formatSize(entry.size)),
          ))),
      ),
      h('section', { className: 'cwkb-upload-section' },
        h('h4', { className: 'cwkb-section-title' },
          h(Icon, { name: 'sliders', size: 'sm' }),
          t('docs.uploadConfig'),
        ),
        h('p', { className: 'cwkb-hint' }, t('docs.uploadConfigIntro')),
        h('div', { className: 'cwkb-upload-grid' },
          h('label', { className: 'cwkb-upload-check' },
            h('input', {
              type: 'checkbox',
              checked: uploadConfig.values.extract === true,
              onChange: event => changeUploadConfig('extract', event.target.checked === true),
            }),
            h(Icon, { name: 'fileText', size: 'sm' }),
            h('span', null, t('docs.uploadExtract')),
          ),
          h('label', { className: 'cwkb-upload-check' },
            h('input', {
              type: 'checkbox',
              checked: uploadConfig.values.question === true,
              onChange: event => changeUploadConfig('question', event.target.checked === true),
            }),
            h(Icon, { name: 'sparkles', size: 'sm' }),
            h('span', null, t('docs.uploadQuestion')),
          ),
          h('label', { className: 'cwkb-upload-check' },
            h('input', {
              type: 'checkbox',
              checked: uploadConfig.values.ocr === true,
              onChange: event => changeUploadConfig('ocr', event.target.checked === true),
            }),
            h(Icon, { name: 'scanSearch', size: 'sm' }),
            h('span', null, t('docs.uploadOcr')),
          ),
          h('label', { className: 'cwkb-upload-check' },
            h('input', {
              type: 'checkbox',
              checked: uploadConfig.values.asr === true,
              onChange: event => changeUploadConfig('asr', event.target.checked === true),
            }),
            h(Icon, { name: 'mic', size: 'sm' }),
            h('span', null, t('docs.uploadAsr')),
          ),
        ),
        h('p', { className: 'cwkb-hint' }, t('docs.uploadConfigHint')),
      ),
      h('section', { className: 'cwkb-upload-section' },
        h('h4', { className: 'cwkb-section-title' }, t('docs.uploadTags')),
        tags.length === 0
          ? h(Notice, null, t('docs.uploadNoTags'))
          : h('div', { className: 'cwkb-tag-list' },
            tags.map(tag => h('label', { key: tag.id, className: 'cwkb-tag-item' },
              h('input', {
                type: 'checkbox',
                checked: uploadTagChoice.includes(tag.id),
                onChange: () => setUploadTagChoice(current => (current.includes(tag.id)
                  ? current.filter(id => id !== tag.id)
                  : current.concat(tag.id))),
              }),
              h('span', null, tag.name),
              h('span', { className: 'cwkb-panel-spacer' }),
              h('span', { className: 'cwkb-row-meta' }, `${tag.knowledgeCount ?? 0}`),
            ))),
        h('p', { className: 'cwkb-hint' }, t('docs.uploadTagsHint')),
      ),
      )
      : null,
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
    modal === 'moveBase'
      ? h(PanelModal, {
        title: t('docs.moveBaseTitle'),
        onClose: () => setModal(''),
        t,
        footer: h('div', { className: 'cwkb-modal-actions' },
          h('button', { type: 'button', className: 'cwkb-panel-button', onClick: () => setModal('') }, t('common.close')),
          h('button', {
            type: 'button',
            className: 'cwkb-panel-button cwkb-panel-button-primary',
            disabled: moveBaseChoice === '',
            onClick: moveToBase,
          }, t('common.confirm')),
        ),
      },
      h('p', { className: 'cwkb-hint' }, t('docs.moveBaseHint')),
      moveBases.length === 0
        ? h(Notice, null, t('docs.moveBaseNone'))
        : h('div', { className: 'cwkb-chip-row' },
          moveBases.map(item => h('button', {
            key: item.id,
            type: 'button',
            className: 'cwkb-chip cwkb-chip-button',
            'data-active': moveBaseChoice === item.id ? 'true' : 'false',
            onClick: () => setMoveBaseChoice(item.id),
          }, item.name || item.id))),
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
    chunkOpen === ''
      ? null
      : h(ChunkWorkspace, {
        knowledgeId: detail.document.id,
        chunkId: chunkOpen,
        t,
        onClose: () => setChunkOpen(''),
        onChanged: chunkChanged,
      }),
  )
}
