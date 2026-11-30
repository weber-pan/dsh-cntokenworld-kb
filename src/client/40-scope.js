/**
 * The conversation scope picker and the knowledge base settings section.
 *
 * CntokenWorld KB never remembers which knowledge bases a session reads, so
 * the scope a conversation runs in lives here: the picker under the composer
 * stores it on the host, and the retrieval tools read it from there before
 * they search. The settings section puts the plugin's own configuration form
 * next to the Harness' general and model settings.
 */

const SCOPE_CSS = `
.cwkb-scope { display: inline-flex; align-items: center; }
.cwkb-scope-trigger { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border: 1px solid var(--dsw-alias-state-business-primary); border-radius: 999px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; font-weight: 500; line-height: 22px; cursor: pointer; max-width: 260px; }
.cwkb-scope-trigger:hover { background: var(--dsw-alias-interactive-bg-hover); }
.cwkb-scope-trigger:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.cwkb-scope-trigger[data-active="true"] { color: var(--dsw-alias-state-business-primary); }
.cwkb-scope-trigger svg { flex: none; }
.cwkb-scope-trigger span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cwkb-scope-prefix { color: var(--dsw-alias-label-secondary); font-weight: 400; }
.cwkb-scope-chevron { margin-left: 2px; opacity: .7; transition: transform .12s ease; }
.cwkb-scope-trigger[aria-expanded="true"] .cwkb-scope-chevron { transform: rotate(180deg); }
.cwkb-scope-popup { position: fixed; z-index: 2400; width: 300px; max-height: 60vh; overflow: auto; box-sizing: border-box; padding: 10px 12px 12px; border: .5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg); background: var(--dsw-specific-menu, var(--dsw-alias-card-fill)); box-shadow: var(--dsw-elevation-prominent); color: var(--dsw-alias-label-primary); font-size: 13px; }
.cwkb-scope-title { margin: 0 0 2px; font-size: 13px; font-weight: 600; }
.cwkb-scope-hint { margin: 0 0 8px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 17px; }
.cwkb-scope-modes { display: flex; gap: 6px; margin-bottom: 8px; }
.cwkb-scope-mode { display: inline-flex; align-items: center; gap: 5px; padding: 3px 8px; border: .5px solid var(--dsw-alias-border-l2); border-radius: 999px; color: var(--dsw-alias-label-secondary); font-size: 12px; cursor: pointer; }
.cwkb-scope-mode[data-on="true"] { border-color: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-label-primary); }
.cwkb-scope-mode input { margin: 0; accent-color: var(--dsw-alias-state-business-primary); }
.cwkb-scope-list { display: flex; flex-direction: column; gap: 2px; margin: 0; padding: 0; list-style: none; }
.cwkb-scope-item { display: flex; align-items: center; gap: 8px; padding: 5px 6px; border-radius: var(--dsw-radius-sm); cursor: pointer; }
.cwkb-scope-item:hover { background: var(--dsw-alias-interactive-bg-hover); }
.cwkb-scope-item input { margin: 0; accent-color: var(--dsw-alias-state-business-primary); flex: none; }
.cwkb-scope-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cwkb-scope-count { color: var(--dsw-alias-label-secondary); font-size: 12px; flex: none; }
.cwkb-scope-empty { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; padding: 6px 2px; }
.cwkb-scope-error { color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 18px; padding: 6px 2px; }
.cwkb-scope-footer { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 10px; padding-top: 8px; border-top: .5px solid var(--dsw-alias-border-l2); }
.cwkb-scope-btn { height: 24px; padding: 0 10px; border: .5px solid var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-sm); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; cursor: pointer; }
.cwkb-scope-btn:hover { background: var(--dsw-alias-interactive-bg-hover); }
.cwkb-scope-btn:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
`

/** The host context of the plugin, kept for the slots that cannot receive it. */
let hostContext = null

