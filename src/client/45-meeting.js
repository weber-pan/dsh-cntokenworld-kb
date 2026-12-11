/**
 * The meeting recorder in the browser.
 *
 * The browser owns the microphone: it records 16 kHz mono PCM, hands the
 * frames to the host bridge and shows the transcript as it grows. The
 * recognition itself happens on the server, so the gateway token never
 * reaches this side.
 */

/**
 * The microphone dock's own layout.
 *
 * The dock's trigger sits beside the scope picker in the composer, so it is the
 * same small neutral chip; the window it opens is a floating card and is the
 * one place in the plugin that carries a real shadow.
 */
const MEETING_CSS = `
.cwkb-mic { position: relative; display: inline-flex; align-items: center; }
.cwkb-mic-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  background: transparent;
  color: var(--cwkb-text-2);
  cursor: pointer;
  transition: background-color var(--cwkb-dur) var(--cwkb-ease), border-color var(--cwkb-dur) var(--cwkb-ease), color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-mic-btn:hover { background: var(--cwkb-hover); border-color: var(--cwkb-line-strong); color: var(--cwkb-text); }
.cwkb-mic-btn:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--cwkb-accent)); outline-offset: 1px; }
.cwkb-mic-btn[data-recording="true"] { border-color: color-mix(in srgb, var(--cwkb-error) 40%, transparent); background: var(--cwkb-error-soft); color: var(--cwkb-error); }
.cwkb-mic-btn[data-busy="true"] { opacity: .6; cursor: progress; }
.cwkb-mic-btn[data-disabled="true"] { opacity: .45; cursor: not-allowed; }
.cwkb-mic-dot { width: 8px; height: 8px; border-radius: 50%; background: currentColor; }

/* The window: one pane at a time, never wider than the viewport. */
.cwkb-mic-bubble {
  position: fixed;
  bottom: auto;
  z-index: 2500;
  display: flex;
  flex-direction: column;
  gap: var(--cwkb-s-3);
  box-sizing: border-box;
  width: 600px;
  max-width: calc(100vw - 24px);
  max-height: calc(100vh - 24px);
  padding: var(--cwkb-s-3) var(--cwkb-s-4);
  overflow: auto;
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

/* Header: title on the left, time + copy + back on the right. */
.cwkb-mic-head { display: flex; align-items: center; justify-content: space-between; gap: var(--cwkb-s-2); width: 100%; min-width: 0; }
.cwkb-mic-title {
  display: flex;
  align-items: center;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  font-size: var(--cwkb-fs-section);
  font-weight: var(--cwkb-fw-semibold);
  line-height: var(--cwkb-lh-title);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cwkb-mic-head-actions { display: flex; flex-shrink: 0; align-items: center; gap: 6px; }
.cwkb-mic-back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  height: 26px;
  padding: 0 8px;
  border: 0;
  border-radius: var(--cwkb-r-control);
  background: transparent;
  color: var(--cwkb-text-2);
  font: inherit;
  font-size: var(--cwkb-fs-meta);
  cursor: pointer;
  transition: background-color var(--cwkb-dur) var(--cwkb-ease), color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-mic-back:hover { background: var(--cwkb-hover); color: var(--cwkb-text); }
.cwkb-mic-time { color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); font-variant-numeric: tabular-nums; }
.cwkb-mic-live-dot { display: inline-block; flex-shrink: 0; width: 6px; height: 6px; margin-right: 6px; border-radius: 50%; background: var(--cwkb-error); animation: cwkb-mic-pulse 1.2s infinite; }
@keyframes cwkb-mic-pulse { 50% { opacity: .3; } }

/* Title + knowledge base row. */
.cwkb-mic-row { display: flex; align-items: center; gap: var(--cwkb-s-2); width: 100%; min-width: 0; }
/* The report-type toolbar: one row of choices above the report body.
   The label says what the row is; the buttons say what the report
   covers. */
.cwkb-mic-period { display: flex; flex-wrap: wrap; align-items: center; gap: var(--cwkb-s-2); padding-bottom: var(--cwkb-s-2); border-bottom: 1px solid var(--cwkb-hairline); }
.cwkb-mic-period-label {
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
  font-weight: var(--cwkb-fw-medium);
}
/* The type buttons read as one segmented control: the chosen one is
   filled, the others stay quiet. */
.cwkb-mic-type-btn {
  display: inline-flex;
  align-items: center;
  height: 26px;
  padding: 0 10px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  background: transparent;
  color: var(--cwkb-text-2);
  font: inherit;
  font-size: var(--cwkb-fs-meta);
  cursor: pointer;
  transition: background-color var(--cwkb-dur) var(--cwkb-ease), border-color var(--cwkb-dur) var(--cwkb-ease), color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-mic-type-btn:hover { background: var(--cwkb-hover); color: var(--cwkb-text); }
.cwkb-mic-type-btn:focus-visible {
  border-color: var(--cwkb-accent);
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--cwkb-accent));
  outline-offset: 1px;
}
.cwkb-mic-type-btn[data-active='true'] {
  border-color: var(--cwkb-accent);
  background: var(--cwkb-accent-soft);
  color: var(--cwkb-accent);
  font-weight: var(--cwkb-fw-medium);
}
/* The report type as a dropdown: the list grows with the reader's own
   templates, so the choice cannot stay a row of buttons. It reuses the
   knowledge-base picker's look and opens upward, like it does. */
.cwkb-mic-type { position: relative; display: inline-flex; min-width: 0; }
/* The template list: one card per template, each with a name, a prompt
   and the two things a reader does with it — use it, drop it. */
.cwkb-mic-templates { display: flex; flex-direction: column; gap: var(--cwkb-s-2); }
.cwkb-mic-template-list { display: flex; flex-direction: column; gap: var(--cwkb-s-2); }
.cwkb-mic-template-card {
  display: flex;
  flex-direction: column;
  gap: var(--cwkb-s-2);
  padding: var(--cwkb-s-3);
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-card);
  background: var(--cwkb-inset);
}
.cwkb-mic-template-card[data-selected='true'] {
  border-color: var(--cwkb-accent);
  background: var(--cwkb-accent-soft);
}
.cwkb-mic-template-head { display: flex; align-items: center; gap: var(--cwkb-s-2); }
.cwkb-mic-template-name {
  flex: 1 1 auto;
  min-width: 0;
  height: 28px;
  padding: 0 8px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  background: var(--cwkb-field);
  color: var(--cwkb-text);
  font: inherit;
  font-size: var(--cwkb-fs-meta);
}
.cwkb-mic-template-name:focus-visible {
  border-color: var(--cwkb-accent);
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--cwkb-accent));
  outline-offset: 1px;
}
.cwkb-mic-template-use,
.cwkb-mic-template-save {
  flex: 0 0 auto;
  height: 26px;
  padding: 0 10px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  background: transparent;
  color: var(--cwkb-text-2);
  font: inherit;
  font-size: var(--cwkb-fs-meta);
  cursor: pointer;
}
.cwkb-mic-template-use:hover,
.cwkb-mic-template-save:hover { background: var(--cwkb-hover); color: var(--cwkb-text); }
.cwkb-mic-template-use[data-kind='primary'],
.cwkb-mic-template-save {
  border-color: var(--cwkb-accent);
  background: var(--cwkb-accent);
  color: var(--cwkb-on-accent, #fff);
}
/* Nothing to save: the button steps back instead of pretending to work. */
.cwkb-mic-template-save:disabled {
  border-color: var(--cwkb-line);
  background: transparent;
  color: var(--cwkb-text-3);
  cursor: not-allowed;
}
.cwkb-mic-template-delete {
  flex: 0 0 auto;
  width: 26px;
  height: 26px;
  border: 1px solid transparent;
  border-radius: var(--cwkb-r-control);
  background: transparent;
  color: var(--cwkb-text-3);
  font: inherit;
  font-size: var(--cwkb-fs-meta);
  line-height: 1;
  cursor: pointer;
}
.cwkb-mic-template-delete:hover {
  border-color: var(--cwkb-danger, var(--cwkb-text-3));
  color: var(--cwkb-danger, var(--cwkb-text-3));
}
.cwkb-mic-template-prompt {
  box-sizing: border-box;
  width: 100%;
  min-height: 72px;
  padding: var(--cwkb-s-2);
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  background: var(--cwkb-field);
  color: var(--cwkb-text);
  font: inherit;
  font-size: var(--cwkb-fs-meta);
  line-height: var(--cwkb-lh-ui);
  resize: vertical;
}
.cwkb-mic-template-prompt:focus-visible {
  border-color: var(--cwkb-accent);
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--cwkb-accent));
  outline-offset: 1px;
}
/* The tab holds two groups: the built-in kinds the reader may rewrite, and
   the reader's own templates. The group head tells the reader which is
   which without adding a card around the card. */
.cwkb-mic-template-group { display: flex; flex-direction: column; gap: var(--cwkb-s-2); }
.cwkb-mic-template-group + .cwkb-mic-template-group {
  margin-top: var(--cwkb-s-2);
  padding-top: var(--cwkb-s-3);
  border-top: 1px dashed var(--cwkb-line);
}
.cwkb-mic-template-group-head {
  display: flex;
  align-items: baseline;
  gap: var(--cwkb-s-2);
}
.cwkb-mic-template-group-title {
  flex: 0 0 auto;
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-meta);
  font-weight: var(--cwkb-fw-medium);
}
.cwkb-mic-template-group-hint {
  flex: 1 1 auto;
  min-width: 0;
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
}
/* A built-in kind has no name to edit: the kind is what it is, only its
   prompt is the reader's. */
.cwkb-mic-template-kind {
  flex: 1 1 auto;
  min-width: 0;
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-meta);
  font-weight: var(--cwkb-fw-medium);
}
.cwkb-mic-template-card[data-builtin='true'] { background: var(--cwkb-field); }
.cwkb-mic-template-card[data-builtin='true'] .cwkb-mic-template-prompt { min-height: 56px; }
/* The mark that says which of the built-in kinds a card is. */
.cwkb-mic-template-tag {
  flex: 0 0 auto;
  padding: 1px 6px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
}
/* The button that gives the built-in prompt back. */
.cwkb-mic-template-reset {
  flex: 0 0 auto;
  height: 26px;
  padding: 0 10px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  background: transparent;
  color: var(--cwkb-text-2);
  font: inherit;
  font-size: var(--cwkb-fs-meta);
  cursor: pointer;
}
.cwkb-mic-template-reset:hover { background: var(--cwkb-hover); color: var(--cwkb-text); }
/* The line under the editor that says what the box does. */
.cwkb-mic-template-note {
  margin: 0;
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
}
.cwkb-mic-input,
.cwkb-mic-select {
  box-sizing: border-box;
  min-width: 0;
  height: 28px;
  padding: 0 8px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  background: var(--cwkb-field);
  color: var(--cwkb-text);
  font: inherit;
  font-size: var(--cwkb-fs-meta);
  outline: none;
  transition: border-color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-mic-input { flex: 1 1 auto; }
.cwkb-mic-select { flex: 0 1 180px; }
.cwkb-mic-input:hover,
.cwkb-mic-select:hover { border-color: var(--cwkb-line-strong); }
.cwkb-mic-input:focus-visible,
.cwkb-mic-select:focus-visible { border-color: var(--cwkb-accent); outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--cwkb-accent)); outline-offset: 1px; }

/* Tabs: transcript and report share one pane; only one is visible at a time. */
.cwkb-mic-tabs { display: flex; align-items: center; gap: 2px; width: 100%; border-bottom: 1px solid var(--cwkb-hairline); }
.cwkb-mic-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 12px;
  border: 0;
  background: transparent;
  color: var(--cwkb-text-2);
  font: inherit;
  font-size: var(--cwkb-fs-ui);
  cursor: pointer;
  transition: color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-mic-tab:hover { color: var(--cwkb-text); }
.cwkb-mic-tab[data-active="true"] { color: var(--cwkb-text); font-weight: var(--cwkb-fw-semibold); }
.cwkb-mic-tab[data-active="true"]::after {
  content: "";
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: -1px;
  height: 2px;
  border-radius: var(--cwkb-r-tag) var(--cwkb-r-tag) 0 0;
  background: var(--cwkb-accent);
}
.cwkb-mic-tab-dot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: var(--cwkb-error); }
.cwkb-mic-pane { display: flex; flex-direction: column; gap: var(--cwkb-s-2); box-sizing: border-box; width: 100%; min-width: 0; }
.cwkb-mic-pane-body {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  min-height: 160px;
  max-height: 50vh;
  padding: var(--cwkb-s-3);
  overflow: auto;
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-card);
  background: var(--cwkb-inset);
  font-size: var(--cwkb-fs-body);
  line-height: var(--cwkb-lh-body);
  word-break: break-word;
}
.cwkb-mic-text { white-space: pre-wrap; }
.cwkb-mic-text[data-empty="true"],
.cwkb-mic-pane-body span[data-empty="true"] { color: var(--cwkb-text-3); }
.cwkb-mic-live { color: var(--cwkb-text-2); }

/* Actions stay in one tidy row. */
.cwkb-mic-actions { display: flex; flex-wrap: wrap; gap: 6px; width: 100%; }
.cwkb-mic-btn-text {
  height: 28px;
  padding: 0 11px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  background: transparent;
  color: var(--cwkb-text);
  font: inherit;
  font-size: var(--cwkb-fs-meta);
  white-space: nowrap;
  cursor: pointer;
  transition: background-color var(--cwkb-dur) var(--cwkb-ease), border-color var(--cwkb-dur) var(--cwkb-ease), color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-mic-btn-text:hover:not(:disabled) { background: var(--cwkb-hover); border-color: var(--cwkb-line-strong); }
.cwkb-mic-btn-text:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--cwkb-accent)); outline-offset: 1px; }
.cwkb-mic-btn-text[data-kind="primary"] { border-color: transparent; background: var(--dsw-alias-button-primary-fill); color: var(--cwkb-on-accent); }
.cwkb-mic-btn-text[data-kind="primary"]:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); border-color: transparent; }
.cwkb-mic-btn-text[data-kind="stop"] { border-color: color-mix(in srgb, var(--cwkb-error) 40%, transparent); color: var(--cwkb-error); }
.cwkb-mic-btn-text[data-kind="stop"]:hover:not(:disabled) { background: var(--cwkb-error-soft); border-color: color-mix(in srgb, var(--cwkb-error) 55%, transparent); }
.cwkb-mic-btn-text:disabled { opacity: .5; cursor: default; }
.cwkb-mic-start {
  box-sizing: border-box;
  width: 100%;
  min-height: 34px;
  border: 1px solid transparent;
  border-radius: var(--cwkb-r-control);
  background: var(--dsw-alias-button-primary-fill);
  color: var(--cwkb-on-accent);
  font: inherit;
  font-size: var(--cwkb-fs-ui);
  font-weight: var(--cwkb-fw-semibold);
  cursor: pointer;
  transition: background-color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-mic-start:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); }
.cwkb-mic-start:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--cwkb-accent)); outline-offset: 2px; }
.cwkb-mic-start:disabled { opacity: .6; cursor: progress; }

/* The recording version switch: the personal recorder streams into the live
   service, the meeting recorder hands its audio to the speaker-separation
   service, which decodes everything at once. */
.cwkb-mic-version {
  display: inline-flex;
  margin-bottom: var(--cwkb-s-2);
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  overflow: hidden;
}
.cwkb-mic-version-btn {
  height: 26px;
  padding: 0 12px;
  border: 0;
  background: transparent;
  color: var(--cwkb-text-2);
  font: inherit;
  font-size: var(--cwkb-fs-meta);
  white-space: nowrap;
  cursor: pointer;
  transition: background-color var(--cwkb-dur) var(--cwkb-ease), color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-mic-version-btn:hover:not(:disabled) { background: var(--cwkb-hover); color: var(--cwkb-text); }
.cwkb-mic-version-btn[data-active="true"] { background: var(--cwkb-accent-soft); color: var(--cwkb-accent); font-weight: var(--cwkb-fw-medium); }
.cwkb-mic-version-btn:disabled { opacity: .5; cursor: default; }

.cwkb-mic-hint { margin: 0 0 var(--cwkb-s-2); color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); line-height: var(--cwkb-lh-ui); }

/* Speaker-attributed sentences of a meeting recording. */
.cwkb-mic-speakers { display: flex; flex-direction: column; gap: 6px; }
.cwkb-mic-speaker { display: flex; align-items: baseline; gap: var(--cwkb-s-2); margin: 0; }
.cwkb-mic-speaker-tag {
  flex: none;
  height: 18px;
  padding: 0 6px;
  border-radius: var(--cwkb-r-tag);
  background: var(--cwkb-inset);
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-tag);
  font-weight: var(--cwkb-fw-medium);
  line-height: 18px;
  letter-spacing: var(--cwkb-track-tag);
}
.cwkb-mic-speaker-text { margin: 0; }

.cwkb-mic-step { margin: 0; color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); }
.cwkb-mic-error { margin: 0; color: var(--cwkb-error); font-size: var(--cwkb-fs-meta); line-height: var(--cwkb-lh-ui); }
.cwkb-mic-notice { margin: 0; color: var(--cwkb-success); font-size: var(--cwkb-fs-meta); }
.cwkb-mic-stack {
  max-height: 80px;
  margin: 0;
  overflow: auto;
  color: var(--cwkb-text-3);
  font-family: var(--cwkb-font-mono);
  font-size: var(--cwkb-fs-tag);
  line-height: 14px;
  white-space: pre-wrap;
  word-break: break-all;
}

/* Markdown report typography. */
.cwkb-md { color: var(--cwkb-text); font-size: var(--cwkb-fs-body); line-height: var(--cwkb-lh-body); }
.cwkb-md > :first-child { margin-top: 0; }
.cwkb-md > :last-child { margin-bottom: 0; }
.cwkb-md-h { margin: var(--cwkb-s-4) 0 6px; font-weight: var(--cwkb-fw-semibold); line-height: var(--cwkb-lh-title); }
.cwkb-md-h:nth-child(1) { margin-top: 0; font-size: var(--cwkb-fs-display); }
.cwkb-md h1 { font-size: var(--cwkb-fs-display); }
.cwkb-md h2 { font-size: var(--cwkb-fs-section); }
.cwkb-md h3 { font-size: var(--cwkb-fs-section); }
.cwkb-md h4, .cwkb-md h5, .cwkb-md h6 { font-size: var(--cwkb-fs-ui); }
.cwkb-md-p { margin: 0 0 var(--cwkb-s-2); }
.cwkb-md-list { margin: 0 0 var(--cwkb-s-2); padding-left: 20px; }
.cwkb-md-list li { margin: 2px 0; }
.cwkb-md-quote { margin: 0 0 var(--cwkb-s-2); padding: 2px 10px; border-left: 2px solid var(--cwkb-line-strong); color: var(--cwkb-text-2); }
.cwkb-md-hr { margin: var(--cwkb-s-3) 0; border: 0; border-top: 1px solid var(--cwkb-hairline); }
.cwkb-md-code {
  padding: 1px 4px;
  border-radius: var(--cwkb-r-tag);
  background: var(--cwkb-inset);
  font-family: var(--cwkb-font-mono);
  font-size: var(--cwkb-fs-meta);
}
.cwkb-md-pre { margin: 0 0 var(--cwkb-s-2); padding: var(--cwkb-s-2) 10px; border-radius: var(--cwkb-r-card); background: var(--cwkb-inset); overflow: auto; }
.cwkb-md-pre code { font-family: var(--cwkb-font-mono); font-size: var(--cwkb-fs-meta); }
.cwkb-md a { color: var(--dsw-alias-link, var(--cwkb-accent)); text-decoration: none; }
.cwkb-md a:hover { text-decoration: underline; }

/* The veil under the bubble: a click anywhere outside the bubble
   closes it, the way a lightbox does, instead of forcing the reader
   back through the header button. */
.cwkb-meeting-veil {
  position: fixed;
  inset: 0;
  z-index: 2499;
}

/* The recording button turns into a pill while the mic is live: the
   dot alone said "recording" but not "for how long", so the elapsed
   time rides on the button itself. The pill grows out of the button
   rather than pushing the rest of the composer row, so nothing in
   the dock shifts while the meeting runs. */
.cwkb-mic-btn[data-recording='true'] {
  width: auto;
  min-width: 26px;
  padding: 0 9px;
  gap: 6px;
  border-radius: 13px;
}
.cwkb-mic-time {
  font-family: var(--cwkb-font-mono);
  font-size: var(--cwkb-fs-meta);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
}

/* The equalizer: three bars breathing while the mic is live. One
   animated element on the button, nothing else on the page moves. */
.cwkb-mic-bars {
  display: inline-flex;
  gap: 2px;
  align-items: flex-end;
  height: 12px;
}
.cwkb-mic-bar {
  width: 2.5px;
  height: 4px;
  border-radius: 1px;
  background: currentColor;
  animation: cwkb-mic-bar 900ms ease-in-out infinite;
}
.cwkb-mic-bar:nth-child(2) { animation-delay: 150ms; }
.cwkb-mic-bar:nth-child(3) { animation-delay: 300ms; }
@keyframes cwkb-mic-bar {
  0%, 100% { height: 4px; }
  50% { height: 12px; }
}

/* The knowledge base picker in the report row: a labelled select
   sitting right of the save button, so the save target is chosen
   in the same breath as the save. */
.cwkb-mic-kb {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--cwkb-s-2);
  color: var(--cwkb-text-muted);
  font-size: var(--cwkb-fs-ui);
  white-space: nowrap;
}

/* The picker is a button, not a native select: the native dropdown
   opens downward and the bubble scrolls, so the list would be cut
   off. This one opens upward, out of the bubble's reach. */
.cwkb-mic-kb-trigger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  max-width: 200px;
  padding: 0 8px 0 10px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  background: var(--cwkb-field);
  color: var(--cwkb-text);
  font: inherit;
  font-size: var(--cwkb-fs-meta);
  cursor: pointer;
  transition: border-color var(--cwkb-dur) var(--cwkb-ease), background-color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-mic-kb-trigger:hover { border-color: var(--cwkb-line-strong); background: var(--cwkb-hover); }
.cwkb-mic-kb-trigger:focus-visible {
  border-color: var(--cwkb-accent);
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--cwkb-accent));
  outline-offset: 1px;
}
.cwkb-mic-kb-trigger[data-open='true'] { border-color: var(--cwkb-accent); }
.cwkb-mic-kb-value {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cwkb-mic-kb-caret {
  flex: 0 0 auto;
  color: var(--cwkb-text-3);
  transition: transform var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-mic-kb-trigger[data-open='true'] .cwkb-mic-kb-caret { transform: rotate(180deg); }

/* The list: anchored above the trigger, so it never hides under the
   bubble's bottom edge. */
.cwkb-mic-kb-menu {
  position: absolute;
  bottom: calc(100% + 4px);
  left: 0;
  z-index: 40;
  min-width: 100%;
  max-height: 220px;
  overflow: auto;
  padding: 4px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-card);
  background: var(--dsw-specific-menu, var(--dsw-menu-surface-fill, var(--cwkb-raised)));
  -webkit-backdrop-filter: var(--dsw-menu-backdrop-filter, none);
  backdrop-filter: var(--dsw-menu-backdrop-filter, none);
  box-shadow: var(--cwkb-shadow-menu);
  animation: cwkb-pop 120ms var(--cwkb-ease);
}
.cwkb-mic-kb-menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 30px;
  padding: 0 8px;
  border: 0;
  border-radius: var(--cwkb-r-control);
  background: transparent;
  color: var(--cwkb-text);
  font: inherit;
  font-size: var(--cwkb-fs-ui);
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 100ms var(--cwkb-ease);
}
.cwkb-mic-kb-menu-item:hover { background: var(--cwkb-hover); }
.cwkb-mic-kb-menu-item[aria-selected='true'] {
  background: var(--cwkb-accent-soft);
  color: var(--cwkb-accent);
  font-weight: var(--cwkb-fw-medium);
}
.cwkb-mic-kb-menu-empty {
  padding: 8px;
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
  white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  .cwkb-mic-bars,
  .cwkb-mic-bar { animation: none; }
  .cwkb-mic-bar { height: 8px; }
}
`
/** Inject the meeting styles once, tagged for the plugin's own teardown. */
function installMeetingStyles() {
  if (typeof document === 'undefined')
    return
  installDesignStyles()
  const tagId = `${NS}/meeting.css`
  if (document.querySelector(`style[data-plugin-css="${tagId}"]`))
    return
  const tag = document.createElement('style')
  tag.dataset.plugin = NS
  tag.dataset.pluginCss = tagId
  tag.textContent = MEETING_CSS
  document.head.appendChild(tag)
}

