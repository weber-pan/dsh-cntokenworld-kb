/**
 * The chunk routes of the host bridge, driven the way the browser drives them.
 *
 * The service is the other half of the contract: a chunk is written with the
 * revision it was read at, a rollback restores a revision, and the questions
 * of a chunk travel as `question_id` and `question`. This script stands a
 * stub service in front of the bridge, calls every chunk route and checks
 * that the request on the wire is the one the service understands, and that
 * the answer the browser gets is the one the panel reads.
 *
 * Usage: node scripts/test-chunks.mjs
 */
import { makeBridgeRoutes } from '../dist/bridge.js';
import { CntokenWorldClient } from '../dist/client.js';

/** The calls the stub service received, so the test can read the wire. */
const seen = [];

/** The chunk the stub service keeps. */
let stored = {
    id: 'chunk-1',
    knowledge_id: 'doc-1',
    knowledge_base_id: 'kb-1',
    chunk_index: 3,
    chunk_type: 'text',
    content: '原文第一段',
    content_revision: 2,
    is_enabled: true,
    index_status: 'ready',
    start_at: 10,
    end_at: 60,
    metadata: {
        generated_questions: [
            { id: 'q-1', question: '第一段讲了什么', content_revision: 2 },
        ],
        generated_questions_revision: 2,
    },
};

/** The revisions the stub service keeps. */
let revisions = [
    { id: 'rev-2', chunk_id: 'chunk-1', revision: 1, content: '原文第一段（旧）', is_enabled: true, editor_id: 'someone', edit_source: 'manual', edited_at: '2026-12-01T10:00:00Z' },
];

/**
 * The stub service: it answers the chunk routes the way the real service
 * does, and records what it was asked.
 * @param {string} url - the requested URL.
 * @param {object} init - the request options.
 * @returns {Promise<Response>} the answer.
 */
async function stub(url, init) {
    const parsed = new URL(String(url));
    const method = init?.method ?? 'GET';
    const body = init?.body === undefined ? undefined : JSON.parse(init.body);
    seen.push({ method, path: parsed.pathname, search: parsed.search, body });
    const answer = (payload, status = 200) => new Response(JSON.stringify(payload), { status, headers: { 'content-type': 'application/json' } });
    const path = parsed.pathname.replace(/^\/api\/v\d+/, '');
    if (path === '/chunks/doc-1' && method === 'GET') {
        return answer({
            success: true,
            data: [stored],
            total: 1,
            page: Number(parsed.searchParams.get('page') ?? '1'),
            page_size: Number(parsed.searchParams.get('page_size') ?? '10'),
        });
    }
    if (path === '/chunks/by-id/chunk-1' && method === 'GET')
        return answer({ success: true, data: stored });
    if (path === '/chunks/doc-1/chunk-1' && method === 'PUT') {
        if (body?.expected_revision !== stored.content_revision)
            return answer({ error: 'Chunk was modified by another user; refresh and retry' }, 409);
        stored = {
            ...stored,
            content: body?.content ?? stored.content,
            is_enabled: body?.is_enabled ?? stored.is_enabled,
            content_revision: stored.content_revision + 1,
        };
        return answer({ success: true, data: stored });
    }
    if (path === '/chunks/doc-1/chunk-1' && method === 'DELETE')
        return answer({ success: true, message: 'Chunk deleted' });
    if (path === '/chunks/doc-1/chunk-1/revisions' && method === 'GET')
        return answer({ success: true, data: revisions });
    if (path === '/chunks/doc-1/chunk-1/revert' && method === 'POST') {
        const target = revisions.find(item => item.revision === body?.revision);
        if (target === undefined)
            return answer({ error: 'revision not found' }, 400);
        stored = { ...stored, content: target.content, content_revision: stored.content_revision + 1 };
        return answer({ success: true, data: stored });
    }
    if (path === '/chunks/by-id/chunk-1/questions' && method === 'PUT') {
        const questions = stored.metadata.generated_questions.slice();
        let written;
        if (body?.question_id === '') {
            written = { id: 'q-2', question: body?.question ?? '', content_revision: stored.content_revision };
            questions.push(written);
        }
        else {
            const found = questions.find(item => item.id === body?.question_id);
            if (found === undefined)
                return answer({ error: 'question not found' }, 400);
            found.question = body?.question ?? found.question;
            written = found;
        }
        stored = { ...stored, metadata: { ...stored.metadata, generated_questions: questions } };
        return answer({ success: true, data: written });
    }
    if (path === '/chunks/by-id/chunk-1/questions' && method === 'DELETE') {
        const questions = stored.metadata.generated_questions.filter(item => item.id !== body?.question_id);
        stored = { ...stored, metadata: { ...stored.metadata, generated_questions: questions } };
        return answer({ success: true, message: 'Generated question deleted' });
    }
    if (path === '/chunks/by-id/chunk-1/questions/regenerate' && method === 'POST') {
        const questions = [{ id: 'q-3', question: '重新生成的问题', content_revision: stored.content_revision }];
        stored = { ...stored, metadata: { ...stored.metadata, generated_questions: questions } };
        return answer({ success: true, data: questions });
    }
    return answer({ error: `no stub for ${method} ${path}` }, 404);
}

