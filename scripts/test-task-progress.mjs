#!/usr/bin/env node
/**
 * The loop that follows an asynchronous task.
 *
 * The panel follows four background operations of the service: a deletion, a
 * reparse, a move between knowledge bases and a copy of a knowledge base.
 * The loop has three ways out and no fourth: the task succeeded, the task
 * failed, or the deadline passed. This script pins those three ways out, the
 * retry of a read that fails, and the two record readers a task without a
 * progress record leaves to the documents themselves.
 *
 * The fragment is written for the bundle, where every fragment of
 * src/client shares one scope, so it is evaluated the way the build
 * concatenates it: inside one factory, with the names the earlier fragments
 * would have defined stubbed out. The loop reads a clock and waits, so the
 * test moves both by hand instead of waiting for a real deadline.
 *
 * Usage: node scripts/test-task-progress.mjs
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const source = readFileSync(join(root, 'src', 'client', '16-task-progress.js'), 'utf8')

/** A virtual clock the test moves when the loop waits. */
let clockNow = 0
const waits = []
const RealDate = Date
globalThis.Date = class extends RealDate {
  static now() { return clockNow }
  constructor(...args) { super(...args) }
}
const realSetTimeout = globalThis.setTimeout
globalThis.setTimeout = (resolve) => {
  waits.push(1)
  clockNow += 1000
  Promise.resolve().then(resolve)
  return 0
}

/** Evaluate the fragment the way the build does: one shared scope. */
function loadFragment(bridgeRead) {
  const factory = new Function(
    'h',
    'useState',
    'useRef',
    'bridgeRead',
    `${source}
    return { followTask, readTaskDocuments, isReparsed, taskStateFromServerRecord }`,
  )
  // The card renders only when a task is on it, so `h` never runs here.
  return factory(
    () => null,
    () => ({ current: 0 }),
    () => ({ current: 0 }),
    bridgeRead ?? (async () => ({})),
  )
}

const { followTask, isReparsed, taskStateFromServerRecord } = loadFragment()

/** Run one case of the loop and say what the loop did. */
async function runCase(name, options) {
  const reads = []
  const state = await followTask({
    ...options,
    intervalMs: options.intervalMs ?? 1000,
    timeoutMs: options.timeoutMs ?? 10_000,
    read: async (...args) => {
      reads.push(1)
      return options.readValue(...args)
    },
  })
  console.log(`${name} → ${reads.length} reads, outcome: ${state?.status ?? 'threw'}`)
  return { reads, state }
}

// A task that reaches its final state ends the loop at once.
const done = await runCase('a successful task', {
  readValue: async () => ({ status: 'completed', progress: 100 }),
  isFinal: record => record.status === 'completed',
})
if (done.state?.status !== 'completed' || done.reads.length !== 1) {
  throw new Error('a task that ends ends the loop at once')
}

// A failed task ends the loop as well: the failure is a state, not an error.
const failed = await runCase('a failed task', {
  readValue: async () => ({ status: 'failed', error: '服务端原文' }),
  isFinal: record => record.status === 'failed',
})
if (failed.state?.error !== '服务端原文') {
  throw new Error('the failure of the task must reach the caller as it was sent')
}

// A read that fails is tried again: three failures in a row are the end.
let attempts = 0
const flaky = await runCase('a read that fails twice', {
  readValue: async () => {
    attempts += 1
    if (attempts < 3)
      throw new Error('服务端忙')
    return { status: 'completed' }
  },
  isFinal: record => record.status === 'completed',
})
if (attempts !== 3 || flaky.state?.status !== 'completed') {
  throw new Error('two failed reads must be tolerated and the third must work')
}

let boom
try {
  await runCase('a read that fails three times', {
    readValue: async () => {
      throw new Error('服务端原文：任务不存在')
    },
    isFinal: () => false,
  })
}
catch (error) {
  boom = error
}
console.log('a read that fails three times →', boom?.message)
if (boom?.message !== '服务端原文：任务不存在') {
  throw new Error('the error of the service must reach the caller word for word')
}

// The deadline ends the loop even when the task never says it is over.
let deadline
try {
  await runCase('a task that never ends', {
    readValue: async () => ({ status: 'processing' }),
    isFinal: () => false,
    timeoutMs: 3000,
    timeoutMessage: '等待超时',
  })
}
catch (error) {
  deadline = error
}
console.log('a task that never ends →', deadline?.message)
if (deadline?.message !== '等待超时') {
  throw new Error('the deadline must end the loop with its own message')
}