/**
 * Encode raw bytes as base64, without the argument limit of `apply`.
 * @param {Uint8Array} bytes - the bytes to encode.
 * @returns {string} the base64 text.
 */
function bytesToBase64(bytes) {
  // The recorder hands over 16-bit samples, so the buffer is read as raw
  // bytes first: `String.fromCharCode` only takes one byte per value.
  const view = bytes instanceof Uint8Array
    ? bytes
    : new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let binary = ''
  const step = 0x8000
  for (let i = 0; i < view.length; i += step)
    binary += String.fromCharCode.apply(null, view.subarray(i, i + step))
  return btoa(binary)
}

/**
 * Turn floating point samples into 16-bit PCM.
 * @param {Float32Array} samples - the samples, between -1 and 1.
 * @returns {Int16Array} the PCM bytes.
 */
function samplesToInt16(samples) {
  const out = new Int16Array(samples.length)
  for (let i = 0; i < samples.length; i++) {
    const value = Math.max(-1, Math.min(1, samples[i]))
    out[i] = value < 0 ? value * 0x8000 : value * 0x7FFF
  }
  return out
}

/**
 * The microphone recorder.
 *
 * The recognition service wants 16 kHz mono PCM, so the recorder resamples
 * whatever the browser's audio context produces and hands the frames out in
 * fixed pieces.
 */
