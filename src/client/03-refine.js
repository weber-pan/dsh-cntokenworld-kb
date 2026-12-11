/**
 * The refinement sheet: the last word on how the panel looks and feels.
 *
 * `01-styles.js` lays the panel out and `02-design.js` gives it a design
 * system; this sheet is the polish that sits on top of both. It is injected
 * last on purpose — every rule here wins against the sheet it refines, which
 * is the only way to correct a rule without rewriting it in place.
 *
 * Three things live here.
 *
 * 1. The **amber scale**. The brand hue does three jobs and one value cannot do
 *    all three: a graphic that only has to be *seen* (a rule, a dot, a tab
 *    underline), a word that has to be *read* (a badge, a label, a link), and a
 *    solid fill that has to carry a white label. At #D97A1F the brand amber
 *    reaches 3.1:1 on paper — enough for a rule, not enough for a word — so the
 *    scale is split into three ranks, and the readable one is dark enough to
 *    clear 4.5:1 in both themes.
 *
 * 2. The **commitment ladder**. The host's own primary fill is the host's
 *    colour: in the ink theme it is black, and a black button on a paper panel
 *    reads as a hole rather than as a decision. The plugin's primary is the
 *    brand amber instead, with the hard print shadow the cards already use, so
 *    the one thing the panel wants done is the one thing the eye lands on.
 *
 * 3. The **states**. A control has more states than "idle" and "pressed": it
 *    has hover, focus, disabled, busy and selected, and a panel that only
 *    styles the first two of them feels unfinished at exactly the moment the
 *    user is waiting — a submit that is already running, a row that is chosen.
 */

