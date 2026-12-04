/**
 * The conversation scope the composer picker stores.
 *
 * The picker used to offer "all / single / multi" buttons, and choosing
 * "multi" without ticking a box stored an empty selection. The tools read that
 * as "no scope chosen" and searched every knowledge base, so a conversation
 * the user believed was narrowed answered from everything. These checks pin
 * the corrected meaning: a selection that names nothing reads nothing.
 */
import assert from 'node:assert/strict'
import { clearSessionScope, getSessionScope, normalizeScope, setSessionScope } from '../dist/scope.js'
import { createTools } from '../dist/tools.js'

const checks = []
const check = (name, run) => checks.push({ name, run })

const CONFIG = {
  toolPrefix: 'kb',
  knowledgeBaseIds: [],
  agentId: undefined,
  maxResults: 5,
  maxChunkChars: 2000,
  requestTimeoutMs: 1000,
  chatTimeoutMs: 1000,
  tools: { listKnowledgeBases: true, search: true, readDocument: true, ask: true },
}

const VISIBLE = ['kb-a', 'kb-b', 'kb-c']

/** A client that records what the tools asked it to search. */
function fakeClient() {
  const seen = { searches: [], asks: [], chunks: [], listed: 0 }
  return {
    seen,
    async listKnowledgeBases() {
      seen.listed += 1
      return VISIBLE.map(id => ({ id, name: id, description: '' }))
    },
    async search(request) {
      seen.searches.push(request)
      return []
    },
    async findDocuments() {
      return []
    },
    async listChunks(request) {
      seen.chunks.push(request)
      return { chunks: [], page: 1, pageSize: request.pageSize, total: 0 }
    },
    async getDocument() {
      return {}
    },
    async createSession() {
      return 'service-session'
    },
    async ask(request) {
      seen.asks.push(request)
      return { answer: 'ok', sessionId: 'service-session', toolCalls: [], references: [] }
    },
  }
}

const toolOf = (tools, suffix) => tools.find(tool => tool.name === `kb_${suffix}`)
const exec = sessionId => ({ signal: new AbortController().signal, agent: { id: sessionId } })

check('an unknown mode is a wide scope', () => {
  assert.deepEqual(normalizeScope({ mode: 'sideways' }), { mode: 'all', knowledgeBaseIds: [] })
  assert.deepEqual(normalizeScope(undefined), { mode: 'all', knowledgeBaseIds: [] })
})

check('a selection that names nothing reads nothing', () => {
  assert.deepEqual(normalizeScope({ mode: 'multi', knowledgeBaseIds: [] }), { mode: 'off', knowledgeBaseIds: [] })
  assert.deepEqual(normalizeScope({ mode: 'single', knowledgeBaseIds: [] }), { mode: 'off', knowledgeBaseIds: [] })
  assert.deepEqual(normalizeScope({ mode: 'multi', knowledgeBaseIds: ['  ', ''] }), { mode: 'off', knowledgeBaseIds: [] })
})

check('an explicit off keeps its ids empty', () => {
  assert.deepEqual(normalizeScope({ mode: 'off', knowledgeBaseIds: ['kb-a'] }), { mode: 'off', knowledgeBaseIds: [] })
})

check('a selection is de-duplicated and trimmed', () => {
  assert.deepEqual(
    normalizeScope({ mode: 'multi', knowledgeBaseIds: [' kb-a ', 'kb-a', 'kb-b'] }),
    { mode: 'multi', knowledgeBaseIds: ['kb-a', 'kb-b'] },
  )
  assert.deepEqual(
    normalizeScope({ mode: 'single', knowledgeBaseIds: ['kb-a', 'kb-b'] }),
    { mode: 'single', knowledgeBaseIds: ['kb-a'] },
  )
})

