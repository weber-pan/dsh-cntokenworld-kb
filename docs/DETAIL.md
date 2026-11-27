# Knowledge base and graph

The sidebar gains a **Knowledge base and graph** entry. Clicking it opens a full panel on the right, shaped like the WeKnora knowledge base workbench:

| Tab | Contents |
| --- | --- |
| Documents | The original files of the knowledge base, each with an icon for its extension (DOCX / PDF / XLSX …); clicking one previews its text, passages and summary and allows a download |
| Wiki | The generated knowledge base articles, browsable by category, listed as a tree and searchable full text; clicking a page shows its body and internal links |
| Graph | The wiki link graph (force layout, zoom and drag) and the entity relation graph (look up entities and relations by name) |
| Gallery | The image assets of the knowledge base, with keyword filtering and a lightbox preview |

The panel header switches knowledge bases, searches files and refreshes.

![在插件页面配置 CntokenWorld 知识库工具](preview.svg)

> The panel runs in the browser, but it never holds the API key: the browser only asks the host (`/api/dsh-cntokenworld-kb/*`), and the host reads the knowledge base with the saved credential, so the key is never sent to the frontend.
