/**
 * The panel's icon set.
 *
 * The geometry is Lucide's, vendored below. Lucide is drawn by one hand on a
 * 24 × 24 grid with a round pen, which is what makes a row of icons read as one
 * family; hand-drawn substitutes never quite agree on where a curve should
 * start. Nothing here is a text character: `+`, `×` and `⋯` are drawn, because
 * a glyph in the body font sits on the wrong baseline and carries the wrong
 * weight.
 *
 * Icons are monochrome. They take `currentColor`, so an icon always matches the
 * text it sits beside; colour is reserved for state, and state is carried by a
 * badge, not by tinting a glyph.
 */

/**
 * The panel's icon set: Lucide 1.86.0 geometry, vendored.
 *
 * Lucide is drawn by one hand on a 24 × 24 grid with a 2 px pen, round caps
 * and round joins. Vendoring its geometry — rather than hand-drawing a second
 * family — is what makes a row of icons read as one set. Each entry lists the
 * icon's child elements as [tag, attributes] pairs; the wrapper supplies the
 * viewBox, the size, the pen and the colour.
 *
 * https://lucide.dev · ISC License · Copyright (c) 2026 Lucide Icons and Contributors
 */
const ICON_DATA = {
  chevronLeft: [["path",{"d":"m15 18-6-6 6-6"}]],
  chevronRight: [["path",{"d":"m9 18 6-6-6-6"}]],
  chevronDown: [["path",{"d":"m6 9 6 6 6-6"}]],
  chevronUp: [["path",{"d":"m18 15-6-6-6 6"}]],
  chevronsUpDown: [["path",{"d":"m7 15 5 5 5-5"}],["path",{"d":"m7 9 5-5 5 5"}]],
  arrowLeft: [["path",{"d":"m12 19-7-7 7-7"}],["path",{"d":"M19 12H5"}]],
  arrowUpRight: [["path",{"d":"M7 7h10v10"}],["path",{"d":"M7 17 17 7"}]],
  arrowDownUp: [["path",{"d":"m3 16 4 4 4-4"}],["path",{"d":"M7 20V4"}],["path",{"d":"m21 8-4-4-4 4"}],["path",{"d":"M17 4v16"}]],
  close: [["path",{"d":"M18 6 6 18"}],["path",{"d":"m6 6 12 12"}]],
  plus: [["path",{"d":"M5 12h14"}],["path",{"d":"M12 5v14"}]],
  minus: [["path",{"d":"M5 12h14"}]],
  more: [["circle",{"cx":12,"cy":12,"r":1}],["circle",{"cx":19,"cy":12,"r":1}],["circle",{"cx":5,"cy":12,"r":1}]],
  search: [["path",{"d":"m21 21-4.34-4.34"}],["circle",{"cx":11,"cy":11,"r":8}]],
  zoomIn: [["path",{"d":"m21 21-4.34-4.34"}],["circle",{"cx":11,"cy":11,"r":8}],["path",{"d":"M11 8v6"}],["path",{"d":"M8 11h6"}]],
  zoomOut: [["path",{"d":"m21 21-4.34-4.34"}],["circle",{"cx":11,"cy":11,"r":8}],["path",{"d":"M8 11h6"}]],
  filter: [["path",{"d":"M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z"}]],
  refresh: [["path",{"d":"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"}],["path",{"d":"M21 3v5h-5"}],["path",{"d":"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"}],["path",{"d":"M8 16H3v5"}]],
  settings: [["path",{"d":"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"}],["circle",{"cx":12,"cy":12,"r":3}]],
  sliders: [["path",{"d":"M10 5H3"}],["path",{"d":"M12 19H3"}],["path",{"d":"M14 3v4"}],["path",{"d":"M16 17v4"}],["path",{"d":"M21 12h-9"}],["path",{"d":"M21 19h-5"}],["path",{"d":"M21 5h-7"}],["path",{"d":"M8 10v4"}],["path",{"d":"M8 12H3"}]],
  grid: [["rect",{"width":7,"height":7,"x":3,"y":3,"rx":1}],["rect",{"width":7,"height":7,"x":14,"y":3,"rx":1}],["rect",{"width":7,"height":7,"x":14,"y":14,"rx":1}],["rect",{"width":7,"height":7,"x":3,"y":14,"rx":1}]],
  list: [["path",{"d":"M3 5h.01"}],["path",{"d":"M3 12h.01"}],["path",{"d":"M3 19h.01"}],["path",{"d":"M8 5h13"}],["path",{"d":"M8 12h13"}],["path",{"d":"M8 19h13"}]],
  listTree: [["path",{"d":"M8 5h13"}],["path",{"d":"M13 12h8"}],["path",{"d":"M13 19h8"}],["path",{"d":"M3 10a2 2 0 0 0 2 2h3"}],["path",{"d":"M3 5v12a2 2 0 0 0 2 2h3"}]],
  panelLeft: [["rect",{"width":18,"height":18,"x":3,"y":3,"rx":2}],["path",{"d":"M9 3v18"}]],
  maximize: [["path",{"d":"M15 3h6v6"}],["path",{"d":"m21 3-7 7"}],["path",{"d":"m3 21 7-7"}],["path",{"d":"M9 21H3v-6"}]],
  minimize: [["path",{"d":"m14 10 7-7"}],["path",{"d":"M20 10h-6V4"}],["path",{"d":"m3 21 7-7"}],["path",{"d":"M4 14h6v6"}]],
  grip: [["circle",{"cx":9,"cy":12,"r":1}],["circle",{"cx":9,"cy":5,"r":1}],["circle",{"cx":9,"cy":19,"r":1}],["circle",{"cx":15,"cy":12,"r":1}],["circle",{"cx":15,"cy":5,"r":1}],["circle",{"cx":15,"cy":19,"r":1}]],
  move: [["path",{"d":"M12 2v20"}],["path",{"d":"m15 19-3 3-3-3"}],["path",{"d":"m19 9 3 3-3 3"}],["path",{"d":"M2 12h20"}],["path",{"d":"m5 9-3 3 3 3"}],["path",{"d":"m9 5 3-3 3 3"}]],
  fileText: [["path",{"d":"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],["path",{"d":"M14 2v5a1 1 0 0 0 1 1h5"}],["path",{"d":"M10 9H8"}],["path",{"d":"M16 13H8"}],["path",{"d":"M16 17H8"}]],
  file: [["path",{"d":"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],["path",{"d":"M14 2v5a1 1 0 0 0 1 1h5"}]],
  fileSpreadsheet: [["path",{"d":"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],["path",{"d":"M14 2v5a1 1 0 0 0 1 1h5"}],["path",{"d":"M8 13h2"}],["path",{"d":"M14 13h2"}],["path",{"d":"M8 17h2"}],["path",{"d":"M14 17h2"}]],
  presentation: [["path",{"d":"M2 3h20"}],["path",{"d":"M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"}],["path",{"d":"m7 21 5-5 5 5"}]],
  fileCode: [["path",{"d":"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],["path",{"d":"M14 2v5a1 1 0 0 0 1 1h5"}],["path",{"d":"M10 12.5 8 15l2 2.5"}],["path",{"d":"m14 12.5 2 2.5-2 2.5"}]],
  fileSearch: [["path",{"d":"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],["path",{"d":"M14 2v5a1 1 0 0 0 1 1h5"}],["circle",{"cx":11.5,"cy":14.5,"r":2.5}],["path",{"d":"M13.3 16.3 15 18"}]],
  archive: [["rect",{"width":20,"height":5,"x":2,"y":3,"rx":1}],["path",{"d":"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"}],["path",{"d":"M10 12h4"}]],
  folder: [["path",{"d":"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"}]],
  folderPlus: [["path",{"d":"M12 10v6"}],["path",{"d":"M9 13h6"}],["path",{"d":"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"}]],
  folderOpen: [["path",{"d":"m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"}]],
  image: [["rect",{"width":18,"height":18,"x":3,"y":3,"rx":2,"ry":2}],["circle",{"cx":9,"cy":9,"r":2}],["path",{"d":"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"}]],
  film: [["rect",{"width":18,"height":18,"x":3,"y":3,"rx":2}],["path",{"d":"M7 3v18"}],["path",{"d":"M3 7.5h4"}],["path",{"d":"M3 12h18"}],["path",{"d":"M3 16.5h4"}],["path",{"d":"M17 3v18"}],["path",{"d":"M17 7.5h4"}],["path",{"d":"M17 16.5h4"}]],
  music: [["path",{"d":"M21 16V3a1 1 0 0 0-1.28-.96l-10 2.917a1 1 0 0 0-.72.96V19"}],["circle",{"cx":18,"cy":16,"r":3}],["circle",{"cx":6,"cy":19,"r":3}]],
  upload: [["path",{"d":"M12 3v12"}],["path",{"d":"m17 8-5-5-5 5"}],["path",{"d":"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}]],
  download: [["path",{"d":"M12 15V3"}],["path",{"d":"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}],["path",{"d":"m7 10 5 5 5-5"}]],
  trash: [["path",{"d":"M10 11v6"}],["path",{"d":"M14 11v6"}],["path",{"d":"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"}],["path",{"d":"M3 6h18"}],["path",{"d":"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"}]],
  edit: [["path",{"d":"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"}],["path",{"d":"m15 5 4 4"}]],
  eye: [["path",{"d":"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"}],["circle",{"cx":12,"cy":12,"r":3}]],
  copy: [["rect",{"width":14,"height":14,"x":8,"y":8,"rx":2,"ry":2}],["path",{"d":"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"}]],
  external: [["path",{"d":"M15 3h6v6"}],["path",{"d":"M10 14 21 3"}],["path",{"d":"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"}]],
  link: [["path",{"d":"m11 6 1.5-1.5a5 5 0 018.415 3.51A5 5 0 0119.5 11.5L18 13"}],["path",{"d":"m13 18-1.5 1.5a5 5 0 01-8.415-3.51A5 5 0 014.5 12.5L6 11"}],["path",{"d":"m9 15 6-6"}]],
  globe: [["circle",{"cx":12,"cy":12,"r":10}],["path",{"d":"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"}],["path",{"d":"M2 12h20"}]],
  book: [["path",{"d":"M12 5v16"}],["path",{"d":"M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z"}]],
  library: [["path",{"d":"m16 6 4 14"}],["path",{"d":"M12 6v14"}],["path",{"d":"M8 8v12"}],["path",{"d":"M4 4v16"}]],
  database: [["ellipse",{"cx":12,"cy":5,"rx":9,"ry":3}],["path",{"d":"M3 5v14a9 3 0 0 0 18 0V5"}],["path",{"d":"M3 12a9 3 0 0 0 18 0"}]],
  network: [["rect",{"x":16,"y":16,"width":6,"height":6,"rx":1}],["rect",{"x":2,"y":16,"width":6,"height":6,"rx":1}],["rect",{"x":9,"y":2,"width":6,"height":6,"rx":1}],["path",{"d":"M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"}],["path",{"d":"M12 12V8"}]],
  waypoints: [["path",{"d":"m10.586 5.414-5.172 5.172"}],["path",{"d":"m18.586 13.414-5.172 5.172"}],["path",{"d":"M6 12h12"}],["circle",{"cx":12,"cy":20,"r":2}],["circle",{"cx":12,"cy":4,"r":2}],["circle",{"cx":20,"cy":12,"r":2}],["circle",{"cx":4,"cy":12,"r":2}]],
  gitBranch: [["path",{"d":"M15 6a9 9 0 0 0-9 9V3"}],["circle",{"cx":18,"cy":6,"r":3}],["circle",{"cx":6,"cy":18,"r":3}]],
  gitFork: [["circle",{"cx":12,"cy":18,"r":3}],["circle",{"cx":6,"cy":6,"r":3}],["circle",{"cx":18,"cy":6,"r":3}],["path",{"d":"M18 9v2c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1V9"}],["path",{"d":"M12 12v3"}]],
  share: [["circle",{"cx":18,"cy":5,"r":3}],["circle",{"cx":6,"cy":12,"r":3}],["circle",{"cx":18,"cy":19,"r":3}],["line",{"x1":8.59,"x2":15.42,"y1":13.51,"y2":17.49}],["line",{"x1":15.41,"x2":8.59,"y1":6.51,"y2":10.49}]],
  lightbulb: [["path",{"d":"M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"}],["path",{"d":"M9 18h6"}],["path",{"d":"M10 22h4"}]],
  sparkles: [["path",{"d":"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"}],["path",{"d":"M20 2v4"}],["path",{"d":"M22 4h-4"}],["circle",{"cx":4,"cy":20,"r":2}]],
  brain: [["path",{"d":"M12 18V5"}],["path",{"d":"M15 13a4.17 4.17 0 01-3-4 4.17 4.17 0 01-3 4"}],["path",{"d":"M17.707 6.294A3 3 0 1012 5a3 3 0 10-5.707 1.294"}],["path",{"d":"M17.996 5.125a4 4 0 012.526 5.77"}],["path",{"d":"M18 18a4 4 0 002-7.465"}],["path",{"d":"M19.967 17.482a4 4 0 11-7.967.517 4 4 0 11-7.967-.517"}],["path",{"d":"M6 18a4 4 0 01-2-7.465"}],["path",{"d":"M6.004 5.125a4 4 0 00-2.526 5.77"}]],
  layers: [["path",{"d":"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"}],["path",{"d":"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"}],["path",{"d":"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"}]],
  boxes: [["path",{"d":"M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z"}],["path",{"d":"m7 16.5-4.74-2.85"}],["path",{"d":"m7 16.5 5-3"}],["path",{"d":"M7 16.5v5.17"}],["path",{"d":"M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z"}],["path",{"d":"m17 16.5-5-3"}],["path",{"d":"m17 16.5 4.74-2.85"}],["path",{"d":"M17 16.5v5.17"}],["path",{"d":"M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z"}],["path",{"d":"M12 8 7.26 5.15"}],["path",{"d":"m12 8 4.74-2.85"}],["path",{"d":"M12 13.5V8"}]],
  tag: [["path",{"d":"M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"}],["circle",{"cx":7.5,"cy":7.5,"r":0.5}]],
  tags: [["path",{"d":"M13.172 2a2 2 0 0 1 1.414.586l6.71 6.71a2.4 2.4 0 0 1 0 3.408l-4.592 4.592a2.4 2.4 0 0 1-3.408 0l-6.71-6.71A2 2 0 0 1 6 9.172V3a1 1 0 0 1 1-1z"}],["path",{"d":"M2 7v6.172a2 2 0 0 0 .586 1.414l6.71 6.71a2.4 2.4 0 0 0 3.191.193"}],["circle",{"cx":10.5,"cy":6.5,"r":0.5}]],
  hash: [["line",{"x1":4,"x2":20,"y1":9,"y2":9}],["line",{"x1":4,"x2":20,"y1":15,"y2":15}],["line",{"x1":10,"x2":8,"y1":3,"y2":21}],["line",{"x1":16,"x2":14,"y1":3,"y2":21}]],
  quote: [["path",{"d":"M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"}],["path",{"d":"M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"}]],
  textQuote: [["path",{"d":"M17 5H3"}],["path",{"d":"M21 12H8"}],["path",{"d":"M21 19H8"}],["path",{"d":"M3 12v7"}]],
  radar: [["path",{"d":"M19.07 4.93A10 10 0 0 0 6.99 3.34"}],["path",{"d":"M4 6h.01"}],["path",{"d":"M2.29 9.62a10 10 0 1 0 19.02-1.27"}],["path",{"d":"M16.24 7.76a6 6 0 1 0-8.01 8.91"}],["path",{"d":"M12 18h.01"}],["path",{"d":"M17.99 11.66a6 6 0 0 1-2.22 5.01"}],["circle",{"cx":12,"cy":12,"r":2}],["path",{"d":"m13.41 10.59 5.66-5.66"}]],
  activity: [["path",{"d":"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"}]],
  check: [["path",{"d":"M20 6 9 17l-5-5"}]],
  circleCheck: [["circle",{"cx":12,"cy":12,"r":10}],["path",{"d":"m16 9-5.5 5.5L8 12"}]],
  circleAlert: [["circle",{"cx":12,"cy":12,"r":10}],["line",{"x1":12,"x2":12,"y1":8,"y2":12}],["line",{"x1":12,"x2":12.01,"y1":16,"y2":16}]],
  triangleAlert: [["path",{"d":"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"}],["path",{"d":"M12 9v4"}],["path",{"d":"M12 17h.01"}]],
  circleX: [["circle",{"cx":12,"cy":12,"r":10}],["path",{"d":"m15 9-6 6"}],["path",{"d":"m9 9 6 6"}]],
  info: [["circle",{"cx":12,"cy":12,"r":10}],["path",{"d":"M12 16v-4"}],["path",{"d":"M12 8h.01"}]],
  loader: [["path",{"d":"M21 12a9 9 0 1 1-6.219-8.56"}]],
  circle: [["circle",{"cx":12,"cy":12,"r":10}]],
  circleDot: [["circle",{"cx":12,"cy":12,"r":1}],["circle",{"cx":12,"cy":12,"r":10}]],
  clock: [["circle",{"cx":12,"cy":12,"r":10}],["path",{"d":"M12 6v6l4 2"}]],
  ban: [["circle",{"cx":12,"cy":12,"r":10}],["path",{"d":"M4.929 4.929 19.07 19.071"}]],
  play: [["path",{"d":"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"}]],
  pause: [["rect",{"x":14,"y":3,"width":5,"height":18,"rx":1}],["rect",{"x":5,"y":3,"width":5,"height":18,"rx":1}]],
  square: [["rect",{"width":18,"height":18,"x":3,"y":3,"rx":2}]],
  mic: [["path",{"d":"M12 19v3"}],["path",{"d":"M19 10v2a7 7 0 0 1-14 0v-2"}],["rect",{"x":9,"y":2,"width":6,"height":13,"rx":3}]],
  micOff: [["path",{"d":"M12 19v3"}],["path",{"d":"M15 9.34V5a3 3 0 0 0-5.68-1.33"}],["path",{"d":"M16.95 16.95A7 7 0 0 1 5 12v-2"}],["path",{"d":"M18.89 13.23A7 7 0 0 0 19 12v-2"}],["path",{"d":"m2 2 20 20"}],["path",{"d":"M9 9v3a3 3 0 0 0 5.12 2.12"}]],
  volume: [["path",{"d":"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"}],["path",{"d":"M16 9a5 5 0 0 1 0 6"}],["path",{"d":"M19.364 18.364a9 9 0 0 0 0-12.728"}]],
  send: [["path",{"d":"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"}],["path",{"d":"m21.854 2.147-10.94 10.939"}]],
  save: [["path",{"d":"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"}],["path",{"d":"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"}],["path",{"d":"M7 3v4a1 1 0 0 0 1 1h7"}]],
  undo: [["path",{"d":"M9 14 4 9l5-5"}],["path",{"d":"M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11"}]],
  rotateCcw: [["path",{"d":"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}],["path",{"d":"M3 3v5h5"}]],
  wrench: [["path",{"d":"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z"}]],
  plug: [["path",{"d":"M12 22v-5"}],["path",{"d":"M15 8V2"}],["path",{"d":"M17 8a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1z"}],["path",{"d":"M9 8V2"}]],
  plugZap: [["path",{"d":"M6.3 20.3a2.4 2.4 0 0 0 3.4 0L12 18l-6-6-2.3 2.3a2.4 2.4 0 0 0 0 3.4Z"}],["path",{"d":"m2 22 3-3"}],["path",{"d":"M7.5 13.5 10 11"}],["path",{"d":"M10.5 16.5 13 14"}],["path",{"d":"m18 3-4 4h6l-4 4"}]],
  wifiOff: [["path",{"d":"M12 20h.01"}],["path",{"d":"M8.5 16.429a5 5 0 0 1 7 0"}],["path",{"d":"M5 12.859a10 10 0 0 1 5.17-2.69"}],["path",{"d":"M19 12.859a10 10 0 0 0-2.007-1.523"}],["path",{"d":"M2 8.82a15 15 0 0 1 4.177-2.643"}],["path",{"d":"M22 8.82a15 15 0 0 0-11.288-3.764"}],["path",{"d":"m2 2 20 20"}]],
  server: [["rect",{"width":20,"height":8,"x":2,"y":2,"rx":2,"ry":2}],["rect",{"width":20,"height":8,"x":2,"y":14,"rx":2,"ry":2}],["line",{"x1":6,"x2":6.01,"y1":6,"y2":6}],["line",{"x1":6,"x2":6.01,"y1":18,"y2":18}]],
  cloud: [["path",{"d":"M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9"}]],
  key: [["path",{"d":"m2 21 9.6-9.6"}],["path",{"d":"m7.5 15.5 2.3 2.3a1 1 0 0 1 0 1.4l-2.1 2.1a1 1 0 0 1-1.4 0L4 19"}],["circle",{"cx":15.5,"cy":7.5,"r":5.5}]],
  lock: [["rect",{"width":18,"height":11,"x":3,"y":11,"rx":2,"ry":2}],["path",{"d":"M7 11V7a5 5 0 0 1 10 0v4"}]],
  user: [["path",{"d":"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"}],["circle",{"cx":12,"cy":7,"r":4}]],
  users: [["path",{"d":"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"}],["path",{"d":"M16 3.128a4 4 0 0 1 0 7.744"}],["path",{"d":"M22 21v-2a4 4 0 0 0-3-3.87"}],["circle",{"cx":9,"cy":7,"r":4}]],
  calendar: [["path",{"d":"M8 2v3"}],["path",{"d":"M16 2v3"}],["rect",{"x":3,"y":3,"width":18,"height":18,"rx":2}],["path",{"d":"M3 9h18"}]],
  chart: [["path",{"d":"M3 3v16a2 2 0 0 0 2 2h16"}],["path",{"d":"M18 17V9"}],["path",{"d":"M13 17V5"}],["path",{"d":"M8 17v-3"}]],
  trendingUp: [["path",{"d":"M16 7h6v6"}],["path",{"d":"m22 7-8.5 8.5-5-5L2 17"}]],
  scanSearch: [["path",{"d":"M3 7V5a2 2 0 0 1 2-2h2"}],["path",{"d":"M17 3h2a2 2 0 0 1 2 2v2"}],["path",{"d":"M21 17v2a2 2 0 0 1-2 2h-2"}],["path",{"d":"M7 21H5a2 2 0 0 1-2-2v-2"}],["circle",{"cx":12,"cy":12,"r":3}],["path",{"d":"m16 16-1.9-1.9"}]],
  message: [["path",{"d":"M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"}]],
  zap: [["path",{"d":"M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z"}]],
  star: [["path",{"d":"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"}]],
  bookmark: [["path",{"d":"M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z"}]],
  pin: [["path",{"d":"M12 17v5"}],["path",{"d":"M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"}]],
  frame: [["path",{"d":"M7 3H5a2 2 0 0 0-2 2v2"}],["path",{"d":"M17 3h2a2 2 0 0 1 2 2v2"}],["path",{"d":"M21 17v2a2 2 0 0 1-2 2h-2"}],["path",{"d":"M7 21H5a2 2 0 0 1-2-2v-2"}]],
}

/** The Lucide file each key was vendored from, kept for reference. */
const ICON_SOURCE = {
  chevronLeft: "chevron-left",
  chevronRight: "chevron-right",
  chevronDown: "chevron-down",
  chevronUp: "chevron-up",
  chevronsUpDown: "chevrons-up-down",
  arrowLeft: "arrow-left",
  arrowUpRight: "arrow-up-right",
  arrowDownUp: "arrow-down-up",
  close: "x",
  plus: "plus",
  minus: "minus",
  more: "ellipsis",
  search: "search",
  filter: "filter",
  refresh: "refresh-cw",
  settings: "settings",
  sliders: "sliders-horizontal",
  grid: "layout-grid",
  list: "list",
  listTree: "list-tree",
  panelLeft: "panel-left",
  maximize: "maximize-2",
  minimize: "minimize-2",
  grip: "grip-vertical",
  move: "move",
  fileText: "file-text",
  file: "file",
  fileSpreadsheet: "file-spreadsheet",
  presentation: "presentation",
  fileCode: "file-code",
  fileSearch: "file-search",
  archive: "archive",
  folder: "folder",
  folderPlus: "folder-plus",
  folderOpen: "folder-open",
  image: "image",
  film: "film",
  music: "music",
  upload: "upload",
  download: "download",
  trash: "trash-2",
  edit: "pencil",
  eye: "eye",
  copy: "copy",
  external: "external-link",
  link: "link",
  globe: "globe",
  book: "book-open",
  library: "library",
  database: "database",
  network: "network",
  waypoints: "waypoints",
  gitBranch: "git-branch",
  gitFork: "git-fork",
  share: "share-2",
  lightbulb: "lightbulb",
  sparkles: "sparkles",
  brain: "brain",
  layers: "layers",
  boxes: "boxes",
  tag: "tag",
  tags: "tags",
  hash: "hash",
  quote: "quote",
  textQuote: "text-quote",
  radar: "radar",
  activity: "activity",
  check: "check",
  circleCheck: "circle-check",
  circleAlert: "circle-alert",
  triangleAlert: "triangle-alert",
  circleX: "circle-x",
  info: "info",
  loader: "loader-circle",
  circle: "circle",
  circleDot: "circle-dot",
  clock: "clock",
  ban: "ban",
  play: "play",
  pause: "pause",
  square: "square",
  mic: "mic",
  micOff: "mic-off",
  volume: "volume-2",
  send: "send",
  save: "save",
  undo: "undo-2",
  rotateCcw: "rotate-ccw",
  wrench: "wrench",
  plug: "plug",
  plugZap: "plug-zap",
  wifiOff: "wifi-off",
  server: "server",
  cloud: "cloud",
  key: "key",
  lock: "lock",
  user: "user",
  users: "users",
  calendar: "calendar",
  chart: "bar-chart-3",
  trendingUp: "trending-up",
  scanSearch: "scan-search",
  message: "message-square",
  zap: "zap",
  star: "star",
  bookmark: "bookmark",
  pin: "pin",
  frame: "frame",
}

/** The box an icon is drawn in when the caller names no size. */
const ICON_SIZE = 16

/**
 * The four sizes an icon is allowed to be.
 *
 * An icon that is 15 pixels tall next to one that is 16 does not look like a
 * mistake — it looks like the panel cannot make up its mind, and the eye reads
 * the pair as two different weights. So the sizes are named rather than
 * measured: a small icon rides on a label, the medium one is the size of a
 * button's glyph, the large one heads a panel, and the extra-large one is
 * only ever an empty state.
 */
const ICON_SIZES = { xs: 12, sm: 14, md: 16, lg: 20, xl: 24 }

/**
 * The pen an icon is drawn with. Lucide's own default is 2 px, which is right
 * at 24 px and heavy at 16 px; 1.75 keeps a small icon airy without thinning
 * it into a hairline.
 */
const ICON_PEN = 1.75

/**
 * The pixel box of an icon, from either a name or a number.
 *
 * A named size is the way the panel should ask for an icon; a number is still
 * accepted, because a caller that measures something else — a glyph in a
 * table cell of its own — has a reason of its own.
 * @param {string|number} size - the name of a size, or its pixel box.
 * @returns {number} the box in pixels.
 */
function iconSize(size) {
  if (typeof size === 'number')
    return size
  if (typeof size === 'string' && typeof ICON_SIZES[size] === 'number')
    return ICON_SIZES[size]
  return ICON_SIZE
}

/**
 * One glyph of the icon set.
 * @param {object} props - `name` picks the glyph, `size` its box (a name such
 * as `md` or a pixel count), `strokeWidth` its pen, `className` the caller's
 * own class.
 * @returns {object} the React element of the glyph, or null for a name the set
 * does not have.
 */
function Icon(props) {
  const name = props?.name ?? ''
  const parts = ICON_DATA[name]
  if (parts === undefined)
    return null
  const size = iconSize(props?.size)
  const pen = typeof props?.strokeWidth === 'number' ? props.strokeWidth : ICON_PEN
  const className = props?.className === undefined ? 'cwkb-icon' : `cwkb-icon ${props.className}`
  return h('svg', {
    className,
    viewBox: '0 0 24 24',
    width: size,
    height: size,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: pen,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
    focusable: 'false',
  }, parts.map(([tag, attrs], index) => h(tag, { key: index, ...attrs })))
}

/**
 * The glyph that stands for a kind of file. The shapes do the telling: a
 * spreadsheet, a deck, a picture, a sound and a film each have their own, and
 * everything that is prose shares one, because a list of forty documents should
 * not be forty different drawings.
 * @param {string} fileType - the extension the service reports.
 * @returns {string} the name of the glyph.
 */
function fileGlyph(fileType) {
  const type = fileExtension(fileType)
  const kind = fileKind(type)
  if (kind === 'sheet')
    return 'fileSpreadsheet'
  if (kind === 'slides')
    return 'presentation'
  if (kind === 'image')
    return 'image'
  if (kind === 'audio')
    return 'music'
  if (kind === 'video')
    return 'film'
  if (['json', 'xml', 'yaml', 'yml', 'html', 'htm', 'css', 'js', 'ts', 'py', 'sh'].includes(type))
    return 'fileCode'
  if (['zip', 'tar', 'gz', 'rar', '7z'].includes(type))
    return 'archive'
  return 'fileText'
}

/**
 * The glyph of one document, in the colour of the text it sits beside.
 * @param {object} props - `fileType` is the extension the service reports,
 * `size` the box in pixels.
 * @returns {object} the React element of the glyph.
 */
function FileTypeIcon(props) {
  return h(Icon, {
    name: fileGlyph(props?.fileType),
    size: typeof props?.size === 'number' ? props.size : ICON_SIZE,
    className: props?.className === undefined ? 'cwkb-file-icon' : `cwkb-file-icon ${props.className}`,
  })
}

/**
 * The type tile of one document: a tinted square carrying the extension.
 *
 * A list of documents is scanned by shape and colour before it is read, and a
 * neutral glyph cannot do that — forty identical page icons say nothing about
 * which of the forty is the spreadsheet. The tile names the type in the
 * extension itself, so it stays readable when the colour is not.
 * @param {object} props - `fileType` is the extension the service reports,
 * `large` asks for the variant that spells the extension out in full.
 * @returns {object} the React element of the tile.
 */
function TypeTile(props) {
  const type = fileExtension(props?.fileType)
  const label = type === '' ? fileBadge(props?.fileType) : (type.length > 4 ? type.slice(0, 4) : type)
  return h('span', {
    className: props?.large === true ? 'cwkb-type-tile cwkb-type-tile-lg' : 'cwkb-type-tile',
    'data-family': fileFamily(props?.fileType),
    title: type === '' ? label : `.${type}`,
    'aria-hidden': 'true',
  }, label)
}
