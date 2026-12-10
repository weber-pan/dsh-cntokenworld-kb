/** Plugin configuration: shape, defaults, and load-time validation. */
import { ASR_MODES, DEFAULT_CHUNK_MS, DEFAULT_SAMPLE_RATE, normalizeAsrUrl } from './asr.js';

const DEFAULTS = {
    /**
     * The service address is deployment specific, so the plugin ships without
     * one: the user fills it in the settings form. An empty address is a legal
     * state (the plugin loads, and every call reports that it is not
     * configured yet) instead of a boot-time configuration error.
     */
    baseUrl: '',
    maxResults: 8,
    maxChunkChars: 1200,
    requestTimeoutMs: 30_000,
    chatTimeoutMs: 300_000,
    resourceUrls: 'handle',
    toolPrefix: 'cntokenworld_kb',
    /** The meeting recorder stays off until the user points it at a service. */
    asrEnabled: false,
    asrUrl: '',
    asrMode: '2pass',
    /**
     * The model name a Realtime gateway (new-api included) routes to. Empty
     * keeps the native FunASR protocol; non-empty switches to the Realtime
     * protocol and is sent both in the query string and in `session.update`.
     */
    asrModel: '',
    asrHotwords: '',
    asrLanguage: 'zh',
    /**
     * The speaker-separation service of the meeting recorder: a separate
     * FunASR deployment (Python runtime with spk models) that decodes the whole
     * recording at once and attributes sentences to speakers.
     */
    asrMeetingEnabled: false,
    asrMeetingUrl: '',
    asrMeetingModel: '',
    asrMeetingHotwords: '',
    asrMeetingLanguage: 'zh',
};
/** Thrown when a patch row configures this plugin in a way it cannot serve. */
export class ConfigError extends Error {
    constructor(violations) {
        super(`cntokenworld-kb configuration is invalid:\n  - ${violations.join('\n  - ')}`);
        this.name = 'ConfigError';
    }
}
const API_ROOT = /\/api\/v\d+$/;
const TOOL_PREFIX = /^[a-z][a-z0-9_]*$/;
/**
 * Normalize a CntokenWorld KB base URL to an API root. Both `https://kb.example.com`
 * and `https://kb.example.com/api/v1` are accepted, because a deployment's
 * documented address is usually the bare origin.
 */
export function normalizeBaseUrl(raw) {
    const trimmed = raw.trim().replace(/\/+$/, '');
    return API_ROOT.test(trimmed) ? trimmed : `${trimmed}/api/v1`;
}
/**
 * Unwrap a live settings value.
 *
 * The Harness settings service hands volatile fields to a plugin as live
 * references rather than plain values, so a configuration read has to resolve
 * the reference before it can be validated. Plain values pass through
 * untouched, which keeps the loader working with hand-written patch rows.
 * @param {unknown} value - a settings value or a live reference to one.
 * @returns {unknown} the resolved value.
 */
function unwrapValue(value) {
    if (value !== null && typeof value === 'object' && typeof value.get === 'function')
        return unwrapValue(value.get());
    if (Array.isArray(value))
        return value.map(entry => unwrapValue(entry));
    if (value !== null && typeof value === 'object') {
        const out = {};
        for (const [key, entry] of Object.entries(value))
            out[key] = unwrapValue(entry);
        return out;
    }
    return value;
}
function positiveInt(value, field, violations) {
    if (value === undefined)
        return undefined;
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
        violations.push(`${field} must be a positive number, received ${JSON.stringify(value)}`);
        return undefined;
    }
    return Math.floor(value);
}
function stringList(value, field, violations) {
    if (value === undefined)
        return undefined;
    if (!Array.isArray(value) || value.some(entry => typeof entry !== 'string' || entry.trim() === '')) {
        violations.push(`${field} must be an array of non-empty strings`);
        return undefined;
    }
    return value.map(entry => entry.trim());
}
function optionalString(value, field, violations) {
    if (value === undefined || value === null || value === '')
        return undefined;
    if (typeof value !== 'string') {
        violations.push(`${field} must be a string`);
        return undefined;
    }
    const trimmed = value.trim();
    return trimmed === '' ? undefined : trimmed;
}
function toggle(value, field, fallback, violations) {
    if (value === undefined)
        return fallback;
    if (typeof value !== 'boolean') {
        violations.push(`${field} must be a boolean`);
        return fallback;
    }
    return value;
}
/**
 * Read the recognition settings on their own.
 *
 * The recorder has to work even when the knowledge base part of the row has a
 * problem, so this reader never throws: a wrong entry falls back to the
 * default and is reported when the recorder is used.
 * @param {unknown} raw - the plugin row's `config` value.
 * @returns {object} the resolved recognition settings.
 */
