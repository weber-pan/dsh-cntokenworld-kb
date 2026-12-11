/**
 * The chunks of one document: their list, their editor and their history.
 *
 * A document is split into chunks before it is indexed, and a chunk is what
 * the retrieval answers with. So when a search finds the wrong passage, the
 * place to fix it is the chunk: its body can be rewritten, an earlier version
 * can be restored, the questions the service generated for it can be changed,
 * and a chunk that does not belong to the document at all can be dropped.
 *
 * Every write goes through the host bridge, so the API key never reaches the
 * browser, and every write carries the revision it was made against: the
 * service refuses a stale write instead of overwriting somebody else's edit.
 */

/**
 * The chunk kinds the service can store. The panel asks for all of them,
 * because the service answers with the text chunks alone when the caller
 * stays silent.
 */
const CHUNK_TYPES = [
  'text',
  'parent_text',
  'image_ocr',
  'image_caption',
  'image_vector',
  'summary',
  'entity',
  'relationship',
  'faq',
  'web_search',
  'table_summary',
  'table_column',
  'wiki_page',
]

/**
 * The label of one chunk kind.
 *
 * The service names the kinds in English; the panel shows what the kind
 * actually holds, because "图片 OCR" and "图片描述" are two different
 * corrections.
 * @param {function} t - the locale function.
 * @param {string} type - the kind as the service reports it.
 * @returns {string} the label.
 */
function chunkTypeLabel(t, type) {
  const key = `chunk.type.${type}`
  const value = typeof t === 'function' ? t(key) : ''
  return typeof value === 'string' && value !== '' && value !== key ? value : type
}

/**
 * The kinds one filter entry stands for. The empty filter means every kind.
 * @param {string} filter - the filter the reader chose.
 * @returns {string[]} the kinds to ask the service for.
 */
function chunkTypesOf(filter) {
  if (filter === '' || filter === undefined || filter === null)
    return CHUNK_TYPES.slice()
  return [String(filter)]
}

/**
 * Whether a failure is the service refusing a stale write.
 *
 * The service answers 409 when the chunk moved on since the editor read it.
 * The status is the reliable signal; the message is the fallback for a host
 * that only reports the text.
 * @param {unknown} failure - what the bridge threw.
 * @returns {boolean} true when the write was refused as stale.
 */
function isChunkConflict(failure) {
  if (failure === null || failure === undefined)
    return false
  if (Number(failure?.status) === 409)
    return true
  const message = String(failure?.message ?? failure)
  return message.includes('409') || message.includes('modified by another user')
}

/**
 * The badge that tells how the chunk stands in the retrieval index.
 *
 * The service reports the index status as `ready`, `processing` or `failed`.
 * A ready chunk is the normal case and needs no badge at all, so only the
 * two states that ask for attention are shown.
 * @param {object} chunk - the chunk to describe.
 * @param {function} t - the locale function.
 * @returns {object|null} the badge, or nothing when the chunk is ready.
 */
function chunkIndexBadge(chunk, t) {
  const status = String(chunk?.indexStatus ?? '').trim().toLowerCase()
  if (status === '' || status === 'ready')
    return null
  const key = `chunk.index.${status}`
  const label = typeof t === 'function' ? t(key) : ''
  const text = typeof label === 'string' && label !== '' && label !== key ? label : status
  const tone = status === 'failed' ? 'danger' : 'warning'
  return h('span', { className: 'cwkb-badge', 'data-tone': tone }, text)
}

/**
 * The preview of a chunk body, clamped to a few lines.
 * @param {string} content - the body.
 * @returns {string} the preview.
 */
function chunkPreview(content) {
  const text = String(content ?? '').trim()
  if (text === '')
    return ''
  return text.length > 240 ? `${text.slice(0, 240)}…` : text
}

/**
 * How many chunks one page of the list holds.
 *
 * The service caps a page at a hundred chunks, and a page of fifty is what
 * the panel asks for: enough to read a document's passages in one go, few
 * enough that the list stays quick.
 */
const CHUNK_PAGE_SIZE = 50

