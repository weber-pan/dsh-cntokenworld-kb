# CntokenWorld KB

Connects DeepSeek Harness to the CntokenWorld knowledge base service. The agent gains four read-only tools:

- `cntokenworld_kb_list_knowledge_bases` — list the visible knowledge bases and their ids.
- `cntokenworld_kb_search` — hybrid vector + keyword retrieval that returns matching passages verbatim, with document ids and scores. This is the tool to use for grounding an answer in your own documents; the Harness agent does the reasoning itself.
- `cntokenworld_kb_read_document` — reassemble a document's stored passages in order, with paging for long documents.
- `cntokenworld_kb_ask` — delegate a broad question to the server-side RAG or agent pipeline and receive a composed answer with citations.

## Configuration

Set the service address, API key and optional default knowledge-base scope through environment variables before starting DSH:

```sh
export CNTOKENWORLD_KB_BASE_URL=http://14.177.68.14
export CNTOKENWORLD_KB_API_KEY=...        # retrieve capability; ask also needs chat
export CNTOKENWORLD_KB_IDS=kb-1,kb-2       # optional default scope
```

Or override the row in the profile's `cordis.patch.yml`. The base URL is normalised to the `/api/v1` API root automatically.

## Limitations

- The plugin is read-only: it does not upload, modify or delete documents. Uploads are performed in the CntokenWorld KB web UI.
- Retrieval requires an API key with the `retrieve` capability; `cntokenworld_kb_ask` additionally requires `chat`.
- The API key is read from configuration, not from an interactive account login.
