/**
 * Settings schema for dsh-cntokenworld-kb.
 *
 * Every field is declared `.volatile()` so that the DeepSeek Harness settings
 * service treats it as a live value: the Plugin Manager page owns a settings
 * form for this plugin row, and a save updates the running plugin in place
 * instead of restarting the host.
 *
 * `apiKey` is declared `role('secret')`: the settings service keeps it out of
 * every response it sends to the client, and the configuration page therefore
 * shows a write-only password field instead of the stored value.
 */
import z from '@deepseek-ai/schemastery';

export const Config = z.object({
    /**
     * Base address of the CntokenWorld knowledge base service.
     *
     * It ships empty: every deployment lives at its own address, so the user
     * fills this in. An empty value is accepted and means "not configured yet".
     */
    baseUrl: z.string().default('').volatile(),
    /** API key issued by the CntokenWorld service. Leave empty to keep the stored key. */
    apiKey: z.string().required(false).role('secret').volatile(),
    /** Optional tenant id, sent as `X-Tenant-ID`. */
    tenantId: z.string().required(false).volatile(),
    /** Knowledge base ids the tools are allowed to read. Empty means "all visible". */
    knowledgeBaseIds: z.array(z.string()).default([]).volatile(),
    /** Optional agent id; when set the `ask` tool runs the agent pipeline instead of plain RAG. */
    agentId: z.string().required(false).volatile(),
    /** Maximum number of passages a search returns. */
    maxResults: z.number().default(8).volatile(),
    /** Maximum number of characters kept per retrieved chunk. */
    maxChunkChars: z.number().default(1200).volatile(),
    /** Timeout of a single REST call, in milliseconds. */
    requestTimeoutMs: z.number().default(30_000).volatile(),
    /** Timeout of a streaming answer, in milliseconds. */
    chatTimeoutMs: z.number().default(300_000).volatile(),
    /** How resource links are resolved: `handle` keeps private handles, `public` asks for public URLs. */
    resourceUrls: z.union([z.const('handle'), z.const('public')]).default('handle').volatile(),
    /** Prefix of the registered tool names. */
    toolPrefix: z.string().default('cntokenworld_kb').volatile(),
    /**
     * Whether the meeting recorder may talk to the speech recognition
     * service. Off by default: the service is a separate deployment.
     */
    asrEnabled: z.boolean().default(false).volatile(),
    /**
     * Address of the recognition service, for example `wss://asr.example.com`.
     *
     * The service speaks WebSocket only, so `http://` is accepted and mapped
     * to `ws://` (and `https://` to `wss://`).
     */
    asrUrl: z.string().default('').volatile(),
    /** Token of the gateway in front of the recognition service. */
    asrToken: z.string().required(false).role('secret').volatile(),
    /** Recognition mode: `2pass` streams and corrects, `online` streams only, `offline` answers at the end. */
    asrMode: z.union([z.const('2pass'), z.const('online'), z.const('offline')]).default('2pass').volatile(),
    /** Realtime model name the gateway routes to (`funasr-asr` for a new-api deployment); empty keeps the native FunASR protocol. */
    asrModel: z.string().default('').volatile(),
    /** Hot words, one per line, with an optional weight: `通义千问 30`. */
    asrHotwords: z.string().default('').volatile(),
    /** Language hint sent with the stream. */
    asrLanguage: z.string().default('zh').volatile(),
    /**
     * Whether the meeting recorder may use the speaker-separation service.
     *
     * That service is a separate deployment (a Python FunASR runtime with spk
     * models): it decodes the whole recording at once and attributes the
     * sentences to speakers, which the streaming service cannot do.
     */
    asrMeetingEnabled: z.boolean().default(false).volatile(),
    /**
     * Address of the speaker-separation service, for example
     * `wss://asr.example.com/meeting`. The same `http://` to `ws://` mapping
     * applies.
     */
    asrMeetingUrl: z.string().default('').volatile(),
    /** Token of the gateway in front of the speaker-separation service. */
    asrMeetingToken: z.string().required(false).role('secret').volatile(),
    /** Realtime model name for the meeting service gateway; empty keeps the native FunASR protocol. */
    asrMeetingModel: z.string().default('').volatile(),
    /** Hot words for the meeting service, one per line, with an optional weight. */
    asrMeetingHotwords: z.string().default('').volatile(),
    /** Language hint sent to the meeting service. */
    asrMeetingLanguage: z.string().default('zh').volatile(),
    /**
     * The reader's own report templates, as a JSON array.
     *
     * Each entry is `{"id": string, "name": string, "prompt": string}`. The
     * prompt replaces the built-in report prompt, so a template is the
     * reader's own instruction to the model. The field is a JSON string
     * because the settings service stores plain values; the bridge reads
     * and writes it for the panel.
     */
    reportTemplates: z.string().default('').volatile(),
    /** Per-tool switches. The object itself stays fixed; each switch is volatile on its own. */
    tools: z.object({
        listKnowledgeBases: z.boolean().default(true).volatile(),
        search: z.boolean().default(true).volatile(),
        readDocument: z.boolean().default(true).volatile(),
        ask: z.boolean().default(true).volatile(),
    }),
});

export default Config;
