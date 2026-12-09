#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
FunASR Realtime-protocol bridge.

Speaks OpenAI Realtime protocol (session.update / input_audio_buffer.append /
input_audio_buffer.commit ...) on the front, and forwards audio to the FunASR
websocket server (ws://127.0.0.1:10095) on the back.

Layout:
  client --wss--> newapi /v1/realtime --wss--> THIS bridge --ws--> FunASR 10095

Pipeline:
  session.update            -> store config (ignore mostly)
  input_audio_buffer.append -> decode base64 pcm16, buffer, flush 19200B chunks
                               to FunASR (chunk_interval=10 => 600ms/chunk)
  input_audio_buffer.commit -> send {"is_speaking": false} to FunASR,
                               wait for final offline text, emit
                               conversation.item.input_audio_transcription.completed
  client disconnect         -> close FunASR ws
"""
import argparse
import asyncio
import base64
import json
import sys
import time
import uuid

import websockets

FUNASR_HOST = "127.0.0.1"
FUNASR_PORT = 10095
STRIDE = int(60 * 10 / 10 / 1000 * 16000 * 2)  # 19200 bytes = 600ms @16k s16le
FINAL_TIMEOUT = 20.0


class FunasrUpstream:
    def __init__(self, host, port):
        self.host = host
        self.port = port
        self.ws = None
        self.buffer = bytearray()
        self.connected = False

    async def ensure(self):
        if self.ws is None:
            self.ws = await websockets.connect("ws://%s:%d" % (self.host, self.port))
            await self.ws.send(json.dumps({
                "mode": "2pass",
                "chunk_size": [0, 10, 5],
                "encoder_chunk_look_back": 4,
                "decoder_chunk_look_back": 1,
                "chunk_interval": 10,
                "wav_name": "realtime-bridge",
                "is_speaking": True,
            }))
            self.connected = True

    async def feed(self, pcm):
        """Feed raw pcm bytes; flush in 600ms chunks."""
        self.buffer.extend(pcm)
        while len(self.buffer) >= STRIDE:
            chunk = bytes(self.buffer[:STRIDE])
            del self.buffer[:STRIDE]
            await self.ws.send(chunk)

    async def finish(self):
        """Mark end of utterance; the pump task emits the completed event."""
        await self.ws.send(json.dumps({"is_speaking": False}))

    async def close(self):
        if self.ws is not None:
            try:
                await self.ws.close()
            except Exception:
                pass
            self.ws = None


async def pump(upstream, emit, done):
    """Read FunASR results and translate to Realtime events (delta / completed)."""
    try:
        while True:
            msg = await upstream.ws.recv()
            sys.stderr.write("[rt-bridge] pump recv: %r\n" % (msg[:80],))
            try:
                data = json.loads(msg)
            except (ValueError, TypeError):
                continue
            mode = data.get("mode", "")
            text = data.get("text", "")
            if not text:
                continue
            if "offline" in mode:
                await emit({
                    "event_id": "evt_" + uuid.uuid4().hex[:12],
                    "type": "conversation.item.input_audio_transcription.completed",
                    "item_id": "msg_" + uuid.uuid4().hex[:8],
                    "content_index": 0,
                    "transcript": text,
                })
                done.set()
            elif "online" in mode:
                await emit({
                    "event_id": "evt_" + uuid.uuid4().hex[:12],
                    "type": "conversation.item.input_audio_transcription.delta",
                    "item_id": "msg_" + uuid.uuid4().hex[:8],
                    "content_index": 0,
                    "delta": text,
                })
    except Exception:
        pass


async def pipe_realtime(client_ws, upstream, emit):
    """One client session: translate Realtime events <-> FunASR."""
    in_final = False
    pump_task = None
    done = asyncio.Event()
    try:
        async for raw in client_ws:
            try:
                evt = json.loads(raw)
            except (ValueError, TypeError):
                continue
            etype = evt.get("type", "")
            if etype == "session.update":
                # config only; nothing required on the FunASR side
                continue
            elif etype == "input_audio_buffer.append":
                if in_final:
                    continue
                try:
                    pcm = base64.b64decode(evt.get("audio", ""))
                except Exception:
                    continue
                if not pcm:
                    continue
                await upstream.ensure()
                if pump_task is None:
                    pump_task = asyncio.create_task(pump(upstream, emit, done))
                await upstream.feed(pcm)
            elif etype in ("input_audio_buffer.commit", "response.create",
                           "input_audio_buffer.clear"):
                if in_final:
                    continue
                in_final = True
                await upstream.finish()
                try:
                    await asyncio.wait_for(done.wait(), timeout=FINAL_TIMEOUT)
                except asyncio.TimeoutError:
                    pass
                done.clear()
                in_final = False
    finally:
        if pump_task is not None:
            pump_task.cancel()
        await upstream.close()


async def handle_session(client_ws, path):
    sys.stderr.write("[rt-bridge] session from %r\n" % (client_ws.remote_address,))
    upstream = FunasrUpstream(ARGS.upstream_host, ARGS.upstream_port)

    async def emit(obj):
        await client_ws.send(json.dumps(obj, ensure_ascii=False))

    await pipe_realtime(client_ws, upstream, emit)


async def main():
    async with websockets.serve(handle_session, ARGS.host, ARGS.port,
                                max_size=4 * 1024 * 1024, ping_interval=20):
        sys.stderr.write("[rt-bridge] listening ws://%s:%d/v1/realtime\n"
                         % (ARGS.host, ARGS.port))
        await asyncio.Event().wait()  # forever


ARGS = None

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--host", default="0.0.0.0")
    ap.add_argument("--port", type=int, default=10096)
    ap.add_argument("--upstream-host", default=FUNASR_HOST)
    ap.add_argument("--upstream-port", type=int, default=FUNASR_PORT)
    ARGS = ap.parse_args()
    FUNASR_HOST = ARGS.upstream_host
    FUNASR_PORT = ARGS.upstream_port
    asyncio.run(main())
