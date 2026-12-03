/**
 * The end-to-end check of the meeting recorder.
 *
 * A small WebSocket server stands in for the FunASR runtime: it reads the
 * first frame, answers with a running hypothesis and finalizes the sentence
 * when the recording ends. The meeting hub then has to show that text.
 *
 * Run it with `npm test`.
 */
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import { MeetingHub } from '../dist/meeting.js';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

/** Encode one unmasked server frame. */
function encodeFrame(opcode, payload) {
  const body = Buffer.isBuffer(payload) ? payload : Buffer.from(payload, 'utf8');
  const length = body.length;
  let header;
  if (length < 126) {
    header = Buffer.alloc(2);
    header[1] = length;
  }
  else if (length < 65536) {
    header = Buffer.alloc(4);
    header[1] = 126;
    header.writeUInt16BE(length, 2);
  }
  else {
    header = Buffer.alloc(10);
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(length), 2);
  }
  header[0] = 0x80 | opcode;
  return Buffer.concat([header, body]);
}

/**
 * Read the frames a client sends.
 *
 * @param {Buffer} buffer - the bytes that arrived so far.
 * @returns {object} the frames and the bytes that are still incomplete.
 */
function decodeFrames(buffer) {
  const frames = [];
  let offset = 0;
  while (offset + 2 <= buffer.length) {
    const first = buffer[offset];
    const second = buffer[offset + 1];
    const opcode = first & 0x0f;
    const masked = (second & 0x80) !== 0;
    let length = second & 0x7f;
    let cursor = offset + 2;
    if (length === 126) {
      if (cursor + 2 > buffer.length)
        break;
      length = buffer.readUInt16BE(cursor);
      cursor += 2;
    }
    else if (length === 127) {
      if (cursor + 8 > buffer.length)
        break;
      length = Number(buffer.readBigUInt64BE(cursor));
      cursor += 8;
    }
    let mask;
    if (masked) {
      if (cursor + 4 > buffer.length)
        break;
      mask = buffer.subarray(cursor, cursor + 4);
      cursor += 4;
    }
    if (cursor + length > buffer.length)
      break;
    const payload = Buffer.from(buffer.subarray(cursor, cursor + length));
    if (mask !== undefined) {
      for (let i = 0; i < payload.length; i++)
        payload[i] ^= mask[i % 4];
    }
    frames.push({ opcode, payload });
    offset = cursor + length;
  }
  return { frames, rest: buffer.subarray(offset) };
}

/**
 * Start the stand-in recognition service.
 *
 * With `spk`, the stand-in mimics the speaker-separation service: it stays
 * silent while audio arrives and answers once, at the end, with the whole
 * text attributed to speakers.
 * @param {boolean} [spk] - whether the stand-in separates speakers.
 */