/** Remember the host context, so the settings section can reach the forms. */
function setHostContext(ctx) {
  hostContext = ctx ?? null
}

/** Inject the scope styles once, tagged for the plugin's own teardown. */
function installScopeStyles() {
  if (typeof document === 'undefined')
    return
  const tagId = `${NS}/scope.css`
  if (document.querySelector(`style[data-plugin-css="${tagId}"]`))
    return
  const tag = document.createElement('style')
  tag.dataset.plugin = NS
  tag.dataset.pluginCss = tagId
  tag.textContent = SCOPE_CSS
  document.head.appendChild(tag)
}

/** Normalize the scope the host stored for a conversation. */
function normalizeScope(value) {
  const mode = value?.mode === 'single' || value?.mode === 'multi' ? value.mode : 'all'
  const ids = Array.isArray(value?.knowledgeBaseIds)
    ? value.knowledgeBaseIds.filter(id => typeof id === 'string' && id.trim() !== '')
    : []
  return { mode, knowledgeBaseIds: mode === 'all' ? [] : ids }
}

/** The small book mark that names the picker in the composer. */
function ScopeIcon(props) {
  const size = typeof props.size === 'number' && props.size > 0 ? props.size : 14
  return h('svg', {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    'aria-hidden': true,
    style: { display: 'block', flex: 'none' },
  },
  h('path', {
    d: 'M2.5 2.5h4.2c.6 0 1.1.5 1.1 1.1v9.9c0-.6-.5-1.1-1.1-1.1H2.5V2.5Z',
    stroke: 'currentColor',
    strokeWidth: '1.2',
    strokeLinejoin: 'round',
  }),
  h('path', {
    d: 'M13.5 2.5H9.3c-.6 0-1.1.5-1.1 1.1v9.9c0-.6.5-1.1 1.1-1.1h4.2V2.5Z',
    stroke: 'currentColor',
    strokeWidth: '1.2',
    strokeLinejoin: 'round',
  }),
  )
}

/**
 * The picker under the composer: it decides which knowledge bases the
 * conversation may search, and the tools honour it from then on.
 * @param {object} props - the slot's props; `sessionId` names the conversation.
 * @returns {object} the rendered picker.
 */