globalThis.fetch = stub;

const client = new CntokenWorldClient({
    baseUrl: 'https://kb.example.com/api/v1',
    apiKey: 'test-key',
    requestTimeoutMs: 30_000,
});

const routes = makeBridgeRoutes(() => client, () => ({ admit: () => ({ peer: { id: 'test-peer' } }) }));

/** A request like the web server hands to a route handler. */
function makeRequest(body) {
    const payload = Buffer.from(JSON.stringify(body ?? {}), 'utf8');
    return {
        method: 'POST',
        url: '/api/dsh-cntokenworld-kb/chunks',
        headers: { host: '127.0.0.1:55134', origin: 'http://127.0.0.1:55134', 'content-type': 'application/json' },
        socket: { remoteAddress: '127.0.0.1', localAddress: '127.0.0.1' },
        async *[Symbol.asyncIterator]() {
            yield payload;
        },
    };
}

/** A response like the web server hands to a route handler. */
function makeResponse() {
    return {
        status: 0,
        body: undefined,
        writeHead(status) { this.status = status; },
        end(body) { this.body = body; },
    };
}

/**
 * Call one bridge route the way the browser does.
 * @param {string} name - the route name, without the prefix.
 * @param {object} body - the request payload.
 * @returns {Promise<object>} the answer the browser would get.
 */
async function call(name, body) {
    const path = `/api/dsh-cntokenworld-kb/${name}`;
    const route = routes.find(entry => entry.path === path);
    if (route === undefined)
        throw new Error(`route ${path} is not registered`);
    const request = makeRequest(body);
    request.url = path;
    const response = makeResponse();
    await route.handler(request, response);
    return { status: response.status, body: response.body === undefined ? undefined : JSON.parse(response.body) };
}

/** The last call the stub service received. */
function last() {
    return seen[seen.length - 1];
}

// The list of the chunks of a document. The panel asks for every kind, and
// the kinds travel as repeated parameters, not as one comma-separated value.
const list = await call('chunks', { knowledgeId: 'doc-1', page: 1, pageSize: 50, chunkTypes: ['text', 'image_ocr'] });
console.log('chunks →', JSON.stringify(list.body));
if (list.body?.ok !== true)
    throw new Error('the chunk list must be answered');
if (list.body.value.chunks.length !== 1)
    throw new Error('the chunk list must carry the chunks');
if (last().search.includes('chunk_type=text%2Cimage_ocr'))
    throw new Error('the chunk kinds must travel as repeated parameters');
if (!last().search.includes('chunk_type=text') || !last().search.includes('chunk_type=image_ocr'))
    throw new Error('every requested kind must be named');
const chunk = list.body.value.chunks[0];
if (chunk.revision !== 2 || chunk.isEnabled !== true || chunk.index !== 3)
    throw new Error('the chunk must carry its revision, its state and its place');
if (chunk.questions.length !== 1 || chunk.questions[0].question !== '第一段讲了什么')
    throw new Error('the generated questions must travel with the chunk');

// One chunk in full: the editor reads it before it writes.
const detail = await call('chunk-detail', { chunkId: 'chunk-1' });
console.log('chunk-detail →', JSON.stringify(detail.body));
if (detail.body?.value?.chunk?.content !== '原文第一段')
    throw new Error('the chunk detail must carry the whole body');
if (last().method !== 'GET' || !last().path.endsWith('/chunks/by-id/chunk-1'))
    throw new Error('the chunk detail must be read by its own id');