class PcmRecorder {
  /**
   * @param {object} options - the recorder options.
   * @param {number} [options.sampleRate] - the wanted sample rate.
   * @param {number} [options.frameMs] - the length of one frame in milliseconds.
   * @param {(bytes: Int16Array) => void} [options.onFrame] - the frame sink.
   */
  constructor(options) {
    this.sampleRate = typeof options?.sampleRate === 'number' ? options.sampleRate : 16000
    this.frameMs = typeof options?.frameMs === 'number' ? options.frameMs : 600
    this.onFrame = typeof options?.onFrame === 'function' ? options.onFrame : () => { }
    this.context = null
    this.stream = null
    this.source = null
    this.processor = null
    this.silence = null
    this.pending = new Float32Array(0)
    this.running = false
  }

  /**
   * Ask for the microphone and start the capture.
   * @returns {Promise<void>} resolved once the recorder runs.
   */
  async start() {
    if (this.running)
      return
    const media = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined
    if (!media || typeof media.getUserMedia !== 'function')
      throw new Error('这个浏览器不支持麦克风录音')
    this.stream = await media.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    })
    const AudioContextClass = typeof window !== 'undefined'
      ? (window.AudioContext ?? window.webkitAudioContext)
      : undefined
    if (typeof AudioContextClass !== 'function')
      throw new Error('这个浏览器不支持 Web Audio')
    try {
      this.context = new AudioContextClass({ sampleRate: this.sampleRate })
    }
    catch {
      this.context = new AudioContextClass()
    }
    if (this.context.state === 'suspended')
      await this.context.resume()
    this.source = this.context.createMediaStreamSource(this.stream)
    // The capture node is the one API that can be missing from a hardened or
    // embedded browser; failing here names the problem instead of failing
    // later with a generic "not a function".
    if (typeof this.context.createScriptProcessor !== 'function')
      throw new Error('这个浏览器不支持 ScriptProcessor 采集接口（请用最新版 Chrome / Edge）')
    this.processor = this.context.createScriptProcessor(4096, 1, 1)
    this.processor.onaudioprocess = (event) => this._onAudio(event)
    this.source.connect(this.processor)
    // The processor only runs when it is connected to the destination; a
    // muted gain keeps the microphone out of the speakers.
    this.silence = this.context.createGain()
    this.silence.gain.value = 0
    this.processor.connect(this.silence)
    this.silence.connect(this.context.destination)
    this.running = true
  }

  /**
   * Stop the capture and release the microphone.
   * @returns {void} nothing.
   */
  stop() {
    this.running = false
    if (this.processor !== null) {
      this.processor.onaudioprocess = null
      try {
        this.processor.disconnect()
      }
      catch {
        // The node is already disconnected.
      }
      this.processor = null
    }
    if (this.source !== null) {
      try {
        this.source.disconnect()
      }
      catch {
        // The node is already disconnected.
      }
      this.source = null
    }
    if (this.stream !== null) {
      for (const track of this.stream.getTracks())
        track.stop()
      this.stream = null
    }
    if (this.context !== null) {
      const context = this.context
      this.context = null
      context.close().catch(() => { })
    }
  }

  /** Resample one block of audio to the wanted rate. */
  _resample(input) {
    const from = this.context?.sampleRate ?? this.sampleRate
    if (from === this.sampleRate)
      return input
    const ratio = from / this.sampleRate
    const length = Math.floor(input.length / ratio)
    const out = new Float32Array(length)
    for (let i = 0; i < length; i++) {
      const position = i * ratio
      const index = Math.floor(position)
      const frac = position - index
      const first = input[index] ?? 0
      const second = input[index + 1] ?? first
      out[i] = first + (second - first) * frac
    }
    return out
  }

  /** Read one block of recorded audio and hand the finished frames out. */
  _onAudio(event) {
    const input = event.inputBuffer.getChannelData(0)
    const resampled = this._resample(input)
    const merged = new Float32Array(this.pending.length + resampled.length)
    merged.set(this.pending, 0)
    merged.set(resampled, this.pending.length)
    this.pending = merged
    const frameSamples = Math.round(this.sampleRate * this.frameMs / 1000)
    while (this.pending.length >= frameSamples) {
      const frame = this.pending.subarray(0, frameSamples)
      this.pending = this.pending.slice(frameSamples)
      this.onFrame(samplesToInt16(frame))
    }
  }
}

