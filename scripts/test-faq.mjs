/**
 * The FAQ contract of the plugin, checked against the service's own shapes.
 *
 * Three things are pinned here:
 *
 *   - the file format: the CSV the service writes and the JSON it exports
 *     must both read back into the entries the import endpoint accepts;
 *   - the client's calls: every FAQ endpoint must be reached with the
 *     method, the path and the body the service expects;
 *   - the bridge: the panel's names must arrive at the service under the
 *     service's names, and a selection larger than the service's limit
 *     must be split rather than refused.
 *
 * Usage: node scripts/test-faq.mjs
 */
import assert from 'node:assert/strict';
import http from 'node:http';
import { parseFaqImport, parseCsvRows } from '../dist/faq.js';
import { CntokenWorldClient } from '../dist/client.js';
import { BRIDGE_PREFIX, makeBridgeRoutes } from '../dist/bridge.js';

const checks = [];
const check = (name, run) => checks.push({ name, run });

/* ------------------------------------------------------------------ *
 * The file format
 * ------------------------------------------------------------------ */

check('the CSV of the service reads back into entries', () => {
    // The headings and the value shapes are the ones the service writes.
    const csv = [
        '分类(必填),问题(必填),相似问题(选填-多个用##分隔),反例问题(选填-多个用##分隔),机器人回答(必填-多个用##分隔),是否全部回复(选填-默认FALSE),是否停用(选填-默认FALSE),是否禁止被推荐(选填-默认False 可被推荐)',
        '售后,退货要多久,退货要多久##退款多久,,3 个工作日##5 个工作日,TRUE,FALSE,FALSE',
        '物流,寄件怎么查,查快递##物流查询,查退货,官网查,FALSE,FALSE,TRUE',
    ].join('\n');
    const parsed = parseFaqImport(Buffer.from(csv, 'utf8'), 'faq_export.csv');
    assert.equal(parsed.format, 'csv');
    assert.equal(parsed.entries.length, 2);
    assert.equal(parsed.problems.length, 0);
    const [first, second] = parsed.entries;
    assert.equal(first.standard_question, '退货要多久');
    assert.deepEqual(first.similar_questions, ['退货要多久', '退款多久']);
    assert.deepEqual(first.negative_questions, []);
    assert.deepEqual(first.answers, ['3 个工作日', '5 个工作日']);
    assert.equal(first.answer_strategy, 'all');
    assert.equal(first.is_enabled, true);
    assert.equal(first.is_recommended, true);
    assert.equal(first.tag_name, '售后');
    // "是否停用" and "是否禁止被推荐" are written inverted on purpose.
    assert.equal(second.is_enabled, true);
    assert.equal(second.is_recommended, false);
    assert.equal(second.answer_strategy, 'random');
});

check('a quoted cell keeps its comma and its newline', () => {
    const rows = parseCsvRows('a,"one, two","line\nbreak"\n');
    assert.deepEqual(rows[0], ['a', 'one, two', 'line\nbreak']);
    assert.equal(rows.length, 1);
});

check('the JSON of the export reads back into entries', () => {
    const json = JSON.stringify([
        {
            id: 7,
            tag_name: '售后',
            standard_question: '退货要多久',
            similar_questions: ['退款多久'],
            negative_questions: [],
            answers: ['3 个工作日'],
            answer_strategy: 'all',
            is_enabled: true,
            is_recommended: false,
        },
    ]);
    const parsed = parseFaqImport(Buffer.from(json, 'utf8'), 'faq_export.json');
    assert.equal(parsed.format, 'json');
    assert.equal(parsed.entries.length, 1);
    assert.equal(parsed.entries[0].standard_question, '退货要多久');
    assert.equal(parsed.entries[0].tag_name, '售后');
    assert.deepEqual(parsed.entries[0].answers, ['3 个工作日']);
});

check('the panel\'s own names are read as well', () => {
    const json = JSON.stringify([
        { standardQuestion: '退货要多久', similarQuestions: ['退款多久'], answers: ['3 个工作日'], isEnabled: true, isRecommended: true },
    ]);
    const parsed = parseFaqImport(Buffer.from(json, 'utf8'), 'entries.json');
    assert.equal(parsed.entries.length, 1);
    assert.equal(parsed.entries[0].standard_question, '退货要多久');
    assert.deepEqual(parsed.entries[0].similar_questions, ['退款多久']);
    assert.equal(parsed.entries[0].is_recommended, true);
});