check('a conversation without a scope runs on the deployment range', async () => {
  const sessionId = 'session-default'
  clearSessionScope(sessionId)
  const client = fakeClient()
  const tools = createTools(client, CONFIG)
  await toolOf(tools, 'search').execute({ query: 'anything' }, exec(sessionId))
  assert.deepEqual(client.seen.searches.at(-1).knowledgeBaseIds, VISIBLE)
})

check('a narrowed conversation searches only its selection', async () => {
  const sessionId = 'session-narrow'
  setSessionScope(sessionId, { mode: 'multi', knowledgeBaseIds: ['kb-b'] })
  const client = fakeClient()
  const tools = createTools(client, CONFIG)
  await toolOf(tools, 'search').execute({ query: 'anything' }, exec(sessionId))
  assert.deepEqual(client.seen.searches.at(-1).knowledgeBaseIds, ['kb-b'])
  // The model may pick inside the selection, never outside it.
  await toolOf(tools, 'search').execute({ query: 'anything', knowledge_base_ids: ['kb-a', 'kb-b'] }, exec(sessionId))
  assert.deepEqual(client.seen.searches.at(-1).knowledgeBaseIds, ['kb-b'])
})

check('an empty multi selection no longer searches everything', async () => {
  const sessionId = 'session-empty-multi'
  setSessionScope(sessionId, { mode: 'multi', knowledgeBaseIds: [] })
  assert.equal(getSessionScope(sessionId).mode, 'off')
  const client = fakeClient()
  const tools = createTools(client, CONFIG)
  await assert.rejects(
    () => toolOf(tools, 'search').execute({ query: 'anything' }, exec(sessionId)),
    /retrieval is switched off/,
  )
  assert.equal(client.seen.searches.length, 0)
})

check('retrieval off refuses search, ask and read_document', async () => {
  const sessionId = 'session-off'
  setSessionScope(sessionId, { mode: 'off' })
  const client = fakeClient()
  const tools = createTools(client, CONFIG)
  await assert.rejects(() => toolOf(tools, 'search').execute({ query: 'q' }, exec(sessionId)), /switched off/)
  await assert.rejects(() => toolOf(tools, 'ask').execute({ query: 'q' }, exec(sessionId)), /switched off/)
  await assert.rejects(
    () => toolOf(tools, 'read_document').execute({ knowledge_id: 'doc-1' }, exec(sessionId)),
    /switched off/,
  )
  assert.equal(client.seen.searches.length + client.seen.asks.length + client.seen.chunks.length, 0)
  // Listing names is not retrieval: the model may still report what exists.
  const listed = await toolOf(tools, 'list_knowledge_bases').execute({}, exec(sessionId))
  assert.equal(listed.count, VISIBLE.length)
})

check('a custom agent cannot escape a switched off scope', async () => {
  const sessionId = 'session-off-agent'
  setSessionScope(sessionId, { mode: 'off' })
  const client = fakeClient()
  const tools = createTools(client, { ...CONFIG, agentId: 'agent-1' })
  await assert.rejects(() => toolOf(tools, 'ask').execute({ query: 'q' }, exec(sessionId)), /switched off/)
  assert.equal(client.seen.asks.length, 0)
})

check('another conversation keeps its own scope', async () => {
  setSessionScope('session-one', { mode: 'multi', knowledgeBaseIds: ['kb-a'] })
  clearSessionScope('session-two')
  const client = fakeClient()
  const tools = createTools(client, CONFIG)
  await toolOf(tools, 'search').execute({ query: 'q' }, exec('session-two'))
  assert.deepEqual(client.seen.searches.at(-1).knowledgeBaseIds, VISIBLE)
  clearSessionScope('session-one')
  clearSessionScope('session-two')
})

let failed = 0
for (const { name, run } of checks) {
  try {
    await run()
    console.log(`ok - ${name}`)
  }
  catch (error) {
    failed += 1
    console.error(`not ok - ${name}`)
    console.error(error?.stack ?? error)
  }
}
console.log(failed === 0 ? 'the conversation scope passes every check' : `${failed} scope check(s) failed`)
process.exit(failed === 0 ? 0 : 1)
