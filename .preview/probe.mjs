/**
 * Read the computed styles of a rendered page back out of a real browser.
 *
 * The preview writes the page it screenshotted next to the PNG, so a layout
 * question can be answered with numbers instead of squinting at pixels.
 *
 *   node .preview/probe.mjs grid-light                 the default selectors
 *   node .preview/probe.mjs grid-light .cwkb-kb-badge  one selector
 */

import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const WIDTH = 1180
const HEIGHT = 760
const EDGE = '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'

const DEFAULT = [
  '.cwkb-panel',
  '.cwkb-panel-header',
  '.cwkb-panel-title',
  '.cwkb-panel-search',
  '.cwkb-kb-toolbar',
  '.cwkb-kb-grid',
  '.cwkb-kb-card',
  '.cwkb-kb-card-open',
  '.cwkb-kb-icon-tile',
  '.cwkb-kb-name',
  '.cwkb-kb-desc',
  '.cwkb-kb-meta',
  '.cwkb-kb-count',
  '.cwkb-kb-badge',
  '.cwkb-kb-warn',
  '.cwkb-panel-footer',
  '.cwkb-foot-value',
]

const [name = 'grid-light', ...rest] = process.argv.slice(2)
const selectors = rest.length > 0 ? rest : DEFAULT
const source = path.join(here, 'out', `${name}.html`)
const html = readFileSync(source, 'utf8')

const probe = `
<script>
window.addEventListener('load', function () {
  const rows = [];
  const paint = (el) => {
    const c = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return 'rect=' + [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)].join(',')
      + ' color=' + c.color + ' bg=' + c.backgroundColor
      + ' border=' + c.borderTopWidth + ' ' + c.borderTopColor
      + ' radius=' + c.borderTopLeftRadius
      + ' font=' + c.fontSize + '/' + c.lineHeight + ' ' + c.fontWeight
      + ' opacity=' + c.opacity + ' visibility=' + c.visibility
      + ' text="' + (el.textContent || '').trim().slice(0, 28) + '"';
  };
  for (const selector of ${JSON.stringify(selectors)}) {
    const nodes = document.querySelectorAll(selector);
    if (nodes.length === 0) { rows.push(selector + ': ABSENT'); continue; }
    rows.push(selector + ' (' + nodes.length + '): ' + paint(nodes[0]));
  }
  const panel = document.querySelector('.cwkb-panel');
  if (panel) {
    const c = getComputedStyle(panel);
    const names = ${JSON.stringify(['--cwkb-surface', '--cwkb-line', '--cwkb-hairline', '--cwkb-inset', '--cwkb-accent', '--cwkb-text', '--cwkb-text-2', '--cwkb-text-3', '--cwkb-hover', '--cwkb-r-card', '--cwkb-fs-ui', '--cwkb-fs-meta'])};
    rows.push('--- tokens on .cwkb-panel ---');
    for (const token of names) rows.push(token + ' = ' + c.getPropertyValue(token).trim());
  }
  const pre = document.createElement('pre');
  pre.id = 'probe';
  pre.textContent = rows.join('\\n');
  document.body.appendChild(pre);
})();
</script>
`

const target = path.join(here, 'out', `${name}.probe.html`)
writeFileSync(target, html.replace('</body>', `${probe}</body>`))

// The same viewport the screenshot uses: the panel has breakpoints, so a
// different window would measure a different layout.
const dom = execFileSync(EDGE, [
  '--headless',
  '--disable-gpu',
  '--virtual-time-budget=2000',
  `--window-size=${WIDTH},${HEIGHT}`,
  '--dump-dom',
  `file://${target}`,
], {
  encoding: 'utf8',
  maxBuffer: 64 * 1024 * 1024,
  // The browser is noisy about crash reporting and display links; none of it is
  // about the page, and it would bury the answer.
  stdio: ['ignore', 'pipe', 'ignore'],
})
const match = dom.match(/<pre id="probe">([\s\S]*?)<\/pre>/)
if (!match) {
  console.log('the probe produced no output')
  process.exit(1)
}
console.log(match[1]
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"')
  .replace(/&amp;/g, '&'))
