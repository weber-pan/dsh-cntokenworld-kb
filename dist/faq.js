/**
 * The file format of a FAQ import.
 *
 * A FAQ knowledge base hands its entries out as a file: JSON, which carries
 * the same fields the service reads, and CSV, which is the shape a person
 * can open in a spreadsheet and edit. Both are read here, on the host,
 * because the browser never holds the credential and the plugin should have
 * one parser rather than two that drift apart.
 *
 * The CSV is the service's own export format: Chinese headings, several
 * values inside one cell joined by `##`, and TRUE / FALSE for the flags.
 */

/** The separator the service uses between several values inside one CSV cell. */
const CSV_VALUE_SEPARATOR = '##';

/**
 * Split a CSV document into its rows of cells.
 *
 * A quoted cell may hold a comma, a newline or an escaped quote, so the
 * scanner cannot simply split on commas. A file that ends without a newline
 * still has its last row.
 * @param {string} text - the document.
 * @returns {string[][]} the rows, each one an array of cells.
 */
export function parseCsvRows(text) {
    const rows = [];
    let row = [];
    let cell = '';
    let quoted = false;
    for (let index = 0; index < text.length; index += 1) {
        const char = text[index];
        if (quoted) {
            if (char !== '"') {
                cell += char;
                continue;
            }
            // Two quotes in a row are one quote; one quote ends the cell.
            if (text[index + 1] === '"') {
                cell += '"';
                index += 1;
                continue;
            }
            quoted = false;
            continue;
        }
        if (char === '"') {
            quoted = true;
            continue;
        }
        if (char === ',') {
            row.push(cell);
            cell = '';
            continue;
        }
        if (char === '\r')
            continue;
        if (char === '\n') {
            row.push(cell);
            rows.push(row);
            row = [];
            cell = '';
            continue;
        }
        cell += char;
    }
    if (cell !== '' || row.length > 0) {
        row.push(cell);
        rows.push(row);
    }
    return rows;
}

/**
 * Read a flag the way the service writes it: TRUE, FALSE, and the other
 * spellings a spreadsheet produces.
 * @param {string} value - the cell.
 * @returns {boolean|null} the flag, or null when the cell says nothing.
 */
function readFlag(value) {
    const text = String(value ?? '').trim().toLowerCase();
    if (text === '')
        return null;
    if (['true', '1', 'yes', 'y', '是'].includes(text))
        return true;
    if (['false', '0', 'no', 'n', '否'].includes(text))
        return false;
    return null;
}

/**
 * Split one cell into the several values it holds.
 * @param {string} value - the cell.
 * @returns {string[]} the values, without the empty ones.
 */
function splitValues(value) {
    return String(value ?? '')
        .split(CSV_VALUE_SEPARATOR)
        .map(item => item.trim())
        .filter(item => item !== '');
}

/**
 * The CSV column a heading names.
 *
 * The service writes the headings with a note in brackets ("问题(必填)"),
 * and a file that was written by hand often drops it. Matching on the part
 * before the bracket reads both.
 * @param {string} heading - the heading of the column.
 * @returns {string|null} the column's name.
 */
function csvColumn(heading) {
    const text = String(heading ?? '').split('(')[0].trim();
    if (text.includes('相似问题'))
        return 'similar_questions';
    if (text.includes('反例问题'))
        return 'negative_questions';
    if (text.includes('回答'))
        return 'answers';
    if (text.includes('全部回复'))
        return 'answer_all';
    if (text.includes('停用'))
        return 'is_disabled';
    if (text.includes('禁止被推荐'))
        return 'is_not_recommended';
    if (text.includes('分类'))
        return 'tag_name';
    if (text.includes('问题'))
        return 'standard_question';
    return null;
}

/**
 * Read the entries of a CSV document.
 * @param {string[][]} rows - the rows of the document.
 * @returns {{entries: object[], problems: string[]}} the entries and what could not be read.
 */
