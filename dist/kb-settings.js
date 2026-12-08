/**
 * The knowledge base settings contract.
 *
 * The browser half speaks camelCase and knows nothing about the service's
 * snake_case. The host half speaks snake_case and knows nothing about the
 * browser. This module is the one place where the two are written down, so a
 * field that the settings panel shows is added here once and both halves pick
 * it up.
 *
 * Two rules govern the contract.
 *
 * The first is that the service merges a section field by field. A PATCH body
 * that carries `chunking_config: {"chunk_size": 800}` leaves the overlap, the
 * separators and the strategy exactly as they were, so a save sends only the
 * fields the user touched. A section the user did not touch is not sent at
 * all, which is why a section belongs to the diff and not to the field.
 *
 * The second is that the list below is a *view* of the service's settings and
 * not a copy of them. A setting the service owns but the panel does not show
 * is not in this list, and a save never writes it.
 */

/**
 * The plugin's own groups.
 *
 * A group is a reading order, not a wire format: the six model pickers live
 * in five different service sections, and the panel shows them together
 * because that is how a person thinks about them.
 */
export const KB_SETTING_GROUPS = [
    { key: 'parsing', titleKey: 'kbSettings.group.parsing', descKey: 'kbSettings.group.parsingDesc' },
    { key: 'models', titleKey: 'kbSettings.group.models', descKey: 'kbSettings.group.modelsDesc' },
    { key: 'indexing', titleKey: 'kbSettings.group.indexing', descKey: 'kbSettings.group.indexingDesc' },
    { key: 'storage', titleKey: 'kbSettings.group.storage', descKey: 'kbSettings.group.storageDesc' },
    { key: 'advanced', titleKey: 'kbSettings.group.advanced', descKey: 'kbSettings.group.advancedDesc' },
];

/**
 * The service sections the panel writes, and the fields it writes in each.
 *
 * `serverKey` is the section the service stores the fields under. A section
 * of `null` means the fields live at the top of the knowledge base.
 *
 * `serverPath` is the field's name inside that section. It is written out
 * rather than derived from the plugin's name, because the two do not always
 * match: the plugin calls the question generation model `questionModelId` and
 * the service calls it `model_id`, inside a section of its own.
 *
 * `group` says where the panel shows the field, and `type` says how.
 */
