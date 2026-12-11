/**
 * The bridge routes of the meeting recorder.
 *
 * The browser records the microphone, but it cannot talk to the recognition
 * service itself: the gateway token belongs to the host. So the browser
 * posts the recorded frames here, the host streams them into the service and
 * answers with the transcript as it grows.
 */
import { BRIDGE_PREFIX, makeBridgeGuard, readJsonBody, writeJson } from './bridge.js';
import { generateMeetingReport } from './meeting-report.js';
import { generatePeriodReport } from './meeting-period-report.js';
import { reportTemplatePrompt } from './report-templates.js';

/** The largest audio frame the browser may send: one second of 16 kHz, 16-bit audio. */
const MAX_FRAME_BYTES = 64 * 1024;
const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;

/**
 * The endpoint prefix of the Connection RPC channel that carries the meeting
 * recorder.
 *
 * The Harness owns the `/api` prefix: a browser reaches the host either
 * through the Connection RPC channel (which the Host authenticates itself)
 * or through a plain `fetch` to a route the plugin registered on the web
 * server. The two live in different namespaces, so the meeting recorder
 * answers on both: `dsh-cntokenworld-meeting/meeting-start` for the RPC
 * channel, `/api/dsh-cntokenworld-kb/meeting-start` for the HTTP bridge.
 */
export const MEETING_RPC_PREFIX = 'dsh-cntokenworld-meeting';

/** Read one base64 encoded audio frame. */
function decodeFrame(value) {
    if (typeof value !== 'string' || value === '')
        return undefined;
    if (!BASE64.test(value))
        return undefined;
    const bytes = Buffer.from(value, 'base64');
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_FRAME_BYTES)
        return undefined;
    return new Uint8Array(bytes);
}

/**
 * Run one meeting operation.
 *
 * Both transports answer the same operations: the Connection RPC channel
 * (preferred, the Host authenticates it) and the HTTP bridge (the fallback
 * for a browser that cannot reach the RPC channel).
 * @param {import('./meeting.js').MeetingHub} hub - the meeting hub.
 * @param {string} name - the operation, such as `meeting-start`.
 * @param {object} request - the request payload.
 * @param {object} [logger] - where the failures are written down.
 * @returns {Promise<{ok: true, value: object} | {ok: false, error: string}>} the answer.
 */
export async function handleMeetingCall(hub, name, request, logger) {
    /** Turn a failure into an answer, and leave the stack in the log. */
    const fail = (error) => {
        try {
            logger?.error?.(`[dsh-cntokenworld-kb] ${name} failed:`, error?.stack ?? error);
        }
        catch {
            // The logger is optional: a failure to log must not hide the failure.
        }
        return { ok: false, error: String(error?.message ?? error) };
    };
    const id = typeof request?.sessionId === 'string' ? request.sessionId.trim() : '';
    switch (name) {
        case 'meeting-start': {
            try {
                const session = await hub.start({
                    title: request?.title,
                    language: request?.language,
                    version: request?.version,
                });
                return { ok: true, value: { session } };
            }
            catch (error) {
                return fail(error);
            }
        }
        case 'meeting-chunk': {
            if (id === '')
                return { ok: false, error: 'sessionId is required' };
            const bytes = decodeFrame(request?.chunk);
            if (bytes === undefined)
                return { ok: false, error: 'chunk must be base64 encoded 16-bit PCM audio' };
            try {
                return { ok: true, value: { session: hub.append(id, bytes) } };
            }
            catch (error) {
                return fail(error);
            }
        }
        case 'meeting-selftest': {
            try {
                return { ok: true, value: { report: await hub.selftest({ version: request?.version }) } };
            }
            catch (error) {
                return fail(error);
            }
        }
        case 'meeting-resume': {
            if (id === '')
                return { ok: false, error: 'sessionId is required' };
            try {
                return { ok: true, value: { session: await hub.resume(id, { language: request?.language }) } };
            }
            catch (error) {
                return fail(error);
            }
        }
        case 'meeting-stop': {
            if (id === '')
                return { ok: false, error: 'sessionId is required' };
            try {
                return { ok: true, value: { session: await hub.stop(id) } };
            }
            catch (error) {
                return fail(error);
            }
        }
        case 'meeting-state': {
            if (id === '')
                return { ok: false, error: 'sessionId is required' };
            const session = hub.get(id);
            if (session === null)
                return { ok: false, error: '录音会话不存在' };
            return { ok: true, value: { session } };
        }
        case 'meeting-list': {
            try {
                return { ok: true, value: { sessions: hub.list() } };
            }
            catch (error) {
                return fail(error);
            }
        }
        case 'asr-status': {
            // The configuration of both recording versions, without touching
            // the recognition service: the client uses it to switch the
            // recorder off until an address is configured.
            try {
                return { ok: true, value: { status: hub.status() } };
            }
            catch (error) {
                return fail(error);
            }
        }
        default:
            return { ok: false, error: `unknown meeting operation: ${name}` };
    }
}