export function resolveAsrConfig(raw) {
    const source = unwrapValue(raw ?? {}) ?? {};
    const rawUrl = typeof source.asrUrl === 'string' ? source.asrUrl : DEFAULTS.asrUrl;
    // An http(s) address can only be a gateway (the FunASR runtime itself
    // always speaks ws), so it selects the Realtime protocol even when the
    // model name was left empty.
    const isGateway = /^https?:\/\//i.test(rawUrl.trim());
    return {
        enabled: source.asrEnabled === true,
        url: typeof source.asrUrl === 'string' ? normalizeAsrUrl(source.asrUrl) : DEFAULTS.asrUrl,
        token: typeof source.asrToken === 'string' ? source.asrToken.trim() : '',
        mode: ASR_MODES.includes(source.asrMode) ? source.asrMode : DEFAULTS.asrMode,
        model: typeof source.asrModel === 'string' && source.asrModel.trim() !== ''
            ? source.asrModel.trim()
            : (isGateway ? 'funasr-asr' : DEFAULTS.asrModel),
        hotwords: typeof source.asrHotwords === 'string' ? source.asrHotwords : DEFAULTS.asrHotwords,
        language: typeof source.asrLanguage === 'string' ? source.asrLanguage : DEFAULTS.asrLanguage,
        sampleRate: DEFAULT_SAMPLE_RATE,
        chunkMs: DEFAULT_CHUNK_MS,
        /**
         * The speaker-separation service of the meeting recorder.
         *
         * Same shape minus the recognition mode: the meeting service decodes
         * the whole recording at once, so the streaming mode does not apply.
         */
        asrMeeting: {
            enabled: source.asrMeetingEnabled === true,
            url: typeof source.asrMeetingUrl === 'string' ? normalizeAsrUrl(source.asrMeetingUrl) : DEFAULTS.asrMeetingUrl,
            token: typeof source.asrMeetingToken === 'string' ? source.asrMeetingToken.trim() : '',
            model: typeof source.asrMeetingModel === 'string' && source.asrMeetingModel.trim() !== ''
                ? source.asrMeetingModel.trim()
                : (/^https?:\/\//i.test(typeof source.asrMeetingUrl === 'string' ? source.asrMeetingUrl.trim() : '') ? 'funasr-asr' : DEFAULTS.asrMeetingModel),
            hotwords: typeof source.asrMeetingHotwords === 'string' ? source.asrMeetingHotwords : DEFAULTS.asrMeetingHotwords,
            language: typeof source.asrMeetingLanguage === 'string' ? source.asrMeetingLanguage : DEFAULTS.asrMeetingLanguage,
            sampleRate: DEFAULT_SAMPLE_RATE,
            chunkMs: DEFAULT_CHUNK_MS,
        },
    };
}
/**
 * Apply defaults and reject an unusable row while the plugin loads, so a typo
 * surfaces at boot rather than inside the first tool call the model makes.
 * @param raw - the `config` value from the Cordis row.
 * @returns configuration every consumer can read without re-checking.
 */
export function resolveConfig(raw) {
    const violations = [];
    const config = unwrapValue(raw) ?? {};
    if (typeof config !== 'object' || Array.isArray(config)) {
        throw new ConfigError(['config must be an object']);
    }
    const baseUrlInput = optionalString(config.baseUrl, 'baseUrl', violations) ?? DEFAULTS.baseUrl;
    let baseUrl = DEFAULTS.baseUrl;
    if (baseUrlInput !== '') {
        try {
            const url = new URL(normalizeBaseUrl(baseUrlInput));
            if (url.protocol !== 'http:' && url.protocol !== 'https:') {
                violations.push(`baseUrl must use http or https, received ${url.protocol}`);
            }
            baseUrl = url.toString().replace(/\/+$/, '');
        }
        catch {
            violations.push(`baseUrl must be an absolute URL, received ${JSON.stringify(baseUrlInput)}`);
        }
    }
    const resourceUrls = config.resourceUrls ?? DEFAULTS.resourceUrls;
    if (resourceUrls !== 'handle' && resourceUrls !== 'public') {
        violations.push(`resourceUrls must be "handle" or "public", received ${JSON.stringify(resourceUrls)}`);
    }
    const toolPrefix = optionalString(config.toolPrefix, 'toolPrefix', violations) ?? DEFAULTS.toolPrefix;
    if (!TOOL_PREFIX.test(toolPrefix)) {
        violations.push(`toolPrefix must match ${String(TOOL_PREFIX)}, received ${JSON.stringify(toolPrefix)}`);
    }
    const toolToggles = config.tools ?? {};
    if (typeof toolToggles !== 'object' || Array.isArray(toolToggles)) {
        violations.push('tools must be an object of booleans');
    }
    // The recognition settings never stop the knowledge base from loading: a
    // wrong entry is reported by the recorder when it is used.
    const asrMode = ASR_MODES.includes(config.asrMode) ? config.asrMode : DEFAULTS.asrMode;
    const asrEnabled = typeof config.asrEnabled === 'boolean' ? config.asrEnabled : DEFAULTS.asrEnabled;
    const asrUrl = typeof config.asrUrl === 'string' ? config.asrUrl : DEFAULTS.asrUrl;
    const asrToken = typeof config.asrToken === 'string' ? config.asrToken : undefined;
    const asrHotwords = typeof config.asrHotwords === 'string' ? config.asrHotwords : DEFAULTS.asrHotwords;
    const asrLanguage = typeof config.asrLanguage === 'string' ? config.asrLanguage : DEFAULTS.asrLanguage;
    const asrMeetingEnabled = typeof config.asrMeetingEnabled === 'boolean' ? config.asrMeetingEnabled : DEFAULTS.asrMeetingEnabled;
    const asrMeetingUrl = typeof config.asrMeetingUrl === 'string' ? config.asrMeetingUrl : DEFAULTS.asrMeetingUrl;
    const asrMeetingToken = typeof config.asrMeetingToken === 'string' ? config.asrMeetingToken : undefined;
    const asrMeetingHotwords = typeof config.asrMeetingHotwords === 'string' ? config.asrMeetingHotwords : DEFAULTS.asrMeetingHotwords;
    const asrMeetingLanguage = typeof config.asrMeetingLanguage === 'string' ? config.asrMeetingLanguage : DEFAULTS.asrMeetingLanguage;
    const resolved = {
        baseUrl,
        apiKey: optionalString(config.apiKey, 'apiKey', violations),
        tenantId: optionalString(config.tenantId, 'tenantId', violations),
        knowledgeBaseIds: stringList(config.knowledgeBaseIds, 'knowledgeBaseIds', violations) ?? [],
        agentId: optionalString(config.agentId, 'agentId', violations),
        maxResults: positiveInt(config.maxResults, 'maxResults', violations) ?? DEFAULTS.maxResults,
        maxChunkChars: positiveInt(config.maxChunkChars, 'maxChunkChars', violations) ?? DEFAULTS.maxChunkChars,
        requestTimeoutMs: positiveInt(config.requestTimeoutMs, 'requestTimeoutMs', violations) ?? DEFAULTS.requestTimeoutMs,
        chatTimeoutMs: positiveInt(config.chatTimeoutMs, 'chatTimeoutMs', violations) ?? DEFAULTS.chatTimeoutMs,
        resourceUrls: resourceUrls === 'public' ? 'public' : 'handle',
        toolPrefix,
        /**
         * The recognition service of the meeting recorder.
         *
         * The address is kept as the user typed it (only the scheme is
         * normalized): a wrong address must not stop the knowledge base from
         * loading, so the recorder reports it when it is used.
         */
        asr: {
            enabled: asrEnabled,
            url: normalizeAsrUrl(asrUrl),
            token: asrToken,
            mode: asrMode,
            hotwords: asrHotwords,
            language: asrLanguage,
            sampleRate: DEFAULT_SAMPLE_RATE,
            chunkMs: DEFAULT_CHUNK_MS,
        },
        /**
         * The speaker-separation service of the meeting recorder.
         *
         * A wrong entry here must not stop the knowledge base from loading,
         * exactly like the personal service: the recorder reports it when it
         * is used.
         */
        asrMeeting: {
            enabled: asrMeetingEnabled,
            url: normalizeAsrUrl(asrMeetingUrl),
            token: asrMeetingToken,
            hotwords: asrMeetingHotwords,
            language: asrMeetingLanguage,
            sampleRate: DEFAULT_SAMPLE_RATE,
            chunkMs: DEFAULT_CHUNK_MS,
        },
        tools: {
            listKnowledgeBases: toggle(toolToggles.listKnowledgeBases, 'tools.listKnowledgeBases', true, violations),
            search: toggle(toolToggles.search, 'tools.search', true, violations),
            readDocument: toggle(toolToggles.readDocument, 'tools.readDocument', true, violations),
            ask: toggle(toolToggles.ask, 'tools.ask', true, violations),
        },
    };
    if (!Object.values(resolved.tools).some(Boolean)) {
        violations.push('at least one tool must stay enabled; remove the plugin row instead of disabling all of them');
    }
    if (violations.length > 0)
        throw new ConfigError(violations);
    return resolved;
}
