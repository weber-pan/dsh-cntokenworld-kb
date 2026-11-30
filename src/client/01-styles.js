/**
 * Styles of the knowledge base panel.
 *
 * Every colour comes from a `--dsw-alias-*` token of the host design system,
 * so the panel follows the host's light and dark themes. The host switches
 * themes with the `data-ds-dark-theme` attribute on `body`; the few colours
 * that need a concrete value per theme (the graph canvas palette) are read
 * from these custom properties at paint time, so they follow the theme too.
 *
 * The file-type badges keep their own colours: they are artwork, like the
 * document icons in the source product.
 */

const PANEL_CSS = `
.cwkb-panel {
  --cwkb-accent: var(--dsw-alias-state-business-primary);
  --cwkb-accent-soft: color-mix(in srgb, var(--dsw-alias-state-business-primary) 16%, transparent);
  --cwkb-accent-line: color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, transparent);
  --cwkb-surface: var(--dsw-alias-card-fill);
  --cwkb-inset: var(--dsw-alias-card-fill);
  --cwkb-field: var(--dsw-specific-input-major, var(--dsw-alias-bg-layer-1));
  --cwkb-graph-edge: rgba(140, 150, 170, .26);
  --cwkb-graph-edge-active: rgba(47, 111, 237, .75);
  --cwkb-graph-label: rgba(60, 68, 84, .85);
  --cwkb-graph-accent: rgba(47, 111, 237, .9);
  --cwkb-type-index: #8b5cf6;
  --cwkb-type-summary: #2f6fed;
  --cwkb-type-entity: #22a06b;
  --cwkb-type-concept: #e8833a;
  --cwkb-type-other: #8b93a7;
  display: flex; flex-direction: column; height: 100%; min-height: 0;
  background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary);
  font-size: 13px;
}
html[data-ds-dark-theme] .cwkb-panel,
body[data-ds-dark-theme] .cwkb-panel {
  --cwkb-graph-edge: rgba(173, 181, 199, .26);
  --cwkb-graph-edge-active: rgba(122, 170, 255, .8);
  --cwkb-graph-label: rgba(233, 236, 243, .88);
  --cwkb-graph-accent: rgba(122, 170, 255, .9);
  --cwkb-type-index: #a78bfa;
  --cwkb-type-summary: #60a5fa;
  --cwkb-type-entity: #34d399;
  --cwkb-type-concept: #fb923c;
  --cwkb-type-other: #94a3b8;
}
.cwkb-panel-header { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 10px 16px; border-bottom: .5px solid var(--dsw-alias-border-l2); }
.cwkb-panel-title { font-size: 14px; font-weight: 600; margin: 0; white-space: nowrap; }
.cwkb-panel-select { appearance: none; -webkit-appearance: none; height: 30px; max-width: 260px; padding: 0 24px 0 10px; border-radius: var(--dsw-radius-sm); border: .5px solid var(--dsw-alias-border-l2); background-color: var(--dsw-alias-bg-layer-1); background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12' fill='none'%3E%3Cpath d='M3 4.5L6 7.5L9 4.5' stroke='%2381858C' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 6px center; background-size: 12px 12px; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; cursor: pointer; }
.cwkb-panel-search { height: 30px; min-width: 180px; flex: 1 1 220px; max-width: 420px; padding: 0 10px; border-radius: var(--dsw-radius-sm); border: .5px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; }
.cwkb-panel-search::placeholder { color: var(--dsw-alias-label-tertiary); }
.cwkb-panel-search:focus-visible, .cwkb-panel-select:focus-visible, .cwkb-input:focus-visible, .cwkb-textarea:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.cwkb-panel-search:focus, .cwkb-panel-select:focus { border-color: var(--cwkb-accent); }
.cwkb-panel-spacer { flex: 1 1 auto; }
.cwkb-panel-button { height: 30px; padding: 0 12px; border-radius: var(--dsw-radius-sm); border: .5px solid var(--dsw-alias-border-l3); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
.cwkb-panel-button:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.cwkb-panel-button:disabled { opacity: .5; cursor: not-allowed; }
.cwkb-panel-button-primary { background: var(--dsw-alias-button-primary-fill); border-color: transparent; color: var(--dsw-alias-label-primary-foreground); }
.cwkb-panel-button-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); }
.cwkb-kb-card-head { display: flex; align-items: center; gap: 8px; min-width: 0; }
.cwkb-kb-icon { flex: none; color: var(--cwkb-accent); }
.cwkb-kb-name { font-size: 14px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cwkb-kb-desc { font-size: 12px; color: var(--dsw-alias-label-secondary); line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 18px; }
.cwkb-kb-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 2px; }
.cwkb-kb-count { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cwkb-kb-badge { font-size: 11px; line-height: 1; padding: 3px 6px; border-radius: var(--dsw-radius-xs); border: .5px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary); }
.cwkb-kb-badge[data-key="wiki"] { color: var(--cwkb-accent); border-color: var(--cwkb-accent-line); }
.cwkb-kb-badge[data-key="graph"] { color: var(--dsw-alias-state-success-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 40%, transparent); }
.cwkb-tabs { display: flex; align-items: stretch; gap: 2px; padding: 0 16px; border-bottom: .5px solid var(--dsw-alias-border-l2); }
.cwkb-tab { position: relative; height: 38px; padding: 0 14px; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 13px; cursor: pointer; }
.cwkb-tab:hover { color: var(--dsw-alias-label-primary); }
.cwkb-tab[aria-selected="true"] { color: var(--dsw-alias-label-primary); font-weight: 600; }
.cwkb-tab[aria-selected="true"]::after { content: ""; position: absolute; left: 10px; right: 10px; bottom: 0; height: 2px; border-radius: 2px 2px 0 0; background: var(--cwkb-accent); }
.cwkb-detail-tabs { flex: none; padding: 0 20px; }
.cwkb-detail-tab-body { padding-top: 16px; }
.cwkb-panel-body { flex: 1 1 auto; min-height: 0; display: flex; }
.cwkb-list-pane { width: 340px; flex: none; display: flex; flex-direction: column; min-height: 0; border-right: .5px solid var(--dsw-alias-border-l2); }
.cwkb-list-pane-wide { width: 300px; }
.cwkb-list-head { display: flex; align-items: center; gap: 8px; padding: 10px 12px 8px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cwkb-list-scroll { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 0 8px 8px; }
.cwkb-row { display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 10px; border: 0; border-radius: var(--dsw-radius-sm); background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.cwkb-row:hover { background: var(--dsw-alias-interactive-bg-hover); }
.cwkb-row[aria-selected="true"] { background: var(--cwkb-accent-soft); }
.cwkb-row-main { min-width: 0; flex: 1 1 auto; display: flex; flex-direction: column; gap: 2px; }
.cwkb-row-title { color: var(--dsw-alias-label-primary); font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cwkb-row-meta { color: var(--dsw-alias-label-secondary); font-size: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cwkb-file-icon { flex: none; width: 34px; height: 40px; border-radius: var(--dsw-radius-xs); display: flex; align-items: center; justify-content: center; font-size: 9px; font-weight: 700; letter-spacing: .2px; color: #fff; background: #8b93a7; }
.cwkb-file-icon[data-kind="doc"] { background: #2b6cb0; }
.cwkb-file-icon[data-kind="pdf"] { background: #c53030; }
.cwkb-file-icon[data-kind="sheet"] { background: #2f855a; }
.cwkb-file-icon[data-kind="slides"] { background: #c05621; }
.cwkb-file-icon[data-kind="text"] { background: #44546a; }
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
.cwkb-meta-value { color: var(--dsw-alias-label-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cwkb-summary-text { margin: 0; padding: 12px 14px; border-radius: var(--dsw-radius-sm); border: .5px solid var(--dsw-alias-border-l1); background: var(--cwkb-inset); color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 21px; white-space: pre-wrap; }
.cwkb-preview-image { display: block; max-width: 100%; max-height: 520px; margin: 0 auto 16px; border-radius: var(--dsw-radius-sm); background: var(--dsw-alias-bg-layer-2); }
.cwkb-preview-frame { display: block; width: 100%; height: 540px; margin: 0 0 16px; border: .5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm); background: var(--cwkb-inset); }
.cwkb-preview-text { margin: 0 0 16px; padding: 12px 14px; max-height: 520px; overflow: auto; border-radius: var(--dsw-radius-sm); border: .5px solid var(--dsw-alias-border-l1); background: var(--cwkb-inset); color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 21px; white-space: pre-wrap; word-break: break-word; }
.cwkb-preview-docx { margin: 0 0 16px; max-height: 540px; overflow: auto; border: .5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm); background: var(--dsw-alias-bg-document-preview, var(--cwkb-inset)); }
.cwkb-preview-docx-styles { display: none; }
.cwkb-preview-docx-body { padding: 8px; }
.cwkb-preview-docx-body .docx-wrapper { background: transparent; padding: 0; }
.cwkb-preview-docx-body .docx-wrapper > section.docx { box-shadow: none; margin: 0 0 12px; border-radius: var(--dsw-radius-xs); }
.cwkb-chunk { margin: 0 0 12px; padding: 10px 12px; border-left: 2px solid var(--dsw-alias-border-l3); background: var(--cwkb-inset); border-radius: 0 var(--dsw-radius-sm) var(--dsw-radius-sm) 0; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 21px; white-space: pre-wrap; word-break: break-word; }
.cwkb-wiki-heading { margin: 18px 0 8px; font-size: 15px; font-weight: 600; line-height: 24px; }
.cwkb-wiki-paragraph { margin: 0 0 10px; font-size: 13px; line-height: 22px; color: var(--dsw-alias-label-primary); }
.cwkb-wiki-list { margin: 0 0 12px; padding-left: 20px; font-size: 13px; line-height: 22px; color: var(--dsw-alias-label-primary); }
.cwkb-wiki-link { border: 0; padding: 0; background: transparent; color: var(--dsw-alias-link); font: inherit; font-size: inherit; cursor: pointer; text-decoration: underline; text-underline-offset: 2px; }
.cwkb-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 12px 10px; }
.cwkb-chip { padding: 3px 10px; border-radius: 999px; border: .5px solid var(--dsw-alias-border-l2); background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; }
.cwkb-chip:hover { border-color: var(--dsw-alias-border-l3); color: var(--dsw-alias-label-primary); }
.cwkb-chip[aria-pressed="true"] { border-color: var(--cwkb-accent); color: var(--dsw-alias-label-primary); background: var(--cwkb-accent-soft); }
.cwkb-pager { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-top: .5px solid var(--dsw-alias-border-l2); font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cwkb-notice { margin: 12px; padding: 12px 14px; border-radius: var(--dsw-radius-sm); border: .5px solid var(--dsw-alias-border-l1); background: var(--cwkb-inset); color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.cwkb-notice[data-kind="error"] { border-color: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-state-error-primary); }
.cwkb-center { display: flex; align-items: center; justify-content: center; height: 100%; padding: 32px; color: var(--dsw-alias-label-secondary); font-size: 13px; text-align: center; }
.cwkb-graph-wrap { position: relative; flex: 1 1 auto; min-height: 0; overflow: hidden; }
.cwkb-graph-canvas { display: block; width: 100%; height: 100%; cursor: grab; }
.cwkb-graph-canvas:active { cursor: grabbing; }
.cwkb-graph-legend { position: absolute; left: 16px; bottom: 16px; display: flex; flex-direction: column; gap: 6px; padding: 10px 12px; border-radius: var(--dsw-radius-md); border: 0; background: var(--dsw-specific-menu); backdrop-filter: var(--dsw-menu-backdrop-filter); --dsw-elevation-stroke-color: var(--dsw-alias-border-l2); box-shadow: var(--dsw-elevation-prominent); font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cwkb-graph-legend-row { display: flex; align-items: center; gap: 8px; }
.cwkb-graph-dot { width: 9px; height: 9px; border-radius: 50%; flex: none; }
.cwkb-graph-toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 10px 16px; border-bottom: .5px solid var(--dsw-alias-border-l2); }
.cwkb-graph-tip { position: absolute; padding: 6px 10px; border-radius: var(--dsw-radius-sm); border: 0; background: var(--dsw-alias-tooltip-bg); color: var(--dsw-alias-tooltip-label); font-size: 12px; pointer-events: none; white-space: nowrap; transform: translate(-50%, -140%); }
.cwkb-gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: 12px; padding: 16px 20px 24px; }
.cwkb-gallery-item { border: .5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); overflow: hidden; background: var(--cwkb-surface); cursor: pointer; text-align: left; padding: 0; font: inherit; color: inherit; }
.cwkb-gallery-item:hover { border-color: var(--cwkb-accent-line); }
.cwkb-gallery-image { width: 100%; height: 120px; object-fit: cover; display: block; background: var(--dsw-alias-bg-layer-2); }
.cwkb-gallery-caption { padding: 8px 10px; font-size: 12px; color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cwkb-lightbox { position: fixed; inset: 0; z-index: 40; display: flex; align-items: center; justify-content: center; background: var(--dsw-alias-bg-mask-photo); }
.cwkb-lightbox-inner { max-width: min(90vw, 900px); max-height: 86vh; display: flex; flex-direction: column; gap: 10px; padding: 16px; border-radius: var(--dsw-radius-lg); border: 0; background: var(--dsw-alias-bg-layer-2); --dsw-elevation-stroke-color: var(--dsw-alias-border-l2); box-shadow: var(--dsw-elevation-prominent); }
.cwkb-lightbox-image { max-width: 100%; max-height: 68vh; object-fit: contain; border-radius: var(--dsw-radius-sm); background: #000; }
.cwkb-lightbox-bar { display: flex; align-items: center; gap: 12px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.cwkb-lightbox-close { margin-left: auto; }
.cwkb-hidden-input { display: none; }
.cwkb-add { position: relative; }
.cwkb-add-menu { position: absolute; right: 0; top: calc(100% + 4px); z-index: 20; min-width: 168px; display: flex; flex-direction: column; padding: 4px; border-radius: var(--dsw-radius-lg); border: 0; background: var(--dsw-specific-menu); backdrop-filter: var(--dsw-menu-backdrop-filter); --dsw-elevation-stroke-color: var(--dsw-alias-border-l2); box-shadow: var(--dsw-elevation-prominent); }
.cwkb-add-menu button { padding: 7px 10px; border: 0; border-radius: var(--dsw-radius-xs); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; text-align: left; cursor: pointer; }
.cwkb-add-menu button:hover { background: var(--dsw-alias-interactive-bg-hover); }
.cwkb-modal-mask { position: fixed; inset: 0; z-index: 50; display: flex; align-items: center; justify-content: center; padding: 24px; background: var(--dsw-alias-bg-mask-1); backdrop-filter: var(--dsw-mask-blur); }
.cwkb-modal { width: min(92vw, 620px); max-height: 86vh; display: flex; flex-direction: column; border-radius: var(--dsw-radius-panel); border: 0; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); --dsw-elevation-stroke-color: var(--dsw-alias-border-l2); box-shadow: var(--dsw-elevation-prominent); }
.cwkb-modal-head { display: flex; align-items: center; gap: 12px; padding: 14px 16px; border-bottom: .5px solid var(--dsw-alias-border-l2); }
.cwkb-modal-title { margin: 0; font-size: 14px; font-weight: 600; flex: 1 1 auto; }
.cwkb-modal-body { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2); --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2); }
.cwkb-modal-foot { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 12px 16px; border-top: .5px solid var(--dsw-alias-border-l2); }
.cwkb-modal-actions { display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
.cwkb-field { display: flex; flex-direction: column; gap: 6px; }
.cwkb-field-label { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cwkb-input, .cwkb-textarea { width: 100%; padding: 8px 10px; border-radius: var(--dsw-radius-sm); border: .5px solid var(--dsw-alias-border-l2); background: var(--cwkb-field); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; }
.cwkb-input::placeholder, .cwkb-textarea::placeholder { color: var(--dsw-alias-label-tertiary); }
.cwkb-input:focus, .cwkb-textarea:focus { border-color: var(--cwkb-accent); }
.cwkb-textarea { min-height: 220px; resize: vertical; line-height: 1.6; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.cwkb-hint { margin: 0; font-size: 12px; color: var(--dsw-alias-label-secondary); line-height: 1.6; }
/* The knowledge base folder list and its operations. */
.cwkb-kb-wrap { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
.cwkb-kb-toolbar { display: flex; align-items: center; gap: 8px; padding: 12px 16px 0; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cwkb-kb-grid { flex: 1 1 auto; min-height: 0; overflow: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 12px; padding: 16px; align-content: start; }
.cwkb-kb-card { position: relative; display: flex; flex-direction: column; border-radius: var(--dsw-radius-md); border: .5px solid var(--dsw-alias-border-l2); background: var(--cwkb-surface); transition: border-color .15s ease, background .15s ease; }
.cwkb-kb-card:hover { border-color: var(--cwkb-accent-line); background: var(--dsw-alias-card-fill-hover); }
.cwkb-kb-card-open { display: flex; flex-direction: column; gap: 8px; width: 100%; padding: 14px; border: 0; border-radius: var(--dsw-radius-md); background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.cwkb-row-more { flex: none; width: 26px; height: 26px; border: 0; border-radius: var(--dsw-radius-xs); background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 15px; line-height: 1; cursor: pointer; }
.cwkb-row-more:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.cwkb-kb-card > .cwkb-row-more { position: absolute; top: 10px; right: 10px; }
/* The documents tab: filters, bulk bar, rows and cards. */
.cwkb-filters { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; padding: 0 12px 8px; }
.cwkb-filters .cwkb-panel-select { height: 28px; max-width: 160px; font-size: 12px; }
.cwkb-bulk { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin: 0 12px 8px; padding: 6px 8px; border-radius: var(--dsw-radius-sm); border: .5px solid var(--cwkb-accent-line); background: var(--cwkb-accent-soft); font-size: 12px; color: var(--dsw-alias-label-primary); }
.cwkb-row { position: relative; display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 10px; border: 0; border-radius: var(--dsw-radius-sm); background: transparent; color: inherit; font: inherit; text-align: left; }
.cwkb-row:hover { background: var(--dsw-alias-interactive-bg-hover); }
.cwkb-row[data-selected="true"] { background: var(--cwkb-accent-soft); }
.cwkb-row-open { display: flex; align-items: center; gap: 10px; flex: 1 1 auto; min-width: 0; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.cwkb-check { flex: none; width: 14px; height: 14px; accent-color: var(--cwkb-accent); cursor: pointer; }
.cwkb-row-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 2px; }
.cwkb-chip-tag { border-color: var(--cwkb-accent-line); color: var(--cwkb-accent); }
.cwkb-chip-button { cursor: pointer; }
.cwkb-chip-button:hover { border-color: var(--cwkb-accent); color: var(--dsw-alias-label-primary); }
.cwkb-chip-row { display: flex; flex-wrap: wrap; gap: 6px; }
.cwkb-row-menu { position: absolute; right: 8px; top: calc(100% - 4px); z-index: 20; min-width: 168px; display: flex; flex-direction: column; padding: 4px; border-radius: var(--dsw-radius-lg); border: 0; background: var(--dsw-specific-menu); backdrop-filter: var(--dsw-menu-backdrop-filter); --dsw-elevation-stroke-color: var(--dsw-alias-border-l2); box-shadow: var(--dsw-elevation-prominent); }
.cwkb-menu-item { padding: 7px 10px; border: 0; border-radius: var(--dsw-radius-xs); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; text-align: left; cursor: pointer; }
.cwkb-menu-item:hover { background: var(--dsw-alias-interactive-bg-hover); }
.cwkb-menu-item-danger { color: var(--dsw-alias-state-error-primary); }
.cwkb-menu-item-danger:hover { background: var(--dsw-alias-interactive-bg-hover-danger); }
.cwkb-doc-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: 10px; padding: 4px 4px 12px; }
.cwkb-card { display: flex; flex-direction: column; gap: 6px; padding: 12px; border-radius: var(--dsw-radius-md); border: .5px solid var(--dsw-alias-border-l2); background: var(--cwkb-surface); }
.cwkb-card:hover { border-color: var(--cwkb-accent-line); }
.cwkb-card[data-selected="true"] { border-color: var(--cwkb-accent); background: var(--cwkb-accent-soft); }
.cwkb-card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.cwkb-card-title { border: 0; padding: 0; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; font-weight: 500; text-align: left; cursor: pointer; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cwkb-card-meta { font-size: 11px; color: var(--dsw-alias-label-secondary); }
.cwkb-badge { flex: none; padding: 2px 8px; border-radius: 999px; font-size: 11px; line-height: 16px; border: .5px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary); background: transparent; white-space: nowrap; }
.cwkb-badge[data-tone="success"] { color: var(--dsw-alias-state-success-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 40%, transparent); }
.cwkb-badge[data-tone="info"] { color: var(--cwkb-accent); border-color: var(--cwkb-accent-line); }
.cwkb-badge[data-tone="warning"] { color: var(--dsw-alias-state-warn-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 40%, transparent); }
.cwkb-badge[data-tone="error"] { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, transparent); }
.cwkb-badge[data-tone="danger"] { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 14%, transparent); }
/* The knowledge base dialog and its operations. */
.cwkb-kb-ops { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding-top: 8px; border-top: .5px solid var(--dsw-alias-border-l2); }
.cwkb-panel-button-danger { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, transparent); }
.cwkb-panel-button-danger:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover-danger); color: var(--dsw-alias-state-error-primary); }
.cwkb-inline-confirm { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cwkb-field-row { display: flex; align-items: center; gap: 8px; }
.cwkb-tag-list { display: flex; flex-direction: column; gap: 4px; max-height: 220px; overflow: auto; }
.cwkb-tag-item { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: var(--dsw-radius-xs); font-size: 13px; cursor: pointer; }
.cwkb-tag-item:hover { background: var(--dsw-alias-interactive-bg-hover); }
/* The retrieval tab. */
.cwkb-panel-body-single { flex-direction: column; overflow: auto; padding: 16px 20px 24px; gap: 12px; }
.cwkb-search-bar { display: flex; align-items: center; gap: 8px; }
.cwkb-panel-search-wide { max-width: none; }
.cwkb-hit-list { display: flex; flex-direction: column; gap: 10px; }
.cwkb-hit-count { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cwkb-hit { display: flex; flex-direction: column; gap: 6px; padding: 12px 14px; border-radius: var(--dsw-radius-md); border: .5px solid var(--dsw-alias-border-l2); background: var(--cwkb-surface); }
.cwkb-hit:hover { border-color: var(--cwkb-accent-line); }
.cwkb-hit-head { display: flex; align-items: center; gap: 8px; }
.cwkb-hit-title { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cwkb-hit-score { font-size: 12px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.cwkb-hit-content { margin: 0; max-height: 132px; overflow: auto; padding: 10px 12px; border-radius: var(--dsw-radius-sm); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 20px; white-space: pre-wrap; word-break: break-word; }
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
