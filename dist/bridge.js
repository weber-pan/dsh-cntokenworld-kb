/**
 * Host-side bridge for the knowledge base panel.
 *
 * The plugin page runs in the browser and must never receive the API key, so
 * it posts to these routes and the host answers with the same data the
 * retrieval tools use. The guard mirrors the Harness' own browser-trust
 * fence: the host connection decides who may talk to the bridge at all, and
 * only a same-origin request from this machine is accepted afterwards.
 */
const BRIDGE_PREFIX = '/api/dsh-cntokenworld-kb';
const MAX_JSON_BODY_BYTES = 64 * 1024;
/**
 * The largest upload the bridge forwards. The service stops at 50 MB, so the
 * bridge refuses a little earlier and says so in words the panel can show.
 */
const MAX_UPLOAD_BYTES = 52 * 1024 * 1024;
import { clearSessionScope, getSessionScope, setSessionScope } from "./scope.js";
import { listReportTemplates, setReportTemplates } from "./report-templates.js";
import { REPORT_SYSTEM_PROMPT } from "./meeting-report.js";
import { PERIOD_PROMPTS } from "./meeting-period-report.js";
import { buildKbSettingsPatch, changedKbSettingKeys, readKbSettingsDraft } from "./kb-settings.js";
import { parseFaqImport } from "./faq.js";
function parseAuthority(authority) {
    try {
        return new URL(`http://${authority}`);
    }
    catch {
        return null;
    }
}
function isLoopbackAddress(address) {
    const value = String(address ?? '');
    return value === '127.0.0.1' || value === '::1' || value === '::ffff:127.0.0.1' || /^127\./.test(value);
}
function isLoopbackHostname(hostname) {
    if (hostname === 'localhost' || hostname === '[::1]' || hostname === '::1')
        return true;
    const parts = hostname.split('.');
    return parts.length === 4 && parts[0] === '127' && parts.every(part => /^\d{1,3}$/.test(part) && Number(part) <= 255);
}
function matchesTrustedAuthority(hostUrl, entry) {
    const entryUrl = parseAuthority(entry);
    if (entryUrl === null)
        return false;
    return entryUrl.port === '' ? entryUrl.hostname === hostUrl.hostname : entryUrl.host === hostUrl.host;
}
/**
 * Accept a request only when it comes from this machine and from the same
 * origin as the Harness page. A cross-site caller must never be able to make
 * the host fetch a knowledge base on its behalf.
 */
export function isBridgeRequestAllowed(request) {
    const host = request.headers.host;
    if (typeof host !== 'string')
        return false;
    const hostUrl = parseAuthority(host);
    if (hostUrl === null)
        return false;
    if (request.headers['sec-fetch-site'] === 'cross-site')
        return false;
    const origin = request.headers.origin;
    if (origin !== undefined) {
        try {
            if (new URL(origin).host !== hostUrl.host)
                return false;
        }
        catch {
            return false;
        }
    }
    if (isLoopbackHostname(hostUrl.hostname))
        return isLoopbackAddress(request.socket.remoteAddress);
    const localAddress = request.socket.localAddress;
    if (typeof localAddress === 'string' && localAddress !== '0.0.0.0' && localAddress !== '::') {
        const local = parseAuthority(localAddress.includes(':') ? `[${localAddress}]` : localAddress);
        if (local !== null && local.hostname === hostUrl.hostname)
            return true;
    }
    return false;
}
export function writeJson(res, status, body) {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'referrer-policy': 'no-referrer' });
    res.end(JSON.stringify(body));
}
export async function readJsonBody(req) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
        size += chunk.length;
        if (size > MAX_JSON_BODY_BYTES)
            return undefined;
        chunks.push(chunk);
    }
    try {
        return JSON.parse(Buffer.concat(chunks).toString('utf8'));
    }
    catch {
        return undefined;
    }
}
/**
 * Read the raw bytes of an upload. The browser sends the file as the body,
 * so the bridge never has to parse a multipart stream itself.
 * @param {object} req - the incoming request.
 * @returns {Promise<{bytes: Uint8Array|null, tooLarge: boolean}>} the bytes.
 */
async function readBinaryBody(req) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
        size += chunk.length;
        if (size > MAX_UPLOAD_BYTES) {
            return { bytes: null, tooLarge: true };
        }
        chunks.push(chunk);
    }
    return { bytes: Buffer.concat(chunks), tooLarge: false };
}
/**
 * Read one bridge header, decoded from the URI encoding the browser used.
 * @param {object} req - the incoming request.
 * @param {string} name - the header name.
 * @returns {string} the decoded value, or an empty string.
 */
function readHeader(req, name) {
    const raw = req.headers[name];
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (typeof value !== 'string' || value === '')
        return '';
    try {
        return decodeURIComponent(value);
    }
    catch {
        return value;
    }
}
/**
 * Ask the host connection for the same admission decision it applies to its
 * own API routes. When the service is unavailable the bridge fails closed
 * instead of exposing the knowledge base.
 */
export function bridgeAuthRejection(request, connection) {
    if (connection === undefined || connection === null)
        return 503;
    const admit = connection.admit;
    if (typeof admit === 'function') {
        try {
            const admission = admit.call(connection, request);
            if (admission && typeof admission === 'object' && 'rejection' in admission)
                return admission.rejection;
            if (admission && typeof admission === 'object' && 'peer' in admission)
                return undefined;
            return 503;
        }
        catch {
            return 503;
        }
    }
    const reject = connection.requestRejection;
    if (typeof reject !== 'function')
        return 503;
    try {
        return reject.call(connection, request) ?? undefined;
    }
    catch {
        return 503;
    }
}
/** Project a knowledge base onto the fields the panel shows. */
function toKnowledgeBaseView(base) {
    return {
        id: String(base?.id ?? ''),
        name: String(base?.name ?? base?.title ?? ''),
        description: String(base?.description ?? ''),
        chunkCount: typeof base?.chunk_count === 'number' ? base.chunk_count : 0,
        knowledgeCount: typeof base?.knowledge_count === 'number' ? base.knowledge_count : 0,
        type: String(base?.type ?? 'document'),
        embeddingModelId: String(base?.embedding_model_id ?? ''),
        summaryModelId: String(base?.summary_model_id ?? ''),
        // The parse configuration of the base: the knobs the panel shows in
        // the parse settings dialog. The service owns their shape, so they
        // travel through unchanged.
        chunkingConfig: base?.chunking_config ?? {},
        extractConfig: base?.extract_config ?? {},
        questionGenerationConfig: base?.question_generation_config ?? {},
        imageProcessingConfig: base?.image_processing_config ?? {},
        asrConfig: base?.asr_config ?? {},
        autoTagConfig: base?.auto_tag_config ?? {},
        // The FAQ configuration of a FAQ base: how the entries are indexed.
        // The service owns its shape, so it travels through unchanged.
        faqConfig: base?.faq_config ?? null,
        capabilities: {
            wiki: base?.capabilities?.wiki === true,
            graph: base?.capabilities?.graph === true,
            faq: base?.capabilities?.faq === true,
            keyword: base?.capabilities?.keyword === true,
            vector: base?.capabilities?.vector === true,
        },
        createdAt: base?.created_at ?? null,
    };
}
/**
 * Project a knowledge base onto the fields the settings panel shows.
 *
 * The panel never sees the service's own names: the draft is the plugin's
 * camelCase shape, and the read-only facts about the two bindings travel
 * beside it.
 * @param {object} base - the knowledge base as the service returned it.
 * @returns {object} the view.
 */
function toKbSettingsView(base) {
    return {
        id: String(base?.id ?? ''),
        name: String(base?.name ?? ''),
        type: String(base?.type ?? 'document'),
        draft: readKbSettingsDraft(base),
        capabilities: {
            wiki: base?.capabilities?.wiki === true,
            graph: base?.capabilities?.graph === true,
            faq: base?.capabilities?.faq === true,
            keyword: base?.capabilities?.keyword === true,
            vector: base?.capabilities?.vector === true,
        },
    };
}
/**
 * One parse configuration of a knowledge base, when the request carries one.
 * The panel sends the whole object, so it travels to the service unchanged.
 * @param {unknown} value - the request field.
 * @returns {object|undefined} the configuration, or undefined when the
 * request does not carry one.
 */
function optionalConfig(value) {
    if (value === undefined || value === null || typeof value !== 'object' || Array.isArray(value))
        return undefined;
    return value;
}
/**
 * Project one FAQ entry the panel sends onto the fields the service reads.
 *
 * The service names its fields in snake_case and addresses a tag by its
 * sequence id. The panel keeps its own names; this is the one place where
 * the two are put together, so a change of the service's contract touches
 * one function instead of every caller.
 * @param {object} entry - the entry the panel sent.
 * @returns {object} the entry, under the service's names.
 */
function toFaqEntryPayload(entry) {
    const texts = value => (Array.isArray(value) ? value : [])
        .filter(item => typeof item === 'string')
        .map(item => item.trim())
        .filter(item => item !== '');
    return {
        standard_question: String(entry?.standardQuestion ?? '').trim(),
        similar_questions: texts(entry?.similarQuestions),
        negative_questions: texts(entry?.negativeQuestions),
        answers: texts(entry?.answers),
        answer_strategy: entry?.answerStrategy === 'random' ? 'random' : 'all',
        tag_id: Number(entry?.tagId ?? 0) || 0,
        tag_name: String(entry?.tagName ?? '').trim(),
        ...entry?.isEnabled === undefined ? {} : { is_enabled: entry.isEnabled === true },
        ...entry?.isRecommended === undefined ? {} : { is_recommended: entry.isRecommended === true },
    };
}
/** Project one tag onto the fields the panel shows. */
function toTagView(tag) {
    // The service names a tag's identifier `id` on some deployments and `slug`
    // on others, and counts arrive in snake_case or camelCase depending on the
    // endpoint. Every field therefore falls back to its other spelling, so a
    // tag never renders without an id (which would break the tag filter).
    const id = tag?.id ?? tag?.slug ?? tag?.tag_id ?? tag?.tagId ?? '';
    const knowledgeCount = tag?.knowledge_count ?? tag?.knowledgeCount;
    const chunkCount = tag?.chunk_count ?? tag?.chunkCount;
    const sortOrder = tag?.sort_order ?? tag?.sortOrder;
    // A tag has two identifiers: a UUID and an auto-incremented sequence id.
    // The FAQ endpoints address a tag by its sequence id, so the panel needs
    // both: the UUID to filter the entry list, the number to write a tag.
    const seqId = tag?.seq_id ?? tag?.seqId ?? tag?.sequence_id;
    return {
        id: String(id ?? ''),
        seqId: typeof seqId === 'number' ? seqId : Number(seqId ?? 0),
        name: String(tag?.name ?? tag?.tag_name ?? tag?.tagName ?? ''),
        color: String(tag?.color ?? ''),
        sortOrder: typeof sortOrder === 'number' ? sortOrder : 0,
        knowledgeCount: typeof knowledgeCount === 'number' ? knowledgeCount : 0,
        chunkCount: typeof chunkCount === 'number' ? chunkCount : 0,
    };
}
/**
 * Take a tag off every document that still carries it.
 *
 * The service refuses to delete a tag that documents reference ("the tag is
 * still used by knowledge or FAQ entries"), and it replaces the whole tag set
 * of a document whenever tags are written. Both details matter here: every
 * document that uses the tag gets its remaining tags written back, and only
 * then is the tag itself deleted.
 * @param {object} client - the service client.
 * @param {string} knowledgeBaseId - the base that owns the tag.
 * @param {string} tagId - the tag to detach.
 * @returns {Promise<number>} how many documents were changed.
 */