export const KB_SETTING_SECTIONS = [
    {
        key: 'chunking',
        serverKey: 'chunking_config',
        fields: [
            {
                key: 'strategy',
                group: 'parsing',
                type: 'enum',
                values: ['auto', 'heading', 'heuristic', 'recursive', 'legacy'],
                valuePrefix: 'kbSettings.value.strategy',
                serverPath: 'strategy',
                labelKey: 'kbSettings.field.strategy',
                hintKey: 'kbSettings.field.strategyHint',
            },
            {
                key: 'chunkSize',
                group: 'parsing',
                type: 'number',
                min: 100,
                max: 10000,
                advanced: true,
                serverPath: 'chunk_size',
                labelKey: 'kbSettings.field.chunkSize',
                hintKey: 'kbSettings.field.chunkSizeHint',
            },
            {
                key: 'chunkOverlap',
                group: 'parsing',
                type: 'number',
                min: 0,
                max: 5000,
                advanced: true,
                serverPath: 'chunk_overlap',
                labelKey: 'kbSettings.field.chunkOverlap',
                hintKey: 'kbSettings.field.chunkOverlapHint',
            },
            {
                key: 'separators',
                group: 'parsing',
                type: 'strings',
                advanced: true,
                serverPath: 'separators',
                labelKey: 'kbSettings.field.separators',
                hintKey: 'kbSettings.field.separatorsHint',
            },
            {
                key: 'enableParentChild',
                group: 'parsing',
                type: 'bool',
                advanced: true,
                serverPath: 'enable_parent_child',
                labelKey: 'kbSettings.field.enableParentChild',
                hintKey: 'kbSettings.field.enableParentChildHint',
            },
            {
                key: 'parentChunkSize',
                group: 'parsing',
                type: 'number',
                min: 1,
                max: 20000,
                dependsOn: 'enableParentChild',
                advanced: true,
                serverPath: 'parent_chunk_size',
                labelKey: 'kbSettings.field.parentChunkSize',
                hintKey: 'kbSettings.field.parentChunkSizeHint',
            },
            {
                key: 'childChunkSize',
                group: 'parsing',
                type: 'number',
                min: 1,
                max: 10000,
                dependsOn: 'enableParentChild',
                advanced: true,
                serverPath: 'child_chunk_size',
                labelKey: 'kbSettings.field.childChunkSize',
                hintKey: 'kbSettings.field.childChunkSizeHint',
            },
            {
                key: 'parserEngineRules',
                group: 'parsing',
                type: 'parserRules',
                serverPath: 'parser_engine_rules',
                labelKey: 'kbSettings.field.parserEngineRules',
                hintKey: 'kbSettings.field.parserEngineRulesHint',
            },
        ],
    },
    {
        key: 'indexing',
        serverKey: 'indexing_strategy',
        fields: [
            {
                key: 'vectorEnabled',
                group: 'indexing',
                type: 'bool',
                serverPath: 'vector_enabled',
                labelKey: 'kbSettings.field.vectorEnabled',
                hintKey: 'kbSettings.field.vectorEnabledHint',
            },
            {
                key: 'keywordEnabled',
                group: 'indexing',
                type: 'bool',
                serverPath: 'keyword_enabled',
                labelKey: 'kbSettings.field.keywordEnabled',
                hintKey: 'kbSettings.field.keywordEnabledHint',
            },
            {
                key: 'wikiEnabled',
                group: 'indexing',
                type: 'bool',
                serverPath: 'wiki_enabled',
                labelKey: 'kbSettings.field.wikiEnabled',
                hintKey: 'kbSettings.field.wikiEnabledHint',
            },
            {
                key: 'graphEnabled',
                group: 'indexing',
                type: 'bool',
                serverPath: 'graph_enabled',
                labelKey: 'kbSettings.field.graphEnabled',
                hintKey: 'kbSettings.field.graphEnabledHint',
            },
        ],
    },
    {
        key: 'wiki',
        serverKey: 'wiki_config',
        fields: [
            {
                key: 'autoGenerate',
                group: 'indexing',
                type: 'bool',
                serverPath: 'auto_generate',
                labelKey: 'kbSettings.field.autoGenerate',
                hintKey: 'kbSettings.field.autoGenerateHint',
            },
            {
                key: 'extractionGranularity',
                group: 'indexing',
                type: 'enum',
                values: ['focused', 'standard', 'exhaustive'],
                valuePrefix: 'kbSettings.value.granularity',
                serverPath: 'extraction_granularity',
                labelKey: 'kbSettings.field.extractionGranularity',
                hintKey: 'kbSettings.field.extractionGranularityHint',
            },
            {
                key: 'wikiSynthesisModelId',
                group: 'models',
                type: 'model',
                role: 'chat',
                serverPath: 'synthesis_model_id',
                labelKey: 'kbSettings.field.wikiSynthesisModelId',
                hintKey: 'kbSettings.field.wikiSynthesisModelIdHint',
            },
        ],
    },
    {
        key: 'questionGeneration',
        serverKey: 'question_generation_config',
        fields: [
            {
                key: 'questionModelId',
                group: 'models',
                type: 'model',
                role: 'chat',
                serverPath: 'model_id',
                labelKey: 'kbSettings.field.questionModelId',
                hintKey: 'kbSettings.field.questionModelIdHint',
            },
        ],
    },
    {
        key: 'autoTag',
        serverKey: 'auto_tag_config',
        fields: [
            {
                key: 'autoTagModelId',
                group: 'models',
                type: 'model',
                role: 'chat',
                serverPath: 'model_id',
                labelKey: 'kbSettings.field.autoTagModelId',
                hintKey: 'kbSettings.field.autoTagModelIdHint',
            },
        ],
    },
    {
        key: 'profile',
        serverKey: 'profile_config',
        fields: [
            {
                key: 'profileModelId',
                group: 'models',
                type: 'model',
                role: 'chat',
                serverPath: 'model_id',
                labelKey: 'kbSettings.field.profileModelId',
                hintKey: 'kbSettings.field.profileModelIdHint',
            },
        ],
    },
    {
        key: 'identity',
        serverKey: null,
        fields: [
            {
                key: 'embeddingModelId',
                group: 'models',
                type: 'model',
                role: 'embedding',
                serverPath: 'embedding_model_id',
                labelKey: 'kbSettings.field.embeddingModelId',
                hintKey: 'kbSettings.field.embeddingModelIdHint',
            },
            {
                key: 'summaryModelId',
                group: 'models',
                type: 'model',
                role: 'chat',
                serverPath: 'summary_model_id',
                labelKey: 'kbSettings.field.summaryModelId',
                hintKey: 'kbSettings.field.summaryModelIdHint',
            },
        ],
    },
    {
        key: 'storage',
        serverKey: null,
        fields: [
            {
                key: 'storageBackendId',
                group: 'storage',
                type: 'storageBackend',
                serverPath: 'storage_backend_id',
                labelKey: 'kbSettings.field.storageBackendId',
                hintKey: 'kbSettings.field.storageBackendIdHint',
            },
        ],
    },
    {
        key: 'vectorStore',
        serverKey: null,
        fields: [
            {
                // The service fixes the vector store when the knowledge base is
                // created and does not accept the field on an update, so the
                // panel shows the binding and never offers to write it.
                key: 'vectorStoreId',
                group: 'storage',
                type: 'vectorStore',
                readOnly: true,
                serverPath: 'vector_store_id',
                labelKey: 'kbSettings.field.vectorStoreId',
                hintKey: 'kbSettings.field.vectorStoreIdHint',
            },
        ],
    },
];

