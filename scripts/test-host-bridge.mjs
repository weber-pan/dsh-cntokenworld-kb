/**
 * Host level reproduction of the browser call path.
 *
 * The browser posts to the bridge; the host answers. This script builds the
 * same host objects the Harness builds — a Cordis context, a live settings
 * row, a web server service and a connection service — loads the plugin the
 * way the loader does, and then calls the meeting route the way the web
 * server does. Whatever the browser sees, this script sees.
 *
 * Usage: node scripts/test-host-bridge.mjs [ws://127.0.0.1:10096]
 */
import { apply } from '../dist/index.js';
import { BRIDGE_PREFIX, makeBridgeRoutes } from '../dist/bridge.js';
import { CntokenWorldClient } from '../dist/client.js';

const asrUrl = process.argv[2] ?? process.env.ASR_URL ?? 'ws://127.0.0.1:10096';

/** A live settings value: the Harness hands volatile fields over as references. */
function live(value) {
    return { get: () => value };
}

/** The plugin row as the settings document holds it. */
const config = {
    baseUrl: live('https://kb.example.com'),
    apiKey: live('test-key'),
    tenantId: live(''),
    knowledgeBaseIds: live([]),
    agentId: live(''),
    maxResults: live(8),
    maxChunkChars: live(1200),
    requestTimeoutMs: live(30_000),
    chatTimeoutMs: live(300_000),
    resourceUrls: live('handle'),
    toolPrefix: live('cntokenworld_kb'),
    tools: live({ listKnowledgeBases: true, search: true, readDocument: true, ask: true }),
    asrEnabled: live(true),
    asrUrl: live(asrUrl),
    asrToken: live(''),
    asrMode: live('2pass'),
    asrHotwords: live(''),
    asrLanguage: live('zh'),
};

const logged = [];
const logger = {
    info: (...args) => logged.push(['info', ...args]),
    warn: (...args) => logged.push(['warn', ...args]),
    error: (...args) => logged.push(['error', ...args]),
    debug: (...args) => logged.push(['debug', ...args]),
};

/** A Cordis-like context: `effect` runs the callback, `inject` calls it later. */
function createContext() {
    const ctx = {
        logger,
        fiber: { id: 'test' },
        // The plugin declares `inject = ['tools', 'settings']`, so both services
        // sit on the context itself.
        tools: { register: () => () => { } },
        settings: { configure: () => { }, on: () => { } },
        effect(fn) {
            const dispose = fn();
            return () => { if (typeof dispose === 'function') dispose(); };
        },
        inject(names, fn) {
            const list = Array.isArray(names) ? names : [names];
            // The injected context carries the services the callback asks for.
            const services = {
                settings: ctx.settings,
                on: () => { },
                get(name) {
                    if (name === 'webServer')
                        return { register: route => { routes.push(route); return () => { }; } };
                    if (name === 'connection')
                        return { admit: () => ({ peer: { id: 'test-peer' } }) };
                    if (name === 'settings')
                        return ctx.settings;
                    throw new Error(`unknown service ${name}`);
                },
                effect(fn) {
                    const dispose = fn();
                    return () => { if (typeof dispose === 'function') dispose(); };
                },
            };
            fn(services);
        },
    };
    return ctx;
}

const routes = [];
const ctx = createContext();
apply(ctx, config);

const meeting = routes.filter(route => route.path.includes('/meeting-'));
console.log(`registered ${routes.length} routes, ${meeting.length} of them for the meeting`);
for (const route of meeting)
    console.log(`  ${route.path}`);

