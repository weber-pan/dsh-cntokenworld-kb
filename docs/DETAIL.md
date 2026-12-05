# Knowledge base

The **Knowledge base** entry in the left sidebar. Clicking it opens a full panel on the right, shaped like the WeKnora knowledge base workbench.

**The first screen is the list of knowledge base folders**: every knowledge base is a card with its name, description, document count and the badges of the capabilities it enables; clicking a card enters that knowledge base. Inside a knowledge base the header shows its name, a back button (`‹ Knowledge bases`) and a drop-down that switches between knowledge bases.

The **+ New knowledge base** button in the toolbar creates one; the `⋯` on a card opens the management dialog, where the knowledge base can be renamed and re-described, its settings duplicated, its index rebuilt, its profile regenerated and the knowledge base itself deleted (the deletion asks twice and the service drops every document of that knowledge base with it).

| Tab | Contents |
| --- | --- |
| Documents | The original files of the knowledge base, each with an icon for its extension (DOCX / PDF / XLSX …); clicking one previews the original file |
| Search | The vector and keyword hybrid retrieval of one knowledge base: type a query and the matching passages are listed under the document they came from, with their score, their match type and their text, and **Preview** jumps to the document |
| Wiki | The generated knowledge base articles, browsable by category, listed as a tree and searchable full text; clicking a page shows its body and internal links; new pages can be written and the link check can be run from the header, and a page can be edited, version-checked and deleted from its detail |
| Graph | The wiki link graph (a d3-force simulation: nodes can be dragged, the view zooms and pans, and clicking a node opens the matching wiki page) and the entity relation graph |
| Gallery | The image assets of the knowledge base, with keyword filtering and a lightbox preview |

The panel header searches and refreshes; while the folder list is shown the search box filters the knowledge bases by name.

## Managing documents

The Documents tab is a full document management surface:

| Ability | What it does |
| --- | --- |
| Status badge | Every document shows its parse status (completed / processing / pending / failed / cancelled / finalizing / deleting), each with its own colour |
| Filters | Filter by folder, tag and parse status, sort by update time, creation time or file name in either direction, and clear the filters in one click |
| Views | Switch between the list view and the card view |
| One document | The `⋯` menu of a row renames the document, moves it into a folder, tags it, parses it again, cancels a running parse, regenerates its summary or deletes it |
| Many documents | Selecting documents shows a bulk bar: reparse, move, tag, **download** (the service packs them into a ZIP) and delete in one go |
| Bulk download | `POST /knowledge-bases/:id/knowledge/batch-download` (body `{"ids":[…]}`, 1 to 200 documents) answers with a ZIP that the browser saves |
| Folder management | The `📁` button of the filter bar moves a whole folder subtree (`PUT /knowledge-bases/:id/knowledge/folders`, body `{"from","to"}`; an existing target folder is merged into) |
| Tags | New tags can be created in the tag dialog and applied to the selected documents at once; tagging is a full replacement (the semantics of the service), so unticking a tag removes it |

The folders come from `GET /knowledge-bases/:id/knowledge/folders` and the tags from `GET /knowledge-bases/:id/tags`; moving uses `POST /knowledge/folder`, tagging `PUT /knowledge/tags`, and the bulk delete and bulk reparse use `POST /knowledge/batch-delete` and `POST /knowledge/batch-reparse`. A deletion is an asynchronous task and the service answers with a task id.

## Chunk-level corrections

When a search hits the wrong passage, parsing the whole document again is too
coarse: the chunk is the right place to fix it. The document detail has a
**Chunks** tab that lists the passages the document was split into.

| Ability | What it does |
| --- | --- |
| The list | Every chunk shows its place in the document, its kind (text, image OCR, table summary, Q&A …), its revision `r{revision}`, a preview of its body and its length; the list can be filtered by kind and is paged |
| One chunk | Clicking a chunk opens its workspace: three tabs, the body, the preset questions and the history |
| Edit the body | The body can be rewritten and saved; the *Included in retrieval* switch decides whether the chunk still joins the retrieval |
| History | The earlier revisions of the chunk are listed with their time and their body, and any of them can be restored |
| Preset questions | The other ways of asking for this chunk: added, edited, dropped, or written afresh by the service |
| Delete a chunk | The chunk is deleted after a second confirmation |

