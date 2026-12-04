/**
 * The conversation scope picker and the knowledge base settings section.
 *
 * CntokenWorld KB never remembers which knowledge bases a session reads, so
 * the scope a conversation runs in lives here: the picker under the composer
 * stores it on the host, and the retrieval tools read it from there before
 * they search. The settings section puts the plugin's own configuration form
 * next to the Harness' general and model settings.
 */

/**
 * The scope picker's own layout.
 *
 * It sits in the composer dock, where every other control is a small neutral
 * chip, so the trigger is one too: neutral until it is actually scoping the
 * conversation, and only then does it take the accent.
 */
const SCOPE_CSS = `
.cwkb-scope { display: inline-flex; align-items: center; }
.cwkb-scope-trigger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 260px;
  height: 26px;
  padding: 0 10px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  background: transparent;
  color: var(--cwkb-text-2);
  font: inherit;
  font-size: var(--cwkb-fs-meta);
  font-weight: var(--cwkb-fw-medium);
  line-height: 1;
  cursor: pointer;
  transition: background-color var(--cwkb-dur) var(--cwkb-ease), border-color var(--cwkb-dur) var(--cwkb-ease), color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-scope-trigger:hover { background: var(--cwkb-hover); border-color: var(--cwkb-line-strong); color: var(--cwkb-text); }
.cwkb-scope-trigger:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--cwkb-accent)); outline-offset: 1px; }
.cwkb-scope-trigger[data-active="true"] { border-color: var(--cwkb-accent-line); background: var(--cwkb-accent-soft); color: var(--cwkb-accent); }
.cwkb-scope-trigger[data-error="true"] { border-color: color-mix(in srgb, var(--cwkb-error) 34%, transparent); color: var(--cwkb-error); }
.cwkb-scope-trigger svg { flex: none; }
.cwkb-scope-trigger span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cwkb-scope-prefix { color: var(--cwkb-text-3); font-weight: var(--cwkb-fw-regular); }
.cwkb-scope-chevron { margin-left: 2px; opacity: .7; transition: transform 120ms var(--cwkb-ease); }
.cwkb-scope-trigger[aria-expanded="true"] .cwkb-scope-chevron { transform: rotate(180deg); }

.cwkb-scope-popup {
  position: fixed;
  z-index: 2400;
  box-sizing: border-box;
  width: 320px;
  max-height: 60vh;
  overflow: auto;
  padding: var(--cwkb-s-4);
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-card);
  background: var(--dsw-specific-menu, var(--dsw-menu-surface-fill, var(--cwkb-raised)));
  -webkit-backdrop-filter: var(--dsw-menu-backdrop-filter, none);
  backdrop-filter: var(--dsw-menu-backdrop-filter, none);
  box-shadow: var(--cwkb-shadow-modal);
  color: var(--cwkb-text);
  font-family: var(--cwkb-font);
  font-size: var(--cwkb-fs-ui);
  line-height: var(--cwkb-lh-ui);
  animation: cwkb-pop 120ms var(--cwkb-ease);
}
.cwkb-scope-title { margin: 0 0 2px; font-size: var(--cwkb-fs-section); font-weight: var(--cwkb-fw-semibold); line-height: var(--cwkb-lh-title); }
.cwkb-scope-hint { margin: 0 0 var(--cwkb-s-2); color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); line-height: var(--cwkb-lh-ui); }
.cwkb-scope-modes { display: flex; gap: 6px; margin-bottom: var(--cwkb-s-2); }
.cwkb-scope-mode {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 26px;
  padding: 0 8px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-meta);
  cursor: pointer;
  transition: border-color var(--cwkb-dur) var(--cwkb-ease), color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-scope-mode:hover { border-color: var(--cwkb-line-strong); color: var(--cwkb-text); }
.cwkb-scope-mode[data-on="true"] { border-color: var(--cwkb-accent-line); background: var(--cwkb-accent-soft); color: var(--cwkb-accent); }
.cwkb-scope-mode input { margin: 0; accent-color: var(--cwkb-accent); }
.cwkb-scope-list { display: flex; flex-direction: column; gap: 2px; margin: 0; padding: 0; list-style: none; }
.cwkb-scope-item {
  display: flex;
  align-items: center;
  gap: var(--cwkb-s-2);
  min-height: 30px;
  padding: 0 6px;
  border-radius: var(--cwkb-r-control);
  cursor: pointer;
  transition: background-color 100ms var(--cwkb-ease);
}
.cwkb-scope-item:hover { background: var(--cwkb-hover); }
.cwkb-scope-item[data-readonly="true"] { cursor: default; }
.cwkb-scope-item[data-readonly="true"]:hover { background: transparent; }
.cwkb-scope-item input { flex: none; margin: 0; accent-color: var(--cwkb-accent); }
.cwkb-scope-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cwkb-scope-count { flex: none; color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); font-variant-numeric: tabular-nums; }
.cwkb-scope-empty { padding: 6px 2px; color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); line-height: var(--cwkb-lh-ui); }
.cwkb-scope-error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--cwkb-s-2);
  padding: 6px 2px;
  color: var(--cwkb-error);
  font-size: var(--cwkb-fs-meta);
  line-height: var(--cwkb-lh-ui);
}
.cwkb-scope-error span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.cwkb-scope-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--cwkb-s-2);
  margin-top: var(--cwkb-s-3);
  padding-top: var(--cwkb-s-2);
  border-top: 1px solid var(--cwkb-hairline);
}
.cwkb-scope-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 26px;
  padding: 0 10px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  background: transparent;
  color: var(--cwkb-text);
  font: inherit;
  font-size: var(--cwkb-fs-meta);
  cursor: pointer;
  transition: background-color var(--cwkb-dur) var(--cwkb-ease), border-color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-scope-btn:hover { background: var(--cwkb-hover); border-color: var(--cwkb-line-strong); }
.cwkb-scope-btn:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--cwkb-accent)); outline-offset: 1px; }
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
  installDesignStyles()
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
  const [reload, setReload] = useState(0)
  const requestedRef = useRef(false)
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
    // The list is fetched as soon as the picker appears, not only when the
    // popup opens: the trigger label has to name the library the user works
    // with, and a failed read has to be visible without a second click.
    if (bases !== null || requestedRef.current)
      return undefined
    let live = true
    requestedRef.current = true
    setLoading(true)
    bridgeRead('knowledge-bases', {})
      .then(value => {
        if (!live)
          return
        const list = Array.isArray(value?.knowledgeBases) ? value.knowledgeBases : []
        setBases(list)
        setError('')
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
  }, [bases, reload])

  /** Read the library list again, after a failed read. */
  const reloadBases = () => {
    setError('')
    setBases(null)
    requestedRef.current = false
    setReload(value => value + 1)
  }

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

  // The picker sits at the bottom of the composer, so a popup that opens
  // downward leaves the viewport and the list cannot be read. Measure the popup
  // once it exists and put it above the trigger when there is more room there.
  // A layout effect runs before the browser paints, so the corrected placement
  // is the only one the user ever sees.
  useLayoutEffect(() => {
    if (!open || typeof window === 'undefined')
      return
    const panel = panelRef.current
    const trigger = triggerRef.current?.getBoundingClientRect?.()
    if (!panel || !trigger)
      return
    const gap = 8
    const measured = panel.getBoundingClientRect()
    const height = measured.height
    const width = measured.width || 320
    const below = window.innerHeight - trigger.bottom - gap
    const above = trigger.top - gap
    const top = below >= height || below >= above
      ? trigger.bottom + gap
      : Math.max(gap, trigger.top - gap - height)
    const left = Math.max(gap, Math.min(trigger.left, window.innerWidth - width - gap))
    setPosition(current => (current.top === top && current.left === left ? current : { left, top }))
  }, [open, bases, loading, error])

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
    const width = 320
    const viewport = typeof window !== 'undefined' ? window.innerWidth : rect.left + width
    setPosition({
      left: Math.max(8, Math.min(rect.left, viewport - width - 8)),
      top: rect.bottom + 8,
    })
  }

  const list = Array.isArray(bases) ? bases : []
  const names = new Map(list.map(base => [base?.id, base?.name ?? '']))
  // With one library in sight, "all" and "that library" are the same search.
  // The label therefore names it, so the trigger never hides which knowledge
  // the conversation actually reads.
  const onlyBase = list.length === 1 ? list[0] : null
  const label = scope.mode === 'all'
    ? (onlyBase ? (onlyBase?.name || onlyBase?.id || tx('scope.all', '全部知识库')) : tx('scope.all', '全部知识库'))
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
    // In "all" mode nothing here can be ticked, so a checkbox that does nothing
    // is a control the user has to try before learning it is dead. The row
    // becomes a plain line of the inventory.
    const isAll = scope.mode === 'all'
    return h('label', { key: id, className: 'cwkb-scope-item', 'data-readonly': isAll ? 'true' : 'false' },
      isAll
        ? null
        : h('input', {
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
      h('span', { className: 'cwkb-scope-count' }, tx('kb.documents', '{count} 个文档', { count: base?.knowledgeCount ?? 0 })),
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
  error
    ? h('div', { className: 'cwkb-scope-error' },
      h('span', null, error),
      h('button', {
        type: 'button',
        className: 'cwkb-scope-btn',
        onClick: () => {
          reloadBases()
        },
      }, tx('scope.retry', '重试')),
    )
    : null,
  !loading && !error && list.length === 0 ? h('div', { className: 'cwkb-scope-empty' }, tx('scope.empty', '凭据可见的知识库为空')) : null,
  onlyBase
    ? h('div', { className: 'cwkb-scope-hint' }, tx('scope.onlyOne', '当前凭据只可见一个知识库：{name}', { name: onlyBase?.name || onlyBase?.id }))
    : null,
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
      'data-active': onlyBase ? 'true' : scope.mode === 'all' ? 'false' : 'true',
      'data-error': error ? 'true' : 'false',
      'aria-expanded': open ? 'true' : 'false',
      'aria-haspopup': 'dialog',
      title: error ? error : tx('scope.picker', '选择本对话使用的知识库'),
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
    open ? portalOrInline(popup) : null,
  )
}

/**
 * Render the picker popup outside the composer when the host allows it.
 *
 * `ReactDOM` is `null` when the host's module table has no `react-dom`, and
 * `typeof null` is `'object'`, so a bare `typeof ReactDOM !== 'undefined'`
 * check passes and the next property read throws: the click handler dies and
 * the popup never appears. The null case is therefore checked first.
 *
 * Without a portal the popup still has to be a sibling of the trigger rather
 * than a child of it: a button may not contain interactive content, and any
 * click inside a nested popup would bubble back to the trigger and close it
 * again before the selection could be made.
 * @param {object} node - the popup element.
 * @returns {object} the popup, portalled to the body when possible.
 */
function portalOrInline(node) {
  if (typeof document === 'undefined')
    return node
  if (ReactDOM !== null && ReactDOM !== undefined && typeof ReactDOM.createPortal === 'function')
    return ReactDOM.createPortal(node, document.body)
  return node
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