/**
 * Build the meeting routes.
 * @param {() => import('./meeting.js').MeetingHub} getHub - accessor for the meeting hub.
 * @param {() => object} connection - accessor for the host connection service.
 * @param {object} [logger] - where the failures are written down.
 * @returns the routes to register with the web server.
 */
export function makeMeetingRoutes(getHub, connection, logger, ctx) {
    const guard = makeBridgeGuard(connection);
    /** One JSON route: the guard, the body, and the handler's answer. */
    const jsonRoute = (name) => ({
        kind: 'exact',
        path: `${BRIDGE_PREFIX}/${name}`,
        handler: async (req, res) => {
            if (!guard(req, res))
                return;
            const body = await readJsonBody(req);
            if (body === undefined) {
                writeJson(res, 400, { ok: false, error: 'malformed JSON body' });
                return;
            }
            writeJson(res, 200, await handleMeetingCall(getHub(), name, body, logger));
        },
    });
    return [
        jsonRoute('meeting-start'),
        jsonRoute('meeting-chunk'),
        jsonRoute('meeting-selftest'),
        jsonRoute('meeting-resume'),
        jsonRoute('meeting-stop'),
        jsonRoute('meeting-state'),
        jsonRoute('meeting-list'),
        jsonRoute('asr-status'),
        {
            kind: 'exact',
            path: `${BRIDGE_PREFIX}/meeting-report`,
            handler: async (req, res) => {
                if (!guard(req, res))
                    return;
                const body = await readJsonBody(req);
                if (body === undefined) {
                    writeJson(res, 400, { ok: false, error: 'malformed JSON body' });
                    return;
                }
                const id = typeof body?.sessionId === 'string' ? body.sessionId.trim() : '';
                if (id === '') {
                    writeJson(res, 200, { ok: false, error: 'sessionId is required' });
                    return;
                }
                const session = getHub().get(id);
                if (!session) {
                    writeJson(res, 200, { ok: false, error: '录音会话不存在或已结束' });
                    return;
                }
                // A meeting recording carries its sentences attributed to
                // speakers: feed the report the attributed form, so the minutes
                // can name who said what. A personal recording has no speakers.
                const speakers = Array.isArray(session.speakers) ? session.speakers : [];
                const transcript = speakers.length > 0
                    ? speakers.map(speaker => `说话人${Number(speaker.spk) + 1}：${speaker.text}`).join('\n')
                    : String(session.text ?? '').trim();
                if (transcript === '') {
                    writeJson(res, 200, { ok: false, error: '还没有可生成报告的转写文字' });
                    return;
                }
                try {
                    const result = await generateMeetingReport(ctx, {
                        transcript,
                        title: typeof body.title === 'string' ? body.title : session.title,
                        // The browser sends the prompt text itself: the
                        // template set lives in the reader's browser, and
                        // a prompt the reader just typed must not have to
                        // wait for a round trip to be honoured.
                        template: typeof body.template === 'string'
                            ? body.template
                            : (typeof body.templateId === 'string'
                                ? reportTemplatePrompt(body.templateId)
                                : ''),
                        sessionId: typeof body?.dshSessionId === 'string' && body.dshSessionId !== ''
                            ? body.dshSessionId
                            : id,
                    });
                    writeJson(res, 200, { ok: true, value: { report: result.report, model: result.model } });
                }
                catch (error) {
                    logger?.error?.(`[dsh-cntokenworld-kb] meeting-report failed:`, error?.stack ?? error);
                    writeJson(res, 200, { ok: false, error: String(error?.message ?? error) });
                }
            },
        },
        {
            kind: 'exact',
            path: `${BRIDGE_PREFIX}/meeting-period-report`,
            handler: async (req, res) => {
                if (!guard(req, res))
                    return;
                const body = await readJsonBody(req);
                if (body === undefined) {
                    writeJson(res, 400, { ok: false, error: 'malformed JSON body' });
                    return;
                }
                // The browser picks the period (this week or this calendar
                // month) and hands over the range in epoch milliseconds, so
                // the server never has to guess a timezone.
                const sessions = getHub().list();
                try {
                    const result = await generatePeriodReport(ctx, {
                        kind: body?.kind,
                        from: body?.from,
                        to: body?.to,
                        template: typeof body?.template === 'string'
                            ? body.template
                            : (typeof body?.templateId === 'string'
                                ? reportTemplatePrompt(body.templateId)
                                : ''),
                        sessions,
                        sessionId: typeof body?.dshSessionId === 'string' && body.dshSessionId !== ''
                            ? body.dshSessionId
                            : undefined,
                    });
                    writeJson(res, 200, { ok: true, value: { report: result.report, model: result.model } });
                }
                catch (error) {
                    logger?.error?.(`[dsh-cntokenworld-kb] meeting-period-report failed:`, error?.stack ?? error);
                    writeJson(res, 200, { ok: false, error: String(error?.message ?? error) });
                }
            },
        },
    ];
}

export { BRIDGE_PREFIX };
