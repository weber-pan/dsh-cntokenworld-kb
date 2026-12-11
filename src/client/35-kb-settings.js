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
}
`

/** The parser engines the service knows by name. */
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
        return () => {
            alive = false
        }
    }, [base.id])

    /** Change one field of the draft. */
    const update = (key, value) => {
        setDraft(previous => ({ ...(previous ?? {}), [key]: value }))
    }

    /** The fields of one group, in the order the contract declares them.
     *
     * The summary model leads the model group: every other model in the
     * base follows it, so the reader meets the one that decides the rest
     * first instead of last. */
    const fieldsOf = group => {
        const fields = KB_SETTING_UI_SCHEMA.fields.filter(field => field.group === group)
        if (group !== 'models')
            return fields
        const summary = fields.filter(field => field.key === 'summaryModelId')
        const rest = fields.filter(field => field.key !== 'summaryModelId')
        return [...summary, ...rest]
    }

    // The advanced chunking knobs start collapsed: the service's defaults are
    // tuned, and a number the user cannot judge is a number that gets set to
    // the wrong thing. The disclosure carries the changed count so a save is
    // never hidden behind a closed section.
    /** How many fields the user changed. */
    const changedCount = KB_SETTING_UI_SCHEMA.fields
        .filter(field => kbSettingChanged(field, draft, baseline)).length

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
        // Without a summary model the wiki pipeline cannot run, so the four
        // switches that need it go off with the summary model: the panel
        // hides them, and the service must not keep a half-built pipeline
        // alive behind the reader's back.
        const sending = String(draft.summaryModelId ?? '') === ''
            ? Object.fromEntries(Object.entries(draft).map(([key, value]) =>
                [key, WIKI_DEPENDENT_KEYS.has(key) ? false : value]))
            : draft
        setBusy(true)
        onError?.('')
        bridgeRead('knowledge-base-settings-save', { knowledgeBaseId: base.id, draft: sending })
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

    // The four pipeline switches that need a summary model: without one
    // the wiki cannot write, so the panel hides them and the service
    // holds them off. The vector and keyword pipelines do not need a
    // model and stay visible.
    const WIKI_DEPENDENT_KEYS = new Set([
        'wikiEnabled',
        'graphEnabled',
        'autoGenerate',
        'extractionGranularity',
    ])

    /**
     * One field of the panel.
     * @param {object} field - the field of the contract.
     * @returns {object} the rendered field.
     */
    const renderField = field => {
        // The wiki pipeline runs on the summary model: without one it
        // cannot write pages, extract graphs or auto-generate, so the four
        // switches that need it stay out of the panel and the service
        // holds them off. The plain index pipelines stay visible: they
        // do not need a model at all.
        if (WIKI_DEPENDENT_KEYS.has(field.key)
            && String(draft?.summaryModelId ?? '') === '')
            return null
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
        if (field.type === 'model') {
            // A model that follows the summary model has nothing to say
            // while the summary model is unset: the picker would offer an
            // inherit option the base cannot honour, so the row waits until a
            // summary model is picked instead of showing a dead control.
            if (field.key !== 'summaryModelId' && field.key !== 'embeddingModelId'
                && String(draft?.summaryModelId ?? '') === '')
                return null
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
        return null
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
                KB_SETTING_UI_SCHEMA.groups.map(group =>
                    h('section', { key: group.key, className: 'cwkb-kbset-group' },
                        h('div', { className: 'cwkb-kbset-group-head' },
                            h('h4', { className: 'cwkb-kbset-group-title' }, t(group.titleKey)),
                            h('p', { className: 'cwkb-kbset-group-desc' }, t(group.descKey)),
                        ),
                        h('div', { className: 'cwkb-kbset-group-body' },
                            fieldsOf(group.key).map(renderField),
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