const REFINE_CSS = `
/* ------------------------------------------------------------------ *
 * 1. The amber scale
 *
 * Three ranks, one hue. A rule can be bright; a word cannot; a fill must
 * carry its label. Splitting the hue into a graphic amber, an ink amber and
 * a fill amber is what lets the same brand colour appear as a tab underline
 * and as a readable badge without either of them failing contrast.
 * ------------------------------------------------------------------ */
body {
  /* A word in amber. 5.5:1 on paper, 7.9:1 on the dark ground. */
  --cwkb-accent-ink: #A2540A;
  /* A solid fill with a label on it. 4.7:1 with white, 6.8:1 with the dark
     label the dark theme puts on it. */
  --cwkb-accent-strong: #B25E12;
  --cwkb-on-strong: #FFFFFF;
  /* The print shadow that belongs to a filled amber surface. */
  --cwkb-accent-halo: color-mix(in srgb, #D97A1F 26%, transparent);
  --cwkb-accent-wash: color-mix(in srgb, #D97A1F 8%, transparent);

  /* The ring a keyboard user sees. The host's ring is the host's colour;
     ours follows the amber ink so the two never disagree. */
  --cwkb-focus-ring: var(--dsw-focus-ring-color, #A2540A);

  /* Three speeds. A press answers in a frame, a hover settles in a beat, and
     only an entrance is allowed to take its time. */
  --cwkb-dur-fast: 110ms;
  --cwkb-dur-slow: 240ms;

  /* The faintest ink there is: a placeholder, a rule label, a timestamp that
     is not the point of the row. */
  --cwkb-text-4: color-mix(in srgb, var(--cwkb-text-3) 74%, transparent);

  /* The paper the graph labels are written on. It is the colour of the page,
     so a name that crosses an edge stays readable. */
  --cwkb-graph-label-halo: rgba(255, 255, 255, .84);
}
body[data-ds-dark-theme] {
  /* On the dark ground the brand amber is already legible as a word, so the
     ink rank moves up the scale instead of moving down it. */
  --cwkb-accent-ink: #E79A46;
  --cwkb-accent-strong: #E08A34;
  --cwkb-on-strong: #14161A;
  --cwkb-accent-halo: color-mix(in srgb, #E79A46 24%, transparent);
  --cwkb-accent-wash: color-mix(in srgb, #E79A46 10%, transparent);
  --cwkb-focus-ring: var(--dsw-focus-ring-color, #E79A46);
  --cwkb-graph-label-halo: rgba(20, 22, 26, .8);
}

/* ------------------------------------------------------------------ *
 * 2. The commitment ladder
 *
 * Four ranks, each one step further from "do this": the committing
 * action, the ordinary one, the quiet one and the destructive one. A
 * panel that shows the committing action in the same weight as "刷新"
 * has no hierarchy at all.
 * ------------------------------------------------------------------ */
.cwkb-panel-button,
.cwkb-btn {
  transition: background-color var(--cwkb-dur-fast) var(--cwkb-ease),
    border-color var(--cwkb-dur-fast) var(--cwkb-ease),
    color var(--cwkb-dur-fast) var(--cwkb-ease),
    box-shadow var(--cwkb-dur-fast) var(--cwkb-ease),
    transform var(--cwkb-dur-fast) var(--cwkb-ease);
}
.cwkb-panel-button:hover:not(:disabled),
.cwkb-btn:hover:not(:disabled) {
  background: var(--cwkb-hover);
  border-color: var(--cwkb-line-strong);
}
.cwkb-panel-button:active:not(:disabled),
.cwkb-btn:active:not(:disabled) { background: var(--cwkb-active); }

/* The one that commits. The fill is the brand, the label is set heavier than
   the rest of the panel, and the hard shadow gives it the same lift the cards
   have — so the eye finds the action without reading it. */
.cwkb-panel-button-primary,
.cwkb-btn-primary {
  border-color: transparent;
  background: var(--cwkb-accent-strong);
  color: var(--cwkb-on-strong);
  font-weight: var(--cwkb-fw-semibold);
  box-shadow: 2px 2px 0 var(--cwkb-accent-halo);
}
.cwkb-panel-button-primary:hover:not(:disabled),
.cwkb-btn-primary:hover:not(:disabled) {
  background: color-mix(in srgb, var(--cwkb-accent-strong) 86%, #000);
  border-color: transparent;
  box-shadow: 3px 3px 0 var(--cwkb-accent-halo);
  transform: translate(-1px, -1px);
}
.cwkb-panel-button-primary:active:not(:disabled),
.cwkb-btn-primary:active:not(:disabled) {
  background: color-mix(in srgb, var(--cwkb-accent-strong) 80%, #000);
  border-color: transparent;
  box-shadow: none;
  transform: translate(1px, 1px);
}

/* The destructive one, solid: it only ever appears in the dialog that
   confirms the deletion, where it is the only thing the user should be able
   to hit by accident. */
.cwkb-panel-button-danger,
.cwkb-btn-danger {
  background: var(--cwkb-error);
  color: var(--cwkb-on-strong);
  font-weight: var(--cwkb-fw-semibold);
}
.cwkb-panel-button-danger:hover:not(:disabled),
.cwkb-btn-danger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--cwkb-error) 86%, #000);
  border-color: transparent;
}

/* The quiet one: no border until it is hovered, so a row of them does not
   read as a row of boxes. */
.cwkb-panel-button-ghost,
.cwkb-btn-ghost { color: var(--cwkb-text-2); }
.cwkb-panel-button-ghost:hover:not(:disabled),
.cwkb-btn-ghost:hover:not(:disabled) {
  background: var(--cwkb-hover);
  border-color: transparent;
  color: var(--cwkb-text);
}

/* Two sizes. A toolbar of small buttons and a row of ordinary ones must not
   share a height, or the toolbar reads as a shelf of mismatched tins. */
.cwkb-panel-button-sm,
.cwkb-btn-sm {
  height: 26px;
  padding: 0 9px;
  gap: 5px;
  font-size: var(--cwkb-fs-meta);
}
.cwkb-panel-button-lg,
.cwkb-btn-lg {
  height: 36px;
  padding: 0 14px;
}

/* Disabled: visibly inert, and honest about being inert. A dimmed button
   that still takes the click is worse than no button at all.

   The primary button is the one that used to go muddy: an amber fill faded
   to 45 % with the saturation pulled out of it lands on a brown that looks
   like a mistake rather than a state. So the disabled primary gives up its
   fill altogether and keeps only its shape — a hairline box with quiet ink
   in it. It still reads as "the committing action, and it is not available",
   which is the whole truth of the button. */
.cwkb-panel-button:disabled,
.cwkb-btn:disabled {
  opacity: .5;
  cursor: not-allowed;
  filter: saturate(.4);
  box-shadow: none;
  transform: none;
}
.cwkb-panel-button-primary:disabled,
.cwkb-btn-primary:disabled,
.cwkb-panel-button-danger:disabled,
.cwkb-btn-danger:disabled {
  border-color: var(--cwkb-line);
  background: var(--cwkb-inset);
  color: var(--cwkb-text-4);
  filter: none;
  opacity: 1;
}

/* Busy: the label steps aside for a ring, so the button keeps its width and
   the panel does not jump. The button is inert while it spins. */
.cwkb-panel-button[aria-busy="true"],
.cwkb-btn[aria-busy="true"] {
  position: relative;
  color: transparent;
  cursor: progress;
  pointer-events: none;
  transform: none;
}
.cwkb-panel-button[aria-busy="true"]::after,
.cwkb-btn[aria-busy="true"]::after {
  content: "";
  position: absolute;
  top: 50%;
  left: 50%;
  width: 13px;
  height: 13px;
  margin: -7px 0 0 -7px;
  border: 2px solid var(--cwkb-spinner, var(--cwkb-text-3));
  border-right-color: transparent;
  border-radius: 50%;
  animation: cwkb-spin 720ms linear infinite;
}
.cwkb-panel-button-primary[aria-busy="true"],
.cwkb-btn-primary[aria-busy="true"],
.cwkb-panel-button-danger[aria-busy="true"],
.cwkb-btn-danger[aria-busy="true"] { --cwkb-spinner: var(--cwkb-on-strong); }
@keyframes cwkb-spin { to { transform: rotate(360deg); } }

/* ------------------------------------------------------------------ *
 * 3. Focus, cursor and the keyboard
 *
 * A keyboard user has no other way to know where they are, so the ring is
 * never removed — it is only ever made consistent. Everything that answers a
 * click says so with a pointer, and everything that can be selected says so
 * with a ring.
 * ------------------------------------------------------------------ */
.cwkb-panel button,
.cwkb-panel [role="button"],
.cwkb-panel .cwkb-row,
.cwkb-panel .cwkb-type-card,
.cwkb-panel .cwkb-wiki-link { cursor: pointer; }
.cwkb-panel [aria-disabled="true"] { cursor: not-allowed; }

.cwkb-panel :focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--cwkb-focus-ring);
  outline-offset: 1px;
}
.cwkb-panel .cwkb-row:focus-visible,
.cwkb-panel .cwkb-chunk-card:focus-visible,
.cwkb-panel .cwkb-kb-card:focus-visible,
.cwkb-panel .cwkb-doc-card:focus-visible,
.cwkb-panel .cwkb-type-card:focus-visible,
.cwkb-panel .cwkb-wiki-link:focus-visible { outline-offset: 2px; }

/* ------------------------------------------------------------------ *
 * 4. The list row
 *
 * A row is scanned, not read: the type tile says what the file is, the
 * title says which one, the meta says how big and how old, and the status
 * says whether it is ready. The selected row is the only one with ink on
 * it, so it has to carry the panel's amber.
 * ------------------------------------------------------------------ */
.cwkb-row { transition: background-color var(--cwkb-dur-fast) var(--cwkb-ease); }
.cwkb-row:hover { background: var(--cwkb-hover); }
.cwkb-row[aria-selected="true"],
.cwkb-row:has(.cwkb-row-open[aria-selected="true"]) { background: var(--cwkb-accent-wash); }
.cwkb-row[aria-selected="true"]::before,
.cwkb-row:has(.cwkb-row-open[aria-selected="true"])::before {
  left: 0;
  top: 6px;
  bottom: 6px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--cwkb-accent);
}
.cwkb-row-title {
  font-weight: var(--cwkb-fw-medium);
  letter-spacing: -0.006em;
}
.cwkb-row-meta { color: var(--cwkb-text-4); }
.cwkb-row-meta > .cwkb-sep { color: var(--cwkb-text-4); opacity: .8; }
/* The type tile is the row's shape: it grows a hair on hover so the row
   reads as being touched without the tile ever changing colour. */
.cwkb-row:hover .cwkb-type-tile {
  border-color: color-mix(in srgb, var(--cwkb-fam) 42%, transparent);
  transform: translateY(-1px);
}
.cwkb-type-tile {
  transition: border-color var(--cwkb-dur-fast) var(--cwkb-ease),
    transform var(--cwkb-dur-fast) var(--cwkb-ease);
}

/* ------------------------------------------------------------------ *
 * 5. Tags, badges and status
 *
 * A tag is a word in a box, so the word has to be readable and the box has
 * to be quiet. The mono face and the wide tracking are what make a run of
 * tags read as labels rather than as text that happened to be coloured.
 * ------------------------------------------------------------------ */
.cwkb-badge {
  font-family: var(--cwkb-font-mono);
  letter-spacing: var(--cwkb-track-tag);
}
.cwkb-badge[data-tone="info"] {
  border-color: var(--cwkb-accent-line);
  background: var(--cwkb-accent-wash);
  color: var(--cwkb-accent-ink);
}
.cwkb-badge[data-tone="muted"] { color: var(--cwkb-text-4); }
.cwkb-chip[aria-pressed="true"],
.cwkb-chip[data-active="true"] {
  border-color: var(--cwkb-accent-line);
  background: var(--cwkb-accent-wash);
  color: var(--cwkb-accent-ink);
}

/* A status is a dot and a word. The dot carries the colour, the word carries
   the meaning — so the dot gets a halo and the word gets the same ink as
   everything else, which keeps a green dot from shouting over a black row. */
.cwkb-status { letter-spacing: .01em; }
.cwkb-status::before {
  width: 7px;
  height: 7px;
  box-shadow: 0 0 0 3px color-mix(in srgb, currentColor 16%, transparent);
}
.cwkb-status[data-tone="success"]::before { background: var(--cwkb-success); }
.cwkb-status[data-tone="info"]::before { background: var(--cwkb-accent); }
.cwkb-status[data-tone="info"] { color: var(--cwkb-accent-ink); }
.cwkb-status[data-tone="warning"]::before { background: var(--cwkb-warn); }
.cwkb-status[data-tone="error"]::before,
.cwkb-status[data-tone="danger"]::before { background: var(--cwkb-error); }

/* ------------------------------------------------------------------ *
 * 6. Tabs and the segmented control
 *
 * A tab row is one object with a position, not a row of buttons. The
 * underline is the position; it grows from the left so the eye can follow
 * it, and the count rides on the tab rather than beside it.
 * ------------------------------------------------------------------ */
.cwkb-tab { transition: color var(--cwkb-dur-fast) var(--cwkb-ease); }
.cwkb-tab:hover { color: var(--cwkb-text); }
.cwkb-tab[aria-selected="true"] { color: var(--cwkb-text); }
.cwkb-tab[aria-selected="true"]::after {
  height: 2px;
  background: var(--cwkb-accent);
  animation: cwkb-grow 180ms var(--cwkb-ease);
}
.cwkb-tab[aria-selected="true"] .cwkb-count {
  background: var(--cwkb-accent-wash);
  color: var(--cwkb-accent-ink);
}
.cwkb-seg {
  background: var(--cwkb-inset);
  transition: background-color var(--cwkb-dur-fast) var(--cwkb-ease);
}
.cwkb-seg-item[aria-pressed="true"] {
  background: var(--cwkb-surface);
  color: var(--cwkb-text);
  font-weight: var(--cwkb-fw-semibold);
  box-shadow: var(--cwkb-shadow-card);
}
.cwkb-seg-item:hover:not(:disabled) { color: var(--cwkb-text); }

/* The filter toggle, when it is doing something, says so with the same amber
   the committing button uses — otherwise the reader has to open it to find
   out that a filter is on. */
.cwkb-filter-toggle[data-active="true"] {
  border-color: var(--cwkb-accent-line);
  background: var(--cwkb-accent-wash);
  color: var(--cwkb-accent-ink);
}

/* ------------------------------------------------------------------ *
 * 7. The chunk card
 *
 * A chunk is a piece of text with an address. The address is the index and
 * the version; the text is the payload. So the payload is set for reading —
 * a measure that stops the eye at a comfortable line length — and the
 * address is set in mono, small, and quiet.
 * ------------------------------------------------------------------ */
.cwkb-chunk-card {
  transition: border-color var(--cwkb-dur-fast) var(--cwkb-ease),
    background-color var(--cwkb-dur-fast) var(--cwkb-ease),
    box-shadow var(--cwkb-dur-fast) var(--cwkb-ease);
}
.cwkb-chunk-card:hover {
  border-left-color: var(--cwkb-accent);
  background: var(--cwkb-surface-hover);
}
.cwkb-chunk-card-head { gap: var(--cwkb-s-2); }
.cwkb-chunk-card-body {
  max-width: 68ch;
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-body);
  line-height: var(--cwkb-lh-body);
}
.cwkb-chunk-index,
.cwkb-chunk-badge {
  font-family: var(--cwkb-font-mono);
  letter-spacing: var(--cwkb-track-tag);
}
/* The version of a chunk is bookkeeping: it belongs on the right, in the
   faintest ink there is, and it must never be mistaken for a status. */
.cwkb-chunk-revision {
  color: var(--cwkb-text-4);
  font-family: var(--cwkb-font-mono);
  font-size: var(--cwkb-fs-tag);
  letter-spacing: var(--cwkb-track-tag);
}
/* The size of the chunk: a figure with its unit, set on the right so the
   card's body keeps the left edge the reader is scanning along. */
.cwkb-chunk-count {
  align-self: flex-end;
  color: var(--cwkb-text-4);
  font-family: var(--cwkb-font-mono);
  font-size: var(--cwkb-fs-tag);
  font-variant-numeric: tabular-nums;
  letter-spacing: .01em;
}

/* ------------------------------------------------------------------ *
 * 8. Fields
 *
 * One height, one radius, one border — and a ring that says "you are
 * here" without a second border colour.
 * ------------------------------------------------------------------ */
.cwkb-input,
.cwkb-select,
.cwkb-textarea,
.cwkb-panel-select,
.cwkb-panel-search {
  transition: border-color var(--cwkb-dur-fast) var(--cwkb-ease),
    background-color var(--cwkb-dur-fast) var(--cwkb-ease),
    box-shadow var(--cwkb-dur-fast) var(--cwkb-ease);
}
.cwkb-input:hover:not(:disabled),
.cwkb-select:hover:not(:disabled),
.cwkb-textarea:hover:not(:disabled),
.cwkb-panel-select:hover:not(:disabled),
.cwkb-panel-search:hover:not(:disabled) { border-color: var(--cwkb-line-strong); }
.cwkb-input:focus,
.cwkb-select:focus,
.cwkb-textarea:focus,
.cwkb-panel-select:focus,
.cwkb-panel-search:focus {
  border-color: var(--cwkb-accent);
  box-shadow: 0 0 0 3px var(--cwkb-accent-wash);
}
.cwkb-input::placeholder,
.cwkb-textarea::placeholder,
.cwkb-panel-search::placeholder { color: var(--cwkb-text-4); }
.cwkb-input:disabled,
.cwkb-select:disabled,
.cwkb-textarea:disabled { opacity: .5; cursor: not-allowed; }

/* ------------------------------------------------------------------ *
 * 9. Notices, empty states and the graph
 * ------------------------------------------------------------------ */
.cwkb-notice { border-radius: var(--cwkb-r-card); }
.cwkb-notice-icon { flex: none; }
.cwkb-empty {
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-ui);
  line-height: var(--cwkb-lh-body);
}
/* An empty state is an instruction, so it is given a frame that says
   "this is a place, and it is waiting for something". The glyph gets a
   circle of its own, because a bare icon floating above a sentence reads
   like a rendering accident rather than a designed pause. */
.cwkb-empty-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--cwkb-s-3);
  max-width: 48ch;
  padding: var(--cwkb-s-6);
  border: 1px dashed var(--cwkb-line-strong);
  border-radius: var(--cwkb-r-card);
  background: var(--cwkb-inset);
}
.cwkb-empty-box .cwkb-empty-icon {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border: 1px solid var(--cwkb-line);
  border-radius: 50%;
  background: var(--cwkb-raised);
  color: var(--cwkb-accent-ink);
  opacity: 1;
}
.cwkb-empty-box .cwkb-empty-title { font-size: var(--cwkb-fs-title); }
/* The frame is the width of the text, so the sentence is not wrapped into a
   narrow column in the middle of it. */
.cwkb-empty-hint { max-width: 46ch; text-wrap: pretty; }
.cwkb-empty-box { width: min(46ch, 100%); }

/* The graph is a canvas, and a canvas is invisible to a screen reader: it
   needs a name and a text equivalent, or the panel is a picture to anyone
   who cannot see it. */
.cwkb-graph-canvas {
  background: var(--cwkb-well);
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-card);
}
.cwkb-graph-canvas:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--cwkb-focus-ring);
  outline-offset: 2px;
}

/* ------------------------------------------------------------------ *
 * 10. The search view
 *
 * A search box that is waiting for a query has to say so, and it has to
 * say what a query may look like. The examples are built from the name
 * of the knowledge base, so they ask about what is actually inside it
 * instead of about nothing in particular.
 * ------------------------------------------------------------------ */
.cwkb-search-field {
  position: relative;
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  min-width: 0;
}
.cwkb-search-field .cwkb-panel-search { width: 100%; }
/* The magnifier sits inside the field, so the field itself says what it is
   for and the eye does not have to read the placeholder to find out. */
.cwkb-search-field-icon {
  position: absolute;
  left: 10px;
  display: flex;
  align-items: center;
  color: var(--cwkb-text-4);
  pointer-events: none;
  transition: color var(--cwkb-dur-fast) var(--cwkb-ease);
}
.cwkb-search-field:focus-within .cwkb-search-field-icon { color: var(--cwkb-accent); }
.cwkb-search-field .cwkb-panel-search { padding-left: 30px; }
/* The keyboard shortcut is a key on a keyboard: it is drawn like one. */
.cwkb-kbd {
  display: inline-block;
  padding: 1px 5px;
  border: 1px solid var(--cwkb-line-strong);
  border-bottom-width: 2px;
  border-radius: 4px;
  background: var(--cwkb-raised);
  color: var(--cwkb-text-3);
  font-family: var(--cwkb-font-mono);
  font-size: var(--cwkb-fs-tag);
  line-height: 1.4;
}
.cwkb-search-hint {
  flex: none;
  color: var(--cwkb-text-4);
  font-size: var(--cwkb-fs-meta);
  white-space: nowrap;
}
/* The run button is the only way to start a search, so it carries a glyph and
   the glyph points the way the search goes. */
.cwkb-search-run { gap: 6px; }
.cwkb-search-run .cwkb-icon { flex: none; }
.cwkb-search-start {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--cwkb-s-4);
  padding: var(--cwkb-s-6) var(--cwkb-s-4);
  min-height: 0;
}
/* The empty state would otherwise take all the room it can get and push the
   examples off the bottom of the pane. */
.cwkb-search-start > .cwkb-empty { flex: 0 0 auto; }
.cwkb-example-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--cwkb-s-2);
  max-width: 62ch;
}
.cwkb-example-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
  font-weight: var(--cwkb-fw-medium);
}
.cwkb-example-label .cwkb-icon { color: var(--cwkb-accent); }
/* An example is a query waiting to happen, so it is drawn like a chip with a
   caret in it: the dashed edge says "not a real query", the caret says "and
   this one runs when you touch it". */
.cwkb-example {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 8px 5px 11px;
  border: 1px dashed var(--cwkb-line-strong);
  border-radius: var(--cwkb-r-pill);
  background: var(--cwkb-raised);
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-meta);
  cursor: pointer;
  transition: border-color var(--cwkb-dur-fast) var(--cwkb-ease),
    color var(--cwkb-dur-fast) var(--cwkb-ease),
    background-color var(--cwkb-dur-fast) var(--cwkb-ease);
}
.cwkb-example .cwkb-icon { flex: none; color: var(--cwkb-text-4); transition: color var(--cwkb-dur-fast) var(--cwkb-ease); }
.cwkb-example:hover {
  border-style: solid;
  border-color: var(--cwkb-accent);
  background: var(--cwkb-accent-wash);
  color: var(--cwkb-accent-ink);
}
.cwkb-example:hover .cwkb-icon { color: var(--cwkb-accent); }

/* A passage is a quotation: it is set in the mono face, the way quoted
   matter is, so the eye can tell the words of the document from the words
   of the panel. */
.cwkb-hit-content { font-family: var(--cwkb-font-mono); }
.cwkb-hit { border-radius: 0 var(--cwkb-r-control) var(--cwkb-r-control) 0; }

/* ------------------------------------------------------------------ *
 * 11. The scrim
 *
 * The mask under a dialog has to put the dialog in front of the page and
 * the page behind the dialog. A pale veil does neither: the page keeps
 * competing for attention, and the dialog reads as one more thing on the
 * screen rather than the only thing.
 * ------------------------------------------------------------------ */
.cwkb-modal-mask {
  background: rgba(16, 18, 22, .46);
  -webkit-backdrop-filter: blur(2px);
  backdrop-filter: blur(2px);
}
body[data-ds-dark-theme] .cwkb-modal-mask { background: rgba(0, 0, 0, .62); }

/* ------------------------------------------------------------------ *
 * 12. Degrees and tags
 *
 * A degree is a level of seriousness, and it has to be readable as one: the
 * word carries the name, a mark carries the grade, and the two never fight
 * over the same ink. The tags are set in the mono face with a wide tracking
 * and a fixed height, so a run of them lines up like the labels on a form.
 * ------------------------------------------------------------------ */
.cwkb-severity-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 1px 8px 1px 7px;
  border-radius: var(--cwkb-r-tag);
  font-family: var(--cwkb-font-mono);
  font-size: var(--cwkb-fs-tag);
  font-weight: var(--cwkb-fw-semibold);
  letter-spacing: var(--cwkb-track-tag);
  line-height: 16px;
  white-space: nowrap;
}
/* The mark is the grade, and it is drawn so the three degrees are told apart
   even in a list of greys: a hollow ring for information, a filled disc for
   a warning, and a filled disc inside a ring for an error. The ink changes
   with it, but the shape carries the same message on its own. */
.cwkb-severity-badge::before {
  content: "";
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}
.cwkb-severity-badge[data-tone="info"] {
  border: 1px solid color-mix(in srgb, var(--cwkb-degree-info) 34%, transparent);
  background: color-mix(in srgb, var(--cwkb-degree-info) 9%, transparent);
  color: var(--cwkb-degree-info);
}
.cwkb-severity-badge[data-tone="info"]::before {
  background: transparent;
  border: 1.5px solid var(--cwkb-degree-info);
}
.cwkb-severity-badge[data-tone="warning"] {
  border: 1px solid color-mix(in srgb, var(--cwkb-degree-warning) 34%, transparent);
  background: color-mix(in srgb, var(--cwkb-degree-warning) 9%, transparent);
  color: var(--cwkb-degree-warning);
}
.cwkb-severity-badge[data-tone="warning"]::before { background: var(--cwkb-degree-warning); }
.cwkb-severity-badge[data-tone="error"] {
  border: 1px solid color-mix(in srgb, var(--cwkb-degree-error) 38%, transparent);
  background: color-mix(in srgb, var(--cwkb-degree-error) 10%, transparent);
  color: var(--cwkb-degree-error);
}
.cwkb-severity-badge[data-tone="error"]::before {
  background: var(--cwkb-degree-error);
  box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--cwkb-degree-error) 34%, transparent);
}

/* One height for every tag in the panel: 20 px, one line, no exceptions. */
.cwkb-badge,
.cwkb-chip {
  min-height: 20px;
  padding: 1px 7px;
  line-height: 18px;
  white-space: nowrap;
}
.cwkb-chip { padding: 2px 9px; line-height: 16px; }

.cwkb-chunk-index {
  color: var(--cwkb-accent-ink);
  font-weight: var(--cwkb-fw-semibold);
  letter-spacing: var(--cwkb-track-tag);
}
.cwkb-chunk-type {
  border-style: dashed;
  letter-spacing: var(--cwkb-track-tag);
}

/* ------------------------------------------------------------------ *
 * 13. Less motion
 *
 * The panel animates entrances and nothing else. When the system asks for
 * less motion, the entrances stop and the loops stop with them.
 * ------------------------------------------------------------------ */
@media (prefers-reduced-motion: reduce) {
  .cwkb-panel *,
  .cwkb-panel *::before,
  .cwkb-panel *::after {
    animation-duration: .001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .001ms !important;
    scroll-behavior: auto !important;
  }
  .cwkb-panel-button[aria-busy="true"]::after,
  .cwkb-btn[aria-busy="true"]::after {
    border-right-color: var(--cwkb-spinner, var(--cwkb-text-3));
    animation: none;
  }
  .cwkb-panel-button-primary:hover:not(:disabled),
  .cwkb-btn-primary:hover:not(:disabled),
  .cwkb-card:hover,
  .cwkb-kb-card:hover,
  .cwkb-doc-card:hover,
  .cwkb-wiki-graph-btn:hover { transform: none; }
  .cwkb-panel-button-primary:active:not(:disabled),
  .cwkb-btn-primary:active:not(:disabled) { transform: none; }
}
`

/**
 * Inject the refinement sheet after every other sheet of the plugin.
 *
 * The tag has to land last: the sheet corrects rules that live in the other
 * sheets, and a correction that arrives earlier is a correction that loses.
 * @returns {void} nothing.
 */
function installRefineStyles() {
  if (typeof document === 'undefined')
    return
  const tagId = `${NS}/refine.css`
  if (document.querySelector(`style[data-plugin-css="${tagId}"]`))
    return
  const tag = document.createElement('style')
  tag.dataset.plugin = NS
  tag.dataset.pluginCss = tagId
  tag.textContent = REFINE_CSS
  document.head.appendChild(tag)
}
