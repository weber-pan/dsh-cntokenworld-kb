/**
 * The knowledge base operations and the retrieval tab.
 *
 * The dialog creates, renames, copies, rebuilds and deletes knowledge bases;
 * the search tab runs the hybrid retrieval of the service inside one
 * knowledge base and shows the chunks it found.
 */

/**
 * The model kinds the panel offers.
 *
 * The service names its model types; the panel only needs to tell the
 * embedding models (a base without one cannot parse a document) from the
 * summary models (they write the knowledge base profile).
 */
const EMBEDDING_MODEL_TYPES = ['embedding']
const SUMMARY_MODEL_TYPES = ['knowledgeqa', 'llm', 'chatcompletion', 'summary', 'knowledge-qa']

/**
 * Pick the models of one kind out of the service list.
 * @param {Array<object>} models - the models the service offered.
 * @param {string[]} kinds - the model types to accept.
 * @returns {Array<object>} the matching models.
 */
function modelsOfKind(models, kinds) {
  return models.filter(model => kinds.includes(String(model?.type ?? '').toLowerCase()))
}

/**
 * The two model pickers a knowledge base needs.
 * @param {object} props - the pickers' own props.
 * @returns {object} the rendered fields.
 */
function ModelFields(props) {
  const { models, embeddingModelId, onEmbeddingChange, summaryModelId, onSummaryChange, error, t } = props
  const embeddingModels = modelsOfKind(models, EMBEDDING_MODEL_TYPES)
  const summaryModels = modelsOfKind(models, SUMMARY_MODEL_TYPES)
  if (error !== '')
    return h(Notice, { kind: 'error' }, error)
  if (embeddingModels.length === 0 && summaryModels.length === 0)
    return h(Notice, { kind: 'error' }, t('kb.modelsUnavailable'))
  return h(React.Fragment, null,
    h('label', { className: 'cwkb-field' },
      h('span', { className: 'cwkb-field-label' }, t('kb.embeddingModel')),
      h('select', {
        className: 'cwkb-select',
        value: embeddingModelId,
        onChange: event => onEmbeddingChange(event.target.value),
      },
      embeddingModels.length === 0
        ? h('option', { value: '' }, t('kb.noEmbeddingModel'))
        : embeddingModels.map(model => h('option', { key: model.id, value: model.id },
          model.display_name || model.name)),
      ),
      h('span', { className: 'cwkb-hint' }, t('kb.embeddingModelHint')),
    ),
    summaryModels.length === 0
      ? null
      : h('label', { className: 'cwkb-field' },
        h('span', { className: 'cwkb-field-label' }, t('kb.summaryModel')),
        h('select', {
          className: 'cwkb-select',
          value: summaryModelId,
          onChange: event => onSummaryChange(event.target.value),
        },
        h('option', { value: '' }, t('kb.noSummaryModel')),
        summaryModels.map(model => h('option', { key: model.id, value: model.id },
          model.display_name || model.name)),
        ),
        h('span', { className: 'cwkb-hint' }, t('kb.summaryModelHint')),
      ),
  )
}

/**
 * The indexing pipelines of a new document base, as two checkbox cards.
 *
 * RAG retrieval and wiki generation are independent pipelines of the
 * service's indexing strategy; they are not types and can be combined
 * freely, exactly like the service's own create dialog offers them.
 * @param {object} props - the field's own props.
 * @returns {object} the rendered field.
 */
function IndexingStrategyField(props) {
  const { value, onChange, t } = props
  const options = [
    { key: 'rag', icon: 'database', label: t('kb.indexing.rag'), hint: t('kb.indexing.ragHint') },
    { key: 'wiki', icon: 'book', label: t('kb.indexing.wiki'), hint: t('kb.indexing.wikiHint'), badge: 'NEW' },
  ]
  return h('div', { className: 'cwkb-field' },
    h('span', { className: 'cwkb-field-label' }, t('kb.indexing.title')),
    h('span', { className: 'cwkb-hint' }, t('kb.indexing.hint')),
    h('div', { className: 'cwkb-type-cards', role: 'group', 'aria-label': t('kb.indexing.title') },
      options.map(option => h('label', {
        key: option.key,
        className: `cwkb-type-card${value[option.key] === true ? ' is-active' : ''}`,
      },
      h('input', {
        type: 'checkbox',
        checked: value[option.key] === true,
        onChange: event => onChange({ ...value, [option.key]: event.target.checked === true }),
      }),
      h('span', { className: 'cwkb-type-card-head' },
        h(Icon, { name: option.icon, size: 'md' }),
        h('span', { className: 'cwkb-type-card-name' }, option.label),
        option.badge ? h('span', { className: 'cwkb-type-card-badge' }, option.badge) : null,
      ),
      h('span', { className: 'cwkb-type-card-hint' }, option.hint),
      )),
    ),
  )
}

