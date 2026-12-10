/**
 * The meeting recorder on the host side.
 *
 * A meeting is one recording: the browser hands the microphone frames to the
 * host, the host streams them into the recognition service, and the service's
 * answers are kept as the running text and the finalized sentences. The
 * transcript can then be turned into a knowledge base document, which is
 * where the minutes, the tasks and the prototypes find their material.
 */
import { FunAsrSession, RealtimeAsrSession, createAsrSession, checkAsrUrl, normalizeAsrUrl, parseHotwords } from './asr.js';

/** How many finished meetings are kept for the panel to read. */
const MAX_KEEP = 20;
/** The length of one audio frame the browser sends, in bytes (600 ms at 16 kHz, 16-bit). */
const DEFAULT_FRAME_BYTES = 19200;
/** The recording versions the recorder offers. */
const RECORDING_VERSIONS = ['personal', 'meeting'];
/**
 * How long the meeting (speaker-separation) service may take to decode one
 * recording. It runs an offline model over the whole audio on CPU, so a
 * minute of speech can easily need tens of seconds; the streaming service
 * answers in milliseconds and keeps the short default.
 */
const MEETING_FINISH_TIMEOUT_MS = 120_000;

/**
 * One recording session.
 */
export class MeetingSession {
    /**
     * @param {object} options - the session options.
     * @param {string} options.id - the session id.
     * @param {string} options.title - the meeting title.
     * @param {object} options.asr - the resolved recognition settings.
     * @param {string} [options.version] - `personal` (streaming) or `meeting` (speaker separation).
     */
    constructor(options) {
        this.id = options.id;
        this.title = options.title;
        this.asr = options.asr;
        this.version = RECORDING_VERSIONS.includes(options?.version) ? options.version : 'personal';
        this.createdAt = Date.now();
        this.status = 'recording';
        this.online = '';
        this.segments = [];
        /** The speaker attributed sentences of the meeting service. */
        this.speakers = [];
        this.text = '';
        this.error = null;
        this.audioBytes = 0;
        this.frames = 0;
        this.connection = null;
        /** The live streaming connection (meeting version only): subtitles while recording. */
        this.liveConnection = null;
        /** Sentences finalized before the current connection was opened. */
        this.baseSegments = [];
    }

    /**
     * The state of this session, as the browser sees it.
     * @returns {object} the snapshot.
     */
    snapshot() {
        return {
            id: this.id,
            title: this.title,
            version: this.version,
            createdAt: this.createdAt,
            status: this.status,
            online: this.online,
            segments: [...this.segments],
            speakers: this.speakers.map(entry => ({ ...entry })),
            text: this.text,
            error: this.error,
            audioBytes: this.audioBytes,
            frames: this.frames,
            durationMs: this.frames * 600,
        };
    }
}

/**
 * The meetings the host knows about.
 */
export class MeetingHub {
    /**
     * @param {object} options - the hub options.
     * @param {() => object} options.getAsr - accessor for the live recognition settings.
     * @param {object} [options.logger] - the plugin logger.
     */
    constructor(options) {
        this.getAsr = options?.getAsr ?? (() => ({}));
        this.logger = options?.logger;
        this.sessions = new Map();
        this.order = [];
    }

    /** Log something through the plugin logger, when there is one. */
    _log(level, message) {
        const logger = this.logger;
        // Cordis' logger is a callable object whose methods use `this`. Calling
        // an extracted method loses that receiver and throws
        // "this is not a function", so keep the logger as the receiver here.
        const fn = logger?.[level];
        if (typeof fn === 'function')
            fn.call(logger, message);
    }

