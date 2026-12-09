/**
 * The FAQ panel: the question and answer entries of a FAQ knowledge base.
 *
 * A FAQ knowledge base does not hold documents. It holds entries — a
 * question, the answers to it, the other phrasings that should reach it and
 * the ones that must not — and they live behind the service's own FAQ
 * endpoints. The document list would show the single pseudo record such a
 * base keeps and hide every entry behind it, so the panel has its own
 * surface instead.
 *
 * The panel has three parts:
 *
 *   - the list of the entries, with the filters and the bulk actions;
 *   - the detail of one entry, with the editor that changes it;
 *   - the retrieval, which asks the knowledge base a question and gets the
 *     entries that answer it back. The two knobs that decide what comes
 *     back are the vector threshold and the number of matches, and they are
 *     the panel's own — the general retrieval of the service does not know
 *     about either.
 *
 * The presentation is the plugin's own: the tokens and the primitives of
 * `02-design.js`, the layout of `01-styles.js`, and the `cwkb-` prefix
 * throughout.
 */

/**
 * The stylesheet of the FAQ panel.
 *
 * It only arranges things: the colours, the type scale and the controls
 * themselves come from `02-design.js`, and the panel's own layout comes from
 * `01-styles.js`. What is left is the vocabulary of a FAQ — an entry is a
 * question with answers under it, not a file with a preview — and that is
 * what these rules describe. They use the same tokens as everything else, so
 * a FAQ panel does not look like a different product from the panel next to
 * it.
 */
const FAQ_CSS = `
/* The glyph that stands for an entry in the list. It carries no colour of
   its own: the row's state is already spoken by the badges beside it. */
.cwkb-faq-glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 26px;
  height: 26px;
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-control);
  background: var(--cwkb-inset);
  color: var(--cwkb-text-3);
}
/* A stack of lines: the answers of an entry, the similar questions, the
   questions that must not match. They are prose, so they read as prose. */
.cwkb-faq-lines { display: flex; flex-direction: column; gap: var(--cwkb-s-2); min-width: 0; }
.cwkb-faq-line {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: var(--cwkb-s-2);
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-card);
  background: var(--cwkb-surface);
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-body);
  line-height: var(--cwkb-lh-body);
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.cwkb-faq-line-text { flex: 1 1 auto; min-width: 0; }
.cwkb-faq-line .cwkb-row-more { flex: none; margin-top: -2px; }
/* An answer and a question that must not match are both prose, but they
   are not the same kind of prose: one is served, the other is refused. The
   answer carries a quiet mark on the left, the refused one a dashed edge. */
.cwkb-faq-line-answer { border-left: 2px solid var(--cwkb-accent-line); }
.cwkb-faq-line-negative { color: var(--cwkb-text-2); border-style: dashed; }
/* The editor's list of editable lines: a question on one line, an answer
   on several. */
.cwkb-faq-list { display: flex; flex-direction: column; gap: var(--cwkb-s-2); min-width: 0; }
.cwkb-faq-list-row { display: flex; align-items: flex-start; gap: var(--cwkb-s-2); min-width: 0; }
.cwkb-faq-list-row > .cwkb-input,
.cwkb-faq-list-row > .cwkb-textarea { flex: 1 1 auto; min-width: 0; }
.cwkb-faq-list-row > .cwkb-panel-button { flex: none; }
.cwkb-faq-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: var(--cwkb-s-3); min-width: 0; }
/* The type picker of the create dialog: one card per base type, so the icon
   and the one-line explanation sit with the choice they describe. */
.cwkb-type-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: var(--cwkb-s-2); min-width: 0; }
.cwkb-type-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: var(--cwkb-s-3);
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-card);
  background: var(--cwkb-surface);
  cursor: pointer;
  transition: border-color 120ms ease, background 120ms ease;
}
.cwkb-type-card:hover { border-color: var(--cwkb-text-3); }
.cwkb-type-card.is-active { border-color: var(--cwkb-primary, var(--cwkb-text)); background: var(--cwkb-inset); }
.cwkb-type-card > input { position: absolute; opacity: 0; pointer-events: none; }
.cwkb-type-card-head { display: flex; align-items: center; gap: 6px; color: var(--cwkb-text); font-size: var(--cwkb-fs-ui); font-weight: var(--cwkb-fw-semibold, 600); }
.cwkb-type-card.is-active .cwkb-type-card-head { color: var(--cwkb-primary, var(--cwkb-text)); }
.cwkb-type-card-name { white-space: nowrap; }
.cwkb-type-card-badge {
  padding: 1px 5px;
  border-radius: 999px;
  background: var(--cwkb-accent-soft, rgba(34, 197, 94, .12));
  color: var(--cwkb-primary, var(--cwkb-text-2));
  font-size: 10px;
  font-weight: 600;
  letter-spacing: .3px;
}
.cwkb-type-card-hint { color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); line-height: var(--cwkb-lh-ui); }
.cwkb-faq-checks { display: flex; flex-wrap: wrap; gap: var(--cwkb-s-3) var(--cwkb-s-5); min-width: 0; }
.cwkb-faq-check { display: flex; align-items: center; gap: 6px; min-width: 0; color: var(--cwkb-text); font-size: var(--cwkb-fs-ui); }
.cwkb-faq-check .cwkb-hint { flex: none; }
.cwkb-faq-editor { display: flex; flex-direction: column; gap: var(--cwkb-s-5); min-width: 0; }
.cwkb-faq-editor-actions { display: flex; align-items: center; justify-content: flex-end; gap: var(--cwkb-s-2); }
/* The bulk bar of the FAQ list. The list column is narrow, so the actions
   live in a menu instead of lining up across the whole bar. */
.cwkb-faq-bulk { position: relative; }
.cwkb-faq-bulk-count { flex: none; white-space: nowrap; }
.cwkb-faq-bulk-menu { top: calc(100% + 4px); right: 0; left: auto; }
/* The retrieval of a FAQ base: the two knobs that decide what comes back
   sit under the question, in one row, and they are the only controls
   there. */
.cwkb-faq-search-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--cwkb-s-3) var(--cwkb-s-5);
  flex: none;
  padding: 0 var(--cwkb-s-4) var(--cwkb-s-2);
}
.cwkb-faq-knob { display: flex; align-items: center; gap: var(--cwkb-s-2); min-width: 0; color: var(--cwkb-text-2); }
.cwkb-faq-knob .cwkb-field-label { white-space: nowrap; }
.cwkb-faq-knob .cwkb-hint { white-space: nowrap; }
.cwkb-faq-count { width: 88px; }
/* One hit of the FAQ retrieval: the question that was matched, the answers
   that came with it and the score that decided it. */
.cwkb-faq-match {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: var(--cwkb-s-3);
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-card);
  background: var(--cwkb-surface);
}
/* A badge is a mark, not a band: it keeps its own width in a column. */
.cwkb-faq-match > .cwkb-badge { align-self: flex-start; }
/* The import dialog: the file that was picked and the mode the entries
   come in with. */
.cwkb-faq-import { display: flex; flex-direction: column; gap: var(--cwkb-s-4); min-width: 0; }
.cwkb-faq-import-file {
  display: flex;
  align-items: center;
  gap: var(--cwkb-s-2);
  min-height: 32px;
  padding: 0 8px;
  border-radius: var(--cwkb-r-control);
  background: var(--cwkb-inset);
  color: var(--cwkb-text-2);
}
/* The failures of an import. They are the reason the person is still
   looking at the card, so they are kept verbatim. */
.cwkb-faq-failures { max-height: 180px; }
/* The import card carries more numbers than the upload card, so it is a
   little wider. */
.cwkb-faq-import-card { width: 360px; }
.cwkb-faq-failure {
  display: flex;
  align-items: baseline;
  gap: var(--cwkb-s-2);
  min-width: 0;
  padding: 4px 0;
  border-bottom: 1px solid var(--cwkb-hairline);
  font-size: var(--cwkb-fs-meta);
  line-height: var(--cwkb-lh-ui);
}
.cwkb-faq-failure-index { flex: none; color: var(--cwkb-text-3); font-variant-numeric: tabular-nums; }
.cwkb-faq-failure-question { flex: 1 1 auto; min-width: 0; overflow: hidden; color: var(--cwkb-text-2); text-overflow: ellipsis; white-space: nowrap; }
.cwkb-faq-failure-reason { flex: none; max-width: 45%; overflow: hidden; color: var(--cwkb-error); text-overflow: ellipsis; white-space: nowrap; }

@media (max-width: 1100px) {
  .cwkb-faq-search-controls { padding: 0 var(--cwkb-s-3) var(--cwkb-s-2); }
}
`

