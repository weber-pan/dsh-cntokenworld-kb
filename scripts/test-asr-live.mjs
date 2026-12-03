#!/usr/bin/env node
/**
 * Live smoke test against a real FunASR online runtime.
 *
 * The unit tests talk to a fake service; this one talks to the real thing, so
 * it proves that the protocol our client speaks is the protocol the runtime
 * expects.
 *
 *   node scripts/test-asr-live.mjs [wav] [url]
 *
 * `wav`  a 16-bit PCM WAV file (16 kHz mono is what the runtime expects).
 * `url`  the WebSocket address of the runtime, `ws://127.0.0.1:10096` by
 *        default. `ASR_URL` works as well.
 *
 * Exit code 0 means the service answered with a non-empty transcript.
 */

import { readFile } from 'node:fs/promises';
import { FunAsrSession } from '../dist/asr.js';
import { MeetingHub } from '../dist/meeting.js';

const wavPath = process.argv[2] ?? process.env.ASR_WAV ?? '/tmp/funasr-voice.wav';
const serviceUrl = process.argv[3] ?? process.env.ASR_URL ?? 'ws://127.0.0.1:10096';
/** Comma separated list of words the transcript should contain at least one of. */
const expected = (process.env.ASR_EXPECT ?? '').split(',').map(item => item.trim()).filter(item => item !== '');

/** One frame of 16-bit PCM at 16 kHz, which is what the runtime's client sends. */
const FRAME_BYTES = 19200;
/** How long one frame is held back, in milliseconds. */
const FRAME_DELAY_MS = 300;

/**
 * Read the samples of a RIFF/WAVE file.
 * @param {Buffer} buffer - the whole file.
 * @returns {{ pcm: Buffer, sampleRate: number }} the raw PCM and its rate.
 */
function readWav(buffer) {
    if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WAVE')
        throw new Error(`not a RIFF/WAVE file: ${wavPath}`);
    let offset = 12;
    let format = null;
    let data = null;
    while (offset + 8 <= buffer.length) {
        const id = buffer.toString('ascii', offset, offset + 4);
        const size = buffer.readUInt32LE(offset + 4);
        const body = offset + 8;
        if (id === 'fmt ')
            format = { channels: buffer.readUInt16LE(body + 2), sampleRate: buffer.readUInt32LE(body + 4), bits: buffer.readUInt16LE(body + 14) };
        else if (id === 'data')
            data = buffer.subarray(body, body + size);
        offset = body + size + (size % 2);
    }
    if (format === null || data === null)
        throw new Error('the wav file has no fmt or data chunk');
    if (format.bits !== 16)
        throw new Error(`only 16 bit wav files are supported, this one has ${format.bits}`);
    if (format.channels !== 1)
        throw new Error(`only mono wav files are supported, this one has ${format.channels} channels`);
    return { pcm: Buffer.from(data), sampleRate: format.sampleRate };
}

/**
 * Wait for a while.
 * @param {number} ms - how long to wait.
 * @returns {Promise<void>} resolved after the delay.
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

const { pcm, sampleRate } = readWav(await readFile(wavPath));
console.log(`- the audio: ${wavPath} (${sampleRate} Hz, ${(pcm.length / 2 / sampleRate).toFixed(2)} s)`);
console.log(`- the service: ${serviceUrl}`);

let onlineCount = 0;
let offlineCount = 0;
const session = new FunAsrSession({
    url: serviceUrl,
    mode: process.env.ASR_MODE ?? '2pass',
    token: process.env.ASR_TOKEN ?? '',
    hotwords: process.env.ASR_HOTWORDS ?? '',
    onEvent: (event) => {
        if (event.type === 'online') {
            onlineCount += 1;
            console.log(`  [online]  ${event.online}`);
        }
        else if (event.type === 'offline') {
            offlineCount += 1;
            console.log(`  [offline] ${event.text}`);
        }
        else if (event.type === 'error') {
            console.log(`  [error]   ${event.error}`);
        }
    },
    onError: (error) => {
        console.log(`  [error]   ${error.message}`);
    },
});

try {
    await session.connect();
    console.log('- connected');
    for (let offset = 0; offset < pcm.length; offset += FRAME_BYTES) {
        session.sendAudio(new Uint8Array(pcm.subarray(offset, offset + FRAME_BYTES)));
        await sleep(FRAME_DELAY_MS);
    }
    const snapshot = await session.finish(20000);
    console.log(`- the transcript: ${snapshot.text}`);
    console.log(`- the online hypotheses: ${onlineCount}, the finalized sentences: ${offlineCount}`);
    if (snapshot.error !== null && snapshot.error !== undefined)
        throw new Error(snapshot.error);
    if (snapshot.text.trim() === '')
        throw new Error('the service answered without a transcript');
    if (expected.length > 0 && !expected.some(word => snapshot.text.includes(word)))
        throw new Error(`the transcript does not contain any of: ${expected.join(', ')}`);
    console.log('ok - the recognition client talks to the real runtime');
    session.close();

    // The same audio, but through the path the plugin really uses: the host
    // owns the meeting, the browser only hands over the frames.
    console.log('- now the same audio through the meeting hub');
    const hub = new MeetingHub({
        getAsr: () => ({
            enabled: true,
            url: serviceUrl,
            token: process.env.ASR_TOKEN ?? '',
            mode: process.env.ASR_MODE ?? '2pass',
            hotwords: '',
            language: 'zh',
            sampleRate: 16000,
            chunkMs: 600,
        }),
    });
    const meeting = await hub.start({ title: '本地联调会议', language: 'zh' });
    let frames = 0;
    for (let offset = 0; offset < pcm.length; offset += FRAME_BYTES) {
        hub.append(meeting.id, new Uint8Array(pcm.subarray(offset, offset + FRAME_BYTES)));
        frames += 1;
        await sleep(FRAME_DELAY_MS);
    }
    const finished = await hub.stop(meeting.id, 20000);
    console.log(`- the meeting says: ${finished.text}`);
    console.log(`- the meeting ran ${(finished.durationMs / 1000).toFixed(1)} s in ${finished.frames} frames`);
    if (finished.status !== 'completed')
        throw new Error(`the meeting ended as ${finished.status}: ${finished.error ?? ''}`);
    if (finished.frames !== frames)
        throw new Error(`the meeting counted ${finished.frames} frames, expected ${frames}`);
    if (finished.audioBytes !== pcm.length)
        throw new Error(`the meeting counted ${finished.audioBytes} bytes, expected ${pcm.length}`);
    if (finished.text.trim() === '')
        throw new Error('the meeting ended without a transcript');
    hub.dispose();
    console.log('ok - the meeting hub records and transcribes against the real runtime');
    process.exit(0);
}
catch (error) {
    console.error(`not ok - ${error.message}`);
    session.close();
    process.exit(1);
}
