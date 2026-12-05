#!/usr/bin/env node
/**
 * The host routes of the four background operations.
 *
 * The browser asks the host; the host asks the service. This script stands a
 * fake WeKnora in front of the host: a fetch that answers the way the service
 * answers, with the fields the service sends (task_id, progress, message,
 * error), and the real client in between, so the whole path is checked —
 * what the service sends, what the client hands the host, and what the host
 * hands the panel.
 *
 * Usage: node scripts/test-task-routes.mjs
 */
import { makeBridgeRoutes, BRIDGE_PREFIX } from '../dist/bridge.js'
import { CntokenWorldClient } from '../dist/client.js'

/** The answers of the fake service, by the path the service is asked. */
const answers = {
  '/knowledge/batch-delete': { status: 200, body: { data: { task_id: 'task-delete', deleted_count: 2 } } },
  '/knowledge/batch-reparse': { status: 200, body: { data: { task_id: 'task-reparse', reparse_count: 3 } } },
  '/knowledge/move': {
    status: 200,
    body: {
      data: {
        task_id: 'task-move',
        source_kb_id: 'kb-1',
        target_kb_id: 'kb-2',
        knowledge_count: 4,
        mode: 'reparse',
        message: '',
      },
    },
  },
  '/knowledge/move/progress/task-move': {
    status: 200,
    body: { data: { status: 'processing', progress: 50, total: 4, processed: 2, failed: 0 } },
  },
  '/knowledge-bases/copy': { status: 200, body: { data: { task_id: 'task-copy', source_id: 'kb-1', target_id: 'kb-9' } } },
  '/knowledge-bases/copy/progress/task-copy': {
    status: 200,
    body: { data: { status: 'processing', progress: 25, total: 12, processed: 3, failed: 0 } },
  },
  '/knowledge-bases/kb-1/duplicate': {
    status: 200,
    body: { data: { knowledge_base: { id: 'kb-8', name: 'Copy of kb-1' }, target_id: 'kb-8' } },
  },
  // A task the service does not know is refused the way its error envelope
  // refuses it: 404 with the words of the service.
  '/knowledge/move/progress/task-ghost': { status: 404, body: { error: '服务端原文：任务不存在' } },
}