/**
 * The one live recording, kept outside the component so a recording survives
 * switching sessions or closing the bubble: the host owns the session, and
 * coming back to any composer reattaches the panel to it.
 */
const live = {
  recorder: null,
  sessionId: '',
  startedAt: 0,
  chain: Promise.resolve(),
  listener: null,
}

/** Hand a recorded frame to the host without depending on a mounted panel. */
function pushChunk(sessionId, bytes) {
  live.chain = live.chain.then(async () => {
    const reply = await bridgeRead('meeting-chunk', { sessionId, chunk: bytesToBase64(bytes) })
    if (reply?.session && typeof live.listener === 'function')
      live.listener(reply.session)
  }).catch((error) => {
    console.error('[dsh-cntokenworld-kb] meeting-chunk:', error)
  })
  return live.chain
}

/** Drop every reference to a finished recording. */
function forgetLive() {
  live.recorder = null
  live.sessionId = ''
  live.startedAt = 0
}

/**
 * The key the reader's report templates are kept under.
 *
 * The templates are the reader's own words, so they stay in the reader's
 * browser: no host round trip, and they survive a reload of the panel.
 */
const TEMPLATE_STORAGE_KEY = 'dsh-cntokenworld-kb:report-templates'

/**
 * Read the stored templates.
 *
 * A browser that refuses the storage (private mode) simply has none:
 * the panel then keeps them for the run only.
 * @returns {Array<{id: string, name: string, prompt: string}>} the templates.
 */
function readStoredTemplates() {
    try {
        if (typeof localStorage === 'undefined')
            return []
        const raw = localStorage.getItem(TEMPLATE_STORAGE_KEY)
        if (typeof raw !== 'string' || raw === '')
            return []
        const parsed = JSON.parse(raw)
        if (!Array.isArray(parsed))
            return []
        return parsed
            .filter(entry => entry && typeof entry.id === 'string' && entry.id !== '')
            .map(entry => ({
                id: entry.id,
                name: typeof entry.name === 'string' ? entry.name : '',
                prompt: typeof entry.prompt === 'string' ? entry.prompt : '',
            }))
    }
    catch {
        return []
    }
}

/**
 * Store the templates.
 * @param {Array<object>} list - the templates to keep.
 * @returns {void}
 */
function writeStoredTemplates(list) {
    try {
        if (typeof localStorage === 'undefined')
            return
        localStorage.setItem(TEMPLATE_STORAGE_KEY, JSON.stringify(list))
    }
    catch {
        // A browser that refuses the storage keeps the templates in memory.
    }
}

/**
 * The key the reader's overrides of the built-in prompts are kept under.
 *
 * The three built-in kinds ship with a prompt the service wrote. The reader
 * may rewrite any of them, and the rewrite is the reader's own words, so it
 * lives next to the reader's own templates in the same browser.
 */
const OVERRIDE_STORAGE_KEY = 'dsh-cntokenworld-kb:report-template-overrides'

/**
 * The built-in report kinds.
 *
 * Each one names a prompt the service wrote; the reader may replace it.
 */
const BUILTIN_REPORT_KINDS = [
    { id: 'meeting', nameKey: 'meeting.reportTypeMeeting', fallback: '本次会议' },
    { id: 'weekly', nameKey: 'meeting.reportTypeWeekly', fallback: '本周汇总' },
    { id: 'monthly', nameKey: 'meeting.reportTypeMonthly', fallback: '本月汇总' },
]

/**
 * Read the reader's rewrites of the built-in prompts.
 *
 * @returns {Object<string, string>} the prompt per built-in kind.
 */
function readTemplateOverrides() {
    try {
        if (typeof localStorage === 'undefined')
            return {}
        const raw = localStorage.getItem(OVERRIDE_STORAGE_KEY)
        if (typeof raw !== 'string' || raw === '')
            return {}
        const parsed = JSON.parse(raw)
        if (!parsed || typeof parsed !== 'object')
            return {}
        const out = {}
        for (const kind of BUILTIN_REPORT_KINDS) {
            const value = parsed[kind.id]
            if (typeof value === 'string')
                out[kind.id] = value
        }
        return out
    }
    catch {
        return {}
    }
}

/**
 * Store the reader's rewrites of the built-in prompts.
 * @param {Object<string, string>} map - the prompt per built-in kind.
 * @returns {void}
 */
function writeTemplateOverrides(map) {
    try {
        if (typeof localStorage === 'undefined')
            return
        localStorage.setItem(OVERRIDE_STORAGE_KEY, JSON.stringify(map))
    }
    catch {
        // A browser that refuses the storage keeps them for the run only.
    }
}

/**
 * The report type picker.
 *
 * A dropdown, not a row of buttons: the list grows with the reader's own
 * templates, and a row would push the report body off the bubble. It
 * opens upward, like the knowledge base picker, because the bubble sits
 * at the bottom of the screen.
 * @param {object} props - the picker's props.
 * @returns {object} the rendered picker.
 */
function ReportTypePicker(props) {
    const { reportType, templates, onChange, labels } = props
    const [open, setOpen] = useState(false)
    const rootRef = useRef(null)

    useEffect(() => {
        if (!open)
            return undefined
        const close = event => {
            if (rootRef.current && !rootRef.current.contains(event.target))
                setOpen(false)
        }
        const onKey = event => {
            if (event.key === 'Escape')
                setOpen(false)
        }
        document.addEventListener('mousedown', close)
        document.addEventListener('keydown', onKey)
        return () => {
            document.removeEventListener('mousedown', close)
            document.removeEventListener('keydown', onKey)
        }
    }, [open])

    // The three built-in kinds, then the reader's own templates.
    const kinds = [
        { id: 'meeting', name: labels.meeting },
        { id: 'weekly', name: labels.weekly },
        { id: 'monthly', name: labels.monthly },
    ]
    const current = kinds.find(kind => kind.id === reportType)
        ?? templates.find(template => template.id === reportType)
    const currentName = current ? current.name : labels.meeting

    return h('div', { className: 'cwkb-mic-type', ref: rootRef },
        h('button', {
            type: 'button',
            className: 'cwkb-mic-kb-trigger',
            'data-open': open ? 'true' : 'false',
            'aria-haspopup': 'listbox',
            'aria-expanded': open ? 'true' : 'false',
            'aria-label': labels.meeting,
            onClick: () => setOpen(current => !current),
        },
            h('span', { className: 'cwkb-mic-kb-value' }, currentName),
            h('svg', {
                className: 'cwkb-mic-kb-caret',
                width: 10,
                height: 10,
                viewBox: '0 0 16 16',
                fill: 'none',
                'aria-hidden': true,
            },
                h('path', {
                    d: 'M4 6.5 8 10.5 12 6.5',
                    stroke: 'currentColor',
                    strokeWidth: '1.4',
                    strokeLinecap: 'round',
                    strokeLinejoin: 'round',
                }),
            ),
        ),
        open
            ? h('div', { className: 'cwkb-mic-kb-menu', role: 'listbox' },
                kinds.map(kind => h('button', {
                    key: kind.id,
                    type: 'button',
                    role: 'option',
                    className: 'cwkb-mic-kb-menu-item',
                    'aria-selected': kind.id === reportType ? 'true' : 'false',
                    onClick: () => {
                        onChange(kind.id)
                        setOpen(false)
                    },
                }, kind.name)),
                templates.length === 0
                    ? h('div', { className: 'cwkb-mic-kb-menu-empty' }, labels.empty)
                    : null,
                templates.map(template => h('button', {
                    key: template.id,
                    type: 'button',
                    role: 'option',
                    className: 'cwkb-mic-kb-menu-item',
                    'aria-selected': template.id === reportType ? 'true' : 'false',
                    onClick: () => {
                        onChange(template.id)
                        setOpen(false)
                    },
                }, template.name)),
            )
            : null,
    )
}

/**
 * The knowledge base picker.
 *
 * It is a button with its own list, not a native select: the native
 * dropdown opens downward, and the meeting bubble sits at the bottom
 * of the screen and scrolls, so the list would open into the clip.
 * This list opens upward instead, out of the bubble's reach.
 * @param {object} props - the picker's props.
 * @returns {object} the rendered picker.
 */
