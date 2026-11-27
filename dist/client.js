/** Minimal CntokenWorld KB REST client: JSON endpoints plus the SSE chat streams. */
/** Raised for any non-2xx response or transport failure, with the key redacted. */
export class CntokenWorldApiError extends Error {
    status;
    constructor(message, status) {
        super(message);
        this.name = 'CntokenWorldApiError';
        this.status = status;
    }
}
/** Trim a response body for an error message without leaking a whole page. */
function snippet(body) {
    const collapsed = body.replace(/\s+/g, ' ').trim();
    return collapsed.length > 300 ? `${collapsed.slice(0, 300)}…` : collapsed;
}
/** Extract a human-readable reason from CntokenWorld KB's error envelope. */
function reasonOf(body) {
    try {
        const parsed = JSON.parse(body);
        if (typeof parsed.error === 'string')
            return parsed.error;
        if (parsed.error?.message !== undefined)
            return parsed.error.message;
        if (parsed.message !== undefined)
            return parsed.message;
    }
    catch {
        // Fall through to the raw snippet: a proxy may answer with HTML.
    }
    return snippet(body);
}
/**
 * Combine the caller's cancellation with this call's deadline. The tool body
 * must abort when the harness aborts, and a hung backend must not hold a turn
 * open forever. Callers without a caller signal (the plugin page bridge) get
 * the deadline alone.
 */
function deadline(signal, timeoutMs) {
    const ms = typeof timeoutMs === 'number' && Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : 30_000;
    const timeout = AbortSignal.timeout(ms);
    return signal ? AbortSignal.any([signal, timeout]) : timeout;
}
/**
 * The deadline of an upload. A 50 MB file on a slow link needs more than the
 * 30 s the read paths use, so uploads get their own, longer budget.
 * @param {number} requestTimeoutMs - the configured request timeout.
 * @returns {number} the upload timeout in milliseconds.
 */
