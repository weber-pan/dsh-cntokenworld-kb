#!/usr/bin/env bash
#
# Run a local FunASR online runtime, for testing the meeting recorder.
#
#   scripts/funasr-local.sh start     # start the service on ws://127.0.0.1:10096
#   scripts/funasr-local.sh stop      # stop it
#   scripts/funasr-local.sh status    # is it running?
#   scripts/funasr-local.sh logs      # follow the log
#
# The image is the official runtime:
#   registry.cn-hangzhou.aliyuncs.com/funasr_repo/funasr:funasr-runtime-sdk-online-cpu-0.1.13
# Point FUNASR_IMAGE at a mirror when the registry is not reachable.

set -euo pipefail

IMAGE="${FUNASR_IMAGE:-registry.cn-hangzhou.aliyuncs.com/funasr_repo/funasr:funasr-runtime-sdk-online-cpu-0.1.13}"
NAME="${FUNASR_NAME:-funasr-asr}"
PORT="${FUNASR_PORT:-10096}"
VOLUME="${FUNASR_VOLUME:-funasr-models}"
BIN=/workspace/FunASR/runtime/websocket/build/bin/funasr-wss-server-2pass

start() {
    if docker ps --format '{{.Names}}' | grep -qx "$NAME"; then
        echo "the service already runs as $NAME"
        return 0
    fi
    docker rm -f "$NAME" >/dev/null 2>&1 || true
    docker volume create "$VOLUME" >/dev/null
    # The runtime listens on 10095 inside the container; the host port is what
    # the plugin talks to. `--certfile 0` turns the TLS layer off, so the local
    # test speaks plain ws://.
    docker run -d --name "$NAME" -p "${PORT}:10095" -v "${VOLUME}:/workspace/models" "$IMAGE" \
        /bin/bash -c "${BIN} \
    --download-model-dir /workspace/models \
    --model-dir damo/speech_paraformer-large-vad-punc_asr_nat-zh-cn-16k-common-vocab8404-onnx \
    --online-model-dir damo/speech_paraformer-large_asr_nat-zh-cn-16k-common-vocab8404-online-onnx \
    --vad-dir damo/speech_fsmn_vad_zh-cn-16k-common-onnx \
    --punc-dir damo/punc_ct-transformer_zh-cn-common-vad_realtime-vocab272727-onnx \
    --itn-dir thuduj12/fst_itn_zh \
    --lm-dir damo/speech_ngram_lm_zh-cn-ai-wesp-fst \
    --decoder-thread-num 4 --model-thread-num 1 --io-thread-num 2 \
    --port 10095 --certfile 0 --keyfile 0 \
    --hotword /workspace/FunASR/runtime/websocket/hotwords.txt" >/dev/null
    echo "the service starts on ws://127.0.0.1:${PORT}"
    echo "the first start downloads the models (about 2 GB); watch it with: scripts/funasr-local.sh logs"
}

case "${1:-start}" in
    start) start ;;
    stop) docker rm -f "$NAME" >/dev/null 2>&1 || true; echo "the service is stopped" ;;
    status) docker ps --filter "name=^${NAME}$" --format '{{.Status}} {{.Ports}}' ;;
    logs) docker logs -f "$NAME" ;;
    *)
        echo "usage: $0 {start|stop|status|logs}" >&2
        exit 2
        ;;
esac
