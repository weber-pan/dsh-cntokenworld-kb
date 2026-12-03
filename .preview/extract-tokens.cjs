/**
 * Split the host's design-platform stylesheet into the four layers the preview
 * needs, and write them to .preview/cache/.
 *
 * Run it with Electron's node, which is the only runtime that can read inside
 * the app.asar archive:
 *
 *   ELECTRON_RUN_AS_NODE=1 "$DSH_NODE_EXECUTABLE" .preview/extract-tokens.cjs
 *
 * The host declares its tokens on `body`, never on the root element, and
 * overrides them on `body[data-ds-dark-theme]`. That is the reason the
 * plugin's own token block has to live on `body` too, so the preview has to
 * reproduce the same layering or it would not be measuring the real thing.
 */

const fs = require('fs')
const path = require('path')

const ASAR = '/Applications/DeepSeek Harness.app/Contents/Resources/app.asar'
const SOURCE = path.join(
  ASAR,
  'dsh/node_modules/@deepseek-ai/dsh-client-ui-theme/src/styles/design-platform.css',
)
const CACHE = path.join(__dirname, 'cache')

const css = fs.readFileSync(SOURCE, 'utf8')

/**
 * Split a stylesheet into its top-level rules. Comments are dropped, and a
 * rule is anything up to the matching closing brace, so nested at-rules and
 * media queries stay in one piece.
 * @param {string} text - the stylesheet.
 * @returns {Array<{selector: string, body: string}>} the rules, in order.
 */
function rules(text) {
  const out = []
  let depth = 0
  let start = 0
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (char === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2)
      if (end < 0)
        break
      if (depth === 0)
        start = end + 2
      i = end + 1
      continue
    }
    if (char === '{') {
      if (depth === 0)
        out.push({ selector: text.slice(start, i).trim().replace(/\s+/g, ' '), body: '' })
      depth += 1
      continue
    }
    if (char === '}') {
      depth -= 1
      if (depth === 0) {
        out[out.length - 1].body = text.slice(text.lastIndexOf('{', i) + 1, i)
        start = i + 1
      }
      continue
    }
  }
  return out.filter(rule => rule.selector !== '')
}

const all = rules(css)
const dark = selector => /\[data-ds-dark-theme\]/.test(selector)

/**
 * Two sheets, in source order. The dark one is layered on top of the light one
 * exactly as the host does it, because a token the dark theme does not
 * override still has to resolve.
 */
const layers = {
  'dsw-light.css': all.filter(rule => !dark(rule.selector)),
  'dsw-dark.css': all.filter(rule => dark(rule.selector)),
}

fs.mkdirSync(CACHE, { recursive: true })
for (const [name, list] of Object.entries(layers)) {
  const text = list.map(rule => `${rule.selector}{${rule.body}}`).join('\n')
  fs.writeFileSync(path.join(CACHE, name), text)
  const count = (text.match(/--dsw-[a-z0-9-]+\s*:/g) ?? []).length
  console.log(`${name.padEnd(22)} rules=${String(list.length).padStart(2)}  tokens=${String(count).padStart(3)}  bytes=${text.length}`)
}

const names = new Set()
for (const rule of all) {
  for (const match of rule.body.matchAll(/(--dsw-[a-z0-9-]+)\s*:/g))
    names.add(match[1])
}
fs.writeFileSync(path.join(CACHE, 'dsw-token-names.txt'), [...names].sort().join('\n'))
console.log(`dsw-token-names.txt     names=${names.size}`)
console.log(`total rules in source   ${all.length}`)
for (const rule of all.slice(0, 12))
  console.log(`  selector: ${rule.selector.slice(0, 90)}`)
