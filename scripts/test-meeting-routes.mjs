#!/usr/bin/env node
/**
 * Test the meeting routes over real HTTP.
 *
 * The routes are the door the browser knocks on: it posts the recorded frames
 * here, and the host owns the recognition connection. This test drives that
 * door with a real HTTP server, so the guard, the body handling and the
 * answers are all exercised the way the browser exercises them.
 *
 *   node scripts/test-meeting-routes.mjs
 *
 * Set `ASR_URL` to run the second phase against a real recognition service
 * as well, for example `ASR_URL=ws://127.0.0.1:10096 node scripts/test-meeting-routes.mjs`.
 */

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { makeMeetingRoutes } from '../dist/meeting-routes.js';
import { MeetingHub } from '../dist/meeting.js';

let failures = 0;

/**
 * Assert that a condition holds.
 * @param {boolean} condition - the condition.
 * @param {string} what - what was being checked.
 * @returns {void} nothing.
 */
function ok(condition, what) {
    if (condition) {
        console.log(`ok - ${what}`);
        return;
    }
    failures += 1;
    console.error(`not ok - ${what}`);
}

/** A connection service that admits every request. */
const connection = { admit: () => ({ peer: {} }) };

/** A hub that records what it was told, without talking to any service. */
const fakeHub = {
    sessions: new Map(),
    calls: [],
    async start(options) {
        const session = { id: 'session-1', title: options?.title ?? '', status: 'recording', frames: 0 };
        this.sessions.set(session.id, session);
        this.calls.push(['start', options]);
        return session;
    },
    append(id, bytes) {
        const session = this.sessions.get(id);
        if (session === undefined)
            throw new Error('录音会话不存在或已结束');
        session.frames += 1;
        this.calls.push(['append', id, bytes.byteLength]);
        return session;
    },
    async stop(id) {
        const session = this.sessions.get(id);
        if (session === undefined)
            throw new Error('录音会话不存在');
        session.status = 'completed';
        this.calls.push(['stop', id]);
        return session;
    },
    get(id) {
        return this.sessions.get(id) ?? null;
    },
    list() {
        return [...this.sessions.values()];
    },
    dispose() { },
};

const routes = makeMeetingRoutes(() => fakeHub, () => connection);
const server = createServer((req, res) => {
    const route = routes.find(entry => entry.kind === 'exact' && entry.path === req.url);
    if (route === undefined) {
        res.writeHead(404, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: 'not found' }));
        return;
    }
    route.handler(req, res).catch(() => {
        res.writeHead(500);
        res.end();
    });
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const origin = `http://127.0.0.1:${port}`;

/**
 * Post one JSON body to the bridge.
 * @param {string} path - the route path.
 * @param {object} body - the body to send.
 * @returns {Promise<{status: number, body: object}>} the answer.
 */
async function post(path, body) {
    const response = await fetch(`${origin}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin },
        body: JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
}

const started = await post('/api/dsh-cntokenworld-kb/meeting-start', { title: '例会' });
ok(started.status === 200 && started.body.ok === true, 'the recorder starts a meeting');
ok(started.body.value?.session?.id === 'session-1', 'the answer carries the session');

const chunk = await post('/api/dsh-cntokenworld-kb/meeting-chunk', { sessionId: 'session-1', chunk: Buffer.alloc(19200).toString('base64') });
ok(chunk.status === 200 && chunk.body.ok === true, 'the recorder takes an audio frame');
ok(fakeHub.calls.some(call => call[0] === 'append' && call[2] === 19200), 'the frame reached the hub with its bytes');

const broken = await post('/api/dsh-cntokenworld-kb/meeting-chunk', { sessionId: 'session-1', chunk: 'not base64 ***' });
ok(broken.status === 200 && broken.body.ok === false, 'the recorder refuses a broken frame');

const stopped = await post('/api/dsh-cntokenworld-kb/meeting-stop', { sessionId: 'session-1' });
ok(stopped.status === 200 && stopped.body.ok === true && stopped.body.value.session.status === 'completed', 'the recorder ends a meeting');

const state = await post('/api/dsh-cntokenworld-kb/meeting-state', { sessionId: 'session-1' });
ok(state.status === 200 && state.body.ok === true && state.body.value.session.id === 'session-1', 'the recorder reads the state');

const unknown = await post('/api/dsh-cntokenworld-kb/meeting-state', { sessionId: 'nope' });
ok(unknown.status === 200 && unknown.body.ok === false, 'the recorder reports an unknown session');

const listed = await post('/api/dsh-cntokenworld-kb/meeting-list', {});
ok(listed.status === 200 && listed.body.ok === true && listed.body.value.sessions.length === 1, 'the recorder lists the meetings');

const wrongMethod = await fetch(`${origin}/api/dsh-cntokenworld-kb/meeting-list`, { headers: { origin } });
ok(wrongMethod.status === 405, 'the recorder refuses a request that is not a POST');

const malformed = await fetch(`${origin}/api/dsh-cntokenworld-kb/meeting-start`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin },
    body: '{not json',
});
ok(malformed.status === 400, 'the recorder refuses a broken body');

// The report route: a transcript goes in, a model-written report comes out.
{
    const transcript = '今天我们讨论了语音输入的接入方案。';
    fakeHub.sessions.get('session-1').text = transcript;
    const reportCtx = {
        sessions: {
            get(id) {
                return id === 'session-1' ? { id } : undefined;
            },
        },
        sessionProjections: {
            snapshot() {
                return { values: { modelSelection: { next: { provider: 'deepseek', model: 'report-model' }, lastUsed: null } } };
            },
        },
        agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm' }) },
        llm: {
            async *stream(options) {
                ok(options?.model === 'report-model', 'the report uses the selected session model');
                yield { type: 'text-delta', index: 0, text: '## 会议报告\n' };
                yield { type: 'text-delta', index: 0, text: '语音输入接入' };
            },
        },
    };
    const reportRoutes = makeMeetingRoutes(() => fakeHub, () => connection, undefined, reportCtx);
    const reportServer = createServer((req, res) => {
        const route = reportRoutes.find(entry => entry.kind === 'exact' && entry.path === req.url);
        if (route === undefined) {
            res.writeHead(404);
            res.end();
            return;
        }
        route.handler(req, res).catch(() => {
            res.writeHead(500);
            res.end();
        });
    });
    await new Promise(resolve => reportServer.listen(0, '127.0.0.1', resolve));
    const reportOrigin = `http://127.0.0.1:${reportServer.address().port}`;
    const report = await fetch(`${reportOrigin}/api/dsh-cntokenworld-kb/meeting-report`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: reportOrigin },
        body: JSON.stringify({ sessionId: 'session-1', dshSessionId: 'session-1', title: '例会' }),
    }).then(response => response.json());
    ok(report.ok === true, 'the report route answers successfully');
    ok(report.value?.report === '## 会议报告\n语音输入接入', 'the report route returns the written report');
    ok(report.value?.model === 'report-model', 'the report route names the model');
    const noSession = await fetch(`${reportOrigin}/api/dsh-cntokenworld-kb/meeting-report`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: reportOrigin },
        body: JSON.stringify({ sessionId: 'missing' }),
    }).then(response => response.json());
    ok(noSession.ok === false, 'the report route refuses an unknown session');
    await new Promise(resolve => reportServer.close(resolve));
}

