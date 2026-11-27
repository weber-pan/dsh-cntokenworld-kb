# Knowledge base

The **Knowledge base** entry in the left sidebar. Clicking it opens a full panel on the right, shaped like the WeKnora knowledge base workbench.

**The first screen is the list of knowledge base folders**: every knowledge base is a card with its name, description, document count and the badges of the capabilities it enables; clicking a card enters that knowledge base. Inside a knowledge base the header shows its name, a back button (`‹ Knowledge bases`) and a drop-down that switches between knowledge bases.

The **+ New knowledge base** button in the toolbar creates one; the `⋯` on a card opens the management dialog, where the knowledge base can be renamed and re-described, its settings duplicated, its index rebuilt, its profile regenerated and the knowledge base itself deleted (the deletion asks twice and the service drops every document of that knowledge base with it).

| Tab | Contents |
| --- | --- |
| Documents | The original files of the knowledge base, each with an icon for its extension (DOCX / PDF / XLSX …); clicking one previews the original file |
| Search | The vector and keyword hybrid retrieval of one knowledge base: type a query and the matching passages are listed with their score, their match type and their text, and **Preview** jumps to the document |
| Wiki | The generated knowledge base articles, browsable by category, listed as a tree and searchable full text; clicking a page shows its body and internal links |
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
| Many documents | Selecting documents shows a bulk bar: reparse, move, tag and delete in one go |
| Tags | New tags can be created in the tag dialog and applied to the selected documents at once; tagging is a full replacement (the semantics of the service), so unticking a tag removes it |

The folders come from `GET /knowledge-bases/:id/knowledge/folders` and the tags from `GET /knowledge-bases/:id/tags`; moving uses `POST /knowledge/folder`, tagging `PUT /knowledge/tags`, and the bulk delete and bulk reparse use `POST /knowledge/batch-delete` and `POST /knowledge/batch-reparse`. A deletion is an asynchronous task and the service answers with a task id.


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

![在插件页面配置 CntokenWorld 知识库工具](preview.svg)

> The panel runs in the browser, but it never holds the API key: the browser only asks the host (`/api/dsh-cntokenworld-kb/*`), and the host reads the knowledge base with the saved credential, so the key is never sent to the frontend.