/**
 * The part of the contract the browser needs.
 *
 * The browser draws the fields and knows the plugin's names; it never sees a
 * service name. The build script writes this object into the bundle so the
 * two halves cannot drift apart.
 */
export const KB_SETTING_UI_SCHEMA = {
    groups: KB_SETTING_GROUPS.map(group => ({
        key: group.key,
        titleKey: group.titleKey,
        descKey: group.descKey,
    })),
    fields: KB_SETTING_SECTIONS.flatMap(section => section.fields.map(field => ({
        key: field.key,
        group: field.group,
        type: field.type,
        values: field.values ?? [],
        valuePrefix: field.valuePrefix ?? '',
        role: field.role ?? '',
        min: field.min ?? 0,
        max: field.max ?? 0,
        dependsOn: field.dependsOn ?? '',
        readOnly: field.readOnly === true,
        // A field the panel shows only once the user asks for the advanced
        // knobs. The chunking sizes, the separators and the parent-child
        // split are retrieval-quality parameters with tuned defaults; the
        // panel keeps them behind one disclosure so the common path shows
        // decisions, not numbers.
        advanced: field.advanced === true,
        labelKey: field.labelKey,
        hintKey: field.hintKey ?? '',
    }))),
};

/**
 * Read a value as a string, so a missing field and an empty one look alike.
 * @param {*} value - the value from the service.
 * @returns {string} the value as a trimmed string.
 */
function asText(value) {
    return typeof value === 'string' ? value.trim() : '';
}

/**
 * Read a value as a number, so a missing field and a zero look alike.
 * @param {*} value - the value from the service.
 * @returns {number} the value as a number.
 */