/**
 * Install the stylesheet of the FAQ panel.
 *
 * The panel has a stylesheet of its own, so the rules of `01-styles.js` stay
 * the rules of the panel shell and the FAQ vocabulary lives in one place.
 * @returns {void} nothing.
 */
function installFaqStyles() {
  if (typeof document === 'undefined')
    return
  const tagId = `${NS}/faq.css`
  if (document.querySelector(`style[data-plugin-css="${tagId}"]`))
    return
  const tag = document.createElement('style')
  tag.dataset.plugin = NS
  tag.dataset.pluginCss = tagId
  tag.textContent = FAQ_CSS
  document.head.appendChild(tag)
}

/** How many entries a page of the list holds. */
const FAQ_PAGE_SIZE = 20

/** The answer strategies the service understands. */
const FAQ_ANSWER_STRATEGIES = ['all', 'random']

/** The import modes the service understands. */
const FAQ_IMPORT_MODES = ['append', 'replace']

/**
 * How many answers the retrieval may bring back.
 *
 * The count is a choice of a few sizes rather than a free number: the
 * person asking a question wants an answer, not a ranking, and three sizes
 * cover the three ways that is used.
 */
const FAQ_MATCH_COUNTS = [5, 10, 20]

/**
 * The type of a knowledge base and the configuration that belongs to it.
 *
 * A document base holds files; a FAQ base holds question and answer
 * entries. Wiki generation is NOT a type — it is an indexing pipeline
 * (IndexingStrategy.WikiEnabled) that can be toggled independently on
 * any document base, so it lives in the settings panel, not here.
 */
const KB_TYPES = ['document', 'faq']

/** The index modes of a FAQ base: which text is turned into a vector. */
const FAQ_INDEX_MODES = ['question_answer', 'question_only']

/** The question index modes of a FAQ base: how the questions are indexed. */
const FAQ_QUESTION_INDEX_MODES = ['combined', 'separate']

/** The icon that introduces each knowledge base type. */
const KB_TYPE_ICONS = { document: 'fileText', faq: 'message' }

/**
 * The type picker of the create dialog, with the configuration that the
 * chosen type needs.
 *
 * The service clears the configuration of a type that does not belong to
 * the base, so the FAQ configuration is only offered for a FAQ base. The
 * types are offered as cards rather than a dropdown: the choice decides
 * what the whole base is for, and a card carries the icon and the one-line
 * explanation that a bare <option> cannot.
 * @param {object} props - the field's own props.
 * @returns {object} the rendered field.
 */
function KnowledgeBaseTypeField(props) {
    const { type, faqConfig, onTypeChange, onFaqConfigChange, t } = props
    const patch = change => onFaqConfigChange({ ...faqConfig, ...change })
    return h(React.Fragment, null,
        h('div', { className: 'cwkb-field' },
            h('span', { className: 'cwkb-field-label' }, t('kb.type')),
            h('div', { className: 'cwkb-type-cards', role: 'radiogroup', 'aria-label': t('kb.type') },
                KB_TYPES.map(option => h('label', {
                    key: option,
                    className: `cwkb-type-card${type === option ? ' is-active' : ''}`,
                },
                h('input', {
                    type: 'radio',
                    name: 'cwkb-kb-type',
                    value: option,
                    checked: type === option,
                    onChange: () => onTypeChange(option),
                }),
                h('span', { className: 'cwkb-type-card-head' },
                    h(Icon, { name: KB_TYPE_ICONS[option] ?? 'fileText', size: 16 }),
                    h('span', { className: 'cwkb-type-card-name' }, t(`kb.type.${option}`)),
                ),
                h('span', { className: 'cwkb-type-card-hint' }, t(`kb.type.${option}Hint`)),
                )),
            ),
        ),
        type === 'faq'
            ? h('div', { className: 'cwkb-faq-grid' },
                h('label', { className: 'cwkb-field' },
                    h('span', { className: 'cwkb-field-label' }, t('kb.faqIndexMode')),
                    h('select', {
                        className: 'cwkb-select',
                        value: faqConfig.index_mode,
                        onChange: event => patch({ index_mode: event.target.value }),
                    }, FAQ_INDEX_MODES.map(option => h('option', { key: option, value: option }, t(`kb.faqIndexMode.${option}`)))),
                ),
                h('label', { className: 'cwkb-field' },
                    h('span', { className: 'cwkb-field-label' }, t('kb.faqQuestionIndexMode')),
                    h('select', {
                        className: 'cwkb-select',
                        value: faqConfig.question_index_mode,
                        onChange: event => patch({ question_index_mode: event.target.value }),
                    }, FAQ_QUESTION_INDEX_MODES.map(option => h('option', { key: option, value: option }, t(`kb.faqQuestionIndexMode.${option}`)))),
                ),
            )
            : null,
    )
}

/**
 * Build the editable copy of an entry.
 *
 * The editor works on a copy: the entry that was read stays as it was, so
 * leaving the editor throws the changes away instead of leaving half of
 * them behind.
 * @param {object} entry - the entry the service answered with.
 * @returns {object} the draft the editor works on.
 */
function faqEntryDraft(entry) {
    return {
        id: Number(entry?.id ?? 0),
        standardQuestion: String(entry?.standardQuestion ?? ''),
        similarQuestions: [...(entry?.similarQuestions ?? [])],
        negativeQuestions: [...(entry?.negativeQuestions ?? [])],
        answers: [...(entry?.answers ?? [])],
        answerStrategy: entry?.answerStrategy === 'random' ? 'random' : 'all',
        tagId: Number(entry?.tagId ?? 0),
        tagName: String(entry?.tagName ?? ''),
        isEnabled: entry?.isEnabled !== false,
        isRecommended: entry?.isRecommended === true,
    }
}

/**
 * One editable line of a list of texts: the similar questions or the
 * questions that must not reach the entry.
 * @param {object} props - the row's own props.
 * @returns {object} the rendered row.
 */
function FaqTextList(props) {
    const { label, hint, items, onChange, placeholder, addLabel, removeLabel, t } = props
    return h('div', { className: 'cwkb-field' },
        h('span', { className: 'cwkb-field-label' }, label),
        h('div', { className: 'cwkb-faq-list' },
          items.map((item, index) => h('div', { key: index, className: 'cwkb-faq-list-row' },
            h('input', {
              className: 'cwkb-input',
              value: item,
              placeholder,
              'aria-label': `${label} ${index + 1}`,
              onChange: event => {
                const next = items.slice()
                next[index] = event.target.value
                onChange(next)
              },
            }),
            h('button', {
              type: 'button',
              className: 'cwkb-panel-button cwkb-panel-button-icon',
              title: removeLabel,
              'aria-label': removeLabel,
              onClick: () => onChange(items.filter((_, position) => position !== index)),
            }, h(Icon, { name: 'close', size: 14 })),
          )),
          h('button', {
            type: 'button',
            className: 'cwkb-panel-button cwkb-panel-button-ghost',
            onClick: () => onChange([...items, '']),
          }, h(Icon, { name: 'plus', size: 14 }), addLabel),
        ),
        hint ? h('span', { className: 'cwkb-hint' }, hint) : null,
    )
}

/**
 * The editor of one entry.
 *
 * The service replaces the whole entry when it is written, so every field
 * travels with the save — including the ones nobody touched.
 * @param {object} props - the editor's own props.
 * @returns {object} the rendered editor.
 */
