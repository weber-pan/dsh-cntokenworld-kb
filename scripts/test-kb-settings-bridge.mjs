#!/usr/bin/env node
/**
 * The bridge side of the knowledge base settings, checked.
 *
 * The panel hands the host a draft in the plugin's own names and nothing
 * else. What reaches the service is the host's business, and the one thing
 * that must not happen is a body that carries a setting the user did not
 * touch: the service merges a section field by field, so a stale value in a
 * field somebody else changed is a change that is silently undone.
 *
 * These cases drive the real routes over a stub client and look at the body
 * that would have gone to the service.
 */
import { strict as assert } from 'node:assert'

import { BRIDGE_PREFIX, makeBridgeRoutes } from '../dist/bridge.js'

/** The knowledge base the service holds. */
const base = {
    id: 'kb-1',
    name: '法律法规',
    type: 'document',
    embedding_model_id: 'bge-m3',
    summary_model_id: 'local-qa',
    chunking_config: { chunk_size: 512, chunk_overlap: 0, separators: ['\n\n'], strategy: 'auto' },
    indexing_strategy: { vector_enabled: true, keyword_enabled: true, wiki_enabled: false, graph_enabled: false },
    wiki_config: { auto_generate: true, extraction_granularity: 'standard' },
    question_generation_config: { model_id: '' },
    auto_tag_config: { model_id: '' },
    profile_config: { model_id: '' },
    storage_backend_id: 'backend-1',
    vector_store_id: 'store-1',
    vector_store_name: '生产向量库',
    vector_store_source: 'user',
    vector_store_engine_type: 'postgres',
    vector_store_status: 'active',
    capabilities: { vector: true, keyword: true, wiki: false, graph: false, faq: false },
}

/** Every request the stub client saw. */
const seen = []

/** A client that answers with the knowledge base above. */
const client = {
    async getKnowledgeBase() {
        return base
    },
    async patchKnowledgeBaseSettings(knowledgeBaseId, body) {
        seen.push({ knowledgeBaseId, body })
        return { ...base }
    },
    async listVectorStores() {
        return [{ id: 'store-1', name: '生产向量库', engineType: 'postgres', source: 'user', status: 'active', readonly: false }]
    },
    async listStorageBackends() {
        return [{ id: 'backend-1', name: '对象存储', provider: 'minio', source: 'user', status: 'active' }]
    },
}

const routes = makeBridgeRoutes(
    () => client,
    () => ({ admit: () => ({ peer: { id: 'test' } }) }),
)

/**
 * Call one bridge route the way the web server does.
 * @param {string} route - the route name.
 * @param {object} body - the request body.
 * @returns {Promise<object>} the value the route answered.
 */
async function call(route, body = {}) {
    const found = routes.find(entry => entry.path === `${BRIDGE_PREFIX}/${route}`)
    if (found === undefined)
        throw new Error(`route ${route} is not registered`)
    const payload = Buffer.from(JSON.stringify(body), 'utf8')
    const request = {
        method: 'POST',
        url: `${BRIDGE_PREFIX}/${route}`,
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

let failures = 0

/**
 * Run one case and report it.
 * @param {string} name - what the case checks.
 * @param {Function} run - the case.
 */
async function check(name, run) {
    try {
        await run()
        console.log(`  ok  ${name}`)
    }
    catch (error) {
        failures += 1
        console.error(`  FAIL ${name}`)
        console.error(`       ${error?.message ?? error}`)
    }
}

console.log('knowledge base settings bridge')

await check('the settings arrive in the plugin\'s own names', async () => {
    const value = await call('knowledge-base-settings', { knowledgeBaseId: 'kb-1' })
    assert.equal(value.base.draft.chunkSize, 512)
    assert.equal(value.base.draft.strategy, 'auto')
    assert.equal(value.base.draft.enableParentChild, false)
    assert.equal(value.base.draft.vectorEnabled, true)
    assert.equal(value.base.draft.wikiEnabled, false)
    assert.equal(value.base.draft.autoGenerate, true)
    assert.equal(value.base.draft.embeddingModelId, 'bge-m3')
    assert.equal(value.base.vectorStore.name, '生产向量库')
    assert.equal(value.base.vectorStore.engineType, 'postgres')
    assert.equal(value.base.storageBackend.id, 'backend-1')
})

await check('the service names never reach the browser', async () => {
    const value = await call('knowledge-base-settings', { knowledgeBaseId: 'kb-1' })
    const text = JSON.stringify(value)
    for (const name of ['chunking_config', 'indexing_strategy', 'wiki_config', 'embedding_model_id', 'storage_backend_id'])
        assert.equal(text.includes(name), false, `${name} leaked into the browser`)
})

await check('a draft that changed nothing sends nothing', async () => {
    seen.length = 0
    const value = await call('knowledge-base-settings', { knowledgeBaseId: 'kb-1' })
    await call('knowledge-base-settings-save', { knowledgeBaseId: 'kb-1', draft: value.base.draft })
    assert.deepEqual(seen, [])
})

await check('one changed field sends one field', async () => {
    seen.length = 0
    const value = await call('knowledge-base-settings', { knowledgeBaseId: 'kb-1' })
    const draft = { ...value.base.draft, chunkSize: 800 }
    await call('knowledge-base-settings-save', { knowledgeBaseId: 'kb-1', draft })
    assert.equal(seen.length, 1)
    assert.deepEqual(seen[0].body, { chunking_config: { chunk_size: 800 } })
})

await check('a section the user did not touch is not sent', async () => {
    seen.length = 0
    const value = await call('knowledge-base-settings', { knowledgeBaseId: 'kb-1' })
    const draft = { ...value.base.draft, wikiEnabled: true }
    await call('knowledge-base-settings-save', { knowledgeBaseId: 'kb-1', draft })
    assert.deepEqual(seen[0].body, { indexing_strategy: { wiki_enabled: true } })
})

await check('the vector store is never written', async () => {
    seen.length = 0
    const value = await call('knowledge-base-settings', { knowledgeBaseId: 'kb-1' })
    const draft = { ...value.base.draft, vectorStoreId: 'store-2' }
    await call('knowledge-base-settings-save', { knowledgeBaseId: 'kb-1', draft })
    assert.deepEqual(seen, [])
})

await check('the two lists of bindings are readable', async () => {
    const stores = await call('vector-stores', {})
    assert.equal(stores.vectorStores.length, 1)
    assert.equal(stores.vectorStores[0].engineType, 'postgres')
    const backends = await call('storage-backends', {})
    assert.equal(backends.storageBackends.length, 1)
    assert.equal(backends.storageBackends[0].provider, 'minio')
})

await new Promise(resolve => setTimeout(resolve, 0))

if (failures > 0) {
    console.error(`\n${failures} case(s) failed`)
    process.exit(1)
}
console.log('\nall cases passed')
