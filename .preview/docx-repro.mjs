/**
 * Why the .docx preview never finishes inside the harness.
 *
 * Renders the sample document with the vendored docx-preview in jsdom and
 * reports every step it reaches, so a stall can be attributed to a missing
 * browser API rather than guessed at.
 *
 * Usage: node .preview/docx-repro.mjs
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dom = new JSDOM('<!doctype html><html><body><div id="body"></div><div id="styles"></div></body></html>', {
  url: 'http://127.0.0.1/',
  pretendToBeVisual: true,
  runScripts: 'outside-only',
})
const { window } = dom
for (const key of ['window', 'document', 'navigator', 'Blob', 'File', 'FileReader', 'DOMParser', 'XMLSerializer', 'Node', 'Element', 'HTMLElement', 'Range', 'NodeFilter', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'CSS'])
  Object.defineProperty(globalThis, key, { value: window[key], writable: true, configurable: true })

// jsdom's FileReader reads jsdom's Blob correctly, so it needs no replacement.
window.URL.createObjectURL = () => 'blob:repro'

// jsdom's FileReader is asynchronous on its own event loop; watch it so a stall
// can be attributed to the read rather than to the renderer.
const nativeRead = window.FileReader.prototype.readAsArrayBuffer
window.FileReader.prototype.readAsArrayBuffer = function readAsArrayBuffer(value) {
  console.log('readAsArrayBuffer:', Object.prototype.toString.call(value), 'size', value?.size)
  this.addEventListener('load', () => console.log('  -> load, bytes', this.result?.byteLength))
  this.addEventListener('error', () => console.log('  -> error', this.error?.message))
  return nativeRead.call(this, value)
}

const source = readFileSync(path.join(root, 'src/client/vendor/docx-preview.js'), 'utf8')
// The vendored file is a `const DOCX_PREVIEW_LIB = (function …)()` statement, so
// evaluating it yields undefined; asking for the binding afterwards does not work
// either, because a `const` lives in the eval's own scope. Append a read of the
// name so the completion value is the library itself.
const lib = window.eval(`${source}\n;DOCX_PREVIEW_LIB`)
const renderer = lib?.DOCX_PREVIEW
console.log('renderer:', typeof renderer?.renderAsync)
if (!renderer?.renderAsync)
  process.exit(1)

const bytes = readFileSync(path.join(root, '.preview/cache/sample.docx'))
const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
const body = window.document.getElementById('body')
const styles = window.document.getElementById('styles')

let settled = false
renderer.renderAsync(blob, body, styles, {
  inWrapper: true,
  breakPages: true,
  renderHeaders: true,
  renderFooters: true,
  renderFootnotes: true,
  renderEndnotes: true,
  renderChanges: false,
  useBase64URL: true,
}).then(
  () => { settled = true; console.log('rendered: body children =', body.children.length, 'wrapper =', !!body.querySelector('.docx-wrapper')) },
  (error) => { settled = true; console.log('rejected:', error?.stack ?? error) },
)

process.on('unhandledRejection', reason => console.log('unhandledRejection:', reason?.stack ?? reason))

setTimeout(() => {
  if (!settled) {
    console.log('STALLED after 4s')
    console.log('body children:', [...body.children].map(node => node.nodeName).join(', ') || '(none)')
    console.log('styles children:', [...styles.children].map(node => node.nodeName).join(', ') || '(none)')
  }
  process.exit(settled ? 0 : 2)
}, 4000)