function FaqEntryEditor(props) {
    const { draft, tags, onChange, onSave, onCancel, busy, error, t } = props
    const patch = change => onChange({ ...draft, ...change })
    return h('div', { className: 'cwkb-faq-editor' },
        error ? h(Notice, { kind: 'error' }, error) : null,
        h('label', { className: 'cwkb-field' },
            h('span', { className: 'cwkb-field-label' }, t('faq.question')),
            h('textarea', {
                className: 'cwkb-textarea',
                rows: 2,
              value: draft.standardQuestion,
              placeholder: t('faq.questionPlaceholder'),
              onChange: event => patch({ standardQuestion: event.target.value }),
            }),
        ),
        h('div', { className: 'cwkb-field' },
            h('span', { className: 'cwkb-field-label' }, t('faq.answers')),
            h('div', { className: 'cwkb-faq-list' },
              draft.answers.map((answer, index) => h('div', { key: index, className: 'cwkb-faq-list-row' },
                h('textarea', {
                  className: 'cwkb-textarea',
                  rows: 3,
                  value: answer,
                  placeholder: t('faq.answerPlaceholder'),
                  'aria-label': `${t('faq.answers')} ${index + 1}`,
                  onChange: event => {
                    const next = draft.answers.slice()
                    next[index] = event.target.value
                    patch({ answers: next })
                  },
                }),
                h('button', {
                  type: 'button',
                  className: 'cwkb-panel-button cwkb-panel-button-icon',
                  title: t('faq.removeLine'),
                  'aria-label': t('faq.removeLine'),
                  onClick: () => patch({ answers: draft.answers.filter((_, position) => position !== index) }),
                }, h(Icon, { name: 'close', size: 14 })),
              )),
              h('button', {
                type: 'button',
                className: 'cwkb-panel-button cwkb-panel-button-ghost',
                onClick: () => patch({ answers: [...draft.answers, ''] }),
              }, h(Icon, { name: 'plus', size: 14 }), t('faq.addAnswer')),
            ),
        ),
        h(FaqTextList, {
            label: t('faq.similarQuestions'),
            hint: t('faq.similarQuestionsHint'),
            items: draft.similarQuestions,
            placeholder: t('faq.similarPlaceholder'),
            addLabel: t('faq.addSimilar'),
            removeLabel: t('faq.removeLine'),
            onChange: similarQuestions => patch({ similarQuestions }),
            t,
        }),
        h(FaqTextList, {
            label: t('faq.negativeQuestions'),
            hint: t('faq.negativeQuestionsHint'),
            items: draft.negativeQuestions,
            placeholder: t('faq.negativePlaceholder'),
            addLabel: t('faq.addNegative'),
            removeLabel: t('faq.removeLine'),
            onChange: negativeQuestions => patch({ negativeQuestions }),
            t,
        }),
        h('div', { className: 'cwkb-faq-grid' },
            h('label', { className: 'cwkb-field' },
                h('span', { className: 'cwkb-field-label' }, t('faq.answerStrategy')),
                h('select', {
                    className: 'cwkb-select',
                    value: draft.answerStrategy,
                    onChange: event => patch({ answerStrategy: event.target.value }),
                }, FAQ_ANSWER_STRATEGIES.map(strategy => h('option', {
                    key: strategy,
                    value: strategy,
                }, t(`faq.answerStrategy.${strategy}`)))),
                h('span', { className: 'cwkb-hint' }, t('faq.answerStrategyHint')),
            ),
            h('label', { className: 'cwkb-field' },
                h('span', { className: 'cwkb-field-label' }, t('faq.tag')),
                h('select', {
                    className: 'cwkb-select',
                    value: String(draft.tagId ?? 0),
                    onChange: event => {
                        const id = Number(event.target.value)
                        const tag = (tags ?? []).find(candidate => Number(candidate?.seqId ?? 0) === id)
                        patch({ tagId: id, tagName: tag?.name ?? '' })
                    },
                },
                h('option', { value: '0' }, t('faq.noTag')),
                (tags ?? []).map(tag => h('option', {
                    key: tag.id,
                    value: String(tag.seqId ?? 0),
                }, tag.name))),
            ),
        ),
        h('div', { className: 'cwkb-faq-checks' },
            h('label', { className: 'cwkb-faq-check' },
                h('input', {
                    type: 'checkbox',
                    className: 'cwkb-check',
                    checked: draft.isEnabled,
                    onChange: event => patch({ isEnabled: event.target.checked }),
                }),
                h('span', null, t('faq.enabled')),
                h('span', { className: 'cwkb-hint' }, t('faq.enabledHint')),
            ),
            h('label', { className: 'cwkb-faq-check' },
                h('input', {
                    type: 'checkbox',
                    className: 'cwkb-check',
                    checked: draft.isRecommended,
                    onChange: event => patch({ isRecommended: event.target.checked }),
                }),
                h('span', null, t('faq.recommended')),
                h('span', { className: 'cwkb-hint' }, t('faq.recommendedHint')),
            ),
        ),
        h('div', { className: 'cwkb-faq-editor-actions' },
            h('button', {
                type: 'button',
                className: 'cwkb-panel-button',
                disabled: busy,
                onClick: onCancel,
            }, t('common.cancel')),
            h('button', {
                type: 'button',
                className: 'cwkb-panel-button cwkb-panel-button-primary',
                disabled: busy || draft.standardQuestion.trim() === '',
                onClick: onSave,
            }, busy ? t('common.loading') : t('faq.save')),
        ),
    )
}

/**
 * The detail of one entry: what it answers, what it must not answer, and
 * the ways to change it.
 * @param {object} props - the detail's own props.
 * @returns {object} the rendered detail.
 */
function FaqEntryDetail(props) {
    const { entry, onEdit, onDelete, onAddSimilar, onRemoveSimilar, busy, error, t } = props
    const tag = entry?.tagName ?? ''
    const [phrasing, setPhrasing] = useState('')
    /** Add the phrasing that was typed, and let the field go empty again. */
    const addPhrasing = () => {
        if (phrasing.trim() === '')
            return
        onAddSimilar(phrasing)
        setPhrasing('')
    }
    return h('div', { className: 'cwkb-detail-pane' },
        h('div', { className: 'cwkb-detail-scroll' },
            error ? h(Notice, { kind: 'error' }, error) : null,
            h('div', { className: 'cwkb-detail-head' },
                h('div', null,
                    h('h2', { className: 'cwkb-detail-title' }, entry?.standardQuestion || '—'),
                    h('div', { className: 'cwkb-detail-meta' },
                        h('span', { className: 'cwkb-status', 'data-tone': entry?.isEnabled === false ? 'warning' : 'success' },
                            entry?.isEnabled === false ? t('faq.disabled') : t('faq.enabledShort')),
                        entry?.isRecommended === true
                            ? h('span', { className: 'cwkb-badge', 'data-tone': 'info' }, t('faq.recommended'))
                            : null,
                        tag !== '' ? h('span', { className: 'cwkb-badge' }, tag) : null,
                        h('span', null, t('faq.updatedAt', { time: formatTimeShort(entry?.updatedAt) })),
                    ),
                ),
                h('div', { className: 'cwkb-detail-actions' },
                    h('button', {
                        type: 'button',
                        className: 'cwkb-panel-button',
                        disabled: busy,
                        onClick: onEdit,
                    }, h(Icon, { name: 'edit', size: 14 }), t('faq.edit')),
                    h('button', {
                        type: 'button',
                        className: 'cwkb-panel-button cwkb-panel-button-danger-quiet',
                        disabled: busy,
                        onClick: onDelete,
                    }, h(Icon, { name: 'trash', size: 14 }), t('faq.delete')),
                ),
            ),
            h('div', { className: 'cwkb-detail-tab-body' },
                h('div', { className: 'cwkb-section' },
                    h('h3', { className: 'cwkb-section-title' }, t('faq.answers')),
                    (entry?.answers ?? []).length === 0
                        ? h('p', { className: 'cwkb-hint' }, t('faq.noAnswers'))
                        : h('div', { className: 'cwkb-faq-lines' },
                            entry.answers.map((answer, index) => h('div', { key: index, className: 'cwkb-faq-line cwkb-faq-line-answer' }, answer))),
                ),
                h('div', { className: 'cwkb-section' },
                    h('h3', { className: 'cwkb-section-title' }, t('faq.similarQuestions')),
                    (entry?.similarQuestions ?? []).length === 0
                        ? h('p', { className: 'cwkb-hint' }, t('faq.noSimilar'))
                        : h('div', { className: 'cwkb-faq-lines' },
                            entry.similarQuestions.map((question, index) => h('div', { key: index, className: 'cwkb-faq-line' },
                                h('span', { className: 'cwkb-faq-line-text' }, question),
                                h('button', {
                                    type: 'button',
                                    className: 'cwkb-row-more',
                                    title: t('faq.removeSimilar'),
                                    'aria-label': t('faq.removeSimilar'),
                                    disabled: busy,
                                    onClick: () => onRemoveSimilar(index),
                                }, h(Icon, { name: 'close', size: 14 })),
                            ))),
                    // Adding a phrasing is the one write that leaves the rest
                    // of the entry alone: the service appends, it does not
                    // replace. Removing one is a full write, because the
                    // service has no endpoint for it.
                    h('div', { className: 'cwkb-faq-list-row' },
                        h('input', {
                            className: 'cwkb-input',
                            value: phrasing,
                            placeholder: t('faq.similarPlaceholder'),
                            'aria-label': t('faq.addSimilar'),
                            disabled: busy,
                            onChange: event => setPhrasing(event.target.value),
                            onKeyDown: event => {
                                if (event.key === 'Enter')
                                    addPhrasing()
                            },
                        }),
                        h('button', {
                            type: 'button',
                            className: 'cwkb-panel-button cwkb-panel-button-ghost',
                            disabled: busy || phrasing.trim() === '',
                            onClick: addPhrasing,
                        }, h(Icon, { name: 'plus', size: 14 }), t('faq.addSimilar')),
                    ),
                    h('span', { className: 'cwkb-hint' }, t('faq.similarQuestionsHint')),
                ),
                h('div', { className: 'cwkb-section' },
                    h('h3', { className: 'cwkb-section-title' }, t('faq.negativeQuestions')),
                    (entry?.negativeQuestions ?? []).length === 0
                        ? h('p', { className: 'cwkb-hint' }, t('faq.noNegative'))
                        : h('div', { className: 'cwkb-faq-lines' },
                            entry.negativeQuestions.map((question, index) => h('div', { key: index, className: 'cwkb-faq-line cwkb-faq-line-negative' }, question))),
                ),
                h('dl', { className: 'cwkb-facts' },
                    h('dt', null, t('faq.answerStrategy')),
                    h('dd', null, t(`faq.answerStrategy.${entry?.answerStrategy === 'random' ? 'random' : 'all'}`)),
                    h('dt', null, t('faq.tag')),
                    h('dd', null, tag === '' ? t('faq.noTag') : tag),
                ),
            ),
        ),
    )
}

