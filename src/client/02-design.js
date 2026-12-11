/**
 * The plugin's design system: one set of tokens and one set of primitives,
 * shared by every surface the plugin draws.
 *
 * The plugin used to carry four stylesheets that each guessed the host's token
 * names and each defined its own button, input, chip and card. The same
 * `.cwkb-input` was 13 px with a .5 px border in one sheet and 12 px with a 1 px
 * border in another, which is why the panel never quite looked like one
 * product. Everything that more than one surface needs now lives here, and the
 * four sheets only add what is particular to them.
 *
 * Two rules govern the values below.
 *
 * The first is that **colour is never written down**. Every colour is a host
 * token, so light and dark, and any theme the host ships later, arrive for
 * free. A literal `#3b82f6` is a bug.
 *
 * The second is that **quiet is the default**. Neutrals carry the surface and
 * the accent is spent only on what is selected, current or actionable; a hover
 * darkens a border and never recolours it. Depth comes from a one-pixel border
 * and a slight change of fill, not from a shadow — shadows are reserved for
 * things that genuinely float: menus, modals, the progress card.
 */

/**
 * The tokens and the primitives, as one stylesheet.
 *
 * It is injected once, ahead of the four surface sheets, so a surface can
 * override a primitive by writing a more specific selector rather than by
 * redefining it.
 */
