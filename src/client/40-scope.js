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
.cwkb-scope-trigger[data-off="true"] { border-color: var(--cwkb-line-strong); background: transparent; color: var(--cwkb-text-2); }
.cwkb-scope-trigger[data-off="true"]:hover { background: var(--cwkb-hover); color: var(--cwkb-text); }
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
.cwkb-scope-off {
  display: flex;
  align-items: flex-start;
  gap: var(--cwkb-s-2);
  margin-bottom: var(--cwkb-s-2);
  padding: 6px;
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-control);
  cursor: pointer;
  transition: background-color 100ms var(--cwkb-ease), border-color 100ms var(--cwkb-ease);
}
.cwkb-scope-off:hover { background: var(--cwkb-hover); border-color: var(--cwkb-line); }
.cwkb-scope-off input { flex: none; margin: 2px 0 0; accent-color: var(--cwkb-accent); }
.cwkb-scope-off-text { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.cwkb-scope-off-label { font-size: var(--cwkb-fs-ui); font-weight: var(--cwkb-fw-medium); line-height: var(--cwkb-lh-ui); }
.cwkb-scope-off-hint { color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); line-height: var(--cwkb-lh-ui); }
.cwkb-scope-list { display: flex; flex-direction: column; gap: 2px; margin: 0; padding: 0; list-style: none; }
.cwkb-scope-divider { height: 1px; margin: 4px 0; background: var(--cwkb-hairline); }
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
.cwkb-scope-item input { flex: none; margin: 0; accent-color: var(--cwkb-accent); }
.cwkb-scope-master { font-weight: var(--cwkb-fw-medium); }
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
  justify-content: flex-end;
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
  const mode = value?.mode === 'off' || value?.mode === 'single' || value?.mode === 'multi' ? value.mode : 'all'
  const ids = Array.isArray(value?.knowledgeBaseIds)
    ? [...new Set(value.knowledgeBaseIds
      .filter(id => typeof id === 'string')
      .map(id => id.trim())
      .filter(id => id !== ''))]
    : []
  if (mode === 'all')
    return { mode: 'all', knowledgeBaseIds: [] }
  // The host turns a selection that names nothing into retrieval off, so the
  // picker has to read that back the same way. Anything else would show every
  // knowledge base as ticked while the tools refuse to search any of them.
  if (mode === 'off' || ids.length === 0)
    return { mode: 'off', knowledgeBaseIds: [] }
  if (mode === 'single')
    return { mode: 'single', knowledgeBaseIds: [ids[0]] }
  return { mode: 'multi', knowledgeBaseIds: ids }
}

/**
 * The knowledge bases the plugin settings restrict retrieval to.
 * @returns {string[]} the configured ids, empty when the settings name none.
 */
function configuredScopeIds() {
  const value = hostContext?.configForms?.get?.(NS)?.getSnapshot?.()?.value
  const ids = Array.isArray(value?.knowledgeBaseIds) ? value.knowledgeBaseIds : []
  return ids.filter(id => typeof id === 'string' && id.trim() !== '')
}

/**
 * The range a conversation runs in while it never chose one of its own.
 *
 * The deployment's configured range can name knowledge bases this credential
 * cannot see; showing those as ticked would claim a search that never happens,
 * so an empty intersection falls back to everything visible.
 * @param {string[]} visibleIds - the ids the picker can list.
 * @returns {string[]} the ids to show as selected.
 */