check('a row without a question is reported, not dropped in silence', () => {
    const csv = '分类(必填),问题(必填),机器人回答(必填-多个用##分隔)\n售后,,3 个工作日\n';
    const parsed = parseFaqImport(Buffer.from(csv, 'utf8'), 'faq_export.csv');
    assert.equal(parsed.entries.length, 0);
    assert.equal(parsed.problems.length, 1);
    assert.match(parsed.problems[0], /row 1/);
});

/* ------------------------------------------------------------------ *
 * The client's calls
 * ------------------------------------------------------------------ */

/** The service, faked: it records what reached it and answers like the real one. */
function fakeService() {
    const seen = [];
    const server = http.createServer((request, response) => {
        const chunks = [];
        request.on('data', chunk => chunks.push(chunk));
        request.on('end', () => {
            const raw = Buffer.concat(chunks).toString('utf8');
            seen.push({
                method: request.method,
                path: request.url,
                body: raw === '' ? undefined : JSON.parse(raw),
                headers: request.headers,
            });
            const url = new URL(request.url, 'http://127.0.0.1');
            const send = payload => {
                response.writeHead(200, { 'content-type': 'application/json' });
                response.end(JSON.stringify(payload));
            };
            if (url.pathname.endsWith('/faq/entries/export')) {
                response.writeHead(200, { 'content-type': 'application/json', 'content-disposition': 'attachment; filename=faq_export.json' });
                response.end('[]');
                return;
            }
            if (url.pathname.endsWith('/faq/entries') && request.method === 'POST') {
                send({ success: true, data: { task_id: 'task-1' } });
                return;
            }
            if (url.pathname.includes('/faq/import/progress/')) {
                send({
                    success: true,
                    data: {
                        task_id: 'task-1',
                        status: 'completed',
                        progress: 100,
                        total: 2,
                        processed: 2,
                        success_count: 1,
                        failed_count: 1,
                        failed_entries: [{ index: 1, reason: '重复问题', standard_question: '退货要多久' }],
                        success_entries: [{ index: 0, seq_id: 11, standard_question: '寄件怎么查' }],
                    },
                });
                return;
            }
            if (url.pathname.endsWith('/faq/search')) {
                send({ success: true, data: [{ id: 3, standard_question: '退货要多久', answers: ['3 个工作日'], score: 0.82, matched_question: '退款多久' }] });
                return;
            }
            if (url.pathname.endsWith('/faq/entries') && request.method === 'GET') {
                send({ success: true, data: { total: 1, page: 1, page_size: 20, data: [{ id: 3, standard_question: '退货要多久', tag_id: 5, tag_name: '售后', is_enabled: true, answers: ['3 个工作日'] }] } });
                return;
            }
            if (url.pathname.endsWith('/faq/entries') && request.method === 'DELETE') {
                send({ success: true });
                return;
            }
            if (url.pathname.endsWith('/faq/entry') || url.pathname.endsWith('/similar-questions')) {
                send({ success: true, data: { id: 3, standard_question: '退货要多久', answers: ['3 个工作日'] } });
                return;
            }
            if (url.pathname.endsWith('/faq/entries/3')) {
                send({ success: true, data: { id: 3, standard_question: '退货要多久', answers: ['3 个工作日'] } });
                return;
            }
            if (url.pathname.endsWith('/knowledge-bases')) {
                send({ success: true, data: { id: 'kb-2', name: '问答库', type: 'faq' } });
                return;
            }
            send({ success: true, data: {} });
        });
    });
    return { server, seen };
}

const service = fakeService();
await new Promise(resolve => service.server.listen(0, '127.0.0.1', resolve));
const port = service.server.address().port;
const client = new CntokenWorldClient({
    baseUrl: `http://127.0.0.1:${port}/api/v1`,
    apiKey: 'test-key',
    requestTimeoutMs: 5000,
});

check('the entry list is read from the FAQ endpoint', async () => {
    const result = await client.listFaqEntries({ knowledgeBaseId: 'kb-1', page: 1, pageSize: 20, keyword: '退货' });
    const call = service.seen.at(-1);
    assert.equal(call.method, 'GET');
    assert.equal(call.path, '/api/v1/knowledge-bases/kb-1/faq/entries?page=1&page_size=20&keyword=%E9%80%80%E8%B4%A7');
    assert.equal(result.total, 1);
    assert.equal(result.entries[0].standardQuestion, '退货要多久');
    assert.equal(result.entries[0].tagId, 5);
    assert.equal(result.entries[0].tagName, '售后');
});