const calls = []
const realFetch = globalThis.fetch
globalThis.fetch = async (url) => {
  const target = String(url)
  calls.push(target)
  const path = Object.keys(answers).find(key => target.endsWith(key))
  if (path === undefined)
    return new Response(JSON.stringify({ message: 'not found' }), { status: 404 })
  const { status, body } = answers[path]
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

const client = new CntokenWorldClient({
  baseUrl: 'https://kb.example.com/api/v1',
  apiKey: 'test-key',
  requestTimeoutMs: 30_000,
})

const bridgeRoutes = makeBridgeRoutes(
  () => client,
  () => ({ admit: () => ({ peer: { id: 'test-peer' } }) }),
)

/** Call one route of a route list the way the web server does. */
async function callRoute(path, body) {
  const route = bridgeRoutes.find(entry => entry.path === path)
  if (route === undefined)
    throw new Error(`route ${path} is not registered`)
  const request = {
    method: 'POST',
    url: path,
    headers: { host: '127.0.0.1:55134', origin: 'http://127.0.0.1:55134', 'content-type': 'application/json' },
    socket: { remoteAddress: '127.0.0.1', localAddress: '127.0.0.1' },
    async *[Symbol.asyncIterator]() {
      yield Buffer.from(JSON.stringify(body ?? {}), 'utf8')
    },
  }
  const response = {
    status: 0,
    body: undefined,
    writeHead(status) { this.status = status },
    end(body) { this.body = body },
  }
  await route.handler(request, response)
  return { status: response.status, body: response.body === undefined ? undefined : JSON.parse(response.body) }
}

// Every operation answers with the task it runs in the background.
const deleted = await callRoute(`${BRIDGE_PREFIX}/documents-batch-delete`, {
  knowledgeBaseId: 'kb-1',
  knowledgeIds: ['d1', 'd2'],
})
console.log('documents-batch-delete →', JSON.stringify(deleted.body))
if (deleted.body?.value?.taskId !== 'task-delete' || deleted.body?.value?.deletedCount !== 2) {
  throw new Error('the deletion must answer with its task and the number of documents')
}

const reparsed = await callRoute(`${BRIDGE_PREFIX}/documents-batch-reparse`, {
  knowledgeBaseId: 'kb-1',
  knowledgeIds: ['d1', 'd2', 'd3'],
})
console.log('documents-batch-reparse →', JSON.stringify(reparsed.body))
if (reparsed.body?.value?.taskId !== 'task-reparse' || reparsed.body?.value?.reparseCount !== 3) {
  throw new Error('the reparse must answer with its task and the number of documents')
}

const moved = await callRoute(`${BRIDGE_PREFIX}/documents-move-to-base`, {
  knowledgeBaseId: 'kb-1',
  sourceKnowledgeBaseId: 'kb-1',
  targetKnowledgeBaseId: 'kb-2',
  knowledgeIds: ['d1', 'd2'],
})
console.log('documents-move-to-base →', JSON.stringify(moved.body))
if (moved.body?.value?.taskId !== 'task-move' || moved.body?.value?.knowledgeCount !== 4) {
  throw new Error('the move must answer with its task and the number of documents')
}

const copied = await callRoute(`${BRIDGE_PREFIX}/knowledge-base-copy`, { sourceKnowledgeBaseId: 'kb-1' })
console.log('knowledge-base-copy →', JSON.stringify(copied.body))
if (copied.body?.value?.taskId !== 'task-copy' || copied.body?.value?.targetId !== 'kb-9') {
  throw new Error('the copy must answer with its task')
}

// The copy that keeps the settings is the one that ran before: it answers
// with the new base, not with a task, and the route keeps that shape.
const duplicated = await callRoute(`${BRIDGE_PREFIX}/knowledge-base-duplicate`, { knowledgeBaseId: 'kb-1' })
console.log('knowledge-base-duplicate →', JSON.stringify(duplicated.body))
if (duplicated.body?.value?.base?.id !== 'kb-8') {
  throw new Error('the duplicate must answer with the new base as it did before')
}

// The progress of both records lives in its own route.
const moveProgress = await callRoute(`${BRIDGE_PREFIX}/documents-move-progress`, { taskId: 'task-move' })
console.log('documents-move-progress →', JSON.stringify(moveProgress.body))
if (moveProgress.body?.value?.progress?.processed !== 2 || moveProgress.body?.value?.progress?.total !== 4) {
  throw new Error('the progress of the move must reach the panel with its counters')
}

const copyProgress = await callRoute(`${BRIDGE_PREFIX}/knowledge-base-copy-progress`, { taskId: 'task-copy' })
console.log('knowledge-base-copy-progress →', JSON.stringify(copyProgress.body))
if (copyProgress.body?.value?.progress?.progress !== 25) {
  throw new Error('the progress of the copy must reach the panel as the service sent it')
}

// A read of a task the service does not know is refused with the words of
// the service, not with a made-up one.
const unknown = await callRoute(`${BRIDGE_PREFIX}/documents-move-progress`, { taskId: 'task-ghost' })
console.log('documents-move-progress (unknown) →', JSON.stringify(unknown.body))
if (unknown.body?.ok !== false || !String(unknown.body?.error).includes('服务端原文：任务不存在')) {
  throw new Error('the failure of the service must reach the panel word for word')
}

// The task ids the panel follows came from the service through these routes.
const taskIds = [
  deleted.body?.value?.taskId,
  reparsed.body?.value?.taskId,
  moved.body?.value?.taskId,
  copied.body?.value?.taskId,
]
console.log(`task ids the panel follows → ${taskIds.join(', ')}`)
if (taskIds.some(id => typeof id !== 'string' || id === '')) {
  throw new Error('every operation must hand the panel a task id')
}

globalThis.fetch = realFetch
console.log('all task routes passed')
