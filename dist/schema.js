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
    /** Per-tool switches. The object itself stays fixed; each switch is volatile on its own. */
    tools: z.object({
        listKnowledgeBases: z.boolean().default(true).volatile(),
        search: z.boolean().default(true).volatile(),
        readDocument: z.boolean().default(true).volatile(),
        ask: z.boolean().default(true).volatile(),
    }),
});

export default Config;
