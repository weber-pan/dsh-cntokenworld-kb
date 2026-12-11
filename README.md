<div align="center">

# dsh-cntokenworld-kb

**Connect DeepSeek Harness to a CntokenWorld knowledge base: a sidebar workbench for the documents, the wiki, the link graph and the gallery, plus four read-only retrieval tools for the agent.**

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20.11-3c8739.svg)](https://nodejs.org)
[![Awesome DSH Plugin](https://img.shields.io/badge/awesome-dsh--plugin-ff69b4.svg)](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)
[![Topic](https://img.shields.io/badge/topic-dsh--plugin-1f6feb.svg)](https://github.com/topics/dsh-plugin)

[English](README.md) · [简体中文](README.zh.md)

</div>

## Features

- 📚 **Knowledge base workbench** — the *Knowledge base* entry in the left sidebar opens a full panel: the first screen lists the knowledge bases as folders, and a click opens one of them.
- 📄 **Original file preview** — documents carry an icon for their extension and open in their own format: images directly, PDFs in the built-in reader, Word documents rendered into laid-out text, plain text as text, and the remaining formats fall back to the content parsed by the service.
- ⬆️ **Four ways to add documents** — upload files, upload a whole folder, import a web page, or edit Markdown online; the bytes travel through the host bridge, so the API key never reaches the browser.
- 🧠 **The models are picked when a base is created** — the service needs an embedding model to chunk and vectorise a document, so the create dialog offers the models the service registers (`GET /models`) and writes them to the base; a base without one says so on its card and offers a one-click repair that adds the model and rebuilds the index.
- 🩺 **A failed parse explains itself** — the list shows the reason the service gave and offers to parse the documents again once the model is fixed.
- 🔍 **Hybrid retrieval** — vector and keyword search inside one knowledge base, with the score, the match type and the passage itself.
- 🧩 **Chunk-level corrections** — the document detail has a *Chunks* tab that lists the passages a document was split into; a chunk can be rewritten, switched out of retrieval or deleted, its earlier versions can be restored, and its preset questions can be added, edited, dropped or regenerated. Every write carries the revision it was read at, so a chunk somebody else changed in the meantime is refused instead of overwritten.
- 📚 **Wiki editing** — browse the generated articles, search them, and write them too: new pages, edits guarded by a version check, the version history with a restore, the link check and the auto fix.
- 🕸️ **Link graph** — the wiki link graph drawn with a d3-force simulation: the nodes settle, can be dragged, zoomed and panned, and a node opens its article.
- 🎨 **Gallery** — the image assets of a knowledge base, with a keyword filter and a lightbox.
- 🧭 **Knowledge base picker under the composer** — every conversation picks the bases it may read: all of them, a single one, or several of them.
- 📊 **Storage quota at the bottom of the panel** — the workspace's used space against its allowance, read from the service itself.
- ⚙️ **Its own section in the settings window** — *Knowledge base settings* sits next to the general and model settings, and holds the service address, the API key and the tool switches.
- 🌗 **Follows the host theme** — every colour comes from the host design system's semantic tokens, so the panel and the settings section follow the light and dark theme.

## Install

### From GitHub

```bash
git clone https://github.com/weber-pan/dsh-cntokenworld-kb.git
dsh plugin --profile desktop add /absolute/path/dsh-cntokenworld-kb
```

### From npm (once published)

```bash
dsh plugin --profile desktop add dsh-cntokenworld-kb
```

The plugin needs a running CntokenWorld knowledge base service. It ships without
any service address: fill in your own in the settings, next to the API key.

Restart the Harness after the install, so the new module generation takes
effect.

## Quick start

1. Open **Settings → Knowledge base settings**.
2. Fill in the **service address** (the plugin appends `/api/v1` itself) and
   paste the **API key** the service issued. The key is write-only: it is never
   shown again after it is saved.
3. Save. The tools are registered right away; no restart is needed.
4. Open the **Knowledge base** entry in the left sidebar to browse, upload and
   edit documents.
5. Under the composer, pick the knowledge bases the conversation may read.

## Configuration

Everything is configured in **Settings → Knowledge base settings**, next to the
general and the model settings. The plugin's own page in the Plugin Manager
shows the same form.

| Setting | Meaning | Default |
| --- | --- | --- |
| Service address | The root of your knowledge base service; the plugin appends `/api/v1`. | none, you have to fill it in |
| API key | The key the service issued; write-only, never shown again. | none |
| Tenant ID | Optional, sent as `X-Tenant-ID`. | none |
| Knowledge base IDs | Comma separated; empty means every base the credential can read. | all |
| Agent ID | When set, `ask` uses the server-side agent pipeline instead of the plain RAG flow. | none |
| Tool name prefix | Decides the tool names the model sees. | `cntokenworld_kb` |
| Tool switches | Turn `list_knowledge_bases`, `search`, `read_document` and `ask` off one by one. | all on |
| Retrieval count | The largest number of passages one search returns. | `8` |
| Passage length | The largest number of characters kept per passage. | `1200` |
| Request timeout | The timeout of one REST call, in milliseconds. | `30000` |
| Answer timeout | The timeout of the streaming answer, in milliseconds. | `300000` |
| Resource links | `handle` keeps the private handles, `public` asks for public links. | `handle` |

### Meeting recording (experimental)

A **microphone button** appears under the composer: pressing it only opens a panel
(it never starts recording on the click itself); the panel has its own **Start
recording** button, and a recording survives closing the panel. The panel has two
tabs: **Transcript** (the transcribed text, with Start / Stop / Resume / Re-record
at the bottom) and **Meeting report** (Markdown-rendered, written with the
session's selected model, with Generate report / Save to knowledge base at the
bottom). The **Copy** button copies the report (or the transcript when no report
exists yet). Recognition runs on the server, no model is downloaded locally. (The
self-test buttons live in the plugin settings' "Speech recognition" and
"Meeting recognition" cards.)

#### Two recording versions

The panel switches between two versions, each against its own service:

- **Personal recording**: words appear while you talk, against the FunASR
  streaming runtime (2pass: a live hypothesis plus a corrected final sentence);
- **Meeting recording**: live subtitles while you talk (reusing the personal
  streaming service), then one final transcription against a **speaker-separation
  service** (Python FunASR with spk models) that attributes every sentence to
  "Speaker 1 / Speaker 2 / …"; the transcript tab is grouped by speaker, and
  the report carries the attribution too.

Speaker separation is a separate deployment (the streaming runtime cannot do it).
Its address and self-test live in the settings' "Meeting recognition (speaker
separation)" card, apart from the "Speech recognition" card. See
[docs/VOICE-ASR-DEPLOY.md](docs/VOICE-ASR-DEPLOY.md) for deployment: one nginx
gateway splits a single port (`/personal` → the streaming service, `/meeting`
→ the spk service). The deployment assets are not shipped in this repository —
the document says what to run and how to wire it up.

| Setting | Meaning | Default |
| --- | --- | --- |
| Enable speech recognition | The microphone button stays hidden while this is off. | off |
| Service address | `wss://gw.example.com/personal`; `http`/`https` become `ws`/`wss`. | none |
| Access token | Authenticates against your gateway; write-only. | none |
| Recognition mode | `2pass` (live plus final), `online` or `offline`. | `2pass` |
| Hot words | One `word weight` per line, sent per connection. | none |
| Recognition language | Sent with the first frame. | `zh` |
| Enable meeting recognition | The meeting recording version is not offered while this is off. | off |
| Meeting recognition service address | `wss://gw.example.com/meeting`. | none |
| Meeting recognition access token | Authenticates against your gateway; write-only. | none |
| Meeting recognition hot words / language | Sent to the meeting service. | none |

The address and the token live in the host process; the browser never sees
them. FunASR itself has no authentication, so keep it on the intranet or behind
a gateway. The design and the deployment notes are in
[docs/VOICE-MEETING.zh.md](docs/VOICE-MEETING.zh.md).

**You can try it locally**, without a server: `npm run funasr -- start` runs a
FunASR runtime in Docker on `ws://127.0.0.1:10096`, and `npm run test:live`
drives the real service:

```bash
npm run funasr -- start     # start a local FunASR (the first run pulls about 2 GB of models)
npm run test:live          # the real service, then the whole meeting path
```

A real run ends with `[offline] 今天我们讨论语音输入的接入方案，会议纪要要关联到项目。`


### The knowledge base scope of a conversation

The picker under the composer decides which bases a conversation may read:

- **all** — every base the credential can see;
- **one** — a single base;
- **several** — the bases you tick.

The choice is kept by the host, per conversation, and the `search` and `ask`
tools work inside it from the next call on: the model may still narrow the
scope down, but it cannot leave it. *Restore the default* hands the scope back
to the knowledge base IDs of the settings.

The service itself does not remember this choice: a CntokenWorld session only
has a title and a description, so every request has to carry the
`knowledge_base_ids` array again. The plugin therefore stores the scope of each
conversation in the host and translates it into that array on every call.

## Tools

| Tool | What it does |
| --- | --- |
| `cntokenworld_kb_list_knowledge_bases` | Lists the knowledge bases the credential can read. |
| `cntokenworld_kb_search` | Hybrid vector and keyword retrieval, returning source passages with their document ids and scores. |
| `cntokenworld_kb_read_document` | Reassembles the passages of one document in order, with paging. |
| `cntokenworld_kb_ask` | Delegates to the server-side RAG or agent pipeline and returns an answer with references. |

The scope of the retrieval tools follows **the scope of the conversation → the
knowledge base IDs of the settings → everything the credential can see**. The
`knowledge_base_ids` a model writes in its arguments can only narrow that
scope, never widen it.

## Limitations

- The tools are read-only: `list_knowledge_bases`, `search`, `read_document`
  and `ask` never upload, change or delete a document. Writing only happens in
  the panel: the *Add document* menu and the *Chunks* tab.
- The API key needs the `retrieve` capability on the service side, `ask`
  additionally needs `chat`, and uploading and the chunk corrections need
  `ingest`.
- The credential is read from the configuration, it is not an interactive
  login.
- Importing a web page is limited by the service's SSRF allow list.
- The models behind a knowledge base are owned by the service: the plugin
  writes the embedding and the summary model of the create dialog onto the
  base, but the models themselves are registered by the administrator of the
  service.

## Directory

```
dsh-cntokenworld-kb/
├── cordis.patch.yml     # the plugin row (its id is the settings namespace)
├── dist/
│   ├── index.js         # host entry: registers the tools, declares the settings, mounts the bridge
│   ├── schema.js        # the settings fields (schemastery, volatile)
│   ├── config.js        # defaults and validation
│   ├── client.js        # the host-side HTTP client
│   ├── bridge.js        # the host-side bridge routes (the browser panel reads through them)
│   ├── scope.js         # the host-side scope store (the picker and the tools share it)
│   ├── asr.js           # the host-side FunASR streaming client (WebSocket)
│   ├── meeting.js       # the host-side meeting session hub
│   ├── meeting-routes.js# the host-side meeting bridge routes
│   ├── tools.js         # the four tool definitions
│   ├── render.js        # the tool output
│   └── web.js           # the browser half: the sidebar panel, the settings section, the picker, the recorder (built by scripts/build-client.mjs)
├── src/client/          # the browser sources (00-shared / 01-styles / 15-docs / 20-panel / 25-kb / 30-wiki / 30-settings / 40-scope / 45-meeting / 90-entry)
│   └── vendor/          # bundled dependencies: d3-force.js (the force simulation), docx-preview.js (the Word renderer), markdown.js (meeting report renderer)
├── scripts/
│   ├── build-client.mjs # concatenates src/client/*.js into dist/web.js
│   ├── funasr-local.sh  # a local FunASR container (start/stop/status/logs)
│   ├── test-asr.mjs     # the recognition protocol test
│   ├── test-meeting.mjs # the end-to-end test of the meeting recorder
│   ├── test-asr-live.mjs       # the live test: a real FunASR
│   └── test-meeting-routes.mjs # the live test: the bridge routes and the whole meeting path
├── locale/              # en.json / zh.json
├── docs/                # DETAIL.md / DETAIL.zh.md / PUBLISHING.md / VOICE-MEETING.zh.md / preview.svg
├── assets/              # the icon and the screenshots
├── screenshots.json     # the screenshots the marketplace shows
└── icon.svg
```

## License

[MIT](LICENSE) © 2026 weber-pan
