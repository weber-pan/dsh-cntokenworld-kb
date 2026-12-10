/**
 * The streaming speech recognition client.
 *
 * The recognition service is a FunASR online runtime
 * (`funasr-runtime-sdk-online-cpu`): it speaks WebSocket only, takes 16-bit
 * PCM audio frames, and answers with an *online* hypothesis while the speaker
 * talks and an *offline* sentence once the utterance ends.
 *
 * The plugin never touches that service from the browser: the browser hands
 * the recorded audio to the host, and the host owns the connection, so the
 * gateway token stays on this side of the fence.
 */

/** The sample rate the runtime expects. 8 kHz is accepted as well, 16 kHz is the default. */
export const DEFAULT_SAMPLE_RATE = 16000;
/** How much audio one frame carries. The runtime's own client sends 600 ms. */
export const DEFAULT_CHUNK_MS = 600;
/** The recognition modes the runtime understands. */
export const ASR_MODES = ['2pass', 'online', 'offline'];
/** The weight a hot word gets when the user does not name one. */
const DEFAULT_HOTWORD_WEIGHT = 20;

/**
 * Turn whatever the user typed into a WebSocket address.
 *
 * `http://` and `https://` are accepted and mapped, because a gateway is
 * often configured with an ordinary URL first and the WebSocket scheme is
 * only added later.
 * @param {unknown} raw - the configured address.
 * @returns {string} the address, or an empty string when nothing is configured.
 */
