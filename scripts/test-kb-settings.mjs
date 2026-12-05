#!/usr/bin/env node
/**
 * The knowledge base settings contract, checked.
 *
 * The settings panel writes to the service in sections, and the service merges
 * every section field by field: a body that carries one field leaves the
 * others of that section as they were. The one thing that would break the
 * panel is a body that carries more than it should, because an untouched
 * setting that is written with a stale value is a setting the user never
 * changed and lost anyway.
 *
 * These cases pin that down: an untouched draft writes nothing, a draft that
 * changes one field writes that field and nothing else, and the sections the
 * user did not touch do not appear in the body at all.
 */
import { strict as assert } from 'node:assert'

import {
    buildKbSettingsPatch,
    changedKbSettingKeys,
    readKbSettingsDraft,
} from '../dist/kb-settings.js'

/** One knowledge base as the service returns it, with every section filled. */
const base = {
    id: 'kb-1',
    name: '法律法规',
    type: 'document',
    embedding_model_id: 'builtin-embedding-bge-m3-vllm',
    summary_model_id: '2284aa96-f2a5-4ef3-b5e6-cb6e6c5f0fd4',
    chunking_config: {
        chunk_size: 512,
        chunk_overlap: 0,
        separators: ['\n\n', '\n', '。'],
        enable_parent_child: true,
        parent_chunk_size: 4096,
        child_chunk_size: 384,
        strategy: 'auto',
        parser_engine_rules: [{ file_types: ['pdf'], engine: 'markitdown' }],
    },
    indexing_strategy: {
        vector_enabled: true,
        keyword_enabled: true,
        wiki_enabled: false,
        graph_enabled: false,
    },
    wiki_config: {
        auto_generate: true,
        synthesis_model_id: 'wiki-model',
        extraction_granularity: 'standard',
    },
    question_generation_config: { model_id: 'question-model' },
    auto_tag_config: { model_id: '' },
    profile_config: { model_id: '' },
    storage_backend_id: 'backend-1',
    vector_store_id: 'store-1',
}

/** A draft that changes nothing. */
const untouched = readKbSettingsDraft(base)

/** A draft that changes one thing. */
const changed = { ...untouched, chunkSize: 800 }

let failures = 0

/**
 * Run one case and report it.
 * @param {string} name - what the case checks.
 * @param {Function} run - the case.
 */
function check(name, run) {
    try {
        run()
        console.log(`  ok  ${name}`)
    }
    catch (error) {
        failures += 1
        console.error(`  FAIL ${name}`)
        console.error(`       ${error?.message ?? error}`)
    }
}

console.log('knowledge base settings contract')

check('an untouched draft writes nothing', () => {
    const body = buildKbSettingsPatch(untouched, untouched)
    assert.deepEqual(body, {})
    assert.deepEqual(changedKbSettingKeys(untouched, untouched), [])
})

check('one changed field writes one field', () => {
    const body = buildKbSettingsPatch(changed, untouched)
    assert.deepEqual(body, { chunking_config: { chunk_size: 800 } })
    assert.deepEqual(changedKbSettingKeys(changed, untouched), ['chunkSize'])
})

check('the other fields of the same section are left out', () => {
    const body = buildKbSettingsPatch(changed, untouched)
    assert.equal(body.chunking_config.separators, undefined)
    assert.equal(body.chunking_config.chunk_overlap, undefined)
    assert.equal(body.chunking_config.strategy, undefined)
    assert.equal(body.chunking_config.enable_parent_child, undefined)
})

check('a section the user did not touch is not in the body', () => {
    const body = buildKbSettingsPatch(changed, untouched)
    assert.equal(body.indexing_strategy, undefined)
    assert.equal(body.wiki_config, undefined)
    assert.equal(body.question_generation_config, undefined)
    assert.equal(body.auto_tag_config, undefined)
    assert.equal(body.profile_config, undefined)
    assert.equal(body.embedding_model_id, undefined)
    assert.equal(body.summary_model_id, undefined)
    assert.equal(body.storage_backend_id, undefined)
})

check('a section is written with the names the service uses', () => {
    const body = buildKbSettingsPatch({ ...untouched, vectorEnabled: false }, untouched)
    assert.deepEqual(body, { indexing_strategy: { vector_enabled: false } })
})