function entriesFromCsvRows(rows) {
    const problems = [];
    if (rows.length === 0)
        return { entries: [], problems: ['the file is empty'] };
    const columns = new Map();
    rows[0].forEach((heading, index) => {
        const column = csvColumn(heading);
        if (column !== null)
            columns.set(column, index);
    });
    if (!columns.has('standard_question')) {
        problems.push('the file has no question column');
        return { entries: [], problems };
    }
    const entries = [];
    for (let index = 1; index < rows.length; index += 1) {
        const row = rows[index];
        if (row.length === 1 && row[0].trim() === '')
            continue;
        const cell = column => {
            const position = columns.get(column);
            return position === undefined ? '' : String(row[position] ?? '').trim();
        };
        const standardQuestion = cell('standard_question');
        if (standardQuestion === '') {
            problems.push(`row ${index}: no question`);
            continue;
        }
        const answers = splitValues(cell('answers'));
        if (answers.length === 0) {
            problems.push(`row ${index}: no answer`);
            continue;
        }
        const answerAll = readFlag(cell('answer_all'));
        const isDisabled = readFlag(cell('is_disabled'));
        const notRecommended = readFlag(cell('is_not_recommended'));
        entries.push({
            standard_question: standardQuestion,
            similar_questions: splitValues(cell('similar_questions')),
            negative_questions: splitValues(cell('negative_questions')),
            answers,
            answer_strategy: answerAll === false ? 'random' : 'all',
            tag_id: 0,
            tag_name: cell('tag_name'),
            is_enabled: isDisabled !== true,
            is_recommended: notRecommended !== true,
        });
    }
    return { entries, problems };
}

/**
 * Read the entries of a JSON document.
 *
 * Both spellings are accepted: the service's own names, which its export
 * uses, and the camel case names the panel works with. A file that was
 * exported and edited by hand keeps both in some cases.
 * @param {unknown} parsed - the parsed document.
 * @returns {{entries: object[], problems: string[]}} the entries and what could not be read.
 */
function entriesFromJson(parsed) {
    const problems = [];
    const rows = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.entries) ? parsed.entries : Array.isArray(parsed?.data) ? parsed.data : [];
    if (rows.length === 0) {
        problems.push('the file holds no entries');
        return { entries: [], problems };
    }
    const entries = [];
    rows.forEach((row, index) => {
        if (!row || typeof row !== 'object') {
            problems.push(`entry ${index + 1}: not an object`);
            return;
        }
        const standardQuestion = String(row.standard_question ?? row.standardQuestion ?? '').trim();
        const answers = Array.isArray(row.answers)
            ? row.answers.map(item => String(item).trim()).filter(item => item !== '')
            : [];
        if (standardQuestion === '') {
            problems.push(`entry ${index + 1}: no question`);
            return;
        }
        if (answers.length === 0) {
            problems.push(`entry ${index + 1}: no answer`);
            return;
        }
        const strategy = String(row.answer_strategy ?? row.answerStrategy ?? 'all');
        entries.push({
            standard_question: standardQuestion,
            similar_questions: Array.isArray(row.similar_questions ?? row.similarQuestions)
                ? (row.similar_questions ?? row.similarQuestions).map(item => String(item).trim()).filter(item => item !== '')
                : [],
            negative_questions: Array.isArray(row.negative_questions ?? row.negativeQuestions)
                ? (row.negative_questions ?? row.negativeQuestions).map(item => String(item).trim()).filter(item => item !== '')
                : [],
            answers,
            answer_strategy: strategy === 'random' ? 'random' : 'all',
            tag_id: Number(row.tag_id ?? row.tagId ?? 0) || 0,
            tag_name: String(row.tag_name ?? row.tagName ?? '').trim(),
            is_enabled: row.is_enabled ?? row.isEnabled ?? true,
            is_recommended: row.is_recommended ?? row.isRecommended ?? false,
        });
    });
    return { entries, problems };
}

/**
 * Read the entries of a FAQ import file.
 *
 * The format follows the file name: a `.json` file is read as JSON and
 * everything else as CSV. A JSON file that does not parse falls back to the
 * CSV reader, because a file the person edited in a spreadsheet is often
 * still called `.json`.
 * @param {Uint8Array|Buffer|string} bytes - the file.
 * @param {string} [fileName] - the file's name.
 * @returns {{entries: object[], problems: string[], format: string}} the entries, what could not be read and the format that was read.
 */
export function parseFaqImport(bytes, fileName = '') {
    const text = typeof bytes === 'string' ? bytes : Buffer.from(bytes ?? []).toString('utf8');
    // A byte order mark at the start of the file is not part of the first cell.
    const body = text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text;
    const name = String(fileName ?? '').toLowerCase();
    const looksJson = body.trimStart().startsWith('[') || body.trimStart().startsWith('{');
    if (name.endsWith('.json') || looksJson) {
        try {
            const result = entriesFromJson(JSON.parse(body));
            if (result.entries.length > 0)
                return { ...result, format: 'json' };
        }
        catch {
            // Fall through to the CSV reader: the file may be a spreadsheet
            // that was simply given a JSON name.
        }
    }
    return { ...entriesFromCsvRows(parseCsvRows(body)), format: 'csv' };
}