function deploymentScopeIds(visibleIds) {
  const configured = configuredScopeIds()
  if (configured.length === 0)
    return visibleIds
  const narrowed = visibleIds.filter(id => configured.includes(id))
  return narrowed.length > 0 ? narrowed : visibleIds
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
  // A conversation that never chose a scope still runs on the deployment's own
  // range, which is narrower than "everything" whenever the plugin settings
  // name knowledge bases. The picker has to show that range, not pretend it
  // runs wide.
  const [hasRecord, setHasRecord] = useState(false)
  const [bases, setBases] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState({ left: 0, top: 0 })
  const [reload, setReload] = useState(0)
  const requestedRef = useRef(false)
  const triggerRef = useRef(null)
  const panelRef = useRef(null)
  const masterRef = useRef(null)

  useEffect(() => {
    if (sessionId === '')
      return undefined
    let live = true
    bridgeRead('session-scope', { sessionId })
      .then(value => {
        if (!live)
          return
        setHasRecord(value?.scope != null)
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
    setHasRecord(true)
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
    setHasRecord(false)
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
  const visibleIds = list.map(base => (typeof base?.id === 'string' ? base.id : '')).filter(id => id !== '')
  const off = scope.mode === 'off'
  // What this conversation actually reads right now: the explicit selection,
  // the deployment's own range while nothing was ever chosen, or nothing at all
  // once retrieval is switched off.
  const selectedIds = off
    ? []
    : scope.mode === 'all'
      ? (hasRecord ? visibleIds : deploymentScopeIds(visibleIds))
      : scope.knowledgeBaseIds.filter(id => visibleIds.includes(id))
  const selected = new Set(selectedIds)
  const allSelected = visibleIds.length > 0 && selectedIds.length === visibleIds.length
  const someSelected = selectedIds.length > 0 && !allSelected
  // With one library in sight, "all" and "that library" are the same search.
  // The label therefore names it, so the trigger never hides which knowledge
  // the conversation actually reads.
  const onlyBase = list.length === 1 ? list[0] : null
  const label = off
    ? tx('scope.disabled', '已禁用检索')
    : allSelected
      ? (onlyBase ? (onlyBase?.name || onlyBase?.id || tx('scope.all', '全部知识库')) : tx('scope.all', '全部知识库'))
      : selectedIds.length === 1
        ? (names.get(selectedIds[0]) || selectedIds[0])
        : tx('scope.selected', '已选 {count} 个', { count: selectedIds.length })
  const narrowed = off || selectedIds.length < visibleIds.length

  useEffect(() => {
    const input = masterRef.current
    if (input)
      input.indeterminate = someSelected
  }, [someSelected, open])

  /** Store a new selection, collapsing it to the mode that means the same thing. */
  const selectIds = (nextIds) => {
    const unique = [...new Set(nextIds)]
    if (unique.length === 0)
      apply({ mode: 'off', knowledgeBaseIds: [] })
    else if (unique.length === visibleIds.length)
      apply({ mode: 'all', knowledgeBaseIds: [] })
    else
      apply({ mode: 'multi', knowledgeBaseIds: unique })
  }

  const offOption = () => h('label', { className: 'cwkb-scope-off' },
    h('input', {
      type: 'checkbox',
      role: 'switch',
      checked: off,
      onChange: () => {
        apply(off ? { mode: 'all', knowledgeBaseIds: [] } : { mode: 'off', knowledgeBaseIds: [] })
      },
    }),
    h('span', { className: 'cwkb-scope-off-text' },
      h('span', { className: 'cwkb-scope-off-label' }, tx('scope.off', '禁用知识库检索')),
      h('span', { className: 'cwkb-scope-off-hint' }, tx('scope.offHint', '开启后，本次对话不会检索任何知识库')),
    ),
  )

  const masterOption = () => h('label', { className: 'cwkb-scope-item cwkb-scope-master' },
    h('input', {
      type: 'checkbox',
      ref: masterRef,
      checked: allSelected,
      onChange: () => {
        selectIds(allSelected ? [] : visibleIds)
      },
    }),
    h('span', { className: 'cwkb-scope-name' }, tx('scope.selectAll', '全选')),
    h('span', { className: 'cwkb-scope-count' }, tx('scope.selectedCount', '已选 {count} / {total}', {
      count: selectedIds.length,
      total: visibleIds.length,
    })),
  )

  const baseOption = (base) => {
    const id = typeof base?.id === 'string' ? base.id : ''
    if (id === '')
      return null
    const checked = selected.has(id)
    // Ticking a box while retrieval is off switches it back on with exactly
    // that selection, so the list never has to be re-enabled by hand first.
    return h('label', { key: id, className: 'cwkb-scope-item' },
      h('input', {
        type: 'checkbox',
        checked,
        onChange: () => {
          selectIds(checked ? selectedIds.filter(entry => entry !== id) : [...selectedIds, id])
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
  h('p', { className: 'cwkb-scope-hint' }, tx('scope.hint', '勾选本次对话可以检索的知识库')),
  offOption(),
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
  list.length > 0
    ? h('div', { className: 'cwkb-scope-list' },
      masterOption(),
      h('div', { className: 'cwkb-scope-divider' }),
      list.map(baseOption),
    )
    : null,
  h('div', { className: 'cwkb-scope-footer' },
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
      'data-active': narrowed ? 'true' : 'false',
      'data-off': off ? 'true' : 'false',
      'data-error': error ? 'true' : 'false',
      'aria-expanded': open ? 'true' : 'false',
      'aria-haspopup': 'dialog',
      'aria-label': tx('scope.picker', '选择本对话使用的知识库'),
      title: error ? error : tx('scope.picker', '选择本对话使用的知识库'),
      onClick: toggle,
    },
    h(Icon, { name: off ? 'ban' : 'library', size: 'sm' }),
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