/**
 * The dialog that creates a knowledge base and the one that manages an
 * existing one.
 * @param {object} props - the dialog's own props.
 * @returns {object} the rendered dialog.
 */
function KnowledgeBaseDialog(props) {
  const { mode, base, onClose, onDone, onError, t } = props
  const [name, setName] = useState(base?.name ?? '')
  const [description, setDescription] = useState(base?.description ?? '')
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [models, setModels] = useState([])
  const [modelsError, setModelsError] = useState('')
  const [embeddingModelId, setEmbeddingModelId] = useState(base?.embeddingModelId ?? '')
  const [summaryModelId, setSummaryModelId] = useState(base?.summaryModelId ?? '')
  // The type of a new base decides what it holds: files, or question and
  // answer entries. A FAQ base is read and written through its own
  // endpoints, so the choice is made once, here.
  const [type, setType] = useState('document')
  const [faqConfig, setFaqConfig] = useState({
    index_mode: 'question_answer',
    question_index_mode: 'combined',
  })
  // The indexing pipelines of a new document base, the way the service's own
  // dialog offers them: RAG retrieval (vector + keyword) and wiki generation
  // are independent and can be combined freely. A FAQ base carries neither.
  const [indexing, setIndexing] = useState({ rag: true, wiki: false })
  /** The card that follows an asynchronous task of the service. */
  const { task, runTask, dismissTask } = useTaskRunner(t)

  // The service holds the models; the browser cannot reach it, so the host
  // hands the list over when the dialog opens.
  useEffect(() => {
    let alive = true
    bridgeRead('models', {})
      .then(value => {
        if (!alive)
          return
        const list = Array.isArray(value?.models) ? value.models : []
        setModels(list)
        const embedding = modelsOfKind(list, EMBEDDING_MODEL_TYPES)[0]
        const summary = modelsOfKind(list, SUMMARY_MODEL_TYPES)[0]
        setEmbeddingModelId(current => (current === '' && embedding ? embedding.id : current))
        setSummaryModelId(current => (current === '' && summary ? summary.id : current))
      })
      .catch(failure => {
        if (alive)
          setModelsError(failure?.message ?? String(failure))
      })
    return () => {
      alive = false
    }
  }, [])

  /**
   * Run one knowledge base operation and report the outcome.
   * @param {string} endpoint - the bridge endpoint.
   * @param {object} body - the request payload.
   * @param {string} note - the message shown when it worked.
   * @param {Function} [follow] - runs after the operation and may add a note.
   */
  const run = (endpoint, body, note, follow) => {
    if (busy)
      return
    setBusy(true)
    onError?.('')
    bridgeRead(endpoint, body)
      .then(value => (follow ? follow(value) : null))
      .then(extra => {
        setBusy(false)
        onDone?.(extra?.note ?? note)
      })
      .catch(failure => {
        setBusy(false)
        onError?.(failure?.message ?? String(failure))
      })
  }

  const create = () => {
    if (busy)
      return
    const title = name.trim()
    if (title === '') {
      onError?.(t('kb.emptyName'))
      return
    }
    // A base without an embedding model cannot parse a document, so a model
    // must be picked whenever the service offers one. When the list itself
    // is out of reach the base is still created, and the panel says later
    // that it needs a model.
    if (embeddingModelId.trim() === '' && modelsOfKind(models, EMBEDDING_MODEL_TYPES).length > 0) {
      onError?.(t('kb.embeddingRequired'))
      return
    }
    run('knowledge-base-create', {
      name: title,
      description: description.trim() === '' ? undefined : description.trim(),
      embeddingModelId,
      summaryModelId: summaryModelId.trim() === '' ? undefined : summaryModelId,
      type,
      ...type === 'faq' ? { faqConfig } : {},
      ...type === 'document' ? { indexingStrategy: { rag: indexing.rag === true, wiki: indexing.wiki === true } } : {},
    }, t('kb.created'))
  }

  const save = () => {
    if (busy)
      return
    const title = name.trim()
    if (title === '') {
      onError?.(t('kb.emptyName'))
      return
    }
    const modelChanged = embeddingModelId !== (base?.embeddingModelId ?? '')
      || summaryModelId !== (base?.summaryModelId ?? '')
    run('knowledge-base-update', {
      knowledgeBaseId: base.id,
      name: title,
      description: description.trim(),
      embeddingModelId,
      summaryModelId,
    }, t('kb.updated'), () => {
      if (!modelChanged)
        return null
      // A base that failed to parse needs a second pass over its documents
      // before the new model can take effect.
      return bridgeRead('knowledge-base-rebuild', { knowledgeBaseId: base.id })
        .then(() => ({ note: t('kb.modelsRepaired') }))
        .catch(() => null)
    })
  }

  /**
   * Copy this knowledge base with its content into a new one.
   *
   * The service works in the background and answers with the task that does
   * it, so the card follows that task: how many documents it handled, how
   * many failed and the reason the service gave, in its own words.
   */
  const copyContent = () => {
    run('knowledge-base-copy', { sourceKnowledgeBaseId: base.id }, t('kb.duplicated'), value => {
      if (!value.taskId)
        throw new Error(value.message ?? t('kb.copyNoTask'))
      return runTask({
        title: t('task.copying'),
        read: async () => {
          const progress = await bridgeRead('knowledge-base-copy-progress', { taskId: value.taskId })
          return progress?.progress ?? {}
        },
        isFinal: record => ['completed', 'failed'].includes(String(record?.status ?? '').toLowerCase()),
        build: record => taskStateFromServerRecord(record),
      }).then(state => (state === null ? null : { note: t('kb.copyDone') }))
    })
  }

  if (mode === 'create')
    return h(PanelModal, {
      title: t('kb.newTitle'),
      onClose,
      t,
      footer: h('div', { className: 'cwkb-modal-actions' },
        h('button', { type: 'button', className: 'cwkb-panel-button', onClick: onClose }, t('common.close')),
        h('button', {
          type: 'button',
          className: 'cwkb-panel-button cwkb-panel-button-primary',
          disabled: busy,
          onClick: create,
        }, t('kb.new')),
      ),
    },
    h('label', { className: 'cwkb-field' },
      h('span', { className: 'cwkb-field-label' }, t('kb.name')),
      h('input', {
        className: 'cwkb-input',
        type: 'text',
        value: name,
        placeholder: t('kb.namePlaceholder'),
        onChange: event => setName(event.target.value),
      }),
    ),
    h('label', { className: 'cwkb-field' },
      h('span', { className: 'cwkb-field-label' }, t('kb.description')),
      h('textarea', {
        className: 'cwkb-textarea',
        rows: 4,
        value: description,
        placeholder: t('kb.descriptionPlaceholder'),
        onChange: event => setDescription(event.target.value),
      }),
    ),
    h(KnowledgeBaseTypeField, {
      type,
      faqConfig,
      onTypeChange: setType,
      onFaqConfigChange: setFaqConfig,
      t,
    }),
    // The indexing pipelines only exist for a document base; a FAQ base is
    // retrieved through its own question index instead.
    type === 'document'
      ? h(IndexingStrategyField, {
        value: indexing,
        onChange: setIndexing,
        t,
      })
      : null,
    h(ModelFields, {
      models,
      embeddingModelId,
      onEmbeddingChange: setEmbeddingModelId,
      summaryModelId,
      onSummaryChange: setSummaryModelId,
      error: modelsError,
      t,
    }),
    )

  return h(PanelModal, {
    title: t('kb.editTitle'),
    className: 'cwkb-modal-wide',
    onClose,
    t,
    footer: h('div', { className: 'cwkb-modal-actions' },
      h('button', { type: 'button', className: 'cwkb-panel-button', onClick: onClose }, t('common.close')),
      h('button', {
        type: 'button',
        className: 'cwkb-panel-button cwkb-panel-button-primary',
        disabled: busy,
        onClick: save,
      }, t('common.confirm')),
    ),
  },
  h('label', { className: 'cwkb-field' },
    h('span', { className: 'cwkb-field-label' }, t('kb.name')),
    h('input', {
      className: 'cwkb-input',
      type: 'text',
      value: name,
      onChange: event => setName(event.target.value),
    }),
  ),
  h('label', { className: 'cwkb-field' },
    h('span', { className: 'cwkb-field-label' }, t('kb.description')),
    h('textarea', {
      className: 'cwkb-textarea',
      rows: 3,
      value: description,
      onChange: event => setDescription(event.target.value),
    }),
  ),
  (base?.embeddingModelId ?? '') === ''
    ? h(Notice, { kind: 'error' }, t('kb.modelMissing'))
    : null,
  h(ModelFields, {
    models,
    embeddingModelId,
    onEmbeddingChange: setEmbeddingModelId,
    summaryModelId,
    onSummaryChange: setSummaryModelId,
    error: modelsError,
    t,
  }),
  h('div', { className: 'cwkb-kb-ops' },
    h('button', {
      type: 'button',
      className: 'cwkb-panel-button',
      title: t('kb.duplicateHint'),
      disabled: busy,
      onClick: () => run('knowledge-base-duplicate', { knowledgeBaseId: base.id }, t('kb.duplicated')),
    }, t('kb.duplicate')),
    h('button', {
      type: 'button',
      className: 'cwkb-panel-button',
      title: t('kb.copyContentHint'),
      disabled: busy,
      onClick: copyContent,
    }, t('kb.copyContent')),
    h('button', {
      type: 'button',
      className: 'cwkb-panel-button',
      title: t('kb.rebuildHint'),
      disabled: busy,
      onClick: () => run('knowledge-base-rebuild', { knowledgeBaseId: base.id }, t('kb.rebuildDone')),
    }, t('kb.rebuild')),
    h('button', {
      type: 'button',
      className: 'cwkb-panel-button',
      title: t('kb.profileHint'),
      disabled: busy,
      onClick: () => run('knowledge-base-profile', { knowledgeBaseId: base.id }, t('kb.profileDone')),
    }, t('kb.profile')),
    h('span', { className: 'cwkb-kb-ops-del-group' },
      h('button', {
        type: 'button',
        className: 'cwkb-panel-button cwkb-panel-button-danger',
        title: t('kb.deleteHint'),
        disabled: busy,
        onClick: () => {
          if (busy)
            return
          setConfirmDelete(true)
        },
      }, t('kb.delete')),
      confirmDelete
        ? h('span', { className: 'cwkb-inline-confirm' },
          h('span', null, t('kb.deleteConfirm', { name: base.name || base.id })),
          h('button', {
            type: 'button',
            className: 'cwkb-panel-button cwkb-panel-button-danger',
            disabled: busy,
            onClick: () => run('knowledge-base-delete', { knowledgeBaseId: base.id }, t('kb.deleted')),
          }, t('common.confirm')),
          h('button', {
            type: 'button',
            className: 'cwkb-panel-button',
            onClick: () => setConfirmDelete(false),
          }, t('common.close')),
        )
        : null,
    ),
    ),
    h(TaskProgressCard, { task, t, onClose: dismissTask }),
  )
}