export function normalizeAsrUrl(raw) {
    const value = String(raw ?? '').trim();
    if (value === '')
        return '';
    if (/^http:\/\//i.test(value))
        return value.replace(/^http:\/\//i, 'ws://');
    if (/^https:\/\//i.test(value))
        return value.replace(/^https:\/\//i, 'wss://');
    return value;
}

/**
 * Parse the hot word list into the JSON object the runtime expects.
 *
 * Every line is one word with an optional weight, for example
 * `通义千问 30` or `通义千问`. The runtime reads the object as a string, so
 * the value is serialized here.
 * @param {unknown} raw - the configured hot words, one per line.
 * @returns {string} the serialized object, or an empty string.
 */
export function parseHotwords(raw) {
    const entries = {};
    for (const line of String(raw ?? '').split(/[\n,;]+/)) {
        const trimmed = line.trim();
        if (trimmed === '')
            continue;
        const match = /^(.*?)[\s,]+(\d+(?:\.\d+)?)$/.exec(trimmed);
        if (match === null) {
            entries[trimmed] = DEFAULT_HOTWORD_WEIGHT;
            continue;
        }
        entries[match[1].trim()] = Number(match[2]);
    }
    return Object.keys(entries).length === 0 ? '' : JSON.stringify(entries);
}

/**
 * Check whether an address can be used for recognition.
 * @param {string} url - the configured address.
 * @returns {string} an empty string when the address is usable, a message otherwise.
 */
export function checkAsrUrl(url) {
    const value = normalizeAsrUrl(url);
    if (value === '')
        return '未配置语音识别服务地址';
    let parsed;
    try {
        parsed = new URL(value);
    }
    catch {
        return `语音识别服务地址不是合法 URL：${value}`;
    }
    if (parsed.protocol !== 'ws:' && parsed.protocol !== 'wss:') {
        return `语音识别服务地址必须使用 ws:// 或 wss://，当前为 ${parsed.protocol}`;
    }
    return '';
}

/**
 * A connection hint for the common wss-vs-ws mistake.
 *
 * FunASR speaks plaintext WebSocket. A `wss://` address against a local
 * service fails before any frame is exchanged, which used to surface as a
 * bare "语音识别连接出错". Point the user at the likely cause instead.
 * @param {string} url - the address that was tried.
 * @param {Error} error - the underlying failure.
 * @returns {Error} the annotated error.
 */
export function describeConnectionError(url, error) {
    const message = String(error?.message ?? error ?? '语音识别连接出错');
    let parsed;
    try {
        parsed = new URL(normalizeAsrUrl(url));
    }
    catch {
        return error instanceof Error ? error : new Error(message);
    }
    const local = /^(127\.|localhost$|\[::1\]|^0\.0\.0\.0$)/i.test(parsed.hostname);
    if (parsed.protocol === 'wss:' && local) {
        return new Error(`${message}：本地 FunASR 是明文服务，请把地址里的 wss:// 改成 ws://（例如 ws://127.0.0.1:10096）`);
    }
    if (parsed.protocol === 'ws:' && !local && /dsh-app|127\.0\.0\.1/i.test(typeof location === 'undefined' ? '' : String(location.host))) {
        return new Error(`${message}：请确认识别服务地址可被本机访问`);
    }
    return error instanceof Error ? error : new Error(message);
}

/** Turn whatever a WebSocket implementation hands over into bytes. */
function toBytes(data) {
    if (data instanceof Uint8Array)
        return data;
    if (data instanceof ArrayBuffer)
        return new Uint8Array(data);
    if (ArrayBuffer.isView(data))
        return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    return new Uint8Array(0);
}

/** Adapt the `ws` package to the tiny socket interface used here. */
function wrapNodeSocket(socket) {
    return {
        send(text) {
            if (socket.readyState === 1)
                socket.send(text);
        },
        sendBinary(bytes) {
            if (socket.readyState === 1)
                socket.send(Buffer.from(bytes));
        },
        close() {
            try {
                socket.close();
            }
            catch {
                // The socket is already gone.
            }
        },
        onOpen(listener) {
            socket.on('open', listener);
        },
        onMessage(listener) {
            socket.on('message', (data, isBinary) => {
                if (isBinary)
                    listener(toBytes(data));
                else
                    listener(String(data));
            });
        },
        onError(listener) {
            socket.on('error', error => listener(error instanceof Error ? error : new Error(String(error))));
        },
        onClose(listener) {
            socket.on('close', (code, reason) => listener(code, String(reason ?? '')));
        },
    };
}

/** Adapt the runtime's own WebSocket to the same tiny interface. */
function wrapRuntimeSocket(socket) {
    socket.binaryType = 'arraybuffer';
    return {
        send(text) {
            if (socket.readyState === 1)
                socket.send(text);
        },
        sendBinary(bytes) {
            if (socket.readyState === 1) {
                const view = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
                socket.send(view);
            }
        },
        close() {
            try {
                socket.close();
            }
            catch {
                // The socket is already gone.
            }
        },
        onOpen(listener) {
            socket.addEventListener('open', () => listener());
        },
        onMessage(listener) {
            socket.addEventListener('message', (event) => {
                const data = event.data;
                if (typeof data === 'string') {
                    listener(data);
                    return;
                }
                if (data instanceof ArrayBuffer) {
                    listener(new Uint8Array(data));
                    return;
                }
                if (data && typeof data.text === 'function') {
                    data.text().then(text => listener(text));
                }
            });
        },
        onError(listener) {
            socket.addEventListener('error', () => listener(new Error('语音识别连接出错')));
        },
        onClose(listener) {
            socket.addEventListener('close', event => listener(event.code ?? 1006, String(event.reason ?? '')));
        },
    };
}

/**
 * Open one WebSocket to the recognition service.
 *
 * The `ws` package is preferred, because it can send the gateway token as a
 * header. The runtime's own WebSocket is the fallback: it cannot set
 * headers, so the token travels in the query string instead.
 * @param {string} url - the WebSocket address.
 * @param {Record<string, string>} headers - the headers to send.
 * @returns {Promise<object>} the wrapped socket.
 */
async function openSocket(url, headers) {
    const module = await import('ws').catch(() => null);
    const Impl = module?.WebSocket ?? module?.default;
    if (typeof Impl === 'function')
        return wrapNodeSocket(new Impl(url, { headers }));
    if (typeof WebSocket === 'function')
        return wrapRuntimeSocket(new WebSocket(url));
    throw new Error('当前运行环境没有可用的 WebSocket 实现：请在 Node 22 以上运行，或安装 ws 包');
}

/**
 * One recognition connection.
 *
 * The session owns the socket, the running hypothesis and the sentences the
 * service has finalized. Callers read {@link snapshot} for the state and
 * receive events through the `onEvent` callback.
 */
export class FunAsrSession {
    /**
     * @param {object} options - the session options.
     * @param {string} options.url - the WebSocket address of the service.
     * @param {string} [options.token] - the gateway token.
     * @param {string} [options.mode] - `2pass`, `online` or `offline`.
     * @param {string} [options.hotwords] - the serialized hot word object.
     * @param {string} [options.language] - the language hint.
     * @param {number} [options.sampleRate] - the sample rate of the audio.
     * @param {(event: object) => void} [options.onEvent] - the event sink.
     * @param {(error: Error) => void} [options.onError] - the error sink.
     * @param {(url: string, headers: Record<string, string>) => Promise<object>} [options.openSocket] - the socket factory, replaced by the tests.
     */
    constructor(options) {
        this.url = normalizeAsrUrl(options?.url);
        this.token = typeof options?.token === 'string' ? options.token.trim() : '';
        this.mode = ASR_MODES.includes(options?.mode) ? options.mode : '2pass';
        this.hotwords = typeof options?.hotwords === 'string' ? options.hotwords : '';
        this.language = typeof options?.language === 'string' ? options.language : '';
        this.sampleRate = typeof options?.sampleRate === 'number' ? options.sampleRate : DEFAULT_SAMPLE_RATE;
        this.onEvent = typeof options?.onEvent === 'function' ? options.onEvent : () => { };
        this.onError = typeof options?.onError === 'function' ? options.onError : () => { };
        this.openSocket = typeof options?.openSocket === 'function' ? options.openSocket : openSocket;
        /** The running hypothesis of the current utterance. */
        this.online = '';
        /** The sentences the service has finalized. */
        this.segments = [];
        /**
         * The speaker attributed sentences, when the service separates them.
         *
         * The meeting service decodes the whole recording at once and reports
         * one entry per sentence with the speaker it belongs to; the personal
         * service streams and never fills this list.
         * @type {{spk: number, text: string, start: number, end: number}[]}
         */
        this.speakers = [];
        /** Everything that was said, finalized sentences joined. */
        this.text = '';
        /** The last error of this connection. */
        this.error = null;
        this.socket = null;
        this.closed = false;
        this._finalPromise = null;
        this._finalResolve = null;
        /** Whether the service has already sent its last answer. */
        this._finalized = false;
    }

    /**
     * The state of this connection, as the browser sees it.
     * @returns {object} the snapshot.
     */
    snapshot() {
        return {
            online: this.online,
            segments: [...this.segments],
            speakers: this.speakers.map(entry => ({ ...entry })),
            text: this.text,
            error: this.error ? String(this.error.message ?? this.error) : null,
            closed: this.closed,
        };
    }

    /**
     * Open the connection and send the first frame.
     *
     * The runtime expects one JSON frame that describes the stream before the
     * audio starts; without `chunk_size` the service cannot cut the frames.
     * @returns {Promise<void>} resolved once the first frame is sent.
     */
    async connect() {
        const problem = checkAsrUrl(this.url);
        if (problem !== '')
            throw new Error(problem);
        const headers = {};
        if (this.token !== '') {
            headers.Authorization = `Bearer ${this.token}`;
            headers['X-Api-Key'] = this.token;
        }
        let target = this.url;
        if (this.token !== '') {
            // The fallback WebSocket cannot set headers, so the token also
            // travels in the query string.
            const separator = target.includes('?') ? '&' : '?';
            target = `${target}${separator}token=${encodeURIComponent(this.token)}`;
        }
        const socket = await this.openSocket(target, headers);
        this.socket = socket;
        await new Promise((resolve, reject) => {
            let settled = false;
            socket.onOpen(() => {
                settled = true;
                resolve();
            });
            socket.onError((error) => {
                if (!settled) {
                    settled = true;
                    reject(describeConnectionError(this.url, error));
                    return;
                }
                this._fail(describeConnectionError(this.url, error));
            });
            socket.onClose((code, reason) => {
                if (!settled) {
                    settled = true;
                    reject(describeConnectionError(this.url, new Error(`语音识别连接被关闭（${code}${reason === '' ? '' : ` ${reason}`}）`)));
                    return;
                }
                this.closed = true;
                this.onEvent({ type: 'close', ...this.snapshot() });
            });
        });
        socket.onMessage((data) => {
            if (typeof data !== 'string')
                return;
            this._handleMessage(data);
        });
        const first = {
            mode: this.mode,
            wav_name: `dsh-${Date.now()}`,
            is_speaking: true,
            wav_format: 'pcm',
            chunk_size: [5, 10, 5],
            itn: true,
            audio_fs: this.sampleRate,
        };
        if (this.hotwords !== '')
            first.hotwords = this.hotwords;
        if (this.language !== '')
            first.language = this.language;
        socket.send(JSON.stringify(first));
    }

    /**
     * Send one frame of 16-bit PCM audio.
     * @param {Uint8Array} bytes - the raw PCM bytes.
     * @returns {void} nothing.
     */
    sendAudio(bytes) {
        if (this.socket === null || this.closed)
            return;
        this.socket.sendBinary(bytes);
    }

    /**
     * Tell the service that the recording ended and wait for the last result.
     * @param {number} [timeoutMs] - how long to wait for the final sentence.
     * @returns {Promise<object>} the final snapshot.
     */
    async finish(timeoutMs = 15000) {
        if (this.socket === null)
            return this.snapshot();
        if (this._finalized) {
            // The service has already sent its last answer: there is nothing
            // left to wait for.
            return this.snapshot();
        }
        if (this._finalPromise === null) {
            this._finalPromise = new Promise((resolve) => {
                this._finalResolve = resolve;
            });
        }
        const settled = this._finalPromise;
        this.socket.send(JSON.stringify({ is_speaking: false }));
        const timer = setTimeout(() => {
            this._finalResolve?.(this.snapshot());
            this._finalPromise = null;
            this._finalResolve = null;
        }, timeoutMs);
        const snapshot = await settled;
        clearTimeout(timer);
        this._finalPromise = null;
        this._finalResolve = null;
        return snapshot;
    }

    /**
     * Close the connection.
     * @returns {void} nothing.
     */
    close() {
        this.closed = true;
        this.socket?.close();
    }

    /** Record an error and tell the caller about it. */
    _fail(error) {
        this.error = error instanceof Error ? error : new Error(String(error));
        this.onError(this.error);
        this.onEvent({ type: 'error', ...this.snapshot() });
    }

    /** Read one message from the service. */
    _handleMessage(raw) {
        let payload;
        try {
            payload = JSON.parse(raw);
        }
        catch {
            return;
        }
        if (typeof payload !== 'object' || payload === null)
            return;
        const text = typeof payload.text === 'string' ? payload.text : '';
        if (payload.mode === '2pass-online') {
            this.online = text;
            this.onEvent({ type: 'online', ...this.snapshot() });
            return;
        }
        if (payload.is_final === true || payload.mode === '2pass-offline') {
            if (text !== '') {
                this.segments.push(text);
                this.text = this.segments.join('');
            }
            this.online = '';
            if (payload.is_final === true)
                this._finalized = true;
            // The meeting service decodes the whole recording at once and
            // reports one attributed sentence per speaker; keep that list so
            // the panel can show who said what. The personal service never
            // sends it, and an absent list just leaves the previous value.
            if (Array.isArray(payload.spk_info)) {
                this.speakers = payload.spk_info
                    .filter(entry => entry !== null && typeof entry === 'object')
                    .map(entry => ({
                        spk: typeof entry.spk === 'number' ? entry.spk : 0,
                        text: typeof entry.text === 'string' ? entry.text : '',
                        start: typeof entry.start === 'number' ? entry.start : 0,
                        end: typeof entry.end === 'number' ? entry.end : 0,
                    }))
                    .filter(entry => entry.text !== '');
            }
            this.onEvent({ type: 'offline', ...this.snapshot(), sentences: payload.stamp_sents ?? [] });
            if (this._finalResolve !== null && payload.is_final === true) {
                const resolve = this._finalResolve;
                this._finalPromise = null;
                this._finalResolve = null;
                resolve(this.snapshot());
            }
        }
    }
}

/**
 * Encode raw bytes as base64 the way the Realtime protocol wants them.
 *
 * The host runs on Node, where `Buffer` does this in one call; the browser
 * fallback (used only when `ws` is missing) walks the bytes by hand the same
 * way the meeting panel does.
 * @param {Uint8Array} bytes - the raw PCM bytes.
 * @returns {string} the base64 text.
 */
function bytesToBase64Host(bytes) {
    const view = bytes instanceof Uint8Array
        ? bytes
        : new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (typeof Buffer === 'function')
        return Buffer.from(view).toString('base64');
    let binary = '';
    const step = 0x8000;
    for (let i = 0; i < view.length; i += step)
        binary += String.fromCharCode.apply(null, view.subarray(i, i + step));
    return typeof btoa === 'function' ? btoa(binary) : '';
}

/**
 * Build the Realtime endpoint from whatever the user typed.
 *
 * A gateway such as new-api is configured with an ordinary base address
 * (`http://host:10003`); the protocol conversion and the `/v1/realtime`
 * path happen here, so the user never has to type the endpoint by hand.
 * An address that already names the endpoint passes through unchanged.
 * @param {string} url - the configured address, already scheme-normalized.
 * @param {string} model - the model the gateway should route to.
 * @returns {string} the full Realtime endpoint.
 */
export function normalizeRealtimeUrl(url, model) {
    let value = String(url ?? '').trim().replace(/\/+$/, '');
    if (!/\/v1\/realtime$/.test(value))
        value = `${value}/v1/realtime`;
    const wanted = String(model ?? '').trim();
    if (wanted === '' || /[?&]model=/.test(value))
        return value;
    return `${value}?model=${encodeURIComponent(wanted)}`;
}

/**
 * Whether the configured address names a Realtime endpoint.
 * @param {string} url - the configured address, already scheme-normalized.
 * @returns {boolean} true when the path already ends with `/v1/realtime`.
 */
export function isRealtimeUrl(url) {
    return /\/v1\/realtime(\?|$)/.test(String(url ?? '').trim());
}

/**
 * One OpenAI Realtime recognition connection.
 *
 * Speaks the Realtime protocol the gateways (new-api included) relay:
 * `session.update` opens the stream, `input_audio_buffer.append` carries the
 * base64 PCM, `input_audio_buffer.commit` ends the utterance, and the answers
 * arrive as `input_audio_transcription.delta` (the running hypothesis) and
 * `...completed` (the finalized sentence). The public surface matches
 * {@link FunAsrSession}, so the meeting service can hold either without
 * caring which protocol the configured service speaks.
 */
export class RealtimeAsrSession {
    /**
     * @param {object} options - the session options.
     * @param {string} options.url - the gateway base or full endpoint.
     * @param {string} [options.token] - the gateway token.
     * @param {string} [options.model] - the model the gateway routes to.
     * @param {number} [options.sampleRate] - the sample rate of the audio.
     * @param {(event: object) => void} [options.onEvent] - the event sink.
     * @param {(error: Error) => void} [options.onError] - the error sink.
     * @param {(url: string, headers: Record<string, string>) => Promise<object>} [options.openSocket] - the socket factory, replaced by the tests.
     */
    constructor(options) {
        this.url = normalizeAsrUrl(options?.url);
        this.token = typeof options?.token === 'string' ? options.token.trim() : '';
        this.model = typeof options?.model === 'string' ? options.model.trim() : '';
        this.sampleRate = typeof options?.sampleRate === 'number' ? options.sampleRate : DEFAULT_SAMPLE_RATE;
        this.onEvent = typeof options?.onEvent === 'function' ? options.onEvent : () => { };
        this.onError = typeof options?.onError === 'function' ? options.onError : () => { };
        this.openSocket = typeof options?.openSocket === 'function' ? options.openSocket : openSocket;
        this.online = '';
        this.segments = [];
        this.speakers = [];
        this.text = '';
        this.error = null;
        this.socket = null;
        this.closed = false;
        this._finalPromise = null;
        this._finalResolve = null;
    }

    /**
     * The state of this connection, as the browser sees it.
     * @returns {object} the snapshot.
     */
    snapshot() {
        return {
            online: this.online,
            segments: [...this.segments],
            speakers: this.speakers.map(entry => ({ ...entry })),
            text: this.text,
            error: this.error ? String(this.error.message ?? this.error) : null,
            closed: this.closed,
        };
    }

    /**
     * Open the connection and start the Realtime session.
     * @returns {Promise<void>} resolved once the handshake and the session update are sent.
     */
    async connect() {
        let problem = checkAsrUrl(this.url);
        if (problem !== '')
            throw new Error(problem);
        let target = normalizeRealtimeUrl(this.url, this.model);
        if (this.token !== '') {
            // The fallback WebSocket cannot set headers, so the token also
            // travels in the query string.
            const separator = target.includes('?') ? '&' : '?';
            target = `${target}${separator}token=${encodeURIComponent(this.token)}`;
        }
        const headers = {};
        if (this.token !== '')
            headers.Authorization = `Bearer ${this.token}`;
        const socket = await this.openSocket(target, headers);
        this.socket = socket;
        await new Promise((resolve, reject) => {
            let settled = false;
            socket.onOpen(() => {
                settled = true;
                resolve();
            });
            socket.onError((error) => {
                if (!settled) {
                    settled = true;
                    reject(describeConnectionError(this.url, error));
                    return;
                }
                this._fail(describeConnectionError(this.url, error));
            });
            socket.onClose((code, reason) => {
                if (!settled) {
                    settled = true;
                    reject(describeConnectionError(this.url, new Error(`语音识别连接被关闭（${code}${reason === '' ? '' : ` ${reason}`}）`)));
                    return;
                }
                this.closed = true;
                this.onEvent({ type: 'close', ...this.snapshot() });
            });
        });
        socket.onMessage((data) => {
            if (typeof data !== 'string')
                return;
            this._handleMessage(data);
        });
        const update = { type: 'session.update', modalities: ['text'] };
        if (this.model !== '')
            update.session = { model: this.model };
        socket.send(JSON.stringify(update));
    }

    /**
     * Send one frame of 16-bit PCM audio.
     * @param {Uint8Array} bytes - the raw PCM bytes.
     * @returns {void} nothing.
     */
    sendAudio(bytes) {
        if (this.socket === null || this.closed)
            return;
        const view = bytes instanceof Uint8Array
            ? bytes
            : new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        this.socket.send(JSON.stringify({
            type: 'input_audio_buffer.append',
            audio: bytesToBase64Host(view),
        }));
    }

    /**
     * Tell the service that the utterance ended and wait for its sentence.
     * @param {number} [timeoutMs] - how long to wait for the final sentence.
     * @returns {Promise<object>} the final snapshot.
     */
    async finish(timeoutMs = 15000) {
        if (this.socket === null)
            return this.snapshot();
        if (this._finalPromise === null) {
            this._finalPromise = new Promise((resolve) => {
                this._finalResolve = resolve;
            });
        }
        const settled = this._finalPromise;
        this.socket.send(JSON.stringify({ type: 'input_audio_buffer.commit' }));
        const timer = setTimeout(() => {
            this._finalResolve?.(this.snapshot());
            this._finalPromise = null;
            this._finalResolve = null;
        }, timeoutMs);
        const snapshot = await settled;
        clearTimeout(timer);
        this._finalPromise = null;
        this._finalResolve = null;
        return snapshot;
    }

    /**
     * Close the connection.
     * @returns {void} nothing.
     */
    close() {
        this.closed = true;
        this.socket?.close();
    }

    /** Record an error and tell the caller about it. */
    _fail(error) {
        this.error = error instanceof Error ? error : new Error(String(error));
        this.onError(this.error);
        this.onEvent({ type: 'error', ...this.snapshot() });
    }

    /** Read one Realtime event from the service. */
    _handleMessage(raw) {
        let payload;
        try {
            payload = JSON.parse(raw);
        }
        catch {
            return;
        }
        if (typeof payload !== 'object' || payload === null)
            return;
        const type = typeof payload.type === 'string' ? payload.type : '';
        if (type === 'error') {
            const message = payload.error?.message ?? JSON.stringify(payload.error ?? payload);
            this._fail(new Error(`语音识别服务返回错误：${message}`));
            return;
        }
        if (type === 'conversation.item.input_audio_transcription.delta') {
            const delta = typeof payload.delta === 'string' ? payload.delta : '';
            if (delta !== '') {
                this.online = this.online === '' ? delta : `${this.online}${delta}`;
                this.onEvent({ type: 'online', ...this.snapshot() });
            }
            return;
        }
        if (type === 'conversation.item.input_audio_transcription.completed') {
            const transcript = typeof payload.transcript === 'string' ? payload.transcript.trim() : '';
            if (transcript !== '') {
                this.segments.push(transcript);
                this.text = this.segments.join('');
            }
            this.online = '';
            this.onEvent({ type: 'offline', ...this.snapshot(), sentences: [] });
            if (this._finalResolve !== null) {
                const resolve = this._finalResolve;
                this._finalPromise = null;
                this._finalResolve = null;
                resolve(this.snapshot());
            }
        }
    }
}

/**
 * Create the session the configured address speaks.
 *
 * A configured model (or an address that already names `/v1/realtime`)
 * selects the Realtime protocol — that is how a new-api gateway is used.
 * Everything else keeps the native FunASR protocol.
 * @param {object} options - the session options, shared by both protocols.
 * @returns {FunAsrSession|RealtimeAsrSession} the matching session.
 */
export function createAsrSession(options) {
    const url = normalizeAsrUrl(options?.url);
    const model = typeof options?.model === 'string' ? options.model.trim() : '';
    if (model !== '' || isRealtimeUrl(url))
        return new RealtimeAsrSession(options);
    return new FunAsrSession(options);
}
