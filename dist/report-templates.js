/**
 * The reader's own report templates.
 *
 * A template is the reader's own instruction to the model: it replaces the
 * built-in report prompt, so the report comes out in the shape the reader
 * asked for — a decision log, a customer call summary, a weekly digest in
 * the house style.
 *
 * The templates live in the host process, next to the bridge and the tools,
 * so the panel can write one and the report route can read one without a
 * round trip through the knowledge base service. They are per plugin
 * instance: two installations on one host keep their own sets.
 *
 * A reader's own prompt is worth keeping across restarts, so the set is
 * written next to the plugin itself. The host owns no per-plugin data
 * directory that a plugin can name, but the installed package's own folder
 * is stable and belongs to this plugin alone.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The largest number of templates one installation keeps. */
export const MAX_TEMPLATES = 50;
/** The largest prompt one template may hold, in characters. */
export const MAX_PROMPT_CHARS = 8000;

/** The templates of this installation. */
let templates = [];
/** Whether the set was read from disk yet. */
let loaded = false;

/**
 * The file the templates are kept in.
 * @returns {string} the absolute path.
 */
function templatesPath() {
    const here = dirname(fileURLToPath(import.meta.url));
    // dist/ -> the package root, beside the plugin's own package.json.
    return join(here, '..', 'report-templates.json');
}

/**
 * Read the templates from disk, once.
 *
 * A file that cannot be read is not an error: the panel simply starts
 * with no templates, and the next write creates the file.
 * @returns {void}
 */
function loadTemplates() {
    if (loaded)
        return;
    loaded = true;
    try {
        const raw = readFileSync(templatesPath(), 'utf8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed))
            templates = normalizeTemplateList(parsed);
    }
    catch {
        templates = [];
    }
}

/**
 * Write the templates to disk, so the reader finds them again after a
 * restart. A file that cannot be written costs the reader their templates
 * for this run only: the panel keeps working from memory.
 * @returns {void}
 */
function saveTemplatesToDisk() {
    try {
        const path = templatesPath();
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, `${JSON.stringify(templates, null, 2)}\n`, 'utf8');
    }
    catch {
        // A read-only installation keeps the templates in memory.
    }
}

/**
 * Read the templates as the panel sees them.
 * @returns {Array<{id: string, name: string, prompt: string}>} the templates.
 */
export function listReportTemplates() {
    loadTemplates();
    return templates.map(template => ({ ...template }));
}

/**
 * Normalize one template coming from the browser.
 *
 * The name and the prompt are the reader's own words; a template without a
 * name is called by its first line, and a template whose prompt is still
 * empty is kept: the reader may be halfway through writing it, and a card
 * that vanishes under the cursor is worse than one that waits. An empty
 * prompt simply means the report route falls back to the built-in prompt.
 * @param {object} input - the raw template.
 * @returns {{id: string, name: string, prompt: string}|undefined} the template.
 */
export function normalizeReportTemplate(input) {
    const prompt = typeof input?.prompt === 'string' ? input.prompt.trim() : '';
    const rawName = typeof input?.name === 'string' ? input.name.trim() : '';
    const name = rawName === '' ? (prompt === '' ? '' : prompt.slice(0, 20)) : rawName.slice(0, 60);
    const id = typeof input?.id === 'string' && input.id.trim() !== ''
        ? input.id.trim().slice(0, 64)
        : `tpl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    return { id, name, prompt: prompt.slice(0, MAX_PROMPT_CHARS) };
}

/**
 * Normalize a whole list of templates, dropping duplicates and blanks.
 * @param {Array<object>} list - the raw templates.
 * @returns {Array<{id: string, name: string, prompt: string}>} the clean list.
 */
function normalizeTemplateList(list) {
    const out = [];
    const seen = new Set();
    for (const entry of list) {
        const template = normalizeReportTemplate(entry);
        if (!template || seen.has(template.id))
            continue;
        seen.add(template.id);
        out.push(template);
        if (out.length >= MAX_TEMPLATES)
            break;
    }
    return out;
}

/**
 * Store the templates of this installation.
 *
 * The list replaces the old one: the panel owns the set and sends it whole,
 * which keeps the write a single operation instead of a protocol of adds
 * and removes.
 * @param {Array<object>} input - the templates the browser sent.
 * @returns {Array<{id: string, name: string, prompt: string}>} the stored templates.
 */
export function setReportTemplates(input) {
    templates = normalizeTemplateList(Array.isArray(input) ? input : []);
    saveTemplatesToDisk();
    return listReportTemplates();
}

/**
 * Read one template's prompt.
 * @param {string} id - the template id.
 * @returns {string} the prompt, empty when the template is unknown.
 */
export function reportTemplatePrompt(id) {
    loadTemplates();
    const key = typeof id === 'string' ? id.trim() : '';
    if (key === '')
        return '';
    const found = templates.find(template => template.id === key);
    return found ? found.prompt : '';
}