check('the filters travel under the names the service reads', async () => {
    await client.listFaqEntries({ knowledgeBaseId: 'kb-1', page: 2, pageSize: 50, searchField: 'answers', sortOrder: 'asc', isEnabled: false, tagIds: ['tag-1', 'tag-2'] });
    const call = service.seen.at(-1);
    assert.match(call.path, /page=2/);
    assert.match(call.path, /page_size=50/);
    assert.match(call.path, /search_field=answers/);
    assert.match(call.path, /sort_order=asc/);
    assert.match(call.path, /is_enabled=false/);
    assert.match(call.path, /tag_ids=tag-1%2Ctag-2/);
});

check('one entry is read whole', async () => {
    const entry = await client.getFaqEntry({ knowledgeBaseId: 'kb-1', entryId: 3 });
    assert.equal(service.seen.at(-1).method, 'GET');
    assert.equal(service.seen.at(-1).path, '/api/v1/knowledge-bases/kb-1/faq/entries/3');
    assert.equal(entry.standardQuestion, '退货要多久');
});

check('an entry is added on the single-entry endpoint', async () => {
    await client.createFaqEntry({ knowledgeBaseId: 'kb-1', entry: { standard_question: '退货要多久' } });
    const call = service.seen.at(-1);
    assert.equal(call.method, 'POST');
    assert.equal(call.path, '/api/v1/knowledge-bases/kb-1/faq/entry');
    assert.equal(call.body.standard_question, '退货要多久');
});

check('an entry is replaced with a full write', async () => {
    await client.updateFaqEntry({ knowledgeBaseId: 'kb-1', entryId: 3, entry: { standard_question: '退货要多久', answers: ['3 个工作日'] } });
    const call = service.seen.at(-1);
    assert.equal(call.method, 'PUT');
    assert.equal(call.path, '/api/v1/knowledge-bases/kb-1/faq/entries/3');
    assert.deepEqual(call.body.answers, ['3 个工作日']);
});

check('entries are removed by their ids', async () => {
    await client.deleteFaqEntries({ knowledgeBaseId: 'kb-1', entryIds: [3, 4] });
    const call = service.seen.at(-1);
    assert.equal(call.method, 'DELETE');
    assert.equal(call.path, '/api/v1/knowledge-bases/kb-1/faq/entries');
    assert.deepEqual(call.body.ids, [3, 4]);
});

check('a phrasing is added without touching the rest', async () => {
    await client.addFaqSimilarQuestions({ knowledgeBaseId: 'kb-1', entryId: 3, similarQuestions: ['退款多久'] });
    const call = service.seen.at(-1);
    assert.equal(call.method, 'POST');
    assert.equal(call.path, '/api/v1/knowledge-bases/kb-1/faq/entries/3/similar-questions');
    assert.deepEqual(call.body.similar_questions, ['退款多久']);
});

check('the state of several entries is written at once', async () => {
    await client.updateFaqEntryFieldsBatch({ knowledgeBaseId: 'kb-1', byId: { 3: { is_enabled: false } } });
    const call = service.seen.at(-1);
    assert.equal(call.method, 'PUT');
    assert.equal(call.path, '/api/v1/knowledge-bases/kb-1/faq/entries/fields');
    assert.deepEqual(call.body.by_id, { 3: { is_enabled: false } });
});

check('the tag of several entries is written at once', async () => {
    await client.updateFaqEntryTagBatch({ knowledgeBaseId: 'kb-1', updates: { 3: 5, 4: null } });
    const call = service.seen.at(-1);
    assert.equal(call.method, 'PUT');
    assert.equal(call.path, '/api/v1/knowledge-bases/kb-1/faq/entries/tags');
    assert.deepEqual(call.body.updates, { 3: 5, 4: null });
});

check('an import answers with the task to watch', async () => {
    const result = await client.importFaqEntries({ knowledgeBaseId: 'kb-1', entries: [{ standard_question: '退货要多久' }], mode: 'append' });
    const call = service.seen.at(-1);
    assert.equal(call.method, 'POST');
    assert.equal(call.path, '/api/v1/knowledge-bases/kb-1/faq/entries');
    assert.equal(call.body.mode, 'append');
    assert.equal(result.taskId, 'task-1');
});

