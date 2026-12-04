/**
 * The knowledge base scope a conversation runs in.
 *
 * CntokenWorld KB's own sessions never remember which knowledge bases they
 * read: a session carries a title, a description and nothing else, so every
 * request has to name its targets again. The host does remember it, because the
 * conversation and its agent share one id, which lets the picker in the
 * composer decide the scope of every tool call that follows.
 *
 * The store lives in the host process next to the bridge and the tools, so the
 * browser can set the scope while the tools read it, without a round trip
 * through the service.
 */
/** session id -> { mode, knowledgeBaseIds }. */
const scopes = new Map();
/** The largest scope a picker may select, so a typo cannot fan out. */
const MAX_SCOPE_IDS = 64;
/** The scope modes a picker may store. */
const SCOPE_MODES = new Set(['all', 'multi', 'single', 'off']);
/**
 * Normalize a scope coming from the browser.
 * @param input - the raw scope the browser sent.
 * @returns a scope with a known mode and a de-duplicated id list.
 */
export function normalizeScope(input) {
    const mode = SCOPE_MODES.has(input?.mode) ? input.mode : 'all';
    if (mode === 'all' || mode === 'off')
        return { mode, knowledgeBaseIds: [] };
    const ids = [];
    const seen = new Set();
    const list = Array.isArray(input?.knowledgeBaseIds) ? input.knowledgeBaseIds : [];
    for (const entry of list) {
        if (typeof entry !== 'string')
            continue;
        const id = entry.trim();
        if (id === '' || seen.has(id))
            continue;
        seen.add(id);
        ids.push(id);
        if (ids.length >= MAX_SCOPE_IDS)
            break;
    }
    // A selection that names no knowledge base is a conversation that reads
    // nothing, never one that reads everything: treating it as "all" made an
    // empty multi-selection quietly search every knowledge base.
    if (ids.length === 0)
        return { mode: 'off', knowledgeBaseIds: [] };
    // A single selection cannot hold several bases, so it keeps the first one.
    return { mode: mode === 'single' ? 'single' : 'multi', knowledgeBaseIds: mode === 'single' ? ids.slice(0, 1) : ids };
}
/**
 * Remember the scope of one conversation.
 * @param sessionId - the conversation (and agent) id.
 * @param scope - the scope to store.
 * @returns the stored scope.
 */
export function setSessionScope(sessionId, scope) {
    const id = typeof sessionId === 'string' ? sessionId.trim() : '';
    if (id === '')
        return undefined;
    const normalized = normalizeScope(scope);
    scopes.set(id, normalized);
    return normalized;
}
/**
 * Read the scope of one conversation.
 * @param sessionId - the conversation (and agent) id.
 * @returns the stored scope, or undefined when the conversation never chose one.
 */
export function getSessionScope(sessionId) {
    const id = typeof sessionId === 'string' ? sessionId.trim() : '';
    if (id === '')
        return undefined;
    return scopes.get(id);
}
/**
 * The knowledge base ids one conversation narrowed itself to.
 * @param sessionId - the conversation (and agent) id.
 * @returns the selected ids, empty when the conversation runs wide or reads nothing.
 */
export function sessionScopeIds(sessionId) {
    const scope = getSessionScope(sessionId);
    if (!scope || scope.mode === 'all' || scope.mode === 'off')
        return [];
    return scope.knowledgeBaseIds;
}
/**
 * Drop the scope of one conversation, so it falls back to the deployment wide.
 * @param sessionId - the conversation (and agent) id.
 */
export function clearSessionScope(sessionId) {
    const id = typeof sessionId === 'string' ? sessionId.trim() : '';
    if (id !== '')
        scopes.delete(id);
}
