/**
 * The knowledge base panel's own layout and features.
 *
 * The tokens and the primitives live in `02-design.js`; this sheet only says
 * how the panel arranges them. Every rule here is scoped to a surface the panel
 * draws, so nothing in it leaks into the settings form, the composer picker or
 * the microphone dock.
 */

/**
 * The panel's stylesheet: layout first, then one section per feature.
 */
const PANEL_CSS = `
/* ------------------------------------------------------------------ *
 * 1. Layout
 * ------------------------------------------------------------------ */
.cwkb-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--cwkb-bg);
  color: var(--cwkb-text);
  font-family: var(--cwkb-font);
  font-size: var(--cwkb-fs-ui);
  line-height: var(--cwkb-lh-ui);
  -webkit-font-smoothing: antialiased;
}
.cwkb-panel *,
.cwkb-panel *::before,
.cwkb-panel *::after { box-sizing: border-box; }

.cwkb-panel-header {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: var(--cwkb-s-2);
  min-height: 52px;
  padding: var(--cwkb-s-2) var(--cwkb-s-4);
  border-bottom: 1px solid var(--cwkb-hairline);
  background: var(--cwkb-bg);
}
.cwkb-panel-title {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: none;
  margin: 0;
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-display);
  font-weight: var(--cwkb-fw-semibold);
  line-height: var(--cwkb-lh-display);
  letter-spacing: var(--cwkb-track-display);
  white-space: nowrap;
}
.cwkb-panel-title > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cwkb-panel-spacer { flex: 1 1 auto; min-width: var(--cwkb-s-2); }
.cwkb-panel-actions { display: flex; align-items: center; gap: 6px; flex: none; }

/* Tabs. The current tab is heavier and carries the only accent line in the
   header, so the eye finds it without reading. The icon says which kind of
   thing the tab holds and the count says how much of it there is: a tab row
   that only names five nouns makes the user open each one to find out. */
.cwkb-tabs {
  display: flex;
  align-items: center;
  gap: 2px;
  min-height: 40px;
  padding: 0 var(--cwkb-s-4);
  border-bottom: 1px solid var(--cwkb-hairline);
  background: var(--cwkb-bg);
}
.cwkb-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 10px;
  border: 0;
  background: transparent;
  color: var(--cwkb-text-2);
  font: inherit;
  font-size: var(--cwkb-fs-ui);
  font-weight: var(--cwkb-fw-regular);
  cursor: pointer;
  transition: color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-tab svg { flex: none; opacity: .8; }
.cwkb-tab:hover { color: var(--cwkb-text); }
.cwkb-tab[aria-selected="true"] { color: var(--cwkb-text); font-weight: var(--cwkb-fw-semibold); }
.cwkb-tab[aria-selected="true"] svg { opacity: 1; }
.cwkb-tab[aria-selected="true"]::after {
  content: "";
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: -1px;
  height: 2px;
  border-radius: 2px 2px 0 0;
  background: var(--cwkb-accent);
  transform-origin: left center;
  animation: cwkb-grow 150ms var(--cwkb-ease);
}

.cwkb-panel-body { display: flex; flex: 1 1 auto; min-height: 0; overflow: hidden; }
/* One pane only: the list takes the whole body instead of sitting beside a
   detail pane that is not there. */
.cwkb-panel-body-single > .cwkb-list-pane { flex: 1 1 auto; width: auto; border-right: 0; }
/* The list pane is a share of the panel, not a fixed 420px: a fixed width
   crowds the detail pane on a small window and wastes it on a large one. The
   clamp keeps it wide enough for two filter columns and narrow enough that the
   preview still reads as the main thing. */
.cwkb-list-pane {
  display: flex;
  flex-direction: column;
  flex: none;
  width: clamp(300px, 32%, 420px);
  min-width: 0;
  border-right: 1px solid var(--cwkb-hairline);
}
.cwkb-list-pane-wide { width: auto; flex: 1 1 auto; border-right: 0; }
/* Count on the left, actions on the right, one line. Stacking them vertically
   cost a whole row of height for nothing. */
.cwkb-list-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px var(--cwkb-s-2);
  min-height: 48px;
  padding: var(--cwkb-s-2) var(--cwkb-s-3);
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
  font-variant-numeric: tabular-nums;
}
.cwkb-list-head-row { display: flex; align-items: center; gap: var(--cwkb-s-2); min-width: 0; }
/* The wiki sections: 全部 / 知识 / 摘要 / 实体 / 概念 / 综述 / 对比, like the
   official wiki browser. Counts come from the stats call, so a section with
   no pages still shows what the knowledge base holds. */
.cwkb-wiki-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 0 var(--cwkb-s-3) var(--cwkb-s-2);
}
.cwkb-wiki-tab {
  padding: var(--cwkb-s-1) var(--cwkb-s-3);
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-pill);
  background: none;
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-meta);
  font-variant-numeric: tabular-nums;
  cursor: pointer;
}
.cwkb-wiki-tab:hover { background: var(--dsw-alias-fill-l3, var(--cwkb-fill-hover)); }
.cwkb-wiki-tab[aria-pressed='true'] {
  border-color: var(--cwkb-accent);
  background: var(--cwkb-accent-soft);
  color: var(--cwkb-accent);
}
/* The index tree: one section per group, expandable like the official wiki
   browser, so a knowledge base is walked layer by layer. */
.cwkb-wiki-group { border-bottom: 1px solid var(--cwkb-hairline); }
.cwkb-wiki-group:last-child { border-bottom: none; }
/* The official-style directory: an index entry, then 知识/摘要 mode tabs. */
.cwkb-wiki-index-entry {
  display: flex;
  align-items: center;
  gap: 8px;
  width: calc(100% - var(--cwkb-s-3) * 2);
  margin: var(--cwkb-s-2) var(--cwkb-s-3) 0;
  padding: var(--cwkb-s-2) var(--cwkb-s-3);
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-control);
  background: var(--cwkb-surface);
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-ui);
  font-weight: var(--cwkb-fw-medium);
  text-align: left;
  cursor: pointer;
  transition: background-color var(--cwkb-dur-fast) var(--cwkb-ease),
    border-color var(--cwkb-dur-fast) var(--cwkb-ease);
}
.cwkb-wiki-index-entry:hover { background: var(--cwkb-hover); border-color: var(--cwkb-line-strong); }
.cwkb-wiki-index-entry.active {
  border-color: var(--cwkb-accent-line);
  background: var(--cwkb-accent-wash);
  color: var(--cwkb-accent-ink);
  font-weight: var(--cwkb-fw-semibold);
}
.cwkb-wiki-index-icon { display: flex; flex: none; color: var(--cwkb-text-3); }
.cwkb-wiki-index-entry.active .cwkb-wiki-index-icon { color: var(--cwkb-accent); }
/* The two modes of the wiki browser: 知识 and 摘要. They are two views of the
   same base, so they are a segmented control rather than two buttons — the
   group reads as one object with a position. The position is the mark: a
   filled amber bar under the current mode, never a filled amber block, which
   would weigh as much as the content it labels. */
.cwkb-wiki-mode-tabs {
  display: flex;
  gap: var(--cwkb-s-4);
  margin: var(--cwkb-s-3) var(--cwkb-s-3) 0;
  border-bottom: 1px solid var(--cwkb-hairline);
}
.cwkb-wiki-mode-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
  padding: var(--cwkb-s-2) 0 calc(var(--cwkb-s-2) - 2px);
  border: none;
  background: none;
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-ui);
  font-weight: var(--cwkb-fw-medium);
  letter-spacing: .01em;
  line-height: 1.2;
  white-space: nowrap;
  cursor: pointer;
  transition: color var(--cwkb-dur-fast) var(--cwkb-ease);
}
.cwkb-wiki-mode-tab:hover { color: var(--cwkb-text); }
.cwkb-wiki-mode-tab::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 2px;
  border-radius: 2px 2px 0 0;
  background: transparent;
  transition: background-color var(--cwkb-dur-fast) var(--cwkb-ease);
}
.cwkb-wiki-mode-tab.active { color: var(--cwkb-text); font-weight: var(--cwkb-fw-semibold); }
.cwkb-wiki-mode-tab.active::after { background: var(--cwkb-accent); }
/* The count is a figure, so it is set in tabular numerals and never wraps. */
.cwkb-wiki-mode-tab .cwkb-count { margin-left: 1px; }
.cwkb-wiki-mode-tab.active .cwkb-count {
  background: var(--cwkb-accent-wash);
  color: var(--cwkb-accent-ink);
}
.cwkb-wiki-group-head {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 9px var(--cwkb-s-3);
  border: none;
  background: none;
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-ui);
  font-weight: var(--cwkb-fw-semibold);
  letter-spacing: .01em;
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
  transition: background-color var(--cwkb-dur-fast) var(--cwkb-ease);
}
.cwkb-wiki-group-head:hover { background: var(--cwkb-hover); }
/* The caret is an icon, not a character: it sits on the same optical line as
   the title and keeps the group's own size next to it, so a section reads as
   a row of things rather than a heading. */
.cwkb-wiki-caret {
  display: flex;
  flex: none;
  color: var(--cwkb-text-3);
  transition: color var(--cwkb-dur-fast) var(--cwkb-ease),
    transform var(--cwkb-dur-fast) var(--cwkb-ease);
}
.cwkb-wiki-group-head:hover .cwkb-wiki-caret { color: var(--cwkb-text-2); }
.cwkb-wiki-group-head .cwkb-row-meta { margin-left: auto; font-variant-numeric: tabular-nums; }
.cwkb-wiki-group-item { padding-left: 30px; }
/* The wiki tab's extras over the shared list/detail panes: the search box
   under the type tabs, the group chips of the unselected detail, and the
   article header of the selected page. */
/* The search box of the wiki list. The magnifier is part of the field, not a
   button beside it: it says what the field does before anything is typed, and
   it gives the eye a target the moment the list opens. */
.cwkb-wiki-search {
  position: relative;
  display: flex;
  align-items: center;
  padding: var(--cwkb-s-2) var(--cwkb-s-3) 0;
}
.cwkb-wiki-search-icon {
  position: absolute;
  left: calc(var(--cwkb-s-3) + 8px);
  display: flex;
  color: var(--cwkb-text-4);
  pointer-events: none;
  transition: color var(--cwkb-dur-fast) var(--cwkb-ease);
}
.cwkb-wiki-search input {
  width: 100%;
  box-sizing: border-box;
  height: 30px;
  padding: 0 10px 0 30px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  background: var(--cwkb-field);
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-ui);
  transition: border-color var(--cwkb-dur-fast) var(--cwkb-ease),
    box-shadow var(--cwkb-dur-fast) var(--cwkb-ease);
}
.cwkb-wiki-search input::placeholder { color: var(--cwkb-text-4); }
.cwkb-wiki-search input:hover { border-color: var(--cwkb-line-strong); }
.cwkb-wiki-search input:focus {
  outline: none;
  border-color: var(--cwkb-accent);
  box-shadow: 0 0 0 3px var(--cwkb-accent-wash);
}
.cwkb-wiki-search:focus-within .cwkb-wiki-search-icon { color: var(--cwkb-accent-ink); }
.cwkb-wiki-empty-detail { padding: var(--cwkb-s-5) var(--cwkb-s-6); overflow: auto; }
.cwkb-wiki-empty-detail > p:first-child { margin-top: 0; color: var(--cwkb-text-3); }
.cwkb-wiki-groups { display: flex; flex-direction: column; gap: var(--cwkb-s-4); margin-top: var(--cwkb-s-3); }
.cwkb-wiki-group-section { border: 1px solid var(--cwkb-hairline); border-radius: var(--cwkb-r-card); padding: var(--cwkb-s-3); background: var(--cwkb-well); }
.cwkb-wiki-group-title { margin: 0 0 var(--cwkb-s-2); font-size: var(--cwkb-fs-ui); font-weight: 600; color: var(--cwkb-text); }
.cwkb-wiki-group-list { display: flex; flex-wrap: wrap; gap: 6px; }
.cwkb-wiki-group-list .cwkb-wiki-group-item {
  padding: 4px 10px;
  border: 1px solid var(--cwkb-hairline);
  border-radius: 999px;
  background: var(--cwkb-surface, transparent);
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-meta);
  cursor: pointer;
}
.cwkb-wiki-group-list .cwkb-wiki-group-item:hover { border-color: var(--cwkb-accent); color: var(--cwkb-accent); }
.cwkb-wiki-detail-loading { display: flex; align-items: center; justify-content: center; flex: 1; }
/* The wiki mounts its detail directly under .cwkb-detail-pane, which has no
 * padding of its own: give the article its own padded, scrollable well so the
 * text does not hug the pane edge. */
.cwkb-detail-pane > .cwkb-wiki-article,
.cwkb-detail-pane > .cwkb-wiki-empty-detail,
.cwkb-detail-pane > .cwkb-wiki-detail-loading,
.cwkb-detail-pane > .cwkb-empty {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: var(--cwkb-s-5) var(--cwkb-s-6) var(--cwkb-s-8);
}
.cwkb-detail-pane > .cwkb-wiki-detail-loading { display: flex; align-items: center; justify-content: center; }
.cwkb-detail-pane > .cwkb-empty { min-height: 100%; }
.cwkb-wiki-article { max-width: 72ch; }
.cwkb-wiki-article-head { margin-bottom: var(--cwkb-s-4); border-bottom: 1px solid var(--cwkb-hairline); padding-bottom: var(--cwkb-s-3); }
.cwkb-wiki-article-title h2 { margin: 0 0 var(--cwkb-s-1); color: var(--cwkb-text); font-size: var(--cwkb-fs-article); font-weight: var(--cwkb-fw-semibold); letter-spacing: -0.015em; line-height: 1.3; }
.cwkb-wiki-article-subtitle { margin: 0; color: var(--cwkb-text-3); }
.cwkb-wiki-article-meta { display: flex; flex-wrap: wrap; gap: var(--cwkb-s-2); align-items: center; margin-top: var(--cwkb-s-2); color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); }
.cwkb-wiki-article-path {
  min-width: 0;
  overflow: hidden;
  max-width: 40ch;
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cwkb-wiki-article-updated { color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); font-variant-numeric: tabular-nums; }
.cwkb-wiki-type-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border: 1px dashed color-mix(in srgb, var(--cwkb-type-color, var(--cwkb-accent)) 42%, transparent);
  border-radius: var(--cwkb-r-tag);
  background: color-mix(in srgb, var(--cwkb-type-color, var(--cwkb-accent)) 11%, transparent);
  color: var(--cwkb-type-color, var(--cwkb-accent));
  font-family: var(--cwkb-font-mono);
  font-size: var(--cwkb-fs-tag);
  font-weight: var(--cwkb-fw-semibold);
  letter-spacing: .04em;
  line-height: 1.55;
  white-space: nowrap;
}
.cwkb-wiki-type-badge .cwkb-icon { flex: none; opacity: .9; }
/* The tools row: the filter toggle on the left, the arrangement controls on the
   right. It is its own row so the primary action never shares a line with six
   controls in a 300–420 px column. */
.cwkb-list-tools {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 0 var(--cwkb-s-3) var(--cwkb-s-2);
}
/* The filters are no longer a permanent block of four selects: the pane is
   300–420 px wide, so four of them cost two rows of height on every visit and
   only one of them is ever used. They now live behind a toggle and stack in a
   single column, where each label has the room to say what it filters. */
.cwkb-filters {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--cwkb-s-2);
  min-width: 0;
}
.cwkb-filter-row { display: grid; grid-template-columns: 72px minmax(0, 1fr); align-items: center; gap: var(--cwkb-s-2); min-width: 0; }
.cwkb-filter-row > label { color: var(--cwkb-text-2); font-size: var(--cwkb-fs-meta); line-height: var(--cwkb-lh-ui); }
.cwkb-filter-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--cwkb-s-2);
  padding-top: var(--cwkb-s-2);
  border-top: 1px solid var(--cwkb-hairline);
}
.cwkb-filter-foot > .cwkb-hint { min-width: 0; flex: 1 1 auto; }
/* The conditions that are in force, shown whether or not the panel is open, so
   a filtered list never looks like a short list. */
.cwkb-active-filters { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 0 var(--cwkb-s-3) var(--cwkb-s-2); min-width: 0; }
.cwkb-list-tools { display: flex; align-items: center; gap: 6px; min-width: 0; }
/* An empty state that is the whole point of a scroll area should sit in the
   middle of it, not hug the top. The scroll containers are block boxes, so
   flex on the empty state alone cannot stretch it. */
.cwkb-list-scroll > .cwkb-empty,
.cwkb-detail-scroll > .cwkb-empty { min-height: 100%; }
.cwkb-list-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 0 var(--cwkb-s-2) var(--cwkb-s-3); }
.cwkb-list-scroll::-webkit-scrollbar,
.cwkb-detail-scroll::-webkit-scrollbar,
.cwkb-modal-body::-webkit-scrollbar { width: 8px; }
.cwkb-list-scroll::-webkit-scrollbar-thumb,
.cwkb-detail-scroll::-webkit-scrollbar-thumb,
.cwkb-modal-body::-webkit-scrollbar-thumb {
  border: 2px solid transparent;
  border-radius: var(--cwkb-r-card);
  background: var(--dsw-alias-scrollbar-bg-l1, transparent);
  background-clip: padding-box;
}
.cwkb-list-scroll:hover::-webkit-scrollbar-thumb,
.cwkb-detail-scroll:hover::-webkit-scrollbar-thumb,
.cwkb-modal-body:hover::-webkit-scrollbar-thumb { background: var(--dsw-alias-scrollbar-hover-l1, var(--cwkb-line-strong)); background-clip: padding-box; }

.cwkb-detail-pane { display: flex; flex-direction: column; flex: 1 1 auto; min-width: 0; min-height: 0; background: var(--cwkb-well); }
.cwkb-detail-scroll { flex: 1 1 auto; min-height: 0; overflow: auto; padding: var(--cwkb-s-5) var(--cwkb-s-6) var(--cwkb-s-8); }
/* Icon, title, actions on one line: the actions stay at the right edge and the
   title takes whatever is left, however long it is. */
.cwkb-detail-head { display: flex; align-items: flex-start; gap: var(--cwkb-s-3); margin-bottom: var(--cwkb-s-4); }
.cwkb-detail-head > div:not(.cwkb-detail-actions) { flex: 1 1 auto; min-width: 0; }
.cwkb-detail-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; flex: none; margin-left: auto; }
/* The tabs inside the detail pane sit flush with its text, not with the
   panel's own gutter, and they take the reading surface rather than the panel
   base — otherwise the row paints a band across the detail pane. */
.cwkb-detail-tabs { padding: 0; margin-bottom: var(--cwkb-s-4); background: transparent; }
.cwkb-detail-tab-body { display: flex; flex-direction: column; gap: var(--cwkb-s-5); min-width: 0; }
.cwkb-section { display: flex; flex-direction: column; gap: var(--cwkb-s-2); min-width: 0; }
.cwkb-meta-item { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.cwkb-meta-key { color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); line-height: var(--cwkb-lh-ui); }
.cwkb-meta-value { color: var(--cwkb-text); font-size: var(--cwkb-fs-ui); line-height: var(--cwkb-lh-ui); overflow-wrap: anywhere; }
.cwkb-detail-title {
  margin: 0;
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-display);
  font-weight: var(--cwkb-fw-semibold);
  line-height: var(--cwkb-lh-display);
  letter-spacing: var(--cwkb-track-display);
  overflow-wrap: anywhere;
}
.cwkb-detail-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px var(--cwkb-s-3);
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
  font-variant-numeric: tabular-nums;
}

/* ------------------------------------------------------------------ *
 * 2. Knowledge base grid
 * ------------------------------------------------------------------ */
/* The body between the header and the footer. It has to claim the leftover
 * height and pass it on, or the grid cannot scroll and the footer floats. */
.cwkb-kb-wrap {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
}
.cwkb-kb-toolbar {
  display: flex;
  align-items: center;
  gap: var(--cwkb-s-2);
  flex: none;
  min-height: 44px;
  padding: 0 var(--cwkb-s-4);
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
  font-variant-numeric: tabular-nums;
}
.cwkb-kb-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  /* Rows size to their content. 1fr made the single row of a two-base library
     stretch to the whole pane, leaving a card 900px tall with its facts pinned
     to the bottom. Cards in one row still share a height: grid items stretch
     to their row by default. */
  grid-auto-rows: max-content;
  align-content: start;
  gap: var(--cwkb-s-3);
  flex: 1 1 auto;
  min-height: 0;
  padding: var(--cwkb-s-3) var(--cwkb-s-4) var(--cwkb-s-4);
  overflow-y: auto;
}
.cwkb-kb-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--cwkb-s-3);
  padding: var(--cwkb-s-4);
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-card);
  background: var(--cwkb-surface);
  cursor: pointer;
  transition: border-color var(--cwkb-dur) var(--cwkb-ease),
    background-color var(--cwkb-dur) var(--cwkb-ease),
    transform var(--cwkb-dur) var(--cwkb-ease),
    box-shadow var(--cwkb-dur) var(--cwkb-ease);
}
/* The card's own button carries the head and the description. The facts below
 * it belong to the card, not to the button, so a click on them still opens the
 * base through the card's own handler. */
.cwkb-kb-card-open {
  display: flex;
  flex-direction: column;
  gap: var(--cwkb-s-3);
  flex: 0 0 auto;
  min-width: 0;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.cwkb-kb-card:hover { border-color: var(--cwkb-line-strong); background: var(--cwkb-surface-hover); }
.cwkb-kb-card[aria-selected="true"] { border-color: var(--cwkb-accent-line); background: var(--cwkb-accent-soft); }
.cwkb-kb-card-head { display: flex; align-items: center; gap: 10px; padding-right: 58px; min-width: 0; }
.cwkb-kb-icon-tile {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 34px;
  height: 34px;
  border: 1px solid color-mix(in srgb, var(--cwkb-base-hue, var(--cwkb-text-3)) 28%, transparent);
  border-radius: var(--cwkb-r-card);
  background: color-mix(in srgb, var(--cwkb-base-hue, var(--cwkb-text-3)) 9%, transparent);
  color: var(--cwkb-base-hue, var(--cwkb-text-2));
  transition: border-color var(--cwkb-dur-fast) var(--cwkb-ease),
    background-color var(--cwkb-dur-fast) var(--cwkb-ease),
    color var(--cwkb-dur-fast) var(--cwkb-ease);
}
/* The two kinds of knowledge base are told apart by the colour of the tile:
   a pile of documents is blue, a pile of answers is magenta. The tile is the
   one mark on the card that is big enough to be seen from across the grid. */
.cwkb-kb-icon-tile[data-base="document"] { --cwkb-base-hue: var(--cwkb-base-doc); }
.cwkb-kb-icon-tile[data-base="faq"] { --cwkb-base-hue: var(--cwkb-base-faq); }
.cwkb-kb-card:hover .cwkb-kb-icon-tile {
  border-color: color-mix(in srgb, var(--cwkb-base-hue, var(--cwkb-text-3)) 48%, transparent);
  background: color-mix(in srgb, var(--cwkb-base-hue, var(--cwkb-text-3)) 14%, transparent);
}
.cwkb-kb-icon { display: flex; color: inherit; }
.cwkb-kb-name {
  min-width: 0;
  margin: 0;
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-section);
  font-weight: var(--cwkb-fw-semibold);
  line-height: var(--cwkb-lh-title);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cwkb-kb-desc {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  margin: 0;
  overflow: hidden;
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-ui);
  line-height: var(--cwkb-lh-ui);
}
/* A knowledge base that cannot parse is a state, not a footnote: it gets an
   icon, a sentence and the button that fixes it, on the card itself. */
.cwkb-kb-warn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border: 1px solid color-mix(in srgb, var(--cwkb-warn) 34%, transparent);
  border-radius: var(--cwkb-r-control);
  background: var(--cwkb-warn-soft);
  color: var(--dsw-alias-state-warn-label, var(--cwkb-warn));
  font-size: var(--cwkb-fs-meta);
  line-height: var(--cwkb-lh-ui);
}
.cwkb-kb-warn svg { flex: none; }
.cwkb-kb-warn > span { min-width: 0; flex: 1 1 auto; }
.cwkb-kb-warn > .cwkb-panel-button { flex: none; height: 24px; padding: 0 8px; font-size: var(--cwkb-fs-meta); }
.cwkb-kb-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px var(--cwkb-s-3);
  margin-top: auto;
  padding-top: var(--cwkb-s-3);
  border-top: 1px solid var(--cwkb-hairline);
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
  font-variant-numeric: tabular-nums;
}
/* The count is a figure, not prose: it must never be squeezed into one
 * character per line, which is what happens when the badges ask for the row. */
.cwkb-kb-count { display: inline-flex; align-items: center; gap: 5px; flex: none; white-space: nowrap; color: var(--cwkb-text-2); font-weight: var(--cwkb-fw-medium); }
.cwkb-kb-ops { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; min-width: 0; }
.cwkb-modal-body .cwkb-kb-ops { margin-top: var(--cwkb-s-3); }
.cwkb-kb-ops-del-group { display: inline-flex; align-items: center; gap: 10px; min-width: 0; }
.cwkb-kb-ops-del-group .cwkb-inline-confirm { position: static; inset: auto; max-width: 460px; }
.cwkb-kb-card > .cwkb-row-more { position: absolute; top: 14px; right: 12px; }
/* The two small buttons of a card sit in one corner: the settings of the
   knowledge base, and the operations that manage it. */
.cwkb-kb-card-tools {
  position: absolute;
  top: 12px;
  right: 10px;
  display: flex;
  align-items: center;
  gap: 2px;
}
.cwkb-inline-confirm {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--cwkb-s-2);
  padding: var(--cwkb-s-4);
  border-radius: inherit;
  background: var(--cwkb-raised);
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-ui);
  text-align: center;
}

/* ------------------------------------------------------------------ *
 * 3. Document list
 * ------------------------------------------------------------------ */
/* Some lists render a row as a button and others as a div; the reset keeps both
   looking the same instead of one of them showing the browser's button chrome. */
.cwkb-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: var(--cwkb-row-h);
  padding: 8px 8px 8px 10px;
  border: 0;
  border-radius: var(--cwkb-r-control);
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background-color 100ms var(--cwkb-ease);
}
.cwkb-row:hover { background: var(--cwkb-hover); }
.cwkb-row[aria-selected="true"] { background: var(--cwkb-accent-soft); }
.cwkb-row[aria-selected="true"]::before {
  content: "";
  position: absolute;
  left: 0;
  top: 8px;
  bottom: 8px;
  width: 2px;
  border-radius: 0 2px 2px 0;
  background: var(--cwkb-accent);
}
/* In the document list the state lives on the button that opens the row, so
   the row has to ask for it. A ticked row is a different thing — a selection
   for a bulk action, not the document being read — and reads lighter. */
.cwkb-row:has(.cwkb-row-open[aria-selected="true"]) { background: var(--cwkb-accent-soft); }
.cwkb-row:has(.cwkb-row-open[aria-selected="true"])::before {
  content: "";
  position: absolute;
  left: 0;
  top: 8px;
  bottom: 8px;
  width: 2px;
  border-radius: 0 2px 2px 0;
  background: var(--cwkb-accent);
}
.cwkb-row[data-selected="true"] { background: var(--cwkb-hover); }
/* The row's body is one button, so a click anywhere on it opens the document.
   A button centres its text and sizes to its content, so both are handed back. */
.cwkb-row-open {
  display: flex;
  align-items: center;
  gap: var(--cwkb-s-2);
  flex: 1 1 auto;
  min-width: 0;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.cwkb-row-main {
  display: grid;
  /* The meta column is the flexible one, so a long size and date truncates
     before a tag is cut in half; the tags keep their width on one line. */
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 3px var(--cwkb-s-2);
  flex: 1 1 auto;
  min-width: 0;
}
.cwkb-row-title,
.cwkb-row-error { grid-column: 1 / -1; }
.cwkb-row-title {
  overflow: hidden;
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-title);
  font-weight: var(--cwkb-fw-medium);
  line-height: var(--cwkb-lh-title);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cwkb-row-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 8px;
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
  font-variant-numeric: tabular-nums;
}
/* Inside a row the meta is a single line that truncates; elsewhere (the graph
   legend, the tag list) it keeps its wrapping layout. */
.cwkb-row-main > .cwkb-row-meta {
  display: block;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
/* A folder is a place, not a tag: it is set in the mono face and prefixed with
   the separator, so it is never mistaken for a label somebody typed. */
.cwkb-row-folder {
  overflow: hidden;
  color: var(--cwkb-text-3);
  font-family: var(--cwkb-font-mono);
  font-size: var(--cwkb-fs-tag);
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* The failure reason stays on one line: the row keeps the height of its
   neighbours, and the full text is in the tooltip and in the detail pane. */
.cwkb-row-error {
  overflow: hidden;
  color: var(--cwkb-error);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cwkb-row-tags { display: flex; flex-wrap: nowrap; gap: 4px; min-width: 0; overflow: hidden; }
.cwkb-row-tags > * { flex: none; }
.cwkb-row > .cwkb-status,
.cwkb-row > .cwkb-badge { flex: none; }
.cwkb-check {
  flex: none;
  width: 18px;
  height: 18px;
  margin: 0;
  border-radius: var(--cwkb-r-tag);
  accent-color: var(--cwkb-accent);
  cursor: pointer;
}
.cwkb-add { position: relative; }
.cwkb-row-more {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--cwkb-r-control);
  background: transparent;
  color: var(--cwkb-text-2);
  cursor: pointer;
  transition: background-color 100ms var(--cwkb-ease), color 100ms var(--cwkb-ease);
}
.cwkb-row-more:hover { background: var(--cwkb-hover); color: var(--cwkb-text); }
/* The selection toolbar: a count pill followed by the bulk action chips.
   The accent wash tells the user the list is in selection mode; the chips
   keep one height and one gap so wrapped rows stay on a clean grid. */
.cwkb-bulk {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding: 6px 10px;
  border: 1px solid var(--cwkb-accent-line);
  border-radius: var(--cwkb-r-card);
  background: var(--cwkb-accent-soft);
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-ui);
}
.cwkb-bulk-count {
  flex: none;
  height: 24px;
  display: inline-flex;
  align-items: center;
  padding: 0 9px;
  border-radius: 999px;
  background: var(--cwkb-accent-line);
  color: var(--cwkb-accent);
  font-size: var(--cwkb-fs-meta);
  font-weight: var(--cwkb-fw-medium, 500);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
/* Chips sit on the accent wash, so their hover fill needs to be the plain
   surface rather than the translucent hover wash, and a destructive chip
   keeps its tone readable on both states. */
.cwkb-bulk .cwkb-chip { background: transparent; }
.cwkb-bulk .cwkb-chip:hover:not(:disabled) { background: var(--cwkb-surface); }
.cwkb-chip-danger { border-color: color-mix(in srgb, var(--cwkb-error) 34%, transparent); color: var(--cwkb-error); }
.cwkb-chip-danger:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--cwkb-error) 52%, transparent);
  background: var(--cwkb-error-soft);
  color: var(--cwkb-error);
}
.cwkb-pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--cwkb-s-2);
  padding: var(--cwkb-s-2) var(--cwkb-s-3);
  border-top: 1px solid var(--cwkb-hairline);
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
  font-variant-numeric: tabular-nums;
}
.cwkb-doc-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: var(--cwkb-s-3);
}

/* A file input has to stay in the render tree: Chromium will not open the
   system picker for an input that is display:none. */
.cwkb-hidden-input {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  border: 0;
  opacity: 0;
  pointer-events: none;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
}

/* ------------------------------------------------------------------ *
 * 4. Tags
 * ------------------------------------------------------------------ */
.cwkb-tag-list { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.cwkb-tag-item { display: inline-flex; align-items: center; gap: 4px; }

/* ------------------------------------------------------------------ *
 * 5. Document detail: summary, preview, chunks, wiki prose
 * ------------------------------------------------------------------ */
.cwkb-section-title {
  margin: 0 0 var(--cwkb-s-2);
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-tag);
  font-weight: var(--cwkb-fw-semibold);
  line-height: 1.3;
  letter-spacing: .06em;
  text-transform: uppercase;
}
.cwkb-summary-text,
.cwkb-preview-text,
.cwkb-wiki-paragraph {
  max-width: 78ch;
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-body);
  line-height: var(--cwkb-lh-body);
  overflow-wrap: anywhere;
}
.cwkb-summary-text,
.cwkb-preview-text {
  white-space: pre-wrap;
}
.cwkb-meta-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: var(--cwkb-s-3) var(--cwkb-s-5);
  margin: 0 0 var(--cwkb-s-5);
  padding: 0;
}
.cwkb-meta-grid dt { color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); }
.cwkb-meta-grid dd { margin: 2px 0 0; color: var(--cwkb-text); font-size: var(--cwkb-fs-ui); overflow-wrap: anywhere; }

.cwkb-preview-image,
.cwkb-preview-frame {
  width: 100%;
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-card);
  background: var(--dsw-alias-bg-document-preview);
}
.cwkb-preview-image { display: block; height: auto; }
.cwkb-preview-frame { height: 60vh; }
/* docx-preview paints its own grey stage with a 30px gutter and a heavy page
   shadow. Inside the panel that stage reads as an empty band above the first
   page, so it is dropped and each page becomes the card instead. */
.cwkb-preview-docx { overflow: auto; }
.cwkb-preview-docx-body { max-width: none; color: var(--cwkb-text); font-size: var(--cwkb-fs-body); line-height: var(--cwkb-lh-body); }
.cwkb-preview-docx-body .docx-wrapper { background: transparent; padding: 0; gap: var(--cwkb-s-4); }
.cwkb-preview-docx-body .docx-wrapper > section.docx {
  max-width: 100%;
  margin: 0;
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-card);
  box-shadow: none;
}
.cwkb-preview-docx-styles { display: none; }

/* Zoom shell: the toolbar sits above, the scaled body scrolls underneath.
   The inner box is sized to the content so a scale above 1 widens the
   scrollable area instead of clipping it. */
.cwkb-preview-shell { display: flex; flex-direction: column; gap: var(--cwkb-s-3); min-width: 0; }
.cwkb-preview-toolbar { display: flex; align-items: center; gap: var(--cwkb-s-2); }
.cwkb-preview-zoom-label {
  min-width: 4ch;
  text-align: center;
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
  font-variant-numeric: tabular-nums;
}
.cwkb-preview-zoomwrap { overflow: auto; min-width: 0; }
.cwkb-preview-zoominner { transform-origin: 0 0; width: fit-content; max-width: 100%; min-width: 100%; }

/* Markdown tables rendered from wiki/summary text. */
.cwkb-wiki-table {
  width: 100%;
  max-width: 78ch;
  border-collapse: collapse;
  font-size: var(--cwkb-fs-body);
  line-height: var(--cwkb-lh-body);
}
.cwkb-wiki-table th,
.cwkb-wiki-table td {
  padding: var(--cwkb-s-2) var(--cwkb-s-3);
  border: 1px solid var(--cwkb-hairline);
  text-align: left;
  vertical-align: top;
  overflow-wrap: anywhere;
}
.cwkb-wiki-table th {
  background: var(--cwkb-surface-2, rgba(127, 127, 127, 0.08));
  font-weight: var(--cwkb-fw-semibold);
}

.cwkb-wiki-heading {
  margin: var(--cwkb-s-6) 0 var(--cwkb-s-2);
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-section);
  font-weight: var(--cwkb-fw-semibold);
  line-height: var(--cwkb-lh-title);
}
.cwkb-wiki-heading:first-child { margin-top: 0; }
/* Swiss: one accent, spent only on the selected; sections stay quiet. */
.cwkb-wiki-list { max-width: 78ch; margin: 0 0 var(--cwkb-s-3); padding-left: 20px; color: var(--cwkb-text); font-size: var(--cwkb-fs-body); line-height: var(--cwkb-lh-body); }
.cwkb-wiki-link {
  display: inline;
  padding: 0;
  border: none;
  border-bottom: 1px dashed var(--cwkb-accent);
  border-radius: 0;
  background: none;
  color: var(--cwkb-accent);
  text-decoration: none;
  font-weight: 500;
  cursor: pointer;
}
.cwkb-wiki-link:hover { border-bottom-style: solid; text-decoration: none; }

/* The chunk surfaces: the list of a document's chunks, the workspace that
   edits one of them and the questions it carries. The list is a column of
   quiet cards rather than a table, because a chunk is read as a passage and
   not as a row of figures. */
.cwkb-chunks { display: flex; flex-direction: column; gap: var(--cwkb-s-3); }
.cwkb-chunks-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--cwkb-s-2);
}
/* The kind picker is a filter, not a field: it takes the width it needs and
   leaves the rest of the row to the count and the refresh. */
.cwkb-chunks-bar .cwkb-panel-select { flex: 0 0 auto; width: auto; min-width: 130px; max-width: 220px; }
.cwkb-chunk-list { display: flex; flex-direction: column; gap: var(--cwkb-s-2); }
.cwkb-chunk-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  padding: var(--cwkb-s-3);
  border: 1px solid var(--cwkb-hairline);
  border-left: 2px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-card);
  background: var(--cwkb-surface);
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color 120ms var(--cwkb-ease), background-color 120ms var(--cwkb-ease);
}
.cwkb-chunk-card:hover { border-left-color: var(--cwkb-accent-line); background: var(--cwkb-surface-hover); }
.cwkb-chunk-card:focus-visible { outline: 2px solid var(--cwkb-accent); outline-offset: 1px; }
.cwkb-chunk-card-head {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.cwkb-chunk-card-body {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  overflow: hidden;
  margin: 0;
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-body);
  line-height: var(--cwkb-lh-body);
  overflow-wrap: anywhere;
}
/* The workspace of one chunk. It is a dialog, so it carries the same
   typography as the rest of the panel and nothing more. */
.cwkb-modal-wide { width: min(760px, 100%); }
.cwkb-chunk-tabs { padding: 0 0 var(--cwkb-s-3); }
.cwkb-chunk-editor { display: flex; flex-direction: column; gap: var(--cwkb-s-3); }
.cwkb-chunk-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.cwkb-chunk-textarea { min-height: 200px; line-height: var(--cwkb-lh-body); }
.cwkb-chunk-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--cwkb-s-2);
}
/* The switch of the chunk editor. The pill itself is the plugin's own
   .cwkb-switch class, the same one the settings form uses; only the label that
   holds it and its text is styled here, so the two never drift apart. */
.cwkb-switch-inline {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-ui);
  white-space: nowrap;
  cursor: pointer;
}
/* The foot of the chunk workspace: the destructive action sits on the left and
   the way out on the right, so the two are never mistaken for each other. */
.cwkb-chunk-foot { display: flex; align-items: center; gap: var(--cwkb-s-2); width: 100%; }
.cwkb-chunk-questions { display: flex; flex-direction: column; gap: var(--cwkb-s-3); }
.cwkb-question-list { display: flex; flex-direction: column; gap: var(--cwkb-s-2); }
.cwkb-question {
  display: flex;
  flex-direction: column;
  gap: var(--cwkb-s-2);
  padding: var(--cwkb-s-2) var(--cwkb-s-3);
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-control);
  background: var(--cwkb-surface);
}
.cwkb-question-row { display: flex; align-items: center; gap: 6px; min-width: 0; }
.cwkb-question-text { min-width: 0; color: var(--cwkb-text); font-size: var(--cwkb-fs-body); overflow-wrap: anywhere; }
.cwkb-question-edit { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.cwkb-question-edit > .cwkb-input { flex: 1 1 200px; }
.cwkb-question-add { display: flex; flex-wrap: wrap; align-items: center; gap: var(--cwkb-s-2); }
.cwkb-question-add > .cwkb-input { flex: 1 1 200px; }
.cwkb-chunk-history { display: flex; flex-direction: column; gap: var(--cwkb-s-2); }

/* ------------------------------------------------------------------ *
 * 6. Graph
 * ------------------------------------------------------------------ */
.cwkb-graph-wrap { position: relative; display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; overflow: hidden; }
/* The toolbar and the legend are siblings of the canvas rather than children of
   it, so they stay in normal flow: as overlays they anchored to the panel and
   landed on top of the header. */
/* The canvas is taken out of the flow: a canvas that keeps its own height
   grows the pane that holds it, and the graph then hangs below the fold. */
.cwkb-graph-canvas { position: absolute; inset: 0; display: block; width: 100%; height: 100%; cursor: grab; }
.cwkb-graph-canvas:active { cursor: grabbing; }
.cwkb-graph-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px var(--cwkb-s-2);
  flex: none;
  padding: var(--cwkb-s-2) var(--cwkb-s-4);
  border-bottom: 1px solid var(--cwkb-hairline);
}
.cwkb-graph-toolbar .cwkb-row-meta { margin-left: auto; }
/* The counts of the canvas: two figures and their units, set in tabular
   numerals so the numbers do not dance while the graph is being explored. */
.cwkb-graph-counts {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px;
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-pill);
  background: var(--cwkb-inset);
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
  font-variant-numeric: tabular-nums;
  line-height: 1.4;
  white-space: nowrap;
}
.cwkb-graph-counts .cwkb-graph-count-num { color: var(--cwkb-text); font-weight: var(--cwkb-fw-semibold); }
.cwkb-graph-count-sep { color: var(--cwkb-text-4); }
/* The legend floats over the canvas in the top-right corner, like the official
   wiki browser: the page types are filters, not just a colour key. */
.cwkb-graph-overlay { position: absolute; top: 10px; right: 10px; z-index: 6; }
.cwkb-graph-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
  padding: 7px 11px;
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-control);
  background: color-mix(in srgb, var(--cwkb-raised) 92%, transparent);
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-meta);
  max-width: 320px;
  box-shadow: var(--cwkb-shadow-card);
}
/* The legend is a key: each row is a swatch and its name, and the swatch is
   the type's own colour so the key is the same key as the canvas. A row that
   is switched off loses its ink but keeps its place, so the key does not
   jump when one type is hidden. */
.cwkb-graph-legend-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 2px 5px;
  border: none;
  border-radius: var(--cwkb-r-control);
  background: none;
  color: inherit;
  font: inherit;
  font-size: var(--cwkb-fs-meta);
  line-height: 1.3;
  cursor: pointer;
  transition: background-color var(--cwkb-dur-fast) var(--cwkb-ease),
    opacity var(--cwkb-dur-fast) var(--cwkb-ease);
}
.cwkb-graph-legend-row:hover { background: var(--cwkb-hover); }
.cwkb-graph-legend-row[aria-pressed='false'] { opacity: .42; }
.cwkb-graph-legend-row[aria-pressed='false'] .cwkb-graph-dot { opacity: .55; }
/* The hint is a sentence about the canvas, so it stands on its own line under
   the key instead of being one more item in the key. */
.cwkb-graph-hint {
  display: block;
  flex: 1 0 100%;
  margin-top: 4px;
  padding-top: 5px;
  border-top: 1px solid var(--cwkb-hairline);
  color: var(--cwkb-text-4);
  font-size: var(--cwkb-fs-tag);
  line-height: 1.45;
}
.cwkb-graph-dot { flex: none; width: 8px; height: 8px; border-radius: 50%; }
/* The key row carries the type's own glyph as well as its colour, so the
   canvas and the key are read the same way twice. */
.cwkb-graph-legend-icon { flex: none; color: var(--cwkb-text-3); }
.cwkb-graph-mode {
  width: auto;
  min-width: 96px;
  padding: 4px 8px;
  font-size: var(--cwkb-fs-meta);
}
.cwkb-graph-tip {
  position: absolute;
  z-index: 5;
  max-width: 260px;
  padding: 6px 8px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  background: var(--dsw-alias-tooltip-bg, var(--cwkb-raised));
  color: var(--dsw-alias-tooltip-label, var(--cwkb-text));
  font-size: var(--cwkb-fs-meta);
  line-height: var(--cwkb-lh-ui);
  pointer-events: none;
}

/* ------------------------------------------------------------------ *
 * 7. Gallery
 * ------------------------------------------------------------------ */
.cwkb-gallery {
  display: grid;
  flex: 1 1 auto;
  grid-auto-rows: min-content;
  grid-template-columns: repeat(auto-fill, minmax(148px, 1fr));
  gap: var(--cwkb-s-3);
  padding: var(--cwkb-s-4);
  min-height: 0;
  overflow-y: auto;
}
.cwkb-gallery-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 0;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-card);
  background: var(--cwkb-surface);
  overflow: hidden;
  cursor: pointer;
  transition: border-color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-gallery-item:hover { border-color: var(--cwkb-line-strong); }
.cwkb-gallery-image { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; background: var(--dsw-alias-bg-document-preview); }
.cwkb-gallery-caption {
  padding: 0 8px 8px;
  overflow: hidden;
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-meta);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cwkb-lightbox {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--dsw-alias-bg-mask-photo, #000000e0);
  animation: cwkb-fade 160ms var(--cwkb-ease);
}
.cwkb-lightbox-inner { display: flex; flex-direction: column; align-items: center; gap: var(--cwkb-s-3); max-width: 92vw; max-height: 92vh; }
.cwkb-lightbox-image { max-width: 92vw; max-height: 78vh; border-radius: var(--cwkb-r-card); }
.cwkb-lightbox-bar { display: flex; align-items: center; gap: var(--cwkb-s-3); color: var(--dsw-alias-label-primary-inverted, #fff); font-size: var(--cwkb-fs-ui); }
.cwkb-lightbox-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: var(--cwkb-r-control);
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.cwkb-lightbox-close:hover { background: #ffffff1f; }

/* ------------------------------------------------------------------ *
 * 8. Search
 * ------------------------------------------------------------------ */
.cwkb-search-bar { display: flex; align-items: center; gap: var(--cwkb-s-2); padding: var(--cwkb-s-4) var(--cwkb-s-4) var(--cwkb-s-2); }
/* The search view is a column: the bar and the hint on top, the hits scrolling
   underneath. Without this the panel body lays them out in a row, so the bar
   stretches to the full height and centres its input in the middle of the pane
   while the hint sits beside it. */
.cwkb-search-view { flex-direction: column; }
.cwkb-search-view > .cwkb-search-bar { flex: none; }
.cwkb-search-view > .cwkb-hint { flex: none; margin: 0; padding: 0 var(--cwkb-s-4) var(--cwkb-s-2); }
.cwkb-search-view > .cwkb-notice { flex: none; margin: 0 var(--cwkb-s-4) var(--cwkb-s-2); }
.cwkb-search-view > .cwkb-hit-list { flex: 1 1 auto; min-height: 0; }
.cwkb-hit-count { padding: 0 var(--cwkb-s-4) var(--cwkb-s-2); color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); font-variant-numeric: tabular-nums; }
.cwkb-hit-list { display: flex; flex-direction: column; gap: var(--cwkb-s-2); padding: 0 var(--cwkb-s-4) var(--cwkb-s-4); overflow-y: auto; }
/* The document a passage came from. Its name heads the group, the passages
   sit under it, and the file itself is opened once for the whole group. */
.cwkb-hit-group {
  display: flex;
  flex-direction: column;
  gap: var(--cwkb-s-2);
  padding: var(--cwkb-s-3);
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-card);
  background: var(--cwkb-surface);
}
.cwkb-hit-group-head { display: flex; align-items: center; gap: var(--cwkb-s-2); min-width: 0; }
.cwkb-hit-group-title {
  overflow: hidden;
  min-width: 0;
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-title);
  font-weight: var(--cwkb-fw-semibold);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cwkb-hit-group-meta { flex: none; color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); font-variant-numeric: tabular-nums; }
.cwkb-hit-group-body { display: flex; flex-direction: column; gap: 6px; }
.cwkb-hit-group > .cwkb-panel-button { align-self: flex-start; }
/* One passage. It sits in its own inset block: a bare passage under a card was
   three lines of grey text with no edge to them, which read as part of the
   card rather than as a result. The accent line on the left is the one mark
   that says "this is a hit"; hover deepens it. */
.cwkb-hit {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: var(--cwkb-s-2) var(--cwkb-s-3);
  border-left: 3px solid var(--cwkb-hairline);
  border-radius: 0 var(--cwkb-r-control) var(--cwkb-r-control) 0;
  background: var(--cwkb-inset);
  cursor: pointer;
  transition: border-color var(--cwkb-dur) var(--cwkb-ease), background-color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-hit:hover { border-left-color: var(--cwkb-accent); background: var(--cwkb-accent-soft); }
/* The chunk number is the anchor of a passage inside its document: it is an
   address, so it is set in the mono face with a hash in front of it. */
.cwkb-hit-chunk {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 3px;
  color: var(--cwkb-text-3);
  font-family: var(--cwkb-font-mono);
  font-size: var(--cwkb-fs-tag);
  font-variant-numeric: tabular-nums;
  letter-spacing: .01em;
}
.cwkb-hit-chunk .cwkb-icon { color: var(--cwkb-text-4); }
/* How a passage was found: a small mark with a name. Keyword matching is a
   hard hit and is warmer; the vector match is the ordinary one and is cool.
   Both are marks, not banners, so a column of eight passages does not turn
   into a column of eight coloured boxes. */
.cwkb-hit-match {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 7px;
  border-radius: var(--cwkb-r-tag);
  font-size: var(--cwkb-fs-tag);
  font-weight: var(--cwkb-fw-medium);
  line-height: 16px;
}
.cwkb-hit-match[data-tone="warning"] {
  border: 1px solid color-mix(in srgb, var(--cwkb-degree-warning) 30%, transparent);
  background: color-mix(in srgb, var(--cwkb-degree-warning) 8%, transparent);
  color: var(--cwkb-degree-warning);
}
.cwkb-hit-match[data-tone="info"] {
  border: 1px solid color-mix(in srgb, var(--cwkb-degree-info) 26%, transparent);
  background: color-mix(in srgb, var(--cwkb-degree-info) 7%, transparent);
  color: var(--cwkb-degree-info);
}
/* The score is a measurement, so the figure leads and the label follows it,
   set apart by a hair so the number is not read as part of the word. */
.cwkb-hit-meta { display: inline-flex; align-items: center; gap: 8px; color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); }
.cwkb-hit-head { display: flex; align-items: center; justify-content: space-between; gap: var(--cwkb-s-2); min-width: 0; }
.cwkb-hit-title { overflow: hidden; color: var(--cwkb-text); font-size: var(--cwkb-fs-title); font-weight: var(--cwkb-fw-medium); text-overflow: ellipsis; white-space: nowrap; }
.cwkb-hit-score {
  display: inline-flex;
  flex: none;
  align-items: baseline;
  gap: 4px;
  color: var(--cwkb-text-4);
  font-size: var(--cwkb-fs-tag);
}
.cwkb-hit-score-num {
  color: var(--cwkb-text-2);
  font-family: var(--cwkb-font-mono);
  font-variant-numeric: tabular-nums;
  font-weight: var(--cwkb-fw-semibold);
}
.cwkb-hit-content {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
  /* The snippet is a <pre>: without wrapping it runs past the card edge. */
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-ui);
  line-height: var(--cwkb-lh-ui);
}
/* The action is a button, not a row of the card: it keeps its own width. */
.cwkb-hit > .cwkb-panel-button { align-self: flex-start; }

/* ------------------------------------------------------------------ *
 * 9. Upload dialog and progress card
 * ------------------------------------------------------------------ */
.cwkb-upload-files { display: flex; flex-direction: column; gap: var(--cwkb-s-3); }
.cwkb-upload-files-head { color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); }
.cwkb-upload-file-list { display: flex; flex-direction: column; gap: 2px; max-height: 180px; overflow-y: auto; }
.cwkb-upload-file {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--cwkb-s-3);
  min-height: 32px;
  padding: 0 8px;
  border-radius: var(--cwkb-r-control);
  background: var(--cwkb-inset);
}
.cwkb-upload-file-name { overflow: hidden; color: var(--cwkb-text); font-size: var(--cwkb-fs-ui); text-overflow: ellipsis; white-space: nowrap; }
.cwkb-upload-file-size { flex: none; color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); font-variant-numeric: tabular-nums; }
.cwkb-upload-section { display: flex; flex-direction: column; gap: var(--cwkb-s-2); }
.cwkb-upload-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: var(--cwkb-s-3); }
.cwkb-upload-check { display: flex; align-items: center; gap: 8px; min-height: 32px; color: var(--cwkb-text); font-size: var(--cwkb-fs-ui); cursor: pointer; }
.cwkb-upload-count { width: 72px; }

/* The cards that follow a running task float over the panel. One stack holds
   them, so a second card sits below the first one instead of on top of it. */
.cwkb-progress-stack {
  position: fixed;
  right: var(--cwkb-s-5);
  bottom: var(--cwkb-s-5);
  z-index: 50;
  display: flex;
  flex-direction: column;
  gap: var(--cwkb-s-2);
  width: 300px;
  max-width: calc(100vw - 2 * var(--cwkb-s-5));
}
.cwkb-progress {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--cwkb-s-2);
  width: auto;
  padding: var(--cwkb-s-3);
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-card);
  background: var(--cwkb-raised);
  box-shadow: var(--cwkb-shadow-modal);
  animation: cwkb-rise 200ms var(--cwkb-ease);
}
.cwkb-progress-head { display: flex; align-items: center; justify-content: space-between; gap: var(--cwkb-s-2); }
.cwkb-progress-title { color: var(--cwkb-text); font-size: var(--cwkb-fs-ui); font-weight: var(--cwkb-fw-medium); }
.cwkb-progress-ratio { color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); font-variant-numeric: tabular-nums; }
.cwkb-progress-bar { height: 4px; border-radius: var(--cwkb-r-tag); background: var(--cwkb-inset); overflow: hidden; }
.cwkb-progress-fill { height: 100%; border-radius: var(--cwkb-r-tag); background: var(--cwkb-accent); transition: width 200ms var(--cwkb-ease); }
.cwkb-progress-rows { display: flex; flex-direction: column; gap: 2px; max-height: 132px; overflow-y: auto; }
.cwkb-progress-row { display: flex; align-items: center; justify-content: space-between; gap: var(--cwkb-s-2); min-height: 22px; }
.cwkb-progress-name { overflow: hidden; color: var(--cwkb-text-2); font-size: var(--cwkb-fs-meta); text-overflow: ellipsis; white-space: nowrap; }
.cwkb-progress-state { flex: none; color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); }
.cwkb-progress-state[data-state="done"] { color: var(--cwkb-success); }
.cwkb-progress-state[data-state="failed"] { color: var(--cwkb-error); }
.cwkb-progress-state[data-state="completed"] { color: var(--cwkb-success); }
.cwkb-progress-state[data-state="parsing"],
.cwkb-progress-state[data-state="processing"],
.cwkb-progress-state[data-state="finalizing"] { color: var(--cwkb-accent); }
.cwkb-progress-state[data-pulse="true"] { animation: cwkb-pulse 1.4s ease-in-out infinite; }
@keyframes cwkb-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .45; } }

/* The card of an asynchronous task: the share of the work, the items that
   failed and the reason the service gave for them. */
.cwkb-progress-meta { color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); font-variant-numeric: tabular-nums; }
.cwkb-progress-failed-count { color: var(--cwkb-error); }
.cwkb-progress-message { color: var(--cwkb-text-2); font-size: var(--cwkb-fs-meta); }
.cwkb-progress-error { color: var(--cwkb-error); font-size: var(--cwkb-fs-meta); overflow-wrap: anywhere; }
.cwkb-progress-failures { display: flex; flex-direction: column; gap: var(--cwkb-s-1); max-height: 132px; overflow-y: auto; }
.cwkb-progress-failure { display: flex; flex-direction: column; gap: 1px; }
.cwkb-progress-reason { color: var(--cwkb-error); font-size: var(--cwkb-fs-meta); overflow-wrap: anywhere; }
.cwkb-progress-close { align-self: flex-start; }

/* ------------------------------------------------------------------ *
 * 10. Footer: storage quota
 * ------------------------------------------------------------------ */
.cwkb-panel-footer {
  display: flex;
  align-items: center;
  gap: var(--cwkb-s-3);
  flex: none;
  min-height: 40px;
  padding: 0 var(--cwkb-s-4);
  border-top: 1px solid var(--cwkb-hairline);
  background: var(--cwkb-bg);
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
}
.cwkb-foot-label { flex: none; color: var(--cwkb-text-2); }
/* A quota bar that is 0.8 % full has to be visible anyway: the track is what
   says "this is a meter", and the fill is capped to a minimum so a nearly
   empty workspace does not read as a broken bar. */
.cwkb-foot-meter { flex: 0 1 240px; height: 6px; border-radius: var(--cwkb-r-control); background: var(--cwkb-inset); overflow: hidden; }
.cwkb-foot-meter-fill { display: block; height: 100%; min-width: 6px; border-radius: var(--cwkb-r-control); background: var(--cwkb-accent); transition: width 200ms var(--cwkb-ease); }
.cwkb-foot-value { flex: none; font-variant-numeric: tabular-nums; color: var(--cwkb-text-2); }
.cwkb-foot-percent { flex: none; font-variant-numeric: tabular-nums; color: var(--cwkb-text-3); }

/* ------------------------------------------------------------------ *
 * 11. Skeletons
 * ------------------------------------------------------------------ */
.cwkb-skeleton-card {
  display: flex;
  flex-direction: column;
  gap: var(--cwkb-s-3);
  padding: var(--cwkb-s-4);
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-card);
}
.cwkb-skeleton-head { display: flex; align-items: center; gap: 10px; }
.cwkb-skeleton-main { display: flex; flex-direction: column; gap: 6px; flex: 1 1 auto; min-width: 0; }
.cwkb-skeleton-foot { display: flex; align-items: center; justify-content: space-between; gap: var(--cwkb-s-2); padding-top: var(--cwkb-s-3); border-top: 1px solid var(--cwkb-hairline); }
.cwkb-skeleton-row { display: flex; align-items: center; gap: var(--cwkb-s-2); min-height: var(--cwkb-row-h); padding: 6px 8px 6px 10px; }

/* ------------------------------------------------------------------ *
 * 12. Unreachable service
 * ------------------------------------------------------------------ */
/* The panel has no body wrapper, so this state is a direct child of the panel
   column and has to claim the space between the header and the footer itself. */
.cwkb-conn {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--cwkb-s-3);
  min-height: 0;
  padding: var(--cwkb-s-8) var(--cwkb-s-6);
  overflow: auto;
  text-align: center;
}
.cwkb-conn-icon { color: var(--cwkb-text-3); }
.cwkb-conn-title {
  margin: 0;
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-display);
  font-weight: var(--cwkb-fw-semibold);
  line-height: var(--cwkb-lh-display);
  letter-spacing: var(--cwkb-track-display);
  text-wrap: balance;
}
.cwkb-conn-hint {
  max-width: 46ch;
  margin: 0;
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-ui);
  line-height: var(--cwkb-lh-ui);
  text-wrap: balance;
}
/* The failure itself is kept verbatim: it is what makes a report actionable. */
.cwkb-conn-detail {
  max-width: min(560px, 100%);
  max-height: 132px;
  margin: 0;
  padding: 10px 12px;
  overflow: auto;
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-card);
  background: var(--cwkb-inset);
  color: var(--cwkb-text-2);
  font-family: var(--cwkb-font-mono);
  font-size: var(--cwkb-fs-meta);
  line-height: var(--cwkb-lh-ui);
  text-align: left;
  white-space: pre-wrap;
  word-break: break-word;
}
.cwkb-conn-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--cwkb-s-2); }
.cwkb-conn-form { display: flex; flex-direction: column; gap: var(--cwkb-s-4); }

/* ------------------------------------------------------------------ *
 * 14. Responsive
 * ------------------------------------------------------------------ */
@media (max-width: 1100px) {
  .cwkb-list-pane { width: 340px; }
  .cwkb-detail-scroll { padding: var(--cwkb-s-4) var(--cwkb-s-5) var(--cwkb-s-6); }
}
@media (max-width: 900px) {
  .cwkb-panel-body { flex-direction: column; }
  .cwkb-list-pane { width: auto; max-height: 46%; border-right: 0; border-bottom: 1px solid var(--cwkb-hairline); }
  .cwkb-kb-grid { grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); }
}
@media (max-width: 640px) {
  .cwkb-panel-header { padding: var(--cwkb-s-2) var(--cwkb-s-3); }
  .cwkb-tabs { padding: 0 var(--cwkb-s-2); }
  .cwkb-detail-scroll { padding: var(--cwkb-s-4) var(--cwkb-s-3) var(--cwkb-s-5); }
  .cwkb-kb-grid { grid-template-columns: minmax(0, 1fr); padding: var(--cwkb-s-3); }
  .cwkb-progress-stack { left: var(--cwkb-s-3); right: var(--cwkb-s-3); width: auto; }
}
`

/** Inject the panel styles once, after the design system they build on. */
function installPanelStyles() {
  if (typeof document === 'undefined')
    return
  installDesignStyles()
  const tagId = `${NS}/panel.css`
  if (document.querySelector(`style[data-plugin-css="${tagId}"]`))
    return
  const tag = document.createElement('style')
  tag.dataset.plugin = NS
  tag.dataset.pluginCss = tagId
  tag.textContent = PANEL_CSS
  document.head.appendChild(tag)
}