/** A request like the web server hands to a route handler. */
function makeRequest(body) {
    const payload = Buffer.from(JSON.stringify(body ?? {}), 'utf8');
    return {
        method: 'POST',
        url: '/api/dsh-cntokenworld-kb/meeting-start',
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

async function call(path, body) {
    const route = routes.find(entry => entry.path === path);
    if (route === undefined)
        throw new Error(`route ${path} is not registered`);
    const request = makeRequest(body);
    request.url = path;
    const response = makeResponse();
    await route.handler(request, response);
    return { status: response.status, body: response.body === undefined ? undefined : JSON.parse(response.body) };
}

/** Call one route of a route list the way the web server does. */
async function callRoute(routeList, path, body) {
    const route = routeList.find(entry => entry.path === path);
    if (route === undefined)
        throw new Error(`route ${path} is not registered`);
    const request = makeRequest(body);
    request.url = path;
    const response = makeResponse();
    await route.handler(request, response);
    return { status: response.status, body: response.body === undefined ? undefined : JSON.parse(response.body) };
}

const selftest = await call('/api/dsh-cntokenworld-kb/meeting-selftest', {});
console.log('meeting-selftest →', JSON.stringify(selftest.body));

// The configuration state of both versions: it must answer without touching
// the recognition service, so the client can keep the recorder switched off.
const asrStatus = await call('/api/dsh-cntokenworld-kb/asr-status', {});
console.log('asr-status →', JSON.stringify(asrStatus.body));
if (asrStatus.body?.ok !== true || typeof asrStatus.body?.value?.status?.personal?.usable !== 'boolean')
    throw new Error('asr-status must report whether each version may run');

// The storage quota of the workspace: the panel shows it at the bottom.
// The address in this script is a placeholder, so the call is expected to
// fail; what matters is that the route answers instead of throwing.
const account = await call('/api/dsh-cntokenworld-kb/account', {});
console.log('account →', JSON.stringify(account.body));
if (account.status !== 200 || typeof account.body?.ok !== 'boolean')
    throw new Error('the account route must answer with an envelope');

// The model list: the panel offers the models when a base is created.
const models = await call('/api/dsh-cntokenworld-kb/models', {});
console.log('models →', JSON.stringify(models.body));
if (models.status !== 200 || typeof models.body?.ok !== 'boolean')
    throw new Error('the models route must answer with an envelope');

// The parse configuration of a knowledge base: the panel sends the knobs of
// the parse settings dialog, the host hands them to the client and the
// answer carries the configuration of the base back. A fake client records
// what reaches it, so the names are checked where they matter.
const recorded = [];
const fakeClient = {
    async updateKnowledgeBase(input) {
        recorded.push(input);
        return {
            id: 'kb-1',
            name: 'Demo',
            chunking_config: { chunk_size: 512, chunk_overlap: 32, separators: ['\n'] },
            question_generation_config: { enabled: true, question_count: 3 },
            asr_config: { enabled: false, language: 'zh' },
        };
    },
};
const bridgeRoutes = makeBridgeRoutes(
    () => fakeClient,
    () => ({ admit: () => ({ peer: { id: 'test-peer' } }) }),
);

const update = await callRoute(bridgeRoutes, `${BRIDGE_PREFIX}/knowledge-base-update`, {
    knowledgeBaseId: 'kb-1',
    chunkingConfig: { chunk_size: 512 },
    questionGenerationConfig: { enabled: true, question_count: 3 },
    asrConfig: { enabled: false, language: 'zh' },
});
console.log('knowledge-base-update →', JSON.stringify(update.body));
if (update.body?.ok !== true)
    throw new Error('a configuration alone is a change the host must accept');
if (recorded.length !== 1)
    throw new Error('the update must reach the client exactly once');

// The client must receive the configurations under the names the panel uses.
const forwarded = Object.keys(recorded[0] ?? {}).sort();
const expected = ['asrConfig', 'chunkingConfig', 'knowledgeBaseId', 'questionGenerationConfig'];
if (JSON.stringify(forwarded) !== JSON.stringify(expected))
    throw new Error(`the client must receive ${expected.join(', ')}, but got ${forwarded.join(', ')}`);
if (recorded[0].chunkingConfig?.chunk_size !== 512)
    throw new Error('the chunking configuration must travel unchanged');
if (recorded[0].asrConfig?.language !== 'zh')
    throw new Error('the audio configuration must travel unchanged');

// The answer must carry the six configurations of the base. The ones the
// service did not send are empty objects.
const view = update.body?.value?.base ?? {};
const viewNames = ['chunkingConfig', 'extractConfig', 'questionGenerationConfig', 'imageProcessingConfig', 'asrConfig', 'autoTagConfig'];
for (const name of viewNames) {
    if (typeof view[name] !== 'object' || view[name] === null)
        throw new Error(`the knowledge base view must carry ${name}`);
}
if (view.chunkingConfig.chunk_size !== 512 || view.questionGenerationConfig.question_count !== 3)
    throw new Error('the view must carry the parse configuration unchanged');
for (const name of ['extractConfig', 'imageProcessingConfig', 'autoTagConfig']) {
    if (Object.keys(view[name]).length !== 0)
        throw new Error(`${name} must be empty when the service did not send it`);
}

// An update without any field is still refused, as it was before.
const empty = await callRoute(bridgeRoutes, `${BRIDGE_PREFIX}/knowledge-base-update`, { knowledgeBaseId: 'kb-1' });
console.log('knowledge-base-update (empty) →', JSON.stringify(empty.body));
if (empty.body?.ok !== false || empty.body?.error !== 'nothing to change')
    throw new Error('an update without a field must be refused');

// The wire format of the client: the camelCase names of the panel become the
// snake_case names of the service, and a knob nobody touched is not sent.
const sent = [];
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
    sent.push({ url: String(url), method: init.method, body: JSON.parse(init.body) });
    return new Response(JSON.stringify({ data: { id: 'kb-1' } }), { status: 200, headers: { 'content-type': 'application/json' } });
};
try {
    const client = new CntokenWorldClient({ baseUrl: 'https://kb.example.com/api/v1', apiKey: 'test-key', requestTimeoutMs: 30_000 });
    await client.updateKnowledgeBase({
        knowledgeBaseId: 'kb-1',
        chunkingConfig: { chunk_size: 512 },
        extractConfig: { enabled: true },
        questionGenerationConfig: { enabled: true, question_count: 3 },
        imageProcessingConfig: { image_actions: { ocr: { on: ['read'] } } },
        asrConfig: { enabled: false, language: 'zh' },
        autoTagConfig: { enabled: true, max_tags: 5 },
    });
    await client.updateKnowledgeBase({ knowledgeBaseId: 'kb-1', name: 'renamed' });
}
finally {
    globalThis.fetch = realFetch;
}
const wire = sent[0] ?? {};
if (wire.method !== 'PATCH')
    throw new Error('the update must be a PATCH');
const wireNames = ['chunking_config', 'extract_config', 'question_generation_config', 'image_processing_config', 'asr_config', 'auto_tag_config'];
for (const name of wireNames) {
    if (wire.body?.[name] === undefined)
        throw new Error(`the body must carry ${name}`);
}
if (wire.body.chunkingConfig !== undefined || wire.body.questionGenerationConfig !== undefined)
    throw new Error('the body must not carry the camelCase names');
if (wire.body.chunking_config?.chunk_size !== 512)
    throw new Error('the chunking configuration must travel unchanged');
if (wire.body.image_processing_config?.image_actions?.ocr?.on?.[0] !== 'read')
    throw new Error('the image configuration must travel unchanged');
const renamed = sent[1]?.body ?? {};
if (Object.keys(renamed).length !== 1 || renamed.name !== 'renamed')
    throw new Error('an update without a configuration must not send one');
console.log('knowledge-base wire →', JSON.stringify(wire.body));

// The service refuses to delete a tag that documents still carry, so the host
// takes the tag off those documents first. The service replaces the whole tag
// set of a document, which means the remaining tags are written back with it.
const tagCalls = [];
const tagClient = {
    async listKnowledge() {
        return {
            documents: [
                { id: 'doc-1', tags: [{ id: 'tag-1', name: '法律' }, { id: 'tag-2', name: '待复核' }] },
                { id: 'doc-2', tags: [{ id: 'tag-2', name: '待复核' }] },
                { id: 'doc-3', tags: null },
            ],
            total: 3,
        };
    },
    async assignTags(input) {
        tagCalls.push(input);
    },
    async deleteTag(input) {
        tagCalls.push({ delete: input.tagId });
    },
};
const tagRoutes = makeBridgeRoutes(
    () => tagClient,
    () => ({ admit: () => ({ peer: { id: 'test-peer' } }) }),
);
const tagDelete = await callRoute(tagRoutes, `${BRIDGE_PREFIX}/tag-delete`, { knowledgeBaseId: 'kb-1', tagId: 'tag-1' });
console.log('tag-delete →', JSON.stringify(tagDelete.body));
if (tagDelete.body?.ok !== true)
    throw new Error('deleting a tag that documents use must succeed');
const detach = tagCalls.find(call => call.knowledgeIds !== undefined);
if (detach === undefined)
    throw new Error('the tag must be taken off the documents that carry it');
if (detach.knowledgeIds[0] !== 'doc-1' || detach.tagIds.length !== 1 || detach.tagIds[0] !== 'tag-2')
    throw new Error('the remaining tags of the document must be written back');
if (tagCalls.some(call => call.knowledgeIds !== undefined && call.knowledgeIds[0] === 'doc-2'))
    throw new Error('a document without the tag must not be touched');
if (!tagCalls.some(call => call.delete === 'tag-1'))
    throw new Error('the tag itself must be deleted after the documents are detached');

// The service pages the tag list, so the client has to walk the pages: a
// picker that only knows the first page hides every tag past the twentieth.
const tagPages = [];
const pagingClient = new CntokenWorldClient({ baseUrl: 'https://kb.example.com/api/v1', apiKey: 'test-key', requestTimeoutMs: 30_000 });
const pagingFetch = globalThis.fetch;
globalThis.fetch = async (url) => {
    const parsed = new URL(String(url));
    const page = Number(parsed.searchParams.get('page') ?? '1');
    tagPages.push(parsed.search);
    const rows = page === 1
        ? Array.from({ length: 50 }, (unused, index) => ({ id: `tag-${index + 1}`, name: `标签${index + 1}` }))
        : [{ id: 'tag-51', name: '标签51' }];
    return new Response(JSON.stringify({ success: true, data: { total: 51, page, page_size: 50, data: rows } }), { status: 200, headers: { 'content-type': 'application/json' } });
};
let paged;
try {
    paged = await pagingClient.listTags('kb-1');
}
finally {
    globalThis.fetch = pagingFetch;
}
console.log('listTags (paged) →', paged.tags.length, 'tags,', tagPages.length, 'requests');
if (paged.tags.length !== 51 || paged.total !== 51)
    throw new Error('every page of the tag list must be read');
if (tagPages.length !== 2)
    throw new Error('the client must ask for the next page');
if (!tagPages[0].includes('page_size=50') || !tagPages[1].includes('page=2'))
    throw new Error('the client must page through the list');

const started = await call('/api/dsh-cntokenworld-kb/meeting-start', { title: '宿主复现测试' });
console.log('meeting-start →', JSON.stringify(started));
if (started.body?.ok !== true) {
    console.log('the host refused the recording');
    process.exit(1);
}

const sessionId = started.body.value.session.id;
const stopped = await call('/api/dsh-cntokenworld-kb/meeting-stop', { sessionId });
console.log('meeting-stop  →', JSON.stringify(stopped));

if (logged.length > 0)
    console.log('host log:', JSON.stringify(logged, null, 2));
process.exit(0);