/**
 * The card that follows an import: how far it has come, how many entries it
 * took, and what it could not take.
 * @param {object} props - the card's own props.
 * @returns {object} the rendered card.
 */
function FaqImportCard(props) {
    const { progress, t } = props
    if (!progress)
        return null
    const total = Number(progress.total ?? 0)
    const processed = Number(progress.processed ?? 0)
    const percent = Number(progress.progress ?? 0)
    const failed = Array.isArray(progress.failedEntries) ? progress.failedEntries : []
    const success = Number(progress.successCount ?? 0)
    const done = progress.status === 'completed' || progress.status === 'failed'
    return h('div', { className: 'cwkb-progress cwkb-faq-import-card' },
        h('div', { className: 'cwkb-progress-head' },
            h('span', { className: 'cwkb-progress-title' }, t('faq.importTitle')),
            h('span', { className: 'cwkb-progress-ratio' }, `${percent}%`),
        ),
        h('div', { className: 'cwkb-progress-bar' },
            h('div', { className: 'cwkb-progress-fill', style: { width: `${percent}%` } })),
        h('div', { className: 'cwkb-progress-row' },
            h('span', { className: 'cwkb-progress-name' }, t('faq.importProgress', { processed, total })),
            h('span', { className: 'cwkb-progress-state', 'data-state': done ? 'done' : 'running' },
                t(`faq.importStatus.${progress.status ?? 'pending'}`)),
        ),
        h('div', { className: 'cwkb-progress-row' },
            h('span', { className: 'cwkb-progress-name' }, t('faq.importSuccess', { count: success })),
            h('span', { className: 'cwkb-progress-state', 'data-state': failed.length > 0 ? 'failed' : 'done' },
                t('faq.importFailed', { count: failed.length > 0 ? failed.length : Number(progress.failedCount ?? 0) })),
        ),
        progress.error ? h('div', { className: 'cwkb-progress-row' },
            h('span', { className: 'cwkb-progress-state', 'data-state': 'failed' }, progress.error)) : null,
        failed.length === 0
            ? null
            : h('div', { className: 'cwkb-progress-rows cwkb-faq-failures' },
                failed.map((item, index) => h('div', { key: index, className: 'cwkb-faq-failure' },
                    h('span', { className: 'cwkb-faq-failure-index' }, `#${item.index ?? index + 1}`),
                    h('span', { className: 'cwkb-faq-failure-question' }, item.standardQuestion || '—'),
                    h('span', { className: 'cwkb-faq-failure-reason' }, item.reason || t('faq.importFailedUnknown')),
                ))),
    )
}

/**
 * The dialog that starts an import: the file, the mode and the note about
 * the formats the service reads.
 * @param {object} props - the dialog's own props.
 * @returns {object} the rendered dialog.
 */
function FaqImportDialog(props) {
    const { file, mode, onFile, onMode, onClose, onStart, busy, error, t } = props
    const picker = useRef(null)
    return h(PanelModal, {
        title: t('faq.importTitle'),
        onClose,
        t,
        footer: h('div', { className: 'cwkb-modal-actions' },
            h('button', { type: 'button', className: 'cwkb-panel-button', onClick: onClose }, t('common.close')),
            h('button', {
                type: 'button',
                className: 'cwkb-panel-button cwkb-panel-button-primary',
                disabled: busy || file === null,
                onClick: onStart,
            }, busy ? t('common.loading') : t('faq.importStart')),
        ),
    },
    error ? h(Notice, { kind: 'error' }, error) : null,
    h('div', { className: 'cwkb-faq-import' },
        h('input', {
            ref: picker,
            type: 'file',
            className: 'cwkb-hidden-input',
            accept: '.json,.csv,application/json,text/csv',
            onChange: event => onFile(event.target.files?.[0] ?? null),
        }),
        file === null
            ? h('button', {
                type: 'button',
                className: 'cwkb-panel-button',
                onClick: () => picker.current?.click(),
            }, h(Icon, { name: 'upload', size: 15 }), t('faq.importPick'))
            : h('div', { className: 'cwkb-faq-import-file' },
                h(Icon, { name: 'fileText', size: 15 }),
                h('span', { className: 'cwkb-upload-file-name' }, file.name),
                h('span', { className: 'cwkb-upload-file-size' }, formatSize(file.size)),
                h('button', {
                    type: 'button',
                    className: 'cwkb-row-more',
                    title: t('faq.importChange'),
                    'aria-label': t('faq.importChange'),
                    onClick: () => picker.current?.click(),
                }, h(Icon, { name: 'refresh', size: 14 })),
            ),
        h('label', { className: 'cwkb-field' },
            h('span', { className: 'cwkb-field-label' }, t('faq.importMode')),
            h('select', {
                className: 'cwkb-select',
                value: mode,
                onChange: event => onMode(event.target.value),
            }, FAQ_IMPORT_MODES.map(option => h('option', { key: option, value: option }, t(`faq.importMode.${option}`)))),
            h('span', { className: 'cwkb-hint' }, t(`faq.importMode.${mode}Hint`)),
        ),
        h('p', { className: 'cwkb-hint' }, t('faq.importFormats')),
    ),
    )
}

/**
 * The placeholder rows of the FAQ list, shown while it is still loading.
 *
 * They have the shape of a real row, so the list does not jump when the
 * entries arrive.
 * @param {object} props - the placeholders' own props.
 * @returns {object} the rendered placeholders.
 */
function FaqEntrySkeletons(props) {
    const count = typeof props?.count === 'number' ? props.count : 5
    return h('div', { 'aria-hidden': 'true' },
        Array.from({ length: count }, (unused, index) => h('div', { key: index, className: 'cwkb-skeleton-row' },
            h('span', { className: 'cwkb-skeleton cwkb-skeleton-icon' }),
            h('span', { className: 'cwkb-skeleton-main' },
                h('span', { className: 'cwkb-skeleton cwkb-skeleton-line' }),
                h('span', { className: 'cwkb-skeleton cwkb-skeleton-line' }),
            ),
        )),
    )
}

