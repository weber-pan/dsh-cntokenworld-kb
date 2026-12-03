#!/usr/bin/env node
/**
 * Test the meeting report generator with a fake `ctx.llm` service.
 *
 * The generator must pick the current session's model (falling back to the
 * global default), send the transcript to it and assemble the streamed text.
 */
import { generateMeetingReport, resolveReportRoute } from '../dist/meeting-report.js';

let failures = 0;

/** Assert a condition. */
function ok(condition, what) {
    if (condition) {
        console.log(`ok - ${what}`);
        return;
    }
    failures += 1;
    console.error(`not ok - ${what}`);
}

/** A fake context with a session model selection and a global default. */
function fakeCtx(chunks) {
    const seen = [];
    return {
        seen,
        sessions: {
            get(id) {
                return id === 'session-1' ? { id } : undefined;
            },
        },
        sessionProjections: {
            snapshot(session, keys) {
                ok(keys?.includes?.('modelSelection') === true, 'the modelSelection projection is requested');
                return { values: { modelSelection: { next: { provider: 'deepseek', model: 'session-model' }, lastUsed: null } } };
            },
        },
        agentDefaultModel: {
            currentSelection() {
                return { provider: 'default-provider', model: 'default-model' };
            },
        },
        llm: {
            async *stream(options) {
                seen.push(options);
                for (const chunk of chunks)
                    yield chunk;
            },
        },
    };
}

const chunks = [
    { type: 'block-start', index: 0, blockType: 'text' },
    { type: 'text-delta', index: 0, text: '## 会议主题\n' },
    { type: 'text-delta', index: 0, text: '语音输入接入' },
    { type: 'block-end', index: 0, block: { type: 'text', text: '' } },
    { type: 'finish', reason: { kind: 'stop' } },
];

// Route selection: a session selection wins over the global default.
{
    const ctx = fakeCtx(chunks);
    const route = resolveReportRoute(ctx, 'session-1');
    ok(route?.provider === 'deepseek' && route?.model === 'session-model', 'the session model is preferred');
    ok(resolveReportRoute(ctx, 'missing')?.provider === 'default-provider', 'the global default is the fallback');
}

// Report generation: the transcript is sent and the deltas are assembled.
{
    const ctx = fakeCtx(chunks);
    const result = await generateMeetingReport(ctx, {
        transcript: '今天我们讨论了语音输入的接入方案。',
        title: '接入会议',
        sessionId: 'session-1',
    });
    ok(result.report === '## 会议主题\n语音输入接入', 'the streamed text is assembled');
    ok(result.model === 'session-model', 'the result names the model that was used');
    const options = ctx.seen[0];
    ok(options?.provider === 'deepseek' && options?.model === 'session-model', 'the model route reaches llm.stream');
    ok(options?.messages?.[0]?.content?.[0]?.text?.includes('今天我们讨论了语音输入的接入方案'), 'the transcript reaches the prompt');
    ok(typeof options?.system === 'string' && options.system.includes('会议报告'), 'the report system prompt is set');
}

// Empty transcript is rejected before any model call.
{
    const ctx = fakeCtx(chunks);
    let threw = false;
    try {
        await generateMeetingReport(ctx, { transcript: '   ' });
    }
    catch {
        threw = true;
    }
    ok(threw, 'an empty transcript is rejected');
    ok(ctx.seen.length === 0, 'no model call is made for an empty transcript');
}

console.log(failures === 0
    ? 'the meeting report generator passes every check'
    : `${failures} meeting report check(s) failed`);
process.exit(failures === 0 ? 0 : 1);
