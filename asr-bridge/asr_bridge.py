#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
FunASR HTTP -> wss bridge.

Exposes an OpenAI-compatible transcription endpoint (POST /v1/audio/transcriptions)
in front of the FunASR websocket server (default 127.0.0.1:10095).

newapi can use this as an "audio transcription" channel:
    base_url = http://<host>:<bridge_port>
    newapi client -> POST /v1/audio/transcriptions -> bridge -> wss 10095 -> JSON {"text": "..."}
"""
import argparse
import asyncio
import json
import os
import subprocess
import sys
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import websockets

FUNASR_HOST = "127.0.0.1"
FUNASR_PORT = 10095
MODE = "2pass"
CHUNK_SIZE = [0, 10, 5]
CHUNK_INTERVAL = 10
STRIDE = int(60 * CHUNK_SIZE[1] / CHUNK_INTERVAL / 1000 * 16000 * 2)  # bytes per chunk
SEND_TIMEOUT = 30.0


def ffmpeg_to_wav(src_path):
    """Decode any audio to 16k mono wav via ffmpeg; return path or None."""
    out = src_path + ".pcm16.wav"
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", src_path,
           "-ar", "16000", "-ac", "1", "-f", "wav", out]
    r = subprocess.run(cmd, capture_output=True)
    if r.returncode != 0 or not os.path.exists(out):
        return None
    return out


def read_wav_bytes(path):
    with open(path, "rb") as f:
        # skip 44-byte canonical RIFF header; FunASR expects raw PCM16 stream
        f.seek(44)
        return f.read()


async def wss_transcribe(pcm_bytes):
    """Send PCM16 chunks to FunASR wss server, return final offline text."""
    uri = "ws://%s:%d" % (FUNASR_HOST, FUNASR_PORT)
    final_text = ""
    segments = []
    try:
        async with websockets.connect(uri, max_size=2 ** 24) as ws:
            await ws.send(json.dumps({
                "mode": MODE,
                "chunk_size": CHUNK_SIZE,
                "encoder_chunk_look_back": 4,
                "decoder_chunk_look_back": 1,
                "chunk_interval": CHUNK_INTERVAL,
                "wav_name": "http-bridge",
                "is_speaking": True,
            }))
            chunk_num = (len(pcm_bytes) - 1) // STRIDE + 1
            for i in range(chunk_num):
                await ws.send(pcm_bytes[i * STRIDE:(i + 1) * STRIDE])
                await asyncio.sleep(0.005)
            await ws.send(json.dumps({"is_speaking": False}))
            deadline = time.monotonic() + SEND_TIMEOUT
            while time.monotonic() < deadline:
                try:
                    msg = await asyncio.wait_for(ws.recv(), timeout=max(0.1, deadline - time.monotonic()))
                except asyncio.TimeoutError:
                    break
                try:
                    data = json.loads(msg)
                except (ValueError, TypeError):
                    continue
                mode = data.get("mode", "")
                if mode in ("offline", "2pass"):
                    text = data.get("text", "")
                    if text:
                        final_text = text
                        ts = data.get("timestamp", "")
                        segments.append({"text": text, "timestamp": ts, "mode": mode})
                if data.get("is_final"):
                    break
    except Exception as e:
        sys.stderr.write("[bridge] wss error: %r\n" % (e,))
    return final_text, segments


def transcribe_file(src_path):
    wav = ffmpeg_to_wav(src_path)
    if wav is None:
        return None, "audio decode failed (ffmpeg)"
    try:
        pcm = read_wav_bytes(wav)
        if not pcm:
            return None, "empty audio"
        text, segments = asyncio.run(wss_transcribe(pcm))
        if not text:
            return None, "no transcription result"
        return {"text": text, "segments": segments}, None
    finally:
        for p in (wav, src_path):
            try:
                if p and os.path.exists(p):
                    os.remove(p)
            except OSError:
                pass


def parse_multipart(body, content_type):
    """Minimal multipart/form-data parser -> (fields dict, file bytes)."""
    boundary = None
    for part in content_type.split(";"):
        part = part.strip()
        if part.lower().startswith("boundary="):
            boundary = part.split("=", 1)[1].strip().strip('"')
            break
    if not boundary:
        raise ValueError("no boundary in content-type")
    boundary = boundary.encode()
    fields = {}
    file_bytes = None
    file_name = None
    for part in body.split(boundary):
        part = part.strip(b"\r\n")
        if not part or part == b"--":
            continue
        if b"\r\n\r\n" in part:
            head, data = part.split(b"\r\n\r\n", 1)
        elif b"\n\n" in part:
            head, data = part.split(b"\n\n", 1)
        else:
            continue
        head_s = head.decode("utf-8", "replace")
        if 'name="file"' in head_s:
            file_bytes = data
            for line in head_s.splitlines():
                if line.lower().startswith("filename="):
                    file_name = line.split("=", 1)[1].strip().strip('"')
        else:
            m = None
            for line in head_s.splitlines():
                if line.lower().startswith("name="):
                    m = line.split("=", 1)[1].strip().strip('"')
                    break
            if m:
                fields[m] = data.decode("utf-8", "replace")
    if file_bytes is None:
        raise ValueError("no file field")
    return fields, file_bytes, file_name


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):
        sys.stderr.write("[bridge] %s - %s\n" % (self.address_string(), fmt % args))

    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split("?")[0]
        if path in ("/healthz", "/health"):
            self._json(200, {"status": "ok", "upstream": "%s:%d" % (FUNASR_HOST, FUNASR_PORT)})
        elif path in ("/v1/models", "/models"):
            self._json(200, {"object": "list",
                             "data": [{"id": "funasr", "object": "model", "owned_by": "funasr"}]})
        else:
            self._json(404, {"error": "not found"})

    def do_POST(self):
        path = self.path.split("?")[0]
        if path not in ("/v1/audio/transcriptions", "/transcriptions"):
            self._json(404, {"error": "not found"})
            return
        try:
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length) if length else b""
            fields, file_bytes, file_name = parse_multipart(body, self.headers.get("Content-Type", ""))
        except ValueError as e:
            self._json(400, {"error": "bad request: %s" % e})
            return
        if len(file_bytes) > 50 * 1024 * 1024:
            self._json(413, {"error": "file too large (max 50MB)"})
            return
        fd, tmp = tempfile.mkstemp(suffix=".bin", dir="/tmp")
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(file_bytes)
            result, err = transcribe_file(tmp)
        except Exception as e:
            self._json(500, {"error": "server error: %r" % (e,)})
            return
        finally:
            try:
                os.remove(tmp)
            except OSError:
                pass
        if result is None:
            self._json(502, {"error": err or "transcription failed"})
            return
        verbose = fields.get("response_format", "").lower() == "verbose_json"
        if verbose:
            self._json(200, {"task": "transcribe", "language": fields.get("language", "zh"),
                             "duration": 0, "text": result["text"],
                             "segments": result["segments"]})
        else:
            self._json(200, {"text": result["text"]})


def main():
    global FUNASR_HOST, FUNASR_PORT, MODE
    ap = argparse.ArgumentParser()
    ap.add_argument("--host", default="0.0.0.0")
    ap.add_argument("--port", type=int, default=10094)
    ap.add_argument("--upstream-host", default=FUNASR_HOST)
    ap.add_argument("--upstream-port", type=int, default=FUNASR_PORT)
    ap.add_argument("--mode", default=MODE)
    args = ap.parse_args()
    FUNASR_HOST = args.upstream_host
    FUNASR_PORT = args.upstream_port
    if args.mode in ("offline", "online", "2pass"):
        global MODE
        MODE = args.mode
    srv = ThreadingHTTPServer((args.host, args.port), Handler)
    sys.stderr.write("[bridge] listening on %s:%d -> ws://%s:%d mode=%s\n"
                     % (args.host, args.port, FUNASR_HOST, FUNASR_PORT, MODE))
    srv.serve_forever()


if __name__ == "__main__":
    main()