    /**
     * Open one recognition connection for a session.
     *
     * The meeting version actually keeps two connections: the speaker-separation
     * service (silent while recording, decodes the whole audio at the end) and,
     * when the streaming service is configured, a live connection to it that
     * shows words while the meeting runs. The final transcript always comes
     * from the speaker-separation service.
     *
     * Finalized sentences from earlier connections (a resumed recording) are
     * kept in `baseSegments`, so the transcript keeps growing across reconnects
     * instead of being replaced by the newest connection's text.
     * @param {MeetingSession} session - the session to connect.
     * @param {object} asr - the resolved recognition settings.
     * @param {string} [language] - the language hint.
     * @param {'primary'|'live'} [role] - which connection this is.
     * @returns {Promise<FunAsrSession|null>} the connected session (null when unavailable).
     */
    async _openConnection(session, asr, language, role = 'primary') {        const connection = createAsrSession({
            url: normalizeAsrUrl(asr.url),
            token: asr.token,
            model: asr.model,
            mode: asr.mode,
            hotwords: parseHotwords(asr.hotwords),
            language: typeof language === 'string' ? language : asr.language,
            sampleRate: asr.sampleRate,
            onEvent: (event) => {
                if (event.type === 'online')
                    session.online = event.online;
                else if (event.type === 'offline') {
                    session.online = '';
                    if (role === 'live') {
                        // The live connection's finalized sentences are a preview;
                        // the meeting service's result replaces them at the end.
                        session.segments = [...session.baseSegments, ...event.segments];
                        session.text = session.segments.join('');
                        return;
                    }
                    session.segments = [...session.baseSegments, ...event.segments];
                    session.text = session.segments.join('');
                    // The meeting service attributes its sentences to speakers;
                    // the streaming service never sends that list.
                    if (Array.isArray(event.speakers))
                        session.speakers = event.speakers.map(entry => ({ ...entry }));
                }
                else if (event.type === 'error') {
                    session.error = event.error;
                }
            },
            onError: (error) => {
                session.error = String(error?.message ?? error);
                this._log('warn', `dsh-cntokenworld-kb: 语音识别出错：${session.error}`);
            },
        });
        try {
            await connection.connect();
        }
        catch (error) {
            if (role === 'live') {
                // Without the streaming service the meeting still records; the
                // transcript simply appears after the recording ends.
                this._log('warn', `dsh-cntokenworld-kb: 实时字幕服务不可用，会议录音将不显示实时字幕：${String(error?.message ?? error)}`);
                return null;
            }
            throw new Error(`无法连接语音识别服务：${String(error?.message ?? error)}`);
        }
        return connection;
    }

    /**
     * Open the live (streaming) connection for a meeting version, when the
     * streaming service is configured. Never throws: live subtitles are a
     * convenience, the speaker-attributed transcript is the point.
     * @param {MeetingSession} session - the session.
     * @returns {Promise<FunAsrSession|null>} the live connection (null when unavailable).
     */
    async _openLiveConnection(session) {
        const live = this.getAsr()?.asr;
        if (live?.enabled !== true || typeof live.url !== 'string' || live.url === '')
            return null;
        try {
            if (checkAsrUrl(live.url) !== '')
                return null;
        }
        catch {
            return null;
        }
        return this._openConnection(session, live, session.asr?.language, 'live');
    }

