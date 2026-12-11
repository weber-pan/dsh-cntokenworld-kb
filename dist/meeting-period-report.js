/**
 * Turn the meetings of one period into a weekly or monthly report.
 *
 * A period report gathers every recording the host kept inside the range the
 * browser asks for — this week or this calendar month — and lets the model
 * summarise them into one shareable report. The minutes of a single meeting
 * stay with that meeting; the period report is the roll-up the team reads.
 *
 * The model route is resolved exactly like the single-meeting report's: the
 * running session's selection first, the global default as the fallback.
 */

import { resolveReportRoute, buildReportPrompt } from './meeting-report.js';

/**
 * The prompts, one per period. Both ask for the same section set, because the
 * reader of a weekly and of a monthly report wants the same shape.
 *
 * The prompts are exported so the panel can show the reader what the
 * service writes: a reader who wants to change it has to see it first.
 */
export const PERIOD_PROMPTS = {
    weekly: [
        'You are a chief of staff. Turn the meetings of one week into a concise Chinese weekly report (周报).',
        'The input is several meetings, each with a date and a title. Use Markdown with these sections, omitting any section with no content:',
        '## 本周概览',
        '## 各会议要点',
        '## 待办任务（含负责人和截止时间，如转写中有提到）',
        '## 下周计划与待确认问题',
        'Do not invent facts that are not in the meetings. Keep the original wording for names, numbers and deadlines.',
    ].join('\n'),
    monthly: [
        'You are a chief of staff. Turn the meetings of one month into a concise Chinese monthly report (月报).',
        'The input is several meetings, each with a date and a title. Use Markdown with these sections, omitting any section with no content:',
        '## 本月概览',
        '## 各会议要点',
        '## 待办任务（含负责人和截止时间，如转写中有提到）',
        '## 下月计划与待确认问题',
        'Do not invent facts that are not in the meetings. Keep the original wording for names, numbers and deadlines.',
    ].join('\n'),
};

/** The periods the recorder offers. */
export const PERIOD_KINDS = ['weekly', 'monthly'];

/**
 * Build the system prompt for one period report.
 *
 * A reader's own template replaces the built-in one, and the ground
 * rules stay either way: a roll-up that invents a deadline is worse
 * than no roll-up.
 * @param {string} kind - `weekly` or `monthly`.
 * @param {string} [template] - the reader's own prompt.
 * @returns {string} the system prompt.
 */
export function buildPeriodPrompt(kind, template) {
    const own = typeof template === 'string' ? template.trim() : '';
    if (own === '')
        return PERIOD_PROMPTS[kind];
    return `${own}\n\nDo not invent facts that are not in the meetings. Keep the original wording for names, numbers and deadlines.`;
}

/** The largest input the model is handed: a month of meetings is a lot. */
const MAX_INPUT_CHARS = 60_000;

/**
 * Gather the meetings that fall inside the range, oldest first.
 *
 * A running recording counts: it happened inside the period even though its
 * transcript is still growing. The plain transcript is used unless the
 * meeting service attributed its sentences to speakers, in which case the
 * attributed form reads better in a roll-up.
 * @param {Array<object>} list - the hub's session snapshots.
 * @param {number} from - the range start, epoch milliseconds.
 * @param {number} to - the range end, epoch milliseconds.
 * @returns {Array<{date: string, title: string, text: string}>} the meetings.
 */
export function gatherPeriodMeetings(list, from, to) {
    const meetings = (Array.isArray(list) ? list : [])
        .filter(entry => entry && typeof entry.createdAt === 'number'
            && entry.createdAt >= from && entry.createdAt <= to)
        .filter(entry => String(entry.text ?? '').trim() !== '' || (Array.isArray(entry.speakers) && entry.speakers.length > 0))
        .sort((left, right) => left.createdAt - right.createdAt)
        .map((entry) => {
            const speakers = Array.isArray(entry.speakers) ? entry.speakers : [];
            const text = speakers.length > 0
                ? speakers.map(speaker => `说话人${Number(speaker.spk) + 1}：${speaker.text}`).join('\n')
                : String(entry.text ?? '').trim();
            const when = new Date(entry.createdAt);
            const date = `${when.getFullYear()}-${String(when.getMonth() + 1).padStart(2, '0')}-${String(when.getDate()).padStart(2, '0')}`
                + ` ${String(when.getHours()).padStart(2, '0')}:${String(when.getMinutes()).padStart(2, '0')}`;
            return { date, title: String(entry.title ?? '未命名会议'), text };
        });
    return meetings.filter(meeting => meeting.text !== '');
}

/**
 * Render the gathered meetings as the model's input.
 * @param {Array<{date: string, title: string, text: string}>} meetings - the meetings.
 * @param {string} kind - `weekly` or `monthly`.
 * @returns {string} the prompt input.
 */
export function renderPeriodInput(meetings, kind) {
    const label = kind === 'monthly' ? '本月' : '本周';
    const blocks = meetings.map(meeting => `【${meeting.date} · ${meeting.title}】\n${meeting.text}`);
    let input = `${blocks.join('\n\n')}\n\n以上是${label}的全部会议转写。`;
    if (input.length > MAX_INPUT_CHARS) {
        input = `${input.slice(0, MAX_INPUT_CHARS)}\n\n（转写过长，其余会议已省略）`;
    }
    return input;
}

/**
 * Generate the report, streaming text deltas from the selected model.
 * @param {object} ctx - the Cordis context with `llm` injected.
 * @param {object} request - the report request.
 * @param {string} request.kind - `weekly` or `monthly`.
 * @param {number} request.from - the range start, epoch milliseconds.
 * @param {number} request.to - the range end, epoch milliseconds.
 * @param {Array<object>} request.sessions - the hub's session snapshots.
 * @param {string} [request.template] - the reader's own prompt, replacing the built-in one.
 * @param {string} [request.sessionId] - the session used to pick the model.
 * @param {AbortSignal} [request.signal] - cancellation.
 * @returns {Promise<{report: string, provider: string, model: string}>} the result.
 */
export async function generatePeriodReport(ctx, request) {
    const kind = request?.kind;
    if (!PERIOD_KINDS.includes(kind))
        throw new Error('周期类型必须是 weekly（周报）或 monthly（月报）');
    const from = Number(request?.from);
    const to = Number(request?.to);
    if (!Number.isFinite(from) || !Number.isFinite(to) || from > to)
        throw new Error('周期范围无效');
    const meetings = gatherPeriodMeetings(request?.sessions, from, to);
    if (meetings.length === 0)
        throw new Error('这个周期内还没有录音，无法生成周期报告');
    const route = resolveReportRoute(ctx, request?.sessionId);
    if (!route)
        throw new Error('没有可用的模型配置，请先在设置里选择模型');
    if (typeof ctx.llm?.stream !== 'function')
        throw new Error('当前运行环境不支持模型调用');
    const input = renderPeriodInput(meetings, kind);
    const options = {
        provider: route.provider,
        model: route.model,
        ...route.reasoningEffort === undefined ? {} : { reasoningEffort: route.reasoningEffort },
        system: buildPeriodPrompt(kind, request?.template),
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
        throw new Error(finishReason === 'error' ? '模型生成周期报告失败' : '模型没有返回报告内容');
    return { report: report.trim(), provider: route.provider, model: route.model };
}
