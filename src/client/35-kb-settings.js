/**
 * The knowledge base settings panel.
 *
 * The panel is a surface of its own: it is opened from the knowledge base
 * card and from the panel header, and it has nothing to do with the upload
 * dialog. A parsing option changed here applies to every document that is
 * parsed from now on, which is exactly why it must not live next to the
 * "upload this file" buttons, where it would read as a per-upload choice.
 *
 * The panel speaks the plugin's own names — camelCase, the names written in
 * `dist/kb-settings.js` — and knows nothing about the service's sections.
 * The host half turns the draft into the update, so the two spellings never
 * meet in one body.
 */

/**
 * The panel's own layout.
 *
 * Buttons, fields, badges and notices come from the design system; this sheet
 * only arranges them into grouped forms and supplies the two controls that
 * exist nowhere else — the switch and the parser routing rule.
 */
const KB_SETTINGS_CSS = `
.cwkb-kbset {
  display: flex;
  flex-direction: column;
  gap: var(--cwkb-s-3);
  min-width: 0;
  color: var(--cwkb-text);
  font-family: var(--cwkb-font);
  font-size: var(--cwkb-fs-ui);
  line-height: var(--cwkb-lh-ui);
}

/* The name of the knowledge base the panel configures. It is a fact, not a
   heading: the dialog title already says what the panel is. */
.cwkb-kbset-head {
  display: flex;
  align-items: center;
  gap: var(--cwkb-s-2);
  flex-wrap: wrap;
  padding-bottom: var(--cwkb-s-1);
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-meta);
}
.cwkb-kbset-head strong { color: var(--cwkb-text); font-weight: var(--cwkb-fw-semibold); }

/* A group is a card with a quiet head and a form under it. */
.cwkb-kbset-group {
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-card);
  background: var(--cwkb-surface);
  overflow: hidden;
}
.cwkb-kbset-group-head {
  padding: var(--cwkb-s-3) var(--cwkb-s-4);
  border-bottom: 1px solid var(--cwkb-hairline);
  background: var(--cwkb-inset);
}
.cwkb-kbset-group-title {
  margin: 0;
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-section);
  font-weight: var(--cwkb-fw-semibold);
  line-height: var(--cwkb-lh-title);
}
.cwkb-kbset-group-desc {
  margin: 2px 0 0;
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
  line-height: var(--cwkb-lh-ui);
}
.cwkb-kbset-group-body {
  display: flex;
  flex-direction: column;
  padding: 0 var(--cwkb-s-4);
}
/* The facts of a binding span the whole body: they have no label of their
   own, so the label column would only narrow them. */
.cwkb-kbset-group-body-wide { padding-bottom: var(--cwkb-s-3); }

/* A form row: the label is a fixed column so a form of eight rows reads as
   one table rather than as eight differently indented pairs. */
.cwkb-kbset-row {
  display: grid;
  grid-template-columns: 148px minmax(0, 1fr);
  gap: var(--cwkb-s-3);
  align-items: start;
  padding: var(--cwkb-s-3) 0;
  border-bottom: 1px solid var(--cwkb-hairline);
}
.cwkb-kbset-row:last-child { border-bottom: 0; }
/* A switch row carries the label on the left and the switch on the right, so
   the eye reads the four pipeline switches as one column. */
.cwkb-kbset-row[data-kind="switch"] { grid-template-columns: minmax(0, 1fr) auto; }
.cwkb-kbset-label {
  padding-top: 6px;
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-ui);
  line-height: var(--cwkb-lh-ui);
}
.cwkb-kbset-row[data-kind="switch"] .cwkb-kbset-label { padding-top: 0; }
.cwkb-kbset-hint {
  margin: 2px 0 0;
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
  line-height: var(--cwkb-lh-ui);
}
.cwkb-kbset-control {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.cwkb-kbset-control > .cwkb-input,
.cwkb-kbset-control > .cwkb-select { width: 100%; }

/* The advanced-knobs disclosure. It is a row of the same grid as the fields
   above it, so the toggle sits under the last visible field instead of
   floating between the groups. */
.cwkb-kbset-adv {
  padding: var(--cwkb-s-3) 0;
  border-top: 1px solid var(--cwkb-hairline);
}
.cwkb-kbset-adv-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  margin-left: -8px;
  border: 0;
  border-radius: var(--cwkb-r-btn);
  background: transparent;
  color: var(--cwkb-text-2);
  font: inherit;
  font-size: var(--cwkb-fs-meta);
  cursor: pointer;
}
.cwkb-kbset-adv-toggle:hover { background: var(--cwkb-inset); color: var(--cwkb-text); }
.cwkb-kbset-adv-count {
  padding: 0 6px;
  border-radius: 999px;
  background: var(--cwkb-inset);
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
  line-height: 18px;
}
.cwkb-kbset-adv-body {
  display: flex;
  flex-direction: column;
  padding-top: var(--cwkb-s-2);
}
.cwkb-kbset-adv-body > .cwkb-kbset-hint { margin-bottom: var(--cwkb-s-2); }

/* The switch. It is the plugin's own primitive, drawn on the host tokens, and
   it is only here because the settings page's switch belongs to that page. */
.cwkb-kbset-switch {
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
.cwkb-kbset-switch::after {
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
.cwkb-kbset-switch:checked { background: var(--cwkb-accent); }
.cwkb-kbset-switch:checked::after { transform: translateX(16px); background: var(--cwkb-on-accent); }
.cwkb-kbset-switch:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--cwkb-accent)); outline-offset: 2px; }
.cwkb-kbset-switch:disabled { opacity: .55; cursor: not-allowed; }

/* A list of short values, such as the separators. Each value is a row of its
   own so a long separator cannot push the remove button out of the field. */
.cwkb-kbset-list { display: flex; flex-direction: column; gap: 6px; }
.cwkb-kbset-list-row { display: flex; align-items: center; gap: 6px; }
.cwkb-kbset-list-row .cwkb-input { flex: 1 1 auto; min-width: 0; }

/* One parser routing rule: the file types it covers and the engine that
   parses them. */
.cwkb-kbset-rule {
  display: flex;
  flex-direction: column;
  gap: var(--cwkb-s-2);
  padding: var(--cwkb-s-3);
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-control);
  background: var(--cwkb-well);
}
.cwkb-kbset-rule-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
  gap: var(--cwkb-s-2);
  align-items: end;
}
.cwkb-kbset-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}
.cwkb-kbset-check input { accent-color: var(--cwkb-accent); }

/* The facts of a binding: what it is, not what it will be. */
.cwkb-kbset-subhead {
  margin: var(--cwkb-s-3) 0 0;
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-tag);
  font-weight: var(--cwkb-fw-semibold);
  letter-spacing: .06em;
  line-height: 1.3;
  text-transform: uppercase;
}
.cwkb-kbset-facts {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: var(--cwkb-s-3) var(--cwkb-s-5);
  margin: 0;
  padding: var(--cwkb-s-3) 0;
}
.cwkb-kbset-facts dt { color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); line-height: var(--cwkb-lh-ui); }
.cwkb-kbset-facts dd { margin: 2px 0 0; color: var(--cwkb-text); font-size: var(--cwkb-fs-ui); line-height: var(--cwkb-lh-ui); overflow-wrap: anywhere; }

/* A value that cannot be changed any more. The badge says so, and the line
   under it says why, so nobody goes looking for a switch that is not there. */
.cwkb-kbset-locked {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}
.cwkb-kbset-locked-head {
  display: flex;
  align-items: center;
  gap: var(--cwkb-s-2);
  flex-wrap: wrap;
}
.cwkb-kbset-locked-value { color: var(--cwkb-text); font-size: var(--cwkb-fs-ui); }
.cwkb-kbset-locked-note { margin: 0; color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); }

.cwkb-kbset-foot {
  display: flex;
  align-items: center;
  gap: var(--cwkb-s-2);
  flex-wrap: wrap;
}
.cwkb-kbset-foot-note { color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); }

@media (max-width: 640px) {
  .cwkb-kbset-row { grid-template-columns: minmax(0, 1fr); gap: 6px; }
  .cwkb-kbset-row[data-kind="switch"] { grid-template-columns: minmax(0, 1fr) auto; }
  .cwkb-kbset-label { padding-top: 0; }
  .cwkb-kbset-rule-grid { grid-template-columns: minmax(0, 1fr); }
}
`