async function detachTagFromDocuments(client, knowledgeBaseId, tagId) {
    const pageSize = 100;
    const tagged = [];
    // The documents are collected first and written afterwards: writing a tag
    // set touches the update time of a document, which would reorder the list
    // while it is being read.
    for (let page = 1; page <= 50; page += 1) {
        const listed = await client.listKnowledge({ knowledgeBaseId, page, pageSize });
        const documents = Array.isArray(listed?.documents) ? listed.documents : [];
        for (const document of documents) {
            const tags = Array.isArray(document?.tags) ? document.tags : [];
            if (!tags.some(tag => toTagView(tag).id === tagId))
                continue;
            tagged.push({
                id: String(document?.id ?? ''),
                tagIds: tags.map(tag => toTagView(tag).id).filter(id => id !== '' && id !== tagId),
            });
        }
        if (documents.length < pageSize)
            break;
    }
    for (const document of tagged) {
        if (document.id === '')
            continue;
        await client.assignTags({ knowledgeBaseId, knowledgeIds: [document.id], tagIds: document.tagIds });
    }
    return tagged.length;
}
/** Project a stored document onto the fields the panel shows. */
function toDocumentView(document) {
    const profile = document?.profile ?? {};
    return {
        id: String(document?.id ?? ''),
        title: String(document?.title ?? document?.file_name ?? ''),
        fileName: String(document?.file_name ?? ''),
        fileType: String(document?.file_type ?? ''),
        fileSize: typeof document?.file_size === 'number' ? document.file_size : 0,
        parseStatus: String(document?.parse_status ?? ''),
        summaryStatus: String(document?.summary_status ?? ''),
        enableStatus: String(document?.enable_status ?? ''),
        description: String(document?.description ?? ''),
        folderPath: String(document?.folder_path ?? ''),
        filePath: String(document?.file_path ?? ''),
        source: String(document?.source ?? ''),
        type: String(document?.type ?? ''),
        errorMessage: String(document?.error_message ?? ''),
        tags: Array.isArray(document?.tags) ? document.tags.map(toTagView) : [],
        profile: {
            gist: String(profile?.gist ?? ''),
            docType: String(profile?.doc_type ?? ''),
            topics: Array.isArray(profile?.topics) ? profile.topics.map(topic => String(topic)) : [],
            typicalQuestion: String(profile?.typical_question ?? ''),
        },
        createdAt: document?.created_at ?? null,
        updatedAt: document?.updated_at ?? null,
    };
}
/**
 * Project one chunk onto the fields the panel shows.
 *
 * The generated questions live in the chunk's metadata, and the metadata also
 * carries the revision they were written for, so the panel can tell a
 * question that still matches the body from one that was left behind.
 * @param {object} chunk - the chunk the service answered with.
 * @returns {object} the chunk as the panel reads it.
 */
function toChunkView(chunk) {
    const metadata = chunk?.metadata ?? {};
    const questions = Array.isArray(metadata.generated_questions) ? metadata.generated_questions : [];
    return {
        id: String(chunk?.id ?? ''),
        index: typeof chunk?.chunk_index === 'number' ? chunk.chunk_index : 0,
        content: String(chunk?.content ?? ''),
        type: String(chunk?.chunk_type ?? 'text'),
        knowledgeId: String(chunk?.knowledge_id ?? ''),
        knowledgeBaseId: String(chunk?.knowledge_base_id ?? ''),
        revision: typeof chunk?.content_revision === 'number' ? chunk.content_revision : 0,
        isEnabled: chunk?.is_enabled === true,
        indexStatus: String(chunk?.index_status ?? ''),
        startAt: typeof chunk?.start_at === 'number' ? chunk.start_at : 0,
        endAt: typeof chunk?.end_at === 'number' ? chunk.end_at : 0,
        parentChunkId: String(chunk?.parent_chunk_id ?? ''),
        questions: questions.map(question => ({
            id: String(question?.id ?? ''),
            question: String(question?.question ?? ''),
            revision: typeof question?.content_revision === 'number' ? question.content_revision : null,
        })),
        questionsRevision: typeof metadata.generated_questions_revision === 'number' ? metadata.generated_questions_revision : null,
        updatedAt: chunk?.updated_at ?? null,
    };
}
/** Project one wiki page onto the fields the panel shows. */
function toWikiPageView(page) {
    return {
        id: String(page?.id ?? ''),
        slug: String(page?.slug ?? ''),
        title: String(page?.title ?? ''),
        pageType: String(page?.page_type ?? ''),
        status: String(page?.status ?? ''),
        summary: String(page?.summary ?? ''),
        content: String(page?.content ?? ''),
        version: String(page?.version ?? ''),
        updatedAt: page?.updated_at ?? null,
    };
}
/** Project one gallery image onto the fields the panel shows. */
function toImageView(image) {
    return {
        id: String(image?.id ?? image?.sha256 ?? ''),
        knowledgeId: String(image?.knowledge_id ?? ''),
        title: String(image?.title ?? image?.caption ?? ''),
        caption: String(image?.caption ?? ''),
        url: String(image?.url ?? ''),
        originalUrl: String(image?.original_url ?? ''),
        ocrText: String(image?.ocr_text ?? ''),
        chunkId: String(image?.chunk_id ?? ''),
    };
}
function failure(error) {
    return {
        ok: false,
        error: String(error?.message ?? error),
        ...(typeof error?.status === 'number' ? { status: error.status } : {}),
    };
}
function positiveInt(value, fallback) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed <= 0)
        return fallback;
    return Math.floor(parsed);
}
/** Read an optional trimmed string from a bridge request body. */
function optionalText(value) {
    return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}
/** Storage handles the bridge may read on the browser's behalf. */
const STORAGE_PATH = /^(resource|local|minio|cos|oss|s3|file):\/\/[^\s]+$/;
/**
 * Build the fence every bridge route stands behind: the host connection
 * decides who may talk to the plugin at all, only a same-origin request from
 * this machine is accepted afterwards, and the plugin only answers POST.
 *
 * The meeting routes use the same fence, so the guard is shared.
 * @param {() => object} connection - accessor for the host connection service.
 * @returns {(req: object, res: object) => boolean} the guard.
 */
export function makeBridgeGuard(connection) {
    return (req, res) => {
        const rejection = bridgeAuthRejection(req, connection());
        if (rejection !== undefined) {
            writeJson(res, rejection, {
                error: rejection === 401 || rejection === 403
                    ? 'host authentication required'
                    : 'bridge admission unavailable',
            });
            return false;
        }
        if (!isBridgeRequestAllowed(req)) {
            writeJson(res, 403, { error: 'requests must come from the local host or a configured trusted host' });
            return false;
        }
        if (req.method !== 'POST') {
            writeJson(res, 405, { error: `method not allowed: ${req.method ?? ''}` });
            return false;
        }
        return true;
    };
}
/**
 * Build the bridge routes. `getClient` returns a client built from the live
 * configuration, so a key saved in the plugin page takes effect immediately.
 * @param getClient - factory for a client bound to the current settings.
 * @param connection - accessor for the host connection service.
 * @returns the routes to register with the web server.
 */