/**
 * The list of the chunks of one document.
 *
 * The list is the way into every other chunk surface: a click opens the
 * chunk, and the chunk is where the body, the questions and the history live.
 * @param {object} props - the component's properties.
 * @param {string} props.knowledgeId - the document to read.
 * @param {function} props.t - the locale function.
 * @param {number} [props.version] - bumped after a chunk changed, so the list
 *   reads itself again.
 * @param {function} [props.onOpen] - called with the chunk that was opened.
 * @param {function} [props.onChanged] - called when a chunk was changed.
 * @returns {object} the rendered list.
 */
function ChunkList(props) {
  const { knowledgeId, t, onOpen, onChanged } = props
  const [chunks, setChunks] = useState(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [filter, setFilter] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  /** Bumped after a change, so the list reads itself again. */
  const [reload, setReload] = useState(0)

  useEffect(() => {
    if (!knowledgeId)
      return undefined
    let cancelled = false
    setLoading(true)
    bridgeRead('chunks', { knowledgeId, page, pageSize: CHUNK_PAGE_SIZE, chunkTypes: chunkTypesOf(filter) })
      .then((value) => {
        if (cancelled)
          return
        setChunks(Array.isArray(value.chunks) ? value.chunks : [])
        setTotal(typeof value.total === 'number' ? value.total : 0)
        setError('')
      })
      .catch((failure) => {
        if (!cancelled) {
          setChunks([])
          setError(failure?.message ?? String(failure))
        }
      })
      .finally(() => {
        if (!cancelled)
          setLoading(false)
      })
    return () => { cancelled = true }
  }, [knowledgeId, page, filter, reload, props.version])

  /**
   * A chunk was changed: read the list again and tell the document detail
   * that its own copy of the chunks is stale.
   */
  const changed = () => {
    setReload(current => current + 1)
    onChanged?.()
  }

  const list = chunks ?? []
  const pages = Math.max(1, Math.ceil(total / CHUNK_PAGE_SIZE))
  return h('div', { className: 'cwkb-chunks' },
    h('div', { className: 'cwkb-chunks-bar' },
      h('span', { className: 'cwkb-section-title', style: { margin: 0 } },
        t('docs.segments', { count: total })),
      h('span', { className: 'cwkb-panel-spacer' }),
      h('select', {
        className: 'cwkb-panel-select',
        value: filter,
        'aria-label': t('chunk.typeFilter'),
        onChange: event => {
          setFilter(event.target.value)
          setPage(1)
        },
      },
      h('option', { value: '' }, t('chunk.typeAll')),
      CHUNK_TYPES.map(type => h('option', { key: type, value: type }, chunkTypeLabel(t, type))),
      ),
      h('button', {
        type: 'button',
        className: 'cwkb-panel-button cwkb-panel-button-ghost',
        disabled: loading,
        // The ring says the work is running; the dimmed button only says it
        // cannot be pressed again.
        'aria-busy': loading ? 'true' : undefined,
        onClick: () => {
          if (loading)
            return
          setReload(current => current + 1)
        },
      }, h(Icon, { name: 'refresh', size: 'md' }), t('header.refresh')),
    ),
    error ? h(Notice, { kind: 'error' }, error) : null,
    loading && list.length === 0 ? h('p', { className: 'cwkb-hint' }, t('common.loading')) : null,
    !loading && list.length === 0 && !error
      ? h(EmptyState, {
        kind: 'document',
        title: t('chunk.empty'),
        hint: t('chunk.emptyHint'),
      })
      : null,
    h('div', { className: 'cwkb-chunk-list' },
      list.map(chunk => h('button', {
        key: chunk.id,
        type: 'button',
        className: 'cwkb-chunk-card',
        onClick: () => onOpen?.(chunk),
      },
      h('div', { className: 'cwkb-chunk-card-head' },
        h('span', { className: 'cwkb-badge cwkb-chunk-index', 'data-tone': 'info' }, `#${chunk.index + 1}`),
        h('span', { className: 'cwkb-badge cwkb-chunk-type', 'data-tone': 'muted' }, chunkTypeLabel(t, chunk.type)),
        h('span', { className: 'cwkb-panel-spacer' }),
        chunk.isEnabled ? null : h('span', { className: 'cwkb-badge', 'data-tone': 'warning' }, t('chunk.disabled')),
        h('span', { className: 'cwkb-hit-score cwkb-chunk-revision', title: t('chunk.revision', { revision: chunk.revision }) },
          Number(chunk.revision) > 0 ? `r${chunk.revision}` : t('chunk.firstRevision')),
      ),
      h('p', { className: 'cwkb-chunk-card-body' }, chunkPreview(chunk.content)),
      h('span', { className: 'cwkb-hit-score cwkb-chunk-count' }, `${String(chunk.content ?? '').length} ${t('chunk.chars')}`),
      )),
    ),
    pages > 1
      ? h('div', { className: 'cwkb-pager' },
        h('button', {
          type: 'button',
          className: 'cwkb-panel-button',
          disabled: page <= 1,
          onClick: () => setPage(current => Math.max(1, current - 1)),
        }, t('common.prev')),
        h('span', null, `${page} / ${pages}`),
        h('button', {
          type: 'button',
          className: 'cwkb-panel-button',
          disabled: page >= pages,
          onClick: () => setPage(current => Math.min(pages, current + 1)),
        }, t('common.next')),
      )
      : null,
  )
}

/**
 * The workspace of one chunk: its body, its questions and its history.
 *
 * The three live on one dialog because they are three faces of the same
 * correction: the body says what the chunk means, the questions are the
 * other ways of asking for it, and the history is what it said before.
 * @param {object} props - the component's properties.
 * @param {string} props.knowledgeId - the document the chunk belongs to.
 * @param {string} props.chunkId - the chunk to open.
 * @param {function} props.t - the locale function.
 * @param {function} props.onClose - closes the dialog.
 * @param {function} [props.onChanged] - called after every change.
 * @returns {object} the rendered dialog.
 */
function ChunkWorkspace(props) {
  const { knowledgeId, chunkId, t, onClose, onChanged } = props
  const [chunk, setChunk] = useState(null)
  const [content, setContent] = useState('')
  const [enabled, setEnabled] = useState(true)
  const [tab, setTab] = useState('content')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  /** The questions the chunk carries. */
  const [questions, setQuestions] = useState([])
  /** The question that is being written. */
  const [draft, setDraft] = useState('')
  /** The question that is being edited, and its text. */
  const [editing, setEditing] = useState(null)
  const [questionBusy, setQuestionBusy] = useState(false)
  /** The revisions the chunk had. */
  const [revisions, setRevisions] = useState(null)
  const [historyBusy, setHistoryBusy] = useState(false)

  /**
   * Read the chunk again and put its body into the editor.
   * @param {object} [fresh] - the chunk the service just answered with.
   */
  const applyChunk = (fresh) => {
    const next = fresh ?? chunk
    if (!next)
      return
    setChunk(next)
    setContent(String(next.content ?? ''))
    setEnabled(next.isEnabled !== false)
    setQuestions(Array.isArray(next.questions) ? next.questions : [])
  }

  useEffect(() => {
    if (!chunkId)
      return undefined
    let cancelled = false
    setLoading(true)
    bridgeRead('chunk-detail', { chunkId })
      .then((value) => {
        if (cancelled)
          return
        applyChunk(value.chunk)
        setError('')
      })
      .catch((failure) => {
        if (!cancelled)
          setError(failure?.message ?? String(failure))
      })
      .finally(() => {
        if (!cancelled)
          setLoading(false)
      })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chunkId])

  /**
   * The chunk changed, so the reader and the document detail need the new
   * copy of it.
   */
  const changed = () => {
    onChanged?.()
  }

  /**
   * Save the body of the chunk.
   *
   * The revision the editor read travels with the write. A stale revision
   * means somebody else changed the chunk in the meantime, and the service
   * refuses the write; the dialog says so instead of losing the edit.
   */
  const save = () => {
    if (saving || !chunk)
      return
    setSaving(true)
    setError('')
    setNotice('')
    bridgeRead('chunk-update', {
      knowledgeId,
      chunkId,
      content,
      isEnabled: enabled,
      expectedRevision: chunk.revision,
    })
      .then((value) => {
        setSaving(false)
        applyChunk(value.chunk)
        setNotice(t('chunk.saved'))
        changed()
      })
      .catch((failure) => {
        setSaving(false)
        setError(isChunkConflict(failure) ? t('chunk.conflict') : (failure?.message ?? String(failure)))
      })
  }

  /**
   * Read the revisions of the chunk.
   */
  const loadHistory = () => {
    setHistoryBusy(true)
    setError('')
    bridgeRead('chunk-revisions', { knowledgeId, chunkId })
      .then((value) => {
        setHistoryBusy(false)
        setRevisions(Array.isArray(value.revisions) ? value.revisions : [])
      })
      .catch((failure) => {
        setHistoryBusy(false)
        setError(failure?.message ?? String(failure))
      })
  }

  /**
   * Roll the chunk back to an earlier revision.
   *
   * The rollback is itself a new revision, so the version it replaces stays
   * in the history.
   * @param {number} revision - the revision to restore.
   */
  const revert = (revision) => {
    if (historyBusy)
      return
    setHistoryBusy(true)
    setError('')
    setNotice('')
    bridgeRead('chunk-revert', {
      knowledgeId,
      chunkId,
      revision,
      ...chunk === null ? {} : { expectedRevision: chunk.revision },
    })
      .then((value) => {
        setHistoryBusy(false)
        applyChunk(value.chunk)
        setNotice(t('chunk.reverted'))
        changed()
      })
      .catch((failure) => {
        setHistoryBusy(false)
        setError(isChunkConflict(failure) ? t('chunk.conflict') : (failure?.message ?? String(failure)))
      })
  }

  /**
   * Add a question to the chunk, or change the one that is being edited.
   * @param {string} [questionId] - the question to change; a new one when it
   *   is left out.
   * @param {string} text - the question itself.
   */
  const saveQuestion = (questionId, text) => {
    const body = String(text ?? '').trim()
    if (questionBusy || body === '')
      return
    setQuestionBusy(true)
    setError('')
    bridgeRead('chunk-question-save', { chunkId, question: body, ...questionId === undefined ? {} : { questionId } })
      .then(() => {
        setQuestionBusy(false)
        setEditing(null)
        setDraft('')
        // The service keeps the questions in the chunk's metadata, so the
        // chunk is read again to see them.
        bridgeRead('chunk-detail', { chunkId })
          .then((value) => {
            applyChunk(value.chunk)
            changed()
          })
      })
      .catch((failure) => {
        setQuestionBusy(false)
        setError(failure?.message ?? String(failure))
      })
  }

  /**
   * Remove one question from the chunk.
   * @param {string} questionId - the question to remove.
   */
  const deleteQuestion = (questionId) => {
    if (questionBusy)
      return
    setQuestionBusy(true)
    setError('')
    bridgeRead('chunk-question-delete', { chunkId, questionId })
      .then(() => {
        setQuestionBusy(false)
        bridgeRead('chunk-detail', { chunkId })
          .then((value) => {
            applyChunk(value.chunk)
            changed()
          })
      })
      .catch((failure) => {
        setQuestionBusy(false)
        setError(failure?.message ?? String(failure))
      })
  }

  /**
   * Let the service write a fresh set of questions for the chunk.
   */
  const regenerate = () => {
    if (questionBusy)
      return
    setQuestionBusy(true)
    setError('')
    setNotice('')
    bridgeRead('chunk-questions-regenerate', { chunkId })
      .then(() => {
        setQuestionBusy(false)
        setNotice(t('chunk.questionsRegenerated'))
        bridgeRead('chunk-detail', { chunkId })
          .then((value) => {
            applyChunk(value.chunk)
            changed()
          })
      })
      .catch((failure) => {
        setQuestionBusy(false)
        setError(failure?.message ?? String(failure))
      })
  }

  /**
   * Delete the chunk itself.
   */
  const remove = () => {
    if (saving || loading)
      return
    setSaving(true)
    setError('')
    bridgeRead('chunk-delete', { knowledgeId, chunkId })
      .then(() => {
        setSaving(false)
        changed()
        onClose?.()
      })
      .catch((failure) => {
        setSaving(false)
        setError(failure?.message ?? String(failure))
      })
  }

  const openHistory = () => {
    setTab('history')
    if (revisions === null)
      loadHistory()
  }

  return h(PanelModal, {
    title: chunk === null ? t('chunk.workspace') : t('chunk.title', { index: chunk.index + 1 }),
    onClose,
    t,
    className: 'cwkb-modal-wide',
    footer: h('div', { className: 'cwkb-chunk-foot' },
      h('button', {
        type: 'button',
        className: 'cwkb-panel-button cwkb-panel-button-danger',
        disabled: saving || loading,
        onClick: remove,
      }, h(Icon, { name: 'trash', size: 'sm' }), t('chunk.delete')),
      h('span', { className: 'cwkb-panel-spacer' }),
      h('button', { type: 'button', className: 'cwkb-panel-button', onClick: onClose }, t('common.close')),
    ),
  },
  h('div', { className: 'cwkb-tabs cwkb-chunk-tabs', role: 'tablist' },
    h('button', {
      type: 'button',
      role: 'tab',
      className: 'cwkb-tab',
      'aria-selected': tab === 'content' ? 'true' : 'false',
      onClick: () => setTab('content'),
    }, h(Icon, { name: 'fileText', size: 'sm' }), t('chunk.tab.content')),
    h('button', {
      type: 'button',
      role: 'tab',
      className: 'cwkb-tab',
      'aria-selected': tab === 'questions' ? 'true' : 'false',
      onClick: () => setTab('questions'),
    }, h(Icon, { name: 'quote', size: 'sm' }), t('chunk.tab.questions'),
    questions.length > 0 ? h('span', { className: 'cwkb-count' }, String(questions.length)) : null),
    h('button', {
      type: 'button',
      role: 'tab',
      className: 'cwkb-tab',
      'aria-selected': tab === 'history' ? 'true' : 'false',
      onClick: openHistory,
    }, h(Icon, { name: 'gitBranch', size: 'sm' }), t('chunk.tab.history')),
  ),
  error ? h(Notice, { kind: 'error' }, error) : null,
  notice ? h(Notice, { kind: 'success' }, notice) : null,
  loading ? h('p', { className: 'cwkb-hint' }, t('common.loading')) : null,
  tab === 'content' && chunk !== null
    ? h('div', { className: 'cwkb-chunk-editor' },
      h('div', { className: 'cwkb-chunk-meta' },
        h('span', { className: 'cwkb-badge', 'data-tone': 'muted' }, chunkTypeLabel(t, chunk.type)),
        h('span', { className: 'cwkb-badge', 'data-tone': 'info' }, t('chunk.revision', { revision: chunk.revision })),
        chunkIndexBadge(chunk, t),
      ),
      h('textarea', {
        className: 'cwkb-textarea cwkb-chunk-textarea',
        rows: 10,
        value: content,
        'aria-label': t('chunk.content'),
        onChange: event => setContent(event.target.value),
      }),
      h('div', { className: 'cwkb-chunk-toolbar' },
        h('label', { className: 'cwkb-switch-inline' },
          h('span', null, t('chunk.enabled')),
          h('input', {
            type: 'checkbox',
            className: 'cwkb-switch',
            checked: enabled,
            onChange: event => setEnabled(event.target.checked),
          }),
        ),
        h('span', { className: 'cwkb-panel-spacer' }),
        h('button', {
          type: 'button',
          className: 'cwkb-panel-button cwkb-panel-button-primary',
          disabled: saving,
          onClick: save,
        }, h(Icon, { name: 'check', size: 'sm' }), t('chunk.save')),
      ),
    )
    : null,
  tab === 'questions'
    ? h('div', { className: 'cwkb-chunk-questions' },
      h('p', { className: 'cwkb-hint' }, t('chunk.questionsHint')),
      questions.length === 0
        ? h(Notice, null, t('chunk.questionsEmpty'))
        : h('div', { className: 'cwkb-question-list' },
          questions.map(question => h('div', { key: question.id, className: 'cwkb-question' },
            editing === question.id
              ? h('div', { className: 'cwkb-question-edit' },
                h('input', {
                  className: 'cwkb-input',
                  type: 'text',
                  value: draft,
                  'aria-label': t('chunk.question'),
                  onChange: event => setDraft(event.target.value),
                }),
                h('button', {
                  type: 'button',
                  className: 'cwkb-panel-button cwkb-panel-button-primary',
                  disabled: questionBusy,
                  onClick: () => saveQuestion(question.id, draft),
                }, t('chunk.questionSave')),
                h('button', {
                  type: 'button',
                  className: 'cwkb-panel-button',
                  disabled: questionBusy,
                  onClick: () => {
                    if (questionBusy)
                      return
                    setEditing(null)
                    setDraft('')
                  },
                }, t('common.cancel')),
              )
              : h('div', { className: 'cwkb-question-row' },
                h('span', { className: 'cwkb-question-text' }, question.question),
                h('span', { className: 'cwkb-panel-spacer' }),
                h('button', {
                  type: 'button',
                  className: 'cwkb-panel-button cwkb-panel-button-ghost',
                  disabled: questionBusy,
                  onClick: () => {
                    if (questionBusy)
                      return
                    setEditing(question.id)
                    setDraft(question.question)
                  },
                }, h(Icon, { name: 'edit', size: 'sm' }), t('chunk.questionEdit')),
                h('button', {
                  type: 'button',
                  className: 'cwkb-panel-button cwkb-panel-button-danger',
                  disabled: questionBusy,
                  onClick: () => deleteQuestion(question.id),
                }, h(Icon, { name: 'trash', size: 'sm' }), t('chunk.questionDelete')),
              ),
          )),
        ),
      h('div', { className: 'cwkb-question-add' },
        h('input', {
          className: 'cwkb-input',
          type: 'text',
          value: draft,
          placeholder: t('chunk.questionPlaceholder'),
          'aria-label': t('chunk.questionPlaceholder'),
          disabled: editing !== null,
          onChange: event => setDraft(event.target.value),
        }),
        h('button', {
          type: 'button',
          className: 'cwkb-panel-button',
          disabled: questionBusy || editing !== null || draft.trim() === '',
          onClick: () => saveQuestion(undefined, draft),
        }, h(Icon, { name: 'plus', size: 'sm' }), t('chunk.questionAdd')),
      ),
      h('div', { className: 'cwkb-chunk-toolbar' },
        h('button', {
          type: 'button',
          className: 'cwkb-panel-button',
          disabled: questionBusy,
          onClick: regenerate,
        }, h(Icon, { name: 'sparkles', size: 'sm' }), t('chunk.questionsRegenerate')),
      ),
    )
    : null,
  tab === 'history'
    ? h('div', { className: 'cwkb-chunk-history' },
      historyBusy && revisions === null ? h('p', { className: 'cwkb-hint' }, t('common.loading')) : null,
      revisions !== null && revisions.length === 0
        ? h(Notice, null, t('chunk.historyEmpty'))
        : null,
      (revisions ?? []).map(revision => h('div', { key: revision.id || `rev-${revision.revision}`, className: 'cwkb-hit' },
        h('div', { className: 'cwkb-hit-head' },
          h('span', { className: 'cwkb-badge', 'data-tone': 'muted' }, `r${revision.revision}`),
          h('span', { className: 'cwkb-hit-title' }, t('chunk.revision', { revision: revision.revision })),
          h('span', { className: 'cwkb-panel-spacer' }),
          h('span', { className: 'cwkb-hit-score' }, formatTime(revision.editedAt)),
        ),
        h('div', { className: 'cwkb-hit-content' }, chunkPreview(revision.content)),
        h('button', {
          type: 'button',
          className: 'cwkb-panel-button',
          disabled: historyBusy,
          onClick: () => revert(revision.revision),
        }, t('chunk.revert')),
      )),
    )
    : null,
  )
}
