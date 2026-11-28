/**
 * The plugin's configuration form, rendered inside the Plugin Manager.
 *
 * The form is owned by the Harness settings service, so this module only
 * reads the current snapshot and writes back the fields the user actually
 * touched; the API key is write-only and never leaves the host in clear text.
 *
 * The knowledge base itself is browsed in the plugin's own sidebar panel,
 * "知识库", so this page only carries the connection settings.
 */

const SETTINGS_CSS = `
.cwkb-page { width: 100%; box-sizing: border-box; margin: 0; padding: 4px 0 8px; color: var(--dsw-alias-label-primary); display: flex; flex-direction: column; gap: 12px; font-size: 13px; }
.cwkb-page .cwkb-card { display: block; padding: 0; gap: 0; border: .5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg); background: var(--dsw-alias-card-fill); overflow: hidden; }
.cwkb-page .cwkb-card-head { display: block; padding: 14px 16px 10px; border-bottom: .5px solid var(--dsw-alias-border-l2); }
.cwkb-page .cwkb-card-title { margin: 0; padding: 0; border: 0; background: transparent; font-size: 14px; line-height: 20px; font-weight: 600; text-align: left; cursor: default; }
.cwkb-page .cwkb-card-desc { margin: 3px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.cwkb-form { padding: 4px 16px 12px; }
.cwkb-page .cwkb-row { display: grid; grid-template-columns: 132px minmax(0, 1fr); gap: 12px; align-items: start; padding: 11px 0; border-bottom: .5px solid var(--dsw-alias-border-l2); }
.cwkb-page .cwkb-row:last-child { border-bottom: 0; }
.cwkb-page .cwkb-label { color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 32px; }
.cwkb-control { min-width: 0; }
.cwkb-page .cwkb-input, .cwkb-page .cwkb-select { width: 100%; height: 32px; box-sizing: border-box; padding: 0 10px; border: .5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm); background: var(--dsw-specific-input-major, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; outline: none; }
.cwkb-page .cwkb-select { appearance: none; -webkit-appearance: none; padding: 0 30px 0 10px; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12' fill='none'%3E%3Cpath d='M3 4.5L6 7.5L9 4.5' stroke='%2381858C' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 10px center; background-size: 12px 12px; }
.cwkb-page .cwkb-input:hover, .cwkb-page .cwkb-select:hover { background-color: var(--dsw-alias-interactive-bg-hover); }
.cwkb-page .cwkb-input:focus-visible, .cwkb-page .cwkb-select:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; border-color: var(--dsw-alias-state-business-primary); }
.cwkb-page .cwkb-hint { margin: 5px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.cwkb-switch-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 32px; cursor: pointer; }
.cwkb-switch-row span { color: var(--dsw-alias-label-primary); font-size: 13px; }
.cwkb-switch { appearance: none; width: 36px; height: 20px; border-radius: 999px; background: var(--dsw-alias-border-l2); position: relative; cursor: pointer; transition: background .15s ease; flex: none; margin: 0; }
.cwkb-switch::after { content: ""; position: absolute; width: 16px; height: 16px; border-radius: 50%; background: var(--dsw-alias-bg-layer-1); top: 2px; left: 2px; transition: transform .15s ease, background .15s ease; box-shadow: var(--dsw-elevation-soft); }
.cwkb-switch:checked { background: var(--dsw-alias-state-business-primary); }
.cwkb-switch:checked::after { transform: translateX(16px); background: var(--dsw-alias-label-on-color); }
.cwkb-footer { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 2px 0 0; }
.cwkb-btn { height: 32px; padding: 0 14px; border: .5px solid transparent; border-radius: var(--dsw-radius-sm); font: inherit; font-size: 13px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
.cwkb-btn:disabled { cursor: not-allowed; opacity: .55; }
.cwkb-btn-primary { background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); border-color: transparent; }
.cwkb-btn-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); }
.cwkb-btn-ghost { border-color: var(--dsw-alias-border-l3); background: transparent; color: var(--dsw-alias-label-primary); }
.cwkb-btn-ghost:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.cwkb-btn:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.cwkb-message { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; line-height: 18px; }
.cwkb-message[data-kind="ok"] { color: var(--dsw-alias-state-success-primary); }
.cwkb-message[data-kind="err"] { color: var(--dsw-alias-state-error-primary); }
.cwkb-alert { border: .5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg); background: var(--dsw-alias-bg-layer-2); padding: 12px 14px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.cwkb-alert[data-kind="error"] { color: var(--dsw-alias-state-error-primary); }
.cwkb-summary { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cwkb-page .cwkb-chip { display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border-radius: 999px; border: .5px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 12px; cursor: default; }
.cwkb-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-label-secondary); flex: none; }
.cwkb-dot[data-state="ok"] { background: var(--dsw-alias-state-success-primary); }
.cwkb-dot[data-state="warn"] { background: var(--dsw-alias-state-warn-primary); }
@media (max-width: 640px) { .cwkb-page .cwkb-row { grid-template-columns: minmax(0, 1fr); gap: 6px; } .cwkb-page .cwkb-label { line-height: 20px; } }
`

