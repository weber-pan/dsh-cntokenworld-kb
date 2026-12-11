/**
 * Capture what the real service answers, so the panel can be looked at with
 * real knowledge bases, real documents and real file names.
 *
 * The preview harness answers the bridge from fixtures, which is fine for
 * states that are hard to stage — an empty library, a failed request — but a
 * fixture is written by hand and therefore only shows what the author
 * imagined. This script asks the live service instead and writes the answers
 * to `live-fixtures.json`, which the harness can then load.
 *
 *   node .preview/capture-live.mjs
 *
 * The service is read only: nothing is created, changed or deleted.
 */

import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { CntokenWorldClient } from '../dist/client.js'
import { BRIDGE_PREFIX, makeBridgeRoutes } from '../dist/bridge.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')

const baseUrl = process.env.KB_URL
const apiKey = process.env.KB_KEY ?? ''

if (!baseUrl)
  throw new Error('set KB_URL to the address of the knowledge base service')

if (apiKey === '')
  throw new Error('set KB_KEY to the API key of the knowledge base service')

const client = new CntokenWorldClient({ baseUrl, apiKey, requestTimeoutMs: 30_000 })
const routes = makeBridgeRoutes(
  () => client,
  () => ({ admit: () => ({ peer: { id: 'capture' } }) }),
)

/**
 * Call one bridge route the way the web server does.
 * @param {string} route - the route name.
 * @param {object} body - the request body.
 * @returns {Promise<object>} the value the route answered.
 */
async function call(route, body = {}) {
  const path = `${BRIDGE_PREFIX}/${route}`
  const found = routes.find(entry => entry.path === path)
  if (found === undefined)
    throw new Error(`route ${path} is not registered`)
  const payload = Buffer.from(JSON.stringify(body ?? {}), 'utf8')
  const request = {
    method: 'POST',
    url: path,
    headers: { host: '127.0.0.1:55134', origin: 'http://127.0.0.1:55134', 'content-type': 'application/json' },
    socket: { remoteAddress: '127.0.0.1', localAddress: '127.0.0.1' },
    async *[Symbol.asyncIterator]() {
      yield payload
    },
  }
  const response = {
    status: 0,
    body: undefined,
    writeHead(status) { this.status = status },
    end(body) { this.body = body },
  }
  await found.handler(request, response)
  const parsed = response.body === undefined ? undefined : JSON.parse(response.body)
  if (response.status >= 400 || parsed?.ok === false)
    throw new Error(`${route} → ${JSON.stringify(parsed)}`)
  return parsed?.value
}

const capture = { capturedAt: new Date().toISOString(), baseUrl }

const bases = (await call('knowledge-bases')).knowledgeBases ?? []
capture.knowledgeBases = bases
console.log('knowledge bases:', bases.map(base => `${base.name} (${base.knowledgeCount} documents)`).join(', '))

capture.account = await call('account')
capture.models = await call('models')
capture.sessionScope = await call('session-scope', { sessionId: 'capture' })

capture.documents = {}
capture.documentsById = {}
capture.tags = {}
capture.folders = {}
capture.gallery = {}
capture.hits = []

for (const base of bases) {
  const knowledgeBaseId = base.id
  capture.documents[knowledgeBaseId] = await call('documents', { knowledgeBaseId, page: 1, pageSize: 100 })
  capture.tags[knowledgeBaseId] = await call('tags', { knowledgeBaseId })
  capture.folders[knowledgeBaseId] = await call('folders', { knowledgeBaseId })
  try {
    capture.gallery[knowledgeBaseId] = await call('gallery', { knowledgeBaseId, page: 1, pageSize: 60 })
  }
  catch (error) {
    capture.gallery[knowledgeBaseId] = { images: [], total: 0 }
  }

  for (const document of capture.documents[knowledgeBaseId].documents ?? []) {
    try {
      capture.documentsById[document.id] = await call('document', { knowledgeId: document.id })
    }
    catch (error) {
      console.log('  document', document.id, '→', error.message)
    }
  }

  // The first keyword that finds something, so the search tab has real hits.
  for (const query of ['安全', '生产', '法', '责任', '处罚']) {
    const found = await call('hybrid-search', { knowledgeBaseId, query, topK: 8 })
    if ((found.hits ?? []).length > 0) {
      capture.hits = found.hits
      capture.hitQuery = query
      console.log(`  search "${query}" → ${found.hits.length} hits`)
      break
    }
  }
}

const target = path.join(here, 'live-fixtures.json')
writeFileSync(target, `${JSON.stringify(capture, null, 2)}\n`)
console.log('written', target, `(${(await import('node:fs')).statSync(target).size} bytes)`)
