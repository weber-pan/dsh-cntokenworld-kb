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

/**
 * The settings form's own layout.
 *
 * Buttons, fields, chips, notices and cards come from the design system; this
 * sheet only arranges them into a labelled form and supplies the two controls
 * that exist nowhere else — the switch and the self-test report.
 */
const SETTINGS_CSS = `
.cwkb-page {
  display: flex;
  flex-direction: column;
  gap: var(--cwkb-s-3);
  width: 100%;
  margin: 0;
  padding: 4px 0 var(--cwkb-s-2);
  color: var(--cwkb-text);
  font-family: var(--cwkb-font);
  font-size: var(--cwkb-fs-ui);
  line-height: var(--cwkb-lh-ui);
}

/* A settings card is a section, not a hoverable tile: it does not react to the
   pointer, and its head is separated from its body by a hairline. */
.cwkb-page .cwkb-card {
  display: block;
  gap: 0;
  padding: 0;
  border-radius: var(--cwkb-r-card);
  overflow: hidden;
}
.cwkb-page .cwkb-card:hover { border-color: var(--cwkb-line); background: var(--cwkb-surface); }
.cwkb-page .cwkb-card-head {
  display: block;
  padding: var(--cwkb-s-4) var(--cwkb-s-4) var(--cwkb-s-3);
  border-bottom: 1px solid var(--cwkb-hairline);
}
.cwkb-page .cwkb-card-title {
  margin: 0;
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-section);
  font-weight: var(--cwkb-fw-semibold);
  line-height: var(--cwkb-lh-title);
  white-space: normal;
}
.cwkb-page .cwkb-card-desc { margin: 4px 0 0; }
/* A section that holds only switches reads as a wall of identical rows, so the
   switches pair up: two per line on a wide settings window, one on a narrow. */
.cwkb-switch-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: var(--cwkb-s-2) var(--cwkb-s-5);
  padding: var(--cwkb-s-3) 0 var(--cwkb-s-2);
}

.cwkb-form { padding: 0 var(--cwkb-s-4) var(--cwkb-s-3); }

/* A labelled row: the label is a fixed column so a form of ten rows reads as
   one table rather than as ten differently indented pairs. The row is a form
   row, not a list row: it must not answer to the pointer, which is what the
   list row's hover and radius would give it. */
.cwkb-page .cwkb-row {
  display: grid;
  grid-template-columns: 136px minmax(0, 1fr);
  gap: var(--cwkb-s-3);
  align-items: start;
  min-height: 0;
  padding: var(--cwkb-s-3) 0;
  border-bottom: 1px solid var(--cwkb-hairline);
  border-radius: 0;
  background: none;
  cursor: default;
  transition: none;
}
.cwkb-page .cwkb-row:hover { background: none; }
.cwkb-page .cwkb-row:last-child { border-bottom: 0; }
.cwkb-page .cwkb-label {
  padding-top: 8px;
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-ui);
  line-height: var(--cwkb-lh-ui);
}
.cwkb-control { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.cwkb-page .cwkb-hint { margin: 0; }

.cwkb-switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--cwkb-s-4);
  min-height: var(--cwkb-control-h);
  cursor: pointer;
}
.cwkb-switch-row span { color: var(--cwkb-text); font-size: var(--cwkb-fs-ui); }
.cwkb-switch {
  position: relative;
  flex: none;
  width: 36px;
  height: 20px;
  margin: 0;
  border: 0;
  border-radius: var(--cwkb-r-pill);
  background: var(--cwkb-line-strong);
  appearance: none;
  cursor: pointer;
  transition: background-color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-switch::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: var(--dsw-shadow-lv1);
  transition: transform var(--cwkb-dur) var(--cwkb-ease), background-color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-switch:checked { background: var(--cwkb-accent); }
.cwkb-switch:checked::after { transform: translateX(16px); background: var(--cwkb-on-accent); }
.cwkb-switch:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--cwkb-accent)); outline-offset: 2px; }

.cwkb-footer { display: flex; flex-wrap: wrap; align-items: center; gap: var(--cwkb-s-2); padding-top: 2px; }
.cwkb-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-meta);
}
.cwkb-asr-report {
  margin: 0;
  padding: 10px 12px;
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-card);
  background: var(--cwkb-inset);
  color: var(--cwkb-text-2);
  font-family: var(--cwkb-font-mono);
  font-size: var(--cwkb-fs-meta);
  line-height: var(--cwkb-lh-ui);
  white-space: pre-wrap;
  word-break: break-word;
}

@media (max-width: 640px) {
  .cwkb-page .cwkb-row { grid-template-columns: minmax(0, 1fr); gap: 6px; }
  .cwkb-page .cwkb-label { padding-top: 0; }
}
`