function asNumber(value) {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Read a value as a list of strings.
 * @param {*} value - the value from the service.
 * @returns {string[]} the value as a list.
 */
function asStringList(value) {
    if (!Array.isArray(value))
        return [];
    return value.filter(item => typeof item === 'string');
}

/**
 * Read one parser engine rule in the plugin's own shape.
 *
 * The service stores a rule as the file types it covers and the engine that
 * parses them. The plugin adds nothing to it, so the round trip is exact.
 * @param {object} rule - the rule from the service.
 * @returns {object} the rule in the plugin's shape.
 */
function readParserRule(rule) {
    const fileTypes = asStringList(rule?.file_types)
    const engine = asText(rule?.engine)
    const header = rule?.xlsx_first_row_as_header
    return {
        fileTypes,
        engine,
        xlsxFirstRowAsHeader: typeof header === 'boolean' ? header : null,
    }
}

/**
 * Read one knowledge base into the draft the panel edits.
 *
 * The draft is flat: every field of the contract has its own key, so the
 * diff is a comparison of two flat objects rather than a walk of nested
 * sections.
 *
 * Two values are given their effective default rather than their stored one,
 * because the service leaves them empty to mean "the default": an absent
 * `auto_generate` means generation is on, and an absent extraction
 * granularity means "standard". The stored value stays empty in the draft, so
 * a save that touches nothing else does not write them.
 * @param {object} base - the knowledge base as the service returned it.
 * @returns {object} the draft.
 */
export function readKbSettingsDraft(base) {
    const chunking = base?.chunking_config ?? {};
    const indexing = base?.indexing_strategy ?? {};
    const wiki = base?.wiki_config ?? {};
    const questions = base?.question_generation_config ?? {};
    const autoTag = base?.auto_tag_config ?? {};
    const profile = base?.profile_config ?? {};
    return {
        strategy: asText(chunking.strategy),
        chunkSize: asNumber(chunking.chunk_size),
        chunkOverlap: asNumber(chunking.chunk_overlap),
        separators: asStringList(chunking.separators),
        enableParentChild: chunking.enable_parent_child === true,
        parentChunkSize: asNumber(chunking.parent_chunk_size),
        childChunkSize: asNumber(chunking.child_chunk_size),
        parserEngineRules: (Array.isArray(chunking.parser_engine_rules) ? chunking.parser_engine_rules : [])
            .map(readParserRule),
        vectorEnabled: indexing.vector_enabled === true,
        keywordEnabled: indexing.keyword_enabled === true,
        wikiEnabled: indexing.wiki_enabled === true,
        graphEnabled: indexing.graph_enabled === true,
        autoGenerate: wiki.auto_generate === undefined || wiki.auto_generate === null
            ? true
            : wiki.auto_generate === true,
        extractionGranularity: asText(wiki.extraction_granularity),
        wikiSynthesisModelId: asText(wiki.synthesis_model_id),
        questionModelId: asText(questions.model_id),
        autoTagModelId: asText(autoTag.model_id),
        profileModelId: asText(profile.model_id),
        embeddingModelId: asText(base?.embedding_model_id),
        summaryModelId: asText(base?.summary_model_id),
        storageBackendId: asText(base?.storage_backend_id),
        vectorStoreId: asText(base?.vector_store_id),
    };
}

/**
 * Whether two values of one field are the same.
 *
 * A list is compared by its items, so a reordered list of separators counts
 * as a change and a list that was rebuilt with the same items does not.
 * @param {*} next - the value in the draft.
 * @param {*} previous - the value in the baseline.
 * @returns {boolean} whether the two are the same.
 */
function sameValue(next, previous) {
    if (Array.isArray(next) || Array.isArray(previous)) {
        const left = Array.isArray(next) ? next : [];
        const right = Array.isArray(previous) ? previous : [];
        if (left.length !== right.length)
            return false;
        return left.every((item, index) => JSON.stringify(item) === JSON.stringify(right[index]));
    }
    return next === previous;
}

/**
 * Write one field in the shape the service stores it.
 * @param {object} field - the field of the contract.
 * @param {*} value - the value from the draft.
 * @returns {*} the value as the service stores it.
 */
function toServiceValue(field, value) {
    if (field.type === 'number')
        return asNumber(value);
    if (field.type === 'bool')
        return value === true;
    if (field.type === 'strings')
        return asStringList(value);
    if (field.type === 'parserRules') {
        return (Array.isArray(value) ? value : []).map(rule => ({
            file_types: asStringList(rule?.fileTypes),
            engine: asText(rule?.engine),
            ...rule?.xlsxFirstRowAsHeader === null || rule?.xlsxFirstRowAsHeader === undefined
                ? {}
                : { xlsx_first_row_as_header: rule.xlsxFirstRowAsHeader === true },
        }));
    }
    return asText(value);
}

/**
 * Build the body of the update, carrying only what the user changed.
 *
 * The baseline is read from the service rather than from the browser, so a
 * change somebody else made in the meantime is not overwritten by a value
 * the browser happened to hold.
 * @param {object} draft - the draft the user edited.
 * @param {object} baseline - the draft as the service holds it now.
 * @returns {object} the update body, in the service's own names.
 */
export function buildKbSettingsPatch(draft, baseline) {
    const body = {};
    for (const section of KB_SETTING_SECTIONS) {
        const target = section.serverKey === null
            ? body
            : (body[section.serverKey] ??= {});
        for (const field of section.fields) {
            // A field the panel only reads is never written.
            if (field.readOnly === true)
                continue;
            // The parent and the child size only mean something while the
            // parent-child split is on, so they are left alone otherwise.
            if (field.dependsOn && draft?.[field.dependsOn] !== true)
                continue;
            const next = draft?.[field.key];
            const previous = baseline?.[field.key];
            if (sameValue(next, previous))
                continue;
            target[field.serverPath] = toServiceValue(field, next);
        }
        if (section.serverKey !== null && Object.keys(target).length === 0)
            delete body[section.serverKey];
    }
    return body;
}

/**
 * The names of the fields the user changed.
 *
 * The panel uses this to tell the user what a save will write, and to keep
 * the save button disabled when there is nothing to write.
 * @param {object} draft - the draft the user edited.
 * @param {object} baseline - the draft as the service holds it.
 * @returns {string[]} the keys of the changed fields.
 */
export function changedKbSettingKeys(draft, baseline) {
    const changed = [];
    for (const section of KB_SETTING_SECTIONS) {
        for (const field of section.fields) {
            if (field.readOnly === true)
                continue;
            if (field.dependsOn && draft?.[field.dependsOn] !== true)
                continue;
            if (!sameValue(draft?.[field.key], baseline?.[field.key]))
                changed.push(field.key);
        }
    }
    return changed;
}