const DESIGN_CSS = `
/* ------------------------------------------------------------------ *
 * 1. Tokens
 *
 * The selector is "body", not ":root", and that is load-bearing. The host
 * declares its own "--dsw-*" tokens on "body" (and overrides them on
 * "body[data-ds-dark-theme]"), never on the root element. A custom property
 * that contains var() is substituted at computed-value time ON THE ELEMENT
 * THAT DECLARES IT, so a "--cwkb-*" alias written on ":root" looks for
 * "--dsw-alias-*" among the root's own computed values, does not find it,
 * and becomes invalid-at-computed-value-time, which is the empty string.
 * Every declaration that consumes it is then dropped whole, and that is how
 * a panel ends up with no surfaces and no borders at all.
 *
 * Declaring on "body" works whichever element the host chose, because var()
 * resolves against the element's computed values including the inherited
 * ones. The host's dark override outranks a bare "body" selector, so these
 * aliases re-resolve against the dark tokens by themselves.
 *
 * No backticks in this comment: the stylesheet is a template literal, and a
 * backtick inside it truncates any tool that reads the literal out of the
 * bundle by scanning for the next backtick.
 * ------------------------------------------------------------------ */
body {
  /* Type. A knowledge base is read more than it is operated, so prose is the
     largest thing in the panel and the controls step down from it. */
  --cwkb-font: "Inter", "Geist", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Segoe UI", sans-serif;
  --cwkb-font-mono: "SF Mono", "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace;
  /* Workshop-print display face: headlines, figures and the article title only.
     Prose stays sans — a knowledge panel is still read in quantity. */
  --cwkb-font-serif: "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, "Times New Roman", serif;

  /* The ladder is deliberately short and the gaps deliberately wide: a panel
     that mixes 12, 13, 14, 15 and 16 px reads as noise, so prose owns the
     middle and everything else steps away from it by at least 1 px. */
  --cwkb-fs-display: 18px;  /* panel, detail and dialog titles */
  --cwkb-fs-section: 14px;  /* card titles, section headings, the current tab */
  --cwkb-fs-title:   13px;  /* row titles, knowledge base names */
  --cwkb-fs-body:    14px;  /* prose: summary, wiki, preview, chunks */
  --cwkb-fs-ui:      13px;  /* buttons, inputs, tabs, row meta */
  --cwkb-fs-meta:    12px;  /* timestamps, counts, helper text */
  --cwkb-fs-tag:     11px;  /* badges and eyebrows */
  --cwkb-fs-figure:  22px;  /* the numbers of the overview strip */
  --cwkb-fs-article: 20px;  /* the title of a wiki article */

  --cwkb-lh-display: 1.35;
  --cwkb-lh-title:   1.45;
  --cwkb-lh-ui:      1.45;
  --cwkb-lh-body:    1.7;

  --cwkb-fw-regular:  400;
  --cwkb-fw-medium:   500;
  --cwkb-fw-semibold: 600;

  --cwkb-track-display: -0.012em;
  --cwkb-track-tag:      0.03em;

  /* Radius. The print ladder is deliberately square: tags 3, controls 3, cards
     4, dialogs 6 — soft enough not to bite, square enough to read as paper. */
  --cwkb-r-tag:     3px;
  --cwkb-r-control: 3px;
  --cwkb-r-card:    4px;
  --cwkb-r-modal:   6px;
  --cwkb-r-pill:    999px;

  /* Spacing, on a 4 px base. */
  --cwkb-s-1: 4px;
  --cwkb-s-2: 8px;
  --cwkb-s-3: 12px;
  --cwkb-s-4: 16px;
  --cwkb-s-5: 20px;
  --cwkb-s-6: 24px;
  --cwkb-s-8: 32px;

  /* Control metrics. 32 px is the shortest a button can be and still be an easy
     target; rows are 40 so a list of documents breathes. */
  --cwkb-control-h: 32px;
  --cwkb-row-h:     44px;

  /* Colour. Every value is a host token; nothing here is a literal — with the
     one deliberate exception of the workshop-print accent. The amber is the
     brand: it is legible on both the paper and the ink theme, and mixing it
     with a theme accent would make every theme the same grey-orange. */
  --cwkb-accent:      #D97A1F;
  --cwkb-accent-soft: color-mix(in srgb, #D97A1F 11%, transparent);
  --cwkb-accent-line: color-mix(in srgb, #D97A1F 34%, transparent);
  --cwkb-on-accent:   var(--dsw-alias-label-primary-foreground);

  --cwkb-surface:       var(--dsw-alias-card-fill);
  --cwkb-surface-hover: var(--dsw-alias-card-fill-hover);
  --cwkb-raised:        var(--dsw-alias-bg-layer-2);
  --cwkb-inset:         var(--dsw-alias-bg-skeleton);
  --cwkb-field:         var(--dsw-specific-input-major, var(--dsw-alias-bg-layer-1));
  /* The page the panel draws on. It is the host's base, not a card, so a card
     is one step *up* from the page rather than the same colour with a border. */
  --cwkb-bg:            var(--dsw-alias-bg-base);
  /* The reading surface of the detail pane: a document is read against a
     calmer ground than the list it was picked from. */
  --cwkb-well:          var(--dsw-alias-bg-layer-1);

  --cwkb-hairline:    var(--dsw-alias-border-l1);
  --cwkb-line:        var(--dsw-alias-border-l2);
  --cwkb-line-strong: var(--dsw-alias-border-l3);

  --cwkb-text:   var(--dsw-alias-label-primary);
  --cwkb-text-2: var(--dsw-alias-label-secondary);
  --cwkb-text-3: var(--dsw-alias-label-tertiary);

  --cwkb-hover:    var(--dsw-alias-interactive-bg-hover);
  --cwkb-active:   var(--dsw-alias-interactive-bg-active);
  --cwkb-selected: var(--dsw-alias-bg-document-selection);

  --cwkb-success: var(--dsw-alias-state-success-primary);
  --cwkb-warn:    var(--dsw-alias-state-warn-primary);
  --cwkb-error:   var(--dsw-alias-state-error-primary);

  --cwkb-success-soft: var(--dsw-alias-state-success-tertiary);
  --cwkb-warn-soft:    var(--dsw-alias-state-warn-tertiary);
  --cwkb-error-soft:   color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);

  /* Shadow. The print treatment: hard offset, no blur — a sheet of paper on a
     sheet of paper. Mixed from the label token so dark mode darkens with it. */
  --cwkb-shadow-menu:  3px 3px 0 color-mix(in srgb, var(--dsw-alias-label-primary) 13%, transparent);
  --cwkb-shadow-modal: 4px 4px 0 color-mix(in srgb, var(--dsw-alias-label-primary) 17%, transparent);
  --cwkb-shadow-card:  2px 2px 0 color-mix(in srgb, var(--dsw-alias-label-primary) 9%, transparent);
  --cwkb-shadow-card-hover: 3px 3px 0 color-mix(in srgb, var(--dsw-alias-label-primary) 14%, transparent);

  --cwkb-ease: cubic-bezier(.2, .8, .2, 1);
  --cwkb-dur: 160ms;

  /* The graph's palette: a categorical set that stays legible on both themes. */
  --cwkb-graph-edge:        var(--dsw-alias-border-l3);
  --cwkb-graph-edge-active: var(--cwkb-accent);
  --cwkb-graph-label:       var(--dsw-alias-label-secondary);
  --cwkb-graph-hull:        color-mix(in srgb, var(--dsw-alias-border-l2) 45%, transparent);

  --cwkb-type-index:   #8b5cf6;
  --cwkb-type-summary: #2f6fed;
  --cwkb-type-entity:  #22a06b;
  --cwkb-type-concept: #e8833a;
  --cwkb-type-synthesis: #0594fa;
  --cwkb-type-comparison: #d54941;
  --cwkb-type-other:   #8b93a7;

  /* A document's family. A list of forty files is scanned by shape and colour
     before it is read, so every family gets one hue and one tile. The hues are
     the only literals outside the graph palette: a family colour has to be
     recognisable across themes, and a token mix of a theme accent would make
     every family the same colour in dark mode. */
  --cwkb-fam-doc:    #2f6fed;
  --cwkb-fam-pdf:    #d9483b;
  --cwkb-fam-sheet:  #1f9d63;
  --cwkb-fam-slide:  #d2711f;
  --cwkb-fam-image:  #8b5cf6;
  --cwkb-fam-text:   #6b7280;
  --cwkb-fam-audio:  #0e9aa7;
  --cwkb-fam-archive:#8a6d3b;
  --cwkb-fam-other:  #8b93a7;

  /* What a knowledge base can do. Each capability gets one hue, so the row of
     capabilities on a card is a legend the eye can read instead of four
     identical grey words. The scale avoids the amber band — that is the
     brand, it belongs to actions — and avoids red, which belongs to danger. */
  --cwkb-cap-wiki:    #8b5cf6;
  --cwkb-cap-graph:   #0e9aa7;
  --cwkb-cap-vector:  #2f6fed;
  --cwkb-cap-keyword: #059669;
  --cwkb-cap-faq:     #db2777;

  /* What a knowledge base *is*. A base is either a pile of documents or a pile
     of answers, and the two are told apart by colour everywhere they meet:
     the tile on the card, the tag on the settings page, the icon in the row. */
  --cwkb-base-doc: #2f6fed;
  --cwkb-base-faq: #db2777;

  /* How serious a thing is. Three named degrees, and the ink that carries each
     one — a ladder the reader can climb without being told the order. */
  --cwkb-degree-info:    #2f6fed;
  --cwkb-degree-warning: #b45309;
  --cwkb-degree-error:   #c0392b;

  /* The type ramp for figures: a number that is compared with another number
     has to line up, so every figure in the panel uses the same numerals. */
  --cwkb-num: tabular-nums;
  --cwkb-num-prop: "tnum" 1, "lnum" 1;

  /* Tracking for the two ends of the type scale: display text is set a hair
     tight, a tag is set a hair loose, and the gap between them is what makes
     a label look like a label. */
  --cwkb-track-tight: -0.02em;
  --cwkb-track-wide:  0.08em;
}

/* The family a tile is tinted with. A tile is a tinted label on a hairline, so
   a row of twenty of them reads as twenty labels rather than twenty buttons. */
.cwkb-type-tile {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 30px;
  height: 30px;
  border: 1px solid color-mix(in srgb, var(--cwkb-fam) 26%, transparent);
  border-radius: var(--cwkb-r-control);
  background: color-mix(in srgb, var(--cwkb-fam) 10%, transparent);
  color: var(--cwkb-fam);
  font-family: var(--cwkb-font-mono);
  font-size: 9px;
  font-weight: var(--cwkb-fw-semibold);
  letter-spacing: .02em;
  line-height: 1;
  text-transform: uppercase;
  user-select: none;
}
.cwkb-type-tile[data-family="doc"]     { --cwkb-fam: var(--cwkb-fam-doc); }
.cwkb-type-tile[data-family="pdf"]     { --cwkb-fam: var(--cwkb-fam-pdf); }
.cwkb-type-tile[data-family="sheet"]   { --cwkb-fam: var(--cwkb-fam-sheet); }
.cwkb-type-tile[data-family="slide"]   { --cwkb-fam: var(--cwkb-fam-slide); }
.cwkb-type-tile[data-family="image"]   { --cwkb-fam: var(--cwkb-fam-image); }
.cwkb-type-tile[data-family="text"]    { --cwkb-fam: var(--cwkb-fam-text); }
.cwkb-type-tile[data-family="audio"]   { --cwkb-fam: var(--cwkb-fam-audio); }
.cwkb-type-tile[data-family="archive"] { --cwkb-fam: var(--cwkb-fam-archive); }
.cwkb-type-tile[data-family="other"]   { --cwkb-fam: var(--cwkb-fam-other); }
/* The large variant names the type in the detail head, where there is room for
   the whole word and not only its abbreviation. */
.cwkb-type-tile-lg { width: auto; min-width: 30px; height: 30px; padding: 0 8px; font-size: var(--cwkb-fs-tag); }

/* A status is a dot and a word. The dot carries the colour and the word
   carries the meaning, so the row is readable without relying on hue alone. */
.cwkb-status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-meta);
  font-weight: var(--cwkb-fw-medium);
  line-height: 1;
  white-space: nowrap;
}
.cwkb-status::before {
  content: "";
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--cwkb-text-3);
}
.cwkb-status[data-tone="success"]::before { background: var(--cwkb-success); }
.cwkb-status[data-tone="info"]::before    { background: var(--cwkb-accent); }
.cwkb-status[data-tone="warning"]::before { background: var(--cwkb-warn); }
.cwkb-status[data-tone="error"]::before,
.cwkb-status[data-tone="danger"]::before  { background: var(--cwkb-error); }
.cwkb-status[data-tone="info"]    { color: var(--cwkb-accent); }
.cwkb-status[data-tone="warning"] { color: var(--dsw-alias-state-warn-label, var(--cwkb-warn)); }
.cwkb-status[data-tone="error"],
.cwkb-status[data-tone="danger"]  { color: var(--cwkb-error); }

/* A segmented control: two or three mutually exclusive views of the same thing.
   The current segment is filled, so the group reads as one object with a
   position rather than as three buttons that happen to be neighbours. */
.cwkb-seg {
  display: inline-flex;
  align-items: center;
  flex: none;
  height: var(--cwkb-control-h);
  padding: 2px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  background: var(--cwkb-inset);
}
.cwkb-seg-item {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 100%;
  padding: 0 8px;
  border: 0;
  border-radius: calc(var(--cwkb-r-control) - 2px);
  background: transparent;
  color: var(--cwkb-text-2);
  font: inherit;
  font-size: var(--cwkb-fs-meta);
  font-weight: var(--cwkb-fw-medium);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color var(--cwkb-dur) var(--cwkb-ease), color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-seg-item:hover:not(:disabled) { color: var(--cwkb-text); }
.cwkb-seg-item[aria-pressed="true"] { background: var(--cwkb-surface); color: var(--cwkb-text); box-shadow: var(--dsw-shadow-lv1, none); }
.cwkb-seg-item:disabled { opacity: .5; cursor: not-allowed; }

/* An eyebrow: the small caps label that names a group without competing with
   the content it names. */
.cwkb-eyebrow {
  margin: 0;
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-tag);
  font-weight: var(--cwkb-fw-semibold);
  line-height: 1.3;
  letter-spacing: .06em;
  text-transform: uppercase;
}

/* A count that rides on a tab or a filter button. It is a figure, so it never
   wraps and it never changes the height of what it sits on. */
.cwkb-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  min-width: 18px;
  height: 16px;
  padding: 0 5px;
  border-radius: var(--cwkb-r-pill);
  background: var(--cwkb-inset);
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-tag);
  font-weight: var(--cwkb-fw-medium);
  font-variant-numeric: tabular-nums;
  line-height: 1;
}
.cwkb-tab[aria-selected="true"] .cwkb-count { background: var(--cwkb-accent-soft); color: var(--cwkb-accent); }
.cwkb-filter-toggle[aria-expanded="true"] .cwkb-count,
.cwkb-filter-toggle[data-active="true"] .cwkb-count { background: var(--cwkb-accent); color: var(--cwkb-on-accent); }

/* The filter button that stands in for a row of selects. */
.cwkb-filter-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: var(--cwkb-control-h);
  padding: 0 10px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  background: transparent;
  color: var(--cwkb-text);
  font: inherit;
  font-size: var(--cwkb-fs-ui);
  font-weight: var(--cwkb-fw-medium);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color var(--cwkb-dur) var(--cwkb-ease), border-color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-filter-toggle:hover { background: var(--cwkb-hover); border-color: var(--cwkb-line-strong); }
.cwkb-filter-toggle[data-active="true"] { border-color: var(--cwkb-accent-line); background: var(--cwkb-accent-soft); color: var(--cwkb-accent); }
.cwkb-filter-toggle .cwkb-chevron { transition: transform 120ms var(--cwkb-ease); opacity: .7; }
.cwkb-filter-toggle[aria-expanded="true"] .cwkb-chevron { transform: rotate(180deg); }

/* The panel of filters the toggle opens. It is a block in the list column, not
   a popup: it belongs to the list and it pushes the list down. */
.cwkb-filter-panel {
  display: flex;
  flex-direction: column;
  gap: var(--cwkb-s-2);
  margin: 0 var(--cwkb-s-3) var(--cwkb-s-2);
  padding: var(--cwkb-s-3);
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-card);
  background: var(--cwkb-inset);
  animation: cwkb-rise 140ms var(--cwkb-ease);
}

/* The capability row of a knowledge base card: an icon and a word for each
   thing the base can do.

   Four identical grey words are four identical grey words, and the reader has
   to open the base to find out what it can do. So each capability carries its
   own hue — the same hue it wears everywhere else in the panel — and the chip
   is tinted with it: a soft ground, a hairline of the same hue, and the icon
   in the hue at full strength. The row then reads as a key the eye can take
   in at a glance, and the label is still a label rather than a button. */
.cwkb-cap {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
  height: 20px;
  padding: 0 8px 0 6px;
  border: 1px solid color-mix(in srgb, var(--cwkb-cap-hue, var(--cwkb-text-3)) 26%, transparent);
  border-radius: var(--cwkb-r-tag);
  background: color-mix(in srgb, var(--cwkb-cap-hue, var(--cwkb-text-3)) 8%, transparent);
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-tag);
  font-weight: var(--cwkb-fw-medium);
  letter-spacing: .01em;
  line-height: 1;
  white-space: nowrap;
}
.cwkb-cap svg { flex: none; color: var(--cwkb-cap-hue, var(--cwkb-text-3)); }
.cwkb-cap[data-key="wiki"]    { --cwkb-cap-hue: var(--cwkb-cap-wiki); }
.cwkb-cap[data-key="graph"]   { --cwkb-cap-hue: var(--cwkb-cap-graph); }
.cwkb-cap[data-key="vector"]  { --cwkb-cap-hue: var(--cwkb-cap-vector); }
.cwkb-cap[data-key="keyword"] { --cwkb-cap-hue: var(--cwkb-cap-keyword); }
.cwkb-cap[data-key="faq"]     { --cwkb-cap-hue: var(--cwkb-cap-faq); }

/* The overview strip above the knowledge base grid. It answers "how much is in
   here" before the grid answers "which one do I want". It is one row, not a
   row of three cards: three numbers do not need three boxes, and the boxes
   used to push the grid itself below the fold on a laptop screen. */
.cwkb-overview {
  display: flex;
  align-items: center;
  align-self: flex-start;
  gap: var(--cwkb-s-4);
  flex: none;
  margin: var(--cwkb-s-3) var(--cwkb-s-4) 0;
  padding: var(--cwkb-s-2) var(--cwkb-s-4);
  border: 1px solid var(--cwkb-hairline);
  border-radius: var(--cwkb-r-card);
  background: var(--cwkb-surface);
}
.cwkb-stat {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
}
.cwkb-stat + .cwkb-stat {
  padding-left: var(--cwkb-s-4);
  border-left: 1px solid var(--cwkb-hairline);
}
/* The mark of each figure: a small glyph that says what is being counted, so
   the three numbers are read as three different things and not as one row of
   digits with three captions. */
.cwkb-stat-icon {
  display: inline-flex;
  align-items: center;
  align-self: center;
  color: var(--cwkb-text-4);
}
.cwkb-stat[data-tone="warning"] .cwkb-stat-icon { color: var(--dsw-alias-state-warn-label, var(--cwkb-warn)); }
.cwkb-stat[data-tone="success"] .cwkb-stat-icon { color: var(--cwkb-success); }
.cwkb-stat-label { color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); line-height: var(--cwkb-lh-ui); }
.cwkb-stat-value {
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-figure);
  font-weight: var(--cwkb-fw-semibold);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
  line-height: 1.2;
}
.cwkb-stat[data-tone="warning"] .cwkb-stat-value { color: var(--dsw-alias-state-warn-label, var(--cwkb-warn)); }
.cwkb-stat[data-tone="error"] .cwkb-stat-value { color: var(--cwkb-error); }
.cwkb-stat-hint { color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); line-height: var(--cwkb-lh-ui); }
.cwkb-stat-hint:empty { display: none; }

/* A breadcrumb: the path that says where the panel is, one level deep. */
.cwkb-crumb { display: flex; align-items: center; gap: 6px; min-width: 0; }
.cwkb-crumb-root {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
  height: 26px;
  padding: 0 6px;
  border: 0;
  border-radius: var(--cwkb-r-control);
  background: transparent;
  color: var(--cwkb-text-3);
  font: inherit;
  font-size: var(--cwkb-fs-ui);
  line-height: 1;
  cursor: pointer;
  transition: background-color 100ms var(--cwkb-ease), color 100ms var(--cwkb-ease);
}
.cwkb-crumb-root:hover { background: var(--cwkb-hover); color: var(--cwkb-text); }
.cwkb-crumb-sep { flex: none; color: var(--cwkb-text-3); opacity: .6; }
.cwkb-crumb-current {
  min-width: 0;
  overflow: hidden;
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-display);
  font-weight: var(--cwkb-fw-semibold);
  letter-spacing: var(--cwkb-track-display);
  line-height: var(--cwkb-lh-display);
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* The facts of a document, read before its content. */
.cwkb-facts {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: var(--cwkb-s-3) var(--cwkb-s-5);
  margin: 0;
  padding: var(--cwkb-s-3) 0 0;
  border-top: 1px solid var(--cwkb-hairline);
}
.cwkb-facts dt { color: var(--cwkb-text-3); font-size: var(--cwkb-fs-meta); line-height: var(--cwkb-lh-ui); }
.cwkb-facts dd { margin: 2px 0 0; color: var(--cwkb-text); font-size: var(--cwkb-fs-ui); line-height: var(--cwkb-lh-ui); overflow-wrap: anywhere; }

/* ------------------------------------------------------------------ *
 * 2. Primitives
 * ------------------------------------------------------------------ */

/* Icons. Lucide draws at 1.75 px on a 24 grid; they inherit the colour of the
   text they stand next to, so an icon is never a second colour in a row. */
.cwkb-icon, .cwkb-file-icon { flex: none; display: block; }
.cwkb-file-icon { color: var(--cwkb-text-3); }

/* Buttons. Three ranks: the one that commits, the one that cancels, and the one
   that is merely available. Hover changes the fill and nothing else. */
.cwkb-panel-button,
.cwkb-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: var(--cwkb-control-h);
  padding: 0 12px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  background: transparent;
  color: var(--cwkb-text);
  font: inherit;
  font-size: var(--cwkb-fs-ui);
  font-weight: var(--cwkb-fw-medium);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color var(--cwkb-dur) var(--cwkb-ease), border-color var(--cwkb-dur) var(--cwkb-ease), color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-panel-button:hover:not(:disabled),
.cwkb-btn:hover:not(:disabled) { background: var(--cwkb-hover); border-color: var(--cwkb-line-strong); }
.cwkb-panel-button:active:not(:disabled),
.cwkb-btn:active:not(:disabled) { background: var(--cwkb-active); }
.cwkb-panel-button:disabled,
.cwkb-btn:disabled { opacity: .5; cursor: not-allowed; }

.cwkb-panel-button-primary,
.cwkb-btn-primary {
  border-color: transparent;
  background: var(--dsw-alias-button-primary-fill);
  color: var(--cwkb-on-accent);
}
.cwkb-panel-button-primary:hover:not(:disabled),
.cwkb-btn-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); border-color: transparent; }
.cwkb-panel-button-primary:active:not(:disabled),
.cwkb-btn-primary:active:not(:disabled) { background: var(--dsw-alias-button-primary-hover); }

/* Icon-only actions keep the control height so a toolbar of them lines up with
   the labelled buttons beside it. */
.cwkb-panel-button-icon,
.cwkb-btn-icon {
  width: var(--cwkb-control-h);
  padding: 0;
}
.cwkb-panel-button[aria-pressed="true"],
.cwkb-btn[aria-pressed="true"] { background: var(--cwkb-active); border-color: var(--cwkb-line-strong); }

.cwkb-panel-button-danger {
  border-color: transparent;
  background: var(--cwkb-error);
  color: var(--cwkb-on-accent);
}
.cwkb-panel-button-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--cwkb-error) 86%, #000); border-color: transparent; }

/* A destructive action sitting in a toolbar beside ordinary ones: the solid red
   belongs to the dialog that confirms it, not to the button that opens it. */
.cwkb-panel-button-danger-quiet {
  border-color: color-mix(in srgb, var(--cwkb-error) 34%, transparent);
  background: transparent;
  color: var(--cwkb-error);
}
.cwkb-panel-button-danger-quiet:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--cwkb-error) 46%, transparent);
  background: color-mix(in srgb, var(--cwkb-error) 10%, transparent);
}

/* The quiet rank: no border until it is hovered, so a toolbar of these does
   not read as a row of boxes. */
.cwkb-panel-button-ghost,
.cwkb-btn-ghost {
  border-color: transparent;
  background: transparent;
  color: var(--cwkb-text-2);
}
.cwkb-panel-button-ghost:hover:not(:disabled),
.cwkb-btn-ghost:hover:not(:disabled) { background: var(--cwkb-hover); border-color: transparent; color: var(--cwkb-text); }

/* Focus. Never remove the ring; a keyboard user has no other way to see where
   they are. */
.cwkb-panel-button:focus-visible,
.cwkb-btn:focus-visible,
.cwkb-input:focus-visible,
.cwkb-select:focus-visible,
.cwkb-textarea:focus-visible,
.cwkb-panel-select:focus-visible,
.cwkb-panel-search:focus-visible,
.cwkb-chip:focus-visible,
.cwkb-menu-item:focus-visible,
.cwkb-tab:focus-visible,
.cwkb-add:focus-visible,
.cwkb-row-more:focus-visible,
.cwkb-check:focus-visible,
.cwkb-seg-item:focus-visible,
.cwkb-filter-toggle:focus-visible,
.cwkb-crumb-root:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--cwkb-accent));
  outline-offset: 1px;
}

/* Fields. One height, one radius, one border, so a form is a single column of
   identical objects. */
.cwkb-input,
.cwkb-select,
.cwkb-textarea,
.cwkb-panel-select,
.cwkb-panel-search {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  height: var(--cwkb-control-h);
  padding: 0 10px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  background: var(--cwkb-field);
  color: var(--cwkb-text);
  font: inherit;
  font-size: var(--cwkb-fs-ui);
  outline: none;
  transition: border-color var(--cwkb-dur) var(--cwkb-ease), background-color var(--cwkb-dur) var(--cwkb-ease);
}
/* In the panel header the picker names the knowledge base that is open, so it
   sizes to its content instead of filling the row, and it carries the heading
   weight rather than sitting next to a second copy of the same name. */
.cwkb-panel-header .cwkb-panel-select {
  flex: 0 1 auto;
  width: auto;
  max-width: 280px;
}
.cwkb-panel-header .cwkb-panel-select-heading {
  height: auto;
  padding: 4px 8px;
  border-color: transparent;
  background: transparent;
  font-size: var(--cwkb-fs-display);
  font-weight: var(--cwkb-fw-semibold);
  letter-spacing: var(--cwkb-track-display);
}
.cwkb-panel-header .cwkb-panel-select-heading:hover { border-color: var(--cwkb-line); background: var(--cwkb-hover); }
.cwkb-panel-header .cwkb-panel-select-heading:focus-visible { border-color: var(--cwkb-accent); background: transparent; }
.cwkb-textarea { height: auto; min-height: 76px; padding: 8px 10px; line-height: var(--cwkb-lh-ui); resize: vertical; }
.cwkb-input::placeholder,
.cwkb-textarea::placeholder,
.cwkb-panel-search::placeholder { color: var(--cwkb-text-3); }
.cwkb-input:hover,
.cwkb-select:hover,
.cwkb-textarea:hover,
.cwkb-panel-select:hover,
.cwkb-panel-search:hover { border-color: var(--cwkb-line-strong); }
.cwkb-input:focus-visible,
.cwkb-select:focus-visible,
.cwkb-textarea:focus-visible,
.cwkb-panel-select:focus-visible,
.cwkb-panel-search:focus-visible { border-color: var(--cwkb-accent); }
.cwkb-input:disabled,
.cwkb-select:disabled,
.cwkb-textarea:disabled { opacity: .55; cursor: not-allowed; }

.cwkb-select,
.cwkb-panel-select {
  appearance: none;
  -webkit-appearance: none;
  padding-right: 28px;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2381858C' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 9px center;
  background-size: 12px 12px;
}

/* The search field carries its own magnifier, so the field and its meaning
   arrive together. In the header it takes the room the title and the actions
   leave, up to a width where a longer query stops being useful to read. */
.cwkb-panel-search {
  flex: 1 1 auto;
  width: auto;
  max-width: 320px;
  padding-left: 30px;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%2381858C' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='m20 20-3.5-3.5'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: left 9px center;
  background-size: 14px 14px;
}
.cwkb-panel-search-wide { max-width: none; min-width: 220px; }

/* A labelled field: the label is a caption above the control, never a
   placeholder that disappears the moment the user types. */
.cwkb-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.cwkb-field-label {
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-meta);
  font-weight: var(--cwkb-fw-medium);
  line-height: var(--cwkb-lh-ui);
}
.cwkb-field-row { display: flex; align-items: center; gap: var(--cwkb-s-2); min-width: 0; }
.cwkb-hint {
  margin: 0;
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
  line-height: var(--cwkb-lh-ui);
}

/* Status. A status badge is a tinted label with a hairline, never a solid
   block: a row of documents should not look like a row of traffic lights. */
.cwkb-badge,
.cwkb-kb-badge,
.cwkb-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
  height: 18px;
  padding: 0 6px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-tag);
  background: transparent;
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-tag);
  font-weight: var(--cwkb-fw-medium);
  line-height: 1;
  letter-spacing: var(--cwkb-track-tag);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.cwkb-badge[data-tone="success"] { border-color: color-mix(in srgb, var(--cwkb-success) 34%, transparent); background: var(--cwkb-success-soft); color: var(--cwkb-success); }
.cwkb-badge[data-tone="info"] { border-color: var(--cwkb-accent-line); background: var(--cwkb-accent-soft); color: var(--cwkb-accent); }
.cwkb-badge[data-tone="warning"] { border-color: color-mix(in srgb, var(--cwkb-warn) 40%, transparent); background: var(--cwkb-warn-soft); color: var(--dsw-alias-state-warn-label, var(--cwkb-warn)); }
.cwkb-badge[data-tone="error"],
.cwkb-badge[data-tone="danger"] { border-color: color-mix(in srgb, var(--cwkb-error) 34%, transparent); background: var(--cwkb-error-soft); color: var(--cwkb-error); }
.cwkb-badge[data-tone="muted"] { color: var(--cwkb-text-3); }

/* The capability tags on a knowledge base card name what it can do; they are
   labels, so they stay neutral and let the status badge carry the colour. */
.cwkb-kb-badge { border-color: transparent; background: var(--cwkb-inset); color: var(--cwkb-text-2); }

/* Chips are controls, so they get the control radius, not a pill. */
.cwkb-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 8px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-control);
  background: transparent;
  color: var(--cwkb-text-2);
  font: inherit;
  font-size: var(--cwkb-fs-meta);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color var(--cwkb-dur) var(--cwkb-ease), border-color var(--cwkb-dur) var(--cwkb-ease), color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-chip:hover:not(:disabled) { background: var(--cwkb-hover); border-color: var(--cwkb-line-strong); color: var(--cwkb-text); }
.cwkb-chip[aria-pressed="true"],
.cwkb-chip[data-active="true"] { border-color: var(--cwkb-accent-line); background: var(--cwkb-accent-soft); color: var(--cwkb-accent); }
.cwkb-chip:disabled { opacity: .5; cursor: not-allowed; }
.cwkb-chip-tag { cursor: default; }
.cwkb-chip-tag:hover:not(:disabled) { background: transparent; border-color: var(--cwkb-line); color: var(--cwkb-text-2); }
.cwkb-chip-button { height: 22px; padding: 0 6px; border-color: transparent; background: transparent; color: var(--cwkb-text-3); }
.cwkb-chip-button:hover:not(:disabled) { background: var(--cwkb-hover); border-color: transparent; color: var(--cwkb-text); }
.cwkb-chip-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.cwkb-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }

/* A dot is the smallest possible status: it says "there is state here" and
   leaves the words to the label beside it. */
.cwkb-dot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--cwkb-text-3); }
.cwkb-dot[data-state="ok"] { background: var(--cwkb-success); }
.cwkb-dot[data-state="warn"] { background: var(--cwkb-warn); }
.cwkb-dot[data-state="err"] { background: var(--cwkb-error); }

/* Cards. A card is a bordered rectangle with a small amount of padding and no
   shadow: a list of twenty of them should read as a list, not as a stack of
   plates. Hover darkens the border and lifts the fill by one step. */
.cwkb-card {
  display: flex;
  flex-direction: column;
  gap: var(--cwkb-s-2);
  min-width: 0;
  padding: var(--cwkb-s-3);
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-card);
  background: var(--cwkb-surface);
  transition: border-color var(--cwkb-dur) var(--cwkb-ease), background-color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-card:hover { border-color: var(--cwkb-line-strong); background: var(--cwkb-surface-hover); }
.cwkb-card-head { display: flex; align-items: flex-start; gap: var(--cwkb-s-2); min-width: 0; }
.cwkb-card-title {
  /* The title is a <button> so the whole title opens the document; every
     native button trait is dropped, because a title boxed like a control
     reads as an input, not as something to click. */
  display: block;
  width: 100%;
  min-width: 0;
  margin: 0;
  padding: 0;
  overflow: hidden;
  border: 0;
  background: none;
  color: var(--cwkb-text);
  font: inherit;
  font-size: var(--cwkb-fs-title);
  font-weight: var(--cwkb-fw-medium);
  line-height: var(--cwkb-lh-title);
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
  transition: color var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-card-title:hover { color: var(--cwkb-accent); }
.cwkb-card-title:focus-visible { outline: 2px solid var(--cwkb-accent); outline-offset: 1px; border-radius: 4px; }
.cwkb-card-meta {
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-meta);
  font-variant-numeric: tabular-nums;
}
.cwkb-card-desc { margin: 0; color: var(--cwkb-text-2); font-size: var(--cwkb-fs-meta); line-height: var(--cwkb-lh-ui); }

/* Menus. The only floating surface a list has; it gets a shadow because it is
   genuinely above the page. */
.cwkb-add-menu,
.cwkb-row-menu {
  position: absolute;
  z-index: 30;
  min-width: 168px;
  padding: 4px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-card);
  background: var(--dsw-specific-menu, var(--dsw-menu-surface-fill, var(--cwkb-raised)));
  -webkit-backdrop-filter: var(--dsw-menu-backdrop-filter, none);
  backdrop-filter: var(--dsw-menu-backdrop-filter, none);
  box-shadow: var(--cwkb-shadow-menu);
  animation: cwkb-pop 120ms var(--cwkb-ease);
}
.cwkb-menu-item {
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
  cursor: pointer;
  transition: background-color 100ms var(--cwkb-ease);
}
.cwkb-menu-item:hover:not(:disabled) { background: var(--cwkb-hover); }
.cwkb-menu-item:disabled { opacity: .5; cursor: not-allowed; }
.cwkb-menu-item-danger { color: var(--cwkb-error); }
.cwkb-menu-item-danger:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover-danger, var(--cwkb-error-soft)); }

/* Dialogs. Twelve pixels, a real shadow, and a scrim that blurs what is under
   it so the dialog is the only thing in focus. */
.cwkb-modal-mask {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--cwkb-s-6);
  background: var(--dsw-alias-bg-mask-1);
  -webkit-backdrop-filter: var(--dsw-mask-blur, none);
  backdrop-filter: var(--dsw-mask-blur, none);
  animation: cwkb-fade 160ms var(--cwkb-ease);
}
.cwkb-modal {
  display: flex;
  flex-direction: column;
  width: min(560px, 100%);
  max-height: calc(100vh - 48px);
  overflow: hidden;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-modal);
  background: var(--cwkb-raised);
  box-shadow: var(--cwkb-shadow-modal);
  animation: cwkb-rise 200ms var(--cwkb-ease);
}
.cwkb-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--cwkb-s-3);
  padding: var(--cwkb-s-4) var(--cwkb-s-5) var(--cwkb-s-3);
}
.cwkb-modal-title {
  margin: 0;
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-display);
  font-weight: var(--cwkb-fw-semibold);
  line-height: var(--cwkb-lh-display);
  letter-spacing: var(--cwkb-track-display);
}
.cwkb-modal-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: var(--cwkb-r-control);
  background: transparent;
  color: var(--cwkb-text-3);
  cursor: pointer;
  transition: background-color 100ms var(--cwkb-ease), color 100ms var(--cwkb-ease);
}
.cwkb-modal-close:hover { background: var(--cwkb-hover); color: var(--cwkb-text); }
.cwkb-modal-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  padding: 0 var(--cwkb-s-5) var(--cwkb-s-4);
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-body);
  line-height: var(--cwkb-lh-body);
}
.cwkb-modal-foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--cwkb-s-2);
  padding: var(--cwkb-s-3) var(--cwkb-s-5) var(--cwkb-s-4);
  border-top: 1px solid var(--cwkb-hairline);
}
.cwkb-modal-actions { display: flex; align-items: center; gap: var(--cwkb-s-2); margin-left: auto; }

/* Selection cards — the pickers inside dialogs (knowledge-base type,
 * indexing strategy). A ticket-stub card: dashed frame, a hard shadow
 * when chosen, a stamp in the corner. The input itself is hidden; the
 * label carries the whole interaction. */
.cwkb-type-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--cwkb-s-2);
}
.cwkb-type-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: var(--cwkb-s-3);
  border: 1px dashed var(--cwkb-line);
  border-radius: var(--cwkb-radius, 4px);
  background: var(--cwkb-surface);
  cursor: pointer;
  transition: border-color .12s ease, background .12s ease,
    box-shadow .12s ease, transform .12s ease;
}
.cwkb-type-card input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.cwkb-type-card:hover {
  border-color: var(--cwkb-accent);
  background: var(--cwkb-accent-soft);
}
.cwkb-type-card.is-active {
  border-style: solid;
  border-color: var(--cwkb-accent);
  background: var(--cwkb-accent-soft);
  box-shadow: var(--cwkb-shadow-card-hover);
  transform: translate(-1px, -1px);
}
.cwkb-type-card.is-active::after {
  content: '';
  position: absolute;
  top: 8px;
  right: 8px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--cwkb-accent);
}
.cwkb-type-card:focus-within {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--cwkb-accent));
  outline-offset: 2px;
}
.cwkb-type-card-head {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: var(--cwkb-text);
}
.cwkb-type-card.is-active .cwkb-type-card-head { color: var(--cwkb-accent); }
.cwkb-type-card-name { font-size: var(--cwkb-fs-ui); }
.cwkb-type-card-badge {
  padding: 1px 6px;
  border: 1px dashed var(--cwkb-accent);
  border-radius: 2px;
  font-size: var(--cwkb-fs-meta);
  font-family: var(--cwkb-font-mono);
  letter-spacing: .04em;
  color: var(--cwkb-accent);
  text-transform: uppercase;
}
.cwkb-type-card-hint {
  font-size: var(--cwkb-fs-meta);
  line-height: var(--cwkb-lh-ui);
  color: var(--cwkb-muted);
}
.cwkb-faq-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--cwkb-s-3);
}

/* Notices. A notice is a sentence with a tone, not a banner. */
.cwkb-notice,
.cwkb-alert {
  display: flex;
  align-items: flex-start;
  gap: var(--cwkb-s-2);
  margin: 0;
  padding: 8px 10px;
  border: 1px solid var(--cwkb-line);
  border-radius: var(--cwkb-r-card);
  background: var(--cwkb-surface);
  color: var(--cwkb-text-2);
  font-size: var(--cwkb-fs-ui);
  line-height: var(--cwkb-lh-ui);
}
.cwkb-notice[data-kind="error"],
.cwkb-alert[data-kind="error"] { border-color: color-mix(in srgb, var(--cwkb-error) 30%, transparent); background: var(--cwkb-error-soft); color: var(--cwkb-error); }
.cwkb-notice[data-kind="success"],
.cwkb-alert[data-kind="success"] { border-color: color-mix(in srgb, var(--cwkb-success) 30%, transparent); background: var(--cwkb-success-soft); color: var(--cwkb-success); }
.cwkb-notice[data-kind="warning"],
.cwkb-alert[data-kind="warning"] { border-color: color-mix(in srgb, var(--cwkb-warn) 34%, transparent); background: var(--cwkb-warn-soft); color: var(--dsw-alias-state-warn-label, var(--cwkb-warn)); }
.cwkb-notice-icon { flex: none; margin-top: 2px; }
/* An action inside a notice sits at the end of the row rather than trailing the
   sentence, so the sentence keeps its full measure. */
.cwkb-notice > .cwkb-panel-button { flex: none; margin-left: auto; }
.cwkb-message { display: inline-flex; align-items: center; gap: 6px; font-size: var(--cwkb-fs-meta); line-height: var(--cwkb-lh-ui); }
.cwkb-message[data-kind="ok"] { color: var(--cwkb-success); }
.cwkb-message[data-kind="err"] { color: var(--cwkb-error); }

/* Empty and loading. An empty state says what is missing and what to do next;
   a skeleton takes the shape of the thing that is coming, so nothing jumps
   when it arrives. */
.cwkb-center {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--cwkb-s-2);
  padding: var(--cwkb-s-8) var(--cwkb-s-4);
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-ui);
}
.cwkb-empty {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--cwkb-s-2);
  min-height: 0;
  padding: var(--cwkb-s-8) var(--cwkb-s-6);
  text-align: center;
}
.cwkb-empty-icon { color: var(--cwkb-text-3); opacity: .7; }
.cwkb-empty-title {
  color: var(--cwkb-text);
  font-size: var(--cwkb-fs-section);
  font-weight: var(--cwkb-fw-semibold);
  line-height: var(--cwkb-lh-title);
  text-wrap: balance;
}
.cwkb-empty-hint {
  max-width: 46ch;
  color: var(--cwkb-text-3);
  font-size: var(--cwkb-fs-ui);
  line-height: var(--cwkb-lh-ui);
  text-wrap: balance;
}

.cwkb-skeleton,
.cwkb-skeleton-line,
.cwkb-skeleton-icon {
  border-radius: var(--cwkb-r-tag);
  background: linear-gradient(90deg, var(--cwkb-inset) 0%, var(--cwkb-hover) 50%, var(--cwkb-inset) 100%);
  background-size: 200% 100%;
  animation: cwkb-shimmer 1.5s linear infinite;
}
.cwkb-skeleton-line { height: 10px; }
.cwkb-skeleton-icon { width: 16px; height: 16px; border-radius: var(--cwkb-r-control); }

/* Motion. Only entrances, and only short ones. */
@keyframes cwkb-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes cwkb-rotate { to { transform: rotate(360deg); } }
.cwkb-wiki-detail-loading { display: inline-flex; gap: 8px; align-items: center; }
.cwkb-wiki-detail-loading .cwkb-icon { animation: cwkb-rotate 1.1s linear infinite; }
@keyframes cwkb-rise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
@keyframes cwkb-pop { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
@keyframes cwkb-grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes cwkb-shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }

@media (prefers-reduced-motion: reduce) {
  .cwkb-add-menu, .cwkb-row-menu, .cwkb-modal-mask, .cwkb-modal, .cwkb-filter-panel { animation: none; }
  .cwkb-skeleton, .cwkb-skeleton-line, .cwkb-skeleton-icon { animation: none; background: var(--cwkb-inset); }
  .cwkb-panel-button, .cwkb-btn, .cwkb-input, .cwkb-select, .cwkb-textarea,
  .cwkb-panel-select, .cwkb-panel-search, .cwkb-chip, .cwkb-menu-item,
  .cwkb-modal-close, .cwkb-tab, .cwkb-row, .cwkb-card, .cwkb-kb-card,
  .cwkb-seg-item, .cwkb-filter-toggle, .cwkb-crumb-root { transition: none; }
}

/* ------------------------------------------------------------------ *
 * Workshop Print — the plugin's own atmosphere layer.
 *
 * Everything here is scoped under .cwkb-panel, so the host chrome and any
 * other plugin are untouched. Three ingredients, all cheap: a paper-grain
 * veil over the panel, serif display faces on the few big words, and print
 * details (double rules, ticket tags, wavy link underlines, numbered cards)
 * that carry the handmade feel without adding weight.
 * ------------------------------------------------------------------ */

/* Paper grain. One fixed pseudo-element over the panel, pointer-transparent,
   so light it only registers as texture. */
.cwkb-panel { position: relative; }
.cwkb-panel::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.03;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E");
}
.cwkb-panel > *:not(.cwkb-modal-mask):not(.cwkb-lightbox):not(.cwkb-progress-stack):not(.cwkb-add-menu):not(.cwkb-row-menu):not(.cwkb-filter-panel) { position: relative; z-index: 1; }

/* Serif display faces: the panel and detail titles, the overview figures and
   the wiki article title are the print moments of the panel. */
.cwkb-panel-header h1,
.cwkb-panel-header [class*="title"]:first-child,
.cwkb-detail-title,
.cwkb-overview-num,
.cwkb-stat-value,
.cwkb-wiki-article-title h2 {
  font-family: var(--cwkb-font-serif);
  letter-spacing: 0.01em;
}

/* Section headings read as print headers: a serif small head with a rule. */
.cwkb-section-head,
.cwkb-group-head {
  border-bottom: 3px double var(--cwkb-line-strong);
  padding-bottom: 6px;
}

/* Ticket tags: the wiki type badge and chips read as punched tickets. */
.cwkb-wiki-type-badge,
.cwkb-chip {
  font-family: var(--cwkb-font-mono);
  letter-spacing: var(--cwkb-track-tag);
  border-style: dashed;
}

/* Wavy ink underline on wiki links, solid on hover. */
.cwkb-wiki-link {
  text-decoration-line: underline;
  text-decoration-style: wavy;
  text-decoration-color: color-mix(in srgb, var(--cwkb-accent) 55%, transparent);
  text-underline-offset: 3px;
  text-decoration-thickness: 1px;
}
.cwkb-wiki-link:hover {
  text-decoration-style: solid;
  text-decoration-color: var(--cwkb-accent);
}

/* The view-in-graph affordance: a ticket stub, not a plain grey button. */
.cwkb-wiki-graph-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 28px;
  padding: 0 10px;
  border: 1px dashed var(--cwkb-accent-line);
  border-radius: var(--cwkb-r-tag);
  background: var(--cwkb-accent-soft);
  color: var(--cwkb-accent);
  font: inherit;
  font-size: var(--cwkb-fs-tag);
  font-family: var(--cwkb-font-mono);
  letter-spacing: var(--cwkb-track-tag);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color var(--cwkb-dur) var(--cwkb-ease),
    box-shadow var(--cwkb-dur) var(--cwkb-ease),
    transform var(--cwkb-dur) var(--cwkb-ease);
}
.cwkb-wiki-graph-btn:hover {
  background: color-mix(in srgb, var(--cwkb-accent) 18%, transparent);
  box-shadow: var(--cwkb-shadow-card);
  transform: translate(-1px, -1px);
}
.cwkb-wiki-graph-btn:active { transform: none; box-shadow: none; }
.cwkb-wiki-graph-btn:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--cwkb-accent));
  outline-offset: 1px;
}

/* Cards lift like paper sheets. */
.cwkb-card, .cwkb-kb-card, .cwkb-doc-card { box-shadow: var(--cwkb-shadow-card); }
.cwkb-card:hover, .cwkb-kb-card:hover, .cwkb-doc-card:hover {
  box-shadow: var(--cwkb-shadow-card-hover);
  transform: translate(-1px, -1px);
}
.cwkb-card:active, .cwkb-kb-card:active, .cwkb-doc-card:active {
  transform: none;
  box-shadow: var(--cwkb-shadow-card);
}

@media (prefers-reduced-motion: reduce) {
  .cwkb-wiki-graph-btn, .cwkb-card, .cwkb-kb-card, .cwkb-doc-card { transition: none; }
  .cwkb-card:hover, .cwkb-kb-card:hover, .cwkb-doc-card:hover { transform: none; }
}
`

/**
 * Inject the design system once, ahead of every surface sheet.
 *
 * Each of the four installers calls this first, so the tokens are in the
 * document before any surface rule that reads them, whichever surface the host
 * happens to mount first.
 * @returns {void} nothing.
 */
function installDesignStyles() {
  if (typeof document === 'undefined')
    return
  const tagId = `${NS}/design.css`
  if (document.querySelector(`style[data-plugin-css="${tagId}"]`))
    return
  const tag = document.createElement('style')
  tag.dataset.plugin = NS
  tag.dataset.pluginCss = tagId
  tag.textContent = DESIGN_CSS
  document.head.appendChild(tag)
}