// The same door, with a real recognition service behind it.
const serviceUrl = process.env.ASR_URL ?? '';
if (serviceUrl !== '') {
    const wavPath = process.env.ASR_WAV ?? '/tmp/funasr-voice.wav';
    const buffer = await readFile(wavPath);
    const pcm = buffer.subarray(buffer.indexOf('data') + 8);
    const hub = new MeetingHub({
        getAsr: () => ({
            enabled: true,
            url: serviceUrl,
            token: process.env.ASR_TOKEN ?? '',
            mode: '2pass',
            hotwords: '',
            language: 'zh',
            sampleRate: 16000,
            chunkMs: 600,
        }),
    });
    const liveRoutes = makeMeetingRoutes(() => hub, () => connection);
    const liveServer = createServer((req, res) => {
        const route = liveRoutes.find(entry => entry.kind === 'exact' && entry.path === req.url);
        if (route === undefined) {
            res.writeHead(404);
            res.end();
            return;
        }
        route.handler(req, res).catch(() => {
            res.writeHead(500);
            res.end();
        });
    });
    await new Promise(resolve => liveServer.listen(0, '127.0.0.1', resolve));
    const livePort = liveServer.address().port;
    const liveOrigin = `http://127.0.0.1:${livePort}`;
    const liveStarted = await fetch(`${liveOrigin}/api/dsh-cntokenworld-kb/meeting-start`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: liveOrigin },
        body: JSON.stringify({ title: '真机联调' }),
    }).then(response => response.json());
    ok(liveStarted.ok === true, 'the recorder starts a meeting against the real service');
    const id = liveStarted.value?.session?.id ?? '';
    for (let offset = 0; offset < pcm.length; offset += 19200) {
        const frame = Buffer.from(pcm.subarray(offset, offset + 19200)).toString('base64');
        await fetch(`${liveOrigin}/api/dsh-cntokenworld-kb/meeting-chunk`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', origin: liveOrigin },
            body: JSON.stringify({ sessionId: id, chunk: frame }),
        });
        await new Promise(resolve => setTimeout(resolve, 300));
    }
    const liveStopped = await fetch(`${liveOrigin}/api/dsh-cntokenworld-kb/meeting-stop`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: liveOrigin },
        body: JSON.stringify({ sessionId: id }),
    }).then(response => response.json());
    const transcript = liveStopped.value?.session?.text ?? '';
    console.log(`- the transcript through the bridge: ${transcript}`);
    ok(liveStopped.ok === true && liveStopped.value.session.status === 'completed', 'the recorder ends a meeting against the real service');
    ok(transcript.trim() !== '', 'the meeting carries a transcript');
    hub.dispose();
    await new Promise(resolve => liveServer.close(resolve));
}

server.close();
if (failures > 0) {
    console.error(`not ok - ${failures} check(s) failed`);
    process.exit(1);
}
console.log('ok - the meeting routes pass every check');
process.exit(0);