/** Inject the settings styles once, tagged for the plugin's own teardown. */
function installSettingsStyles() {
  if (typeof document === 'undefined')
    return
  const tagId = `${NS}/settings.css`
  if (document.querySelector(`style[data-plugin-css="${tagId}"]`))
    return
  const tag = document.createElement('style')
  tag.dataset.plugin = NS
  tag.dataset.pluginCss = tagId
  tag.textContent = SETTINGS_CSS
  document.head.appendChild(tag)
}

/**
 * Read a localized string, falling back to the shipped copy when the active
 * locale has no entry for it, so the form never shows a raw key.
 * @param {Function} t - the locale function of the plugin's namespace.
 * @param {string} key - the dictionary key.
 * @param {string} fallback - the copy to show when the key is missing.
 * @param {object} [params] - the placeholders to fill in.
 * @returns {string} the localized string.
 */
function translate(t, key, fallback, params) {
  let out = fallback
  if (typeof t === 'function') {
    try {
      const value = params === undefined ? t(key) : t(key, params)
      if (typeof value === 'string' && value !== '' && value !== key)
        out = value
    }
    catch {
      // A missing translation must not break the form.
    }
  }
  if (params === undefined)
    return out
  let filled = String(out)
  for (const [name, value] of Object.entries(params))
    filled = filled.split(`{${name}}`).join(String(value))
  return filled
}

/** One labelled row of the settings form. */
function SettingsRow(props) {
  return h('div', { className: 'cwkb-row' },
    h('label', { className: 'cwkb-label', htmlFor: props.id }, props.label),
    h('div', { className: 'cwkb-control' },
      props.children,
      props.hint ? h('p', { className: 'cwkb-hint' }, props.hint) : null,
    ),
  )
}

/** A button of the settings form. */
function SettingsButton(props) {
  return h('button', {
    type: 'button',
    className: `cwkb-btn ${props.variant === 'primary' ? 'cwkb-btn-primary' : 'cwkb-btn-ghost'}`,
    disabled: Boolean(props.disabled),
    onClick: props.onClick,
  }, props.children)
}

/** A labelled switch of the settings form. */
function SettingsSwitch(props) {
  return h('label', { className: 'cwkb-switch-row' },
    h('span', null, props.label),
    h('input', {
      type: 'checkbox',
      className: 'cwkb-switch',
      checked: Boolean(props.checked),
      disabled: Boolean(props.disabled),
      onChange: event => props.onChange(event.target.checked),
    }),
  )
}