Every write carries an **optimistic lock**: the `content_revision` that was read
travels with the write as `expected_revision`, and when the service finds the
revision stale it answers 409 and the panel says the chunk was changed just now
instead of overwriting somebody else's edit.

The service endpoints are `GET /chunks/:knowledge_id` (paged, `chunk_type` may
repeat), `GET /chunks/by-id/:id`, `PUT /chunks/:knowledge_id/:id` (body
`{content, is_enabled, expected_revision}`), `DELETE /chunks/:knowledge_id/:id`,
`GET /chunks/:knowledge_id/:id/revisions`, `POST /chunks/:knowledge_id/:id/revert`
(body `{revision, expected_revision}`), `PUT /chunks/by-id/:id/questions` (body
`{question_id, question}`), `DELETE /chunks/by-id/:id/questions` (body
`{question_id}`) and `POST /chunks/by-id/:id/questions/regenerate`.

The preset questions live in the chunk's `metadata.generated_questions`, so the
chunk is read again after a question was written to see the current set.

## Writing wiki pages

The Wiki tab is not read only: the pages the service generated can be maintained from the panel.

| Ability | What it does |
| --- | --- |
| New page | A slug (lower case letters, digits and dashes only), a title and a body; the page type can be summary, entity, concept, index, synthesis or comparison |
| Edit page | An edit carries the version number as an optimistic lock; when the service answers 409 (the page was modified by someone else) the conflict is reported with the current version |
| Version history | The versions of a page are listed and any of them can be restored |
| Link check | `GET /wiki/lint` reports the issues (orphan pages, broken links …) and a health score: 80 and above is shown green, 50 and above yellow, the rest red |
| Auto fix | `POST /wiki/auto-fix` repairs what can be repaired and reports how many issues were fixed |
| Delete page | The page is deleted after a second confirmation (the service answers 204 with an empty body) |

These endpoints live under `POST /knowledgebase/:kb/wiki/pages`, `PUT /knowledgebase/:kb/wiki/pages/:slug`, `DELETE /knowledgebase/:kb/wiki/pages/:slug`, `GET /knowledgebase/:kb/wiki/revisions/:slug`, `POST /knowledgebase/:kb/wiki/revert`, `GET /knowledgebase/:kb/wiki/lint` and `POST /knowledgebase/:kb/wiki/auto-fix`. Note that the wiki group uses `knowledgebase` (singular, without a dash), unlike the knowledge bases themselves.


## Adding documents

The **+ Add document** menu in the header of the Documents tab offers four ways to write into the knowledge base; all of them go through the host bridge into the ingest endpoints of the service:

| Entry | What it does |
| --- | --- |
| Upload documents | Picks one or more local files and uploads them one after another (the service ingests a single document per request, so the files queue up instead of racing each other); a file above 50 MB is refused with a message |
| Upload folder | Picks a directory, uploads every file inside it and keeps the directory structure as the folder path |
| Import web page | Takes a URL, lets the service fetch the page and extract its text (the service applies an SSRF allow list, so hostnames it cannot resolve are rejected and the error is shown as it arrives) |
| Edit online | Writes a Markdown title and body right in the panel, either as a draft or published into the index |

The document list refreshes itself after a successful upload and the number of uploaded files is reported at the top; a file that fails is listed with its reason and does not stop the others.

The browser never talks to the service directly: the file bytes go to the host bridge (`/api/dsh-cntokenworld-kb/upload-file`), and the host forwards them with the saved credential to `POST /knowledge-bases/:id/knowledge/file` (multipart). The web page import and the online editor use `…/knowledge/url` and `…/knowledge/manual`. The key stays in the host.

## The settings section and the conversation scope

The plugin puts its configuration form into the Harness settings window as the **Knowledge base settings** section, right next to the general and the model settings; the plugin's own page in the Plugin Manager shows the same form. It holds the service address, the API key (write only), the tenant id, the default retrieval scope (the knowledge base ids), the agent id, the tool prefix and switches, the result limit, the passage length, the request and chat timeouts and the resource link kind.

The service address has **no default**: the plugin ships without one, so the deployment it talks to is yours to fill in. Until it is set, the host refuses to call the service with a message that names the field to fill in, instead of failing on a malformed URL.