/**
 * The retrieval tab: a hybrid search inside one knowledge base.
 *
 * The query and the hits live in the panel, not in this tab: the panel shows
 * one tab at a time, so a tab that kept them would lose the results every
 * time the user looked at another tab and came back.
 * @param {object} props - the tab's own props.
 * @returns {object} the rendered tab.
 */
function SearchTab(props) {
  const { base, t } = props
  const { query, hits, total, loading, error } = props.searchState
  const patch = props.patchSearchState

  // One card per hit repeats the same file name on every card, and a search
  // that finds eight passages of one document then reads as eight documents.
  // The hits are grouped by the document they came from: the document is the
  // thing the reader is looking at, the passages are the evidence in it.
  const groups = []
  const seen = new Map()
  for (const hit of hits ?? []) {
    const key = hit.knowledgeId || hit.title || '—'
    let group = seen.get(key)
    if (group === undefined) {
      group = { key, title: hit.title || hit.knowledgeId || '—', knowledgeId: hit.knowledgeId, hits: [], best: 0 }
      seen.set(key, group)
      groups.push(group)
    }
    group.hits.push(hit)
    group.best = Math.max(group.best, Number(hit.score) || 0)
  }

  /** Run the search and show the chunks the service found. */
  const run = (text) => {
    const needle = (text ?? query).trim()
    if (needle === '' || loading)
      return
    patch({ loading: true, error: '', query: needle })
    bridgeRead('hybrid-search', { knowledgeBaseId: base.id, query: needle, topK: 20 })
      .then(value => {
        patch({
          hits: Array.isArray(value.hits) ? value.hits : [],
          total: typeof value.total === 'number' ? value.total : 0,
          loading: false,
        })
      })
      .catch(failure => {
        patch({ error: failure?.message ?? String(failure), hits: [], loading: false })
      })
  }

  // A starter query is worth more than a blank screen: the examples are built
  // from the name of the knowledge base, so they ask about what is actually
  // inside it instead of about nothing in particular.
  const examples = [
    t('search.exampleScope', { name: base.name || base.id }),
    t('search.exampleWho', { name: base.name || base.id }),
    t('search.exampleWhen', { name: base.name || base.id }),
    t('search.exampleWhat', { name: base.name || base.id }),
  ]

  return h('div', { className: 'cwkb-panel-body cwkb-panel-body-single cwkb-search-view' },
    h('div', { className: 'cwkb-search-bar' },
      h('div', { className: 'cwkb-search-field' },
        h('span', { className: 'cwkb-search-field-icon', 'aria-hidden': true },
          h(Icon, { name: 'search', size: 'sm' })),
        h('input', {
          className: 'cwkb-panel-search cwkb-panel-search-wide',
          type: 'search',
          value: query,
          placeholder: t('search.placeholder'),
          'aria-label': t('search.placeholder'),
          onChange: event => patch({ query: event.target.value }),
          onKeyDown: event => {
            if (event.key === 'Enter')
              run()
          },
        }),
      ),
      h('span', { className: 'cwkb-search-hint' },
        h('kbd', { className: 'cwkb-kbd' }, 'Enter'),
        ' ', t('search.enterHint')),
      h('button', {
        type: 'button',
        className: 'cwkb-panel-button cwkb-panel-button-primary cwkb-search-run',
        disabled: loading || query.trim() === '',
        onClick: () => run(),
      }, h(Icon, { name: 'send', size: 'sm' }), t('search.run')),
    ),
    error ? h(Notice, { kind: 'error' }, error) : null,
    loading ? h(Notice, null, t('common.loading')) : null,
    hits !== null && !loading && hits.length === 0
      ? h(Notice, null, t('search.empty'))
      : null,
    hits === null && !loading && !error
      ? h('div', { className: 'cwkb-search-start' },
        h(EmptyState, {
          kind: 'search',
          title: t('search.startTitle'),
          hint: t('search.startHint'),
        }),
        h('div', { className: 'cwkb-example-row' },
          h('span', { className: 'cwkb-example-label' },
            h(Icon, { name: 'lightbulb', size: 'xs' }),
            t('search.examples')),
          examples.map(example => h('button', {
            key: example,
            type: 'button',
            className: 'cwkb-example',
            onClick: () => run(example),
          }, h('span', null, example),
            h(Icon, { name: 'chevronRight', size: 'xs' }))),
        ),
      )
      : null,    hits !== null && hits.length > 0
      ? h('div', { className: 'cwkb-hit-list' },
        h('div', { className: 'cwkb-hit-count' },
          t('search.hitsGrouped', { hits: hits.length, documents: groups.length })),
        groups.map(group => h('div', { key: group.key, className: 'cwkb-hit-group' },
          h('div', { className: 'cwkb-hit-group-head' },
            h('span', { className: 'cwkb-hit-group-title' }, group.title),
            h('span', { className: 'cwkb-panel-spacer' }),
            h('span', { className: 'cwkb-hit-group-meta' },
              t('search.groupCount', { count: group.hits.length, score: group.best.toFixed(3) })),
          ),
          h('div', { className: 'cwkb-hit-group-body' },
            group.hits.map((hit, index) => h('div', { key: hit.id, className: 'cwkb-hit' },
              h('div', { className: 'cwkb-hit-head' },
                // The chunk number anchors the passage in the document: without
                // it a run of passages read as one undivided text.
                typeof hit.chunkIndex === 'number' && hit.chunkIndex > 0
                  ? h('span', { className: 'cwkb-hit-chunk' },
                    h(Icon, { name: 'hash', size: 'xs' }),
                    t('search.chunkNo', { index: hit.chunkIndex + 1 }))
                  : null,
                h('span', { className: 'cwkb-panel-spacer' }),
                h('span', { className: 'cwkb-hit-meta' },
                  h('span', {
                    className: 'cwkb-hit-match',
                    'data-tone': hit.matchType === 1 ? 'warning' : 'info',
                  },
                    h(Icon, { name: hit.matchType === 1 ? 'hash' : 'sparkles', size: 'xs' }),
                    hit.matchType === 1 ? t('search.match.keyword') : t('search.match.vector')),
                  h('span', { className: 'cwkb-hit-score' },
                    h('span', { className: 'cwkb-hit-score-num' }, (Number(hit.score) || 0).toFixed(3)),
                    h('span', null, t('search.score'))),
                ),
              ),
              h('pre', { className: 'cwkb-hit-content' }, hit.content || ''),
            ))),
          h('button', {
            type: 'button',
            className: 'cwkb-panel-button',
            onClick: () => props.onSelectDocument?.(group.knowledgeId),
          }, t('docs.preview')),
        )))
      : null,
  )
}