check('the models of the pipeline sections carry their own names', () => {
    const body = buildKbSettingsPatch({ ...untouched, questionModelId: 'q2' }, untouched)
    assert.deepEqual(body, { question_generation_config: { model_id: 'q2' } })
    const wiki = buildKbSettingsPatch({ ...untouched, wikiSynthesisModelId: 'w2' }, untouched)
    assert.deepEqual(wiki, { wiki_config: { synthesis_model_id: 'w2' } })
})

check('two groups that share one section are written together', () => {
    const body = buildKbSettingsPatch({
        ...untouched,
        autoGenerate: false,
        wikiSynthesisModelId: 'w2',
    }, untouched)
    assert.deepEqual(body, { wiki_config: { auto_generate: false, synthesis_model_id: 'w2' } })
})

check('the parent and child size are left alone while the split is off', () => {
    const body = buildKbSettingsPatch({
        ...untouched,
        enableParentChild: false,
        parentChunkSize: 8192,
    }, untouched)
    assert.deepEqual(body, { chunking_config: { enable_parent_child: false } })
})

check('the parent and child size are written once the split is on', () => {
    const body = buildKbSettingsPatch({
        ...untouched,
        enableParentChild: true,
        parentChunkSize: 8192,
    }, untouched)
    assert.deepEqual(body, { chunking_config: { parent_chunk_size: 8192 } })
})

check('the vector store is never written', () => {
    const body = buildKbSettingsPatch({ ...untouched, vectorStoreId: 'store-2' }, untouched)
    assert.deepEqual(body, {})
})

check('the storage backend is written under its own name', () => {
    const body = buildKbSettingsPatch({ ...untouched, storageBackendId: 'backend-2' }, untouched)
    assert.deepEqual(body, { storage_backend_id: 'backend-2' })
})

check('a knowledge base with nothing bound reads as unbound', () => {
    const bare = { ...base, storage_backend_id: undefined, vector_store_id: undefined }
    const draft = readKbSettingsDraft(bare)
    assert.equal(draft.storageBackendId, '')
    assert.equal(draft.vectorStoreId, '')
    assert.deepEqual(buildKbSettingsPatch(draft, draft), {})
})

check('the first binding of a storage backend is written', () => {
    const bare = readKbSettingsDraft({ ...base, storage_backend_id: undefined })
    const body = buildKbSettingsPatch({ ...bare, storageBackendId: 'backend-1' }, bare)
    assert.deepEqual(body, { storage_backend_id: 'backend-1' })
    assert.deepEqual(changedKbSettingKeys({ ...bare, storageBackendId: 'backend-1' }, bare),
        ['storageBackendId'])
})

check('an unbound vector store stays unbound in the body', () => {
    const bare = readKbSettingsDraft({ ...base, vector_store_id: undefined })
    assert.deepEqual(buildKbSettingsPatch({ ...bare, vectorStoreId: 'store-1' }, bare), {})
})

check('the separators are written as a list', () => {
    const body = buildKbSettingsPatch({ ...untouched, separators: ['\n\n'] }, untouched)
    assert.deepEqual(body, { chunking_config: { separators: ['\n\n'] } })
})

check('a list rebuilt with the same items is not a change', () => {
    const body = buildKbSettingsPatch({ ...untouched, separators: ['\n\n', '\n', '。'] }, untouched)
    assert.deepEqual(body, {})
})

check('the parser rules keep their own shape', () => {
    const body = buildKbSettingsPatch({
        ...untouched,
        parserEngineRules: [{ fileTypes: ['pdf'], engine: 'anydoc', xlsxFirstRowAsHeader: null }],
    }, untouched)
    assert.deepEqual(body, {
        chunking_config: {
            parser_engine_rules: [{ file_types: ['pdf'], engine: 'anydoc' }],
        },
    })
})

check('an absent wiki auto generation reads as on', () => {
    const draft = readKbSettingsDraft({ ...base, wiki_config: { synthesis_model_id: 'wiki-model' } })
    assert.equal(draft.autoGenerate, true)
    assert.equal(buildKbSettingsPatch(draft, draft).wiki_config, undefined)
})

check('an absent granularity reads as the standard one', () => {
    const draft = readKbSettingsDraft({ ...base, wiki_config: { auto_generate: true } })
    assert.equal(draft.extractionGranularity, '')
    assert.deepEqual(buildKbSettingsPatch(draft, draft), {})
})

if (failures > 0) {
    console.error(`\n${failures} case(s) failed`)
    process.exit(1)
}
console.log('\nall cases passed')
