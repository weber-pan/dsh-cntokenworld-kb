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
 * One optional string field, or undefined when it carries nothing.
 * @param {unknown} value - the raw value.
 * @returns {string|undefined} the trimmed text.
 */
function optionalText(value) {
    if (typeof value !== 'string')
        return undefined;
    const text = value.trim();
    return text === '' ? undefined : text;
}
/**
 * Read the file name a download response announces in its disposition header.
 * The service sends RFC 5987 (`filename*=utf-8''…`), with a plain `filename`
 * as the fallback.
 * @param {string|null} disposition - the content-disposition header.
 * @returns {string} the file name, or an empty string.
 */
function fileNameOf(disposition) {
    if (typeof disposition !== 'string' || disposition === '')
        return '';
    const encoded = /filename\*\s*=\s*([^']*)'([^']*)'([^;]+)/i.exec(disposition);
    if (encoded !== null) {
        try {
            return decodeURIComponent(encoded[3].trim().replace(/^"|"$/g, ''));
        }
        catch {
            return encoded[3].trim().replace(/^"|"$/g, '');
        }
    }
    const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(disposition);
    return plain === null ? '' : plain[1].trim();
}
/**
 * Encode a wiki slug for the wire. Slugs may carry a folder path, so every
 * segment is encoded on its own and the slashes stay readable.
 * @param {string} slug - the wiki slug, for example `concept/中华人民共和国`.
 * @returns {string} the encoded path segment.
 */
function wikiSlugPath(slug) {
    return String(slug ?? '').split('/').filter(part => part !== '').map(encodeURIComponent).join('/');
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
    /**
     * Fail fast when the deployment address is still empty.
     *
     * The plugin ships without a service address, because every deployment
     * lives somewhere else. Until the user fills it in, the calls cannot be
     * built at all, so they report that instead of failing on an invalid URL.
     */
    requireBaseUrl() {
        const baseUrl = this.config.baseUrl;
        if (typeof baseUrl !== 'string' || baseUrl.trim() === '')
            throw new CntokenWorldApiError('No service address is configured for dsh-cntokenworld-kb. Open the plugin page in the Plugin Manager and save the service address in its settings form.', 400);
        return baseUrl;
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
        const url = new URL(`${this.requireBaseUrl()}${path}`);
        if (this.config.resourceUrls === 'public')
            url.searchParams.set('resource_urls', 'public');
        for (const [key, value] of Object.entries(query ?? {})) {
            if (value === undefined)
                continue;
            // A repeated parameter is one key with several values, not one
            // value with commas: the service reads `chunk_type` as a list.
            if (Array.isArray(value)) {
                for (const item of value)
                    url.searchParams.append(key, String(item));
                continue;
            }
            url.searchParams.set(key, String(value));
        }
        return url.toString();
    }
    /**
     * The service origin this client talks to. Failures name it, so a wrong
     * address is visible in the message instead of hidden in a transport code.
     * @returns {string} the origin, or an empty string when it cannot be read.
     */
    serviceOrigin() {
        try {
            const parsed = new URL(this.requireBaseUrl());
            return `${parsed.protocol}//${parsed.host}`;
        }
        catch {
            return '';
        }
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
            throw new CntokenWorldApiError(`${init.method} ${path} failed: ${describeTransportFailure(cause, signal, this.serviceOrigin())}`);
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
    /**
     * A call that may answer without a body. The wiki delete answers 204,
     * which JSON parsing would reject, so the body is optional here.
     */
    async fetchEmpty(path, init, signal) {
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
            throw new CntokenWorldApiError(`${init.method} ${path} failed: ${describeTransportFailure(cause, signal, this.serviceOrigin())}`);
        }
        const text = await response.text();
        if (!response.ok) {
            throw new CntokenWorldApiError(`${init.method} ${path} failed with HTTP ${response.status}: ${reasonOf(text)}`, response.status);
        }
        if (text.trim() === '')
            return {};
        try {
            return JSON.parse(text);
        }
        catch {
            return { raw: text };
        }
    }
    /** List the knowledge bases this credential can retrieve from. */
    async listKnowledgeBases(signal) {
        const envelope = await this.fetchJson('/knowledge-bases', { method: 'GET' }, signal);
        return Array.isArray(envelope.data) ? envelope.data : [];
    }
    /**
     * The signed-in workspace and what it may store.
     *
     * The service reports the storage quota of the tenant and how much of it
     * the documents already take, which is the one number the panel cannot
     * work out on its own.
     * @param {AbortSignal} [signal] - cancels the request.
     * @returns {Promise<{tenantName: string, userName: string, storageQuota: number, storageUsed: number}>} the account.
     */
    async getAccount(signal) {
        const envelope = await this.fetchJson('/auth/me', { method: 'GET' }, signal);
        const data = envelope.data ?? {};
        const tenant = data.tenant ?? {};
        return {
            tenantName: typeof tenant.name === 'string' ? tenant.name : '',
            userName: typeof data.user?.username === 'string' ? data.user.username : '',
            storageQuota: Number.isFinite(tenant.storage_quota) ? tenant.storage_quota : 0,
            storageUsed: Number.isFinite(tenant.storage_used) ? tenant.storage_used : 0,
        };
    }
    /**
     * The models this credential may use.
     *
     * A knowledge base without an embedding model cannot turn a document into
     * vectors, so the service refuses to parse it. The panel needs this list
     * to let the user pick one when a base is created or repaired.
     * @param {AbortSignal} [signal] - cancels the request.
     * @returns {Promise<Array<{id: string, name: string, type: string}>>} the models.
     */
    async listModels(signal) {
        const envelope = await this.fetchJson('/models', { method: 'GET' }, signal);
        const list = Array.isArray(envelope.data) ? envelope.data : [];
        return list
            .filter(model => model && typeof model === 'object' && typeof model.id === 'string')
            .map(model => ({
                id: model.id,
                name: typeof model.name === 'string' ? model.name : model.id,
                displayName: typeof model.display_name === 'string' ? model.display_name : '',
                type: typeof model.type === 'string' ? model.type : '',
                source: typeof model.source === 'string' ? model.source : '',
                status: typeof model.status === 'string' ? model.status : '',
                isDefault: model.is_default === true,
                supportsVision: model.parameters?.supports_vision === true,
            }));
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
                ...input.folderRecursive === true ? { folder_recursive: 'true' } : {},
                ...input.tagIds === undefined || input.tagIds.length === 0 ? {} : { tag_ids: input.tagIds.join(',') },
                ...input.parseStatus === undefined || input.parseStatus === '' ? {} : { parse_status: input.parseStatus },
                ...input.fileType === undefined || input.fileType === '' ? {} : { file_type: input.fileType },
                ...input.sortBy === undefined ? {} : { sort_by: input.sortBy },
                ...input.sortOrder === undefined ? {} : { sort_order: input.sortOrder },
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
     * Create one wiki page. The wiki service answers with the bare page
     * object, not with the success envelope the rest of the API uses.
     */
    async createWikiPage(input, signal) {
        const envelope = await this.fetchJson(`/knowledgebase/${encodeURIComponent(input.knowledgeBaseId)}/wiki/pages`, {
            method: 'POST',
            body: {
                slug: input.slug,
                title: input.title,
                content: input.content,
                ...input.summary === undefined ? {} : { summary: input.summary },
                ...input.pageType === undefined ? {} : { page_type: input.pageType },
                ...input.status === undefined ? {} : { status: input.status },
            },
        }, signal);
        return envelope.data ?? envelope;
    }
    /**
     * Update one wiki page. Passing the version turns the write into an
     * optimistic lock: the service answers 409 when the page moved on.
     */
    async updateWikiPage(input, signal) {
        const envelope = await this.fetchJson(`/knowledgebase/${encodeURIComponent(input.knowledgeBaseId)}/wiki/pages/${wikiSlugPath(input.slug)}`, {
            method: 'PUT',
            body: {
                ...input.title === undefined ? {} : { title: input.title },
                ...input.content === undefined ? {} : { content: input.content },
                ...input.summary === undefined ? {} : { summary: input.summary },
                ...input.pageType === undefined ? {} : { page_type: input.pageType },
                ...input.status === undefined ? {} : { status: input.status },
                ...input.aliases === undefined ? {} : { aliases: input.aliases },
                ...input.version === undefined ? {} : { version: input.version },
            },
        }, signal);
        return envelope.data ?? envelope;
    }
    /** Delete one wiki page; the service answers 204 without a body. */
    async deleteWikiPage(input, signal) {
        await this.fetchEmpty(`/knowledgebase/${encodeURIComponent(input.knowledgeBaseId)}/wiki/pages/${wikiSlugPath(input.slug)}`, { method: 'DELETE' }, signal);
        return { deleted: true };
    }
    /** The revision list of one wiki page. */
    async listWikiRevisions(input, signal) {
        const envelope = await this.fetchJson(`/knowledgebase/${encodeURIComponent(input.knowledgeBaseId)}/wiki/revisions/${wikiSlugPath(input.slug)}`, { method: 'GET' }, signal);
        const data = envelope.data ?? envelope;
        return {
            revisions: Array.isArray(data?.revisions) ? data.revisions : [],
            total: typeof data?.total === 'number' ? data.total : 0,
            currentVersion: typeof data?.current_version === 'number' ? data.current_version : 0,
        };
    }
    /** Roll one wiki page back to an earlier revision. */
    async revertWikiPage(input, signal) {
        const envelope = await this.fetchJson(`/knowledgebase/${encodeURIComponent(input.knowledgeBaseId)}/wiki/revert`, {
            method: 'POST',
            body: { slug: input.slug, version: input.version },
        }, signal);
        return envelope.data ?? envelope;
    }
    /** The link report of a wiki: orphans, broken links, health score. */
    async lintWiki(knowledgeBaseId, signal) {
        const envelope = await this.fetchJson(`/knowledgebase/${encodeURIComponent(knowledgeBaseId)}/wiki/lint`, { method: 'GET' }, signal);
        const data = envelope.data ?? envelope;
        return {
            issues: Array.isArray(data?.issues) ? data.issues : [],
            healthScore: typeof data?.health_score === 'number' ? data.health_score : null,
            stats: data?.stats ?? null,
            summary: data?.summary ?? null,
        };
    }
    /** Let the service repair the wiki issues it can fix on its own. */
    async autoFixWiki(knowledgeBaseId, signal) {
        const envelope = await this.fetchJson(`/knowledgebase/${encodeURIComponent(knowledgeBaseId)}/wiki/auto-fix`, { method: 'POST', body: {} }, signal);
        const data = envelope.data ?? envelope;
        return { fixed: typeof data?.fixed === 'number' ? data.fixed : 0, message: String(data?.message ?? '') };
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
            throw new CntokenWorldApiError(`POST /knowledge-bases/${input.knowledgeBaseId}/knowledge/file failed: ${describeTransportFailure(cause, signal, this.serviceOrigin())}`);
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
     * One knowledge base with its full configuration. The panel shows the
     * counters and the capabilities of the base it opened.
     */
    async getKnowledgeBase(knowledgeBaseId, signal) {
        const envelope = await this.fetchJson(`/knowledge-bases/${encodeURIComponent(knowledgeBaseId)}`, { method: 'GET' }, signal);
        return envelope.data ?? {};
    }
    /**
     * Create a knowledge base.
     *
     * The embedding model belongs to the base: without it the service cannot
     * turn the uploaded documents into vectors and every parse fails with
     * "model ID cannot be empty". The summary model drives the generated
     * knowledge base profile.
     * @param {object} input - the base to create.
     * @param {AbortSignal} [signal] - cancels the request.
     * @returns {Promise<object>} the new base.
     */
    async createKnowledgeBase(input, signal) {
        const embeddingModelId = optionalText(input.embeddingModelId);
        const summaryModelId = optionalText(input.summaryModelId);
        const envelope = await this.fetchJson('/knowledge-bases', {
            method: 'POST',
            body: {
                name: input.name,
                ...input.description === undefined || input.description === '' ? {} : { description: input.description },
                ...embeddingModelId === undefined ? {} : { embedding_model_id: embeddingModelId },
                ...summaryModelId === undefined ? {} : { summary_model_id: summaryModelId },
            },
        }, signal);
        return envelope.data ?? {};
    }
    /**
     * Rename a knowledge base, change its description, repair its models or
     * change the way its documents are parsed.
     *
     * The service only accepts the model ids on the partial update, so the
     * full update is used here as well: it ignores the fields it does not
     * know and keeps the others.
     *
     * The six parse configurations travel under the names the service uses.
     * A configuration the caller leaves alone is not sent at all, so an
     * untouched knob never changes.
     * @param {object} input - the fields to change.
     * @param {string} input.knowledgeBaseId - the knowledge base to change.
     * @param {string} [input.name] - the new name.
     * @param {string} [input.description] - the new description.
     * @param {string} [input.embeddingModelId] - the new embedding model.
     * @param {string} [input.summaryModelId] - the new summary model.
     * @param {object} [input.chunkingConfig] - the chunking configuration.
     * @param {object} [input.extractConfig] - the extraction configuration.
     * @param {object} [input.questionGenerationConfig] - the question generation configuration.
     * @param {object} [input.imageProcessingConfig] - the image and OCR configuration.
     * @param {object} [input.asrConfig] - the audio and ASR configuration.
     * @param {object} [input.autoTagConfig] - the automatic tagging configuration.
     * @param {AbortSignal} [signal] - cancels the request.
     * @returns {Promise<object>} the changed base.
     */
    async updateKnowledgeBase(input, signal) {
        const embeddingModelId = optionalText(input.embeddingModelId);
        const summaryModelId = optionalText(input.summaryModelId);
        const envelope = await this.fetchJson(`/knowledge-bases/${encodeURIComponent(input.knowledgeBaseId)}`, {
            method: 'PATCH',
            body: {
                ...input.name === undefined ? {} : { name: input.name },
                ...input.description === undefined ? {} : { description: input.description },
                ...embeddingModelId === undefined ? {} : { embedding_model_id: embeddingModelId },
                ...summaryModelId === undefined ? {} : { summary_model_id: summaryModelId },
                ...input.chunkingConfig === undefined ? {} : { chunking_config: input.chunkingConfig },
                ...input.extractConfig === undefined ? {} : { extract_config: input.extractConfig },
                ...input.questionGenerationConfig === undefined ? {} : { question_generation_config: input.questionGenerationConfig },
                ...input.imageProcessingConfig === undefined ? {} : { image_processing_config: input.imageProcessingConfig },
                ...input.asrConfig === undefined ? {} : { asr_config: input.asrConfig },
                ...input.autoTagConfig === undefined ? {} : { auto_tag_config: input.autoTagConfig },
            },
        }, signal);
        return envelope.data ?? {};
    }
    /** Delete a knowledge base together with everything it holds. */
    async deleteKnowledgeBase(knowledgeBaseId, signal) {
        const envelope = await this.fetchJson(`/knowledge-bases/${encodeURIComponent(knowledgeBaseId)}`, { method: 'DELETE' }, signal);
        return envelope.data ?? envelope;
    }
    /** Copy a knowledge base: the copy keeps the settings, not the content. */
    async duplicateKnowledgeBase(knowledgeBaseId, signal) {
        const envelope = await this.fetchJson(`/knowledge-bases/${encodeURIComponent(knowledgeBaseId)}/duplicate`, { method: 'POST', body: {} }, signal);
        return envelope.data ?? {};
    }
    /** Ask the service to write a fresh AI description for the knowledge base. */
    async regenerateKnowledgeBaseProfile(knowledgeBaseId, signal) {
        const envelope = await this.fetchJson(`/knowledge-bases/${encodeURIComponent(knowledgeBaseId)}/profile/generate`, { method: 'POST', body: {} }, signal);
        return envelope.data ?? {};
    }
    /** Rebuild the whole index of a knowledge base. */
    async rebuildKnowledgeBaseIndex(knowledgeBaseId, signal) {
        const envelope = await this.fetchJson(`/knowledge-bases/${encodeURIComponent(knowledgeBaseId)}/rebuild-index`, { method: 'POST', body: {} }, signal);
        return envelope.data ?? {};
    }
    /**
     * Change a document: its title, its description or the folder it lives
     * in. The service only applies the fields the body carries.
     */
    async updateDocument(input, signal) {
        const envelope = await this.fetchJson(`/knowledge/${encodeURIComponent(input.knowledgeId)}`, {
            method: 'PUT',
            body: {
                ...input.title === undefined ? {} : { title: input.title },
                ...input.description === undefined ? {} : { description: input.description },
            },
        }, signal);
        return envelope.data ?? {};
    }
    /** Delete a document. The service answers with the task that does it. */
    async deleteDocument(knowledgeId, signal) {
        const envelope = await this.fetchJson(`/knowledge/${encodeURIComponent(knowledgeId)}`, { method: 'DELETE' }, signal);
        return envelope.data ?? envelope;
    }
    /** Parse a document again, for instance after its settings changed. */
    async reparseDocument(knowledgeId, signal) {
        const envelope = await this.fetchJson(`/knowledge/${encodeURIComponent(knowledgeId)}/reparse`, { method: 'POST', body: {} }, signal);
        return envelope.data ?? {};
    }
    /** Stop the parser of a document that is still working. */
    async cancelDocumentParse(knowledgeId, signal) {
        const envelope = await this.fetchJson(`/knowledge/${encodeURIComponent(knowledgeId)}/cancel-parse`, { method: 'POST', body: {} }, signal);
        return envelope.data ?? {};
    }
    /** Let the service write a fresh summary of the document. */
    async regenerateDocumentSummary(knowledgeId, signal) {
        const envelope = await this.fetchJson(`/knowledge/${encodeURIComponent(knowledgeId)}/regenerate-summary`, { method: 'POST', body: {} }, signal);
        return envelope.data ?? {};
    }
    /**
     * The original file of a document. The service answers with the file
     * itself and its name, which the browser cannot ask for on its own.
     */
    async downloadDocument(knowledgeId, signal) {
        this.requireApiKey();
        const url = this.url(`/knowledge/${encodeURIComponent(knowledgeId)}/download`);
        let response;
        try {
            response = await fetch(url, {
                method: 'GET',
                headers: { 'X-API-Key': this.config.apiKey, ...this.config.tenantId === undefined ? {} : { 'X-Tenant-ID': this.config.tenantId } },
                signal: deadline(signal, this.config.requestTimeoutMs),
            });
        }
        catch (cause) {
            throw new CntokenWorldApiError(`GET /knowledge/${knowledgeId}/download failed: ${describeTransportFailure(cause, signal, this.serviceOrigin())}`);
        }
        if (!response.ok) {
            const text = await response.text();
            throw new CntokenWorldApiError(`GET /knowledge/${knowledgeId}/download failed with HTTP ${response.status}: ${reasonOf(text)}`, response.status);
        }
        return {
            bytes: new Uint8Array(await response.arrayBuffer()),
            contentType: response.headers.get('content-type') ?? 'application/octet-stream',
            fileName: fileNameOf(response.headers.get('content-disposition')),
        };
    }
    /**
     * Move documents into a folder of their knowledge base. The service
     * names the folder by its path.
     */
    async moveDocumentsToFolder(input, signal) {
        const envelope = await this.fetchJson('/knowledge/folder', {
            method: 'POST',
            body: {
                kb_id: input.knowledgeBaseId,
                knowledge_ids: input.knowledgeIds,
                folder_path: input.folderPath,
            },
        }, signal);
        return envelope.data ?? {};
    }
    /**
     * Pack several documents of one knowledge base into one ZIP file. The
     * service names the archive itself, so the browser only needs bytes.
     */
    async batchDownloadDocuments(input, signal) {
        this.requireApiKey();
        const url = this.url(`/knowledge-bases/${encodeURIComponent(input.knowledgeBaseId)}/knowledge/batch-download`);
        let response;
        try {
            response = await fetch(url, {
                method: 'POST',
                headers: { 'X-API-Key': this.config.apiKey, 'Content-Type': 'application/json', ...this.config.tenantId === undefined ? {} : { 'X-Tenant-ID': this.config.tenantId } },
                body: JSON.stringify({ ids: input.knowledgeIds }),
                signal: deadline(signal, uploadTimeoutMs(this.config.requestTimeoutMs)),
            });
        }
        catch (cause) {
            throw new CntokenWorldApiError(`POST /knowledge-bases/${input.knowledgeBaseId}/knowledge/batch-download failed: ${describeTransportFailure(cause, signal, this.serviceOrigin())}`);
        }
        if (!response.ok) {
            const text = await response.text();
            throw new CntokenWorldApiError(`POST /knowledge-bases/${input.knowledgeBaseId}/knowledge/batch-download failed with HTTP ${response.status}: ${reasonOf(text)}`, response.status);
        }
        return {
            bytes: new Uint8Array(await response.arrayBuffer()),
            contentType: response.headers.get('content-type') ?? 'application/zip',
            fileName: fileNameOf(response.headers.get('content-disposition')) || `documents-${Date.now()}.zip`,
        };
    }
    /**
     * Rename or move a document folder. The service moves the whole subtree
     * and merges into the target when it already exists.
     */
    async moveFolder(input, signal) {
        const envelope = await this.fetchJson(`/knowledge-bases/${encodeURIComponent(input.knowledgeBaseId)}/knowledge/folders`, {
            method: 'PUT',
            body: { from: input.from, to: input.to },
        }, signal);
        const data = envelope.data ?? envelope;
        return {
            movedCount: typeof data?.moved_count === 'number' ? data.moved_count : 0,
            folderPath: String(data?.folder_path ?? input.to),
        };
    }
    /** Move documents into another knowledge base of the same space. */
    async moveDocumentsAcrossBases(input, signal) {
        const envelope = await this.fetchJson('/knowledge/move', {
            method: 'POST',
            body: {
                knowledge_ids: input.knowledgeIds,
                source_kb_id: input.sourceKnowledgeBaseId,
                target_kb_id: input.targetKnowledgeBaseId,
                mode: input.mode === 'reuse_vectors' ? 'reuse_vectors' : 'reparse',
            },
        }, signal);
        return envelope.data ?? envelope;
    }
    /** Delete several documents of one knowledge base in a single request. */    async batchDeleteDocuments(input, signal) {
        const envelope = await this.fetchJson('/knowledge/batch-delete', {
            method: 'POST',
            body: {
                ...input.knowledgeBaseId === undefined ? {} : { kb_id: input.knowledgeBaseId },
                ids: input.knowledgeIds,
            },
        }, signal);
        return envelope.data ?? envelope;
    }
    /** Parse several documents again in one request. */
    async batchReparseDocuments(input, signal) {
        const envelope = await this.fetchJson('/knowledge/batch-reparse', {
            method: 'POST',
            body: {
                ...input.knowledgeBaseId === undefined ? {} : { kb_id: input.knowledgeBaseId },
                ids: input.knowledgeIds,
            },
        }, signal);
        return envelope.data ?? envelope;
    }
    /**
     * Attach tags to documents. The service replaces the tag set of every
     * document the request names.
     */
    async assignTags(input, signal) {
        const envelope = await this.fetchJson('/knowledge/tags', {
            method: 'PUT',
            body: {
                ...input.knowledgeBaseId === undefined ? {} : { kb_id: input.knowledgeBaseId },
                knowledge_ids: input.knowledgeIds,
                tag_ids: input.tagIds,
            },
        }, signal);
        return envelope.data ?? envelope;
    }
    /**
     * The tags of a knowledge base with the counters of every tag.
     *
     * The service pages the tag list and answers with one page of it, so the
     * first page alone would hide every tag past the twentieth from the
     * picker. This walks the pages until the service has nothing left.
     * @param {string} knowledgeBaseId - the knowledge base to read.
     * @param {object} [options] - `keyword` narrows the list.
     * @param {AbortSignal} [signal] - cancels the request.
     * @returns {Promise<{tags: object[], total: number}>} the tags and their count.
     */
    async listTags(knowledgeBaseId, options = {}, signal) {
        // The second argument used to be the signal, so an old caller must
        // keep working: a signal is recognised by what it can do.
        const given = options ?? {};
        const isSignal = typeof given === 'object' && typeof given.addEventListener === 'function';
        const source = isSignal ? {} : given;
        const keyword = typeof source.keyword === 'string' ? source.keyword.trim() : '';
        const cancel = isSignal ? given : signal;
        const pageSize = 50;
        const tags = [];
        let total = 0;
        for (let page = 1; page <= 20; page += 1) {
            const envelope = await this.fetchJson(`/knowledge-bases/${encodeURIComponent(knowledgeBaseId)}/tags`, {
                method: 'GET',
                query: {
                    page,
                    page_size: pageSize,
                    ...keyword === '' ? {} : { keyword },
                },
            }, cancel);
            const pageTags = Array.isArray(envelope.data?.data) ? envelope.data.data : (Array.isArray(envelope.data) ? envelope.data : []);
            total = typeof envelope.data?.total === 'number' ? envelope.data.total : pageTags.length;
            tags.push(...pageTags);
            if (pageTags.length < pageSize || tags.length >= total)
                break;
        }
        return { tags, total };
    }
    /** Create a tag in a knowledge base. */
    async createTag(input, signal) {
        const envelope = await this.fetchJson(`/knowledge-bases/${encodeURIComponent(input.knowledgeBaseId)}/tags`, {
            method: 'POST',
            body: {
                name: input.name,
                ...input.color === undefined || input.color === '' ? {} : { color: input.color },
            },
        }, signal);
        return envelope.data ?? {};
    }
    /** Delete a tag that no document uses any more. */
    async deleteTag(input, signal) {
        const envelope = await this.fetchJson(`/knowledge-bases/${encodeURIComponent(input.knowledgeBaseId)}/tags/${encodeURIComponent(input.tagId)}`, { method: 'DELETE' }, signal);
        return envelope.data ?? envelope;
    }
    /** The folders of a knowledge base with the documents each of them holds. */
    async listFolders(knowledgeBaseId, signal) {
        const envelope = await this.fetchJson(`/knowledge-bases/${encodeURIComponent(knowledgeBaseId)}/knowledge/folders`, { method: 'GET' }, signal);
        const folders = Array.isArray(envelope.data?.folders) ? envelope.data.folders : [];
        return {
            folders,
            rootDocumentCount: typeof envelope.data?.root_document_count === 'number' ? envelope.data.root_document_count : 0,
            totalDocumentCount: typeof envelope.data?.total_document_count === 'number' ? envelope.data.total_document_count : 0,
        };
    }
    /**
     * Hybrid retrieval inside one knowledge base: the vector and the keyword
     * index answer together and the chunks come back with their score.
     */
    async hybridSearch(input, signal) {
        const envelope = await this.fetchJson(`/knowledge-bases/${encodeURIComponent(input.knowledgeBaseId)}/hybrid-search`, {
            method: 'POST',
            body: {
                query_text: input.query,
                ...input.topK === undefined ? {} : { match_count: Math.min(Math.max(Number(input.topK) || 1, 1), 30) },
            },
        }, signal);
        const rows = Array.isArray(envelope.data) ? envelope.data : [];
        const hits = rows.map(row => ({
            id: row.id,
            content: row.content ?? '',
            knowledgeId: row.knowledge_id,
            chunkIndex: row.chunk_index,
            title: row.knowledge_title ?? row.knowledge_filename ?? row.title ?? '',
            fileName: row.knowledge_filename ?? row.file_name ?? '',
            score: row.score ?? 0,
            matchType: row.match_type ?? 0,
            startAt: row.start_at,
            endAt: row.end_at,
            metadata: row.metadata ?? null,
        }));
        return {
            hits,
            total: typeof envelope.total === 'number' ? envelope.total : hits.length,
        };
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
            throw new CntokenWorldApiError(`GET /files failed: ${describeTransportFailure(cause, signal, this.serviceOrigin())}`);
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
        return this.requireBaseUrl().replace(/\/+$/, '').replace(/\/api\/v\d+$/, '');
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
    /**
     * One page of a document's stored chunks, in storage order.
     *
     * The service answers with the text chunks only unless the caller asks
     * for others, so a panel that shows every kind of chunk names the types
     * it wants.
     * @param {object} input - the list request.
     * @param {string} input.knowledgeId - the document to read.
     * @param {number} input.page - the page number, counted from one.
     * @param {number} input.pageSize - how many chunks one page holds.
     * @param {string[]} [input.chunkTypes] - the chunk types to read.
     * @param {AbortSignal} [signal] - cancels the request.
     * @returns {Promise<{chunks: object[], total: number, page: number, pageSize: number}>} the page.
     */
    async listChunks(input, signal) {
        const envelope = await this.fetchJson(`/chunks/${encodeURIComponent(input.knowledgeId)}`, {
            method: 'GET',
            query: {
                page: input.page,
                page_size: input.pageSize,
                ...input.chunkTypes === undefined || input.chunkTypes.length === 0 ? {} : { chunk_type: input.chunkTypes },
            },
        }, signal);
        const chunks = Array.isArray(envelope.data) ? envelope.data : [];
        return {
            chunks,
            total: typeof envelope.total === 'number' ? envelope.total : chunks.length,
            page: typeof envelope.page === 'number' ? envelope.page : input.page,
            pageSize: typeof envelope.page_size === 'number' ? envelope.page_size : input.pageSize,
        };
    }
    /**
     * One chunk in full, addressed by its own id.
     *
     * The chunk list carries a preview, so a chunk that is about to be edited
     * is read again: the editor needs the whole body and the revision number
     * the service checks the write against.
     * @param {string} chunkId - the chunk to read.
     * @param {AbortSignal} [signal] - cancels the request.
     * @returns {Promise<object>} the chunk.
     */
    async getChunk(chunkId, signal) {
        const envelope = await this.fetchJson(`/chunks/by-id/${encodeURIComponent(chunkId)}`, { method: 'GET' }, signal);
        return envelope.data ?? {};
    }
    /**
     * Change one chunk: its body, whether it takes part in retrieval, or both.
     *
     * The service checks `expectedRevision` against the chunk it has, so a
     * stale editor is refused instead of overwriting somebody else's change.
     * @param {object} input - the change.
     * @param {string} input.knowledgeId - the document the chunk belongs to.
     * @param {string} input.chunkId - the chunk to change.
     * @param {string} [input.content] - the new body.
     * @param {boolean} [input.isEnabled] - whether the chunk joins retrieval.
     * @param {number} [input.expectedRevision] - the revision the editor read.
     * @param {AbortSignal} [signal] - cancels the request.
     * @returns {Promise<object>} the changed chunk.
     */
    async updateChunk(input, signal) {
        const envelope = await this.fetchJson(`/chunks/${encodeURIComponent(input.knowledgeId)}/${encodeURIComponent(input.chunkId)}`, {
            method: 'PUT',
            body: {
                ...input.content === undefined ? {} : { content: input.content },
                ...input.isEnabled === undefined ? {} : { is_enabled: input.isEnabled },
                ...input.expectedRevision === undefined ? {} : { expected_revision: input.expectedRevision },
            },
        }, signal);
        return envelope.data ?? envelope;
    }
    /** Delete one chunk of a document. */
    async deleteChunk(input, signal) {
        const envelope = await this.fetchJson(`/chunks/${encodeURIComponent(input.knowledgeId)}/${encodeURIComponent(input.chunkId)}`, { method: 'DELETE' }, signal);
        return envelope.data ?? envelope;
    }
    /**
     * The revisions a chunk had before the current one.
     * @param {object} input - the request.
     * @param {string} input.knowledgeId - the document the chunk belongs to.
     * @param {string} input.chunkId - the chunk to read.
     * @param {AbortSignal} [signal] - cancels the request.
     * @returns {Promise<{revisions: object[]}>} the revisions, newest first.
     */
    async listChunkRevisions(input, signal) {
        const envelope = await this.fetchJson(`/chunks/${encodeURIComponent(input.knowledgeId)}/${encodeURIComponent(input.chunkId)}/revisions`, { method: 'GET' }, signal);
        const data = envelope.data ?? envelope;
        return { revisions: Array.isArray(data) ? data : [] };
    }
    /**
     * Roll one chunk back to an earlier revision.
     *
     * The rollback is a new revision of its own, so the history keeps the
     * version that was replaced.
     * @param {object} input - the request.
     * @param {string} input.knowledgeId - the document the chunk belongs to.
     * @param {string} input.chunkId - the chunk to roll back.
     * @param {number} input.revision - the revision to restore.
     * @param {number} [input.expectedRevision] - the revision the editor read.
     * @param {AbortSignal} [signal] - cancels the request.
     * @returns {Promise<object>} the chunk after the rollback.
     */
    async revertChunk(input, signal) {
        const envelope = await this.fetchJson(`/chunks/${encodeURIComponent(input.knowledgeId)}/${encodeURIComponent(input.chunkId)}/revert`, {
            method: 'POST',
            body: {
                revision: input.revision,
                ...input.expectedRevision === undefined ? {} : { expected_revision: input.expectedRevision },
            },
        }, signal);
        return envelope.data ?? envelope;
    }
    /**
     * Add one generated question to a chunk, or change one that is already
     * there. An empty question id creates a new question.
     * @param {object} input - the request.
     * @param {string} input.chunkId - the chunk the question belongs to.
     * @param {string} input.question - the question itself.
     * @param {string} [input.questionId] - the question to change.
     * @param {AbortSignal} [signal] - cancels the request.
     * @returns {Promise<object>} the question the service stored.
     */
    async upsertChunkQuestion(input, signal) {
        const envelope = await this.fetchJson(`/chunks/by-id/${encodeURIComponent(input.chunkId)}/questions`, {
            method: 'PUT',
            body: {
                question_id: input.questionId ?? '',
                question: input.question,
            },
        }, signal);
        return envelope.data ?? {};
    }
    /**
     * Remove one generated question from a chunk.
     *
     * The service takes the question id in the body, because a DELETE with a
     * body is the only way it tells which question is meant.
     * @param {object} input - the request.
     * @param {string} input.chunkId - the chunk the question belongs to.
     * @param {string} input.questionId - the question to remove.
     * @param {AbortSignal} [signal] - cancels the request.
     * @returns {Promise<object>} the service's answer.
     */
    async deleteChunkQuestion(input, signal) {
        const envelope = await this.fetchJson(`/chunks/by-id/${encodeURIComponent(input.chunkId)}/questions`, {
            method: 'DELETE',
            body: { question_id: input.questionId },
        }, signal);
        return envelope.data ?? envelope;
    }
    /**
     * Let the service write a fresh set of questions for a chunk.
     * @param {string} chunkId - the chunk to write the questions for.
     * @param {AbortSignal} [signal] - cancels the request.
     * @returns {Promise<object[]>} the questions the service wrote.
     */
    async regenerateChunkQuestions(chunkId, signal) {
        const envelope = await this.fetchJson(`/chunks/by-id/${encodeURIComponent(chunkId)}/questions/regenerate`, { method: 'POST', body: {} }, signal);
        return Array.isArray(envelope.data) ? envelope.data : [];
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
            throw new CntokenWorldApiError(`POST ${path} failed: ${describeTransportFailure(cause, signal, this.serviceOrigin())}`);
        }
        if (!response.ok) {
            const text = await response.text();
            throw new CntokenWorldApiError(`POST ${path} failed with HTTP ${response.status}: ${reasonOf(text)}`, response.status);
        }
        if (response.body === null) {
            throw new CntokenWorldApiError(`POST ${path} returned no response body`);
        }
        return await assembleStream(response.body, input.sessionId, path, signal, this.serviceOrigin());
    }
}
/** Turn an aborted or refused fetch into a message that names the real cause. */
/**
 * Describe a transport failure in words a reader can act on. The target is
 * named, because "fetch failed" alone never says whether the service is
 * down, the address is wrong, or the request simply timed out.
 * @param {unknown} cause - the thrown error.
 * @param {AbortSignal} [callerSignal] - the caller's cancellation.
 * @param {string} [target] - the service origin the call was addressed to.
 * @returns {string} the failure in one sentence.
 */
function describeTransportFailure(cause, callerSignal, target) {
    const where = typeof target === 'string' && target !== '' ? ` at ${target}` : '';
    if (cause instanceof Error && cause.name === 'AbortError') {
        return callerSignal?.aborted ? 'the call was cancelled' : `the request${where} timed out`;
    }
    if (cause instanceof Error && cause.name === 'TimeoutError')
        return `the request${where} timed out`;
    const reason = cause instanceof Error ? cause.message : String(cause);
    return where === '' ? reason : `${reason} — ${target} did not answer`;
}
/**
 * Consume CntokenWorld KB's `text/event-stream` and assemble the parts a tool result
 * needs: the answer text, its citations, and the tool names the agent used.
 * Server-side `error` events become a thrown failure so the model is never
 * handed a silently empty answer.
 */
async function assembleStream(body, sessionId, path, callerSignal, origin) {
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
        throw new CntokenWorldApiError(`POST ${path} stream failed: ${describeTransportFailure(cause, callerSignal, origin)}`);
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
