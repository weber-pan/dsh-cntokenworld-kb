/**
 * Wiki 页面的编辑、历史、巡检与删除对话框。
 *
 * 这些组件让用户在面板里直接维护 Wiki：新建或编辑一个页面、回看它的历史
 * 版本并恢复、把某个旧版本找回来、检查整个知识库的 Wiki 健康度并自动修复。
 * 它们和面板其余部分一样，只通过宿主桥接读写数据，浏览器里不出现密钥。
 *
 * 注意：React 的 hooks 已经在 00-shared.js 里解构过了，这里直接用。
 */

/** Wiki 页面类型：原始值与它的翻译键。 */
const WIKI_PAGE_TYPES = [
  ['summary', 'wiki.summary'],
  ['entity', 'wiki.entity'],
  ['concept', 'wiki.concept'],
  ['index', 'wiki.index'],
  ['synthesis', 'wiki.synthesis'],
  ['comparison', 'wiki.comparison'],
]

/** Wiki 页面状态：原始值与它的翻译键。 */
const WIKI_PAGE_STATUS = [
  ['draft', 'wiki.draft'],
  ['published', 'wiki.published'],
  ['archived', 'wiki.archived'],
]

/**
 * 取一条翻译；词典里还没有这个键时退回原始文本。
 * @param {function} t - 翻译函数。
 * @param {string} key - 翻译键。
 * @param {string} fallback - 没有翻译时显示的原文。
 * @returns {string} 可显示的文案。
 */
function wikiText(t, key, fallback) {
  const value = typeof t === 'function' ? t(key) : ''
  if (typeof value !== 'string' || value === '' || value === key)
    return fallback
  return value
}

/**
 * 把时间戳或时间字符串都变成可读的本地时间。
 * @param {string|number} value - 服务端给的时间。
 * @returns {string} 本地时间文本。
 */
function wikiTime(value) {
  if (typeof value === 'number')
    return formatTime(new Date(value).toISOString())
  return formatTime(value)
}

/**
 * 问题严重程度对应的徽章色调。
 * @param {string} severity - 服务端给出的严重程度。
 * @returns {string} 徽章使用的 tone。
 */
function wikiSeverityTone(severity) {
  switch (String(severity ?? '').toLowerCase()) {
    case 'error':
      return 'error'
    case 'warning':
      return 'warning'
    case 'info':
      return 'info'
    default:
      return 'muted'
  }
}

/**
 * 问题的严重程度标签：服务端给的是英文枚举，界面上说的是人话。
 * @param {function} t - 翻译函数。
 * @param {string} severity - 服务端给出的严重程度。
 * @returns {string} 标签上的文字。
 */
function wikiSeverityLabel(t, severity) {
  const key = `wiki.severity.${String(severity ?? '').toLowerCase()}`
  const label = t(key)
  return label === key ? String(severity ?? 'info') : label
}

/**
 * 新建或编辑一个 Wiki 页面：标题、slug、正文、类型与状态。
 *
 * 编辑时把页面的版本号一起送回服务端，服务端拿它做乐观锁：别人先改了
 * 同一个页面时，它会拒绝这次保存，界面把这件事说清楚。
 * @param {object} props - 组件自身的属性。
 * @returns {object} 渲染出来的对话框。
 */