/**
 * The FAQ panel: the list of the entries and the detail of the one that is
 * open.
 * @param {object} props - the panel's own props.
 * @returns {object} the rendered panel.
 */
function FaqPanel(props) {
    const { base, onSearchChange, t } = props
    const keyword = String(props.search ?? '').trim()
    const [entries, setEntries] = useState(null)
    const [total, setTotal] = useState(0)
    const [page, setPage] = useState(1)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    // A failure of the entry that is open belongs beside that entry, not in
    // the list on the left: the person is looking at the right-hand pane.
    const [detailError, setDetailError] = useState('')
    const [notice, setNotice] = useState('')
    const [detail, setDetail] = useState(null)
    const [draft, setDraft] = useState(null)
    const [tags, setTags] = useState([])
    const [checked, setChecked] = useState([])
    const [filtersOpen, setFiltersOpen] = useState(false)
    const [tagFilter, setTagFilter] = useState('')
    const [enabledFilter, setEnabledFilter] = useState('')
    const [sortOrder, setSortOrder] = useState('desc')
    const [reload, setReload] = useState(0)
    const [busy, setBusy] = useState(false)
    const [deleteIds, setDeleteIds] = useState([])
    const [bulkMenuOpen, setBulkMenuOpen] = useState(false)
    const [tagModalOpen, setTagModalOpen] = useState(false)
    const [bulkTag, setBulkTag] = useState('')
    const [importOpen, setImportOpen] = useState(false)
    const [importFile, setImportFile] = useState(null)
    const [importMode, setImportMode] = useState('append')
    const [importError, setImportError] = useState('')
    const [importProgress, setImportProgress] = useState(null)
    const [exporting, setExporting] = useState(false)

    /** Bumped after a write, so the list reloads. */
    const refresh = () => setReload(value => value + 1)

    /** The entries of the page. */
    useEffect(() => {
        if (!base?.id)
            return undefined
        let cancelled = false
        setLoading(true)
        bridgeRead('faq-entries', {
            knowledgeBaseId: base.id,
            page,
            pageSize: FAQ_PAGE_SIZE,
            keyword: keyword === '' ? undefined : keyword,
            sortOrder: sortOrder === 'asc' ? 'asc' : undefined,
            isEnabled: enabledFilter === '' ? undefined : enabledFilter === 'true',
            tagIds: tagFilter === '' ? [] : [tagFilter],
        })
            .then(value => {
                if (cancelled)
                    return
                setEntries(Array.isArray(value.entries) ? value.entries : [])
                setTotal(typeof value.total === 'number' ? value.total : 0)
                setError('')
            })
            .catch(failure => {
                if (!cancelled)
                    setError(failure?.message ?? String(failure))
            })
            .finally(() => {
                if (!cancelled)
                    setLoading(false)
            })
        return () => { cancelled = true }
    }, [base?.id, page, keyword, reload, tagFilter, enabledFilter, sortOrder])

    /** The tags of the knowledge base: the filter needs them and the editor needs them. */
    useEffect(() => {
        if (!base?.id)
            return undefined
        let cancelled = false
        bridgeRead('tags', { knowledgeBaseId: base.id })
            .then(value => {
                if (!cancelled)
                    setTags(Array.isArray(value.tags) ? value.tags : [])
            })
            .catch(() => {
                if (!cancelled)
                    setTags([])
            })
        return () => { cancelled = true }
    }, [base?.id, reload])

    /** Open one entry and read it whole. */
    const open = (entry) => {
        setDeleteIds([])
        setBulkMenuOpen(false)
        setDraft(null)
        setDetailError('')
        setDetail(entry)
        bridgeRead('faq-entry', { knowledgeBaseId: base.id, entryId: entry.id })
            .then(value => setDetail(value.entry ?? entry))
            .catch(failure => setDetailError(failure?.message ?? String(failure)))
    }

    /** Pick an entry for a bulk action, or let it go. */
    const toggleChecked = (id) => {
        setChecked(current => (current.includes(id)
            ? current.filter(item => item !== id)
            : [...current, id]))
    }

    /** Write the draft of the editor back to the service. */
    const save = () => {
        if (draft === null)
            return
        setBusy(true)
        setDetailError('')
        const entry = {
            standardQuestion: draft.standardQuestion.trim(),
            similarQuestions: draft.similarQuestions.map(item => item.trim()).filter(item => item !== ''),
            negativeQuestions: draft.negativeQuestions.map(item => item.trim()).filter(item => item !== ''),
            answers: draft.answers.map(item => item.trim()).filter(item => item !== ''),
            answerStrategy: draft.answerStrategy,
            tagId: draft.tagId,
            tagName: draft.tagName,
            isEnabled: draft.isEnabled,
            isRecommended: draft.isRecommended,
        }
        const request = draft.id === 0
            ? bridgeRead('faq-entry-create', { knowledgeBaseId: base.id, entry })
            : bridgeRead('faq-entry-update', { knowledgeBaseId: base.id, entryId: draft.id, entry })
        request
            .then(value => {
                setBusy(false)
                setDraft(null)
                setNotice(t('faq.saved'))
                setDetail(value.entry ?? null)
                refresh()
            })
            .catch(failure => {
                setBusy(false)
                setDetailError(failure?.message ?? String(failure))
            })
    }

    /** Remove the entries the user picked, or the one that is open. */
    const remove = (ids) => {
        if (ids.length === 0)
            return
        setBusy(true)
        setError('')
        bridgeRead('faq-entries-delete', { knowledgeBaseId: base.id, entryIds: ids })
            .then(() => {
                setBusy(false)
                setChecked([])
                setDeleteIds([])
                setDetail(null)
                setNotice(t('faq.deleted', { count: ids.length }))
                refresh()
            })
            .catch(failure => {
                setBusy(false)
                setError(failure?.message ?? String(failure))
            })
    }

    /** Change the state of the entries the user picked. */
    const changeFields = (change) => {
        if (checked.length === 0)
            return
        setBusy(true)
        setError('')
        bridgeRead('faq-entries-fields', { knowledgeBaseId: base.id, entryIds: checked, ...change })
            .then(() => {
                setBusy(false)
                setChecked([])
                setNotice(t('faq.bulkDone', { count: checked.length }))
                refresh()
            })
            .catch(failure => {
                setBusy(false)
                setError(failure?.message ?? String(failure))
            })
    }

    /** Move the entries the user picked to a tag, or off every tag. */
    const changeTags = (tagId) => {
        if (checked.length === 0)
            return
        setBusy(true)
        setError('')
        const updates = {}
        for (const id of checked)
            updates[String(id)] = tagId === 0 ? null : tagId
        bridgeRead('faq-entries-tags', { knowledgeBaseId: base.id, updates })
            .then(() => {
                setBusy(false)
                setChecked([])
                setTagModalOpen(false)
                setNotice(t('faq.bulkDone', { count: checked.length }))
                refresh()
            })
            .catch(failure => {
                setBusy(false)
                setError(failure?.message ?? String(failure))
            })
    }

    /** Add one phrasing to the open entry and keep the rest of it. */
    const addSimilar = (question) => {
        if (detail === null || question.trim() === '')
            return
        setBusy(true)
        setDetailError('')
        bridgeRead('faq-similar-questions', {
            knowledgeBaseId: base.id,
            entryId: detail.id,
            similarQuestions: [question.trim()],
        })
            .then(value => {
                setBusy(false)
                setDetail(value.entry ?? detail)
                setNotice(t('faq.similarAdded'))
                refresh()
            })
            .catch(failure => {
                setBusy(false)
                setDetailError(failure?.message ?? String(failure))
            })
    }

    /**
     * Remove one phrasing of the open entry.
     *
     * The service only adds phrasings, so removing one is a full write of
     * the entry with the phrasing left out.
     * @param {number} index - the position of the phrasing.
     */
    const removeSimilar = (index) => {
        if (detail === null)
            return
        const similarQuestions = (detail.similarQuestions ?? []).filter((_, position) => position !== index)
        setBusy(true)
        setDetailError('')
        bridgeRead('faq-entry-update', {
            knowledgeBaseId: base.id,
            entryId: detail.id,
            entry: {
                standardQuestion: detail.standardQuestion,
                similarQuestions,
                negativeQuestions: detail.negativeQuestions ?? [],
                answers: detail.answers ?? [],
                answerStrategy: detail.answerStrategy,
                tagId: detail.tagId,
                tagName: detail.tagName,
                isEnabled: detail.isEnabled,
                isRecommended: detail.isRecommended,
            },
        })
            .then(value => {
                setBusy(false)
                setDetail(value.entry ?? detail)
                setNotice(t('faq.similarRemoved'))
                refresh()
            })
            .catch(failure => {
                setBusy(false)
                setDetailError(failure?.message ?? String(failure))
            })
    }

    /** Send the import file to the host and follow the task it answers with. */
    const startImport = () => {
        if (importFile === null)
            return
        setBusy(true)
        setImportError('')
        setImportProgress(null)
        fetch(new URL(`${BRIDGE_PATH}/faq-entries-import`, document.baseURI).toString(), {
            method: 'POST',
            headers: {
                'content-type': importFile.type || 'application/octet-stream',
                'x-cwkb-kb': encodeURIComponent(base.id),
                'x-cwkb-name': encodeURIComponent(importFile.name),
                'x-cwkb-mode': encodeURIComponent(importMode),
            },
            body: importFile,
            signal: AbortSignal.timeout(300000),
        })
            .then(response => response.json().then(payload => ({ response, payload })))
            .then(({ response, payload }) => {
                if (!response.ok || payload?.ok === false)
                    throw new Error(payload?.error ?? `HTTP ${response.status}`)
                setBusy(false)
                setImportOpen(false)
                setImportFile(null)
                setImportProgress({
                    taskId: payload.value?.taskId ?? '',
                    status: 'pending',
                    progress: 0,
                    total: payload.value?.total ?? 0,
                    processed: 0,
                    successCount: 0,
                    failedCount: 0,
                    failedEntries: [],
                })
            })
            .catch(failure => {
                setBusy(false)
                setImportError(failure?.message ?? String(failure))
            })
    }

    /**
     * Follow the import task until it is done.
     *
     * The task ends when the service says it is done, when it says it
     * failed, or when it stops answering — a poller that never stops is a
     * poller that runs forever. The service answers with a status, so the
     * status is what ends the reading.
     */
    useEffect(() => {
        const taskId = importProgress?.taskId
        if (taskId === undefined || taskId === '')
            return undefined
        let cancelled = false
        let attempts = 0
        let timer = null
        const stop = () => {
            if (timer !== null) {
                clearInterval(timer)
                timer = null
            }
        }
        const read = () => {
            bridgeRead('faq-import-progress', { taskId })
                .then(value => {
                    if (cancelled)
                        return
                    const progress = value.progress ?? {}
                    attempts += 1
                    setImportProgress(current => (current === null ? current : { ...current, ...progress }))
                    if (progress.status === 'completed' || progress.status === 'failed') {
                        stop()
                        refresh()
                        return
                    }
                    if (attempts >= 200)
                        stop()
                })
                .catch(() => {
                    // A failure to read the progress is not a failure of the
                    // import: the task may still be running. It is only
                    // given up on when the service stops answering for good.
                    attempts += 1
                    if (attempts >= 200)
                        stop()
                })
        }
        timer = setInterval(read, 1500)
        read()
        return () => {
            cancelled = true
            stop()
        }
    }, [importProgress?.taskId])

    /** Download the entries of the knowledge base as a file. */
    const exportEntries = () => {
        if (exporting)
            return
        setExporting(true)
        setError('')
        bridgePostBlob('faq-entries-export', { knowledgeBaseId: base.id, format: 'json' })
            .then(file => {
                const url = URL.createObjectURL(file.blob)
                const link = document.createElement('a')
                link.href = url
                link.download = file.fileName || 'faq-export.json'
                document.body.appendChild(link)
                link.click()
                link.remove()
                URL.revokeObjectURL(url)
                setExporting(false)
                setNotice(t('faq.exported'))
            })
            .catch(failure => {
                setExporting(false)
                setError(failure?.message ?? String(failure))
            })
    }

    const list = entries ?? []
    const pages = Math.max(1, Math.ceil(total / FAQ_PAGE_SIZE))
    /**
     * The one entry a delete would remove, when exactly one is picked.
     *
     * It is looked up in the list rather than read from the open detail: the
     * bulk bar deletes what was picked, and what was picked is not always
     * what is open.
     */
    const deleteSingle = deleteIds.length === 1
        ? (list.find(entry => entry.id === deleteIds[0]) ?? (detail?.id === deleteIds[0] ? detail : null))
        : null
    // The order is a layout choice, not a condition: it never empties the
    // list, so it does not count as a filter that is in the way.
    const filtersActive = keyword !== '' || tagFilter !== '' || enabledFilter !== ''
    /** Put every condition away, so the whole list comes back. */
    const clearFilters = () => {
        setTagFilter('')
        setEnabledFilter('')
        setSortOrder('desc')
        setPage(1)
    }

    /** The chips of the conditions that are in force. */
    const activeFilters = [
        keyword === '' ? null : { id: 'keyword', label: t('faq.filterKeyword', { keyword }), clear: () => onSearchChange?.('') },
        tagFilter === '' ? null : { id: 'tag', label: t('faq.filterTagValue', { name: (tags.find(tag => tag.id === tagFilter)?.name ?? tagFilter) }), clear: () => setTagFilter('') },
        enabledFilter === '' ? null : { id: 'enabled', label: enabledFilter === 'true' ? t('faq.enabledShort') : t('faq.disabled'), clear: () => setEnabledFilter('') },
    ].filter(item => item !== null)

    return h('div', { className: 'cwkb-panel-body' },
        h('div', { className: 'cwkb-list-pane' },
            h('div', { className: 'cwkb-list-head' },
                h('span', null, t('common.total', { count: total })),
                h('span', { className: 'cwkb-panel-spacer' }),
                h('button', {
                    type: 'button',
                    className: 'cwkb-filter-toggle',
                    'aria-expanded': filtersOpen ? 'true' : 'false',
                    'data-active': filtersActive ? 'true' : 'false',
                    onClick: () => setFiltersOpen(value => !value),
                }, h(Icon, { name: 'filter', size: 14 }), t('docs.filter.toggle'), h(Icon, { name: 'chevronDown', size: 13, className: 'cwkb-chevron' })),
            ),
            h('div', { className: 'cwkb-list-tools' },
                h('button', {
                    type: 'button',
                    className: 'cwkb-panel-button cwkb-panel-button-primary',
                    onClick: () => {
                        setDraft(faqEntryDraft({}))
                        setDetail(null)
                        setDetailError('')
                        setError('')
                    },
                }, h(Icon, { name: 'plus', size: 14 }), t('faq.newEntry')),
                h('button', {
                    type: 'button',
                    className: 'cwkb-panel-button',
                    disabled: busy,
                    onClick: () => {
                        setImportError('')
                        setImportOpen(true)
                    },
                }, h(Icon, { name: 'upload', size: 14 }), t('faq.import')),
                h('button', {
                    type: 'button',
                    className: 'cwkb-panel-button',
                    disabled: exporting,
                    onClick: exportEntries,
                }, h(Icon, { name: 'download', size: 14 }), exporting ? t('common.loading') : t('faq.export')),
            ),
            filtersOpen
                ? h('div', { className: 'cwkb-filter-panel' },
                    h('div', { className: 'cwkb-filters' },
                        h('div', { className: 'cwkb-filter-row' },
                            h('label', null, t('faq.filterStatus')),
                            h('select', {
                                className: 'cwkb-select',
                                value: enabledFilter,
                                onChange: event => setEnabledFilter(event.target.value),
                            },
                            h('option', { value: '' }, t('docs.filter.all')),
                            h('option', { value: 'true' }, t('faq.enabledShort')),
                            h('option', { value: 'false' }, t('faq.disabled')),
                            ),
                        ),
                        h('div', { className: 'cwkb-filter-row' },
                            h('label', null, t('faq.filterTag')),
                            h('select', {
                                className: 'cwkb-select',
                                value: tagFilter,
                                onChange: event => setTagFilter(event.target.value),
                            },
                            h('option', { value: '' }, t('docs.filter.all')),
                            tags.map(tag => h('option', { key: tag.id, value: tag.id }, tag.name)),
                            ),
                        ),
                        h('div', { className: 'cwkb-filter-row' },
                            h('label', null, t('docs.order.label')),
                            h('select', {
                                className: 'cwkb-select',
                                value: sortOrder,
                                onChange: event => setSortOrder(event.target.value),
                            },
                            h('option', { value: 'desc' }, t('docs.order.desc')),
                            h('option', { value: 'asc' }, t('docs.order.asc')),
                            ),
                        ),
                    ),
                    h('div', { className: 'cwkb-filter-foot' },
                        h('span', { className: 'cwkb-hint' }, t('faq.filterHint')),
                        h('button', {
                            type: 'button',
                            className: 'cwkb-panel-button',
                            onClick: () => {
                                setTagFilter('')
                                setEnabledFilter('')
                                setSortOrder('desc')
                            },
                        }, t('docs.filter.clear')),
                    ),
                )
                : null,
            checked.length === 0
                ? null
                : h('div', { className: 'cwkb-bulk cwkb-faq-bulk' },
                    h('span', { className: 'cwkb-faq-bulk-count' }, t('faq.selected', { count: checked.length })),
                    h('span', { className: 'cwkb-panel-spacer' }),
                    h('button', {
                        type: 'button',
                        className: 'cwkb-panel-button cwkb-panel-button-icon',
                        title: t('faq.bulkMore'),
                        'aria-label': t('faq.bulkMore'),
                        'aria-expanded': bulkMenuOpen ? 'true' : 'false',
                        onClick: event => {
                            event.stopPropagation()
                            setBulkMenuOpen(value => !value)
                        },
                    }, h(Icon, { name: 'more', size: 15 })),
                    h('button', {
                        type: 'button',
                        className: 'cwkb-panel-button cwkb-panel-button-icon',
                        title: t('docs.bulk.clear'),
                        'aria-label': t('docs.bulk.clear'),
                        disabled: busy,
                        onClick: () => {
                            setChecked([])
                            setBulkMenuOpen(false)
                        },
                    }, h(Icon, { name: 'close', size: 15 })),
                    bulkMenuOpen
                        ? h('div', { className: 'cwkb-row-menu cwkb-faq-bulk-menu', onClick: event => event.stopPropagation() },
                            h(MenuButton, {
                                label: t('faq.bulkEnable'),
                                disabled: busy,
                                onClick: () => {
                                    setBulkMenuOpen(false)
                                    changeFields({ isEnabled: true })
                                },
                            }),
                            h(MenuButton, {
                                label: t('faq.bulkDisable'),
                                disabled: busy,
                                onClick: () => {
                                    setBulkMenuOpen(false)
                                    changeFields({ isEnabled: false })
                                },
                            }),
                            h(MenuButton, {
                                label: t('faq.bulkRecommend'),
                                disabled: busy,
                                onClick: () => {
                                    setBulkMenuOpen(false)
                                    changeFields({ isRecommended: true })
                                },
                            }),
                            h(MenuButton, {
                                label: t('faq.bulkUnrecommend'),
                                disabled: busy,
                                onClick: () => {
                                    setBulkMenuOpen(false)
                                    changeFields({ isRecommended: false })
                                },
                            }),
                            h(MenuButton, {
                                label: t('faq.bulkTag'),
                                disabled: busy,
                                onClick: () => {
                                    setBulkMenuOpen(false)
                                    setBulkTag('')
                                    setTagModalOpen(true)
                                },
                            }),
                            h(MenuButton, {
                                label: t('faq.bulkDelete'),
                                tone: 'danger',
                                disabled: busy,
                                onClick: () => {
                                    setBulkMenuOpen(false)
                                    setDeleteIds(checked)
                                },
                            }),
                        )
                        : null,
                ),
            activeFilters.length === 0
                ? null
                : h('div', { className: 'cwkb-active-filters' },
                    activeFilters.map(filter => h('span', { key: filter.id, className: 'cwkb-chip' },
                        h('span', null, filter.label),
                        h('button', {
                            type: 'button',
                            className: 'cwkb-chip-button',
                            title: t('docs.filter.clear'),
                            'aria-label': t('docs.filter.clear'),
                            onClick: filter.clear,
                        }, h(Icon, { name: 'close', size: 12 })),
                    )),
                ),
            h('div', { className: 'cwkb-list-scroll' },
                error
                    ? h(EmptyState, {
                        kind: 'circleAlert',
                        title: t('faq.loadFailed'),
                        hint: error,
                        action: h('button', {
                            type: 'button',
                            className: 'cwkb-panel-button',
                            onClick: refresh,
                        }, t('common.retry')),
                    })
                    : null,
                !error && notice ? h(Notice, null, notice) : null,
                !error && loading && list.length === 0 ? h(FaqEntrySkeletons, { count: 5 }) : null,
                !error && !loading && list.length === 0
                    ? h(EmptyState, {
                        kind: 'document',
                        title: filtersActive ? t('faq.emptyFiltered') : t('faq.empty'),
                        hint: filtersActive ? t('faq.emptyFilteredHint') : t('faq.emptyHint'),
                        action: filtersActive
                            ? h('button', {
                                type: 'button',
                                className: 'cwkb-panel-button',
                                onClick: clearFilters,
                            }, t('docs.filter.clear'))
                            : null,
                    })
                    : null,
                list.map(entry => h('div', {
                    key: entry.id,
                    className: 'cwkb-row',
                    'data-selected': checked.includes(entry.id) ? 'true' : 'false',
                },
                h('input', {
                    type: 'checkbox',
                    className: 'cwkb-check',
                    checked: checked.includes(entry.id),
                    'aria-label': entry.standardQuestion || '',
                    onClick: event => event.stopPropagation(),
                    onChange: () => toggleChecked(entry.id),
                }),
                h('button', {
                    type: 'button',
                    className: 'cwkb-row-open',
                    title: entry.standardQuestion || '',
                    'aria-selected': detail?.id === entry.id ? 'true' : 'false',
                    onClick: () => open(entry),
                },
                h('span', { className: 'cwkb-faq-glyph' }, h(Icon, { name: 'textQuote', size: 15 })),
                h('span', { className: 'cwkb-row-main' },
                    h('span', { className: 'cwkb-row-title', title: entry.standardQuestion || '' }, entry.standardQuestion || '—'),
                    h('span', { className: 'cwkb-row-meta' },
                        entry.tagName !== '' ? entry.tagName : t('faq.noTag'),
                        ` · ${t('faq.answerCount', { count: (entry.answers ?? []).length })}`,
                        ` · ${t('faq.similarCount', { count: (entry.similarQuestions ?? []).length })}`,
                        ` · ${formatTimeShort(entry.updatedAt)}`,
                    ),
                    entry.isRecommended === true
                        ? h('span', { className: 'cwkb-row-tags' }, h('span', { className: 'cwkb-badge', 'data-tone': 'info' }, t('faq.recommended')))
                        : null,
                )),
                entry.isEnabled === false
                    ? h('span', { className: 'cwkb-status', 'data-tone': 'warning' }, t('faq.disabled'))
                    : null,
                )),
            ),
            pages > 1
                ? h('div', { className: 'cwkb-pager' },
                    h('button', {
                        type: 'button',
                        className: 'cwkb-panel-button',
                        disabled: page <= 1,
                        onClick: () => setPage(value => Math.max(1, value - 1)),
                    }, t('common.prev')),
                    h('span', null, `${page} / ${pages}`),
                    h('button', {
                        type: 'button',
                        className: 'cwkb-panel-button',
                        disabled: page >= pages,
                        onClick: () => setPage(value => Math.min(pages, value + 1)),
                    }, t('common.next')),
                )
                : null,
        ),
        draft !== null
            ? h('div', { className: 'cwkb-detail-pane' },
                h('div', { className: 'cwkb-detail-scroll' },
                    h('div', { className: 'cwkb-detail-head' },
                        h('div', null,
                            h('h2', { className: 'cwkb-detail-title' }, draft.id === 0 ? t('faq.newEntry') : t('faq.editTitle')),
                        ),
                    ),
                    h(FaqEntryEditor, {
                        draft,
                        tags,
                        onChange: setDraft,
                        onSave: save,
                        onCancel: () => {
                            setDraft(null)
                            setDetailError('')
                        },
                        busy,
                        error: detailError,
                        t,
                    }),
                ),
            )
            : detail === null
                ? h('div', { className: 'cwkb-detail-pane' },
                    h(EmptyState, {
                        kind: 'document',
                        title: t('faq.noSelection'),
                        hint: t('faq.noSelectionHint'),
                    }),
                )
                : h(FaqEntryDetail, {
                    entry: detail,
                    onEdit: () => {
                        setDetailError('')
                        setDraft(faqEntryDraft(detail))
                    },
                    onDelete: () => setDeleteIds([detail.id]),
                    onAddSimilar: addSimilar,
                    onRemoveSimilar: removeSimilar,
                    busy,
                    error: detailError,
                    t,
                }),
        deleteIds.length === 0
            ? null
            : h(PanelModal, {
                title: t('faq.deleteTitle'),
                onClose: () => setDeleteIds([]),
                t,
                footer: h('div', { className: 'cwkb-modal-actions' },
                    h('button', { type: 'button', className: 'cwkb-panel-button', onClick: () => setDeleteIds([]) }, t('common.close')),
                    h('button', {
                        type: 'button',
                        className: 'cwkb-panel-button cwkb-panel-button-danger',
                        disabled: busy,
                        onClick: () => remove(deleteIds),
                    }, t('common.confirm')),
                ),
            },
            deleteSingle !== null
                ? h('p', null, t('faq.deleteConfirm', { name: deleteSingle.standardQuestion }))
                : h('p', null, t('faq.deleteConfirmBulk', { count: deleteIds.length })),
            ),
        tagModalOpen
            ? h(PanelModal, {
                title: t('faq.bulkTagTitle'),
                onClose: () => setTagModalOpen(false),
                t,
                footer: h('div', { className: 'cwkb-modal-actions' },
                    h('button', { type: 'button', className: 'cwkb-panel-button', onClick: () => setTagModalOpen(false) }, t('common.close')),
                    h('button', {
                        type: 'button',
                        className: 'cwkb-panel-button cwkb-panel-button-primary',
                        disabled: busy || bulkTag === '',
                        onClick: () => changeTags(Number(bulkTag)),
                    }, t('faq.bulkApply')),
                ),
            },
            h('p', null, t('faq.bulkTagHint', { count: checked.length })),
            h('label', { className: 'cwkb-field' },
                h('span', { className: 'cwkb-field-label' }, t('faq.tag')),
                h('select', {
                    className: 'cwkb-select',
                    value: bulkTag,
                    onChange: event => setBulkTag(event.target.value),
                },
                h('option', { value: '' }, t('faq.bulkTagChoose')),
                h('option', { value: '0' }, t('faq.bulkNoTag')),
                tags.map(tag => h('option', { key: tag.id, value: String(tag.seqId ?? 0) }, tag.name)),
                ),
                h('span', { className: 'cwkb-hint' }, t('faq.bulkTagHintShort')),
            ),
            )
            : null,
        importOpen
            ? h(FaqImportDialog, {
                file: importFile,
                mode: importMode,
                onFile: setImportFile,
                onMode: setImportMode,
                onClose: () => setImportOpen(false),
                onStart: startImport,
                busy,
                error: importError,
                t,
            })
            : null,
        h(FaqImportCard, { progress: importProgress, t }),
    )
}

