/**
 * A protocol test of the recognition client.
 *
 * The test drives the state machine of `FunAsrSession` with a fake socket, so
 * it runs without a recognition service: the frames the client sends and the
 * answers it understands are checked against the FunASR online protocol.
 *
 * Run it with `node scripts/test-asr.mjs`.
 */
import assert from 'node:assert/strict'
import { FunAsrSession, checkAsrUrl, describeConnectionError, normalizeAsrUrl, parseHotwords } from '../dist/asr.js'

/** A socket that records what the session sends. */
function fakeSocket() {
    const sent = []
    const listeners = { open: [], message: [], error: [], close: [] }
    return {
        sent,
        listeners,
        send(text) {
            sent.push({ type: 'text', text })
        },
        sendBinary(bytes) {
            sent.push({ type: 'binary', bytes: new Uint8Array(bytes) })
        },
        close() {
            for (const listener of listeners.close)
                listener(1000, 'closed')
        },
        onOpen(listener) {
            listeners.open.push(listener)
        },
        onMessage(listener) {
            listeners.message.push(listener)
        },
        onError(listener) {
            listeners.error.push(listener)
        },
        onClose(listener) {
            listeners.close.push(listener)
        },
        /** Let the connection look open. */
        open() {
            for (const listener of listeners.open)
                listener()
        },
        /** Deliver one answer of the service. */
        receive(payload) {
            const text = typeof payload === 'string' ? payload : JSON.stringify(payload)
            for (const listener of listeners.message)
                listener(text)
        },
    }
}

/** The address helpers. */
function testAddresses() {
    assert.equal(normalizeAsrUrl('https://asr.example.com/ws'), 'wss://asr.example.com/ws')
    assert.equal(normalizeAsrUrl('http://asr.example.com:10095'), 'ws://asr.example.com:10095')
    assert.equal(normalizeAsrUrl('wss://asr.example.com'), 'wss://asr.example.com')
    assert.equal(normalizeAsrUrl(''), '')
    assert.equal(checkAsrUrl(''), '未配置语音识别服务地址')
    assert.equal(checkAsrUrl('https://asr.example.com'), '')
    assert.notEqual(checkAsrUrl('ftp://asr.example.com'), '')
    // A local wss:// address gets a hint about the plaintext FunASR service.
    const hint = describeConnectionError('wss://127.0.0.1:10096', new Error('语音识别连接出错'))
    assert.match(hint.message, /wss:\/\/ 改成 ws:\/\//)
    assert.match(hint.message, /127\.0\.0\.1:10096/)
    // A remote wss:// address is left alone: a TLS gateway is legitimate there.
    assert.equal(describeConnectionError('wss://asr.example.com', new Error('boom')).message, 'boom')
    console.log('ok - the address helpers')
}

/** The hot word list. */
function testHotwords() {
    assert.equal(parseHotwords(''), '')
    assert.equal(parseHotwords('通义千问'), '{"通义千问":20}')
    assert.equal(parseHotwords('通义千问 30\n阿里云 10'), '{"通义千问":30,"阿里云":10}')
    assert.equal(parseHotwords('通义千问, 阿里云'), '{"通义千问":20,"阿里云":20}')
    console.log('ok - the hot word list')
}

/** The conversation with the service. */
async function testSession() {
    const socket = fakeSocket()
    const events = []
    const session = new FunAsrSession({
        url: 'wss://asr.example.com/ws',
        token: 'secret-token',
        mode: '2pass',
        hotwords: parseHotwords('通义千问 30'),
        language: 'zh',
        openSocket: async () => socket,
        onEvent: event => events.push(event.type),
    })
    const connecting = session.connect()
    // The socket is opened by the factory, so the open event follows at once.
    await Promise.resolve()
    socket.open()
    await connecting
    const first = socket.sent[0]
    assert.equal(first.type, 'text')
    const head = JSON.parse(first.text)
    assert.equal(head.mode, '2pass')
    assert.equal(head.wav_format, 'pcm')
    assert.equal(head.is_speaking, true)
    assert.equal(head.audio_fs, 16000)
    assert.deepEqual(head.chunk_size, [5, 10, 5])
    assert.equal(head.hotwords, '{"通义千问":30}')
    // The token travels in the query, because the fake socket cannot send
    // headers, and in the headers as well.
    assert.equal(head.language, 'zh')
    // The audio frames go out as binary.
    session.sendAudio(new Uint8Array([1, 2, 3, 4]))
    const audio = socket.sent[1]
    assert.equal(audio.type, 'binary')
    assert.equal(audio.bytes.length, 4)
    // The running hypothesis is the text of the current utterance.
    socket.receive({ mode: '2pass-online', text: '你好', is_final: false })
    assert.equal(session.online, '你好')
    assert.equal(session.text, '')
    // A finished sentence is kept and the running text is cleared.
    socket.receive({ mode: '2pass-offline', text: '你好世界', is_final: false })
    assert.deepEqual(session.segments, ['你好世界'])
    assert.equal(session.text, '你好世界')
    assert.equal(session.online, '')
    // The last answer ends the conversation.
    const finishing = session.finish(2000)
    socket.receive({ mode: '2pass-offline', text: '再见', is_final: true })
    const snapshot = await finishing
    assert.equal(snapshot.text, '你好世界再见')
    assert.equal(snapshot.closed, false)
    const last = socket.sent[socket.sent.length - 1]
    assert.equal(last.type, 'text')
    assert.deepEqual(JSON.parse(last.text), { is_speaking: false })
    assert.ok(events.includes('online'))
    assert.ok(events.includes('offline'))
    // A second finish does not wait for an answer that already came.
    const again = await session.finish(500)
    assert.equal(again.text, '你好世界再见')
    console.log('ok - the conversation with the service')
}

/** A refused connection. */
async function testRefused() {
    const session = new FunAsrSession({
        url: 'wss://asr.example.com/ws',
        openSocket: async () => {
            throw new Error('connection refused')
        },
    })
    await assert.rejects(() => session.connect(), /connection refused/)
    console.log('ok - a refused connection')
}

await testAddresses()
await testHotwords()
await testSession()
await testRefused()
console.log('the recognition client passes every check')