check('the progress of an import is read from the progress endpoint', async () => {
    const progress = await client.getFaqImportProgress('task-1');
    const call = service.seen.at(-1);
    assert.equal(call.method, 'GET');
    assert.equal(call.path, '/api/v1/faq/import/progress/task-1');
    assert.equal(progress.status, 'completed');
    assert.equal(progress.successCount, 1);
    assert.equal(progress.failedCount, 1);
    assert.equal(progress.failedEntries[0].reason, '重复问题');
    assert.equal(progress.successEntries[0].seqId, 11);
});

check('the retrieval of a FAQ base carries the threshold and the count', async () => {
    const entries = await client.searchFaq({ knowledgeBaseId: 'kb-1', queryText: '退款多久', vectorThreshold: 0.45, matchCount: 5 });
    const call = service.seen.at(-1);
    assert.equal(call.method, 'POST');
    assert.equal(call.path, '/api/v1/knowledge-bases/kb-1/faq/search');
    assert.equal(call.body.query_text, '退款多久');
    assert.equal(call.body.vector_threshold, 0.45);
    assert.equal(call.body.match_count, 5);
    assert.equal(entries[0].matchedQuestion, '退款多久');
});

check('the export asks for the file', async () => {
    const file = await client.exportFaqEntries({ knowledgeBaseId: 'kb-1', format: 'json' });
    const call = service.seen.at(-1);
    assert.equal(call.method, 'GET');
    assert.equal(call.path, '/api/v1/knowledge-bases/kb-1/faq/entries/export?format=json');
    assert.equal(file.fileName, 'faq_export.json');
});

check('a FAQ base is created with its type and its configuration', async () => {
    await client.createKnowledgeBase({
        name: '问答库',
        type: 'faq',
        faqConfig: { index_mode: 'question_answer', question_index_mode: 'combined' },
    });
    const call = service.seen.at(-1);
    assert.equal(call.method, 'POST');
    assert.equal(call.path, '/api/v1/knowledge-bases');
    assert.equal(call.body.type, 'faq');
    assert.deepEqual(call.body.faq_config, { index_mode: 'question_answer', question_index_mode: 'combined' });
});

check('a document base carries no FAQ configuration', async () => {
    await client.createKnowledgeBase({ name: '文档库' });
    const call = service.seen.at(-1);
    assert.equal(call.body.type, undefined);
    assert.equal(call.body.faq_config, undefined);
});

/* ------------------------------------------------------------------ *
 * The bridge
 * ------------------------------------------------------------------ */

/** A client that records what the bridge hands it. */
function fakeClient() {
    const recorded = [];
    return {
        recorded,
        async listFaqEntries(input) {
            recorded.push(['listFaqEntries', input]);
            return { entries: [{ id: 3, standardQuestion: '退货要多久' }], total: 1, page: 1, pageSize: 20 };
        },
        async getFaqEntry(input) {
            recorded.push(['getFaqEntry', input]);
            return { id: input.entryId, standardQuestion: '退货要多久' };
        },
        async createFaqEntry(input) {
            recorded.push(['createFaqEntry', input]);
            return { id: 4, standardQuestion: input.entry.standard_question };
        },
        async updateFaqEntry(input) {
            recorded.push(['updateFaqEntry', input]);
            return { id: input.entryId, standardQuestion: input.entry.standard_question };
        },
        async deleteFaqEntries(input) {
            recorded.push(['deleteFaqEntries', input]);
            return {};
        },
        async addFaqSimilarQuestions(input) {
            recorded.push(['addFaqSimilarQuestions', input]);
            return { id: input.entryId, similarQuestions: input.similarQuestions };
        },
        async updateFaqEntryFieldsBatch(input) {
            recorded.push(['updateFaqEntryFieldsBatch', input]);
            return {};
        },
        async updateFaqEntryTagBatch(input) {
            recorded.push(['updateFaqEntryTagBatch', input]);
            return {};
        },
        async importFaqEntries(input) {
            recorded.push(['importFaqEntries', input]);
            return { taskId: 'task-1' };
        },
        async getFaqImportProgress(taskId) {
            recorded.push(['getFaqImportProgress', { taskId }]);
            return { taskId, status: 'completed', progress: 100, total: 1, processed: 1, successCount: 1, failedCount: 0, failedEntries: [] };
        },
        async searchFaq(input) {
            recorded.push(['searchFaq', input]);
            return [{ id: 3, standardQuestion: '退货要多久', score: 0.9 }];
        },
        async exportFaqEntries(input) {
            recorded.push(['exportFaqEntries', input]);
            return { bytes: new Uint8Array([1, 2, 3]), contentType: 'application/json', fileName: 'faq_export.json' };
        },
    };
}