/** The parser engines the service knows by name. */
const KB_PARSER_ENGINE_NAMES = ['markitdown', 'anydoc', 'docreader']

/**
 * Inject the panel's styles once, tagged for the plugin's own teardown.
 */
function installKbSettingsStyles() {
    if (typeof document === 'undefined')
        return
    installDesignStyles()
    const tagId = `${NS}/kb-settings.css`
    if (document.querySelector(`style[data-plugin-css="${tagId}"]`))
        return
    const tag = document.createElement('style')
    tag.dataset.plugin = NS
    tag.dataset.pluginCss = tagId
    tag.textContent = KB_SETTINGS_CSS
    document.head.appendChild(tag)
}

/**
 * Whether one field of the draft differs from the baseline.
 *
 * The panel uses it to tell the user what a save will write and to keep the
 * save button disabled when there is nothing to write. The host half makes
 * the same comparison against the service's own copy, so the two agree.
 * @param {object} field - the field of the contract.
 * @param {object} draft - the draft the user edited.
 * @param {object} baseline - the draft as it was read.
 * @returns {boolean} whether the field changed.
 */
function kbSettingChanged(field, draft, baseline) {
    if (field.readOnly === true)
        return false
    if (field.dependsOn !== '' && draft?.[field.dependsOn] !== true)
        return false
    const next = draft?.[field.key]
    const previous = baseline?.[field.key]
    if (Array.isArray(next) || Array.isArray(previous)) {
        const left = Array.isArray(next) ? next : []
        const right = Array.isArray(previous) ? previous : []
        if (left.length !== right.length)
            return true
        return left.some((item, index) => JSON.stringify(item) !== JSON.stringify(right[index]))
    }
    return next !== previous
}