export function makeBridgeRoutes(getClient, connection) {
    const handlers = {
        /**
         * The scope of one conversation: which knowledge bases the composer
         * picker selected, and which the retrieval tools then use.
         */
        async sessionScope(request) {
            const sessionId = typeof request?.sessionId === 'string' ? request.sessionId.trim() : '';
            if (sessionId === '')
                return { ok: false, error: 'sessionId is required' };
            const wantsWrite = request?.mode !== undefined || request?.knowledgeBaseIds !== undefined;
            if (!wantsWrite) {
                // `null` rather than a wide scope: a conversation that never chose
                // one still runs on the deployment's own range, and the picker has
                // to be able to tell that apart from an explicit "everything".
                const scope = getSessionScope(sessionId);
                return { ok: true, value: { scope: scope ?? null } };
            }
            if (request?.mode === 'clear') {
                clearSessionScope(sessionId);
                return { ok: true, value: { scope: null } };
            }
            const scope = setSessionScope(sessionId, {
                mode: request?.mode,
                knowledgeBaseIds: request?.knowledgeBaseIds,
            });
            return { ok: true, value: { scope } };
        },
        /**
         * The workspace behind the key: its name and its storage quota.
         *
         * The quota lives on the service, so the panel reads it instead of
         * guessing from the size of the documents it can see.
         * @returns {Promise<{ok: true, value: object} | {ok: false, error: string}>} the account.
         */
        async account() {
            try {
                const client = getClient();
                const account = await client.getAccount();
                return { ok: true, value: { account } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * The models this credential may use.
         *
         * The browser cannot reach the service, so the panel asks the host
         * for the list and offers the models when a base is created.
         */
        async models() {
            try {
                const client = getClient();
                const models = await client.listModels();
                return { ok: true, value: { models } };
            }
            catch (error) {
                return failure(error);
            }
        },
        async knowledgeBases() {
            try {
                const client = getClient();
                const bases = await client.listKnowledgeBases();
                return { ok: true, value: { knowledgeBases: bases.map(toKnowledgeBaseView) } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * The documents of every knowledge base, grouped by base.
         *
         * The panel opens on the knowledge bases themselves, so a catalog over
         * all of them is what answers "which documents do I have?" without
         * walking into every base first.
         * @param {object} request - the request payload.
         * @returns {Promise<{ok: true, value: object} | {ok: false, error: string}>} the answer.
         */
        async allDocuments(request) {
            const requested = Array.isArray(request?.knowledgeBaseIds)
                ? request.knowledgeBaseIds.filter(id => typeof id === 'string' && id !== '')
                : [];
            const keyword = optionalText(request?.keyword);
            const pageSize = Math.min(positiveInt(request?.pageSize, 20), 50);
            try {
                const client = getClient();
                const bases = await client.listKnowledgeBases();
                const wanted = requested.length > 0
                    ? bases.filter(base => requested.includes(base.id))
                    : bases;
                const groups = [];
                for (const base of wanted.slice(0, 20)) {
                    const result = await client.listKnowledge({
                        knowledgeBaseId: base.id,
                        page: 1,
                        pageSize,
                        ...keyword === undefined ? {} : { keyword },
                    });
                    groups.push({
                        knowledgeBaseId: base.id,
                        knowledgeBaseName: base.name ?? base.id,
                        total: result.total,
                        documents: result.documents.map(toDocumentView),
                    });
                }
                return { ok: true, value: { groups } };
            }
            catch (error) {
                return failure(error);
            }
        },
        async documents(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            const page = positiveInt(request?.page, 1);
            const pageSize = Math.min(positiveInt(request?.pageSize, 20), 100);
            const keyword = optionalText(request?.keyword);
            const folderPath = typeof request?.folderPath === 'string' ? request.folderPath : undefined;
            const folderRecursive = request?.folderRecursive === true;
            const tagIds = Array.isArray(request?.tagIds) ? request.tagIds.filter(id => typeof id === 'string' && id !== '') : [];
            const parseStatus = optionalText(request?.parseStatus);
            const fileType = optionalText(request?.fileType);
            const sortBy = optionalText(request?.sortBy);
            const sortOrder = optionalText(request?.sortOrder);
            try {
                const client = getClient();
                const result = await client.listKnowledge({
                    knowledgeBaseId,
                    page,
                    pageSize,
                    keyword,
                    ...folderPath === undefined ? {} : { folderPath },
                    ...folderRecursive ? { folderRecursive } : {},
                    ...tagIds.length === 0 ? {} : { tagIds },
                    ...parseStatus === undefined ? {} : { parseStatus },
                    ...fileType === undefined ? {} : { fileType },
                    ...sortBy === undefined ? {} : { sortBy },
                    ...sortOrder === undefined ? {} : { sortOrder },
                });
                return {
                    ok: true,
                    value: {
                        documents: result.documents.map(toDocumentView),
                        total: result.total,
                        page: result.page,
                        pageSize: result.pageSize,
                    },
                };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * One document with its parsed content. The panel previews a file
         * from the chunks the service stored for it, so the browser never
         * needs the original file to show its text.
         */
        async document(request) {
            const knowledgeId = typeof request?.knowledgeId === 'string' ? request.knowledgeId.trim() : '';
            if (knowledgeId === '')
                return { ok: false, error: 'knowledgeId is required' };
            try {
                const client = getClient();
                const document = await client.getDocument(knowledgeId);
                const chunks = await client.listChunks({ knowledgeId, page: 1, pageSize: 100 });
                return {
                    ok: true,
                    value: {
                        document: toDocumentView(document),
                        chunks: chunks.chunks.map(toChunkView),
                        chunkTotal: chunks.total,
                    },
                };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * One page of a document's chunks.
         *
         * The panel asks for the chunk kinds it shows, because the service
         * answers with the text chunks only when the caller stays silent.
         */
        async chunks(request) {
            const knowledgeId = typeof request?.knowledgeId === 'string' ? request.knowledgeId.trim() : '';
            if (knowledgeId === '')
                return { ok: false, error: 'knowledgeId is required' };
            const page = positiveInt(request?.page, 1);
            const pageSize = Math.min(positiveInt(request?.pageSize, 20), 100);
            const chunkTypes = Array.isArray(request?.chunkTypes)
                ? request.chunkTypes.filter(type => typeof type === 'string' && type !== '')
                : [];
            try {
                const client = getClient();
                const result = await client.listChunks({ knowledgeId, page, pageSize, chunkTypes });
                return {
                    ok: true,
                    value: {
                        chunks: result.chunks.map(toChunkView),
                        total: result.total,
                        page: result.page,
                        pageSize: result.pageSize,
                    },
                };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** One chunk in full, with the revision the editor writes against. */
        async chunkDetail(request) {
            const chunkId = typeof request?.chunkId === 'string' ? request.chunkId.trim() : '';
            if (chunkId === '')
                return { ok: false, error: 'chunkId is required' };
            try {
                const client = getClient();
                const chunk = await client.getChunk(chunkId);
                return { ok: true, value: { chunk: toChunkView(chunk) } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * Change one chunk.
         *
         * The revision the editor read travels with the change: the service
         * refuses a write whose revision is stale, and the panel turns that
         * refusal into a message instead of a lost edit.
         */
        async chunkUpdate(request) {
            const knowledgeId = typeof request?.knowledgeId === 'string' ? request.knowledgeId.trim() : '';
            const chunkId = typeof request?.chunkId === 'string' ? request.chunkId.trim() : '';
            if (knowledgeId === '')
                return { ok: false, error: 'knowledgeId is required' };
            if (chunkId === '')
                return { ok: false, error: 'chunkId is required' };
            try {
                const client = getClient();
                const chunk = await client.updateChunk({
                    knowledgeId,
                    chunkId,
                    ...request?.content === undefined ? {} : { content: String(request.content) },
                    ...request?.isEnabled === undefined ? {} : { isEnabled: request.isEnabled === true },
                    ...request?.expectedRevision === undefined ? {} : { expectedRevision: Number(request.expectedRevision) },
                });
                return { ok: true, value: { chunk: toChunkView(chunk) } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Delete one chunk of a document. */
        async chunkDelete(request) {
            const knowledgeId = typeof request?.knowledgeId === 'string' ? request.knowledgeId.trim() : '';
            const chunkId = typeof request?.chunkId === 'string' ? request.chunkId.trim() : '';
            if (knowledgeId === '')
                return { ok: false, error: 'knowledgeId is required' };
            if (chunkId === '')
                return { ok: false, error: 'chunkId is required' };
            try {
                const client = getClient();
                await client.deleteChunk({ knowledgeId, chunkId });
                return { ok: true, value: { deleted: true } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** The revisions a chunk had before the current one. */
        async chunkRevisions(request) {
            const knowledgeId = typeof request?.knowledgeId === 'string' ? request.knowledgeId.trim() : '';
            const chunkId = typeof request?.chunkId === 'string' ? request.chunkId.trim() : '';
            if (knowledgeId === '')
                return { ok: false, error: 'knowledgeId is required' };
            if (chunkId === '')
                return { ok: false, error: 'chunkId is required' };
            try {
                const client = getClient();
                const result = await client.listChunkRevisions({ knowledgeId, chunkId });
                return {
                    ok: true,
                    value: {
                        revisions: result.revisions.map(revision => ({
                            id: String(revision?.id ?? ''),
                            revision: typeof revision?.revision === 'number' ? revision.revision : 0,
                            content: String(revision?.content ?? ''),
                            isEnabled: revision?.is_enabled === true,
                            editorId: String(revision?.editor_id ?? ''),
                            editSource: String(revision?.edit_source ?? ''),
                            editedAt: revision?.edited_at ?? null,
                        })),
                    },
                };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Roll one chunk back to an earlier revision. */
        async chunkRevert(request) {
            const knowledgeId = typeof request?.knowledgeId === 'string' ? request.knowledgeId.trim() : '';
            const chunkId = typeof request?.chunkId === 'string' ? request.chunkId.trim() : '';
            const revision = Number(request?.revision);
            if (knowledgeId === '')
                return { ok: false, error: 'knowledgeId is required' };
            if (chunkId === '')
                return { ok: false, error: 'chunkId is required' };
            if (!Number.isFinite(revision))
                return { ok: false, error: 'revision is required' };
            try {
                const client = getClient();
                const chunk = await client.revertChunk({
                    knowledgeId,
                    chunkId,
                    revision,
                    ...request?.expectedRevision === undefined ? {} : { expectedRevision: Number(request.expectedRevision) },
                });
                return { ok: true, value: { chunk: toChunkView(chunk) } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Add or change one generated question of a chunk. */
        async chunkQuestionSave(request) {
            const chunkId = typeof request?.chunkId === 'string' ? request.chunkId.trim() : '';
            const question = typeof request?.question === 'string' ? request.question.trim() : '';
            if (chunkId === '')
                return { ok: false, error: 'chunkId is required' };
            if (question === '')
                return { ok: false, error: 'question is required' };
            const questionId = optionalText(request?.questionId);
            try {
                const client = getClient();
                const item = await client.upsertChunkQuestion({
                    chunkId,
                    question,
                    ...questionId === undefined ? {} : { questionId },
                });
                return {
                    ok: true,
                    value: {
                        question: {
                            id: String(item?.id ?? ''),
                            question: String(item?.question ?? question),
                            revision: typeof item?.content_revision === 'number' ? item.content_revision : null,
                        },
                    },
                };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Remove one generated question of a chunk. */
        async chunkQuestionDelete(request) {
            const chunkId = typeof request?.chunkId === 'string' ? request.chunkId.trim() : '';
            const questionId = typeof request?.questionId === 'string' ? request.questionId.trim() : '';
            if (chunkId === '')
                return { ok: false, error: 'chunkId is required' };
            if (questionId === '')
                return { ok: false, error: 'questionId is required' };
            try {
                const client = getClient();
                await client.deleteChunkQuestion({ chunkId, questionId });
                return { ok: true, value: { deleted: true } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Let the service write a fresh set of questions for a chunk. */
        async chunkQuestionsRegenerate(request) {
            const chunkId = typeof request?.chunkId === 'string' ? request.chunkId.trim() : '';
            if (chunkId === '')
                return { ok: false, error: 'chunkId is required' };
            try {
                const client = getClient();
                const questions = await client.regenerateChunkQuestions(chunkId);
                return {
                    ok: true,
                    value: {
                        questions: questions.map(item => ({
                            id: String(item?.id ?? ''),
                            question: String(item?.question ?? ''),
                            revision: typeof item?.content_revision === 'number' ? item.content_revision : null,
                        })),
                    },
                };
            }
            catch (error) {
                return failure(error);
            }
        },
        async wikiPages(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            const page = positiveInt(request?.page, 1);
            const pageSize = Math.min(positiveInt(request?.pageSize, 50), 100);
            const keyword = optionalText(request?.keyword);
            try {
                const client = getClient();
                const result = await client.listWikiPages({ knowledgeBaseId, page, pageSize, keyword });
                return {
                    ok: true,
                    value: {
                        pages: result.pages.map(toWikiPageView),
                        total: result.total,
                        page: result.page,
                        pageSize: result.pageSize,
                    },
                };
            }
            catch (error) {
                return failure(error);
            }
        },
        async wikiIndex(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            try {
                const client = getClient();
                const index = await client.getWikiIndex(knowledgeBaseId);
                return {
                    ok: true,
                    value: {
                        intro: String(index?.intro ?? ''),
                        version: typeof index?.version === 'number' ? index.version : 0,
                        groups: Array.isArray(index?.groups) ? index.groups : [],
                    },
                };
            }
            catch (error) {
                return failure(error);
            }
        },
        async wikiStats(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            try {
                const client = getClient();
                const stats = await client.getWikiStats(knowledgeBaseId);
                return { ok: true, value: { stats: stats ?? {} } };
            }
            catch (error) {
                return failure(error);
            }
        },
        async wikiGraph(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            try {
                const client = getClient();
                const graph = await client.getWikiGraph(knowledgeBaseId, {
                    mode: request?.mode,
                    center: request?.center,
                    depth: request?.depth,
                    types: request?.types,
                    limit: request?.limit,
                });
                return {
                    ok: true,
                    value: {
                        nodes: Array.isArray(graph?.nodes) ? graph.nodes : [],
                        edges: Array.isArray(graph?.edges) ? graph.edges : [],
                        meta: graph?.meta ?? {},
                    },
                };
            }
            catch (error) {
                return failure(error);
            }
        },
        async wikiPage(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            const slug = typeof request?.slug === 'string' ? request.slug.trim() : '';
            if (knowledgeBaseId === '' || slug === '')
                return { ok: false, error: 'knowledgeBaseId and slug are required' };
            try {
                const client = getClient();
                const page = await client.getWikiPage(knowledgeBaseId, slug);
                return { ok: true, value: { page: toWikiPageView(page) } };
            }
            catch (error) {
                return failure(error);
            }
        },
        async wikiSearch(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            const keyword = optionalText(request?.keyword);
            if (knowledgeBaseId === '' || keyword === undefined)
                return { ok: false, error: 'knowledgeBaseId and keyword are required' };
            const page = positiveInt(request?.page, 1);
            const pageSize = Math.min(positiveInt(request?.pageSize, 50), 100);
            try {
                const client = getClient();
                const result = await client.searchWiki({ knowledgeBaseId, keyword, page, pageSize });
                return {
                    ok: true,
                    value: {
                        pages: result.pages.map(toWikiPageView),
                        total: result.total,
                        page: result.page,
                        pageSize: result.pageSize,
                    },
                };
            }
            catch (error) {
                return failure(error);
            }
        },
        async gallery(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            const page = positiveInt(request?.page, 1);
            const pageSize = Math.min(positiveInt(request?.pageSize, 40), 100);
            const keyword = optionalText(request?.keyword);
            try {
                const client = getClient();
                const result = await client.listImages({ knowledgeBaseId, page, pageSize, keyword });
                return {
                    ok: true,
                    value: {
                        images: result.images.map(toImageView),
                        total: result.total,
                        page: result.page,
                        pageSize: result.pageSize,
                    },
                };
            }
            catch (error) {
                return failure(error);
            }
        },
        async graphSearch(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            const query = optionalText(request?.query);
            if (knowledgeBaseId === '' || query === undefined)
                return { ok: false, error: 'knowledgeBaseId and query are required' };
            try {
                const client = getClient();
                const graph = await client.graphSearch({ knowledgeBaseId, query, maxNodes: 50 });
                return {
                    ok: true,
                    value: {
                        entities: Array.isArray(graph?.entities) ? graph.entities : [],
                        relationships: Array.isArray(graph?.relationships) ? graph.relationships : [],
                        sourceChunks: Array.isArray(graph?.source_chunks) ? graph.source_chunks : [],
                        meta: graph?.meta ?? {},
                    },
                };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * Upload one file into a knowledge base. The bytes arrive as the raw
         * request body and the name as a header, so the service's multipart
         * form is built here, on the side that holds the credential.
         */
        async uploadFile(request) {
            const knowledgeBaseId = readHeader(request, 'x-cwkb-kb');
            const fileName = readHeader(request, 'x-cwkb-name');
            const contentType = readHeader(request, 'x-cwkb-type');
            const displayName = readHeader(request, 'x-cwkb-display');
            const processConfigHeader = readHeader(request, 'x-cwkb-process');
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            if (fileName === '')
                return { ok: false, error: 'file name is required' };
            const { bytes, tooLarge } = await readBinaryBody(request);
            if (tooLarge)
                return { ok: false, error: 'the file is larger than the 50 MB limit of the service' };
            if (bytes === null || bytes.length === 0)
                return { ok: false, error: 'the uploaded file is empty' };
            let processConfig;
            if (processConfigHeader !== '') {
                try {
                    processConfig = JSON.parse(decodeURIComponent(processConfigHeader));
                }
                catch {
                    return { ok: false, error: 'x-cwkb-process header is not valid JSON' };
                }
            }
            try {
                const client = getClient();
                const document = await client.uploadDocument({
                    knowledgeBaseId,
                    fileName,
                    bytes: new Uint8Array(bytes),
                    contentType: contentType === '' ? 'application/octet-stream' : contentType,
                    ...displayName === '' ? {} : { displayName },
                    ...processConfig === undefined ? {} : { processConfig },
                });
                return { ok: true, value: { document: toDocumentView(document) } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Import a web page as a document of a knowledge base. */
        async uploadUrl(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            const url = optionalText(request?.url);
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            if (url === undefined)
                return { ok: false, error: 'url is required' };
            const title = optionalText(request?.title);
            try {
                const client = getClient();
                const document = await client.importUrl({
                    knowledgeBaseId,
                    url,
                    ...title === undefined ? {} : { title },
                });
                return { ok: true, value: { document: toDocumentView(document) } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Create a document from Markdown typed in the panel. */
        async manualDocument(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            const title = optionalText(request?.title);
            const content = typeof request?.content === 'string' ? request.content : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            if (title === undefined)
                return { ok: false, error: 'title is required' };
            if (content.trim() === '')
                return { ok: false, error: 'content is required' };
            try {
                const client = getClient();
                const document = await client.createManualDocument({
                    knowledgeBaseId,
                    title,
                    content,
                    status: request?.status === 'draft' ? 'draft' : 'publish',
                });
                return { ok: true, value: { document: toDocumentView(document) } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Rename a document or change its summary. */
        async documentUpdate(request) {
            const knowledgeId = typeof request?.knowledgeId === 'string' ? request.knowledgeId.trim() : '';
            if (knowledgeId === '')
                return { ok: false, error: 'knowledgeId is required' };
            const title = optionalText(request?.title);
            const description = typeof request?.description === 'string' ? request.description : undefined;
            if (title === undefined && description === undefined)
                return { ok: false, error: 'nothing to change' };
            try {
                const client = getClient();
                const document = await client.updateDocument({
                    knowledgeId,
                    ...title === undefined ? {} : { title },
                    ...description === undefined ? {} : { description },
                });
                return { ok: true, value: { document: toDocumentView(document) } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Delete one document. */
        async documentDelete(request) {
            const knowledgeId = typeof request?.knowledgeId === 'string' ? request.knowledgeId.trim() : '';
            if (knowledgeId === '')
                return { ok: false, error: 'knowledgeId is required' };
            try {
                const client = getClient();
                const result = await client.deleteDocument(knowledgeId);
                return { ok: true, value: { result } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Parse a document again. */
        async documentReparse(request) {
            const knowledgeId = typeof request?.knowledgeId === 'string' ? request.knowledgeId.trim() : '';
            if (knowledgeId === '')
                return { ok: false, error: 'knowledgeId is required' };
            try {
                const client = getClient();
                const document = await client.reparseDocument(knowledgeId);
                return { ok: true, value: { document: toDocumentView(document) } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Stop the parser of a document that is still working. */
        async documentCancelParse(request) {
            const knowledgeId = typeof request?.knowledgeId === 'string' ? request.knowledgeId.trim() : '';
            if (knowledgeId === '')
                return { ok: false, error: 'knowledgeId is required' };
            try {
                const client = getClient();
                const document = await client.cancelDocumentParse(knowledgeId);
                return { ok: true, value: { document: toDocumentView(document) } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Let the service write a fresh summary of a document. */
        async documentSummary(request) {
            const knowledgeId = typeof request?.knowledgeId === 'string' ? request.knowledgeId.trim() : '';
            if (knowledgeId === '')
                return { ok: false, error: 'knowledgeId is required' };
            try {
                const client = getClient();
                const document = await client.regenerateDocumentSummary(knowledgeId);
                return { ok: true, value: { document: toDocumentView(document) } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Move documents into a folder of their knowledge base. */
        async documentsMove(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            const knowledgeIds = Array.isArray(request?.knowledgeIds) ? request.knowledgeIds.filter(id => typeof id === 'string' && id !== '') : [];
            const folderPath = typeof request?.folderPath === 'string' ? request.folderPath.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            if (knowledgeIds.length === 0)
                return { ok: false, error: 'knowledgeIds is required' };
            try {
                const client = getClient();
                const result = await client.moveDocumentsToFolder({ knowledgeBaseId, knowledgeIds, folderPath });
                return { ok: true, value: { result } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * Delete several documents in one request.
         *
         * The service deletes them in the background, so the answer carries
         * the task that does it.
         */
        async documentsBatchDelete(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            const knowledgeIds = Array.isArray(request?.knowledgeIds) ? request.knowledgeIds.filter(id => typeof id === 'string' && id !== '') : [];
            if (knowledgeIds.length === 0)
                return { ok: false, error: 'knowledgeIds is required' };
            try {
                const client = getClient();
                const result = await client.batchDeleteDocuments({
                    ...knowledgeBaseId === '' ? {} : { knowledgeBaseId },
                    knowledgeIds,
                });
                return { ok: true, value: { taskId: result.taskId, deletedCount: result.deletedCount } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * Parse several documents again in one request.
         *
         * The service parses them in the background, so the answer carries
         * the task that does it.
         */
        async documentsBatchReparse(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            const knowledgeIds = Array.isArray(request?.knowledgeIds) ? request.knowledgeIds.filter(id => typeof id === 'string' && id !== '') : [];
            if (knowledgeIds.length === 0)
                return { ok: false, error: 'knowledgeIds is required' };
            try {
                const client = getClient();
                const result = await client.batchReparseDocuments({
                    ...knowledgeBaseId === '' ? {} : { knowledgeBaseId },
                    knowledgeIds,
                });
                return { ok: true, value: { taskId: result.taskId, reparseCount: result.reparseCount } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Attach tags to documents. */
        async documentsTags(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            const knowledgeIds = Array.isArray(request?.knowledgeIds) ? request.knowledgeIds.filter(id => typeof id === 'string' && id !== '') : [];
            const tagIds = Array.isArray(request?.tagIds) ? request.tagIds.filter(id => typeof id === 'string' && id !== '') : [];
            if (knowledgeIds.length === 0)
                return { ok: false, error: 'knowledgeIds is required' };
            try {
                const client = getClient();
                await client.assignTags({
                    ...knowledgeBaseId === '' ? {} : { knowledgeBaseId },
                    knowledgeIds,
                    tagIds,
                });
                return { ok: true, value: {} };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** The tags of a knowledge base. */
        async tags(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            try {
                const client = getClient();
                const result = await client.listTags(knowledgeBaseId);
                return { ok: true, value: { tags: result.tags.map(toTagView), total: result.total } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Create a tag in a knowledge base. */
        async tagCreate(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            const name = optionalText(request?.name);
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            if (name === undefined)
                return { ok: false, error: 'name is required' };
            const color = optionalText(request?.color);
            try {
                const client = getClient();
                const tag = await client.createTag({ knowledgeBaseId, name, ...color === undefined ? {} : { color } });
                return { ok: true, value: { tag: toTagView(tag) } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Delete a tag, taking it off every document that still carries it. */
        async tagDelete(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            const tagId = typeof request?.tagId === 'string' ? request.tagId.trim() : '';
            if (knowledgeBaseId === '' || tagId === '')
                return { ok: false, error: 'knowledgeBaseId and tagId are required' };
            try {
                const client = getClient();
                const detached = await detachTagFromDocuments(client, knowledgeBaseId, tagId);
                await client.deleteTag({ knowledgeBaseId, tagId });
                return { ok: true, value: { detachedDocuments: detached } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** The folders of a knowledge base. */
        async folders(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            try {
                const client = getClient();
                const result = await client.listFolders(knowledgeBaseId);
                return {
                    ok: true,
                    value: {
                        folders: result.folders.map(folder => ({
                            path: String(folder?.path ?? ''),
                            name: String(folder?.name ?? ''),
                            documentCount: typeof folder?.document_count === 'number' ? folder.document_count : 0,
                            totalCount: typeof folder?.total_count === 'number' ? folder.total_count : 0,
                        })),
                        rootDocumentCount: result.rootDocumentCount,
                        totalDocumentCount: result.totalDocumentCount,
                    },
                };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Hybrid retrieval inside one knowledge base. */
        async hybridSearch(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            const query = optionalText(request?.query);
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            if (query === undefined)
                return { ok: false, error: 'query is required' };
            const topK = positiveInt(request?.topK, 20);
            try {
                const client = getClient();
                const result = await client.hybridSearch({ knowledgeBaseId, query, topK });
                return {
                    ok: true,
                    value: {
                        hits: result.hits.slice(0, topK).map(hit => ({
                            id: String(hit?.id ?? ''),
                            content: String(hit?.content ?? ''),
                            // The client already normalises the service row into
                            // camelCase; reading snake_case here emptied every
                            // field, which silently broke the preview link.
                            knowledgeId: String(hit?.knowledgeId ?? ''),
                            chunkIndex: typeof hit?.chunkIndex === 'number' ? hit.chunkIndex : 0,
                            title: String(hit?.title ?? ''),
                            fileName: String(hit?.fileName ?? ''),
                            score: typeof hit?.score === 'number' ? hit.score : 0,
                            matchType: typeof hit?.matchType === 'number' ? hit.matchType : 0,
                            startAt: hit?.startAt ?? null,
                            endAt: hit?.endAt ?? null,
                            metadata: hit?.metadata ?? null,
                        })),
                        total: result.total,
                    },
                };
            }
            catch (error) {
                return failure(error);
            }
        },
        /* -------------------------------------------------------------- *
         * FAQ knowledge bases
         *
         * A FAQ base holds question and answer entries, not documents.
         * They have their own endpoints on the service, and they carry
         * their own shapes: an entry is addressed by a number, and a tag
         * is written by its sequence id.
         * -------------------------------------------------------------- */
        /**
         * One page of the FAQ entries of a knowledge base.
         */
        async faqEntries(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            const page = positiveInt(request?.page, 1);
            const pageSize = Math.min(positiveInt(request?.pageSize, 20), 200);
            const keyword = optionalText(request?.keyword);
            const searchField = optionalText(request?.searchField);
            const sortOrder = optionalText(request?.sortOrder);
            const tagIds = Array.isArray(request?.tagIds) ? request.tagIds.filter(id => typeof id === 'string' && id !== '') : [];
            // An omitted filter means "every entry"; an explicit false means
            // "the disabled ones only". The two are different and the panel
            // needs to be able to say either.
            const isEnabled = typeof request?.isEnabled === 'boolean' ? request.isEnabled : undefined;
            try {
                const client = getClient();
                const result = await client.listFaqEntries({
                    knowledgeBaseId,
                    page,
                    pageSize,
                    ...keyword === undefined ? {} : { keyword },
                    ...searchField === undefined ? {} : { searchField },
                    ...sortOrder === undefined ? {} : { sortOrder },
                    ...isEnabled === undefined ? {} : { isEnabled },
                    ...tagIds.length === 0 ? {} : { tagIds: tagIds.join(',') },
                });
                return { ok: true, value: result };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * One FAQ entry, read in full.
         */
        async faqEntry(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            const entryId = positiveInt(request?.entryId, 0);
            if (entryId <= 0)
                return { ok: false, error: 'entryId is required' };
            try {
                const client = getClient();
                const entry = await client.getFaqEntry({ knowledgeBaseId, entryId });
                return { ok: true, value: { entry } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * Add one FAQ entry.
         */
        async faqEntryCreate(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            const entry = toFaqEntryPayload(request?.entry);
            if (entry.standard_question === '')
                return { ok: false, error: 'standardQuestion is required' };
            try {
                const client = getClient();
                const created = await client.createFaqEntry({ knowledgeBaseId, entry });
                return { ok: true, value: { entry: created } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * Replace one FAQ entry. The service keeps only what the request
         * names, so the panel sends every field of the entry it read.
         */
        async faqEntryUpdate(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            const entryId = positiveInt(request?.entryId, 0);
            if (entryId <= 0)
                return { ok: false, error: 'entryId is required' };
            const entry = toFaqEntryPayload(request?.entry);
            if (entry.standard_question === '')
                return { ok: false, error: 'standardQuestion is required' };
            try {
                const client = getClient();
                const changed = await client.updateFaqEntry({ knowledgeBaseId, entryId, entry });
                return { ok: true, value: { entry: changed } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * Remove FAQ entries. The service takes up to twenty ids per call.
         */
        async faqEntriesDelete(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            const entryIds = Array.isArray(request?.entryIds)
                ? request.entryIds.map(id => positiveInt(id, 0)).filter(id => id > 0)
                : [];
            if (entryIds.length === 0)
                return { ok: false, error: 'entryIds is required' };
            try {
                const client = getClient();
                const removed = [];
                const failures = [];
                // The service refuses more than twenty ids in one call, so a
                // larger selection is sent in batches and every failure is
                // reported instead of the first one ending the request.
                for (let index = 0; index < entryIds.length; index += 20) {
                    const batch = entryIds.slice(index, index + 20);
                    try {
                        await client.deleteFaqEntries({ knowledgeBaseId, entryIds: batch });
                        removed.push(...batch);
                    }
                    catch (error) {
                        failures.push({ ids: batch, reason: error?.message ?? String(error) });
                    }
                }
                return {
                    ok: failures.length === 0,
                    value: { removed, failures },
                    ...failures.length === 0 ? {} : { error: failures.map(item => item.reason).join('; ') },
                };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * Add phrasings to an entry and keep everything else.
         */
        async faqSimilarQuestions(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            const entryId = positiveInt(request?.entryId, 0);
            if (entryId <= 0)
                return { ok: false, error: 'entryId is required' };
            const similarQuestions = Array.isArray(request?.similarQuestions)
                ? request.similarQuestions.filter(text => typeof text === 'string' && text.trim() !== '').map(text => text.trim())
                : [];
            if (similarQuestions.length === 0)
                return { ok: false, error: 'similarQuestions is required' };
            try {
                const client = getClient();
                const entry = await client.addFaqSimilarQuestions({ knowledgeBaseId, entryId, similarQuestions });
                return { ok: true, value: { entry } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * Change the state of several entries at once.
         */
        async faqEntriesFields(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            const entryIds = Array.isArray(request?.entryIds)
                ? request.entryIds.map(id => positiveInt(id, 0)).filter(id => id > 0)
                : [];
            if (entryIds.length === 0)
                return { ok: false, error: 'entryIds is required' };
            const isEnabled = typeof request?.isEnabled === 'boolean' ? request.isEnabled : undefined;
            const isRecommended = typeof request?.isRecommended === 'boolean' ? request.isRecommended : undefined;
            const tagId = typeof request?.tagId === 'number' ? request.tagId : undefined;
            if (isEnabled === undefined && isRecommended === undefined && tagId === undefined)
                return { ok: false, error: 'at least one field is required' };
            const change = {
                ...isEnabled === undefined ? {} : { is_enabled: isEnabled },
                ...isRecommended === undefined ? {} : { is_recommended: isRecommended },
                ...tagId === undefined ? {} : { tag_id: tagId },
            };
            try {
                const client = getClient();
                // The service takes at most twenty entries per call and
                // refuses the same entry twice, so the selection is cut into
                // batches of twenty.
                const byId = {};
                for (const id of entryIds)
                    byId[String(id)] = { ...change };
                const touched = [];
                const failures = [];
                for (let index = 0; index < entryIds.length; index += 20) {
                    const batch = entryIds.slice(index, index + 20);
                    const payload = {};
                    for (const id of batch)
                        payload[String(id)] = { ...change };
                    try {
                        await client.updateFaqEntryFieldsBatch({ knowledgeBaseId, byId: payload });
                        touched.push(...batch);
                    }
                    catch (error) {
                        failures.push({ ids: batch, reason: error?.message ?? String(error) });
                    }
                }
                return {
                    ok: failures.length === 0,
                    value: { touched, failures },
                    ...failures.length === 0 ? {} : { error: failures.map(item => item.reason).join('; ') },
                };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * Move several entries to a tag, or off every tag.
         */
        async faqEntriesTags(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            const updates = request?.updates && typeof request.updates === 'object' && !Array.isArray(request.updates) ? request.updates : {};
            const entries = Object.entries(updates).map(([id, tagId]) => ({ id: positiveInt(id, 0), tagId: tagId === null ? null : positiveInt(tagId, 0) }));
            if (entries.length === 0)
                return { ok: false, error: 'updates is required' };
            try {
                const client = getClient();
                // The service reads a null tag as "no tag", so an entry that
                // loses its tag is sent that way rather than left out.
                const payload = {};
                for (const item of entries)
                    payload[String(item.id)] = item.tagId === null ? null : item.tagId;
                await client.updateFaqEntryTagBatch({ knowledgeBaseId, updates: payload });
                return { ok: true, value: { updated: entries.map(item => item.id) } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * How far an import has come, and what it could not import.
         */
        async faqImportProgress(request) {
            const taskId = typeof request?.taskId === 'string' ? request.taskId.trim() : '';
            if (taskId === '')
                return { ok: false, error: 'taskId is required' };
            try {
                const client = getClient();
                const progress = await client.getFaqImportProgress(taskId);
                return { ok: true, value: { progress } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * Ask a question of a FAQ knowledge base.
         */
        async faqSearch(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            const queryText = optionalText(request?.queryText);
            if (queryText === undefined)
                return { ok: false, error: 'queryText is required' };
            const vectorThreshold = typeof request?.vectorThreshold === 'number' && Number.isFinite(request.vectorThreshold)
                ? request.vectorThreshold
                : undefined;
            const matchCount = typeof request?.matchCount === 'number' && Number.isFinite(request.matchCount)
                ? Math.min(Math.max(Math.round(request.matchCount), 1), 200)
                : undefined;
            try {
                const client = getClient();
                const entries = await client.searchFaq({
                    knowledgeBaseId,
                    queryText,
                    ...vectorThreshold === undefined ? {} : { vectorThreshold },
                    ...matchCount === undefined ? {} : { matchCount },
                });
                return { ok: true, value: { entries } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Create a knowledge base. */
        async knowledgeBaseCreate(request) {
            const name = optionalText(request?.name);
            if (name === undefined)
                return { ok: false, error: 'name is required' };
            const description = optionalText(request?.description);
            const embeddingModelId = optionalText(request?.embeddingModelId);
            const summaryModelId = optionalText(request?.summaryModelId);
            // The type decides what the base holds: a document base holds
            // files, a FAQ base holds question and answer entries. The FAQ
            // configuration travels with it, because the service drops the
            // configuration of any other type.
            const type = request?.type === 'faq' ? 'faq' : 'document';
            const faqConfig = optionalConfig(request?.faqConfig);
            // The indexing pipelines of a document base: RAG retrieval
            // (vector + keyword) and wiki generation are independent flags
            // and pass through as they arrive.
            const indexingStrategy = type === 'document' && request?.indexingStrategy && typeof request.indexingStrategy === 'object'
                ? {
                    rag: request.indexingStrategy.rag !== false,
                    wiki: request.indexingStrategy.wiki === true,
                }
                : undefined;
            try {
                const client = getClient();
                const base = await client.createKnowledgeBase({
                    name,
                    ...description === undefined ? {} : { description },
                    ...embeddingModelId === undefined ? {} : { embeddingModelId },
                    ...summaryModelId === undefined ? {} : { summaryModelId },
                    ...type === 'document' ? {} : { type },
                    ...type === 'faq' && faqConfig !== undefined ? { faqConfig } : {},
                    ...indexingStrategy === undefined ? {} : { indexingStrategy },
                });
                return { ok: true, value: { base: toKnowledgeBaseView(base) } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * Rename a knowledge base, change its description, repair its models
         * or change the way its documents are parsed.
         */
        async knowledgeBaseUpdate(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            const name = optionalText(request?.name);
            const description = optionalText(request?.description);
            const embeddingModelId = optionalText(request?.embeddingModelId);
            const summaryModelId = optionalText(request?.summaryModelId);
            const chunkingConfig = optionalConfig(request?.chunkingConfig);
            const extractConfig = optionalConfig(request?.extractConfig);
            const questionGenerationConfig = optionalConfig(request?.questionGenerationConfig);
            const imageProcessingConfig = optionalConfig(request?.imageProcessingConfig);
            const asrConfig = optionalConfig(request?.asrConfig);
            const autoTagConfig = optionalConfig(request?.autoTagConfig);
            if (name === undefined && description === undefined && embeddingModelId === undefined && summaryModelId === undefined
                && chunkingConfig === undefined && extractConfig === undefined && questionGenerationConfig === undefined
                && imageProcessingConfig === undefined && asrConfig === undefined && autoTagConfig === undefined)
                return { ok: false, error: 'nothing to change' };
            try {
                const client = getClient();
                const base = await client.updateKnowledgeBase({
                    knowledgeBaseId,
                    ...name === undefined ? {} : { name },
                    ...description === undefined ? {} : { description },
                    ...embeddingModelId === undefined ? {} : { embeddingModelId },
                    ...summaryModelId === undefined ? {} : { summaryModelId },
                    ...chunkingConfig === undefined ? {} : { chunkingConfig },
                    ...extractConfig === undefined ? {} : { extractConfig },
                    ...questionGenerationConfig === undefined ? {} : { questionGenerationConfig },
                    ...imageProcessingConfig === undefined ? {} : { imageProcessingConfig },
                    ...asrConfig === undefined ? {} : { asrConfig },
                    ...autoTagConfig === undefined ? {} : { autoTagConfig },
                });
                return { ok: true, value: { base: toKnowledgeBaseView(base) } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * The reader's own report templates.
         *
         * Without a body the handler lists them; with one it stores the
         * whole set. The list replaces the old one, so the panel sends the
         * set it holds and the store ends up with exactly that.
         */
        async reportTemplates(request) {
            if (request?.templates === undefined)
                return { ok: true, value: { templates: listReportTemplates() } };
            try {
                return { ok: true, value: { templates: setReportTemplates(request.templates) } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * The built-in report prompts.
         *
         * The panel shows the reader what the service writes, so a reader who
         * wants to change it has to see it first: a prompt hidden behind an
         * empty box is a prompt nobody can copy.
         */
        async reportPrompts() {
            return {
                ok: true,
                value: {
                    prompts: {
                        meeting: REPORT_SYSTEM_PROMPT,
                        weekly: PERIOD_PROMPTS.weekly,
                        monthly: PERIOD_PROMPTS.monthly,
                    },
                },
            };
        },
        /**
         * Read the settings of one knowledge base.
         *
         * The panel opens with this and shows what the service holds, so the
         * values it edits are the values the service has rather than a copy
         * the browser made up.
         */
        async knowledgeBaseSettings(request) {            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            try {
                const client = getClient();
                const base = await client.getKnowledgeBase(knowledgeBaseId);
                return { ok: true, value: { base: toKbSettingsView(base) } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * Save the settings of one knowledge base.
         *
         * The body is built here rather than in the browser: the baseline is
         * read from the service first, so the update carries the fields the
         * user changed and nothing else. A change somebody else made in the
         * meantime is therefore not overwritten by a value the browser
         * happened to hold.
         */
        async knowledgeBaseSettingsSave(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            const draft = request?.draft;
            if (draft === undefined || draft === null || typeof draft !== 'object' || Array.isArray(draft))
                return { ok: false, error: 'draft is required' };
            try {
                const client = getClient();
                const current = await client.getKnowledgeBase(knowledgeBaseId);
                const baseline = readKbSettingsDraft(current);
                const body = buildKbSettingsPatch(draft, baseline);
                const changed = changedKbSettingKeys(draft, baseline);
                if (Object.keys(body).length === 0)
                    return { ok: true, value: { base: toKbSettingsView(current), changed: [] } };
                const base = await client.patchKnowledgeBaseSettings(knowledgeBaseId, body);
                return { ok: true, value: { base: toKbSettingsView(base), changed } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** The vector stores a knowledge base may be bound to. */
        async vectorStores() {
            try {
                const client = getClient();
                const stores = await client.listVectorStores();
                return { ok: true, value: { vectorStores: stores } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** The storage backends a knowledge base may be bound to. */
        async storageBackends() {
            try {
                const client = getClient();
                const backends = await client.listStorageBackends();
                return { ok: true, value: { storageBackends: backends } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Delete a knowledge base with everything it holds. */
        async knowledgeBaseDelete(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            try {
                const client = getClient();
                const result = await client.deleteKnowledgeBase(knowledgeBaseId);
                return { ok: true, value: { result } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Copy a knowledge base. */
        async knowledgeBaseDuplicate(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            try {
                const client = getClient();
                const copy = await client.duplicateKnowledgeBase(knowledgeBaseId);
                return {
                    ok: true,
                    value: {
                        base: toKnowledgeBaseView(copy.knowledgeBase),
                        targetId: copy.targetId,
                        taskId: copy.taskId,
                        message: copy.message,
                    },
                };
            }
            catch (error) {
                return failure(error);
            }
        },
        /**
         * Copy a knowledge base with its content into a new one.
         *
         * The service works in the background: it answers with the task that
         * does it, and the browser follows that task with the progress route.
         */
        async knowledgeBaseCopy(request) {
            const sourceId = typeof request?.sourceKnowledgeBaseId === 'string' ? request.sourceKnowledgeBaseId.trim() : '';
            if (sourceId === '')
                return { ok: false, error: 'sourceKnowledgeBaseId is required' };
            try {
                const client = getClient();
                const copy = await client.copyKnowledgeBase(sourceId);
                return {
                    ok: true,
                    value: {
                        taskId: copy.taskId,
                        sourceId: copy.sourceId,
                        targetId: copy.targetId,
                        message: copy.message,
                    },
                };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** The progress of a knowledge base copy. */
        async knowledgeBaseCopyProgress(request) {
            const taskId = typeof request?.taskId === 'string' ? request.taskId.trim() : '';
            if (taskId === '')
                return { ok: false, error: 'taskId is required' };
            try {
                const client = getClient();
                const progress = await client.getCopyProgress(taskId);
                return { ok: true, value: { progress } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** The progress of a move between two knowledge bases. */
        async documentsMoveProgress(request) {
            const taskId = typeof request?.taskId === 'string' ? request.taskId.trim() : '';
            if (taskId === '')
                return { ok: false, error: 'taskId is required' };
            try {
                const client = getClient();
                const progress = await client.getMoveProgress(taskId);
                return { ok: true, value: { progress } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Let the service write a fresh description of a knowledge base. */
        async knowledgeBaseProfile(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            try {
                const client = getClient();
                const base = await client.regenerateKnowledgeBaseProfile(knowledgeBaseId);
                return { ok: true, value: { base: toKnowledgeBaseView(base) } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Rebuild the index of a knowledge base. */
        async knowledgeBaseRebuild(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            try {
                const client = getClient();
                const result = await client.rebuildKnowledgeBaseIndex(knowledgeBaseId);
                return { ok: true, value: { result } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Create one wiki page. */
        async wikiPageCreate(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            const slug = typeof request?.slug === 'string' ? request.slug.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            if (slug === '')
                return { ok: false, error: 'slug is required' };
            try {
                const client = getClient();
                const page = await client.createWikiPage({
                    knowledgeBaseId,
                    slug,
                    title: typeof request?.title === 'string' ? request.title : '',
                    content: typeof request?.content === 'string' ? request.content : '',
                    ...request?.summary === undefined ? {} : { summary: request.summary },
                    ...request?.pageType === undefined ? {} : { pageType: request.pageType },
                    ...request?.status === undefined ? {} : { status: request.status },
                });
                return { ok: true, value: { page } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Update one wiki page, with the version for the optimistic lock. */
        async wikiPageUpdate(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            const slug = typeof request?.slug === 'string' ? request.slug.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            if (slug === '')
                return { ok: false, error: 'slug is required' };
            try {
                const client = getClient();
                const page = await client.updateWikiPage({
                    knowledgeBaseId,
                    slug,
                    ...request?.title === undefined ? {} : { title: request.title },
                    ...request?.content === undefined ? {} : { content: request.content },
                    ...request?.summary === undefined ? {} : { summary: request.summary },
                    ...request?.pageType === undefined ? {} : { pageType: request.pageType },
                    ...request?.status === undefined ? {} : { status: request.status },
                    ...request?.aliases === undefined ? {} : { aliases: request.aliases },
                    ...request?.version === undefined ? {} : { version: request.version },
                });
                return { ok: true, value: { page } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Delete one wiki page. */
        async wikiPageDelete(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            const slug = typeof request?.slug === 'string' ? request.slug.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            if (slug === '')
                return { ok: false, error: 'slug is required' };
            try {
                const client = getClient();
                await client.deleteWikiPage({ knowledgeBaseId, slug });
                return { ok: true, value: { deleted: true } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** The revision list of one wiki page. */
        async wikiRevisions(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            const slug = typeof request?.slug === 'string' ? request.slug.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            if (slug === '')
                return { ok: false, error: 'slug is required' };
            try {
                const client = getClient();
                const result = await client.listWikiRevisions({ knowledgeBaseId, slug });
                return { ok: true, value: result };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Roll one wiki page back to an earlier revision. */
        async wikiRevert(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            const slug = typeof request?.slug === 'string' ? request.slug.trim() : '';
            const version = typeof request?.version === 'number' ? request.version : Number.NaN;
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            if (slug === '')
                return { ok: false, error: 'slug is required' };
            if (!Number.isFinite(version))
                return { ok: false, error: 'version is required' };
            try {
                const client = getClient();
                const result = await client.revertWikiPage({ knowledgeBaseId, slug, version });
                return { ok: true, value: { result } };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** The link report of a wiki. */
        async wikiLint(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            try {
                const client = getClient();
                const report = await client.lintWiki(knowledgeBaseId);
                return { ok: true, value: report };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Let the service repair the wiki issues it can fix. */
        async wikiAutoFix(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            try {
                const client = getClient();
                const result = await client.autoFixWiki(knowledgeBaseId);
                return { ok: true, value: result };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Rename or move a document folder with its subtree. */
        async foldersMove(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            const from = typeof request?.from === 'string' ? request.from.trim() : '';
            const to = typeof request?.to === 'string' ? request.to.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            if (from === '')
                return { ok: false, error: 'from is required' };
            if (to === '')
                return { ok: false, error: 'to is required' };
            try {
                const client = getClient();
                const result = await client.moveFolder({ knowledgeBaseId, from, to });
                return { ok: true, value: result };
            }
            catch (error) {
                return failure(error);
            }
        },
        /** Move documents into another knowledge base. */
        /**
         * Move documents into another knowledge base.
         *
         * The service moves them in the background, so the answer carries the
         * task that does it.
         */
        async documentsMoveToBase(request) {
            const knowledgeIds = Array.isArray(request?.knowledgeIds) ? request.knowledgeIds.filter(id => typeof id === 'string' && id !== '') : [];
            const sourceKnowledgeBaseId = typeof request?.sourceKnowledgeBaseId === 'string' ? request.sourceKnowledgeBaseId.trim() : '';
            const targetKnowledgeBaseId = typeof request?.targetKnowledgeBaseId === 'string' ? request.targetKnowledgeBaseId.trim() : '';
            if (knowledgeIds.length === 0)
                return { ok: false, error: 'knowledgeIds is required' };
            if (sourceKnowledgeBaseId === '')
                return { ok: false, error: 'sourceKnowledgeBaseId is required' };
            if (targetKnowledgeBaseId === '')
                return { ok: false, error: 'targetKnowledgeBaseId is required' };
            try {
                const client = getClient();
                const result = await client.moveDocumentsAcrossBases({
                    knowledgeIds,
                    sourceKnowledgeBaseId,
                    targetKnowledgeBaseId,
                    mode: request?.mode === 'reuse_vectors' ? 'reuse_vectors' : 'reparse',
                });
                return {
                    ok: true,
                    value: {
                        taskId: result.taskId,
                        sourceKbId: result.sourceKbId,
                        targetKbId: result.targetKbId,
                        knowledgeCount: result.knowledgeCount,
                        message: result.message,
                    },
                };
            }
            catch (error) {
                return failure(error);
            }
        },
    };
    const guard = makeBridgeGuard(connection);
    /** One JSON route: the guard, the body, and the handler's answer. */
    const jsonRoute = (name, handler) => ({
        kind: 'exact',
        path: `${BRIDGE_PREFIX}/${name}`,
        handler: async (req, res) => {
            if (!guard(req, res))
                return;
            const body = await readJsonBody(req);
            if (body === undefined) {
                writeJson(res, 400, { ok: false, error: 'malformed JSON body' });
                return;
            }
            writeJson(res, 200, await handler(body));
        },
    });
    return [
        {
            kind: 'exact',
            path: `${BRIDGE_PREFIX}/knowledge-bases`,
            handler: async (req, res) => {
                if (!guard(req, res))
                    return;
                writeJson(res, 200, await handlers.knowledgeBases());
            },
        },
        jsonRoute('session-scope', handlers.sessionScope),
        jsonRoute('account', handlers.account),
        jsonRoute('models', handlers.models),
        jsonRoute('documents', handlers.documents),
        jsonRoute('all-documents', handlers.allDocuments),
        jsonRoute('document', handlers.document),
        jsonRoute('chunks', handlers.chunks),
        jsonRoute('chunk-detail', handlers.chunkDetail),
        jsonRoute('chunk-update', handlers.chunkUpdate),
        jsonRoute('chunk-delete', handlers.chunkDelete),
        jsonRoute('chunk-revisions', handlers.chunkRevisions),
        jsonRoute('chunk-revert', handlers.chunkRevert),
        jsonRoute('chunk-question-save', handlers.chunkQuestionSave),
        jsonRoute('chunk-question-delete', handlers.chunkQuestionDelete),
        jsonRoute('chunk-questions-regenerate', handlers.chunkQuestionsRegenerate),
        jsonRoute('wiki-pages', handlers.wikiPages),
        jsonRoute('wiki-index', handlers.wikiIndex),
        jsonRoute('wiki-stats', handlers.wikiStats),
        jsonRoute('wiki-graph', handlers.wikiGraph),
        jsonRoute('wiki-page', handlers.wikiPage),
        jsonRoute('wiki-search', handlers.wikiSearch),
        jsonRoute('gallery', handlers.gallery),
        jsonRoute('graph-search', handlers.graphSearch),
        jsonRoute('upload-url', handlers.uploadUrl),
        jsonRoute('manual-document', handlers.manualDocument),
        jsonRoute('document-update', handlers.documentUpdate),
        jsonRoute('document-delete', handlers.documentDelete),
        jsonRoute('document-reparse', handlers.documentReparse),
        jsonRoute('document-cancel-parse', handlers.documentCancelParse),
        jsonRoute('document-summary', handlers.documentSummary),
        jsonRoute('documents-move', handlers.documentsMove),
        jsonRoute('documents-batch-delete', handlers.documentsBatchDelete),
        jsonRoute('documents-batch-reparse', handlers.documentsBatchReparse),
        jsonRoute('documents-tags', handlers.documentsTags),
        jsonRoute('tags', handlers.tags),
        jsonRoute('tag-create', handlers.tagCreate),
        jsonRoute('tag-delete', handlers.tagDelete),
        jsonRoute('folders', handlers.folders),
        jsonRoute('hybrid-search', handlers.hybridSearch),
        jsonRoute('faq-entries', handlers.faqEntries),
        jsonRoute('faq-entry', handlers.faqEntry),
        jsonRoute('faq-entry-create', handlers.faqEntryCreate),
        jsonRoute('faq-entry-update', handlers.faqEntryUpdate),
        jsonRoute('faq-entries-delete', handlers.faqEntriesDelete),
        jsonRoute('faq-similar-questions', handlers.faqSimilarQuestions),
        jsonRoute('faq-entries-fields', handlers.faqEntriesFields),
        jsonRoute('faq-entries-tags', handlers.faqEntriesTags),
        jsonRoute('faq-import-progress', handlers.faqImportProgress),
        jsonRoute('faq-search', handlers.faqSearch),
        jsonRoute('knowledge-base-create', handlers.knowledgeBaseCreate),
        jsonRoute('knowledge-base-update', handlers.knowledgeBaseUpdate),
        {
            // The reader's own report templates. An empty body lists them;
            // a body with `templates` stores the whole set.
            kind: 'exact',
            path: `${BRIDGE_PREFIX}/report-templates`,
            handler: async (req, res) => {
                if (!guard(req, res))
                    return;
                const body = await readJsonBody(req);
                writeJson(res, 200, await handlers.reportTemplates(body ?? {}));
            },
        },
        jsonRoute('knowledge-base-settings', handlers.knowledgeBaseSettings),
        jsonRoute('knowledge-base-settings-save', handlers.knowledgeBaseSettingsSave),
        // The built-in report prompts, so the panel can show what the
        // service writes before the reader rewrites it.
        jsonRoute('meeting-report-prompts', handlers.reportPrompts),
        jsonRoute('vector-stores', handlers.vectorStores),
        jsonRoute('storage-backends', handlers.storageBackends),
        jsonRoute('knowledge-base-delete', handlers.knowledgeBaseDelete),
        jsonRoute('knowledge-base-duplicate', handlers.knowledgeBaseDuplicate),
        jsonRoute('knowledge-base-profile', handlers.knowledgeBaseProfile),
        jsonRoute('knowledge-base-rebuild', handlers.knowledgeBaseRebuild),
        jsonRoute('wiki-page-create', handlers.wikiPageCreate),
        jsonRoute('wiki-page-update', handlers.wikiPageUpdate),
        jsonRoute('wiki-page-delete', handlers.wikiPageDelete),
        jsonRoute('wiki-revisions', handlers.wikiRevisions),
        jsonRoute('wiki-revert', handlers.wikiRevert),
        jsonRoute('wiki-lint', handlers.wikiLint),
        jsonRoute('wiki-autofix', handlers.wikiAutoFix),
        jsonRoute('folders-move', handlers.foldersMove),
        jsonRoute('documents-move-to-base', handlers.documentsMoveToBase),
        jsonRoute('documents-move-progress', handlers.documentsMoveProgress),
        jsonRoute('knowledge-base-copy', handlers.knowledgeBaseCopy),
        jsonRoute('knowledge-base-copy-progress', handlers.knowledgeBaseCopyProgress),
        {
            // Several documents packed into one ZIP archive. The browser
            // cannot authenticate against the service, so the host streams
            // the archive with the saved credential.
            kind: 'exact',
            path: `${BRIDGE_PREFIX}/documents-batch-download`,
            handler: async (req, res) => {
                if (!guard(req, res))
                    return;
                const body = await readJsonBody(req);
                if (body === undefined) {
                    writeJson(res, 400, { ok: false, error: 'malformed JSON body' });
                    return;
                }
                const knowledgeBaseId = typeof body?.knowledgeBaseId === 'string' ? body.knowledgeBaseId.trim() : '';
                const knowledgeIds = Array.isArray(body?.knowledgeIds) ? body.knowledgeIds.filter(id => typeof id === 'string' && id !== '') : [];
                if (knowledgeBaseId === '') {
                    writeJson(res, 400, { ok: false, error: 'knowledgeBaseId is required' });
                    return;
                }
                if (knowledgeIds.length === 0) {
                    writeJson(res, 400, { ok: false, error: 'knowledgeIds is required' });
                    return;
                }
                try {
                    const client = getClient();
                    const archive = await client.batchDownloadDocuments({ knowledgeBaseId, knowledgeIds });
                    const headers = {
                        'content-type': archive.contentType,
                        'content-length': String(archive.bytes.byteLength),
                        'cache-control': 'private, no-store',
                        'referrer-policy': 'no-referrer',
                    };
                    if (archive.fileName !== '')
                        headers['content-disposition'] = `attachment; filename*=utf-8''${encodeURIComponent(archive.fileName)}`;
                    res.writeHead(200, headers);
                    res.end(Buffer.from(archive.bytes));
                }
                catch (error) {
                    writeJson(res, 200, failure(error));
                }
            },
        },
        {
            // The FAQ entries of an import file. The file travels as the raw
            // request body and the name as a header, so the host reads it
            // and forwards it without a multipart parser in the browser.
            //
            // The file is read here rather than in the browser because the
            // import is a bulk operation: a hundred entries do not fit in a
            // JSON body of the size the other bridge routes accept, and the
            // file is the unit the person picked anyway.
            kind: 'exact',
            path: `${BRIDGE_PREFIX}/faq-entries-import`,
            handler: async (req, res) => {
                if (!guard(req, res))
                    return;
                const knowledgeBaseId = readHeader(req, 'x-cwkb-kb');
                const fileName = readHeader(req, 'x-cwkb-name');
                const mode = readHeader(req, 'x-cwkb-mode') === 'replace' ? 'replace' : 'append';
                if (knowledgeBaseId === '') {
                    writeJson(res, 400, { ok: false, error: 'knowledgeBaseId is required' });
                    return;
                }
                const { bytes, tooLarge } = await readBinaryBody(req);
                if (tooLarge) {
                    writeJson(res, 400, { ok: false, error: 'the import file is larger than 50 MB' });
                    return;
                }
                try {
                    const parsed = parseFaqImport(bytes, fileName);
                    if (parsed.entries.length === 0) {
                        writeJson(res, 200, {
                            ok: false,
                            error: parsed.problems[0] ?? 'the file holds no entries',
                            problems: parsed.problems,
                        });
                        return;
                    }
                    const client = getClient();
                    const result = await client.importFaqEntries({
                        knowledgeBaseId,
                        entries: parsed.entries,
                        mode,
                    });
                    writeJson(res, 200, {
                        ok: true,
                        value: {
                            taskId: result.taskId,
                            total: parsed.entries.length,
                            format: parsed.format,
                            problems: parsed.problems,
                        },
                    });
                }
                catch (error) {
                    writeJson(res, 200, failure(error));
                }
            },
        },
        {
            // The FAQ entries of a knowledge base as a file. The browser
            // cannot authenticate against the service, so the host streams
            // the export with the saved credential and passes the file name
            // on.
            kind: 'exact',
            path: `${BRIDGE_PREFIX}/faq-entries-export`,
            handler: async (req, res) => {
                if (!guard(req, res))
                    return;
                const body = await readJsonBody(req);
                if (body === undefined) {
                    writeJson(res, 400, { ok: false, error: 'malformed JSON body' });
                    return;
                }
                const knowledgeBaseId = typeof body?.knowledgeBaseId === 'string' ? body.knowledgeBaseId.trim() : '';
                if (knowledgeBaseId === '') {
                    writeJson(res, 400, { ok: false, error: 'knowledgeBaseId is required' });
                    return;
                }
                const format = body?.format === 'json' ? 'json' : 'csv';
                try {
                    const client = getClient();
                    const file = await client.exportFaqEntries({ knowledgeBaseId, format });
                    const headers = {
                        'content-type': file.contentType,
                        'content-length': String(file.bytes.byteLength),
                        'cache-control': 'private, no-store',
                        'referrer-policy': 'no-referrer',
                    };
                    if (file.fileName !== '')
                        headers['content-disposition'] = `attachment; filename*=utf-8''${encodeURIComponent(file.fileName)}`;
                    res.writeHead(200, headers);
                    res.end(Buffer.from(file.bytes));
                }
                catch (error) {
                    writeJson(res, 200, failure(error));
                }
            },
        },
        {
            // The original file of a document. The browser cannot authenticate
            // against the service, so the host streams the bytes with the
            // saved credential and passes the file name on.
            kind: 'exact',
            path: `${BRIDGE_PREFIX}/document-file`,
            handler: async (req, res) => {
                if (!guard(req, res))
                    return;
                const body = await readJsonBody(req);
                if (body === undefined) {
                    writeJson(res, 400, { ok: false, error: 'malformed JSON body' });
                    return;
                }
                const knowledgeId = typeof body?.knowledgeId === 'string' ? body.knowledgeId.trim() : '';
                if (knowledgeId === '') {
                    writeJson(res, 400, { ok: false, error: 'knowledgeId is required' });
                    return;
                }
                try {
                    const client = getClient();
                    const file = await client.downloadDocument(knowledgeId);
                    const headers = {
                        'content-type': file.contentType,
                        'content-length': String(file.bytes.byteLength),
                        'cache-control': 'private, no-store',
                        'referrer-policy': 'no-referrer',
                    };
                    if (file.fileName !== '')
                        headers['content-disposition'] = `attachment; filename*=utf-8''${encodeURIComponent(file.fileName)}`;
                    res.writeHead(200, headers);
                    res.end(Buffer.from(file.bytes));
                }
                catch (error) {
                    writeJson(res, 200, failure(error));
                }
            },
        },
        {
            // The bytes of one uploaded file. The browser sends the file as
            // the raw request body and names it in a header, so no multipart
            // parser is needed on this side.
            kind: 'exact',
            path: `${BRIDGE_PREFIX}/upload-file`,
            handler: async (req, res) => {
                if (!guard(req, res))
                    return;
                writeJson(res, 200, await handlers.uploadFile(req));
            },
        },
        {
            // The stored file behind a document or a gallery image. The
            // browser cannot authenticate against the service's file proxy,
            // so the host streams the bytes with the saved credential.
            kind: 'exact',
            path: `${BRIDGE_PREFIX}/file`,
            handler: async (req, res) => {
                if (!guard(req, res))
                    return;
                const body = await readJsonBody(req);
                if (body === undefined) {
                    writeJson(res, 400, { ok: false, error: 'malformed JSON body' });
                    return;
                }
                const filePath = typeof body?.path === 'string' ? body.path.trim() : '';
                if (!STORAGE_PATH.test(filePath)) {
                    writeJson(res, 400, { ok: false, error: 'unsupported storage path' });
                    return;
                }
                try {
                    const client = getClient();
                    const file = await client.fetchFile(filePath);
                    res.writeHead(200, {
                        'content-type': file.contentType,
                        'content-length': String(file.bytes.byteLength),
                        'cache-control': 'private, no-store',
                        'referrer-policy': 'no-referrer',
                    });
                    res.end(Buffer.from(file.bytes));
                }
                catch (error) {
                    writeJson(res, 200, failure(error));
                }
            },
        },
    ];
}
export { BRIDGE_PREFIX };