function uploadTimeoutMs(requestTimeoutMs) {
    const configured = typeof requestTimeoutMs === 'number' && Number.isFinite(requestTimeoutMs) && requestTimeoutMs > 0 ? requestTimeoutMs : 30_000;
    return Math.max(configured, 180_000);
}
export class CntokenWorldClient {    config;
    constructor(config) {
        this.config = config;
    }
    /** Fail fast with a clear hint when the plugin page has no API key yet. */
    requireApiKey() {
        const apiKey = this.config.apiKey;
        if (typeof apiKey !== 'string' || apiKey.trim() === '')
            throw new CntokenWorldApiError('No API key is configured for dsh-cntokenworld-kb. Open the plugin page in the Plugin Manager and save the API key in its settings form.', 401);
        return apiKey;
    }
    headers() {
        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
        };
        if (this.config.apiKey !== undefined)
            headers['X-API-Key'] = this.config.apiKey;
        if (this.config.tenantId !== undefined)
            headers['X-Tenant-ID'] = this.config.tenantId;
        return headers;
    }
    url(path, query) {
        const url = new URL(`${this.config.baseUrl}${path}`);
        if (this.config.resourceUrls === 'public')
            url.searchParams.set('resource_urls', 'public');
        for (const [key, value] of Object.entries(query ?? {})) {
            if (value !== undefined)
                url.searchParams.set(key, String(value));
        }
        return url.toString();
    }
    async fetchJson(path, init, signal) {
        this.requireApiKey();
        const url = this.url(path, init.query);
        let response;
        try {
            response = await fetch(url, {
                method: init.method,
                headers: this.headers(),
                ...init.body === undefined ? {} : { body: JSON.stringify(init.body) },
                signal: deadline(signal, this.config.requestTimeoutMs),
            });
        }
        catch (cause) {
            throw new CntokenWorldApiError(`${init.method} ${path} failed: ${describeTransportFailure(cause, signal)}`);
        }
        const text = await response.text();
        if (!response.ok) {
            throw new CntokenWorldApiError(`${init.method} ${path} failed with HTTP ${response.status}: ${reasonOf(text)}`, response.status);
        }
        try {
            return JSON.parse(text);
        }
        catch {
            throw new CntokenWorldApiError(`${init.method} ${path} returned a non-JSON body: ${snippet(text)}`, response.status);
        }
    }
    /** List the knowledge bases this credential can retrieve from. */
    async listKnowledgeBases(signal) {
        const envelope = await this.fetchJson('/knowledge-bases', { method: 'GET' }, signal);
        return Array.isArray(envelope.data) ? envelope.data : [];
    }
    /** Hybrid (vector + keyword) retrieval across one or more knowledge bases. */
    async search(input, signal) {
        const envelope = await this.fetchJson('/knowledge-search', {
            method: 'POST',
            body: {
                query: input.query,
                ...input.knowledgeBaseIds.length > 0 ? { knowledge_base_ids: input.knowledgeBaseIds } : {},
                ...input.knowledgeIds.length > 0 ? { knowledge_ids: input.knowledgeIds } : {},
            },
        }, signal);
        return Array.isArray(envelope.data) ? envelope.data : [];
    }
    /**
     * One page of the documents stored in a knowledge base, newest first.
     * The panel uses it to show what a knowledge base actually holds.
     */
    async listKnowledge(input, signal) {
        const envelope = await this.fetchJson(`/knowledge-bases/${encodeURIComponent(input.knowledgeBaseId)}/knowledge`, {
            method: 'GET',
            query: {
                page: input.page,
                page_size: input.pageSize,
                ...input.keyword === undefined ? {} : { keyword: input.keyword },
                ...input.folderPath === undefined ? {} : { folder_path: input.folderPath },
            },
        }, signal);
        const documents = Array.isArray(envelope.data) ? envelope.data : [];
        return {
            documents,
            total: typeof envelope.total === 'number' ? envelope.total : documents.length,
            page: typeof envelope.page === 'number' ? envelope.page : input.page,
            pageSize: typeof envelope.page_size === 'number' ? envelope.page_size : input.pageSize,
        };
    }
    /**
     * The wiki pages of a knowledge base, one page at a time. Wiki mode
     * knowledge bases keep their articles beside the documents, so the panel
     * lists them the same way it lists files.
     */
    async listWikiPages(input, signal) {
        const envelope = await this.fetchJson(`/knowledgebase/${encodeURIComponent(input.knowledgeBaseId)}/wiki/pages`, {
            method: 'GET',
            query: {
                page: input.page,
                page_size: input.pageSize,
                ...input.keyword === undefined ? {} : { keyword: input.keyword },
            },
        }, signal);
        const pages = Array.isArray(envelope.pages) ? envelope.pages : [];
        return {
            pages,
            total: typeof envelope.total === 'number' ? envelope.total : pages.length,
            page: typeof envelope.page === 'number' ? envelope.page : input.page,
            pageSize: typeof envelope.page_size === 'number' ? envelope.page_size : input.pageSize,
        };
    }
    /** The wiki index page of a knowledge base: its introduction and its groups. */
    async getWikiIndex(knowledgeBaseId, signal) {
        const envelope = await this.fetchJson(`/knowledgebase/${encodeURIComponent(knowledgeBaseId)}/wiki/index`, { method: 'GET' }, signal);
        return envelope.data ?? envelope;
    }
    /** Wiki counters: page totals per type, link count, orphans, recent edits. */
    async getWikiStats(knowledgeBaseId, signal) {
        const envelope = await this.fetchJson(`/knowledgebase/${encodeURIComponent(knowledgeBaseId)}/wiki/stats`, { method: 'GET' }, signal);
        return envelope.data ?? envelope;
    }
    /** The wiki link graph: nodes per page with their link counts, plus the edges. */
    async getWikiGraph(knowledgeBaseId, signal) {
        const envelope = await this.fetchJson(`/knowledgebase/${encodeURIComponent(knowledgeBaseId)}/wiki/graph`, { method: 'GET' }, signal);
        return envelope.data ?? envelope;
    }
    /** One wiki page, addressed by its slug. */
    async getWikiPage(knowledgeBaseId, slug, signal) {
        const envelope = await this.fetchJson(`/knowledgebase/${encodeURIComponent(knowledgeBaseId)}/wiki/pages/${slug.split('/').map(encodeURIComponent).join('/')}`, { method: 'GET' }, signal);
        return envelope.data ?? envelope;
    }
    /** Full-text search inside the wiki of one knowledge base. */
    async searchWiki(input, signal) {
        const envelope = await this.fetchJson(`/knowledgebase/${encodeURIComponent(input.knowledgeBaseId)}/wiki/search`, {
            method: 'GET',
            query: {
                q: input.keyword,
                page: input.page,
                page_size: input.pageSize,
            },
        }, signal);
        const pages = Array.isArray(envelope.pages) ? envelope.pages : [];
        return {
            pages,
            total: typeof envelope.total === 'number' ? envelope.total : pages.length,
            page: typeof envelope.page === 'number' ? envelope.page : input.page,
            pageSize: typeof envelope.page_size === 'number' ? envelope.page_size : input.pageSize,
        };
    }
    /**
     * The image assets of a knowledge base: the gallery the panel shows.
     * Knowledge bases without images answer with an empty list.
     */
    async listImages(input, signal) {
        const envelope = await this.fetchJson(`/knowledge-bases/${encodeURIComponent(input.knowledgeBaseId)}/images`, {
            method: 'GET',
            query: {
                page: input.page,
                page_size: input.pageSize,
                ...input.keyword === undefined ? {} : { keyword: input.keyword },
            },
        }, signal);
        const images = Array.isArray(envelope.data) ? envelope.data : [];
        return {
            images,
            total: typeof envelope.total === 'number' ? envelope.total : images.length,
            page: typeof envelope.page === 'number' ? envelope.page : input.page,
            pageSize: typeof envelope.page_size === 'number' ? envelope.page_size : input.pageSize,
        };
    }
    /**
     * The entity graph of one knowledge base around a name. Knowledge bases
     * without graph extraction answer 409, which the panel reports as such.
     */
    async graphSearch(input, signal) {
        const envelope = await this.fetchJson(`/knowledge-bases/${encodeURIComponent(input.knowledgeBaseId)}/graph-search`, {
            method: 'POST',
            body: {
                query: input.query,
                ...input.maxNodes === undefined ? {} : { max_nodes: input.maxNodes },
                ...input.maxRelations === undefined ? {} : { max_relations: input.maxRelations },
            },
        }, signal);
        return envelope.data ?? {};
    }
    /**
     * Upload one file into a knowledge base. The service expects a multipart
     * body, so the bytes travel as a Blob and the boundary is left to fetch.
     * The display name is optional: a folder upload sends the relative path
     * so the document keeps its place in the tree.
     * @param {object} input - the upload request.
     * @param {string} input.knowledgeBaseId - the target knowledge base.
     * @param {string} input.fileName - the name shown for the document.
     * @param {Uint8Array} input.bytes - the file content.
     * @param {string} [input.contentType] - the browser's mime type.
     * @param {string} [input.displayName] - the folder-relative path.
     * @param {AbortSignal} [signal] - the caller's cancellation.
     * @returns {Promise<object>} the created document.
     */
    async uploadDocument(input, signal) {
        this.requireApiKey();
        const url = this.url(`/knowledge-bases/${encodeURIComponent(input.knowledgeBaseId)}/knowledge/file`);
        const form = new FormData();
        const bytes = input.bytes instanceof Uint8Array ? input.bytes : new Uint8Array(input.bytes ?? []);
        form.append('file', new Blob([bytes], { type: input.contentType || 'application/octet-stream' }), input.fileName || 'document');
        if (typeof input.displayName === 'string' && input.displayName !== '')
            form.append('fileName', input.displayName);
        let response;
        try {
            response = await fetch(url, {
                method: 'POST',
                // No content-type here: fetch has to add the multipart boundary.
                headers: {
                    'Accept': 'application/json',
                    'X-API-Key': this.config.apiKey,
                    ...this.config.tenantId === undefined ? {} : { 'X-Tenant-ID': this.config.tenantId },
                },
                body: form,
                signal: deadline(signal, uploadTimeoutMs(this.config.requestTimeoutMs)),
            });
        }
        catch (cause) {
            throw new CntokenWorldApiError(`POST /knowledge-bases/${input.knowledgeBaseId}/knowledge/file failed: ${describeTransportFailure(cause, signal)}`);
        }
        const text = await response.text();
        if (!response.ok) {
            throw new CntokenWorldApiError(`POST /knowledge-bases/${input.knowledgeBaseId}/knowledge/file failed with HTTP ${response.status}: ${reasonOf(text)}`, response.status);
        }
        try {
            const envelope = JSON.parse(text);
            return envelope.data ?? envelope;
        }
        catch {
            throw new CntokenWorldApiError(`POST /knowledge-bases/${input.knowledgeBaseId}/knowledge/file returned a non-JSON body: ${snippet(text)}`, response.status);
        }
    }
    /**
     * Import a public web page as a document of a knowledge base.
     * @param {object} input - the import request.
     * @param {string} input.knowledgeBaseId - the target knowledge base.
     * @param {string} input.url - the page to fetch.
     * @param {string} [input.title] - the document title.
     * @param {AbortSignal} [signal] - the caller's cancellation.
     * @returns {Promise<object>} the created document.
     */
    async importUrl(input, signal) {
        const envelope = await this.fetchJson(`/knowledge-bases/${encodeURIComponent(input.knowledgeBaseId)}/knowledge/url`, {
            method: 'POST',
            body: {
                url: input.url,
                ...input.title === undefined || input.title === '' ? {} : { title: input.title },
            },
        }, signal);
        return envelope.data ?? {};
    }
    /**
     * Create a document from Markdown typed in the panel.
     * @param {object} input - the document request.
     * @param {string} input.knowledgeBaseId - the target knowledge base.
     * @param {string} input.title - the document title.
     * @param {string} input.content - the Markdown body.
     * @param {string} [input.status] - `draft` keeps it out of the index.
     * @param {AbortSignal} [signal] - the caller's cancellation.
     * @returns {Promise<object>} the created document.
     */
    async createManualDocument(input, signal) {
        const envelope = await this.fetchJson(`/knowledge-bases/${encodeURIComponent(input.knowledgeBaseId)}/knowledge/manual`, {
            method: 'POST',
            body: {
                title: input.title,
                content: input.content,
                status: input.status === 'draft' ? 'draft' : 'publish',
            },
        }, signal);
        return envelope.data ?? {};
    }
    /**
     * Fetch one stored file through the service's file proxy. The proxy sits
     * beside `/api/v1`, not inside it, so the path is resolved against the
     * service root.
     */
    async fetchFile(filePath, signal) {
        this.requireApiKey();
        const url = new URL(`${this.rootUrl()}/files`);
        url.searchParams.set('file_path', filePath);
        let response;
        try {
            response = await fetch(url.toString(), {
                method: 'GET',
                headers: { 'X-API-Key': this.config.apiKey, ...this.config.tenantId === undefined ? {} : { 'X-Tenant-ID': this.config.tenantId } },
                signal: deadline(signal, this.config.requestTimeoutMs),
            });
        }
        catch (cause) {
            throw new CntokenWorldApiError(`GET /files failed: ${describeTransportFailure(cause, signal)}`);
        }
        if (!response.ok) {
            const text = await response.text();
            throw new CntokenWorldApiError(`GET /files failed with HTTP ${response.status}: ${snippet(text)}`, response.status);
        }
        const bytes = new Uint8Array(await response.arrayBuffer());
        return {
            bytes,
            contentType: response.headers.get('content-type') ?? 'application/octet-stream',
        };
    }
    /** The service root, without the `/api/v1` prefix the business routes carry. */
    rootUrl() {
        return this.config.baseUrl.replace(/\/+$/, '').replace(/\/api\/v\d+$/, '');
    }
    /**
     * Find documents by title or filename. Unlike `search` this spans every
     * knowledge base the credential can see and needs no scope, so it is what
     * answers "where is the document called X".
     */
    async findDocuments(input, signal) {
        const envelope = await this.fetchJson('/knowledge/search', {
            method: 'GET',
            query: { keyword: input.keyword, limit: input.limit },
        }, signal);
        return Array.isArray(envelope.data) ? envelope.data : [];
    }
    /** A document's metadata, including the generated summary CntokenWorld KB stores as `description`. */
    async getDocument(knowledgeId, signal) {
        const envelope = await this.fetchJson(`/knowledge/${encodeURIComponent(knowledgeId)}`, { method: 'GET' }, signal);
        return envelope.data ?? {};
    }
    /** One page of a document's stored chunks, in storage order. */
    async listChunks(input, signal) {
        const envelope = await this.fetchJson(`/chunks/${encodeURIComponent(input.knowledgeId)}`, {
            method: 'GET',
            query: { page: input.page, page_size: input.pageSize },
        }, signal);
        const chunks = Array.isArray(envelope.data) ? envelope.data : [];
        return {
            chunks,
            total: typeof envelope.total === 'number' ? envelope.total : chunks.length,
            page: typeof envelope.page === 'number' ? envelope.page : input.page,
            pageSize: typeof envelope.page_size === 'number' ? envelope.page_size : input.pageSize,
        };
    }
    /** Create a conversation container to hold one or more asked questions. */
    async createSession(title, signal) {
        const envelope = await this.fetchJson('/sessions', {
            method: 'POST',
            body: { title },
        }, signal);
        const id = envelope.data?.id;
        if (typeof id !== 'string' || id === '') {
            throw new CntokenWorldApiError('POST /sessions returned no session id');
        }
        return id;
    }
    /**
     * Ask a question and assemble the streamed answer. `agentId` selects the
     * ReAct pipeline (`/agent-chat`); without it the RAG pipeline answers
     * (`/knowledge-chat`).
     */
    async ask(input, signal) {
        const route = input.agentId === undefined ? 'knowledge-chat' : 'agent-chat';
        const path = `/${route}/${encodeURIComponent(input.sessionId)}`;
        const body = {
            query: input.query,
            channel: 'api',
            ...input.knowledgeBaseIds.length > 0 ? { knowledge_base_ids: input.knowledgeBaseIds } : {},
            ...input.agentId === undefined ? {} : { agent_id: input.agentId, agent_enabled: true },
            ...input.webSearch ? { web_search_enabled: true } : {},
        };
        const combined = deadline(signal, this.config.chatTimeoutMs);
        this.requireApiKey();
        let response;
        try {
            response = await fetch(this.url(path), {
                method: 'POST',
                headers: { ...this.headers(), Accept: 'text/event-stream' },
                body: JSON.stringify(body),
                signal: combined,
            });
        }
        catch (cause) {
            throw new CntokenWorldApiError(`POST ${path} failed: ${describeTransportFailure(cause, signal)}`);
        }
        if (!response.ok) {
            const text = await response.text();
            throw new CntokenWorldApiError(`POST ${path} failed with HTTP ${response.status}: ${reasonOf(text)}`, response.status);
        }
        if (response.body === null) {
            throw new CntokenWorldApiError(`POST ${path} returned no response body`);
        }
        return await assembleStream(response.body, input.sessionId, path, signal);
    }
}
/** Turn an aborted or refused fetch into a message that names the real cause. */
function describeTransportFailure(cause, callerSignal) {
    if (cause instanceof Error && cause.name === 'AbortError') {
        return callerSignal?.aborted ? 'the call was cancelled' : 'the request timed out';
    }
    if (cause instanceof Error && cause.name === 'TimeoutError')
        return 'the request timed out';
    return cause instanceof Error ? cause.message : String(cause);
}
/**
 * Consume CntokenWorld KB's `text/event-stream` and assemble the parts a tool result
 * needs: the answer text, its citations, and the tool names the agent used.
 * Server-side `error` events become a thrown failure so the model is never
 * handed a silently empty answer.
 */
