/**
 * Styles of the knowledge base panel.
 *
 * Every colour comes from a `--dsw-alias-*` token, so the panel follows the
 * host's light and dark themes. The file-type badges keep their own colours:
 * they are artwork, like the document icons in the source product.
 */

const PANEL_CSS = `
.cwkb-panel { display: flex; flex-direction: column; height: 100%; min-height: 0; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 13px; }
.cwkb-panel-header { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 10px 16px; border-bottom: .5px solid var(--dsw-alias-border-l2); }
.cwkb-panel-title { font-size: 14px; font-weight: 600; margin: 0; white-space: nowrap; }
.cwkb-panel-select { height: 30px; max-width: 260px; padding: 0 8px; border-radius: 6px; border: .5px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; }
.cwkb-panel-search { height: 30px; min-width: 180px; flex: 1 1 220px; max-width: 420px; padding: 0 10px; border-radius: 6px; border: .5px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; outline: none; }
.cwkb-panel-search:focus, .cwkb-panel-select:focus { border-color: var(--dsw-alias-brand-primary); }
.cwkb-panel-spacer { flex: 1 1 auto; }
.cwkb-panel-button { height: 30px; padding: 0 12px; border-radius: 6px; border: .5px solid var(--dsw-alias-border-l1); background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 13px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
.cwkb-panel-button:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); color: var(--dsw-alias-label-primary); }
.cwkb-panel-button:disabled { opacity: .5; cursor: not-allowed; }
.cwkb-panel-button-primary { background: var(--dsw-alias-brand-primary); border-color: transparent; color: #fff; }
.cwkb-kb-card-head { display: flex; align-items: center; gap: 8px; min-width: 0; }
.cwkb-kb-icon { flex: none; color: var(--dsw-alias-brand-primary); }
.cwkb-kb-name { font-size: 14px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cwkb-kb-desc { font-size: 12px; color: var(--dsw-alias-label-secondary); line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 18px; }
.cwkb-kb-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 2px; }
.cwkb-kb-count { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cwkb-kb-badge { font-size: 11px; line-height: 1; padding: 3px 6px; border-radius: 4px; border: .5px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); }
.cwkb-kb-badge[data-key="wiki"] { color: var(--dsw-alias-brand-primary); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 40%, transparent); }
.cwkb-kb-badge[data-key="graph"] { color: var(--dsw-alias-state-success-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 40%, transparent); }
.cwkb-tabs { display: flex; align-items: stretch; gap: 2px; padding: 0 16px; border-bottom: .5px solid var(--dsw-alias-border-l2); }
.cwkb-tab { position: relative; height: 38px; padding: 0 14px; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 13px; cursor: pointer; }
.cwkb-tab:hover { color: var(--dsw-alias-label-primary); }
.cwkb-tab[aria-selected="true"] { color: var(--dsw-alias-label-primary); font-weight: 600; }
.cwkb-tab[aria-selected="true"]::after { content: ""; position: absolute; left: 10px; right: 10px; bottom: 0; height: 2px; border-radius: 2px 2px 0 0; background: var(--dsw-alias-brand-primary); }
.cwkb-panel-body { flex: 1 1 auto; min-height: 0; display: flex; }
.cwkb-list-pane { width: 340px; flex: none; display: flex; flex-direction: column; min-height: 0; border-right: .5px solid var(--dsw-alias-border-l2); }
.cwkb-list-pane-wide { width: 300px; }
.cwkb-list-head { display: flex; align-items: center; gap: 8px; padding: 10px 12px 8px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cwkb-list-scroll { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 0 8px 8px; }
.cwkb-row { display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 10px; border: 0; border-radius: 8px; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.cwkb-row:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent); }
.cwkb-row[aria-selected="true"] { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent); }
.cwkb-row-main { min-width: 0; flex: 1 1 auto; display: flex; flex-direction: column; gap: 2px; }
.cwkb-row-title { color: var(--dsw-alias-label-primary); font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cwkb-row-meta { color: var(--dsw-alias-label-secondary); font-size: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cwkb-file-icon { flex: none; width: 34px; height: 40px; border-radius: 4px; display: flex; align-items: center; justify-content: center; font-size: 9px; font-weight: 700; letter-spacing: .2px; color: #fff; background: #8b93a7; }
.cwkb-file-icon[data-kind="doc"] { background: #2b6cb0; }
.cwkb-file-icon[data-kind="pdf"] { background: #c53030; }
.cwkb-file-icon[data-kind="sheet"] { background: #2f855a; }
.cwkb-file-icon[data-kind="slides"] { background: #c05621; }
.cwkb-file-icon[data-kind="text"] { background: #4a5568; }
.cwkb-file-icon[data-kind="image"] { background: #6b46c1; }
.cwkb-file-icon[data-kind="audio"] { background: #b7791f; }
.cwkb-file-icon[data-kind="video"] { background: #319795; }
.cwkb-detail-pane { flex: 1 1 auto; min-width: 0; min-height: 0; display: flex; flex-direction: column; }
.cwkb-detail-head { display: flex; align-items: flex-start; gap: 12px; padding: 16px 20px 12px; border-bottom: .5px solid var(--dsw-alias-border-l2); }
.cwkb-detail-title { margin: 0; font-size: 15px; font-weight: 600; line-height: 22px; word-break: break-word; }
.cwkb-detail-actions { margin-left: auto; display: flex; align-items: center; gap: 8px; flex: none; }
.cwkb-detail-scroll { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 16px 20px 28px; }
.cwkb-section { margin: 0 0 20px; }
.cwkb-section-title { margin: 0 0 8px; font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-secondary); letter-spacing: .3px; }
.cwkb-meta-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 6px 20px; font-size: 12px; }
.cwkb-meta-item { display: flex; gap: 8px; min-width: 0; }
.cwkb-meta-key { color: var(--dsw-alias-label-secondary); flex: none; }
.cwkb-meta-value { color: var(--dsw-alias-label-primary); overflow: hidden; text-overflow: ellipsis; }
.cwkb-summary-text { margin: 0; padding: 12px 14px; border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 21px; white-space: pre-wrap; }
.cwkb-preview-image { display: block; max-width: 100%; max-height: 520px; margin: 0 auto 16px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); }
.cwkb-preview-frame { display: block; width: 100%; height: 540px; margin: 0 0 16px; border: .5px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); }
.cwkb-preview-text { margin: 0 0 16px; padding: 12px 14px; max-height: 520px; overflow: auto; border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 21px; white-space: pre-wrap; word-break: break-word; }
.cwkb-preview-docx { margin: 0 0 16px; max-height: 540px; overflow: auto; border: .5px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); }
.cwkb-preview-docx-styles { display: none; }
.cwkb-preview-docx-body { padding: 8px; }
.cwkb-preview-docx-body .docx-wrapper { background: transparent; padding: 0; }
.cwkb-preview-docx-body .docx-wrapper > section.docx { box-shadow: none; margin: 0 0 12px; border-radius: 6px; }
.cwkb-chunk { margin: 0 0 12px; padding: 10px 12px; border-left: 2px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); border-radius: 0 6px 6px 0; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 21px; white-space: pre-wrap; word-break: break-word; }
.cwkb-wiki-heading { margin: 18px 0 8px; font-size: 15px; font-weight: 600; line-height: 24px; }
.cwkb-wiki-paragraph { margin: 0 0 10px; font-size: 13px; line-height: 22px; color: var(--dsw-alias-label-primary); }
.cwkb-wiki-list { margin: 0 0 12px; padding-left: 20px; font-size: 13px; line-height: 22px; color: var(--dsw-alias-label-primary); }
.cwkb-wiki-link { border: 0; padding: 0; background: transparent; color: var(--dsw-alias-brand-primary); font: inherit; font-size: inherit; cursor: pointer; text-decoration: underline; text-underline-offset: 2px; }
.cwkb-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 12px 10px; }
.cwkb-chip { padding: 3px 10px; border-radius: 999px; border: .5px solid var(--dsw-alias-border-l2); background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; }
.cwkb-chip[aria-pressed="true"] { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent); }
.cwkb-pager { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-top: .5px solid var(--dsw-alias-border-l2); font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cwkb-notice { margin: 12px; padding: 12px 14px; border-radius: 8px; border: .5px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.cwkb-notice[data-kind="error"] { border-color: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-state-error-primary); }
.cwkb-center { display: flex; align-items: center; justify-content: center; height: 100%; padding: 32px; color: var(--dsw-alias-label-secondary); font-size: 13px; text-align: center; }
.cwkb-graph-wrap { position: relative; flex: 1 1 auto; min-height: 0; overflow: hidden; }
.cwkb-graph-canvas { display: block; width: 100%; height: 100%; cursor: grab; }
.cwkb-graph-canvas:active { cursor: grabbing; }
.cwkb-graph-legend { position: absolute; left: 16px; bottom: 16px; display: flex; flex-direction: column; gap: 6px; padding: 10px 12px; border-radius: 8px; border: .5px solid var(--dsw-alias-border-l1); background: color-mix(in srgb, var(--dsw-alias-bg-overlay) 88%, transparent); font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cwkb-graph-legend-row { display: flex; align-items: center; gap: 8px; }
.cwkb-graph-dot { width: 9px; height: 9px; border-radius: 50%; flex: none; }
.cwkb-graph-toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 10px 16px; border-bottom: .5px solid var(--dsw-alias-border-l2); }
.cwkb-graph-tip { position: absolute; padding: 6px 10px; border-radius: 6px; border: .5px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary); font-size: 12px; pointer-events: none; white-space: nowrap; transform: translate(-50%, -140%); }
.cwkb-gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: 12px; padding: 16px 20px 24px; }
.cwkb-gallery-item { border: .5px solid var(--dsw-alias-border-l1); border-radius: 10px; overflow: hidden; background: var(--dsw-alias-bg-layer-1); cursor: pointer; text-align: left; padding: 0; font: inherit; color: inherit; }
.cwkb-gallery-item:hover { border-color: var(--dsw-alias-brand-primary); }
.cwkb-gallery-image { width: 100%; height: 120px; object-fit: cover; display: block; background: var(--dsw-alias-bg-layer-2); }
.cwkb-gallery-caption { padding: 8px 10px; font-size: 12px; color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cwkb-lightbox { position: fixed; inset: 0; z-index: 40; display: flex; align-items: center; justify-content: center; background: rgba(0, 0, 0, .55); }
.cwkb-lightbox-inner { max-width: min(90vw, 900px); max-height: 86vh; display: flex; flex-direction: column; gap: 10px; padding: 16px; border-radius: 12px; background: var(--dsw-alias-bg-overlay); }
.cwkb-lightbox-image { max-width: 100%; max-height: 68vh; object-fit: contain; border-radius: 8px; background: #000; }
.cwkb-lightbox-bar { display: flex; align-items: center; gap: 12px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.cwkb-lightbox-close { margin-left: auto; }
.cwkb-hidden-input { display: none; }
.cwkb-add { position: relative; }
.cwkb-add-menu { position: absolute; right: 0; top: calc(100% + 4px); z-index: 20; min-width: 168px; display: flex; flex-direction: column; padding: 4px; border-radius: 8px; border: .5px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-overlay); box-shadow: 0 8px 24px rgba(0, 0, 0, .18); }
.cwkb-add-menu button { padding: 7px 10px; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; text-align: left; cursor: pointer; }
.cwkb-add-menu button:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent); }
.cwkb-modal-mask { position: fixed; inset: 0; z-index: 50; display: flex; align-items: center; justify-content: center; padding: 24px; background: rgba(0, 0, 0, .45); }
.cwkb-modal { width: min(92vw, 620px); max-height: 86vh; display: flex; flex-direction: column; border-radius: 12px; border: .5px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary); box-shadow: 0 16px 48px rgba(0, 0, 0, .28); }
.cwkb-modal-head { display: flex; align-items: center; gap: 12px; padding: 14px 16px; border-bottom: .5px solid var(--dsw-alias-border-l2); }
.cwkb-modal-title { margin: 0; font-size: 14px; font-weight: 600; flex: 1 1 auto; }
.cwkb-modal-body { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
.cwkb-modal-foot { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 12px 16px; border-top: .5px solid var(--dsw-alias-border-l2); }
.cwkb-modal-actions { display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
.cwkb-field { display: flex; flex-direction: column; gap: 6px; }
.cwkb-field-label { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cwkb-input, .cwkb-textarea { width: 100%; padding: 8px 10px; border-radius: 8px; border: .5px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; outline: none; }
.cwkb-input:focus, .cwkb-textarea:focus { border-color: var(--dsw-alias-brand-primary); }
.cwkb-textarea { min-height: 220px; resize: vertical; line-height: 1.6; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.cwkb-hint { margin: 0; font-size: 12px; color: var(--dsw-alias-label-secondary); line-height: 1.6; }
/* The knowledge base folder list and its operations. */
.cwkb-kb-wrap { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
.cwkb-kb-toolbar { display: flex; align-items: center; gap: 8px; padding: 12px 16px 0; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cwkb-kb-grid { flex: 1 1 auto; min-height: 0; overflow: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 12px; padding: 16px; align-content: start; }
.cwkb-kb-card { position: relative; display: flex; flex-direction: column; border-radius: 10px; border: .5px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); transition: border-color .15s ease, background .15s ease; }
.cwkb-kb-card:hover { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, transparent); background: var(--dsw-alias-bg-layer-2); }
.cwkb-kb-card-open { display: flex; flex-direction: column; gap: 8px; width: 100%; padding: 14px; border: 0; border-radius: 10px; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.cwkb-row-more { flex: none; width: 26px; height: 26px; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 15px; line-height: 1; cursor: pointer; }
.cwkb-row-more:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 10%, transparent); color: var(--dsw-alias-label-primary); }
.cwkb-kb-card > .cwkb-row-more { position: absolute; top: 10px; right: 10px; }
/* The documents tab: filters, bulk bar, rows and cards. */
.cwkb-filters { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; padding: 0 12px 8px; }
.cwkb-filters .cwkb-panel-select { height: 28px; max-width: 160px; font-size: 12px; }
.cwkb-bulk { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin: 0 12px 8px; padding: 6px 8px; border-radius: 8px; border: .5px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 35%, transparent); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent); font-size: 12px; color: var(--dsw-alias-label-primary); }
.cwkb-row { position: relative; display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 10px; border: 0; border-radius: 8px; background: transparent; color: inherit; font: inherit; text-align: left; }
.cwkb-row:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent); }
.cwkb-row[data-selected="true"] { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); }
.cwkb-row-open { display: flex; align-items: center; gap: 10px; flex: 1 1 auto; min-width: 0; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.cwkb-check { flex: none; width: 14px; height: 14px; accent-color: var(--dsw-alias-brand-primary); cursor: pointer; }
.cwkb-row-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 2px; }
.cwkb-chip-tag { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 35%, transparent); color: var(--dsw-alias-brand-primary); }
.cwkb-chip-button { cursor: pointer; }
.cwkb-chip-button:hover { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary); }
.cwkb-chip-row { display: flex; flex-wrap: wrap; gap: 6px; }
.cwkb-row-menu { position: absolute; right: 8px; top: calc(100% - 4px); z-index: 20; min-width: 168px; display: flex; flex-direction: column; padding: 4px; border-radius: 8px; border: .5px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-overlay); box-shadow: 0 8px 24px rgba(0, 0, 0, .18); }
.cwkb-menu-item { padding: 7px 10px; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; text-align: left; cursor: pointer; }
.cwkb-menu-item:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent); }
.cwkb-menu-item-danger { color: var(--dsw-alias-state-error-primary); }
.cwkb-menu-item-danger:hover { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); }
.cwkb-doc-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: 10px; padding: 4px 4px 12px; }
.cwkb-card { display: flex; flex-direction: column; gap: 6px; padding: 12px; border-radius: 10px; border: .5px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); }
.cwkb-card:hover { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent); }
.cwkb-card[data-selected="true"] { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent); }
.cwkb-card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.cwkb-card-title { border: 0; padding: 0; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; font-weight: 500; text-align: left; cursor: pointer; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cwkb-card-meta { font-size: 11px; color: var(--dsw-alias-label-secondary); }
.cwkb-badge { flex: none; padding: 2px 8px; border-radius: 999px; font-size: 11px; line-height: 16px; border: .5px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); background: transparent; white-space: nowrap; }
.cwkb-badge[data-tone="success"] { color: var(--dsw-alias-state-success-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 40%, transparent); }
.cwkb-badge[data-tone="info"] { color: var(--dsw-alias-brand-primary); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 40%, transparent); }
.cwkb-badge[data-tone="warning"] { color: var(--dsw-alias-state-warning-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-warning-primary) 40%, transparent); }
.cwkb-badge[data-tone="error"] { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, transparent); }
.cwkb-badge[data-tone="danger"] { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 14%, transparent); }
/* The knowledge base dialog and its operations. */
.cwkb-kb-ops { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding-top: 8px; border-top: .5px solid var(--dsw-alias-border-l2); }
.cwkb-panel-button-danger { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, transparent); }
.cwkb-panel-button-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); color: var(--dsw-alias-state-error-primary); }
.cwkb-inline-confirm { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cwkb-field-row { display: flex; align-items: center; gap: 8px; }
.cwkb-tag-list { display: flex; flex-direction: column; gap: 4px; max-height: 220px; overflow: auto; }
.cwkb-tag-item { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 6px; font-size: 13px; cursor: pointer; }
.cwkb-tag-item:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent); }
/* The retrieval tab. */
.cwkb-panel-body-single { flex-direction: column; overflow: auto; padding: 16px 20px 24px; gap: 12px; }
.cwkb-search-bar { display: flex; align-items: center; gap: 8px; }
.cwkb-panel-search-wide { max-width: none; }
.cwkb-hit-list { display: flex; flex-direction: column; gap: 10px; }
.cwkb-hit-count { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cwkb-hit { display: flex; flex-direction: column; gap: 6px; padding: 12px 14px; border-radius: 10px; border: .5px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); }
.cwkb-hit:hover { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent); }
.cwkb-hit-head { display: flex; align-items: center; gap: 8px; }
.cwkb-hit-title { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cwkb-hit-score { font-size: 12px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.cwkb-hit-content { margin: 0; max-height: 132px; overflow: auto; padding: 10px 12px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 20px; white-space: pre-wrap; word-break: break-word; }
@media (max-width: 900px) { .cwkb-panel-body { flex-direction: column; } .cwkb-list-pane { width: 100%; max-height: 42%; border-right: 0; border-bottom: .5px solid var(--dsw-alias-border-l2); } }
`

/** Inject the panel styles once, tagged for the plugin's own teardown. */
function installPanelStyles() {
  if (typeof document === 'undefined')
    return
  const tagId = `${NS}/panel.css`
  if (document.querySelector(`style[data-plugin-css="${tagId}"]`))
    return
  const tag = document.createElement('style')
  tag.dataset.plugin = NS
  tag.dataset.pluginCss = tagId
  tag.textContent = PANEL_CSS
  document.head.appendChild(tag)
}
