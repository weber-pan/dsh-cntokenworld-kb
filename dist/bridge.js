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
function writeJson(res, status, body) {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'referrer-policy': 'no-referrer' });
    res.end(JSON.stringify(body));
}
async function readJsonBody(req) {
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
        createdAt: base?.created_at ?? null,
    };
}
/** Project a stored document onto the fields the panel shows. */
function toDocumentView(document) {
    return {
        id: String(document?.id ?? ''),
        title: String(document?.title ?? document?.file_name ?? ''),
        fileName: String(document?.file_name ?? ''),
        fileType: String(document?.file_type ?? ''),
        fileSize: typeof document?.file_size === 'number' ? document.file_size : 0,
        parseStatus: String(document?.parse_status ?? ''),
        summaryStatus: String(document?.summary_status ?? ''),
        enableStatus: String(document?.enable_status ?? ''),
        createdAt: document?.created_at ?? null,
        updatedAt: document?.updated_at ?? null,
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
/**
 * Build the bridge routes. `getClient` returns a client built from the live
 * configuration, so a key saved in the plugin page takes effect immediately.
 * @param getClient - factory for a client bound to the current settings.
 * @param connection - accessor for the host connection service.
 * @returns the routes to register with the web server.
 */
export function makeBridgeRoutes(getClient, connection) {
    const handlers = {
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
        async documents(request) {
            const knowledgeBaseId = typeof request?.knowledgeBaseId === 'string' ? request.knowledgeBaseId.trim() : '';
            if (knowledgeBaseId === '')
                return { ok: false, error: 'knowledgeBaseId is required' };
            const page = positiveInt(request?.page, 1);
            const pageSize = Math.min(positiveInt(request?.pageSize, 20), 100);
            try {
                const client = getClient();
                const result = await client.listKnowledge({ knowledgeBaseId, page, pageSize });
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
    };
    const guard = (req, res) => {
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
        {
            kind: 'exact',
            path: `${BRIDGE_PREFIX}/documents`,
            handler: async (req, res) => {
                if (!guard(req, res))
                    return;
                const body = await readJsonBody(req);
                if (body === undefined) {
                    writeJson(res, 400, { ok: false, error: 'malformed JSON body' });
                    return;
                }
                writeJson(res, 200, await handlers.documents(body));
            },
        },
    ];
}
export { BRIDGE_PREFIX };