function KnowledgeBasePicker(props) {
  const { bases, value, onChange, label } = props
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)

  // A click anywhere else closes the list; a click inside keeps it open.
  useEffect(() => {
    if (!open)
      return undefined
    const close = event => {
      if (rootRef.current && !rootRef.current.contains(event.target))
        setOpen(false)
    }
    const onKey = event => {
      if (event.key === 'Escape')
        setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const current = bases.find(base => base.id === value)
  const currentName = current ? (current.name || current.id) : ''

  return h('div', { className: 'cwkb-mic-kb', ref: rootRef },
    h('span', null, label),
    h('button', {
      type: 'button',
      className: 'cwkb-mic-kb-trigger',
      'data-open': open ? 'true' : 'false',
      'aria-haspopup': 'listbox',
      'aria-expanded': open ? 'true' : 'false',
      'aria-label': label,
      onClick: () => setOpen(current => !current),
    },
      h('span', { className: 'cwkb-mic-kb-value' }, currentName === '' ? label : currentName),
      h('svg', {
        className: 'cwkb-mic-kb-caret',
        width: 10,
        height: 10,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': true,
      },
        h('path', {
          d: 'M4 6.5 8 10.5 12 6.5',
          stroke: 'currentColor',
          strokeWidth: '1.4',
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      ),
    ),
    open
      ? h('div', { className: 'cwkb-mic-kb-menu', role: 'listbox' },
          bases.length === 0
            ? h('div', { className: 'cwkb-mic-kb-menu-empty' }, props.emptyText)
            : bases.map(base => h('button', {
                key: base.id,
                type: 'button',
                role: 'option',
                className: 'cwkb-mic-kb-menu-item',
                'aria-selected': base.id === value ? 'true' : 'false',
                onClick: () => {
                  onChange(base.id)
                  setOpen(false)
                },
              }, base.name || base.id)),
        )
      : null,
  )
}

/**
 * The microphone button under the composer.
 *
 * Clicking the button only opens the panel; recording starts when the user
 * presses the explicit button inside it. Closing the panel never stops a
 * running recording, so the user can come back to it at any time.
 * @param {object} props - the slot's props.
 * @returns {object} the rendered button.
 */
function MeetingDock(props) {
  const tx = (key, fallback, params) => translate(props.t, key, fallback, params)
  const [state, setState] = useState(() => live.sessionId === '' ? 'idle' : 'recording')
  const [sessionId, setSessionId] = useState(() => live.sessionId)
  const [version, setVersion] = useState('personal')
  const [online, setOnline] = useState('')
  const [text, setText] = useState('')
  const [speakers, setSpeakers] = useState([])
  const [personalAvailable, setPersonalAvailable] = useState(false)
  const [meetingAvailable, setMeetingAvailable] = useState(false)
  const [statusDetail, setStatusDetail] = useState('')
  const [error, setError] = useState('')
  const [startedAt, setStartedAt] = useState(() => live.startedAt)
  const [elapsed, setElapsed] = useState(0)
  const [panelOpen, setPanelOpen] = useState(false)
  const [bases, setBases] = useState([])
  const [knowledgeBaseId, setKnowledgeBaseId] = useState('')
  const [title, setTitle] = useState('')
  const [notice, setNotice] = useState('')
  const [step, setStep] = useState('')
  const [stack, setStack] = useState('')
  const [report, setReport] = useState('')
  const [reporting, setReporting] = useState(false)
  // The report type: this meeting, or the roll-up of the week or the
  // month, or one of the reader's own templates. One choice, one button —
  // the type decides what the report covers, the button always says
  // "generate report".
  const [reportType, setReportType] = useState('meeting')
  const [perioding, setPerioding] = useState(false)
  // The reader's own report templates: their own prompt to the model.
  const [templates, setTemplates] = useState([])
  const [templateBusy, setTemplateBusy] = useState(false)
  // The reader's rewrites of the three built-in prompts.
  const [overrides, setOverrides] = useState({})
  // The built-in prompts as the service writes them, read from the host:
  // a reader who wants to change one has to see it first.
  const [builtinPrompts, setBuiltinPrompts] = useState({})
  // Which template the template tab is editing.
  const [editingId, setEditingId] = useState('meeting')
  // What the editor holds: the reader's changes wait for the save button,
  // so a half-written prompt is never the prompt a report is written with.
  const [editPrompt, setEditPrompt] = useState('')
  const [editName, setEditName] = useState('')
  const [activeTab, setActiveTab] = useState('transcript')
  const [position, setPosition] = useState(null)
  const buttonRef = useRef(null)

  const fail = (where, error) => {
    console.error(`[dsh-cntokenworld-kb] ${where}:`, error)
    setStep('')
    const message = String(error?.message ?? error)
    setError(message)
    const trace = String(error?.stack ?? '')
    setStack(trace === '' ? '' : trace)
    if (trace !== '' && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(`${where}: ${message}\n${trace}`).catch(() => { })
    }
  }

  const defaultTitle = () => {
    const now = new Date()
    const pad = value => String(value).padStart(2, '0')
    return `会议纪要 ${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`
  }

  // Keep the mounted panel in step with frames arriving while it is open.
  useEffect(() => {
    const listener = current => {
      setOnline(current.online ?? '')
      setText(current.text ?? '')
      setSpeakers(Array.isArray(current.speakers) ? current.speakers : [])
    }
    live.listener = listener
    return () => {
      if (live.listener === listener)
        live.listener = null
    }
  }, [])

  // Reattach to a recording that was left running in a previous panel.
  useEffect(() => {
    if (live.sessionId === '')
      return
    bridgeRead('meeting-state', { sessionId: live.sessionId })
      .then(value => {
        const current = value?.session
        if (!current) {
          // The host restarted under an open recording: say so instead of
          // dropping back to idle as if the user had stopped it.
          forgetLive()
          setState('idle')
          setSessionId('')
          setError(tx('meeting.hostGone', '录音服务已重启或会话已失效，录音已中断'))
          return
        }
        setOnline(current.online ?? '')
        setText(current.text ?? '')
        setSpeakers(Array.isArray(current.speakers) ? current.speakers : [])
        if (current.status !== 'recording') {
          forgetLive()
          setState('idle')
          setSessionId('')
        }
      })
      .catch(() => { })
  }, [])

  useEffect(() => {
    if (state !== 'recording')
      return undefined
    const timer = setInterval(() => setElapsed(Date.now() - startedAt), 500)
    return () => clearInterval(timer)
  }, [state, startedAt])

  useEffect(() => {
    if (state !== 'recording' || sessionId === '')
      return undefined
    const refresh = () => {
      bridgeRead('meeting-state', { sessionId })
        .then(value => {
          const current = value?.session
          if (!current) {
            // The session vanished between frames: the host restarted (an
            // app update kills the in-memory session) or disposed it. The
            // microphone must stop here — recording into a session nobody
            // reads is a recording that silently loses everything it
            // records after this point.
            abandonRecording(tx('meeting.hostGone', '录音服务已重启或会话已失效，录音已中断'))
            return
          }
          setOnline(current.online ?? '')
          setText(current.text ?? '')
          setSpeakers(Array.isArray(current.speakers) ? current.speakers : [])
        })
        .catch(() => {
          // The host is unreachable: same answer as above, so the recorder
          // stops instead of capturing into the void.
          abandonRecording(tx('meeting.hostGone', '录音服务已重启或会话已失效，录音已中断'))
        })
    }
    const timer = setInterval(refresh, 500)
    return () => clearInterval(timer)
  }, [state, sessionId])

  // Whether the recorder may run at all: the recognition service has to be
  // switched on and carry a usable address. The host reads its own
  // configuration here, so the button stays off until the addresses are set.
  useEffect(() => {
    let live = true
    /** Turn one version's report into the state the client works with. */
    const read = (report, version) => {
      const usable = report?.enabled === true && String(report?.urlProblem ?? '') === ''
      return {
        version,
        usable,
        detail: usable ? '' : String(report?.detail ?? ''),
      }
    }
    const apply = (personal, meeting) => {
      if (!live)
        return
      setPersonalAvailable(personal.usable)
      setMeetingAvailable(meeting.usable)
      setStatusDetail(personal.detail || meeting.detail)
      // A version that cannot run must not stay selected: fall back to the
      // one the configuration allows.
      setVersion(current => {
        const usable = value => value === 'meeting' ? meeting.usable : personal.usable
        if (usable(current))
          return current
        if (usable('personal'))
          return 'personal'
        if (usable('meeting'))
          return 'meeting'
        return current
      })
    }
    const readStatus = () => {
      bridgeRead('asr-status', {})
        .then(value => {
          if (!live)
            return
          const status = value?.status
          if (!status)
            throw new Error('the host did not report the recognition state')
          const personal = status.personal ?? {}
          const meeting = status.meeting ?? {}
          apply(
            { usable: personal.usable === true, detail: personal.usable === true ? '' : String(personal.detail ?? '') },
            { usable: meeting.usable === true, detail: meeting.usable === true ? '' : String(meeting.detail ?? '') },
          )
        })
        .catch(() => {
          // A host that does not know the new route yet still answers the
          // self-test, which carries the same switch: fall back to it.
          Promise.all([
            bridgeRead('meeting-selftest', { version: 'personal' }).catch(() => null),
            bridgeRead('meeting-selftest', { version: 'meeting' }).catch(() => null),
          ]).then(([personalReport, meetingReport]) => {
            if (!live || personalReport?.report === undefined)
              return
            apply(read(personalReport.report, 'personal'), read(meetingReport?.report, 'meeting'))
          })
        })
    }
    readStatus()
    return () => {
      live = false
    }
  }, [panelOpen])

  useEffect(() => {
    if (!panelOpen || bases.length > 0)
      return undefined
    let mounted = true
    bridgeRead('knowledge-bases', {})
      .then(value => {
        if (!mounted)
          return
        const list = Array.isArray(value?.knowledgeBases) ? value.knowledgeBases : []
        setBases(list)
        if (list.length > 0)
          setKnowledgeBaseId(current => current || list[0].id)
      })
      .catch(() => { })
    return () => { mounted = false }
  }, [panelOpen, bases.length])

  // The reader's own templates. They live in the browser, not in the host:
  // a prompt the reader is halfway through writing must survive a reload
  // of the panel, and the report request carries the prompt text itself,
  // so the host never has to know about a template id.
  useEffect(() => {
    if (!panelOpen)
      return undefined
    const list = readStoredTemplates()
    setTemplates(list)
    setOverrides(readTemplateOverrides())
    // A template that vanished (deleted in another window) must not stay
    // selected: the report would fall back to the built-in one without the
    // reader noticing.
    setReportType(current => list.some(template => template.id === current)
        ? current
        : (current === 'meeting' || current === 'weekly' || current === 'monthly' ? current : 'meeting'))
    return undefined
  }, [panelOpen])

  // The built-in prompts come from the host, not from a copy the browser
  // made: the panel has to show what the service actually writes, or the
  // reader would be copying a prompt that is not the one.
  useEffect(() => {
    if (!panelOpen)
        return undefined
    let alive = true
    bridgeRead('meeting-report-prompts', {})
        .then(value => {
            if (alive)
                setBuiltinPrompts(value?.prompts ?? {})
        })
        .catch(() => {
            // The host may not know the route yet; the tab then shows the
            // reader's own prompt without the built-in text.
        })
    return () => {
        alive = false
    }
  }, [panelOpen])

  /** Write the templates to the browser and keep the panel in step. */
  const saveTemplates = list => {
    setTemplates(list)
    setTemplateBusy(true)
    writeStoredTemplates(list)
    setTemplateBusy(false)
  }

  /** Add an empty template and start editing it. */
  const addTemplate = () => {
    const id = `tpl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,  8)}`
    // Every new template gets a name of its own, so a reader who writes
    // several of them can tell them apart in the list.
    const taken = templates.map(template => template.name)
    const base = tx('meeting.templateNew', '新模板')
    let name = base
    let index = 2
    while (taken.includes(name)) {
      name = `${base} ${index}`
      index += 1
    }
    saveTemplates([...templates, { id, name, prompt: '' }])
    setEditingId(id)
  }

  /** Change one field of one template. */
  const updateTemplate = (id, patch) => {
    saveTemplates(templates.map(template => (template.id === id ? { ...template, ...patch } : template)))
  }

  /** Drop one template, and the selection that pointed at it. */
  const removeTemplate = id => {
    saveTemplates(templates.filter(template => template.id !== id))
    setReportType(current => (current === id ? 'meeting' : current))
    setEditingId(current => (current === id ? 'meeting' : current))
  }

  /** Rewrite the prompt of one built-in kind. */
  const updateOverride = (id, prompt) => {
    const next = { ...overrides, [id]: prompt }
    setOverrides(next)
    writeTemplateOverrides(next)
  }

  /** Give one built-in kind its prompt back. */
  const clearOverride = id => {
    const next = { ...overrides }
    delete next[id]
    setOverrides(next)
    writeTemplateOverrides(next)
  }

  /**
   * The template id the report route should use.
   *
   * The three built-in kinds carry no template: the route writes its own
   * prompt for them. Only one of the reader's own templates carries an
   * id, and that id is what the host resolves into the prompt.
   * @returns {string} the template id, or an empty string.
   */
  const templateIdFor = type => (
    type === 'meeting' || type === 'weekly' || type === 'monthly'
      ? ''
      : type)

  /**
   * The prompt text the report route should write with.
   *
   * The prompt travels with the request rather than as an id: the
   * templates live in the reader's browser, and a prompt the reader just
   * typed must be honoured on the very next click.
   *
   * A built-in kind carries the reader's rewrite of the service's prompt,
   * or nothing at all — then the service writes its own prompt.
   * @returns {string} the prompt, or an empty string.
   */
  const templatePromptFor = type => {
    const builtIn = BUILTIN_REPORT_KINDS.find(kind => kind.id === type)
    if (builtIn)
      return String(overrides?.[type] ?? '')
    const found = templates.find(template => template.id === type)
    return found ? found.prompt : ''
  }

  // What the template tab shows: the built-in kind the reader picked, the
  // reader's own template, the service's prompt for the kind, and the
  // reader's rewrite of it.
  const editingKind = BUILTIN_REPORT_KINDS.find(kind => kind.id === editingId) ?? null
  const editingOwn = templates.find(template => template.id === editingId) ?? null
  const builtinText = editingKind ? String(builtinPrompts?.[editingKind.id] ?? '') : ''
  const ownText = editingKind ? String(overrides?.[editingKind.id] ?? '') : ''
  const hasOverride = ownText.trim() !== ''
  // The prompt the template holds right now: the reader's rewrite of a
  // built-in kind, or the service's own prompt while there is none.
  const savedPrompt = editingKind
    ? (hasOverride ? ownText : builtinText)
    : (editingOwn ? editingOwn.prompt : '')
  const savedName = editingOwn ? editingOwn.name : ''
  const draftChanged = editPrompt !== savedPrompt || editName !== savedName

  /**
   * Put the editor back on the template that is selected.
   *
   * The editor shows the prompt in force, so the reader edits the text the
   * report will really use instead of writing a new one beside it.
   */
  useEffect(() => {
    setEditPrompt(savedPrompt)
    setEditName(savedName)
    // The drafts follow the selected template and the saved values; they
    // are written by the editor itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingId, savedPrompt, savedName])

  /**
   * Write the editor's changes.
   *
   * A built-in kind that ends up with the service's own prompt again keeps
   * no rewrite at all: the default is the default.
   */
  const saveEditor = () => {
    if (editingKind) {
      if (editPrompt.trim() === builtinText.trim())
        clearOverride(editingKind.id)
      else
        updateOverride(editingKind.id, editPrompt)
      return
    }
    if (editingOwn)
      updateTemplate(editingOwn.id, { name: editName, prompt: editPrompt })
  }

  useEffect(() => {
    if (typeof window === 'undefined')
      return undefined
    const onError = event => {
      const detail = event?.error ?? event?.message ?? 'unknown error'
      console.error('[dsh-cntokenworld-kb] uncaught:', detail)
      setError(String(detail?.message ?? detail))
      const trace = String(detail?.stack ?? '')
      if (trace !== '') {
        setStack(trace)
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText)
          navigator.clipboard.writeText(`uncaught: ${String(detail?.message ?? detail)}\n${trace}`).catch(() => { })
      }
    }
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onError)
    return () => {
      window.removeEventListener('error', onError)
      window.removeEventListener('unhandledrejection', onError)
    }
  }, [])

  /** Put the bubble just above the mic button, in viewport coordinates. */
  const placeBubble = () => {
    const rect = buttonRef.current?.getBoundingClientRect?.()
    if (!rect)
      return
    const width = Math.min(600, typeof window !== 'undefined' ? window.innerWidth - 24 : rect.left + 600)
    const vw = typeof window !== 'undefined' ? window.innerWidth : rect.left + width
    const vh = typeof window !== 'undefined' ? window.innerHeight : rect.bottom + 240
    const left = Math.max(8, Math.min(rect.left + rect.width / 2 - width / 2, vw - width - 8))
    const bottom = Math.min(vh - 8, Math.max(8, vh - rect.top + 8))
    setPosition({ left, bottom })
  }

  /** The explicit start button: opening the panel never turns on the mic. */
  const start = async () => {
    if (busy || !versionAvailable)
      return
    setError('')
    setNotice('')
    setStack('')
    setReport('')
    setState('starting')
    try {
      setStep(tx('meeting.step.host', '正在连接识别服务…'))
      const value = await bridgeRead('meeting-start', {
        title: title.trim() === '' ? defaultTitle() : title.trim(),
        version,
      })
      const session = value?.session
      const id = session?.id
      if (typeof id !== 'string' || id === '')
        throw new Error('宿主没有返回录音会话')
      live.sessionId = id
      live.startedAt = Date.now()
      setSessionId(id)
      setTitle(session?.title ?? defaultTitle())
      setStartedAt(live.startedAt)
      setElapsed(0)
      setSpeakers(Array.isArray(session?.speakers) ? session.speakers : [])
      const recorder = new PcmRecorder({
        sampleRate: 16000,
        frameMs: 600,
        onFrame: bytes => pushChunk(id, bytes),
      })
      setStep(tx('meeting.step.mic', '正在打开麦克风…'))
      await recorder.start()
      live.recorder = recorder
      setStep('')
      setState('recording')
    }
    catch (startError) {
      forgetLive()
      setState('idle')
      fail('meeting-start', startError)
    }
  }

  /** Continue a finished meeting: reconnect and keep recording into it. */
  const resume = async () => {
    if (busy)
      return
    const id = live.sessionId || sessionId
    if (id === '') {
      setError(tx('meeting.noSession', '录音会话已结束，无法继续录制'))
      return
    }
    setError('')
    setNotice('')
    setStack('')
    setStep(tx('meeting.step.host', '正在连接识别服务…'))
    setState('starting')
    try {
      const value = await bridgeRead('meeting-resume', { sessionId: id })
      const session = value?.session
      if (!session)
        throw new Error('宿主没有返回录音会话')
      setText(session.text ?? '')
      setOnline('')
      setSpeakers(Array.isArray(session?.speakers) ? session.speakers : [])
      const recorder = new PcmRecorder({
        sampleRate: 16000,
        frameMs: 600,
        onFrame: bytes => pushChunk(id, bytes),
      })
      setStep(tx('meeting.step.mic', '正在打开麦克风…'))
      await recorder.start()
      live.recorder = recorder
      live.sessionId = id
      live.startedAt = Date.now()
      setSessionId(id)
      setStartedAt(live.startedAt)
      setElapsed(0)
      setStep('')
      setState('recording')
    }
    catch (resumeError) {
      setState('idle')
      fail('meeting-resume', resumeError)
    }
  }

  /** Discard the current meeting and start a fresh recording from scratch. */
  const rerecord = async () => {
    if (busy)
      return
    forgetLive()
    setSessionId('')
    setText('')
    setOnline('')
    setReport('')
    setNotice('')
    setError('')
    setStack('')
    setElapsed(0)
    setActiveTab('transcript')
    await start()
  }

  /** The session died under a running recording (host restart, dispose):
   * stop the microphone, drop the session and say so. Without this the
   * recorder keeps capturing into a session nobody reads. */
  const abandonRecording = message => {
    if (live.sessionId === '' && sessionId === '')
      return
    live.recorder?.stop()
    forgetLive()
    setSessionId('')
    setState('idle')
    setError(message)
  }

  const stop = async () => {
    if (state !== 'recording')
      return
    const recorder = live.recorder
    live.recorder = null
    recorder?.stop()
    const id = live.sessionId || sessionId
    setState('finalizing')
    try {
      await live.chain
      // The meeting service decodes the whole recording on CPU: give the
      // request far more than the bridge's default window.
      const value = await bridgeRead('meeting-stop', { sessionId: id }, version === 'meeting' ? 125000 : undefined)
      const session = value?.session
      if (session) {
        setText(session.text ?? '')
        setOnline('')
        setSpeakers(Array.isArray(session?.speakers) ? session.speakers : [])
        if (session.error)
          setError(String(session.error))
      }
    }
    catch (stopError) {
      fail('meeting-stop', stopError)
    }
    // Keep the local session id after the recording ends: the report button
    // appears only once there is a transcript, and it needs this id to ask the
    // host to write the report. `forgetLive` drops the running recorder but
    // the finished session stays addressable here.
    forgetLive()
    setState('idle')
  }

  const generateReport = async () => {
    if (reporting)
      return
    const id = live.sessionId || sessionId
    if (id === '') {
      // No session to write a report for: surface it instead of silently
      // doing nothing (this used to happen right after stopping).
      setError(tx('meeting.noSession', '录音会话已结束，无法生成报告'))
      return
    }
    // The dock slot gets no session props; read the current conversation from
    // the surrounding DOM so the host can pick that session's model first.
    const conversation = buttonRef.current?.closest?.('[data-conversation-session]')
    const dshSessionId = conversation?.dataset?.conversationSession ?? ''
    setError('')
    setReport('')
    setReporting(true)
    try {
      const value = await bridgeRead('meeting-report', {
        sessionId: id,
        title,
        dshSessionId,
        template: templatePromptFor(reportType),
        templateId: templateIdFor(reportType),
      })
      setReport(value?.report ?? '')
    }
    catch (reportError) {
      fail('meeting-report', reportError)
    }
    setReporting(false)
  }

  // The roll-up: every recording inside this week or this calendar month,
  // summarised into one report. The browser computes the range so the server
  // never guesses a timezone; Monday 00:00 for a week, the 1st 00:00 for a
  // month, both ending right now.
  const generatePeriodReport = async () => {
    if (perioding) {
      return
    }
    const conversation = buttonRef.current?.closest?.('[data-conversation-session]')
    const dshSessionId = conversation?.dataset?.conversationSession ?? ''
    const now = Date.now()
    const day = new Date(now)
    day.setHours(0, 0, 0, 0)
    const from = reportType === 'weekly'
      ? day.getTime() - ((day.getDay() + 6) % 7) * 86_400_000
      : day.getTime() - (day.getDate() - 1) * 86_400_000
    setError('')
    setReport('')
    setPerioding(true)
    try {
      const value = await bridgeRead('meeting-period-report', {
        kind: reportType,
        from,
        to: now,
        dshSessionId,
        template: templatePromptFor(reportType),
        templateId: templateIdFor(reportType),
      })
      setReport(value?.report ?? '')
    }
    catch (periodError) {
      fail('meeting-period-report', periodError)
    }
    setPerioding(false)
  }

  const save = async () => {
    const transcript = `${text}${online}`.trim()
    if (transcript === '') {
      setError(tx('meeting.empty', '还没有可保存的文字'))
      return
    }
    if (knowledgeBaseId === '') {
      setError(tx('meeting.noBase', '请先选择知识库'))
      return
    }
    setNotice('')
    const content = report.trim() === ''
      ? transcript
      : `${transcript}\n\n${tx('meeting.reportTitle', '会议报告')}\n${report.trim()}`
    try {
      await bridgeRead('manual-document', {
        knowledgeBaseId,
        title: title.trim() === '' ? defaultTitle() : title.trim(),
        content,
      })
      setNotice(tx('meeting.saved', '已保存到知识库'))
    }
    catch (saveError) {
      fail('manual-document', saveError)
    }
  }

  const copy = async () => {
    // The report is the finished, shareable artifact. Copy that when it
    // exists; fall back to the raw transcript before a report is generated.
    const transcript = `${text}${online}`.trim()
    const content = report.trim() === '' ? transcript : report.trim()
    if (content === '') {
      setError(tx('meeting.empty', '还没有可复制的内容'))
      return
    }
    try {
      await navigator.clipboard.writeText(content)
      setNotice(tx('meeting.copied', '已复制到剪贴板'))
    }
    catch (copyError) {
      fail('clipboard', copyError)
    }
  }

  const recording = state === 'recording'
  const busy = state === 'starting' || state === 'finalizing' || reporting || perioding
  const inSession = recording || state === 'starting' || state === 'finalizing'
  // The selected version has to be usable before the recorder may start.
  const versionAvailable = version === 'meeting' ? meetingAvailable : personalAvailable
  const anyVersionAvailable = personalAvailable || meetingAvailable
  const seconds = Math.floor(elapsed / 1000)
  const clock = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
  const transcript = `${text}${online}`
  // The meeting version decodes the whole recording at once: nothing
  // appears while recording, and the attributed sentences replace the
  // plain transcript once they arrive.
  const showSpeakers = version === 'meeting' && speakers.length > 0

  // Three tabs share the pane: the raw transcript, the finished report, and
  // the reader's own report templates. Each tab owns the actions that make
  // sense for it, so the panel reads as a simple flow: record → read →
  // report → save.
  const onTranscript = activeTab === 'transcript'
  const onTemplates = activeTab === 'templates'
  const tabs = h('div', { className: 'cwkb-mic-tabs', role: 'tablist' },
    h('button', {
      type: 'button',
      role: 'tab',
      className: 'cwkb-mic-tab',
      'data-active': onTranscript ? 'true' : 'false',
      onClick: () => setActiveTab('transcript'),
    },
      recording ? h('span', { className: 'cwkb-mic-tab-dot' }) : null,
      tx('meeting.tabTranscript', '录音原文'),
    ),
    h('button', {
      type: 'button',
      role: 'tab',
      className: 'cwkb-mic-tab',
      'data-active': activeTab === 'report' ? 'true' : 'false',
      onClick: () => setActiveTab('report'),
    }, tx('meeting.tabReport', '会议报告')),
    h('button', {
      type: 'button',
      role: 'tab',
      className: 'cwkb-mic-tab',
      'data-active': onTemplates ? 'true' : 'false',
      onClick: () => setActiveTab('templates'),
    }, tx('meeting.tabTemplates', '报告模板')),
  )

  const pane = onTranscript
    ? h('div', { className: 'cwkb-mic-pane' },
        h('div', {
          className: 'cwkb-mic-pane-body cwkb-mic-text',
          'data-empty': transcript === '' ? 'true' : 'false',
        },
          transcript === ''
            ? version === 'meeting'
              ? tx('meeting.meetingHint', '会议录音：录音结束后统一转写，并区分说话人')
              : tx('meeting.placeholder', '开始说话，文字会实时出现在这里')
            : showSpeakers
              ? h('div', { className: 'cwkb-mic-speakers' },
                  speakers.map(speaker => h('p', { className: 'cwkb-mic-speaker' },
                    h('span', { className: 'cwkb-mic-speaker-tag' },
                      tx('meeting.speaker', '说话人 {n}', { n: Number(speaker.spk) + 1 })),
                    h('span', { className: 'cwkb-mic-speaker-text' }, speaker.text),
                  )),
                )
              : h('span', null, text, h('span', { className: 'cwkb-mic-live' }, online)),
        ),
      )
    : onTemplates
      ? h('div', { className: 'cwkb-mic-pane' },
          // The picker: one list of every template the reader can write
          // with — the three built-in kinds and their own ones. The editor
          // below always shows the one the picker points at.
          h('div', { className: 'cwkb-mic-period' },
            h('span', { className: 'cwkb-mic-period-label' }, tx('meeting.templatePick', '模板')),
            h(ReportTypePicker, {
              reportType: editingId,
              templates,
              onChange: setEditingId,
              labels: {
                meeting: tx('meeting.reportTypeMeeting', '本次会议'),
                weekly: tx('meeting.reportTypeWeekly', '本周汇总'),
                monthly: tx('meeting.reportTypeMonthly', '本月汇总'),
                template: tx('meeting.reportTypeTemplate', '我的模板'),
                empty: tx('meeting.templateNone', '还没有自己的模板'),
              },
            }),
            h('span', { className: 'cwkb-panel-spacer' }),
            h('button', {
              type: 'button',
              className: 'cwkb-mic-btn-text',
              onClick: addTemplate,
            }, tx('meeting.templateAdd', '新建模板')),
          ),
          h('div', { className: 'cwkb-mic-pane-body cwkb-mic-templates' },
            editingKind
              // A built-in kind: the box holds the prompt in force — the
              // service's own one, or the reader's rewrite of it.
              ? h('div', { className: 'cwkb-mic-template-card' },
                h('div', { className: 'cwkb-mic-template-head' },
                  h('span', { className: 'cwkb-mic-template-kind' },
                    tx(editingKind.nameKey, editingKind.fallback)),
                  h('span', { className: 'cwkb-mic-template-tag' },
                    tx('meeting.templateBuiltinTag', '内置')),
                  hasOverride
                    ? h('button', {
                      type: 'button',
                      className: 'cwkb-mic-template-reset',
                      title: tx('meeting.templateResetHint', '还原本次的默认提示词'),
                      onClick: () => clearOverride(editingKind.id),
                    }, tx('meeting.templateReset', '还原'))
                    : null,
                  h('span', { className: 'cwkb-panel-spacer' }),
                  h('button', {
                    type: 'button',
                    className: 'cwkb-mic-template-save',
                    disabled: !draftChanged,
                    onClick: saveEditor,
                  }, tx('meeting.templateSave', '保存')),
                ),
                h('textarea', {
                  className: 'cwkb-mic-template-prompt',
                  value: editPrompt,
                  rows: 8,
                  'aria-label': tx('meeting.templatePrompt', '提示词'),
                  onChange: event => setEditPrompt(event.target.value),
                }),
                h('p', { className: 'cwkb-mic-template-note' },
                  draftChanged
                    ? tx('meeting.templateUnsaved', '有未保存的修改。')
                    : tx('meeting.templateSaved', '已保存。')),
              )
              // The reader's own template: a name and a prompt.
              : editingOwn
                ? h('div', { className: 'cwkb-mic-template-card' },
                  h('div', { className: 'cwkb-mic-template-head' },
                    h('input', {
                      className: 'cwkb-mic-template-name',
                      type: 'text',
                      value: editName,
                      'aria-label': tx('meeting.templateName', '模板名称'),
                      onChange: event => setEditName(event.target.value),
                    }),
                    h('button', {
                      type: 'button',
                      className: 'cwkb-mic-template-delete',
                      title: tx('meeting.templateDelete', '删除模板'),
                      'aria-label': tx('meeting.templateDelete', '删除模板'),
                      onClick: () => removeTemplate(editingOwn.id),
                    }, '✕'),
                    h('span', { className: 'cwkb-panel-spacer' }),
                    h('button', {
                      type: 'button',
                      className: 'cwkb-mic-template-use',
                      'data-kind': 'primary',
                      disabled: !draftChanged,
                      onClick: saveEditor,
                    }, tx('meeting.templateSave', '保存')),
                  ),
                  h('textarea', {
                    className: 'cwkb-mic-template-prompt',
                    value: editPrompt,
                    rows: 8,
                    'aria-label': tx('meeting.templatePrompt', '提示词'),
                    onChange: event => setEditPrompt(event.target.value),
                  }),
                  h('p', { className: 'cwkb-mic-template-note' },
                    draftChanged
                      ? tx('meeting.templateUnsaved', '有未保存的修改。')
                      : tx('meeting.templateSaved', '已保存。')),
                )
                : h('span', { 'data-empty': 'true' },
                  tx('meeting.templateEmpty', '还没有自己的报告模板。写一段提示词，报告就会按它来写。')),
          ),
        )
      : h('div', { className: 'cwkb-mic-pane' },
        // The type picker: a dropdown, because the list grows with the
        // reader's own templates. It opens upward, out of the bubble's
        // reach.
        h('div', { className: 'cwkb-mic-period' },
          h('span', { className: 'cwkb-mic-period-label' }, tx('meeting.reportType', '报告类型')),
          h(ReportTypePicker, {
            reportType,
            templates,
            onChange: setReportType,
            labels: {
              meeting: tx('meeting.reportTypeMeeting', '本次会议'),
              weekly: tx('meeting.reportTypeWeekly', '本周汇总'),
              monthly: tx('meeting.reportTypeMonthly', '本月汇总'),
              template: tx('meeting.reportTypeTemplate', '我的模板'),
              empty: tx('meeting.templateNone', '还没有自己的模板'),
            },
          }),
        ),
        h('div', { className: 'cwkb-mic-pane-body' },
          report === ''
            ? h('span', { 'data-empty': 'true' },
                // A kind the reader rewrote writes its report with their
                // own prompt, whatever the kind is.
                String(overrides?.[reportType] ?? '') !== ''
                  ? tx('meeting.reportEmptyOwn', '点「生成报告」，报告按你写的提示词来写')
                  : templateIdFor(reportType) !== ''
                    ? tx('meeting.templateEmptyReport', '点「生成报告」，按你选的模板写这份报告')
                    : reportType === 'meeting'
                        ? tx('meeting.reportEmpty', '录音结束后点「生成报告」，报告会显示在这里')
                        : reportType === 'weekly'
                            ? tx('meeting.weekEmpty', '点「生成报告」，把本周的全部录音汇总成一份报告')
                            : tx('meeting.monthEmpty', '点「生成报告」，把本月的全部录音汇总成一份报告'))
            : h(MarkdownView, { text: report }),
        ),
      )

  const transcriptActions = inSession
    ? h('button', {
        type: 'button',
        className: 'cwkb-mic-btn-text',
        'data-kind': 'stop',
        disabled: state !== 'recording',
        onClick: stop,
      }, tx('meeting.stop', '停止录音'))
    : transcript === ''
      ? h('button', {
          type: 'button',
          className: 'cwkb-mic-start',
          disabled: busy || !versionAvailable,
          title: versionAvailable ? '' : statusDetail,
          onClick: start,
        }, tx('meeting.start', '开始录音'))
      : h('div', { className: 'cwkb-mic-actions' },
          h('button', {
            type: 'button',
            className: 'cwkb-mic-btn-text',
            disabled: busy,
            onClick: resume,
          }, tx('meeting.resume', '继续录制')),
          h('button', {
            type: 'button',
            className: 'cwkb-mic-btn-text',
            disabled: busy,
            onClick: rerecord,
          }, tx('meeting.rerecord', '重新录制')),
        )

  const reportActions = h('div', { className: 'cwkb-mic-actions' },
    // One button for every report kind: the type chosen above says what
    // the report covers, the button just says "generate report".
    h('button', {
      type: 'button',
      className: 'cwkb-mic-btn-text',
      'data-kind': 'primary',
      disabled: reporting || perioding || (reportType === 'meeting' && transcript === ''),
      onClick: reportType === 'meeting' || templateIdFor(reportType) !== ''
        ? generateReport
        : generatePeriodReport,
    }, reporting || perioding
      ? tx('meeting.reporting', '正在生成报告…')
      : tx('meeting.report', '生成报告')),
    h('button', {
      type: 'button',
      className: 'cwkb-mic-btn-text',
      // The save lands the report, not the raw transcript: it stays dark
      // until the report exists, so a click cannot store a meeting the
      // reader never read.
      disabled: knowledgeBaseId === '' || report === '',
      onClick: save,
    }, tx('meeting.save', '存入知识库')),
    // The save target sits right of the save button: choosing the base
    // and storing the meeting happen in the same breath. The list opens
    // upward, because the bubble sits at the bottom of the screen.
    h(KnowledgeBasePicker, {
      bases,
      value: knowledgeBaseId,
      onChange: setKnowledgeBaseId,
      label: tx('meeting.kbLabel', '知识库：'),
      emptyText: tx('meeting.noBases', '没有可选知识库'),
    }),
  )

  const bubble = h('div', {
    className: 'cwkb-mic-bubble',
    style: position ? { left: position.left, bottom: position.bottom } : undefined,
    // Clicks inside the bubble stay inside: the veil under it closes the
    // panel, so the reader can put the mic away by clicking anywhere
    // outside instead of hunting for the header button.
    onClick: event => event.stopPropagation(),
  },
    h('div', { className: 'cwkb-mic-head' },
      h('h3', { className: 'cwkb-mic-title' },
        inSession ? h('span', { className: 'cwkb-mic-live-dot' }) : null,
        inSession ? tx('meeting.live', '正在录音') : tx('meeting.done', '会议记录'),
      ),
      h('div', { className: 'cwkb-mic-head-actions' },
        inSession ? h('span', { className: 'cwkb-mic-time' }, clock) : null,
        h('button', {
          type: 'button',
          className: 'cwkb-mic-btn-text',
          disabled: transcript === '' && report === '',
          title: tx('meeting.copyHint', '复制会议报告'),
          onClick: copy,
        }, tx('meeting.copy', '复制')),
        h('button', {
          type: 'button',
          className: 'cwkb-mic-back',
          title: tx('meeting.back', '返回'),
          onClick: () => setPanelOpen(false),
        }, `‹ ${tx('meeting.back', '返回')}`),
      ),
    ),
    // The recording version: the personal one streams into the live service,
    // the meeting one records for the speaker-separation service. Only
    // offered when nothing is running, and the meeting option only when that
    // service is turned on in the plugin settings.
    state === 'idle' && !busy
      ? h('div', { className: 'cwkb-mic-version', role: 'tablist' },
          h('button', {
            type: 'button',
            role: 'tab',
            className: 'cwkb-mic-version-btn',
            'data-active': version === 'personal' ? 'true' : 'false',
            disabled: !personalAvailable,
            title: personalAvailable
              ? tx('meeting.versionPersonalHint', '个人录音：边说边出实时字幕')
              : tx('meeting.versionPersonalUnavailable', '语音识别服务未启用，请先在插件设置里开启'),
            onClick: () => {
              if (!personalAvailable)
                return
              setVersion('personal')
            },
          }, tx('meeting.versionPersonal', '个人录音')),
          h('button', {
            type: 'button',
            role: 'tab',
            className: 'cwkb-mic-version-btn',
            'data-active': version === 'meeting' ? 'true' : 'false',
            disabled: !meetingAvailable,
            title: meetingAvailable
              ? tx('meeting.versionMeetingHint', '会议录音：录音结束后统一转写，并区分说话人')
              : tx('meeting.versionUnavailable', '会议识别服务未启用，请先在插件设置里开启'),
            onClick: () => {
              if (!meetingAvailable)
                return
              setVersion('meeting')
            },
          }, tx('meeting.versionMeeting', '会议录音')),
        )
      : null,
    // The recorder stays switched off until the recognition service is
    // configured; the reason is written out, so the button is not a mystery.
    !versionAvailable && !inSession
      ? h('p', { className: 'cwkb-mic-hint' }, statusDetail || tx('meeting.versionUnavailable', '语音识别服务未启用，请先在插件设置里开启'))
      : null,
    h('div', { className: 'cwkb-mic-row' },
      h('input', {
        className: 'cwkb-mic-input',
        type: 'text',
        value: title,
        placeholder: tx('meeting.title', '会议标题'),
        onChange: event => setTitle(event.target.value),
      }),
    ),
    tabs,
    pane,
    step ? h('p', { className: 'cwkb-mic-step' }, step) : null,
    error ? h('p', { className: 'cwkb-mic-error' }, error) : null,
    stack ? h('pre', { className: 'cwkb-mic-stack' }, stack) : null,
    notice ? h('p', { className: 'cwkb-mic-notice' }, notice) : null,
    onTranscript ? transcriptActions : reportActions,
  )

  return h('div', { className: 'cwkb-mic' },
    h('button', {
      type: 'button',
      ref: buttonRef,
      className: 'cwkb-mic-btn',
      'data-recording': recording ? 'true' : 'false',
      'data-busy': busy ? 'true' : 'false',
      'data-disabled': anyVersionAvailable ? 'false' : 'true',
      disabled: !anyVersionAvailable,
      title: anyVersionAvailable
        ? tx('meeting.hint', '会议录音：录音后文字实时转写，可存入知识库')
        : (statusDetail || tx('meeting.versionUnavailable', '语音识别服务未启用，请先在插件设置里开启')),
      'aria-label': tx('meeting.hint', '会议录音：录音后文字实时转写，可存入知识库'),
      onClick: () => {
        if (!anyVersionAvailable)
          return
        placeBubble()
        setPanelOpen(current => !current)
      },
    }, recording
      ? [
          h('span', { className: 'cwkb-mic-bars', 'aria-hidden': true },
            h('span', { className: 'cwkb-mic-bar' }),
            h('span', { className: 'cwkb-mic-bar' }),
            h('span', { className: 'cwkb-mic-bar' }),
          ),
          // The elapsed time rides the button itself: the reader checks
          // how long the meeting ran without opening the panel.
          h('span', { className: 'cwkb-mic-time' }, clock),
        ]
      : busy && !recording
        ? h('span', { className: 'cwkb-mic-dot' })
        : h('svg', {
        width: 13,
        height: 13,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': true,
      },
        h('path', {
          d: 'M8 2.2a1.9 1.9 0 0 1 1.9 1.9v3.8a1.9 1.9 0 0 1-3.8 0V4.1A1.9 1.9 0 0 1 8 2.2Z',
          stroke: 'currentColor',
          strokeWidth: '1.2',
        }),
        h('path', {
          d: 'M3.8 7.6a4.2 4.2 0 0 0 8.4 0M8 11.8V14',
          stroke: 'currentColor',
          strokeWidth: '1.2',
          strokeLinecap: 'round',
        }),
      )),
    panelOpen && typeof document !== 'undefined'
      ? (typeof ReactDOM !== 'undefined' && ReactDOM !== null && typeof ReactDOM.createPortal === 'function'
        ? ReactDOM.createPortal(
            h('div', {
              className: 'cwkb-meeting-veil',
              onClick: () => setPanelOpen(false),
            }, bubble),
            document.body,
          )
        : bubble)
      : null,
  )
}