/**
 * The retrieval of a FAQ knowledge base.
 *
 * It asks the knowledge base's own search, which ranks the entries by how
 * well they answer. The two knobs that decide what comes back are the
 * vector threshold — how close an answer has to be — and the number of
 * matches.
 * @param {object} props - the tab's own props.
 * @returns {object} the rendered tab.
 */
function FaqSearchTab(props) {
    const { base, t } = props
    const [query, setQuery] = useState('')
    const [threshold, setThreshold] = useState(0.3)
    const [matchCount, setMatchCount] = useState(10)
    const [results, setResults] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    /** Ask the knowledge base and show the entries that answered. */
    const run = () => {
        const text = query.trim()
        if (text === '')
            return
        setLoading(true)
        setError('')
        bridgeRead('faq-search', {
            knowledgeBaseId: base.id,
            queryText: text,
            vectorThreshold: Number(threshold),
            matchCount: Number(matchCount),
        })
            .then(value => {
                setResults(Array.isArray(value.entries) ? value.entries : [])
                setLoading(false)
            })
            .catch(failure => {
                setResults([])
                setLoading(false)
                setError(failure?.message ?? String(failure))
            })
    }

    return h('div', { className: 'cwkb-panel-body cwkb-panel-body-single cwkb-search-view' },
        h('div', { className: 'cwkb-search-bar' },
            h('input', {
                className: 'cwkb-panel-search cwkb-panel-search-wide',
                type: 'search',
                value: query,
                placeholder: t('faq.searchPlaceholder'),
                'aria-label': t('faq.searchPlaceholder'),
                onChange: event => setQuery(event.target.value),
                onKeyDown: event => {
                    if (event.key === 'Enter')
                        run()
                },
            }),
            h('button', {
                type: 'button',
                className: 'cwkb-panel-button cwkb-panel-button-primary',
                disabled: loading,
                onClick: run,
            }, t('search.run')),
        ),
        h('div', { className: 'cwkb-faq-search-controls' },
            h('label', { className: 'cwkb-faq-knob' },
                h('span', { className: 'cwkb-field-label' }, t('faq.threshold')),
                h('input', {
                    type: 'number',
                    className: 'cwkb-input cwkb-faq-count',
                    min: '0',
                    max: '1',
                    step: '0.05',
                    value: String(threshold),
                    'aria-label': t('faq.threshold'),
                    onChange: event => {
                        const value = Number(event.target.value)
                        setThreshold(Number.isFinite(value) ? Math.min(Math.max(value, 0), 1) : 0.3)
                    },
                }),
                h('span', { className: 'cwkb-hint' }, t('faq.thresholdHint')),
            ),
            h('div', { className: 'cwkb-faq-knob' },
                h('span', { className: 'cwkb-field-label' }, t('faq.matchCount')),
                h('div', {
                    className: 'cwkb-seg',
                    role: 'group',
                    'aria-label': t('faq.matchCount'),
                },
                FAQ_MATCH_COUNTS.map(count => h('button', {
                    key: count,
                    type: 'button',
                    className: 'cwkb-seg-item',
                    'aria-pressed': matchCount === count ? 'true' : 'false',
                    title: t('faq.matchCountHint', { count }),
                    'aria-label': t('faq.matchCountHint', { count }),
                    onClick: () => setMatchCount(count),
                }, String(count)))),
            ),
        ),
        h('p', { className: 'cwkb-hint' }, t('faq.searchHint')),
        error ? h(Notice, { kind: 'error' }, error) : null,
        loading ? h(Notice, null, t('common.loading')) : null,
        results !== null && !loading && results.length === 0
            ? h(Notice, null, t('search.empty'))
            : null,
        results !== null && results.length > 0
            ? h('div', { className: 'cwkb-hit-list' },
                h('div', { className: 'cwkb-hit-count' }, t('faq.matchCountResult', { count: results.length })),
                results.map(entry => h('div', { key: entry.id, className: 'cwkb-faq-match' },
                    h('div', { className: 'cwkb-hit-head' },
                        h('span', { className: 'cwkb-hit-title' }, entry.standardQuestion || '—'),
                        h('span', { className: 'cwkb-hit-score' }, `${t('search.score')} ${(Number(entry.score) || 0).toFixed(3)}`),
                    ),
                    entry.matchedQuestion && entry.matchedQuestion !== entry.standardQuestion
                        ? h('div', { className: 'cwkb-hit-meta' }, t('faq.matchedQuestion', { question: entry.matchedQuestion }))
                        : null,
                    h('div', { className: 'cwkb-faq-lines' },
                        (entry.answers ?? []).map((answer, index) => h('div', { key: index, className: 'cwkb-faq-line cwkb-faq-line-answer' }, answer))),
                    entry.tagName !== ''
                        ? h('span', { className: 'cwkb-badge' }, entry.tagName)
                        : null,
                )),
            )
            : null,
    )
}