/**
 * The label of a stored value, in the plugin's own words.
 * @param {object} field - the field of the contract.
 * @param {string} value - the stored value.
 * @param {Function} t - the locale function.
 * @returns {string} the label.
 */
function kbSettingValueLabel(field, value, t) {
    if (field.valuePrefix === '')
        return value
    return t(`${field.valuePrefix}.${value}`)
}

/**
 * Show a separator as the characters a person can type.
 *
 * The separators the service stores are control characters — two line breaks,
 * a tab — and a single-line field cannot show them: the browser drops them
 * and the field reads as empty. They are written out as the two characters a
 * backslash and an n instead, and read back the same way.
 * @param {string} value - the stored separator.
 * @returns {string} the text of the field.
 */
function separatorToText(value) {
    let out = ''
    for (const char of String(value ?? '')) {
        if (char === '\\')
            out += '\\\\'
        else if (char === '\n')
            out += '\\n'
        else if (char === '\r')
            out += '\\r'
        else if (char === '\t')
            out += '\\t'
        else
            out += char
    }
    return out
}

/**
 * Read a separator back from the text of a field.
 * @param {string} text - the text of the field.
 * @returns {string} the separator to store.
 */
function textToSeparator(text) {
    const source = String(text ?? '')
    let out = ''
    for (let index = 0; index < source.length; index += 1) {
        const char = source[index]
        if (char !== '\\' || index + 1 >= source.length) {
            out += char
            continue
        }
        const next = source[index + 1]
        if (next === 'n') {
            out += '\n'
            index += 1
        }
        else if (next === 'r') {
            out += '\r'
            index += 1
        }
        else if (next === 't') {
            out += '\t'
            index += 1
        }
        else if (next === '\\') {
            out += '\\'
            index += 1
        }
        else {
            out += char
        }
    }
    return out
}

/**
 * The label of a knowledge base type.
 * @param {string} type - the type as the service names it.
 * @param {Function} t - the locale function.
 * @returns {string} the label.
 */
function kbTypeLabel(type, t) {
    const key = `kbSettings.type.${type}`
    try {
        const label = t(key)
        if (typeof label === 'string' && label !== '' && label !== key)
            return label
    }
    catch {
        // A missing translation must not break the panel.
    }
    return type
}

/**
 * The settings of one knowledge base, grouped the way a person reads them.
 *
 * The panel loads the settings, the models and the two lists of bindings when
 * it opens, keeps a draft while the user edits, and hands the draft to the
 * host when the user saves. The host decides what the update carries.
 * @param {object} props - the dialog's own props.
 * @returns {object} the rendered dialog.
 */