Under the composer there is a **knowledge base picker** (the book mark): every knowledge base, a single one or several of them. It answers the question "which knowledge bases may this conversation read". The scope is decided by **the picker's choice, then the knowledge base ids of the plugin settings, then everything the credential can see**, and the `knowledge_base_ids` the model names in its arguments can only pick inside that scope.

The service never remembers this choice: a CntokenWorld session carries a title and a description and nothing else (`PUT /sessions/:id` changes the title and the description), so every request has to name its targets again in `knowledge_base_ids`. The plugin therefore keeps the scope in the host process per session id (`dist/scope.js`): the browser writes it through the bridge route `POST /api/dsh-cntokenworld-kb/session-scope`, and the tools read it on the next call and turn it into the `knowledge_base_ids` of the request.

## File preview

Clicking a file in the document list renders the **original file** on the right, not just the parsed text:

| Format | How it is previewed |
| --- | --- |
| Images (png / jpg / gif / webp …) | Shown directly |
| PDF | The built-in reader of the browser (the Chromium PDF viewer) |
| Word (.docx) | The bundled `docx-preview` renders the document into laid-out text, keeping headings, tables and headers and footers |
| Text (md / txt / json / html …) | Shown as text |
| Other Office formats (xlsx / pptx / doc) | The browser cannot render them, so the content parsed by the service is shown and the original file can be downloaded |

Below the preview the panel always shows the parsed passages, the summary and the file information (size, type, parse status, updated time, folder).

## Graph animation

The graph runs a real **d3-force** simulation (velocity Verlet integration, repainted on every tick event) instead of a layout that is computed once:

- nodes repel each other, links behave like springs and nodes collide, so the graph spreads out and settles when the tab opens;
- any node can be dragged; while it is dragged it is pinned (`fx`/`fy`) and its neighbours follow, and it rejoins the simulation when released;
- the wheel zooms around the cursor and dragging the background pans the view;
- the Re-layout button re-heats the simulation so the whole graph spreads out again;
- clicking a node jumps to the Wiki tab and opens the matching article.

The `d3-force`, `d3-quadtree`, `d3-dispatch` and `d3-timer` packages are vendored as UMD builds in `src/client/vendor/d3-force.js`, so no CDN is needed.

## Dark mode

Every colour of the panel and of the plugin settings page comes from the host design system's `--dsw-alias-*` semantic tokens, so both follow the host's light and dark themes:

| Where | The token used |
| --- | --- |
| Primary button | `--dsw-alias-button-primary-fill` with `--dsw-alias-label-primary-foreground`, hovering on `--dsw-alias-button-primary-hover` |
| Secondary and danger buttons | A `--dsw-alias-border-l3` outline, `--dsw-alias-state-error-primary` for danger, `--dsw-alias-interactive-bg-hover-danger` for its hover |
| Accent (selection, links, icons) | `--dsw-alias-state-business-primary`, which the host swaps for a lighter blue in the dark theme |
| Hover backgrounds | `--dsw-alias-interactive-bg-hover` and `-hover-solid` |
| Cards and floating layers | `--dsw-alias-card-fill`, `--dsw-specific-menu` with `--dsw-elevation-prominent` |
| Masks | `--dsw-alias-bg-mask-1` for the dialogs, `--dsw-alias-bg-mask-photo` for the lightbox |
| Badges | `--dsw-alias-state-success-primary`, `--dsw-alias-state-warn-primary`, `--dsw-alias-state-error-primary` |
| Focus ring and radii | `--dsw-focus-ring-width` with `--dsw-focus-ring-color`, `--dsw-radius-*` |

The canvas of the graph cannot use CSS variables directly, so the colours are read from the canvas element while it paints (`--cwkb-graph-edge`, `--cwkb-graph-label` and friends). When the host switches its theme (`body[data-ds-dark-theme]`) the canvas repaints, so the labels and the links stay readable in the dark theme.

![在插件页面配置 CntokenWorld 知识库工具](preview.svg)

> The panel runs in the browser, but it never holds the API key: the browser only asks the host (`/api/dsh-cntokenworld-kb/*`), and the host reads the knowledge base with the saved credential, so the key is never sent to the frontend.