const NUMBER_FIELDS = ['maxResults', 'maxChunkChars', 'requestTimeoutMs', 'chatTimeoutMs']
const TOOL_FIELDS = [
  { path: 'tools.listKnowledgeBases', key: 'settings.tool.listKnowledgeBases', label: '列出知识库', hint: 'cntokenworld_kb_list_knowledge_bases' },
  { path: 'tools.search', key: 'settings.tool.search', label: '检索片段', hint: 'cntokenworld_kb_search' },
  { path: 'tools.readDocument', key: 'settings.tool.readDocument', label: '读取原文', hint: 'cntokenworld_kb_read_document' },
  { path: 'tools.ask', key: 'settings.tool.ask', label: '带引用问答', hint: 'cntokenworld_kb_ask' },
]
const SETTINGS_DEFAULTS = {
  // The service address is deployment specific: the plugin ships without one
  // and the user fills it in. The placeholder shows the shape, not a real host.
  baseUrl: '',
  tenantId: '',
  knowledgeBaseIds: '',
  agentId: '',
  maxResults: '8',
  maxChunkChars: '1200',
  requestTimeoutMs: '30000',
  chatTimeoutMs: '300000',
  resourceUrls: 'handle',
  toolPrefix: 'cntokenworld_kb',
}

/** Read a text field, falling back to the shipped default. */
function settingsText(value, fallback) {
  return typeof value === 'string' && value !== '' ? value : fallback
}

/** Project the stored configuration onto the form's draft. */
function toDraft(value) {
  const source = value ?? {}
  const tools = source.tools ?? {}
  const draft = {
    baseUrl: settingsText(source.baseUrl, SETTINGS_DEFAULTS.baseUrl),
    apiKey: '',
    tenantId: settingsText(source.tenantId, SETTINGS_DEFAULTS.tenantId),
    knowledgeBaseIds: Array.isArray(source.knowledgeBaseIds) ? source.knowledgeBaseIds.join(', ') : SETTINGS_DEFAULTS.knowledgeBaseIds,
    agentId: settingsText(source.agentId, SETTINGS_DEFAULTS.agentId),
    maxResults: String(source.maxResults ?? SETTINGS_DEFAULTS.maxResults),
    maxChunkChars: String(source.maxChunkChars ?? SETTINGS_DEFAULTS.maxChunkChars),
    requestTimeoutMs: String(source.requestTimeoutMs ?? SETTINGS_DEFAULTS.requestTimeoutMs),
    chatTimeoutMs: String(source.chatTimeoutMs ?? SETTINGS_DEFAULTS.chatTimeoutMs),
    resourceUrls: source.resourceUrls === 'public' ? 'public' : SETTINGS_DEFAULTS.resourceUrls,
    toolPrefix: settingsText(source.toolPrefix, SETTINGS_DEFAULTS.toolPrefix),
  }
  for (const tool of TOOL_FIELDS)
    draft[tool.path] = tools[tool.path.slice('tools.'.length)] !== false
  return draft
}

/** Split a comma separated list of ids. */
function splitIds(value) {
  return String(value ?? '')
    .split(',')
    .map(entry => entry.trim())
    .filter(entry => entry !== '')
}

/**
 * The plugin's settings form. It writes the fields the user touched through
 * the settings service, which owns the live configuration.
 * @param {object} props - the settings page's props; `ctx` reaches the forms.
 * @returns {object} the rendered form.
 */
