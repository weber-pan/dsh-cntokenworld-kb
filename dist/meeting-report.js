/**
 * Turn a meeting transcript into a structured report with DSH's own model.
 *
 * The model route comes from the running session when one is selected and
 * falls back to the global default. No API key is handled here: `ctx.llm`
 * already owns the configured provider and dispatches through DSH.
 */

/** The prompt that turns a raw transcript into a usable meeting report. */
export const REPORT_SYSTEM_PROMPT = [
    'You are a meeting secretary. Turn the given transcript into a concise Chinese meeting report (会议报告).',
    'Use Markdown with these sections, omitting any section with no content:',
    '## 会议主题',
    '## 核心结论',
    '## 讨论要点',
    '## 待办任务（含负责人和截止时间，如 transcript 中有提到）',
    '## 风险与待确认问题',
    'Do not invent facts that are not in the transcript. Keep the original wording for names, numbers and deadlines.',
].join('\n');

/**
 * The prompt a reader's own template replaces.
 *
 * A template is the reader's own instruction to the model: it replaces
 * the built-in prompt entirely, so the report comes out in the shape the
 * reader asked for. The ground rules stay either way — no invented
 * facts, keep the original wording — because a report that invents a
 * deadline is worse than no report.
 */
export const REPORT_TEMPLATE_GROUND_RULES = [
    'Do not invent facts that are not in the transcript. Keep the original wording for names, numbers and deadlines.',
].join('\n');

/**
 * Build the system prompt for one report.
 * @param {string} [template] - the reader's own prompt, when there is one.
 * @returns {string} the system prompt.
 */
export function buildReportPrompt(template) {
    const own = typeof template === 'string' ? template.trim() : '';
    if (own === '')
        return REPORT_SYSTEM_PROMPT;
    return `${own}\n\n${REPORT_TEMPLATE_GROUND_RULES}`;
}

/**
 * Read the model selected for one session, with a global fallback.
 * @param {object} ctx - the Cordis context.
 * @param {string} sessionId - the session the recording belongs to.
 * @returns {{provider: string, model: string, reasoningEffort?: string}|undefined} the route.
 */export function resolveReportRoute(ctx, sessionId) {
    let sessionRoute;
    try {
        const session = typeof sessionId === 'string' && sessionId !== ''
            ? ctx.sessions?.get?.(sessionId)
            : undefined;
        if (session) {
            const snapshot = ctx.sessionProjections?.snapshot?.(session, ['modelSelection']);
            const selection = snapshot?.values?.modelSelection?.next
                ?? snapshot?.values?.modelSelection?.lastUsed;
            if (selection?.provider && selection?.model) {
                sessionRoute = {
                    provider: selection.provider,
                    model: selection.model,
                    ...selection.reasoningEffort === undefined ? {} : { reasoningEffort: selection.reasoningEffort },
                };
            }
        }
    }
    catch {
        // A missing session projection is not fatal: use the default route.
    }
    if (sessionRoute)
        return sessionRoute;
    try {
        const selection = ctx.agentDefaultModel?.currentSelection?.();
        if (selection?.provider && selection?.model) {
            return {
                provider: selection.provider,
                model: selection.model,
                ...selection.reasoningEffort === undefined ? {} : { reasoningEffort: selection.reasoningEffort },
            };
        }
    }
    catch {
        // The default-model service is optional in minimal hosts.
    }
    return undefined;
}

/**
 * Generate the report, streaming text deltas from the selected model.
 * @param {object} ctx - the Cordis context with `llm` injected.
 * @param {object} request - the report request.
 * @param {string} request.transcript - the finished transcript.
 * @param {string} [request.title] - the meeting title.
 * @param {string} [request.sessionId] - the session used to pick the model.
 * @param {string} [request.template] - the reader's own prompt, replacing the built-in one.
 * @param {AbortSignal} [request.signal] - cancellation.
 * @returns {Promise<{report: string, provider: string, model: string}>} the result.
 */
export async function generateMeetingReport(ctx, request) {
    const transcript = typeof request?.transcript === 'string' ? request.transcript.trim() : '';
    if (transcript === '')
        throw new Error('还没有可生成报告的转写文字');
    const route = resolveReportRoute(ctx, request?.sessionId);
    if (!route)
        throw new Error('没有可用的模型配置，请先在设置里选择模型');
    if (typeof ctx.llm?.stream !== 'function')
        throw new Error('当前运行环境不支持模型调用');
    const input = [
        `会议标题：${request?.title || '（未填写）'}`,
        '',
        '以下是语音转写文本：',
        transcript,
    ].join('\n');
    const options = {
        provider: route.provider,
        model: route.model,
        ...route.reasoningEffort === undefined ? {} : { reasoningEffort: route.reasoningEffort },
        system: buildReportPrompt(request?.template),
        messages: [{ role: 'user', content: [{ type: 'text', text: input }] }],
        maxTokens: 2048,
        ...request?.signal === undefined ? {} : { signal: request.signal },
    };
    let report = '';
    let finishReason = '';
    for await (const chunk of ctx.llm.stream(options)) {
        if (chunk?.type === 'text-delta' && typeof chunk.text === 'string')
            report += chunk.text;
        else if (chunk?.type === 'finish')
            finishReason = chunk.reason?.kind ?? '';
    }
    if (report.trim() === '')
        throw new Error(finishReason === 'error' ? '模型生成报告失败' : '模型没有返回报告内容');
    return { report: report.trim(), provider: route.provider, model: route.model };
}