async function startFakeService(spk = false) {
  const seen = { first: null, audioBytes: 0, finished: false, connections: 0 };
  const server = http.createServer();
  server.on('upgrade', (request, socket) => {
    const connectionNumber = ++seen.connections;
    const key = request.headers['sec-websocket-key'];
    const accept = crypto.createHash('sha1').update(`${key}${GUID}`).digest('base64');
    socket.write([
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Accept: ${accept}`,
      '\r\n',
    ].join('\r\n'));
    let buffer = Buffer.alloc(0);
    let finalized = false;
    const finalize = () => {
      if (finalized)
        return;
      finalized = true;
      if (spk) {
        // The meeting service decodes the whole recording at once and
        // attributes every sentence to a speaker.
        socket.write(encodeFrame(0x1, JSON.stringify({
          mode: '2pass-offline',
          text: '我们今天讨论了语音输入的方案',
          is_final: true,
          spk_info: [
            { spk: 0, text: '我们今天讨论了语音输入的方案', start: 0, end: 3200 },
          ],
          stamp_sents: [
            { text_seg: '我们今天讨论了语音输入的方案', punc: '。', start: 0, end: 3200 },
          ],
        })));
        return;
      }
      socket.write(encodeFrame(0x1, JSON.stringify({
        mode: '2pass-offline',
        text: connectionNumber === 1 ? '我们今天讨论了语音输入的方案' : '这是继续录制的新内容',
        is_final: true,
      })));
    };
    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      const decoded = decodeFrames(buffer);
      buffer = decoded.rest;
      for (const frame of decoded.frames) {
        if (frame.opcode === 0x8) {
          socket.end();
          return;
        }
        if (frame.opcode === 0x9) {
          socket.write(encodeFrame(0xA, frame.payload));
          continue;
        }
        if (frame.opcode === 0x1) {
          const message = JSON.parse(frame.payload.toString('utf8'));
          if (message.is_speaking === false) {
            seen.finished = true;
            finalize();
          }
          else {
            seen.first = message;
          }
          continue;
        }
        if (frame.opcode === 0x2) {
          seen.audioBytes += frame.payload.length;
          if (spk)
            continue;
          // The service answers with a running hypothesis while the speaker
          // talks; the sentence is only finalized when the recording ends.
          socket.write(encodeFrame(0x1, JSON.stringify({
            mode: '2pass-online',
            text: '我们今天讨论',
            is_final: false,
          })));
        }
      }
    });
    socket.on('error', () => { });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { port, seen, close: () => new Promise(resolve => server.close(resolve)) };
}

/** Wait until a condition holds, or give up. */
async function waitFor(condition, what) {
  for (let attempt = 0; attempt < 50; attempt++) {
    if (condition())
      return;
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  throw new Error(`timed out while waiting for ${what}`);
}

/** Run the check. */
async function main() {
  const service = await startFakeService();
  // Cordis' logger is a callable object whose methods call `this()`. Mimic it
  // so a lost receiver fails here instead of only in the running Harness.
  const logger = Object.assign(function logger() {}, {
    info(...args) { return this(...args); },
    warn(...args) { return this(...args); },
    error(...args) { return this(...args); },
    debug(...args) { return this(...args); },
  });
  const hub = new MeetingHub({
    getAsr: () => ({
      enabled: true,
      url: `ws://127.0.0.1:${service.port}`,
      token: '',
      mode: '2pass',
      hotwords: '',
      language: 'zh',
      sampleRate: 16000,
      chunkMs: 600,
    }),
    logger,
  });
  const session = await hub.start({ title: '周会' });
  assert.equal(session.status, 'recording');
  assert.equal(session.title, '周会');
  await waitFor(() => service.seen.first !== null, 'the first frame');
  assert.equal(service.seen.first.mode, '2pass');
  assert.equal(service.seen.first.wav_format, 'pcm');
  assert.equal(service.seen.first.audio_fs, 16000);
  assert.deepEqual(service.seen.first.chunk_size, [5, 10, 5]);
  assert.equal(service.seen.first.is_speaking, true);
  console.log('ok - the recorder opened the connection and described the stream');

  hub.append(session.id, new Uint8Array(19200));
  await waitFor(() => service.seen.audioBytes >= 19200, 'the recorded frame');
  await waitFor(() => hub.get(session.id).online !== '', 'the running text');
  const running = hub.get(session.id);
  assert.equal(running.online, '我们今天讨论');
  assert.equal(running.text, '');
  assert.equal(service.seen.audioBytes, 19200);
  console.log('ok - the recorded frame reached the service and the running text came back');

  const finished = await hub.stop(session.id);
  assert.equal(finished.status, 'completed');
  assert.equal(finished.text, '我们今天讨论了语音输入的方案');
  assert.equal(finished.online, '');
  assert.equal(finished.frames, 1);
  assert.equal(service.seen.finished, true);
  console.log('ok - the meeting ended with the final sentence');

  // Resume reconnects and keeps the sentences finalized so far: the second
  // connection's final sentence must be appended, not replace the first.
  const resumed = await hub.resume(session.id);
  assert.equal(resumed.status, 'recording');
  assert.equal(service.seen.connections, 2);
  hub.append(session.id, new Uint8Array(19200));
  await waitFor(() => hub.get(session.id).online !== '', 'the resumed running text');
  const afterResume = await hub.stop(session.id);
  assert.equal(
    afterResume.text,
    '我们今天讨论了语音输入的方案这是继续录制的新内容',
    'the resumed transcript keeps the old sentence and appends the new one',
  );
  console.log('ok - a resumed meeting appends to the transcript');

  // The meeting version records into the speaker-separation service: live
  // subtitles come from the streaming service, and the attributed sentences
  // arrive at the end.
  const spkService = await startFakeService(true);
  const spkHub = new MeetingHub({
    getAsr: () => ({
      // The hub reads the personal service from `asr` and the meeting
      // service from `asrMeeting`; the recorder picks by version.
      asr: {
        enabled: true,
        url: `ws://127.0.0.1:${service.port}`,
        token: '',
        mode: '2pass',
        hotwords: '',
        language: 'zh',
        sampleRate: 16000,
        chunkMs: 600,
      },
      asrMeeting: {
        enabled: true,
        url: `ws://127.0.0.1:${spkService.port}`,
        token: '',
        hotwords: '',
        language: 'zh',
        sampleRate: 16000,
        chunkMs: 600,
      },
    }),
    logger,
  });
  const meeting = await spkHub.start({ title: '项目评审', version: 'meeting' });
  assert.equal(meeting.version, 'meeting');
  assert.equal(meeting.status, 'recording');
  spkHub.append(meeting.id, new Uint8Array(19200));
  await waitFor(() => spkService.seen.audioBytes >= 19200, 'the meeting frame');
  // The speaker-separation service is silent while recording, but the live
  // connection to the streaming service shows words as the speaker talks.
  await waitFor(() => spkHub.get(meeting.id).online === '我们今天讨论', 'live subtitles from the streaming service');
  assert.equal(spkHub.get(meeting.id).text, '');
  const attributed = await spkHub.stop(meeting.id);
  assert.equal(attributed.status, 'completed');
  assert.equal(attributed.text, '我们今天讨论了语音输入的方案');
  assert.deepEqual(attributed.speakers, [
    { spk: 0, text: '我们今天讨论了语音输入的方案', start: 0, end: 3200 },
  ]);
  console.log('ok - the meeting version transcribes in one pass with speakers');

  // The configuration state of both versions, read without touching a
  // service: the client uses it to keep the recorder switched off until an
  // address is configured.
  const offHub = new MeetingHub({
    getAsr: () => ({
      asr: { enabled: false, url: '', token: '', mode: '2pass', hotwords: '', language: 'zh' },
      asrMeeting: { enabled: true, url: 'ftp://127.0.0.1:9/meeting', token: '', hotwords: '', language: 'zh' },
    }),
    logger,
  });
  const offStatus = offHub.status();
  assert.equal(offStatus.personal.enabled, false);
  assert.equal(offStatus.personal.usable, false);
  assert.match(offStatus.personal.detail, /语音识别未启用/);
  assert.equal(offStatus.meeting.enabled, true);
  assert.equal(offStatus.meeting.usable, false, 'an address that is not a websocket cannot be used');
  assert.match(offStatus.meeting.urlProblem, /ws:\/\//);
  offHub.dispose();
  console.log('ok - the configuration state of both versions is read without a connection');

  hub.dispose();
  spkHub.dispose();
  await service.close();
  await spkService.close();
  console.log('the meeting recorder passes every check');
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  // The stand-in servers keep the loop alive; leave explicitly so a failed
  // check ends the run instead of hanging the suite.
  process.exit(1);
});