function KnowledgeBaseSettingsDialog(props) {
    const { base, onClose, onDone, onError, t } = props
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState('')
    const [draft, setDraft] = useState(null)
    const [baseline, setBaseline] = useState(null)
    const [facts, setFacts] = useState(null)
    const [models, setModels] = useState([])
    const [modelsError, setModelsError] = useState('')
    const [vectorStores, setVectorStores] = useState([])
    const [storageBackends, setStorageBackends] = useState([])
    const [storesError, setStoresError] = useState('')
    const [busy, setBusy] = useState(false)

    installKbSettingsStyles()

    // The settings are the panel's reason to exist, so their failure is the
    // one failure the panel reports on its own. The lists beside them are
    // helpful: a knowledge base without a model list can still be read.
    useEffect(() => {
        let alive = true
        setLoading(true)
        bridgeRead('knowledge-base-settings', { knowledgeBaseId: base.id })
            .then(value => {
                if (!alive)
                    return
                const view = value?.base ?? {}
                setDraft(view.draft ?? {})
                setBaseline(view.draft ?? {})
                setFacts(view)
                setLoadError('')
            })
            .catch(failure => {
                if (alive)
                    setLoadError(failure?.message ?? String(failure))
            })
            .finally(() => {
                if (alive)
                    setLoading(false)
            })
        bridgeRead('models', {})
            .then(value => {
                if (alive)
                    setModels(Array.isArray(value?.models) ? value.models : [])
            })
            .catch(failure => {
                if (alive)
                    setModelsError(failure?.message ?? String(failure))
            })
        bridgeRead('vector-stores', {})
            .then(value => {
                if (alive)
                    setVectorStores(Array.isArray(value?.vectorStores) ? value.vectorStores : [])
            })
            .catch(failure => {
                if (alive)
                    setStoresError(failure?.message ?? String(failure))
            })
        bridgeRead('storage-backends', {})
            .then(value => {
                if (alive)
                    setStorageBackends(Array.isArray(value?.storageBackends) ? value.storageBackends : [])
            })
            .catch(failure => {
                if (alive)
                    setStoresError(failure?.message ?? String(failure))
            })
        return () => {
            alive = false
        }
    }, [base.id])

    /** Change one field of the draft. */
    const update = (key, value) => {
        setDraft(previous => ({ ...(previous ?? {}), [key]: value }))
    }

    /** The fields of one group, in the order the contract declares them. */
    const fieldsOf = group => KB_SETTING_UI_SCHEMA.fields.filter(field => field.group === group)

    // The advanced chunking knobs start collapsed: the service's defaults are
    // tuned, and a number the user cannot judge is a number that gets set to
    // the wrong thing. The disclosure carries the changed count so a save is
    // never hidden behind a closed section.
    const [advancedOpen, setAdvancedOpen] = useState(false)
    const advancedFields = KB_SETTING_UI_SCHEMA.fields.filter(field => field.advanced === true)
    const advancedChangedCount = advancedFields
        .filter(field => kbSettingChanged(field, draft, baseline)).length

    /** How many fields the user changed. */
    const changedCount = KB_SETTING_UI_SCHEMA.fields
        .filter(field => kbSettingChanged(field, draft, baseline)).length

    /** The value of the bound storage backend, as a name. */
    const storageBackendName = () => {
        const id = facts?.storageBackend?.id ?? ''
        if (id === '')
            return ''
        const found = storageBackends.find(backend => backend.id === id)
        return found?.name ?? id
    }

    /** The value of the bound vector store, as a name. */
    const vectorStoreName = () => {
        const name = facts?.vectorStore?.name ?? ''
        if (name !== '')
            return name
        const id = facts?.vectorStore?.id ?? ''
        if (id === '')
            return t('kbSettings.advanced.defaultVectorStore')
        const found = vectorStores.find(store => store.id === id)
        return found?.name ?? id
    }

    /**
     * Save the draft.
     *
     * The host decides what the update carries: it reads the service's own
     * copy first and sends only what the user changed, so the settings the
     * user did not touch stay as they were.
     */
    const save = () => {
        if (busy || draft === null)
            return
        setBusy(true)
        onError?.('')
        bridgeRead('knowledge-base-settings-save', { knowledgeBaseId: base.id, draft })
            .then(value => {
                setBusy(false)
                const view = value?.base ?? {}
                setDraft(view.draft ?? {})
                setBaseline(view.draft ?? {})
                setFacts(view)
                onDone?.(t('kbSettings.saved'))
            })
            .catch(failure => {
                setBusy(false)
                onError?.(t('kbSettings.saveFailed', { reason: failure?.message ?? String(failure) }))
            })
    }

    /** Put the draft back to the values the service holds. */
    const reset = () => {
        setDraft(baseline ?? {})
    }

    /**
     * One field of the panel.
     * @param {object} field - the field of the contract.
     * @returns {object} the rendered field.
     */
    const renderField = field => {
        const value = draft?.[field.key]
        const disabled = field.dependsOn !== '' && draft?.[field.dependsOn] !== true
        const label = h('div', { className: 'cwkb-kbset-label' },
            h('span', null, t(field.labelKey)),
            field.hintKey === ''
                ? null
                : h('p', { className: 'cwkb-kbset-hint' }, t(field.hintKey)),
        )
        if (field.type === 'bool') {
            return h('div', { key: field.key, className: 'cwkb-kbset-row', 'data-kind': 'switch' },
                label,
                h('input', {
                    type: 'checkbox',
                    className: 'cwkb-kbset-switch',
                    checked: value === true,
                    disabled,
                    'aria-label': t(field.labelKey),
                    onChange: event => update(field.key, event.target.checked),
                }),
            )
        }
        if (field.type === 'enum') {
            // The service leaves the strategy and the granularity empty to mean
            // its own default, so an empty value shows as that default and is
            // only written when the user picks something else.
            const shown = value === ''
                ? (field.key === 'strategy' ? 'legacy' : 'standard')
                : String(value)
            return h('div', { key: field.key, className: 'cwkb-kbset-row' },
                label,
                h('div', { className: 'cwkb-kbset-control' },
                    h('select', {
                        className: 'cwkb-select',
                        value: shown,
                        disabled,
                        'aria-label': t(field.labelKey),
                        onChange: event => update(field.key, event.target.value),
                    }, field.values.map(option => h('option', { key: option, value: option },
                        kbSettingValueLabel(field, option, t)))),
                ),
            )
        }
        if (field.type === 'number') {
            return h('div', { key: field.key, className: 'cwkb-kbset-row' },
                label,
                h('div', { className: 'cwkb-kbset-control' },
                    h('input', {
                        className: 'cwkb-input',
                        type: 'number',
                        min: field.min > 0 ? field.min : undefined,
                        max: field.max > 0 ? field.max : undefined,
                        value: Number.isFinite(Number(value)) ? String(value) : '',
                        disabled,
                        'aria-label': t(field.labelKey),
                        onChange: event => update(field.key, Number(event.target.value)),
                    }),
                ),
            )
        }
        if (field.type === 'model') {
            const role = field.role === 'embedding' ? 'embedding' : 'chat'
            const options = modelsOfKind(models, role === 'embedding'
                ? EMBEDDING_MODEL_TYPES
                : SUMMARY_MODEL_TYPES)
            const empty = field.key === 'embeddingModelId'
                ? (options.length === 0 ? t('kb.noEmbeddingModel') : null)
                : (field.key === 'summaryModelId' ? t('kbSettings.model.none') : t('kbSettings.model.inherit'))
            return h('div', { key: field.key, className: 'cwkb-kbset-row' },
                label,
                h('div', { className: 'cwkb-kbset-control' },
                    h('select', {
                        className: 'cwkb-select',
                        value: String(value ?? ''),
                        disabled,
                        'aria-label': t(field.labelKey),
                        onChange: event => update(field.key, event.target.value),
                    },
                    empty === null ? null : h('option', { value: '' }, empty),
                    options.map(model => h('option', { key: model.id, value: model.id },
                        model.displayName || model.name)),
                    ),
                ),
            )
        }
        if (field.type === 'strings') {
            const list = Array.isArray(value) ? value : []
            const write = (index, next) => {
                const copy = [...list]
                copy[index] = next
                update(field.key, copy)
            }
            return h('div', { key: field.key, className: 'cwkb-kbset-row' },
                label,
                h('div', { className: 'cwkb-kbset-control' },
                    h('div', { className: 'cwkb-kbset-list' },
                        list.map((item, index) => h('div', { key: index, className: 'cwkb-kbset-list-row' },
                            h('input', {
                                className: 'cwkb-input',
                                type: 'text',
                                value: separatorToText(item),
                                placeholder: t('kbSettings.separator.placeholder'),
                                'aria-label': t(field.labelKey),
                                onChange: event => write(index, textToSeparator(event.target.value)),
                            }),
                            h('button', {
                                type: 'button',
                                className: 'cwkb-panel-button cwkb-panel-button-icon',
                                title: t('kbSettings.separator.remove'),
                                'aria-label': t('kbSettings.separator.remove'),
                                onClick: () => update(field.key, list.filter((unused, position) => position !== index)),
                            }, h(Icon, { name: 'close', size: 14 })),
                        )),
                    ),
                    h('button', {
                        type: 'button',
                        className: 'cwkb-panel-button',
                        onClick: () => update(field.key, [...list, '']),
                    }, h(Icon, { name: 'plus', size: 14 }), t('kbSettings.separator.add')),
                ),
            )
        }
        if (field.type === 'parserRules') {
            const rules = Array.isArray(value) ? value : []
            const write = (index, next) => {
                const copy = rules.map(rule => ({ ...rule }))
                copy[index] = { ...copy[index], ...next }
                update(field.key, copy)
            }
            const coversExcel = rule => rule.fileTypes.some(type => ['xlsx', 'xls', 'et'].includes(String(type).toLowerCase()))
            return h('div', { key: field.key, className: 'cwkb-kbset-row' },
                label,
                h('div', { className: 'cwkb-kbset-control' },
                    rules.length === 0
                        ? h('p', { className: 'cwkb-kbset-hint' }, t('kbSettings.parser.empty'))
                        : null,
                    rules.map((rule, index) => h('div', { key: index, className: 'cwkb-kbset-rule' },
                        h('div', { className: 'cwkb-kbset-rule-grid' },
                            h('label', { className: 'cwkb-field' },
                                h('span', { className: 'cwkb-field-label' }, t('kbSettings.parser.fileTypes')),
                                h('input', {
                                    className: 'cwkb-input',
                                    type: 'text',
                                    value: rule.fileTypes.join(', '),
                                    placeholder: 'pdf, docx',
                                    onChange: event => write(index, {
                                        fileTypes: event.target.value.split(',').map(part => part.trim()).filter(part => part !== ''),
                                    }),
                                }),
                            ),
                            h('label', { className: 'cwkb-field' },
                                h('span', { className: 'cwkb-field-label' }, t('kbSettings.parser.engine')),
                                h('input', {
                                    className: 'cwkb-input',
                                    type: 'text',
                                    list: 'cwkb-kbset-parser-engines',
                                    value: rule.engine,
                                    placeholder: t('kbSettings.parser.engineDefault'),
                                    onChange: event => write(index, { engine: event.target.value.trim() }),
                                }),
                            ),
                            h('button', {
                                type: 'button',
                                className: 'cwkb-panel-button cwkb-panel-button-icon',
                                title: t('kbSettings.parser.remove'),
                                'aria-label': t('kbSettings.parser.remove'),
                                onClick: () => update(field.key, rules.filter((unused, position) => position !== index)),
                            }, h(Icon, { name: 'close', size: 14 })),
                        ),
                        coversExcel(rule)
                            ? h('label', { className: 'cwkb-kbset-check' },
                                h('input', {
                                    type: 'checkbox',
                                    checked: rule.xlsxFirstRowAsHeader === true,
                                    onChange: event => write(index, { xlsxFirstRowAsHeader: event.target.checked }),
                                }),
                                h('span', null, t('kbSettings.parser.xlsxHeader')),
                            )
                            : null,
                    )),
                    h('datalist', { id: 'cwkb-kbset-parser-engines' },
                        KB_PARSER_ENGINE_NAMES.map(name => h('option', { key: name, value: name })),
                    ),
                    h('button', {
                        type: 'button',
                        className: 'cwkb-panel-button',
                        onClick: () => update(field.key, [...rules, { fileTypes: [], engine: '', xlsxFirstRowAsHeader: null }]),
                    }, h(Icon, { name: 'plus', size: 14 }), t('kbSettings.parser.add')),
                ),
            )
        }
        if (field.type === 'storageBackend') {
            const bound = (facts?.storageBackend?.id ?? '') !== ''
            const name = storageBackendName()
            return h('div', { key: field.key, className: 'cwkb-kbset-row' },
                label,
                h('div', { className: 'cwkb-kbset-control' },
                    bound
                        ? h('div', { className: 'cwkb-kbset-locked' },
                            h('div', { className: 'cwkb-kbset-locked-head' },
                                h('span', { className: 'cwkb-kbset-locked-value' }, name),
                                h('span', { className: 'cwkb-badge', 'data-tone': 'muted' }, t('kbSettings.readonly')),
                            ),
                            h('p', { className: 'cwkb-kbset-locked-note' }, t('kbSettings.readonlyReason')),
                        )
                        : h('select', {
                            className: 'cwkb-select',
                            value: String(value ?? ''),
                            'aria-label': t(field.labelKey),
                            onChange: event => update(field.key, event.target.value),
                        },
                        h('option', { value: '' }, t('kbSettings.advanced.unbound')),
                        storageBackends.map(backend => h('option', { key: backend.id, value: backend.id },
                            backend.provider === '' ? backend.name : `${backend.name}（${backend.provider}）`)),
                        ),
                ),
            )
        }
        if (field.type === 'vectorStore') {
            // A knowledge base with no vector store of its own reads the one the
            // workspace provides, so the note has to say which of the two it is.
            const bound = (facts?.vectorStore?.id ?? '') !== '' || (facts?.vectorStore?.name ?? '') !== ''
            return h('div', { key: field.key, className: 'cwkb-kbset-row' },
                label,
                h('div', { className: 'cwkb-kbset-control' },
                    h('div', { className: 'cwkb-kbset-locked' },
                        h('div', { className: 'cwkb-kbset-locked-head' },
                            h('span', { className: 'cwkb-kbset-locked-value' }, vectorStoreName()),
                            h('span', { className: 'cwkb-badge', 'data-tone': 'muted' }, t('kbSettings.readonly')),
                        ),
                        h('p', { className: 'cwkb-kbset-locked-note' },
                            bound ? t('kbSettings.readonlyReason') : t('kbSettings.vectorStoreDefaultReason')),
                    ),
                ),
            )
        }
        return null
    }

    /**
     * The read-only facts of the two bindings.
     * @returns {object} the rendered facts.
     */
    const renderAdvanced = () => {
        const store = facts?.vectorStore ?? {}
        const backendId = facts?.storageBackend?.id ?? ''
        const backend = storageBackends.find(candidate => candidate.id === backendId)
        const sourceLabel = value => {
            if (value === 'env')
                return t('kbSettings.advanced.envStore')
            if (value === 'user')
                return t('kbSettings.advanced.userStore')
            if (value === 'shared')
                return t('kbSettings.advanced.sharedStore')
            return value === '' ? '—' : value
        }
        return h(React.Fragment, null,
            h('p', { className: 'cwkb-kbset-subhead' }, t('kbSettings.advanced.vectorStore')),
            h('dl', { className: 'cwkb-kbset-facts' },
                h('div', null,
                    h('dt', null, t('kbSettings.advanced.identifier')),
                    h('dd', null, store.id === '' ? t('kbSettings.advanced.defaultVectorStore') : store.id),
                ),
                h('div', null,
                    h('dt', null, t('kbSettings.advanced.engine')),
                    h('dd', null, store.engineType === '' ? '—' : store.engineType),
                ),
                h('div', null,
                    h('dt', null, t('kbSettings.advanced.source')),
                    h('dd', null, sourceLabel(store.source)),
                ),
                h('div', null,
                    h('dt', null, t('kbSettings.advanced.status')),
                    h('dd', null, store.status === '' ? '—' : store.status),
                ),
            ),
            h('p', { className: 'cwkb-kbset-subhead' }, t('kbSettings.advanced.storageBackend')),
            h('dl', { className: 'cwkb-kbset-facts' },
                h('div', null,
                    h('dt', null, t('kbSettings.advanced.identifier')),
                    h('dd', null, backendId === '' ? t('kbSettings.advanced.unbound') : backendId),
                ),
                h('div', null,
                    h('dt', null, t('kbSettings.advanced.engine')),
                    h('dd', null, backend?.provider ?? '—'),
                ),
                h('div', null,
                    h('dt', null, t('kbSettings.advanced.status')),
                    h('dd', null, backend?.status ?? '—'),
                ),
            ),
        )
    }

    const body = loading
        ? h(Notice, null, t('common.loading'))
        : loadError !== ''
            ? h(Notice, { kind: 'error' }, loadError)
            : h('div', { className: 'cwkb-kbset' },
                h('div', { className: 'cwkb-kbset-head' },
                    h('strong', null, facts?.name ?? base?.name ?? base?.id ?? ''),
                    h('span', null, kbTypeLabel(facts?.type ?? base?.type ?? '', t)),
                ),
                modelsError !== ''
                    ? h(Notice, { kind: 'warning' }, t('kbSettings.modelsUnavailable'))
                    : null,
                storesError !== ''
                    ? h(Notice, { kind: 'warning' }, t('kbSettings.storesUnavailable'))
                    : null,
                KB_SETTING_UI_SCHEMA.groups.map(group => group.key === 'advanced'
                    ? h('section', { key: group.key, className: 'cwkb-kbset-group' },
                        h('div', { className: 'cwkb-kbset-group-head' },
                            h('h4', { className: 'cwkb-kbset-group-title' }, t(group.titleKey)),
                            h('p', { className: 'cwkb-kbset-group-desc' }, t(group.descKey)),
                        ),
                        h('div', { className: 'cwkb-kbset-group-body cwkb-kbset-group-body-wide' },
                            renderAdvanced(),
                        ),
                    )
                    : h('section', { key: group.key, className: 'cwkb-kbset-group' },
                        h('div', { className: 'cwkb-kbset-group-head' },
                            h('h4', { className: 'cwkb-kbset-group-title' }, t(group.titleKey)),
                            h('p', { className: 'cwkb-kbset-group-desc' }, t(group.descKey)),
                        ),
                        h('div', { className: 'cwkb-kbset-group-body' },
                            fieldsOf(group.key).filter(field => field.advanced !== true).map(renderField),
                            // The advanced knobs live behind one disclosure per
                            // group. The hint tells the user the defaults are
                            // fine; the toggle carries the changed count so a
                            // change made here is never invisible.
                            group.key === 'parsing'
                                ? h('div', { className: 'cwkb-kbset-adv' },
                                    h('button', {
                                        type: 'button',
                                        className: 'cwkb-kbset-adv-toggle',
                                        'aria-expanded': advancedOpen,
                                        onClick: () => setAdvancedOpen(previous => !previous),
                                    },
                                    h(Icon, { name: advancedOpen ? 'chevronDown' : 'chevronRight', size: 14 }),
                                    h('span', null, t('kbSettings.advanced.knobs')),
                                    advancedChangedCount > 0
                                        ? h('span', { className: 'cwkb-kbset-adv-count' },
                                            t('kbSettings.changed', { count: advancedChangedCount }))
                                        : null,
                                    ),
                                    advancedOpen
                                        ? h('div', { className: 'cwkb-kbset-adv-body' },
                                            h('p', { className: 'cwkb-kbset-hint' }, t('kbSettings.advanced.knobsHint')),
                                            advancedFields.map(renderField),
                                        )
                                        : null,
                                )
                                : null,
                        ),
                    )),
            )

    return h(PanelModal, {
        title: t('kbSettings.title'),
        onClose,
        t,
        footer: h('div', { className: 'cwkb-kbset-foot' },
            changedCount > 0
                ? h('span', { className: 'cwkb-kbset-foot-note' }, t('kbSettings.changed', { count: changedCount }))
                : null,
            h('span', { className: 'cwkb-panel-spacer' }),
            h('button', {
                type: 'button',
                className: 'cwkb-panel-button',
                disabled: busy || changedCount === 0,
                onClick: reset,
            }, t('kbSettings.reset')),
            h('button', {
                type: 'button',
                className: 'cwkb-panel-button cwkb-panel-button-primary',
                disabled: busy || loading || loadError !== '' || changedCount === 0,
                onClick: save,
            }, busy ? t('kbSettings.saving') : t('kbSettings.save')),
        ),
    }, body)
}