/** Inject the settings styles once, tagged for the plugin's own teardown. */
function installSettingsStyles() {
  if (typeof document === 'undefined')
    return
  installDesignStyles()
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
  // The speech recognition service is optional: the microphone button stays
  // inactive until the address is filled in and the feature is switched on.
  asrEnabled: false,
  asrUrl: '',
  asrMode: '2pass',
  asrHotwords: '',
  asrLanguage: 'zh',
  // The meeting recorder's speaker-separation service: a separate deployment
  // that decodes the whole recording at once and attributes sentences to
  // speakers. Off until the address is filled in.
  asrMeetingEnabled: false,
  asrMeetingUrl: '',
  asrMeetingHotwords: '',
  asrMeetingLanguage: 'zh',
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
    asrEnabled: source.asrEnabled === true,
    asrUrl: settingsText(source.asrUrl, SETTINGS_DEFAULTS.asrUrl),
    asrToken: '',
    asrMode: ASR_MODES.includes(source.asrMode) ? source.asrMode : SETTINGS_DEFAULTS.asrMode,
    asrHotwords: settingsText(source.asrHotwords, SETTINGS_DEFAULTS.asrHotwords),
    asrLanguage: settingsText(source.asrLanguage, SETTINGS_DEFAULTS.asrLanguage),
    asrMeetingEnabled: source.asrMeetingEnabled === true,
    asrMeetingUrl: settingsText(source.asrMeetingUrl, SETTINGS_DEFAULTS.asrMeetingUrl),
    asrMeetingToken: '',
    asrMeetingHotwords: settingsText(source.asrMeetingHotwords, SETTINGS_DEFAULTS.asrMeetingHotwords),
    asrMeetingLanguage: settingsText(source.asrMeetingLanguage, SETTINGS_DEFAULTS.asrMeetingLanguage),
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
  const [asrTokenInput, setAsrTokenInput] = useState('')
  const [clearAsrToken, setClearAsrToken] = useState(false)
  const [asrTokenSet, setAsrTokenSet] = useState(false)
  const [asrMeetingSelftest, setAsrMeetingSelftest] = useState(null)
  const [asrMeetingSelftesting, setAsrMeetingSelftesting] = useState(false)
  const [asrMeetingReport, setAsrMeetingReport] = useState('')
  const [asrMeetingTokenInput, setAsrMeetingTokenInput] = useState('')
  const [clearAsrMeetingToken, setClearAsrMeetingToken] = useState(false)
  const [asrMeetingTokenSet, setAsrMeetingTokenSet] = useState(false)
  const [asrReport, setAsrReport] = useState('')
  const [asrTesting, setAsrTesting] = useState(false)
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
        const secrets = Array.isArray(namespace?.secrets) ? namespace.secrets : []
        const findSecret = (name) => secrets.find(entry => Array.isArray(entry.path) && entry.path[0] === name)
        setSecretSet(findSecret('apiKey')?.set === true)
        setAsrTokenSet(findSecret('asrToken')?.set === true)
        setAsrMeetingTokenSet(findSecret('asrMeetingToken')?.set === true)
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
    if (draft?.asrEnabled === true) {
      const asrUrl = String(draft?.asrUrl ?? '').trim()
      if (asrUrl === '')
        errors.push(tx('settings.err.asrUrlEmpty', '启用语音识别时必须填写识别服务地址'))
      else if (!/^wss?:\/\/.+/i.test(asrUrl))
        errors.push(tx('settings.err.asrUrlInvalid', '识别服务地址必须是以 ws:// 或 wss:// 开头的绝对地址'))
    }
    if (draft?.asrMeetingEnabled === true) {
      const asrMeetingUrl = String(draft?.asrMeetingUrl ?? '').trim()
      if (asrMeetingUrl === '')
        errors.push(tx('settings.err.asrMeetingUrlEmpty', '启用会议识别时必须填写会议识别服务地址'))
      else if (!/^wss?:\/\/.+/i.test(asrMeetingUrl))
        errors.push(tx('settings.err.asrMeetingUrlInvalid', '会议识别服务地址必须是以 ws:// 或 wss:// 开头的绝对地址'))
    }
    return errors
  }
  const buildOps = () => {
    const ops = []
    for (const key of dirty) {
      if (key === 'apiKey' || key === 'asrToken' || key === 'asrMeetingToken')
        continue
      const value = draft?.[key]
      if (key === 'knowledgeBaseIds')
        ops.push({ op: 'set', path: ['knowledgeBaseIds'], value: splitIds(value) })
      else if (key.startsWith('tools.'))
        ops.push({ op: 'set', path: ['tools', key.slice('tools.'.length)], value: Boolean(value) })
      else if (NUMBER_FIELDS.includes(key))
        ops.push({ op: 'set', path: [key], value: Number(value) })
      else if (key === 'asrEnabled')
        ops.push({ op: 'set', path: [key], value: Boolean(value) })
      else
        ops.push({ op: 'set', path: [key], value: value ?? '' })
    }
    if (clearApiKey)
      ops.push({ op: 'unset', path: ['apiKey'] })
    else if (apiKeyInput.trim() !== '')
      ops.push({ op: 'set', path: ['apiKey'], value: apiKeyInput.trim() })
    if (clearAsrToken)
      ops.push({ op: 'unset', path: ['asrToken'] })
    else if (asrTokenInput.trim() !== '')
      ops.push({ op: 'set', path: ['asrToken'], value: asrTokenInput.trim() })
    if (clearAsrMeetingToken)
      ops.push({ op: 'unset', path: ['asrMeetingToken'] })
    else if (asrMeetingTokenInput.trim() !== '')
      ops.push({ op: 'set', path: ['asrMeetingToken'], value: asrMeetingTokenInput.trim() })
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
        setAsrTokenInput('')
        setClearAsrToken(false)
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
    setAsrTokenInput('')
    setClearAsrToken(false)
    setAsrMeetingTokenInput('')
    setClearAsrMeetingToken(false)
    setMessage(null)
  }

  /** Check the meeting (speaker-separation) service on its own. */
  const runAsrMeetingSelftest = async () => {
    setAsrMeetingSelftesting(true)
    setAsrMeetingReport(tx('settings.asrMeetingTesting', '正在自检…'))
    const lines = []
    try {
      const value = await bridgeRead('meeting-selftest', { version: 'meeting' })
      const host = value?.report ?? {}
      lines.push(`${tx('settings.asrMeetingHost', '会议识别服务')}：${host.enabled === true ? tx('settings.asrMeetingOn', '已开启') : tx('settings.asrMeetingOff', '未开启')}`)
      lines.push(`${tx('settings.asrMeetingAddress', '地址')}：${host.url === '' ? '—' : host.url}`)
      if (host.urlProblem)
        lines.push(`${tx('settings.asrMeetingAddressProblem', '地址问题')}：${host.urlProblem}`)
      lines.push(`${tx('settings.asrMeetingConnection', '连接')}：${host.connected === true ? tx('settings.asrOk', '正常') : tx('settings.asrBad', '失败')}${host.detail ? `（${host.detail}）` : ''}`)
    }
    catch (error) {
      lines.push(`${tx('settings.asrMeetingHost', '会议识别服务')}：${String(error?.message ?? error)}`)
    }
    setAsrMeetingReport(lines.join('\n'))
    setAsrMeetingSelftesting(false)
  }

  /** Check the recognition service and the browser's capture capability. */
  const runAsrSelftest = async () => {
    setAsrTesting(true)
    setAsrReport(tx('settings.asrTesting', '正在自检…'))
    const lines = []
    try {
      const value = await bridgeRead('meeting-selftest', {})
      const host = value?.report ?? {}
      lines.push(`${tx('settings.asrHost', '识别服务')}：${host.enabled === true ? tx('settings.asrOn', '已开启') : tx('settings.asrOff', '未开启')}`)
      lines.push(`${tx('settings.asrAddress', '地址')}：${host.url === '' ? '—' : host.url}`)
      if (host.urlProblem)
        lines.push(`${tx('settings.asrAddressProblem', '地址问题')}：${host.urlProblem}`)
      lines.push(`${tx('settings.asrConnection', '连接')}：${host.connected === true ? tx('settings.asrOk', '正常') : tx('settings.asrBad', '失败')}${host.detail ? `（${host.detail}）` : ''}`)
    }
    catch (error) {
      lines.push(`${tx('settings.asrHost', '识别服务')}：${String(error?.message ?? error)}`)
    }
    const media = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined
    lines.push(`${tx('settings.asrMic', '麦克风')}：${media !== undefined && typeof media.getUserMedia === 'function' ? tx('settings.asrAvailable', '可用') : tx('settings.asrMissing', '不可用')}`)
    const audioContext = typeof window !== 'undefined' ? (window.AudioContext ?? window.webkitAudioContext) : undefined
    lines.push(`${tx('settings.asrAudio', '音频引擎')}：${typeof audioContext === 'function' ? tx('settings.asrAvailable', '可用') : tx('settings.asrMissing', '不可用')}`)
    const capture = typeof audioContext === 'function' && typeof audioContext.prototype?.createScriptProcessor === 'function'
    lines.push(`${tx('settings.asrCapture', '采集接口')}：${capture ? tx('settings.asrAvailable', '可用') : tx('settings.asrMissing', '不可用')}`)
    setAsrReport(lines.join('\n'))
    setAsrTesting(false)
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
        h('h3', { className: 'cwkb-card-title' }, tx('settings.card.asr', '语音识别')),
        h('p', { className: 'cwkb-card-desc' }, tx('settings.card.asrDesc', '会议录音的实时转写服务地址与凭据。凭据只写入本机配置，不会回显。')),
        h(SettingsButton, { disabled: asrTesting, onClick: runAsrSelftest }, asrTesting ? tx('settings.asrTesting', '正在自检…') : tx('settings.asrSelftest', '自检识别服务')),
        asrReport ? h('pre', { className: 'cwkb-asr-report' }, asrReport) : null,
      ),
      h('div', { className: 'cwkb-form' },
        h(SettingsRow, { id: 'cwkb-asr-enabled', label: tx('settings.field.asrEnabled', '启用语音识别'), hint: tx('settings.field.asrEnabledHint', '关闭后，编辑器下方的麦克风按钮不可用。') },
          h(SettingsSwitch, {
            label: tx('settings.field.asrEnabled', '启用语音识别'),
            checked: draft.asrEnabled,
            disabled: !writable,
            onChange: (value) => update('asrEnabled', value),
          }),
        ),
        h(SettingsRow, { id: 'cwkb-asr-url', label: tx('settings.field.asrUrl', '识别服务地址'), hint: tx('settings.field.asrUrlHint', 'FunASR 在线服务的 WebSocket 地址，例如 wss://asr.example.com/ws。插件会把 http:// 改写为 ws://、https:// 改写为 wss://。') },
          h('input', {
            id: 'cwkb-asr-url',
            className: 'cwkb-input',
            type: 'text',
            value: draft.asrUrl,
            disabled: !writable,
            placeholder: 'wss://asr.example.com/ws',
            onChange: event => update('asrUrl', event.target.value),
          }),
        ),
        h(SettingsRow, { id: 'cwkb-asr-token', label: tx('settings.field.asrToken', '访问令牌'), hint: asrTokenSet ? tx('settings.field.asrTokenSet', '已配置令牌。留空表示不修改，勾选右侧可清除。') : tx('settings.field.asrTokenUnset', '尚未配置令牌。留空表示不修改。') },
          h('input', {
            id: 'cwkb-asr-token',
            className: 'cwkb-input',
            type: 'password',
            value: asrTokenInput,
            disabled: !writable,
            autoComplete: 'new-password',
            placeholder: asrTokenSet ? tx('settings.field.asrTokenSetPlaceholder', '已配置（留空不修改）') : tx('settings.field.asrTokenPlaceholder', '输入访问令牌'),
            onChange: event => {
              setAsrTokenInput(event.target.value)
              setClearAsrToken(false)
            },
          }),
          h(SettingsSwitch, {
            label: tx('settings.field.clearAsrToken', '清除已保存的令牌'),
            checked: clearAsrToken,
            disabled: !writable || !asrTokenSet,
            onChange: (value) => {
              setClearAsrToken(value)
              if (value)
                setAsrTokenInput('')
            },
          }),
        ),
        h(SettingsRow, { id: 'cwkb-asr-mode', label: tx('settings.field.asrMode', '识别模式'), hint: tx('settings.field.asrModeHint', '2pass 边说边出字并在句尾纠错；online 只出实时字；offline 整段转写。') },
          h('select', {
            id: 'cwkb-asr-mode',
            className: 'cwkb-select',
            value: draft.asrMode,
            disabled: !writable,
            onChange: event => update('asrMode', event.target.value),
          },
          h('option', { value: '2pass' }, tx('settings.option.asrMode2pass', '2pass（实时 + 纠错）')),
          h('option', { value: 'online' }, tx('settings.option.asrModeOnline', 'online（仅实时）')),
          h('option', { value: 'offline' }, tx('settings.option.asrModeOffline', 'offline（整段）')),
          ),
        ),
        h(SettingsRow, { id: 'cwkb-asr-hotwords', label: tx('settings.field.asrHotwords', '热词'), hint: tx('settings.field.asrHotwordsHint', '每行一个热词，可跟权重，例如「通义千问 20」。') },
          h('textarea', {
            id: 'cwkb-asr-hotwords',
            className: 'cwkb-textarea',
            value: draft.asrHotwords,
            disabled: !writable,
            rows: 3,
            placeholder: '通义千问 20\n阿里云',
            onChange: event => update('asrHotwords', event.target.value),
          }),
        ),
        h(SettingsRow, { id: 'cwkb-asr-language', label: tx('settings.field.asrLanguage', '识别语种'), hint: tx('settings.field.asrLanguageHint', '按服务支持的语种填写，例如 zh 或 en。') },
          h('input', {
            id: 'cwkb-asr-language',
            className: 'cwkb-input',
            type: 'text',
            value: draft.asrLanguage,
            disabled: !writable,
            placeholder: SETTINGS_DEFAULTS.asrLanguage,
            onChange: event => update('asrLanguage', event.target.value),
          }),
        ),
      ),
    ),
    // The meeting recorder's own service: a separate deployment that
    // separates speakers. The recording version switch in the microphone
    // panel offers the meeting version only while this is switched on.
    h('section', { className: 'cwkb-card' },
      h('div', { className: 'cwkb-card-head' },
        h('h3', { className: 'cwkb-card-title' }, tx('settings.card.asrMeeting', '会议识别（说话人分离）')),
        h('p', { className: 'cwkb-card-desc' }, tx('settings.card.asrMeetingDesc', '会议录音的说话人分离服务地址与凭据。录音结束后统一转写，按说话人区分发言。凭据只写入本机配置，不会回显。')),
        h(SettingsButton, { disabled: asrMeetingSelftesting, onClick: runAsrMeetingSelftest }, asrMeetingSelftesting ? tx('settings.asrMeetingTesting', '正在自检…') : tx('settings.asrMeetingSelftest', '自检会议识别')),
        asrMeetingReport ? h('pre', { className: 'cwkb-asr-report' }, asrMeetingReport) : null,
      ),
      h('div', { className: 'cwkb-form' },
        h(SettingsRow, { id: 'cwkb-asr-meeting-enabled', label: tx('settings.field.asrMeetingEnabled', '启用会议识别'), hint: tx('settings.field.asrMeetingEnabledHint', '关闭后，录音版本里不能选择「会议录音」。') },
          h(SettingsSwitch, {
            label: tx('settings.field.asrMeetingEnabled', '启用会议识别'),
            checked: draft.asrMeetingEnabled,
            disabled: !writable,
            onChange: (value) => update('asrMeetingEnabled', value),
          }),
        ),
        h(SettingsRow, { id: 'cwkb-asr-meeting-url', label: tx('settings.field.asrMeetingUrl', '会议识别服务地址'), hint: tx('settings.field.asrMeetingUrlHint', '说话人分离服务的 WebSocket 地址，例如 wss://asr.example.com/meeting。插件会把 http:// 改写为 ws://、https:// 改写为 wss://。') },
          h('input', {
            id: 'cwkb-asr-meeting-url',
            className: 'cwkb-input',
            type: 'text',
            value: draft.asrMeetingUrl,
            disabled: !writable,
            placeholder: 'wss://asr.example.com/meeting',
            onChange: event => update('asrMeetingUrl', event.target.value),
          }),
        ),
        h(SettingsRow, { id: 'cwkb-asr-meeting-token', label: tx('settings.field.asrMeetingToken', '访问令牌'), hint: asrMeetingTokenSet ? tx('settings.field.asrMeetingTokenSet', '已配置令牌。留空表示不修改，勾选右侧可清除。') : tx('settings.field.asrMeetingTokenUnset', '尚未配置令牌。留空表示不修改。') },
          h('input', {
            id: 'cwkb-asr-meeting-token',
            className: 'cwkb-input',
            type: 'password',
            value: asrMeetingTokenInput,
            disabled: !writable,
            autoComplete: 'new-password',
            placeholder: asrMeetingTokenSet ? tx('settings.field.asrMeetingTokenSetPlaceholder', '已配置（留空不修改）') : tx('settings.field.asrMeetingTokenPlaceholder', '输入访问令牌'),
            onChange: event => {
              setAsrMeetingTokenInput(event.target.value)
              setClearAsrMeetingToken(false)
            },
          }),
          h(SettingsSwitch, {
            label: tx('settings.field.clearAsrMeetingToken', '清除已保存的令牌'),
            checked: clearAsrMeetingToken,
            disabled: !writable || !asrMeetingTokenSet,
            onChange: (value) => {
              setClearAsrMeetingToken(value)
              if (value)
                setAsrMeetingTokenInput('')
            },
          }),
        ),
        h(SettingsRow, { id: 'cwkb-asr-meeting-hotwords', label: tx('settings.field.asrMeetingHotwords', '热词'), hint: tx('settings.field.asrMeetingHotwordsHint', '每行一个热词，可跟权重，例如「通义千问 20」。') },
          h('textarea', {
            id: 'cwkb-asr-meeting-hotwords',
            className: 'cwkb-textarea',
            value: draft.asrMeetingHotwords,
            disabled: !writable,
            rows: 3,
            placeholder: '通义千问 20\n阿里云',
            onChange: event => update('asrMeetingHotwords', event.target.value),
          }),
        ),
        h(SettingsRow, { id: 'cwkb-asr-meeting-language', label: tx('settings.field.asrMeetingLanguage', '识别语种'), hint: tx('settings.field.asrMeetingLanguageHint', '按服务支持的语种填写，例如 zh 或 en。') },
          h('input', {
            id: 'cwkb-asr-meeting-language',
            className: 'cwkb-input',
            type: 'text',
            value: draft.asrMeetingLanguage,
            disabled: !writable,
            placeholder: SETTINGS_DEFAULTS.asrMeetingLanguage,
            onChange: event => update('asrMeetingLanguage', event.target.value),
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
        // The tool switches are four identical rows with nothing to distinguish
        // them; in a grid they read as one group of switches instead of a wall.
        h('div', { className: 'cwkb-switch-grid' },
          TOOL_FIELDS.map(tool => h('div', { key: tool.path, id: `cwkb-${tool.path}` },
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