function KnowledgeScopePicker(props) {
  const sessionId = typeof props.sessionId === 'string' ? props.sessionId : ''
  const tx = (key, fallback, params) => translate(props.t, key, fallback, params)
  const [scope, setScope] = useState({ mode: 'all', knowledgeBaseIds: [] })
  const [bases, setBases] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState({ left: 0, top: 0 })
  const triggerRef = useRef(null)
  const panelRef = useRef(null)

  useEffect(() => {
    if (sessionId === '')
      return undefined
    let live = true
    bridgeRead('session-scope', { sessionId })
      .then(value => {
        if (live)
          setScope(normalizeScope(value?.scope))
      })
      .catch(() => {
        // A conversation without a scope simply runs wide.
      })
    return () => {
      live = false
    }
  }, [sessionId])

  useEffect(() => {
    if (!open || bases !== null)
      return undefined
    let live = true
    setLoading(true)
    bridgeRead('knowledge-bases', {})
      .then(value => {
        if (!live)
          return
        const list = Array.isArray(value?.knowledgeBases) ? value.knowledgeBases : []
        setBases(list)
        // The list arriving ends the wait. The flag has to be cleared here
        // rather than in a finally block: storing the list re-runs this
        // effect, which tears the request down before a finally could run.
        setLoading(false)
      })
      .catch(readError => {
        if (!live)
          return
        setError(String(readError?.message ?? readError))
        setLoading(false)
      })
    return () => {
      live = false
    }
  }, [open, bases])

  useEffect(() => {
    if (!open || typeof document === 'undefined')
      return undefined
    const onPointerDown = event => {
      if (triggerRef.current?.contains(event.target))
        return
      if (panelRef.current?.contains(event.target))
        return
      setOpen(false)
    }
    const onKeyDown = event => {
      if (event.key === 'Escape')
        setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  /** Store the scope on the host, so the retrieval tools pick it up. */
  const apply = async (next) => {
    setScope(next)
    if (sessionId === '')
      return
    try {
      await bridgeRead('session-scope', {
        sessionId,
        mode: next.mode,
        knowledgeBaseIds: next.knowledgeBaseIds,
      })
    }
    catch (writeError) {
      setError(String(writeError?.message ?? writeError))
    }
  }

  /** Give the scope back, so the deployment's own range applies again. */
  const reset = async () => {
    setScope({ mode: 'all', knowledgeBaseIds: [] })
    if (sessionId === '')
      return
    try {
      await bridgeRead('session-scope', { sessionId, mode: 'clear' })
    }
    catch (writeError) {
      setError(String(writeError?.message ?? writeError))
    }
  }

  const toggle = () => {
    const next = !open
    setOpen(next)
    if (!next)
      return
    const rect = triggerRef.current?.getBoundingClientRect?.()
    if (!rect)
      return
    const width = 300
    const viewport = typeof window !== 'undefined' ? window.innerWidth : rect.left + width
    setPosition({
      left: Math.max(8, Math.min(rect.left, viewport - width - 8)),
      top: rect.bottom + 8,
    })
  }

  const list = Array.isArray(bases) ? bases : []
  const names = new Map(list.map(base => [base?.id, base?.name ?? '']))
  const label = scope.mode === 'all'
    ? tx('scope.all', '全部知识库')
    : scope.mode === 'single'
      ? (names.get(scope.knowledgeBaseIds[0]) || scope.knowledgeBaseIds[0] || tx('scope.all', '全部知识库'))
      : tx('scope.selected', '已选 {count} 个', { count: scope.knowledgeBaseIds.length })

  const modeOption = (mode, text) => h('label', {
    key: mode,
    className: 'cwkb-scope-mode',
    'data-on': scope.mode === mode ? 'true' : 'false',
  },
  h('input', {
    type: 'radio',
    name: `cwkb-scope-mode-${sessionId}`,
    checked: scope.mode === mode,
    onChange: () => {
      if (mode === 'all')
        apply({ mode: 'all', knowledgeBaseIds: [] })
      else
        apply({ mode, knowledgeBaseIds: mode === 'single' ? scope.knowledgeBaseIds.slice(0, 1) : scope.knowledgeBaseIds })
    },
  }),
  h('span', null, text),
  )

  const baseOption = (base) => {
    const id = typeof base?.id === 'string' ? base.id : ''
    if (id === '')
      return null
    const checked = scope.knowledgeBaseIds.includes(id)
    const single = scope.mode === 'single'
    return h('label', { key: id, className: 'cwkb-scope-item' },
      h('input', {
        type: single ? 'radio' : 'checkbox',
        name: single ? `cwkb-scope-single-${sessionId}` : undefined,
        checked,
        onChange: () => {
          if (scope.mode === 'all')
            apply({ mode: 'multi', knowledgeBaseIds: [id] })
          else if (single)
            apply({ mode: 'single', knowledgeBaseIds: [id] })
          else
            apply({
              mode: 'multi',
              knowledgeBaseIds: checked
                ? scope.knowledgeBaseIds.filter(entry => entry !== id)
                : [...scope.knowledgeBaseIds, id],
            })
        },
      }),
      h('span', { className: 'cwkb-scope-name' }, base?.name || id),
      h('span', { className: 'cwkb-scope-count' }, String(base?.knowledgeCount ?? 0)),
    )
  }

  const popup = h('div', {
    className: 'cwkb-scope-popup',
    ref: panelRef,
    style: { top: `${position.top}px`, left: `${position.left}px` },
  },
  h('p', { className: 'cwkb-scope-title' }, tx('scope.picker', '选择本对话使用的知识库')),
  h('p', { className: 'cwkb-scope-hint' }, tx('scope.hint', '本次对话的检索范围；恢复默认后回到插件设置里的检索范围')),
  h('div', { className: 'cwkb-scope-modes' },
    modeOption('all', tx('scope.all', '全部知识库')),
    modeOption('single', tx('scope.single', '单选')),
    modeOption('multi', tx('scope.multi', '多选')),
  ),
  loading ? h('div', { className: 'cwkb-scope-empty' }, tx('scope.loading', '正在读取知识库…')) : null,
  error ? h('div', { className: 'cwkb-scope-error' }, error) : null,
  !loading && !error && list.length === 0 ? h('div', { className: 'cwkb-scope-empty' }, tx('scope.empty', '凭据可见的知识库为空')) : null,
  list.length > 0 ? h('div', { className: 'cwkb-scope-list' }, list.map(baseOption)) : null,
  h('div', { className: 'cwkb-scope-footer' },
    h('span', { className: 'cwkb-scope-hint' }, tx('scope.label', '知识库')),
    h('button', {
      type: 'button',
      className: 'cwkb-scope-btn',
      onClick: () => {
        reset()
      },
    }, tx('scope.reset', '恢复默认')),
  ),
  )

  return h('div', { className: 'cwkb-scope' },
    h('button', {
      type: 'button',
      className: 'cwkb-scope-trigger',
      ref: triggerRef,
      'data-active': scope.mode === 'all' ? 'false' : 'true',
      'aria-expanded': open ? 'true' : 'false',
      'aria-haspopup': 'dialog',
      title: tx('scope.picker', '选择本对话使用的知识库'),
      onClick: toggle,
    },
    h(ScopeIcon, { size: 14 }),
    h('span', { className: 'cwkb-scope-prefix' }, tx('scope.label', '知识库')),
    h('span', null, label),
    h('svg', {
      className: 'cwkb-scope-chevron',
      width: 11,
      height: 11,
      viewBox: '0 0 16 16',
      fill: 'none',
      'aria-hidden': true,
    }, h('path', {
      d: 'm4 6 4 4 4-4',
      stroke: 'currentColor',
      strokeWidth: '1.6',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    })),
    ),
    open
      ? (typeof document !== 'undefined' && typeof ReactDOM !== 'undefined' && typeof ReactDOM.createPortal === 'function'
        ? ReactDOM.createPortal(popup, document.body)
        : popup)
      : null,
  )
}

/**
 * The knowledge base settings inside the Harness settings window.
 * @param {object} props - the section slot's props.
 * @returns {object} the rendered section.
 */
function KnowledgeSettingsSection(props) {
  return h(SettingsPage, {
    ...props,
    ctx: props.ctx ?? hostContext,
    t: props.t,
  })
}

/**
 * The mark of the knowledge base settings section.
 * @param {object} props - the icon slot's props; `size` is the edge in pixels.
 * @returns {object} the rendered icon.
 */
function KnowledgeSettingsIcon(props) {
  const size = typeof props.size === 'number' && props.size > 0 ? props.size : 16
  const color = props.active ? 'currentColor' : 'currentColor'
  return h('svg', {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    'aria-hidden': true,
    style: { display: 'block', pointerEvents: 'none' },
  },
  h('path', {
    d: 'M2.5 2.5h4.2c.6 0 1.1.5 1.1 1.1v9.9c0-.6-.5-1.1-1.1-1.1H2.5V2.5Z',
    stroke: color,
    strokeWidth: '1.2',
    strokeLinejoin: 'round',
  }),
  h('path', {
    d: 'M13.5 2.5H9.3c-.6 0-1.1.5-1.1 1.1v9.9c0-.6.5-1.1 1.1-1.1h4.2V2.5Z',
    stroke: color,
    strokeWidth: '1.2',
    strokeLinejoin: 'round',
  }),
  )
}