// The waits the loop asked for between the reads.
console.log(`waits between reads → ${waits.length}`)
if (waits.length === 0) {
  throw new Error('the loop must wait between two reads instead of asking in a row')
}

// A task without a progress record leaves its record to the documents: the
// pages are read until every document of the task has been seen.
const documents = [
  { id: 'd1', parse_status: 'completed' },
  { id: 'd2', parse_status: 'completed' },
  { id: 'd3', parse_status: 'completed' },
]
const seen = []
const documentsFragment = loadFragment(async (endpoint, body) => {
  seen.push(body.page)
  return { documents: documents.slice((body.page - 1) * 3, body.page * 3), total: 3 }
})
const found = await documentsFragment.readTaskDocuments('kb-1', ['d1', 'd2', 'd3'])
console.log(`readTaskDocuments → ${found.size} of 3 documents, ${seen.length} reads`)
if (found.size !== 3 || seen.length !== 1) {
  throw new Error('one page that carries every document must be enough')
}

// A list spread over two pages reads both of them: the service caps a page
// at a hundred documents, so a page can hold only some of the wanted ones.
const filler = Array.from({ length: 98 }, (item, index) => ({ id: `filler-${index}` }))
const pagedSeen = []
const pagedFragment = loadFragment(async (endpoint, body) => {
  pagedSeen.push(body.page)
  if (body.page === 1)
    return { documents: [documents[0], documents[1], ...filler], total: 101 }
  return { documents: [documents[2], ...filler], total: 101 }
})
const paged = await pagedFragment.readTaskDocuments('kb-1', ['d1', 'd2', 'd3'])
console.log(`readTaskDocuments (paged) → ${paged.size} of 3 documents, pages ${pagedSeen.join('+')}`)
if (paged.size !== 3 || pagedSeen.join('+') !== '1+2') {
  throw new Error('the pages of the list must be read until every document is seen')
}

// A document the service never wrote again is not a reparse. The documents
// arrive from the host the way the host sends them: the camelCase names of
// the panel, with the timestamps the service wrote.
const startedAt = RealDate.parse('2026-12-05T09:00:00Z')
const cases = [
  [{ parseStatus: 'completed', updatedAt: '2026-12-05T10:00:00Z' }, true, 'parsed after the task was submitted'],
  [{ parseStatus: 'completed', updatedAt: '2026-12-04T10:00:00Z' }, false, 'parsed before the task was submitted'],
  [{ parseStatus: 'failed', updatedAt: '2026-12-05T10:00:00Z' }, true, 'a parse that failed after the task was submitted'],
  [{ parseStatus: 'processing', updatedAt: '2026-12-05T10:00:00Z' }, false, 'a parse that is still running'],
  [{ parseStatus: '', updatedAt: '2026-12-05T10:00:00Z' }, false, 'a document without a parse state'],
  [undefined, false, 'a document that is gone'],
]
for (const [document, expected, note] of cases) {
  const verdict = isReparsed(document, startedAt)
  console.log(`isReparsed (${note}) → ${verdict}`)
  if (verdict !== expected) {
    throw new Error(`${note}: expected ${expected}, got ${verdict}`)
  }
}

// The record of the service is the record of the card: the words of the
// service are kept as they were sent.
const record = taskStateFromServerRecord({
  status: 'failed',
  progress: 40,
  total: 10,
  processed: 4,
  failed: 2,
  message: '两个文档移动失败',
  error: '目标知识库已删除',
})
console.log('taskStateFromServerRecord (failed) →', JSON.stringify(record))
if (record.status !== 'failed' || record.percent !== 40 || record.processed !== 4 || record.total !== 10) {
  throw new Error('the counters of the service must reach the card unchanged')
}
if (record.message !== '两个文档移动失败' || record.error !== '目标知识库已删除') {
  throw new Error('the message and the error of the service must reach the card as they were sent')
}

const running = taskStateFromServerRecord({ status: 'processing', total: 10, processed: 4 })
if (running.status !== 'running' || running.percent !== 40) {
  throw new Error('a record without a percentage must take its share from the counters')
}

globalThis.Date = RealDate
globalThis.setTimeout = realSetTimeout
console.log('all task progress cases passed')
