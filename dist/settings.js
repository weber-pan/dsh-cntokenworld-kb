/**
 * Browser half for dsh-cntokenworld-kb.
 *
 * Renders the plugin's configuration form inside the Plugin Manager. The form
 * is owned by the Harness settings service, so this module only reads the
 * current snapshot and writes back the fields the user actually touched; the
 * API key is write-only and never leaves the host in clear text.
 *
 * Visual language follows the official plugin settings pages: full-width
 * content, bordered cards, 14px section titles, 12px tertiary descriptions.
 * All colors come from --dsw-alias-* tokens so light and dark themes are
 * rendered by the host.
 */

window.__ModuleLoader__.load({
  id: 'dsh-cntokenworld-kb',
  factory: (require) => {
    const React = require('react')
    const h = React.createElement
    const NS = 'dsh-cntokenworld-kb'
    const ROW_KEY = `${NS}#${NS}`
    const CSS = `
.cwkb-page { width: 100%; box-sizing: border-box; margin: 0; padding: 4px 0 8px; color: var(--dsw-alias-label-primary); display: flex; flex-direction: column; gap: 12px; font-size: 13px; }
.cwkb-card { border: 1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 12%, transparent); border-radius: 12px; background: color-mix(in srgb, var(--dsw-alias-label-primary) 0.7%, var(--dsw-alias-bg-base)); overflow: hidden; }
.cwkb-card-head { padding: 14px 16px 10px; border-bottom: 1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent); }
.cwkb-card-title { margin: 0; font-size: 14px; line-height: 20px; font-weight: 600; }
.cwkb-card-desc { margin: 3px 0 0; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.cwkb-form { padding: 4px 16px 12px; }
.cwkb-row { display: grid; grid-template-columns: 132px minmax(0, 1fr); gap: 12px; align-items: start; padding: 11px 0; border-bottom: .5px solid var(--dsw-alias-border-l2); }
.cwkb-row:last-child { border-bottom: 0; }
.cwkb-label { color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 32px; }
.cwkb-control { min-width: 0; }
.cwkb-input, .cwkb-select { width: 100%; height: 32px; box-sizing: border-box; padding: 0 10px; border: .5px solid var(--dsw-alias-border-l1); border-radius: 6px; background: var(--dsw-alias-bg-layer-1, transparent); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; outline: none; }
.cwkb-input:focus, .cwkb-select:focus { border-color: var(--dsw-alias-state-business-primary); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-business-primary) 16%, transparent); }
.cwkb-hint { margin: 5px 0 0; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.cwkb-switch-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 32px; cursor: pointer; }
.cwkb-switch-row span { color: var(--dsw-alias-label-primary); font-size: 13px; }
.cwkb-switch { appearance: none; width: 36px; height: 20px; border-radius: 999px; background: var(--dsw-alias-border-l2, #d9d9d9); position: relative; cursor: pointer; transition: background .15s ease; flex: none; margin: 0; }
.cwkb-switch::after { content: ""; position: absolute; width: 16px; height: 16px; border-radius: 50%; background: #fff; top: 2px; left: 2px; transition: transform .15s ease; box-shadow: 0 1px 2px rgba(0,0,0,.18); }
.cwkb-switch:checked { background: var(--dsw-alias-state-business-primary); }
.cwkb-switch:checked::after { transform: translateX(16px); }
.cwkb-footer { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 2px 0 0; }
.cwkb-btn { height: 32px; padding: 0 14px; border: .5px solid transparent; border-radius: 6px; font: inherit; font-size: 13px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
.cwkb-btn:disabled { cursor: not-allowed; opacity: .55; }
.cwkb-btn-primary { background: var(--dsw-alias-state-business-primary); color: #fff; }
.cwkb-btn-ghost { border-color: var(--dsw-alias-border-l1); background: transparent; color: var(--dsw-alias-label-primary); }
.cwkb-btn-ghost:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.cwkb-message { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; line-height: 18px; }
.cwkb-message[data-kind="ok"] { color: var(--dsw-alias-state-success-primary); }
.cwkb-message[data-kind="err"] { color: var(--dsw-alias-state-error-primary); }
.cwkb-alert { border: .5px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-2); padding: 12px 14px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.cwkb-alert[data-kind="error"] { color: var(--dsw-alias-state-error-primary); }
.cwkb-summary { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.cwkb-chip { display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border-radius: 999px; border: .5px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1, transparent); color: var(--dsw-alias-label-secondary); }
.cwkb-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-label-tertiary); flex: none; }
.cwkb-dot[data-state="ok"] { background: var(--dsw-alias-state-success-primary); }
.cwkb-dot[data-state="warn"] { background: var(--dsw-alias-state-warn-primary); }
.cwkb-kb-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.cwkb-stack { display: flex; flex-direction: column; gap: 12px; width: 100%; }
.cwkb-kb-body { padding: 0 0 12px; }
.cwkb-kb-list { display: flex; flex-direction: column; }
.cwkb-kb-item { border-bottom: .5px solid var(--dsw-alias-border-l2); }
.cwkb-kb-item:last-child { border-bottom: 0; }
.cwkb-kb-item-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; padding: 10px 0; background: transparent; border: 0; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.cwkb-kb-item-head:hover { background: var(--dsw-alias-interactive-bg-hover); }
.cwkb-kb-item-main { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.cwkb-kb-item-name { color: var(--dsw-alias-label-primary); font-size: 13px; display: flex; align-items: center; gap: 8px; }
.cwkb-kb-item-meta { color: var(--dsw-alias-label-tertiary); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cwkb-caret { color: var(--dsw-alias-label-tertiary); font-size: 11px; flex: none; }
.cwkb-doc-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.cwkb-doc-table th { text-align: left; font-weight: 500; color: var(--dsw-alias-label-tertiary); padding: 6px 8px 6px 0; border-bottom: .5px solid var(--dsw-alias-border-l2); white-space: nowrap; }
.cwkb-doc-table td { padding: 7px 8px 7px 0; border-bottom: .5px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary); vertical-align: top; }
.cwkb-doc-table tr:last-child td { border-bottom: 0; }
.cwkb-doc-title { color: var(--dsw-alias-label-primary); word-break: break-all; }
.cwkb-doc-num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
.cwkb-pager { display: flex; align-items: center; gap: 8px; padding-top: 10px; font-size: 12px; color: var(--dsw-alias-label-tertiary); }
@media (max-width: 640px) { .cwkb-row { grid-template-columns: minmax(0, 1fr); gap: 6px; } .cwkb-label { line-height: 20px; } }
`
    if (typeof document !== 'undefined') {
      const tagId = `${NS}/settings.css`
      if (!document.querySelector(`style[data-plugin-css="${tagId}"]`)) {
        const tag = document.createElement('style')
        tag.dataset.plugin = NS
        tag.dataset.pluginCss = tagId
        tag.textContent = CSS
        document.head.appendChild(tag)
      }
    }

    const NUMBER_FIELDS = ['maxResults', 'maxChunkChars', 'requestTimeoutMs', 'chatTimeoutMs']
    const TOOL_FIELDS = [
      { path: 'tools.listKnowledgeBases', label: '列出知识库', hint: 'cntokenworld_kb_list_knowledge_bases' },
      { path: 'tools.search', label: '检索片段', hint: 'cntokenworld_kb_search' },
      { path: 'tools.readDocument', label: '读取原文', hint: 'cntokenworld_kb_read_document' },
      { path: 'tools.ask', label: '带引用问答', hint: 'cntokenworld_kb_ask' },
    ]
    const DEFAULTS = {
      baseUrl: 'http://14.177.68.14/api/v1',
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
    function text(value, fallback) {
      return typeof value === 'string' && value !== '' ? value : fallback
    }
    function toDraft(value) {
      const source = value ?? {}
      const tools = source.tools ?? {}
      const draft = {
        baseUrl: text(source.baseUrl, DEFAULTS.baseUrl),
        apiKey: '',
        tenantId: text(source.tenantId, DEFAULTS.tenantId),
        knowledgeBaseIds: Array.isArray(source.knowledgeBaseIds) ? source.knowledgeBaseIds.join(', ') : DEFAULTS.knowledgeBaseIds,
        agentId: text(source.agentId, DEFAULTS.agentId),
        maxResults: String(source.maxResults ?? DEFAULTS.maxResults),
        maxChunkChars: String(source.maxChunkChars ?? DEFAULTS.maxChunkChars),
        requestTimeoutMs: String(source.requestTimeoutMs ?? DEFAULTS.requestTimeoutMs),
        chatTimeoutMs: String(source.chatTimeoutMs ?? DEFAULTS.chatTimeoutMs),
        resourceUrls: source.resourceUrls === 'public' ? 'public' : DEFAULTS.resourceUrls,
        toolPrefix: text(source.toolPrefix, DEFAULTS.toolPrefix),
      }
      for (const tool of TOOL_FIELDS) {
        draft[tool.path] = tools[tool.path.slice('tools.'.length)] !== false
      }
      return draft
    }
    function splitIds(value) {
      return String(value ?? '')
        .split(',')
        .map(entry => entry.trim())
        .filter(entry => entry !== '')
    }
    function Row(props) {
      return h('div', { className: 'cwkb-row' },
        h('label', { className: 'cwkb-label', htmlFor: props.id }, props.label),
        h('div', { className: 'cwkb-control' },
          props.children,
          props.hint ? h('p', { className: 'cwkb-hint' }, props.hint) : null,
        ),
      )
    }
    function Button(props) {
      return h('button', {
        type: 'button',
        className: `cwkb-btn ${props.variant === 'primary' ? 'cwkb-btn-primary' : 'cwkb-btn-ghost'}`,
        disabled: Boolean(props.disabled),
        onClick: props.onClick,
      }, props.children)
    }
    function Switch(props) {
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
    function SettingsPage(props) {
      const ctx = props.ctx
      const inline = props.form
      const hasInline = Boolean(inline)
      const [bundleForm, setBundleForm] = React.useState(null)
      const [bundleSnapshot, setBundleSnapshot] = React.useState(null)
      const [loadError, setLoadError] = React.useState('')
      const [draft, setDraft] = React.useState(null)
      const [dirty, setDirty] = React.useState([])
      const [apiKeyInput, setApiKeyInput] = React.useState('')
      const [clearApiKey, setClearApiKey] = React.useState(false)
      const [secretSet, setSecretSet] = React.useState(false)
      const [busy, setBusy] = React.useState(false)
      const [message, setMessage] = React.useState(null)
      const dirtyRef = React.useRef(dirty)
      dirtyRef.current = dirty

      // The row page hands the form down directly; the bundle page has to ask
      // the settings client service for the controller of this namespace.
      React.useEffect(() => {
        if (hasInline) return undefined
        let off
        try {
          const forms = ctx?.configForms
          const found = forms?.get?.(NS)
          if (!found) {
            setLoadError('插件配置服务尚未就绪，请刷新插件页面后重试。')
            return undefined
          }
          setBundleForm(found)
          setBundleSnapshot(found.getSnapshot())
          off = found.subscribe(() => setBundleSnapshot(found.getSnapshot()))
        } catch (error) {
          setLoadError(String(error?.message ?? error))
        }
        return () => {
          if (typeof off === 'function') off()
        }
      }, [hasInline, ctx])

      // Track whether a key is stored without ever receiving its value.
      React.useEffect(() => {
        const forms = ctx?.configForms
        if (!forms?.describe) return undefined
        const read = () => {
          try {
            const view = forms.describe().getSnapshot()?.view
            const namespace = view?.namespaces?.find(entry => entry.ns === NS)
            const secret = namespace?.secrets?.find(entry => Array.isArray(entry.path) && entry.path[0] === 'apiKey')
            setSecretSet(secret?.set === true)
          } catch {
            // A missing mirror must not break the form.
          }
        }
        read()
        const off = forms.describe().subscribe?.(read)
        return () => {
          if (typeof off === 'function') off()
        }
      }, [ctx])

      const snapshot = hasInline ? inline.state : bundleSnapshot
      const valueSignature = snapshot?.value ? JSON.stringify(snapshot.value) : ''
      React.useEffect(() => {
        const value = snapshot?.value
        if (!value) return
        setDraft(prev => {
          const next = toDraft(value)
          if (!prev) return next
          for (const key of Object.keys(next)) {
            if (dirtyRef.current.includes(key)) next[key] = prev[key]
          }
          return next
        })
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [valueSignature])

      const update = (key, value) => {
        setDraft(prev => ({ ...(prev ?? {}), [key]: value }))
        setDirty(prev => (prev.includes(key) ? prev : [...prev, key]))
      }
      const validate = () => {
        const errors = []
        const baseUrl = String(draft?.baseUrl ?? '').trim()
        if (baseUrl === '') errors.push('服务地址不能为空')
        else if (!/^https?:\/\/.+/i.test(baseUrl)) errors.push('服务地址必须是以 http:// 或 https:// 开头的绝对地址')
        for (const field of NUMBER_FIELDS) {
          const raw = String(draft?.[field] ?? '').trim()
          if (!/^\d+$/.test(raw) || Number(raw) <= 0) errors.push(`${field} 必须是正整数`)
        }
        if (!/^[a-z][a-z0-9_]*$/.test(String(draft?.toolPrefix ?? '').trim())) {
          errors.push('工具名前缀只能包含小写字母、数字和下划线，且以字母开头')
        }
        if (!TOOL_FIELDS.some(tool => draft?.[tool.path])) errors.push('至少保留一个工具')
        return errors
      }
      const buildOps = () => {
        const ops = []
        for (const key of dirty) {
          if (key === 'apiKey') continue
          const value = draft?.[key]
          if (key === 'knowledgeBaseIds') {
            ops.push({ op: 'set', path: ['knowledgeBaseIds'], value: splitIds(value) })
          } else if (key.startsWith('tools.')) {
            ops.push({ op: 'set', path: ['tools', key.slice('tools.'.length)], value: Boolean(value) })
          } else if (NUMBER_FIELDS.includes(key)) {
            ops.push({ op: 'set', path: [key], value: Number(value) })
          } else {
            ops.push({ op: 'set', path: [key], value: value ?? '' })
          }
        }
        if (clearApiKey) ops.push({ op: 'unset', path: ['apiKey'] })
        else if (apiKeyInput.trim() !== '') ops.push({ op: 'set', path: ['apiKey'], value: apiKeyInput.trim() })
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
          setMessage({ kind: 'ok', text: '没有需要保存的改动' })
          return
        }
        setBusy(true)
        try {
          const ok = hasInline
            ? await inline.mutate(ops, snapshot?.revision)
            : await bundleForm?.mutate(ops, snapshot?.revision)
          if (ok) {
            setMessage({ kind: 'ok', text: '已保存，配置已生效' })
            setDirty([])
            setApiKeyInput('')
            setClearApiKey(false)
          } else {
            setMessage({ kind: 'err', text: '保存失败：配置已被其他窗口改动，请重试' })
          }
        } catch (error) {
          setMessage({ kind: 'err', text: `保存失败：${String(error?.message ?? error)}` })
        } finally {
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

      if (loadError) {
        return h('div', { className: 'cwkb-page' },
          h('div', { className: 'cwkb-alert', 'data-kind': 'error' }, loadError),
        )
      }
      if (!draft) {
        return h('div', { className: 'cwkb-page' },
          h('div', { className: 'cwkb-alert' }, '正在读取插件配置…'),
        )
      }
      const writable = snapshot?.writable !== false
      return h('div', { className: 'cwkb-page' },
        h('section', { className: 'cwkb-card' },
          h('div', { className: 'cwkb-card-head' },
            h('h3', { className: 'cwkb-card-title' }, '连接'),
            h('p', { className: 'cwkb-card-desc' }, 'CntokenWorld 知识库服务地址与凭据。凭据只写入本机配置，不会回显。'),
          ),
          h('div', { className: 'cwkb-form' },
            h(Row, { id: 'cwkb-base-url', label: '服务地址', hint: '服务根地址，插件会自动补全 /api/v1。' },
              h('input', {
                id: 'cwkb-base-url',
                className: 'cwkb-input',
                type: 'text',
                value: draft.baseUrl,
                disabled: !writable,
                placeholder: DEFAULTS.baseUrl,
                onChange: event => update('baseUrl', event.target.value),
              }),
            ),
            h(Row, { id: 'cwkb-api-key', label: 'API Key', hint: secretSet ? '已配置密钥。留空表示不修改，勾选右侧可清除。' : '尚未配置密钥。留空表示不修改。' },
              h('input', {
                id: 'cwkb-api-key',
                className: 'cwkb-input',
                type: 'password',
                value: apiKeyInput,
                disabled: !writable,
                autoComplete: 'new-password',
                placeholder: secretSet ? '已配置（留空不修改）' : '输入 API Key',
                onChange: event => {
                  setApiKeyInput(event.target.value)
                  setClearApiKey(false)
                },
              }),
              h(Switch, {
                label: '清除已保存的密钥',
                checked: clearApiKey,
                disabled: !writable || !secretSet,
                onChange: value => {
                  setClearApiKey(value)
                  if (value) setApiKeyInput('')
                },
              }),
            ),
            h(Row, { id: 'cwkb-tenant', label: '租户 ID', hint: '可选，作为 X-Tenant-ID 发送；留空表示单租户部署。' },
              h('input', {
                id: 'cwkb-tenant',
                className: 'cwkb-input',
                type: 'text',
                value: draft.tenantId,
                disabled: !writable,
                placeholder: DEFAULTS.tenantId,
                onChange: event => update('tenantId', event.target.value),
              }),
            ),
          ),
        ),
        h('section', { className: 'cwkb-card' },
          h('div', { className: 'cwkb-card-head' },
            h('h3', { className: 'cwkb-card-title' }, '检索范围'),
            h('p', { className: 'cwkb-card-desc' }, '限定可检索的知识库与代理；留空表示使用凭据可见的全部知识库。'),
          ),
          h('div', { className: 'cwkb-form' },
            h(Row, { id: 'cwkb-kb-ids', label: '知识库 ID', hint: '多个 ID 用英文逗号分隔，例如 kb-1,kb-2。' },
              h('input', {
                id: 'cwkb-kb-ids',
                className: 'cwkb-input',
                type: 'text',
                value: draft.knowledgeBaseIds,
                disabled: !writable,
                placeholder: DEFAULTS.knowledgeBaseIds,
                onChange: event => update('knowledgeBaseIds', event.target.value),
              }),
            ),
            h(Row, { id: 'cwkb-agent-id', label: 'Agent ID', hint: '可选。填写后 ask 走服务端 agent 流水线，否则走普通 RAG。' },
              h('input', {
                id: 'cwkb-agent-id',
                className: 'cwkb-input',
                type: 'text',
                value: draft.agentId,
                disabled: !writable,
                placeholder: DEFAULTS.agentId,
                onChange: event => update('agentId', event.target.value),
              }),
            ),
          ),
        ),
        h('section', { className: 'cwkb-card' },
          h('div', { className: 'cwkb-card-head' },
            h('h3', { className: 'cwkb-card-title' }, '工具'),
            h('p', { className: 'cwkb-card-desc' }, '按需关闭工具；名称前缀决定模型看到的工具名。'),
          ),
          h('div', { className: 'cwkb-form' },
            h(Row, { id: 'cwkb-tool-prefix', label: '工具名前缀', hint: '例如 cntokenworld_kb，最终工具名为 <前缀>_search。' },
              h('input', {
                id: 'cwkb-tool-prefix',
                className: 'cwkb-input',
                type: 'text',
                value: draft.toolPrefix,
                disabled: !writable,
                onChange: event => update('toolPrefix', event.target.value),
              }),
            ),
            ...TOOL_FIELDS.map(tool => h(Row, { key: tool.path, id: `cwkb-${tool.path}` },
              h(Switch, {
                label: tool.label,
                checked: draft[tool.path],
                disabled: !writable,
                onChange: value => update(tool.path, value),
              }),
              h('p', { className: 'cwkb-hint' }, tool.hint),
            )),
          ),
        ),
        h('section', { className: 'cwkb-card' },
          h('div', { className: 'cwkb-card-head' },
            h('h3', { className: 'cwkb-card-title' }, '高级'),
            h('p', { className: 'cwkb-card-desc' }, '检索条数、片段长度与超时。'),
          ),
          h('div', { className: 'cwkb-form' },
            h(Row, { id: 'cwkb-max-results', label: '检索条数', hint: '单次检索返回的最大片段数。' },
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
            h(Row, { id: 'cwkb-max-chars', label: '片段长度', hint: '每个片段保留的最大字符数。' },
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
            h(Row, { id: 'cwkb-request-timeout', label: '请求超时', hint: '单次 REST 调用超时，单位毫秒。' },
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
            h(Row, { id: 'cwkb-chat-timeout', label: '问答超时', hint: '流式问答超时，单位毫秒。' },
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
            h(Row, { id: 'cwkb-resource-urls', label: '资源链接', hint: 'handle 保留私有句柄，public 请求公开可访问链接。' },
              h('select', {
                id: 'cwkb-resource-urls',
                className: 'cwkb-select',
                value: draft.resourceUrls,
                disabled: !writable,
                onChange: event => update('resourceUrls', event.target.value),
              },
                h('option', { value: 'handle' }, 'handle（私有句柄）'),
                h('option', { value: 'public' }, 'public（公开链接）'),
              ),
            ),
          ),
        ),
        h('div', { className: 'cwkb-footer' },
          h(Button, { variant: 'primary', disabled: busy || !writable, onClick: save }, busy ? '保存中…' : '保存配置'),
          h(Button, { disabled: busy, onClick: reset }, '放弃改动'),
          message ? h('span', { className: 'cwkb-message', 'data-kind': message.kind }, message.text) : null,
        ),
      )
    }
    const BRIDGE_PATH = 'api/dsh-cntokenworld-kb'
    function bridgeUrl(endpoint) {
      return new URL(`${BRIDGE_PATH}/${endpoint}`, document.baseURI).toString()
    }
    /**
     * Ask the host for knowledge base data. The API key never reaches the
     * browser: the host performs the request with the saved credentials.
     */
    async function bridgeRead(endpoint, body) {
      const response = await fetch(bridgeUrl(endpoint), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body ?? {}),
        signal: AbortSignal.timeout(20000),
      })
      const text = await response.text()
      let payload
      try {
        payload = JSON.parse(text)
      }
      catch {
        throw new Error(`宿主桥接返回了非 JSON 响应（HTTP ${response.status}）`)
      }
      if (!response.ok)
        throw new Error(payload?.error ?? `宿主桥接请求失败（HTTP ${response.status}）`)
      if (payload?.ok === false)
        throw new Error(payload?.error ?? '宿主桥接请求失败')
      return payload?.value ?? {}
    }
    function formatSize(bytes) {
      const value = Number(bytes)
      if (!Number.isFinite(value) || value <= 0)
        return '—'
      const units = ['B', 'KB', 'MB', 'GB']
      let size = value
      let unit = 0
      while (size >= 1024 && unit < units.length - 1) {
        size /= 1024
        unit += 1
      }
      return `${size >= 100 || unit === 0 ? Math.round(size) : size.toFixed(1)} ${units[unit]}`
    }
    function formatTime(value) {
      if (typeof value !== 'string' || value === '')
        return '—'
      const parsed = new Date(value)
      if (Number.isNaN(parsed.getTime()))
        return value
      const pad = number => String(number).padStart(2, '0')
      return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())} ${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`
    }
    function statusLabel(status) {
      const map = {
        completed: '已解析',
        parsing: '解析中',
        failed: '失败',
        pending: '待处理',
        enabled: '已启用',
        disabled: '已停用',
      }
      return map[status] ?? status ?? ''
    }
    /**
     * Knowledge base browser for the plugin page. Each knowledge base expands
     * to show the documents it holds, so the user can see what the agent will
     * be able to retrieve before asking it anything.
     */
    function KnowledgePanel(props) {
      const [bases, setBases] = React.useState(null)
      const [error, setError] = React.useState('')
      const [openId, setOpenId] = React.useState(null)
      const [documents, setDocuments] = React.useState({})
      const [loading, setLoading] = React.useState(false)
      const loadBases = React.useCallback(async () => {
        setLoading(true)
        try {
          const value = await bridgeRead('knowledge-bases', {})
          setBases(Array.isArray(value.knowledgeBases) ? value.knowledgeBases : [])
          setError('')
        }
        catch (failure) {
          setError(failure?.message ?? String(failure))
          setBases([])
        }
        finally {
          setLoading(false)
        }
      }, [])
      React.useEffect(() => {
        loadBases()
      }, [loadBases])
      const loadDocuments = React.useCallback(async (knowledgeBaseId, page) => {
        const key = `${knowledgeBaseId}:${page}`
        setDocuments(current => ({ ...current, [key]: { ...current[key], loading: true } }))
        try {
          const value = await bridgeRead('documents', { knowledgeBaseId, page, pageSize: 20 })
          setDocuments(current => ({
            ...current,
            [key]: { loading: false, documents: value.documents ?? [], total: value.total ?? 0, page: value.page ?? page, pageSize: value.pageSize ?? 20 },
          }))
        }
        catch (failure) {
          setDocuments(current => ({ ...current, [key]: { loading: false, error: failure?.message ?? String(failure), documents: [], total: 0, page, pageSize: 20 } }))
        }
      }, [])
      const toggle = (base) => {
        const next = openId === base.id ? null : base.id
        setOpenId(next)
        if (next !== null) {
          const key = `${next}:1`
          if (!documents[key])
            loadDocuments(next, 1)
        }
      }
      const list = bases ?? []
      return h('div', { className: 'cwkb-page' },
        h('div', { className: 'cwkb-card' },
          h('div', { className: 'cwkb-card-head' },
            h('div', { className: 'cwkb-kb-head' },
              h('div', null,
                h('h3', { className: 'cwkb-card-title' }, '知识库'),
                h('p', { className: 'cwkb-card-desc' }, '展开知识库可以查看其中已有的文件。文件列表由宿主用已保存的 API Key 读取，密钥不会下发到浏览器。'),
              ),
              h(Button, { variant: 'ghost', disabled: loading, onClick: loadBases }, loading ? '刷新中…' : '刷新'),
            ),
          ),
          h('div', { className: 'cwkb-form' },
            error
              ? h('div', { className: 'cwkb-alert', 'data-kind': 'error' }, error)
              : null,
            !error && list.length === 0 && !loading
              ? h('div', { className: 'cwkb-alert' }, '当前凭据看不到任何知识库。请检查服务地址与 API Key，或在服务端创建知识库。')
              : null,
            !error && list.length === 0 && loading
              ? h('div', { className: 'cwkb-alert' }, '正在读取知识库…')
              : null,
            h('div', { className: 'cwkb-kb-list' },
              list.map(base => {
                const page = openId === base.id ? 1 : null
                const key = page === null ? null : `${base.id}:${page}`
                const state = key ? documents[key] : null
                return h('div', { className: 'cwkb-kb-item', key: base.id },
                  h('button', {
                    type: 'button',
                    className: 'cwkb-kb-item-head',
                    'aria-expanded': openId === base.id ? 'true' : 'false',
                    onClick: () => toggle(base),
                  },
                    h('span', { className: 'cwkb-kb-item-main' },
                      h('span', { className: 'cwkb-kb-item-name' },
                        base.name || '(未命名知识库)',
                        base.chunkCount > 0 ? h('span', { className: 'cwkb-chip' }, `${base.chunkCount} 个片段`) : null,
                      ),
                      h('span', { className: 'cwkb-kb-item-meta' }, base.id),
                    ),
                    h('span', { className: 'cwkb-caret' }, openId === base.id ? '收起 ▲' : '展开 ▼'),
                  ),
                  openId === base.id
                    ? h('div', { className: 'cwkb-kb-body' },
                      state?.loading && !state?.documents
                        ? h('div', { className: 'cwkb-alert' }, '正在读取文件列表…')
                        : null,
                      state?.error
                        ? h('div', { className: 'cwkb-alert', 'data-kind': 'error' }, state.error)
                        : null,
                      state && !state.error && state.documents
                        ? (state.documents.length === 0
                          ? h('div', { className: 'cwkb-alert' }, '这个知识库里还没有文件。')
                          : h('table', { className: 'cwkb-doc-table' },
                            h('thead', null,
                              h('tr', null,
                                h('th', null, '文件'),
                                h('th', null, '类型'),
                                h('th', { className: 'cwkb-doc-num' }, '大小'),
                                h('th', null, '解析状态'),
                                h('th', null, '更新时间'),
                              ),
                            ),
                            h('tbody', null,
                              state.documents.map(document => h('tr', { key: document.id },
                                h('td', { className: 'cwkb-doc-title' }, document.title || document.fileName || '(未命名)'),
                                h('td', null, (document.fileType || '—').toUpperCase()),
                                h('td', { className: 'cwkb-doc-num' }, formatSize(document.fileSize)),
                                h('td', null, statusLabel(document.parseStatus)),
                                h('td', null, formatTime(document.updatedAt || document.createdAt)),
                              )),
                            ),
                          ))
                        : null,
                      state?.total
                        ? h('div', { className: 'cwkb-pager' },
                          h('span', null, `共 ${state.total} 个文件`),
                          state.page > 1
                            ? h(Button, { variant: 'ghost', onClick: () => loadDocuments(base.id, state.page - 1) }, '上一页')
                            : null,
                          state.page * state.pageSize < state.total
                            ? h(Button, { variant: 'ghost', onClick: () => loadDocuments(base.id, state.page + 1) }, '下一页')
                            : null,
                        )
                        : null,
                    )
                    : null,
                )
              }),
            ),
          ),
        ),
      )
    }
    function Summary(props) {
      const ctx = props.ctx
      const [state, setState] = React.useState(null)
      React.useEffect(() => {
        const forms = ctx?.configForms
        if (!forms?.describe) return undefined
        const read = () => {
          try {
            const view = forms.describe().getSnapshot()?.view
            const namespace = view?.namespaces?.find(entry => entry.ns === NS)
            setState(namespace?.value ?? null)
          } catch {
            setState(null)
          }
        }
        read()
        const off = forms.describe().subscribe?.(read)
        return () => {
          if (typeof off === 'function') off()
        }
      }, [ctx])
      if (!state) return h('span', { className: 'cwkb-summary' }, '尚未配置')
      const ids = Array.isArray(state.knowledgeBaseIds) ? state.knowledgeBaseIds : []
      return h('span', { className: 'cwkb-summary' },
        h('span', { className: 'cwkb-chip' },
          h('span', { className: 'cwkb-dot', 'data-state': 'ok' }),
          state.baseUrl ?? '未设置服务地址',
        ),
        ids.length > 0 ? h('span', { className: 'cwkb-chip' }, `${ids.length} 个知识库`) : null,
      )
    }
    function apply(ctx) {
      ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
        name: 'plugins.row.config',
        key: ROW_KEY,
      }, (props) => (props?.view === 'summary'
        ? h(Summary, { ctx })
        : h('div', { className: 'cwkb-stack' },
          h(SettingsPage, { ...props, ctx }),
          h(KnowledgePanel, { ctx }),
        ))))
      ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
        name: 'plugins.bundle.config',
        key: NS,
      }, (props) => h('div', { className: 'cwkb-stack' },
        h(SettingsPage, { ...props, ctx }),
        h(KnowledgePanel, { ctx }),
      )))
    }
    return { name: NS, inject: ['slots', 'configForms'], apply, SettingsPage, KnowledgePanel }
  },
})