    /**
     * Start a recording: open the recognition connection and wait for it.
     *
     * The recorder offers two versions, each against its own service: the
     * personal version streams into the FunASR online runtime (words appear
     * while the speaker talks), the meeting version records into the
     * speaker-separation service, which decodes the whole recording at once
     * and attributes the sentences to speakers.
     * @param {object} options - the recording options.
     * @param {string} [options.title] - the meeting title.
     * @param {string} [options.language] - the language hint.
     * @param {string} [options.version] - `personal` or `meeting`.
     * @returns {Promise<object>} the session snapshot.
     */
    async start(options) {
        const version = RECORDING_VERSIONS.includes(options?.version) ? options.version : 'personal';
        const asr = version === 'meeting' ? (this.getAsr()?.asrMeeting ?? {}) : (this.getAsr() ?? {});
        if (Object.keys(asr).length === 0)
            throw new Error('语音识别未启用：请在插件配置里打开「语音识别」并填写服务地址');
        if (asr.enabled !== true) {
            throw new Error(version === 'meeting'
                ? '会议识别未启用：请在插件配置里打开「会议识别」并填写服务地址'
                : '语音识别未启用：请在插件配置里打开「语音识别」并填写服务地址');
        }
        const problem = checkAsrUrl(asr.url);
        if (problem !== '')
            throw new Error(problem);
        const id = globalThis.crypto?.randomUUID?.() ?? `meeting-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
        const session = new MeetingSession({
            id,
            title: typeof options?.title === 'string' && options.title.trim() !== '' ? options.title.trim() : '未命名会议',
            asr,
            version,
        });
        session.connection = await this._openConnection(session, asr, options?.language);
        if (version === 'meeting')
            session.liveConnection = await this._openLiveConnection(session);
        this.sessions.set(id, session);
        this.order.push(id);
        this._trim();
        this._log('info', `dsh-cntokenworld-kb: meeting ${id} (${version}) started against ${asr.url}`);
        return session.snapshot();
    }

    /**
     * Continue an existing (finished) meeting: open a fresh recognition
     * connection and append new audio, keeping the transcript spoken so far.
     * @param {string} id - the session to resume.
     * @param {object} [options] - the recording options.
     * @param {string} [options.language] - the language hint.
     * @returns {Promise<object>} the session snapshot.
     */
    async resume(id, options) {
        const session = this.sessions.get(id);
        if (session === undefined)
            throw new Error('录音会话不存在');
        if (session.status === 'recording')
            return session.snapshot();
        // Keep everything finalized so far as the base for the new connection.
        session.baseSegments = [...session.segments];
        session.error = null;
        const asr = session.version === 'meeting' ? (this.getAsr()?.asrMeeting ?? {}) : (this.getAsr() ?? {});
        session.asr = asr;
        session.connection = await this._openConnection(session, asr, options?.language, session.version);
        if (session.version === 'meeting')
            session.liveConnection = await this._openLiveConnection(session);
        session.status = 'recording';
        this._log('info', `dsh-cntokenworld-kb: meeting ${id} (${session.version}) resumed against ${asr.url}`);
        return session.snapshot();
    }

    /**
     * Hand one recorded frame to the recognition service.
     * @param {string} id - the session id.
     * @param {Uint8Array} bytes - the raw PCM bytes.
     * @returns {object} the session snapshot.
     */
    append(id, bytes) {
        const session = this.sessions.get(id);
        if (session === undefined)
            throw new Error('录音会话不存在或已结束');
        if (session.status !== 'recording')
            throw new Error('录音会话已结束');
        // The meeting version keeps two connections: the speaker-separation
        // service (one result at the end) and the live streaming service
        // (words while the speaker talks). Both hear the same audio.
        session.connection?.sendAudio(bytes);
        session.liveConnection?.sendAudio(bytes);
        session.audioBytes += bytes.byteLength;
        session.frames += 1;
        return session.snapshot();
    }

    /**
     * Check one recognition service without recording anything.
     *
     * The recorder has three moving parts: the settings, the connection to the
     * service and the microphone in the browser. This probe covers the first
     * two, so a failure can be pinned down instead of guessed at. The version
     * picks which service is probed: the personal one streams, the meeting one
     * decodes a short probe clip at the end.
     * @param {object} [options] - the probe options.
     * @param {string} [options.version] - `personal` or `meeting`.
     * @returns {Promise<object>} the report.
     */
    async selftest(options) {
        const version = RECORDING_VERSIONS.includes(options?.version) ? options.version : 'personal';
        const asr = version === 'meeting' ? (this.getAsr()?.asrMeeting ?? {}) : (this.getAsr() ?? {});
        const hotwords = parseHotwords(asr.hotwords ?? '');
        const report = {
            version,
            enabled: asr.enabled === true,
            url: typeof asr.url === 'string' ? asr.url : '',
            mode: version === 'personal' && typeof asr.mode === 'string' ? asr.mode : '',
            language: typeof asr.language === 'string' ? asr.language : '',
            hotwordCount: hotwords === '' ? 0 : Object.keys(JSON.parse(hotwords)).length,
            urlProblem: checkAsrUrl(asr.url ?? ''),
            connected: false,
            detail: '',
        };
        if (report.enabled !== true) {
            report.detail = version === 'meeting'
                ? '会议识别未启用：请在插件配置里打开「会议识别」并填写服务地址'
                : '语音识别未启用：请在插件配置里打开「语音识别」并填写服务地址';
            return report;
        }
        if (report.urlProblem !== '') {
            report.detail = report.urlProblem;
            return report;
        }
        const probe = createAsrSession({
            url: asr.url,
            token: asr.token,
            model: asr.model,
            mode: asr.mode,
            hotwords,
            language: asr.language,
            sampleRate: asr.sampleRate,
        });
        try {
            await probe.connect();
            report.connected = true;
            // A tenth of a second of silence: enough for the service to accept
            // the stream, short enough to stay quick.
            probe.sendAudio(new Uint8Array(3200));
            await probe.finish(5000);
            report.detail = '已连接识别服务';
        }
        catch (error) {
            report.detail = String(error?.message ?? error);
        }
        finally {
            probe.close();
        }
        return report;
    }

    /**
     * The recognition configuration of both recording versions.
     *
     * This reads the configuration only: it never opens a connection, so the
     * client can decide whether to offer the recorder without waking the
     * recognition service on every panel open.
     * @returns {object} the state of both versions.
     */
    status() {
        const asr = this.getAsr() ?? {};
        const describe = (version, source) => {
            const url = typeof source.url === 'string' ? source.url : '';
            const urlProblem = checkAsrUrl(url);
            const enabled = source.enabled === true;
            const hotwords = parseHotwords(source.hotwords ?? '');
            return {
                version,
                enabled,
                url,
                urlProblem,
                // The recorder may only run when the service is switched on
                // and its address is usable.
                usable: enabled && urlProblem === '',
                mode: version === 'personal' && typeof source.mode === 'string' ? source.mode : '',
                language: typeof source.language === 'string' ? source.language : '',
                hotwordCount: hotwords === '' ? 0 : Object.keys(JSON.parse(hotwords)).length,
                detail: enabled
                    ? urlProblem
                    : (version === 'meeting'
                        ? '会议识别未启用：请在插件配置里打开「会议识别」并填写服务地址'
                        : '语音识别未启用：请在插件配置里打开「语音识别」并填写服务地址'),
            };
        };
        return {
            personal: describe('personal', asr),
            meeting: describe('meeting', asr.asrMeeting ?? {}),
        };
    }

    /**
     * Finish a recording and wait for the last sentence.
     *
     * The meeting (speaker-separation) service decodes the whole recording on
     * CPU, so it gets a much wider window than the streaming service.
     * @param {string} id - the session id.
     * @param {number} [timeoutMs] - how long to wait for the final sentence.
     * @returns {Promise<object>} the session snapshot.
     */
    async stop(id, timeoutMs) {
        const session = this.sessions.get(id);
        if (session === undefined)
            throw new Error('录音会话不存在');
        const effectiveTimeout = session.version === 'meeting'
            ? Math.max(timeoutMs ?? 0, MEETING_FINISH_TIMEOUT_MS)
            : (timeoutMs ?? 15000);
        if (session.status === 'recording') {
            session.status = 'finalizing';
            try {
                const snapshot = await session.connection?.finish(effectiveTimeout);
                if (snapshot !== undefined) {
                    session.online = snapshot.online;
                    // A resumed meeting keeps earlier sentences in
                    // `baseSegments`; this connection only knows the sentences
                    // it finalized itself, so join both parts here.
                    session.segments = [...session.baseSegments, ...(snapshot.segments ?? [])];
                    session.text = session.segments.join('');
                }
            }
            catch (error) {
                session.error = String(error?.message ?? error);
            }
            session.connection?.close();
            // The live connection only previewed the words while recording;
            // the speaker-attributed result above is the transcript. Drop it.
            session.liveConnection?.close();
            session.status = session.error === null ? 'completed' : 'error';
        }
        return session.snapshot();
    }

    /**
     * Read one session.
     * @param {string} id - the session id.
     * @returns {object|null} the snapshot, or null when the session is unknown.
     */
    get(id) {
        const session = this.sessions.get(id);
        return session === undefined ? null : session.snapshot();
    }

    /**
     * List the sessions, newest first.
     * @returns {object[]} the snapshots.
     */
    list() {
        return [...this.order]
            .reverse()
            .map(id => this.sessions.get(id)?.snapshot())
            .filter(entry => entry !== undefined);
    }

    /** Close every open connection and forget the sessions. */
    dispose() {
        for (const session of this.sessions.values()) {
            session.connection?.close();
            session.liveConnection?.close();
        }
        this.sessions.clear();
        this.order = [];
    }

    /** Forget the oldest finished sessions, so the host does not grow. */
    _trim() {
        while (this.order.length > MAX_KEEP) {
            const id = this.order.shift();
            const session = this.sessions.get(id);
            // A recording that is still running keeps its place in the order.
            if (session !== undefined && session.status === 'recording') {
                this.order.unshift(id);
                break;
            }
            this.sessions.delete(id);
        }
    }
}

export { DEFAULT_FRAME_BYTES };
