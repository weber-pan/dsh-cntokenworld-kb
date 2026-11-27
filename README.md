# @local/cntokenworld-kb

Local, rebranded DeepSeek Harness plugin for the CntokenWorld knowledge base service. Adapted from WeKnora's official `dsh-weknora` plugin; all tool names, messages and configuration keys have been renamed to the `cntokenworld_kb` namespace.

## Install

Install the bundle directory into your DSH profile (Plugin Manager → install bundle, or `dsh plugin add ./cntokenworld-kb`), then configure:

```sh
export CNTOKENWORLD_KB_BASE_URL=http://14.177.68.14
export CNTOKENWORLD_KB_API_KEY=<your-api-key>
export CNTOKENWORLD_KB_IDS=kb-1,kb-2   # optional
```

The base URL is normalised to `/api/v1` automatically. For a stable setup, put the values in the profile's `cordis.patch.yml`.

## Tools

- `cntokenworld_kb_list_knowledge_bases`
- `cntokenworld_kb_search`
- `cntokenworld_kb_read_document`
- `cntokenworld_kb_ask`

The plugin is read-only: it retrieves and reads, but does not upload or modify knowledge-base content. The agent performs its own reasoning over the retrieved passages (`cntokenworld_kb_search`); `cntokenworld_kb_ask` optionally delegates to the server-side RAG/agent pipeline.

## License

MIT (derived from WeKnora's MIT-licensed `dsh-weknora`).