function WikiEditorDialog(props) {
  const { base, page, onClose, onDone, onError, t } = props
  const editing = page !== null && page !== undefined
  const version = page?.version ?? '—'
  const [title, setTitle] = useState(page?.title ?? '')
  const [content, setContent] = useState(page?.content ?? '')
  const [summary, setSummary] = useState(page?.summary ?? '')
  const [pageType, setPageType] = useState(page?.page_type ?? page?.pageType ?? 'concept')
  const [status, setStatus] = useState(page?.status ?? 'draft')
  const [slug, setSlug] = useState(editing ? (page.slug ?? '') : '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  /**
   * 保存当前页面：新建走创建，编辑走更新并带上版本号做乐观锁。
   */
  const save = () => {
    if (saving)
      return
    const name = slug.trim()
    if (!editing && !/^[a-z0-9-]+$/.test(name)) {
      const message = t('wiki.slugHint')
      setError(message)
      onError?.(message)
      return
    }
    setSaving(true)
    setError('')
    const payload = {
      knowledgeBaseId: base.id,
      title: title.trim(),
      content,
      summary: summary.trim(),
      pageType,
      status,
    }
    const request = editing
      ? bridgeRead('wiki-page-update', { ...payload, slug: page.slug, version: page.version })
      : bridgeRead('wiki-page-create', { ...payload, slug: name })
    request
      .then(() => {
        setSaving(false)
        onDone?.(t('wiki.saved'))
      })
      .catch((failure) => {
        setSaving(false)
        const raw = failure?.message ?? String(failure)
        // 服务端用 409 和一句固定的话表示乐观锁失败，这里换成人能读懂的提示。
        const conflicted = raw.includes('modified by someone else') || raw.includes('409')
        const message = conflicted ? `${t('wiki.conflict')} (v${version})` : raw
        setError(message)
        onError?.(message)
      })
  }

  return h(PanelModal, {
    title: editing ? t('wiki.edit') : t('wiki.new'),
    onClose,
    t,
    footer: h('div', { className: 'cwkb-modal-actions' },
      h('button', { type: 'button', className: 'cwkb-panel-button', onClick: onClose }, t('wiki.cancel')),
      h('button', {
        type: 'button',
        className: 'cwkb-panel-button cwkb-panel-button-primary',
        disabled: saving,
        onClick: save,
      }, t('wiki.save')),
    ),
  },
  error ? h(Notice, { kind: 'error' }, error) : null,
  editing
    ? null
    : h('label', { className: 'cwkb-field' },
      h('span', { className: 'cwkb-field-label' }, t('wiki.slug')),
      h('input', {
        className: 'cwkb-input',
        type: 'text',
        value: slug,
        placeholder: t('wiki.slug'),
        onChange: event => setSlug(event.target.value),
      }),
      h('span', { className: 'cwkb-hint' }, t('wiki.slugHint')),
    ),
  h('label', { className: 'cwkb-field' },
    h('span', { className: 'cwkb-field-label' }, t('wiki.title')),
    h('input', {
      className: 'cwkb-input',
      type: 'text',
      value: title,
      placeholder: t('wiki.title'),
      onChange: event => setTitle(event.target.value),
    }),
  ),
  h('div', { className: 'cwkb-field-row' },
    h('label', { className: 'cwkb-field', style: { flex: '1 1 0' } },
      h('span', { className: 'cwkb-field-label' }, t('wiki.type')),
      h('select', {
        className: 'cwkb-input',
        value: pageType,
        'aria-label': t('wiki.type'),
        onChange: event => setPageType(event.target.value),
      },
      WIKI_PAGE_TYPES.map(([value, key]) => h('option', { key: value, value }, wikiText(t, key, value))),
      ),
    ),
    h('label', { className: 'cwkb-field', style: { flex: '1 1 0' } },
      h('span', { className: 'cwkb-field-label' }, t('wiki.status')),
      h('select', {
        className: 'cwkb-input',
        value: status,
        'aria-label': t('wiki.status'),
        onChange: event => setStatus(event.target.value),
      },
      WIKI_PAGE_STATUS.map(([value, key]) => h('option', { key: value, value }, wikiText(t, key, value))),
      ),
    ),
  ),
  h('label', { className: 'cwkb-field' },
    h('span', { className: 'cwkb-field-label' }, t('wiki.summary')),
    h('textarea', {
      className: 'cwkb-textarea',
      style: { minHeight: '72px' },
      rows: 3,
      value: summary,
      onChange: event => setSummary(event.target.value),
    }),
  ),
  h('label', { className: 'cwkb-field' },
    h('span', { className: 'cwkb-field-label' }, t('wiki.content')),
    h('textarea', {
      className: 'cwkb-textarea',
      style: { minHeight: '240px' },
      rows: 12,
      value: content,
      onChange: event => setContent(event.target.value),
    }),
  ),
  )
}

/**
 * 显示一个 Wiki 页面的历史版本，并允许恢复其中的某个版本。
 * @param {object} props - 组件自身的属性。
 * @returns {object} 渲染出来的对话框。
 */
function WikiHistoryDialog(props) {
  const { base, slug, onClose, t } = props
  const [revisions, setRevisions] = useState(null)
  const [currentVersion, setCurrentVersion] = useState(null)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  /** 恢复之后自增，列表跟着重新读一次。 */
  const [reload, setReload] = useState(0)

  useEffect(() => {
    if (!base?.id || !slug)
      return undefined
    let cancelled = false
    setLoading(true)
    bridgeRead('wiki-revisions', { knowledgeBaseId: base.id, slug })
      .then((value) => {
        if (cancelled)
          return
        setRevisions(Array.isArray(value.revisions) ? value.revisions : [])
        setCurrentVersion(value.currentVersion ?? null)
        setTotal(typeof value.total === 'number' ? value.total : 0)
        setError('')
      })
      .catch((failure) => {
        if (!cancelled) {
          setRevisions([])
          setError(failure?.message ?? String(failure))
        }
      })
      .finally(() => {
        if (!cancelled)
          setLoading(false)
      })
    return () => { cancelled = true }
  }, [base?.id, slug, reload])

  /**
   * 恢复某个历史版本，然后重新读取版本列表。
   * @param {number} version - 要恢复的版本号。
   */
  const revert = (version) => {
    if (busy)
      return
    setBusy(true)
    setError('')
    bridgeRead('wiki-revert', { knowledgeBaseId: base.id, slug, version })
      .then(() => {
        setBusy(false)
        setNotice(t('wiki.reverted'))
        setReload(current => current + 1)
      })
      .catch((failure) => {
        setBusy(false)
        setError(failure?.message ?? String(failure))
      })
  }

  const list = revisions ?? []
  return h(PanelModal, {
    title: t('wiki.history'),
    onClose,
    t,
    footer: h('div', { className: 'cwkb-modal-actions' },
      h('button', { type: 'button', className: 'cwkb-panel-button', onClick: onClose }, t('wiki.cancel')),
    ),
  },
  error ? h(Notice, { kind: 'error' }, error) : null,
  notice ? h(Notice, null, notice) : null,
  loading && list.length === 0 ? h('p', { className: 'cwkb-hint' }, t('wiki.loading')) : null,
  !loading && list.length === 0 && !error
    ? h('p', { className: 'cwkb-hint' }, t('wiki.empty'))
    : null,
  h('p', { className: 'cwkb-hint' }, t('common.total', { count: total })),
  h('div', { className: 'cwkb-hit-list' },
    list.map(item => h('div', { key: `rev-${item.version}`, className: 'cwkb-hit' },
      h('div', { className: 'cwkb-hit-head' },
        h('span', {
          className: 'cwkb-badge',
          'data-tone': currentVersion !== null && Number(item.version) === Number(currentVersion) ? 'success' : 'muted',
        }, `v${item.version}`),
        h('span', { className: 'cwkb-hit-title' }, item.title || slug),
        h('span', { className: 'cwkb-panel-spacer' }),
        h('button', {
          type: 'button',
          className: 'cwkb-panel-button',
          disabled: busy,
          onClick: () => revert(item.version),
        }, t('wiki.revert')),
      ),
      h('span', { className: 'cwkb-hit-score' }, wikiTime(item.updated_at ?? item.updatedAt ?? item.created_at)),
    )),
  ),
  )
}

/**
 * Wiki 巡检面板：展示知识库的健康分与问题清单，并自动修复能修的问题。
 * @param {object} props - 组件自身的属性。
 * @returns {object} 渲染出来的对话框。
 */
function WikiLintPanel(props) {
  const { base, onClose, onDone, onError, t } = props
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [fixing, setFixing] = useState(false)
  /** 修复之后自增，巡检结果重新读一次。 */
  const [reload, setReload] = useState(0)

  useEffect(() => {
    if (!base?.id)
      return undefined
    let cancelled = false
    setLoading(true)
    bridgeRead('wiki-lint', { knowledgeBaseId: base.id })
      .then((value) => {
        if (cancelled)
          return
        setReport(value ?? {})
        setError('')
      })
      .catch((failure) => {
        if (!cancelled) {
          setReport(null)
          setError(failure?.message ?? String(failure))
        }
      })
      .finally(() => {
        if (!cancelled)
          setLoading(false)
      })
    return () => { cancelled = true }
  }, [base?.id, reload])

  /**
   * 自动修复能修的问题，然后重新巡检一次。
   */
  const autoFix = () => {
    if (fixing || loading)
      return
    setFixing(true)
    setError('')
    bridgeRead('wiki-autofix', { knowledgeBaseId: base.id })
      .then((value) => {
        setFixing(false)
        setNotice(value?.message ? String(value.message) : t('wiki.fixed'))
        onDone?.(t('wiki.fixed'))
        setReload(current => current + 1)
      })
      .catch((failure) => {
        setFixing(false)
        const message = failure?.message ?? String(failure)
        setError(message)
        onError?.(message)
      })
  }

  const issues = Array.isArray(report?.issues) ? report.issues : []
  // 服务端可能给出 health_score 或 healthScore，两种都认。
  const score = Number(report?.health_score ?? report?.healthScore ?? 0)
  const scoreTone = score >= 80 ? 'success' : (score >= 50 ? 'warning' : 'error')
  const stats = report?.stats ?? {}
  const statEntries = Object.entries(stats).filter(([, value]) => value === null || typeof value !== 'object')

  return h(PanelModal, {
    title: t('wiki.lint'),
    onClose,
    t,
    footer: h('div', { className: 'cwkb-modal-actions' },
      h('button', { type: 'button', className: 'cwkb-panel-button', onClick: onClose }, t('wiki.cancel')),
      h('button', {
        type: 'button',
        className: 'cwkb-panel-button',
        disabled: fixing || loading,
        onClick: autoFix,
      }, t('wiki.autoFix')),
    ),
  },
  error ? h(Notice, { kind: 'error' }, error) : null,
  notice ? h(Notice, null, notice) : null,
  loading && report === null ? h('p', { className: 'cwkb-hint' }, t('wiki.loading')) : null,
  report !== null
    ? h('div', { className: 'cwkb-field-row' },
      h('span', { className: 'cwkb-badge', 'data-tone': scoreTone }, `${t('wiki.health')} ${score}`),
      h('span', { className: 'cwkb-badge', 'data-tone': 'muted' }, `${t('wiki.issues')} ${issues.length}`),
    )
    : null,
  report?.summary ? h('p', { className: 'cwkb-hint' }, String(report.summary)) : null,
  statEntries.length > 0
    ? h('div', { className: 'cwkb-chip-row' },
      statEntries.map(([key, value]) => h('span', {
        key,
        className: 'cwkb-badge',
        'data-tone': 'muted',
      }, `${key}: ${value}`)),
    )
    : null,
  issues.length === 0 && !loading && report !== null
    ? h('p', { className: 'cwkb-hint' }, t('wiki.empty'))
    : null,
  h('div', { className: 'cwkb-hit-list' },
    issues.map((issue, index) => h('div', { key: `issue-${index}`, className: 'cwkb-hit' },
      h('div', { className: 'cwkb-hit-head' },
        h('span', { className: 'cwkb-badge cwkb-severity-badge', 'data-tone': wikiSeverityTone(issue.severity) }, wikiSeverityLabel(t, issue.severity)),
        h('span', { className: 'cwkb-hit-title' }, String(issue.type ?? '')),
        h('span', { className: 'cwkb-panel-spacer' }),
        issue.page_slug || issue.pageSlug ? h('span', { className: 'cwkb-hit-score' }, String(issue.page_slug ?? issue.pageSlug)) : null,
        (issue.auto_fixable ?? issue.autoFixable) ? h('span', { className: 'cwkb-badge', 'data-tone': 'info' }, t('wiki.autoFix')) : null,
      ),
      h('div', { className: 'cwkb-hit-content' }, String(issue.description ?? '')),
    )),
  ),
  )
}

/**
 * 删除一个 Wiki 页面前的确认框。
 * @param {object} props - 组件自身的属性。
 * @returns {object} 渲染出来的对话框。
 */
function WikiDeleteDialog(props) {
  const { base, page, onClose, onDone, onError, t } = props
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  /**
   * 确认删除这个页面。
   */
  const remove = () => {
    if (busy)
      return
    setBusy(true)
    setError('')
    bridgeRead('wiki-page-delete', { knowledgeBaseId: base.id, slug: page.slug })
      .then(() => {
        setBusy(false)
        onDone?.(t('wiki.deleted'))
      })
      .catch((failure) => {
        setBusy(false)
        const message = failure?.message ?? String(failure)
        setError(message)
        onError?.(message)
      })
  }

  return h(PanelModal, {
    title: t('wiki.delete'),
    onClose,
    t,
    footer: h('div', { className: 'cwkb-modal-actions' },
      h('button', { type: 'button', className: 'cwkb-panel-button', onClick: onClose }, t('wiki.cancel')),
      h('button', {
        type: 'button',
        className: 'cwkb-panel-button cwkb-panel-button-danger',
        disabled: busy,
        onClick: remove,
      }, t('wiki.delete')),
    ),
  },
  error ? h(Notice, { kind: 'error' }, error) : null,
  h('p', null, t('wiki.deleteConfirm', {
    slug: page?.slug ?? '',
    title: page?.title ?? '',
  })),
  )
}