/** A request like the web server hands to a route handler. */
function makeRequest(body, headers = {}) {
    const payload = Buffer.from(JSON.stringify(body ?? {}), 'utf8');
    return {
        method: 'POST',
        url: '/api/dsh-cntokenworld-kb/faq-entries',
        headers: { host: '127.0.0.1:55134', origin: 'http://127.0.0.1:55134', 'content-type': 'application/json', ...headers },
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

/** Call one bridge route the way the web server does. */
async function callRoute(routeList, path, body, headers = {}) {
    const route = routeList.find(entry => entry.path === path);
    if (route === undefined)
        throw new Error(`route ${path} is not registered`);
    const request = makeRequest(body, headers);
    request.url = path;
    const response = makeResponse();
    await route.handler(request, response);
    return { status: response.status, body: response.body === undefined ? undefined : JSON.parse(response.body) };
}

const bridgeClient = fakeClient();
const bridgeRoutes = makeBridgeRoutes(
    () => bridgeClient,
    () => ({ admit: () => ({ peer: { id: 'test-peer' } }) }),
);

check('every FAQ route is registered', () => {
    const wanted = [
        'faq-entries', 'faq-entry', 'faq-entry-create', 'faq-entry-update',
        'faq-entries-delete', 'faq-similar-questions', 'faq-entries-fields',
        'faq-entries-tags', 'faq-entries-import', 'faq-import-progress',
        'faq-search', 'faq-entries-export',
    ];
    for (const name of wanted)
        assert.ok(bridgeRoutes.some(route => route.path === `${BRIDGE_PREFIX}/${name}`), `route ${name} is missing`);
});

check('the panel\'s names arrive at the service under the service\'s names', async () => {
    const answer = await callRoute(bridgeRoutes, `${BRIDGE_PREFIX}/faq-entry-create`, {
        knowledgeBaseId: 'kb-1',
        entry: {
            standardQuestion: '退货要多久',
            similarQuestions: ['退款多久'],
            negativeQuestions: [],
            answers: ['3 个工作日'],
            answerStrategy: 'random',
            tagId: 5,
            tagName: '售后',
            isEnabled: true,
            isRecommended: false,
        },
    });
    assert.equal(answer.body.ok, true);
    const [, input] = bridgeClient.recorded.at(-1);
    assert.deepEqual(input.entry, {
        standard_question: '退货要多久',
        similar_questions: ['退款多久'],
        negative_questions: [],
        answers: ['3 个工作日'],
        answer_strategy: 'random',
        tag_id: 5,
        tag_name: '售后',
        is_enabled: true,
        is_recommended: false,
    });
});

check('an empty question is refused before the service is asked', async () => {
    const answer = await callRoute(bridgeRoutes, `${BRIDGE_PREFIX}/faq-entry-create`, {
        knowledgeBaseId: 'kb-1',
        entry: { standardQuestion: '   ' },
    });
    assert.equal(answer.body.ok, false);
    assert.match(answer.body.error, /standardQuestion/);
});

check('a selection larger than the service\'s limit is split', async () => {
    const ids = Array.from({ length: 25 }, (unused, index) => index + 1);
    const answer = await callRoute(bridgeRoutes, `${BRIDGE_PREFIX}/faq-entries-delete`, { knowledgeBaseId: 'kb-1', entryIds: ids });
    assert.equal(answer.body.ok, true);
    const calls = bridgeClient.recorded.filter(([name]) => name === 'deleteFaqEntries');
    assert.equal(calls.length, 2);
    assert.equal(calls[0][1].entryIds.length, 20);
    assert.equal(calls[1][1].entryIds.length, 5);
});

check('the state of the picked entries is written in batches too', async () => {
    const ids = Array.from({ length: 25 }, (unused, index) => index + 1);
    await callRoute(bridgeRoutes, `${BRIDGE_PREFIX}/faq-entries-fields`, { knowledgeBaseId: 'kb-1', entryIds: ids, isEnabled: false });
    const calls = bridgeClient.recorded.filter(([name]) => name === 'updateFaqEntryFieldsBatch');
    assert.equal(calls.length, 2);
    assert.equal(Object.keys(calls[0][1].byId).length, 20);
    assert.deepEqual(calls[0][1].byId['1'], { is_enabled: false });
});

check('an entry that loses its tag is sent as no tag', async () => {
    await callRoute(bridgeRoutes, `${BRIDGE_PREFIX}/faq-entries-tags`, { knowledgeBaseId: 'kb-1', updates: { 3: 5, 4: null } });
    const [, input] = bridgeClient.recorded.at(-1);
    assert.deepEqual(input.updates, { 3: 5, 4: null });
});

check('the retrieval passes the two knobs on', async () => {
    const answer = await callRoute(bridgeRoutes, `${BRIDGE_PREFIX}/faq-search`, {
        knowledgeBaseId: 'kb-1',
        queryText: '退款多久',
        vectorThreshold: 0.45,
        matchCount: 5,
    });
    assert.equal(answer.body.ok, true);
    const [, input] = bridgeClient.recorded.at(-1);
    assert.equal(input.vectorThreshold, 0.45);
    assert.equal(input.matchCount, 5);
    assert.equal(input.queryText, '退款多久');
});

check('the import file is read on the host and forwarded as entries', async () => {
    const csv = '分类(必填),问题(必填),机器人回答(必填-多个用##分隔)\n售后,退货要多久,3 个工作日\n';
    const bytes = Buffer.from(csv, 'utf8');
    const route = bridgeRoutes.find(entry => entry.path === `${BRIDGE_PREFIX}/faq-entries-import`);
    const request = {
        method: 'POST',
        url: `${BRIDGE_PREFIX}/faq-entries-import`,
        headers: {
            host: '127.0.0.1:55134',
            origin: 'http://127.0.0.1:55134',
            'content-type': 'text/csv',
            'x-cwkb-kb': encodeURIComponent('kb-1'),
            'x-cwkb-name': encodeURIComponent('faq_export.csv'),
            'x-cwkb-mode': 'append',
        },
        socket: { remoteAddress: '127.0.0.1', localAddress: '127.0.0.1' },
        async *[Symbol.asyncIterator]() {
            yield bytes;
        },
    };
    const response = makeResponse();
    await route.handler(request, response);
    const answer = JSON.parse(response.body);
    assert.equal(answer.ok, true);
    assert.equal(answer.value.taskId, 'task-1');
    assert.equal(answer.value.total, 1);
    const [, input] = bridgeClient.recorded.at(-1);
    assert.equal(input.mode, 'append');
    assert.equal(input.entries.length, 1);
    assert.equal(input.entries[0].standard_question, '退货要多久');
    assert.deepEqual(input.entries[0].answers, ['3 个工作日']);
});

check('a file without an entry is refused with the reason', async () => {
    const route = bridgeRoutes.find(entry => entry.path === `${BRIDGE_PREFIX}/faq-entries-import`);
    const request = {
        method: 'POST',
        url: `${BRIDGE_PREFIX}/faq-entries-import`,
        headers: {
            host: '127.0.0.1:55134',
            origin: 'http://127.0.0.1:55134',
            'content-type': 'text/csv',
            'x-cwkb-kb': encodeURIComponent('kb-1'),
            'x-cwkb-name': encodeURIComponent('empty.csv'),
        },
        socket: { remoteAddress: '127.0.0.1', localAddress: '127.0.0.1' },
        async *[Symbol.asyncIterator]() {
            yield Buffer.from('', 'utf8');
        },
    };
    const response = makeResponse();
    await route.handler(request, response);
    const answer = JSON.parse(response.body);
    assert.equal(answer.ok, false);
});

/* ------------------------------------------------------------------ *
 * Run
 * ------------------------------------------------------------------ */

let failed = 0;
for (const { name, run } of checks) {
    try {
        await run();
        console.log(`  ok   ${name}`);
    }
    catch (error) {
        failed += 1;
        console.log(`  FAIL ${name}`);
        console.log(`       ${error?.message ?? error}`);
    }
}
service.server.close();
console.log(`\n${checks.length - failed}/${checks.length} checks passed`);
if (failed > 0)
    process.exitCode = 1;