async function assembleStream(body, sessionId, path, callerSignal) {
    const decoder = new TextDecoder();
    const reader = body.getReader();
    const answer = [];
    const toolCalls = [];
    let references = [];
    let resolvedSessionId = sessionId;
    let buffer = '';
    let completed = false;
    const consumeLine = (line) => {
        if (!line.startsWith('data:'))
            return;
        const payload = line.slice(5).trim();
        if (payload === '' || payload === '[DONE]')
            return;
        let event;
        try {
            event = JSON.parse(payload);
        }
        catch {
            return;
        }
        if (typeof event.session_id === 'string' && event.session_id !== '')
            resolvedSessionId = event.session_id;
        switch (event.response_type) {
            case 'answer':
                if (typeof event.content === 'string')
                    answer.push(event.content);
                break;
            case 'references':
                if (Array.isArray(event.knowledge_references))
                    references = event.knowledge_references;
                break;
            case 'tool_call':
                for (const call of event.tool_calls ?? []) {
                    const name = call.function?.name ?? call.name;
                    if (typeof name === 'string' && name !== '' && !toolCalls.includes(name))
                        toolCalls.push(name);
                }
                break;
            case 'error':
                throw new CntokenWorldApiError(`POST ${path} streamed an error: ${event.content ?? 'unknown error'}`);
            case 'complete':
                completed = true;
                break;
            default:
                break;
        }
    };
    try {
        while (!completed) {
            const { done, value } = await reader.read();
            if (done)
                break;
            buffer += decoder.decode(value, { stream: true });
            let newline = buffer.indexOf('\n');
            while (newline >= 0) {
                consumeLine(buffer.slice(0, newline).replace(/\r$/, ''));
                buffer = buffer.slice(newline + 1);
                if (completed)
                    break;
                newline = buffer.indexOf('\n');
            }
        }
        if (!completed && buffer !== '')
            consumeLine(buffer.replace(/\r$/, ''));
    }
    catch (cause) {
        if (cause instanceof CntokenWorldApiError)
            throw cause;
        throw new CntokenWorldApiError(`POST ${path} stream failed: ${describeTransportFailure(cause, callerSignal)}`);
    }
    finally {
        await reader.cancel().catch(() => undefined);
    }
    // CntokenWorld KB ends every answer with a `complete` event. Without it the stream was
    // cut short, and handing the model the partial text would present a truncated
    // answer as a whole one.
    if (!completed) {
        throw new CntokenWorldApiError(`POST ${path} ended before CntokenWorld KB completed the answer; `
            + `${answer.join('').length} character(s) had streamed`);
    }
    return { answer: answer.join(''), references, sessionId: resolvedSessionId, toolCalls };
}