function SettingsPage(props) {
  const ctx = props.ctx
  const inline = props.form
  const hasInline = Boolean(inline)
  /** The localized copy of one settings string, with the shipped text as fallback. */
  const tx = (key, fallback, params) => translate(props.t, key, fallback, params)
  const [bundleForm, setBundleForm] = useState(null)
  const [bundleSnapshot, setBundleSnapshot] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [draft, setDraft] = useState(null)
  const [dirty, setDirty] = useState([])
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [clearApiKey, setClearApiKey] = useState(false)
  const [secretSet, setSecretSet] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const dirtyRef = useRef(dirty)
  dirtyRef.current = dirty

  useEffect(() => {
    if (hasInline)
      return undefined
    let off
    try {
      const forms = ctx?.configForms
      const found = forms?.get?.(NS)
      if (!found) {
        setLoadError(tx('settings.loadError', '插件配置服务尚未就绪，请刷新插件页面后重试。'))
        return undefined
      }
      setBundleForm(found)
      setBundleSnapshot(found.getSnapshot())
      off = found.subscribe(() => setBundleSnapshot(found.getSnapshot()))
    }
    catch (error) {
      setLoadError(String(error?.message ?? error))
    }
    return () => {
      if (typeof off === 'function')
        off()
    }
  }, [hasInline, ctx])

  useEffect(() => {
    const forms = ctx?.configForms
    if (!forms?.describe)
      return undefined
    const read = () => {
      try {
        const view = forms.describe().getSnapshot()?.view
        const namespace = view?.namespaces?.find(entry => entry.ns === NS)
        const secret = namespace?.secrets?.find(entry => Array.isArray(entry.path) && entry.path[0] === 'apiKey')
        setSecretSet(secret?.set === true)
      }
      catch {
        // A missing mirror must not break the form.
      }
    }
    read()
    const off = forms.describe().subscribe?.(read)
    return () => {
      if (typeof off === 'function')
        off()
    }
  }, [ctx])

  const snapshot = hasInline ? inline.state : bundleSnapshot
  const valueSignature = snapshot?.value ? JSON.stringify(snapshot.value) : ''
  useEffect(() => {
    const value = snapshot?.value
    if (!value)
      return
    setDraft(previous => {
      const next = toDraft(value)
      if (!previous)
        return next
      for (const key of Object.keys(next)) {
        if (dirtyRef.current.includes(key))
          next[key] = previous[key]
      }
      return next
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valueSignature])

  const update = (key, value) => {
    setDraft(previous => ({ ...(previous ?? {}), [key]: value }))
    setDirty(previous => (previous.includes(key) ? previous : [...previous, key]))
  }
  const validate = () => {
    const errors = []
    const baseUrl = String(draft?.baseUrl ?? '').trim()
    if (baseUrl === '')
      errors.push(tx('settings.err.baseUrlEmpty', '服务地址不能为空'))
    else if (!/^https?:\/\/.+/i.test(baseUrl))
      errors.push(tx('settings.err.baseUrlInvalid', '服务地址必须是以 http:// 或 https:// 开头的绝对地址'))
    for (const field of NUMBER_FIELDS) {
      const raw = String(draft?.[field] ?? '').trim()
      if (!/^\d+$/.test(raw) || Number(raw) <= 0)
        errors.push(tx('settings.err.number', '{field} 必须是正整数', { field }))
    }
    if (!/^[a-z][a-z0-9_]*$/.test(String(draft?.toolPrefix ?? '').trim()))
      errors.push(tx('settings.err.toolPrefix', '工具名前缀只能包含小写字母、数字和下划线，且以字母开头'))
    if (!TOOL_FIELDS.some(tool => draft?.[tool.path]))
      errors.push(tx('settings.err.noTool', '至少保留一个工具'))
    return errors
  }
  const buildOps = () => {
    const ops = []
    for (const key of dirty) {
      if (key === 'apiKey')
        continue
      const value = draft?.[key]
      if (key === 'knowledgeBaseIds')
        ops.push({ op: 'set', path: ['knowledgeBaseIds'], value: splitIds(value) })
      else if (key.startsWith('tools.'))
        ops.push({ op: 'set', path: ['tools', key.slice('tools.'.length)], value: Boolean(value) })
      else if (NUMBER_FIELDS.includes(key))
        ops.push({ op: 'set', path: [key], value: Number(value) })
      else
        ops.push({ op: 'set', path: [key], value: value ?? '' })
    }
    if (clearApiKey)
      ops.push({ op: 'unset', path: ['apiKey'] })
    else if (apiKeyInput.trim() !== '')
      ops.push({ op: 'set', path: ['apiKey'], value: apiKeyInput.trim() })
    return ops
  }
  const save = async () => {
    const errors = validate()
    if (errors.length > 0) {
      setMessage({ kind: 'err', text: errors.join('；') })
      return
    }
    const ops = buildOps()
    if (ops.length === 0) {
      setMessage({ kind: 'ok', text: tx('settings.noChange', '没有需要保存的改动') })
      return
    }
    setBusy(true)
    try {
      const ok = hasInline
        ? await inline.mutate(ops, snapshot?.revision)
        : await bundleForm?.mutate(ops, snapshot?.revision)
      if (ok) {
        setMessage({ kind: 'ok', text: tx('settings.saved', '已保存，配置已生效') })
        setDirty([])
        setApiKeyInput('')
        setClearApiKey(false)
      }
      else {
        setMessage({ kind: 'err', text: tx('settings.conflict', '保存失败：配置已被其他窗口改动，请重试') })
      }
    }
    catch (error) {
      setMessage({ kind: 'err', text: tx('settings.saveFailed', '保存失败：{error}', { error: String(error?.message ?? error) }) })
    }
    finally {
      setBusy(false)
    }
  }
  const reset = () => {
    setDraft(toDraft(snapshot?.value))
    setDirty([])
    setApiKeyInput('')
    setClearApiKey(false)
    setMessage(null)
  }

  if (loadError)
    return h('div', { className: 'cwkb-page' }, h('div', { className: 'cwkb-alert', 'data-kind': 'error' }, loadError))
  if (!draft)
    return h('div', { className: 'cwkb-page' }, h('div', { className: 'cwkb-alert' }, tx('settings.loading', '正在读取插件配置…')))
  const writable = snapshot?.writable !== false
  return h('div', { className: 'cwkb-page' },
    h('section', { className: 'cwkb-card' },
      h('div', { className: 'cwkb-card-head' },
        h('h3', { className: 'cwkb-card-title' }, tx('settings.card.connection', '连接')),
        h('p', { className: 'cwkb-card-desc' }, tx('settings.card.connectionDesc', 'CntokenWorld 知识库服务地址与凭据。凭据只写入本机配置，不会回显。')),
      ),
      h('div', { className: 'cwkb-form' },
        h(SettingsRow, { id: 'cwkb-base-url', label: tx('settings.field.baseUrl', '服务地址'), hint: tx('settings.field.baseUrlHint', '服务根地址，插件会自动补全 /api/v1。必填，请填写你自己的知识库服务地址。') },
          h('input', {
            id: 'cwkb-base-url',
            className: 'cwkb-input',
            type: 'text',
            value: draft.baseUrl,
            disabled: !writable,
            placeholder: 'https://kb.example.com',
            onChange: event => update('baseUrl', event.target.value),
          }),
        ),
        h(SettingsRow, { id: 'cwkb-api-key', label: tx('settings.field.apiKey', 'API Key'), hint: secretSet ? tx('settings.field.apiKeySet', '已配置密钥。留空表示不修改，勾选右侧可清除。') : tx('settings.field.apiKeyUnset', '尚未配置密钥。留空表示不修改。') },
          h('input', {
            id: 'cwkb-api-key',
            className: 'cwkb-input',
            type: 'password',
            value: apiKeyInput,
            disabled: !writable,
            autoComplete: 'new-password',
            placeholder: secretSet ? tx('settings.field.apiKeySetPlaceholder', '已配置（留空不修改）') : tx('settings.field.apiKeyPlaceholder', '输入 API Key'),
            onChange: event => {
              setApiKeyInput(event.target.value)
              setClearApiKey(false)
            },
          }),
          h(SettingsSwitch, {
            label: tx('settings.field.clearApiKey', '清除已保存的密钥'),
            checked: clearApiKey,
            disabled: !writable || !secretSet,
            onChange: (value) => {
              setClearApiKey(value)
              if (value)
                setApiKeyInput('')
            },
          }),
        ),
        h(SettingsRow, { id: 'cwkb-tenant', label: tx('settings.field.tenantId', '租户 ID'), hint: tx('settings.field.tenantIdHint', '可选，作为 X-Tenant-ID 发送；留空表示单租户部署。') },
          h('input', {
            id: 'cwkb-tenant',
            className: 'cwkb-input',
            type: 'text',
            value: draft.tenantId,
            disabled: !writable,
            placeholder: SETTINGS_DEFAULTS.tenantId,
            onChange: event => update('tenantId', event.target.value),
          }),
        ),
      ),
    ),
    h('section', { className: 'cwkb-card' },
      h('div', { className: 'cwkb-card-head' },
        h('h3', { className: 'cwkb-card-title' }, tx('settings.card.scope', '检索范围')),
        h('p', { className: 'cwkb-card-desc' }, tx('settings.card.scopeDesc', '限定可检索的知识库与代理；留空表示使用凭据可见的全部知识库。')),
      ),
      h('div', { className: 'cwkb-form' },
        h(SettingsRow, { id: 'cwkb-kb-ids', label: tx('settings.field.knowledgeBaseIds', '知识库 ID'), hint: tx('settings.field.knowledgeBaseIdsHint', '多个 ID 用英文逗号分隔，例如 kb-1,kb-2。') },
          h('input', {
            id: 'cwkb-kb-ids',
            className: 'cwkb-input',
            type: 'text',
            value: draft.knowledgeBaseIds,
            disabled: !writable,
            placeholder: SETTINGS_DEFAULTS.knowledgeBaseIds,
            onChange: event => update('knowledgeBaseIds', event.target.value),
          }),
        ),
        h(SettingsRow, { id: 'cwkb-agent-id', label: tx('settings.field.agentId', 'Agent ID'), hint: tx('settings.field.agentIdHint', '可选。填写后 ask 走服务端 agent 流水线，否则走普通 RAG。') },
          h('input', {
            id: 'cwkb-agent-id',
            className: 'cwkb-input',
            type: 'text',
            value: draft.agentId,
            disabled: !writable,
            placeholder: SETTINGS_DEFAULTS.agentId,
            onChange: event => update('agentId', event.target.value),
          }),
        ),
      ),
    ),
    h('section', { className: 'cwkb-card' },
      h('div', { className: 'cwkb-card-head' },
        h('h3', { className: 'cwkb-card-title' }, tx('settings.card.tools', '工具')),
        h('p', { className: 'cwkb-card-desc' }, tx('settings.card.toolsDesc', '按需关闭工具；名称前缀决定模型看到的工具名。')),
      ),
      h('div', { className: 'cwkb-form' },
        h(SettingsRow, { id: 'cwkb-tool-prefix', label: tx('settings.field.toolPrefix', '工具名前缀'), hint: tx('settings.field.toolPrefixHint', '例如 cntokenworld_kb，最终工具名为 <前缀>_search。') },
          h('input', {
            id: 'cwkb-tool-prefix',
            className: 'cwkb-input',
            type: 'text',
            value: draft.toolPrefix,
            disabled: !writable,
            placeholder: SETTINGS_DEFAULTS.toolPrefix,
            onChange: event => update('toolPrefix', event.target.value),
          }),
        ),
        ...TOOL_FIELDS.map(tool => h(SettingsRow, { key: tool.path, id: `cwkb-${tool.path}` },
          h(SettingsSwitch, {
            label: tx(tool.key, tool.label),
            checked: draft[tool.path],
            disabled: !writable,
            onChange: (value) => update(tool.path, value),
          }),
          h('p', { className: 'cwkb-hint' }, tool.hint),
        )),
      ),
    ),
    h('section', { className: 'cwkb-card' },
      h('div', { className: 'cwkb-card-head' },
        h('h3', { className: 'cwkb-card-title' }, tx('settings.card.advanced', '高级')),
        h('p', { className: 'cwkb-card-desc' }, tx('settings.card.advancedDesc', '检索条数、片段长度与超时。')),
      ),
      h('div', { className: 'cwkb-form' },
        h(SettingsRow, { id: 'cwkb-max-results', label: tx('settings.field.maxResults', '检索条数'), hint: tx('settings.field.maxResultsHint', '单次检索返回的最大片段数。') },
          h('input', {
            id: 'cwkb-max-results',
            className: 'cwkb-input',
            type: 'number',
            min: '1',
            value: draft.maxResults,
            disabled: !writable,
            onChange: event => update('maxResults', event.target.value),
          }),
        ),
        h(SettingsRow, { id: 'cwkb-max-chars', label: tx('settings.field.maxChunkChars', '片段长度'), hint: tx('settings.field.maxChunkCharsHint', '每个片段保留的最大字符数。') },
          h('input', {
            id: 'cwkb-max-chars',
            className: 'cwkb-input',
            type: 'number',
            min: '1',
            value: draft.maxChunkChars,
            disabled: !writable,
            onChange: event => update('maxChunkChars', event.target.value),
          }),
        ),
        h(SettingsRow, { id: 'cwkb-request-timeout', label: tx('settings.field.requestTimeoutMs', '请求超时'), hint: tx('settings.field.requestTimeoutMsHint', '单次 REST 调用超时，单位毫秒。') },
          h('input', {
            id: 'cwkb-request-timeout',
            className: 'cwkb-input',
            type: 'number',
            min: '1',
            value: draft.requestTimeoutMs,
            disabled: !writable,
            onChange: event => update('requestTimeoutMs', event.target.value),
          }),
        ),
        h(SettingsRow, { id: 'cwkb-chat-timeout', label: tx('settings.field.chatTimeoutMs', '问答超时'), hint: tx('settings.field.chatTimeoutMsHint', '流式问答超时，单位毫秒。') },
          h('input', {
            id: 'cwkb-chat-timeout',
            className: 'cwkb-input',
            type: 'number',
            min: '1',
            value: draft.chatTimeoutMs,
            disabled: !writable,
            onChange: event => update('chatTimeoutMs', event.target.value),
          }),
        ),
        h(SettingsRow, { id: 'cwkb-resource-urls', label: tx('settings.field.resourceUrls', '资源链接'), hint: tx('settings.field.resourceUrlsHint', 'handle 保留私有句柄，public 请求公开可访问链接。') },
          h('select', {
            id: 'cwkb-resource-urls',
            className: 'cwkb-select',
            value: draft.resourceUrls,
            disabled: !writable,
            onChange: event => update('resourceUrls', event.target.value),
          },
          h('option', { value: 'handle' }, tx('settings.option.handle', 'handle（私有句柄）')),
          h('option', { value: 'public' }, tx('settings.option.public', 'public（公开链接）')),
          ),
        ),
      ),
    ),
    h('div', { className: 'cwkb-footer' },
      h(SettingsButton, { variant: 'primary', disabled: busy || !writable, onClick: save }, busy ? tx('settings.saving', '保存中…') : tx('settings.save', '保存配置')),
      h(SettingsButton, { disabled: busy, onClick: reset }, tx('settings.reset', '放弃改动')),
      message ? h('span', { className: 'cwkb-message', 'data-kind': message.kind }, message.text) : null,
    ),
    h('div', { className: 'cwkb-alert' },
      tx('settings.footer', '保存后，从左侧边栏的「知识库」入口打开知识库面板，即可浏览文档、Wiki、图谱与画廊。')),
  )
}

/** The one-line summary of the plugin's configuration on its row. */
function SettingsSummary(props) {
  const ctx = props.ctx
  const tx = (key, fallback, params) => translate(props.t, key, fallback, params)
  const [state, setState] = useState(null)
  useEffect(() => {
    const forms = ctx?.configForms
    if (!forms?.describe)
      return undefined
    const read = () => {
      try {
        const view = forms.describe().getSnapshot()?.view
        const namespace = view?.namespaces?.find(entry => entry.ns === NS)
        setState(namespace?.value ?? null)
      }
      catch {
        setState(null)
      }
    }
    read()
    const off = forms.describe().subscribe?.(read)
    return () => {
      if (typeof off === 'function')
        off()
    }
  }, [ctx])
  if (!state)
    return h('span', { className: 'cwkb-summary' }, tx('settings.summary.unconfigured', '尚未配置'))
  const ids = Array.isArray(state.knowledgeBaseIds) ? state.knowledgeBaseIds : []
  return h('span', { className: 'cwkb-summary' },
    h('span', { className: 'cwkb-chip' },
      h('span', { className: 'cwkb-dot', 'data-state': 'ok' }),
      state.baseUrl ?? tx('settings.summary.noBaseUrl', '未设置服务地址'),
    ),
    ids.length > 0 ? h('span', { className: 'cwkb-chip' }, tx('settings.summary.baseCount', '{count} 个知识库', { count: ids.length })) : null,
  )
}