// A write carries the revision it was read at.
const update = await call('chunk-update', {
    knowledgeId: 'doc-1',
    chunkId: 'chunk-1',
    content: '改过的第一段',
    isEnabled: false,
    expectedRevision: 2,
});
console.log('chunk-update →', JSON.stringify(update.body));
if (update.body?.ok !== true)
    throw new Error('the chunk update must be answered');
if (last().method !== 'PUT' || !last().path.endsWith('/chunks/doc-1/chunk-1'))
    throw new Error('the chunk must be written through its document');
if (last().body.expected_revision !== 2)
    throw new Error('the write must carry the revision it was read at');
if (last().body.content !== '改过的第一段' || last().body.is_enabled !== false)
    throw new Error('the body and the state must travel under the names the service uses');
if (update.body.value.chunk.revision !== 3)
    throw new Error('the new revision must travel back');

// A stale write is refused, and the refusal keeps its status.
const stale = await call('chunk-update', {
    knowledgeId: 'doc-1',
    chunkId: 'chunk-1',
    content: '再改一次',
    expectedRevision: 2,
});
console.log('chunk-update (stale) →', JSON.stringify(stale.body));
if (stale.body?.ok !== false || stale.body?.status !== 409)
    throw new Error('a stale write must be refused with the status the service gave');

// The history of a chunk.
const history = await call('chunk-revisions', { knowledgeId: 'doc-1', chunkId: 'chunk-1' });
console.log('chunk-revisions →', JSON.stringify(history.body));
if (history.body?.value?.revisions.length !== 1)
    throw new Error('the revisions must travel to the panel');
if (!last().path.endsWith('/chunks/doc-1/chunk-1/revisions'))
    throw new Error('the revisions must be read through the chunk');

// A rollback restores a revision and is itself a new one.
const revert = await call('chunk-revert', { knowledgeId: 'doc-1', chunkId: 'chunk-1', revision: 1, expectedRevision: 3 });
console.log('chunk-revert →', JSON.stringify(revert.body));
if (revert.body?.value?.chunk?.content !== '原文第一段（旧）')
    throw new Error('the rollback must restore the chosen revision');
if (last().method !== 'POST' || last().body.revision !== 1)
    throw new Error('the rollback must name the revision it restores');

// The questions of a chunk: a new one, a changed one and a removed one.
const added = await call('chunk-question-save', { chunkId: 'chunk-1', question: '新写的问题' });
console.log('chunk-question-save (new) →', JSON.stringify(added.body));
if (added.body?.ok !== true)
    throw new Error('a new question must be accepted');
if (last().method !== 'PUT' || !last().path.endsWith('/chunks/by-id/chunk-1/questions'))
    throw new Error('the questions must be written through the chunk');
if (last().body.question_id !== '' || last().body.question !== '新写的问题')
    throw new Error('a new question travels without an id');

const changed = await call('chunk-question-save', { chunkId: 'chunk-1', questionId: 'q-1', question: '改过的问题' });
console.log('chunk-question-save (changed) →', JSON.stringify(changed.body));
if (last().body.question_id !== 'q-1')
    throw new Error('a changed question must carry its id');

const removed = await call('chunk-question-delete', { chunkId: 'chunk-1', questionId: 'q-1' });
console.log('chunk-question-delete →', JSON.stringify(removed.body));
if (removed.body?.ok !== true)
    throw new Error('the question must be removed');
if (last().method !== 'DELETE' || last().body.question_id !== 'q-1')
    throw new Error('the removed question must be named in the body');

const regenerated = await call('chunk-questions-regenerate', { chunkId: 'chunk-1' });
console.log('chunk-questions-regenerate →', JSON.stringify(regenerated.body));
if (regenerated.body?.value?.questions.length !== 1)
    throw new Error('the questions the service wrote must travel to the panel');
if (last().method !== 'POST' || !last().path.endsWith('/chunks/by-id/chunk-1/questions/regenerate'))
    throw new Error('the questions must be written through the chunk');

// The last one: the chunk itself goes.
const deleted = await call('chunk-delete', { knowledgeId: 'doc-1', chunkId: 'chunk-1' });
console.log('chunk-delete →', JSON.stringify(deleted.body));
if (deleted.body?.ok !== true || deleted.body?.value?.deleted !== true)
    throw new Error('the chunk must be deleted');
if (last().method !== 'DELETE' || !last().path.endsWith('/chunks/doc-1/chunk-1'))
    throw new Error('the chunk must be deleted through its document');

console.log('the chunk routes pass every check');
