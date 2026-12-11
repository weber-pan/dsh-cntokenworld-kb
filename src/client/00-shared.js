/**
 * Shared constants, copy and helpers for the CntokenWorld KB browser half.
 *
 * The browser never holds the API key: every read goes through the host
 * bridge, which authenticates with the saved credential on the host side.
 */

const NS = 'dsh-cntokenworld-kb'
/** The panel id: the sidebar entry, the main panel key and the bridge prefix share it. */
const PANEL_ID = 'cntokenworld-kb'
const BRIDGE_PATH = 'api/dsh-cntokenworld-kb'
/** The recognition modes the FunASR online service understands. */
const ASR_MODES = ['2pass', 'online', 'offline']
/** The React hooks the panel uses, taken from the browser's React instance. */
const { useEffect, useLayoutEffect, useMemo, useRef, useState } = React

/** Every visible string of the panel, in the two baseline languages. */
const DICT = {
  zh: {
    'panel.label': '知识库',
    'tab.docs': '文档',
    'tab.wiki': 'Wiki',
    'tab.graph': '图谱',
    'tab.gallery': '画廊',
    'tab.search': '检索',
    'tab.faq': '问答',
    'tab.faqSearch': '问答检索',
    'header.base': '知识库',
    'header.search': '搜索文件名',
    'header.searchBases': '搜索知识库',
    'header.refresh': '刷新',
    'header.settings': '插件配置',
    'kb.back': '知识库列表',
    'kb.empty': '还没有可见的知识库',
    'kb.emptyHint': '点右上角的「新建知识库」，或者让管理员给你开通一个',
    'kb.noDescription': '暂无描述',
    'kb.documents': '{count} 个文档',
    'kb.open': '打开',
    'kb.cap.wiki': 'Wiki',
    'kb.cap.graph': '图谱',
    'kb.cap.vector': '向量检索',
    'kb.cap.keyword': '关键词检索',
    'kb.cap.faq': '问答',
    'kb.new': '新建知识库',
    'kb.quota': '空间额度',
    'kb.quotaUnavailable': '暂时读不到额度',
    'kb.overview.bases': '知识库',
    'kb.overview.basesHint': '当前凭据可见',
    'kb.overview.documents': '文档总数',
    'kb.overview.documentsHint': '全部知识库合计',
    'kb.overview.unready': '未就绪',
    'kb.overview.unreadyHint': '缺嵌入模型，文档无法解析',
    'kb.overview.ready': '就绪',
    'kb.overview.readyHint': '可以正常检索',
    'kb.repair': '修复',
    'kb.newTitle': '新建知识库',
    'kb.editTitle': '管理知识库',
    'kb.name': '名称',
    'kb.namePlaceholder': '例如：产品手册、客服 FAQ、规章制度',
    'kb.description': '描述',
    'kb.descriptionPlaceholder': '这个知识库用来存放什么内容？（可选，方便日后查找）',
    'kb.emptyName': '请先输入名称',
    'kb.created': '知识库已创建',
    'kb.updated': '知识库已更新',
    'kb.duplicate': '复制设置',
    'kb.duplicateHint': '新建一个空的知识库，只带走当前配置（模型、索引开关），不带文档',
    'kb.duplicated': '已按现有设置复制出新的知识库',
    'kb.copyContent': '复制内容',
    'kb.copyContentHint': '把文档也复制到一个新的知识库，服务端在后台完成',
    'kb.rebuildHint': '重新解析文档并重建索引，上传了新文档或改完设置后用',
    'kb.copyDone': '内容已复制到新的知识库',
    'kb.copyNoTask': '服务端没有返回任务，进度无法跟踪',
    'kb.rebuild': '重建索引',
    'kb.profileHint': '重新生成这个库的一句话画像（列表卡片上的简介）',
    'kb.rebuildDone': '重建索引任务已提交',
    'kb.profile': '生成画像',
    'kb.profileDone': '知识库画像已生成',
    'kb.delete': '删除知识库',
    'kb.deleteHint': '删除这个知识库及其全部文档，不可恢复',
    'kb.deleteConfirm': '确定删除知识库「{name}」吗？其中的文档会一并删除，且不可恢复。',
    'kb.deleted': '知识库已删除',
    'kb.manage': '管理知识库',
    'kb.embeddingModel': '嵌入模型',
    'kb.embeddingModelHint': '没有嵌入模型的知识库，文档无法解析入库',
    'kb.summaryModel': '摘要模型',
    'kb.summaryModelHint': '用于生成文档摘要，选「不使用」则跳过，一般保持默认即可',
    'kb.noEmbeddingModel': '（没有可用的嵌入模型）',
    'kb.noSummaryModel': '不使用',
    'kb.embeddingRequired': '请先选择嵌入模型',
    'kb.modelsUnavailable': '读取模型列表失败，请检查服务地址与密钥',
    'kb.modelMissing': '该知识库没有配置嵌入模型，文档会解析失败。请选择模型后保存，失败的文档会自动重建索引。',
    'kb.modelMissingShort': '未配置嵌入模型，文档无法解析',
    'kb.modelsRepaired': '模型已更新，正在重建索引',
    'kb.modelRepair': '一键补上模型并重建索引',
    'kbSettings.title': '知识库设置',
    'kbSettings.subtitle': '{name} 的解析、模型、索引与存储配置',
    'kbSettings.group.models': '模型配置',
    'kbSettings.group.modelsDesc': '每条流水线用哪个模型',
    'kbSettings.group.indexing': '索引与流水线',
    'kbSettings.group.indexingDesc': '开了哪几条索引流水线',
    'kbSettings.field.vectorEnabled': '向量检索',
    'kbSettings.field.vectorEnabledHint': '按语义相似度召回',
    'kbSettings.field.keywordEnabled': '关键词检索',
    'kbSettings.field.keywordEnabledHint': '按词面匹配召回',
    'kbSettings.field.wikiEnabled': 'Wiki 生成',
    'kbSettings.field.wikiEnabledHint': '入库时自动生成 Wiki 页面',
    'kbSettings.field.graphEnabled': '知识图谱抽取',
    'kbSettings.field.graphEnabledHint': '抽取实体与关系',
    'kbSettings.field.autoGenerate': '自动生成 Wiki',
    'kbSettings.field.autoGenerateHint': '关闭后仍可手动编辑 Wiki 页面',
    'kbSettings.field.extractionGranularity': '提取粒度',
    'kbSettings.field.extractionGranularityHint': 'Wiki 页面保留多少细节',
    'kbSettings.field.wikiSynthesisModelId': 'Wiki 合成模型',
    'kbSettings.field.wikiSynthesisModelIdHint': '写 Wiki 页面的模型',
    'kbSettings.field.questionModelId': '问题生成模型',
    'kbSettings.field.questionModelIdHint': '为每个片段生成预置问题',
    'kbSettings.field.autoTagModelId': '自动打标模型',
    'kbSettings.field.autoTagModelIdHint': '自动给文档挂已有标签',
    'kbSettings.field.profileModelId': '画像模型',
    'kbSettings.field.profileModelIdHint': '生成知识库画像',
    'kbSettings.field.embeddingModelId': '嵌入模型',
    'kbSettings.field.embeddingModelIdHint': '没有嵌入模型，文档无法解析',
    'kbSettings.field.summaryModelId': '摘要模型',
    'kbSettings.field.summaryModelIdHint': '写文档摘要与画像',
    'kbSettings.value.granularity.focused': '聚焦',
    'kbSettings.value.granularity.standard': '标准',
    'kbSettings.value.granularity.exhaustive': '穷尽',
    'kbSettings.model.none': '不使用',
    'kbSettings.model.inherit': '跟随摘要模型',
    'kbSettings.type.document': '文档型',
    'kbSettings.type.faq': '问答型',
    'kbSettings.type.wiki': 'Wiki 型',
    'kbSettings.entry': '设置',
    'kbSettings.save': '保存设置',
    'kbSettings.saving': '保存中…',
    'kbSettings.saved': '设置已保存',
    'kbSettings.noChange': '没有需要保存的改动',
    'kbSettings.reset': '放弃改动',
    'kbSettings.loadError': '读取设置失败',
    'kbSettings.saveFailed': '保存失败：{reason}',
    'kbSettings.changed': '已改动 {count} 项',
    'kbSettings.modelsUnavailable': '读取模型列表失败，请检查服务地址与密钥',
    'kb.type': '知识库类型',
    'kb.type.document': '文档型',
    'kb.type.documentHint': '存放文件，按文档解析与检索',
    'kb.type.faq': '问答型',
    'kb.type.faqHint': '存放问答条目，用问答条目接口读写',
    'kb.indexing.title': '索引策略',
    'kb.indexing.hint': '可多选；后续可在知识库设置里调整',
    'kb.indexing.rag': 'RAG 检索',
    'kb.indexing.ragHint': '对文档进行分块、向量化和关键词索引，支持混合检索',
    'kb.indexing.wiki': 'Wiki 知识库',
    'kb.indexing.wikiHint': '自动生成互相关联的 Wiki 知识页面，构建结构化知识体系',
    'kb.faqIndexMode': '索引内容',
    'kb.faqIndexMode.question_answer': '问题与答案',
    'kb.faqIndexMode.question_only': '仅问题',
    'kb.faqQuestionIndexMode': '问题索引方式',
    'kb.faqQuestionIndexMode.combined': '合并索引',
    'kb.faqQuestionIndexMode.separate': '分别索引',
    'kb.faqType': '问答型知识库',
    'kb.modelMissingFaq': '该知识库没有配置嵌入模型，问答检索无法进行。请选择模型后保存。',
    'faq.searchPlaceholder': '搜索问答条目',
    'faq.newEntry': '新增条目',
    'faq.editTitle': '编辑条目',
    'faq.edit': '编辑',
    'faq.save': '保存',
    'faq.saved': '条目已保存',
    'faq.deleted': '已删除 {count} 个条目',
    'faq.delete': '删除',
    'faq.deleteTitle': '删除条目',
    'faq.deleteConfirm': '确定删除「{name}」吗？删除后不可恢复。',
    'faq.question': '标准问',
    'faq.questionPlaceholder': '用户会怎么问这个问题',
    'faq.answers': '答案',
    'faq.answerPlaceholder': '机器人会怎么回答',
    'faq.addAnswer': '添加答案',
    'faq.similarQuestions': '相似问',
    'faq.similarQuestionsHint': '这些说法也会命中这条问答',
    'faq.similarPlaceholder': '另一种问法',
    'faq.addSimilar': '添加相似问',
    'faq.removeSimilar': '移除这条相似问',
    'faq.similarAdded': '相似问已添加',
    'faq.similarRemoved': '相似问已移除',
    'faq.negativeQuestions': '反例问',
    'faq.negativeQuestionsHint': '这些说法不会命中这条问答',
    'faq.negativePlaceholder': '不该命中的问法',
    'faq.addNegative': '添加反例',
    'faq.removeLine': '移除这一行',
    'faq.answerStrategy': '回答策略',
    'faq.answerStrategy.all': '返回全部答案',
    'faq.answerStrategy.random': '随机返回一条',
    'faq.answerStrategyHint': '一条问答可以配多个答案，策略决定一次返回几条',
    'faq.tag': '标签',
    'faq.noTag': '未分类',
    'faq.enabled': '启用这条问答',
    'faq.enabledShort': '启用',
    'faq.enabledHint': '停用的条目不参与检索',
    'faq.disabled': '停用',
    'faq.recommended': '推荐',
    'faq.recommendedHint': '推荐的条目在检索时优先返回',
    'faq.updatedAt': '更新于 {time}',
    'faq.noAnswers': '还没有答案',
    'faq.noSimilar': '还没有相似问',
    'faq.noNegative': '还没有反例',
    'faq.empty': '这个知识库还没有问答条目',
    'faq.emptyHint': '用「新增条目」写一条，或者导入一份文件',
    'faq.emptyFiltered': '没有符合筛选条件的问答条目',
    'faq.emptyFilteredHint': '换个筛选条件，或者把搜索词清空',
    'faq.loadFailed': '问答条目没能读出来',
    'faq.filterKeyword': '搜索：{keyword}',
    'faq.filterTagValue': '标签：{name}',
    'faq.noSelection': '在左侧选择一条问答',
    'faq.noSelectionHint': '点列表里的任意一行，这里会显示它的答案、相似问和反例',
    'faq.answerCount': '{count} 个答案',
    'faq.similarCount': '{count} 个相似问',
    'faq.selected': '已选 {count} 项',
    'faq.bulkEnable': '启用',
    'faq.bulkDisable': '停用',
    'faq.bulkRecommend': '设为推荐',
    'faq.bulkUnrecommend': '取消推荐',
    'faq.bulkTag': '打标签',
    'faq.bulkNoTag': '去掉标签',
    'faq.bulkDelete': '删除',
    'faq.bulkMore': '批量操作',
    'faq.bulkTagTitle': '批量打标签',
    'faq.bulkTagHint': '将把选中的 {count} 个条目的标签改成下面选中的标签。',
    'faq.bulkTagHintShort': '「去掉标签」会把这些条目移到未分类。',
    'faq.bulkTagChoose': '选一个标签',
    'faq.bulkApply': '应用',
    'faq.deleteConfirmBulk': '确定删除选中的 {count} 个条目吗？删除后不可恢复。',
    'faq.bulkDone': '已更新 {count} 个条目',
    'faq.filterStatus': '状态',
    'faq.filterTag': '标签',
    'faq.filterHint': '状态与标签决定哪些条目出现，排序只改变它们的先后。',
    'faq.import': '导入',
    'faq.export': '导出',
    'faq.exported': '问答条目已导出',
    'faq.importTitle': '导入问答条目',
    'faq.importStart': '开始导入',
    'faq.importPick': '选择文件',
    'faq.importChange': '换一个文件',
    'faq.importMode': '导入方式',
    'faq.importMode.append': '追加',
    'faq.importMode.appendHint': '保留已有条目，把文件里的条目加进去',
    'faq.importMode.replace': '覆盖',
    'faq.importMode.replaceHint': '用文件里的条目替换已有条目',
    'faq.importFormats': '支持导出的 JSON 文件，以及带表头的 CSV 文件：一个单元格里有多个值时用 ## 分隔。',
    'faq.importProgress': '已处理 {processed}/{total}',
    'faq.importSuccess': '成功 {count} 条',
    'faq.importFailed': '失败 {count} 条',
    'faq.importFailedUnknown': '失败原因未说明',
    'faq.importStatus.pending': '排队中',
    'faq.importStatus.processing': '导入中',
    'faq.importStatus.completed': '已完成',
    'faq.importStatus.failed': '失败',
    'faq.searchHint': '问答检索走问答专用接口：向量阈值越高命中越严，命中条数决定一次返回几条。',
    'faq.threshold': '向量阈值',
    'faq.thresholdHint': '0 到 1，越高越严',
    'faq.matchCount': '命中条数',
    'faq.matchCountHint': '最多返回 {count} 条',
    'faq.matchCountResult': '共 {count} 条命中',
    'faq.matchedQuestion': '命中：{question}',
    'common.loading': '加载中…',
    'common.cancel': '取消',
    'conn.title': '连不上知识库服务',
    'conn.hint': '服务没有响应。可能是地址填错了、服务没启动，或者网络不通。',
    'conn.configure': '去配置',
    'conn.dialogTitle': '连接设置',
    'conn.saveAndRetry': '保存并重试',
    'conn.saveFailed': '保存失败，配置可能已被其他窗口改动，请重试。',
    'conn.clearKey': '清除已保存的 API Key',
    'common.retry': '重试',
    'common.empty': '暂无内容',
    'common.close': '关闭',
    'common.total': '共 {count} 条',
    'common.prev': '上一页',
    'common.previous': '上一页',
    'common.next': '下一页',
    'common.download': '下载原文件',
    'common.copy': '复制链接',
    'common.copied': '已复制',
    'common.unknown': '未知',
    'common.confirm': '确定',
    'docs.hint': '点击文件可预览原文件内容',
    'docs.summary': '摘要',
    'docs.preview': '文件预览',
    'docs.noNativePreview': '浏览器无法直接渲染该格式，请切换到「解析内容」查看服务端解析出的内容',
    'docs.zoomIn': '放大',
    'docs.zoomOut': '缩小',
    'docs.zoomFit': '适应宽度',
    'docs.info': '文件信息',
    'docs.size': '大小',
    'docs.type': '类型',
    'docs.status': '解析状态',
    'docs.updated': '更新时间',
    'docs.created': '创建时间',
    'docs.folder': '目录',
    'docs.segments': '共 {count} 个分块',
    'docs.empty': '这个知识库里还没有文件',
    'docs.emptyHint': '用「添加文档」上传文件、导入网页，或者直接在线编辑一篇',
    'docs.noSelection': '在左侧选择一个文件查看详情',
    'docs.noSelectionHint': '点列表里的任意一行，这里会显示预览、摘要和分段内容',
    'docs.add': '添加文档',
    'docs.addFile': '上传文档',
    'docs.addFolder': '上传文件夹',
    'docs.addUrl': '导入网页',
    'docs.addManual': '在线编辑',
    'docs.uploading': '正在上传 {current}/{total}：{name}',
    'docs.uploaded': '已上传 {count} 个文件',
    'docs.uploadFailed': '上传失败：{name} — {reason}',
    'docs.failedNotice': '有 {count} 个文档解析失败',
    'docs.failedRetry': '重新解析',
    'docs.tooLarge': '文件超过 50 MB，无法上传',
    'docs.urlTitle': '导入网页',
    'docs.urlLabel': '网页地址',
    'docs.urlPlaceholder': '请输入网页 URL，例如：https://example.com',
    'docs.urlHint': '服务端会抓取该网页并解析其中的文本内容',
    'docs.manualTitle': '在线编辑 Markdown 知识',
    'docs.manualName': '标题',
    'docs.manualPlaceholder': '支持 Markdown 语法，可使用 # 标题、列表、代码块等',
    'docs.manualDraft': '存为草稿',
    'docs.manualPublish': '发布入库',
    'docs.manualEmpty': '请先输入标题和内容',
    'docs.inProgress': '正在上传…',
    'docs.uploadTitle': '上传文档确认',
    'docs.uploadFiles': '待上传文件',
    'docs.uploadFilesCount': '共 {count} 个文件',
    'docs.uploadConfig': '解析配置',
    'docs.uploadConfigHint': 'OCR 与音频转写已按文件类型自动勾选，不需要处理就取消',
    'docs.uploadConfigIntro': '勾选这次上传要做的处理，不勾选的保持知识库当前设置',
    'docs.uploadExtract': '文档摘要',
    'docs.uploadQuestion': 'AI 问题生成',
    'docs.uploadOcr': '图像处理 / OCR',
    'docs.uploadAsr': '音频处理',
    'docs.uploadTags': '文档标签',
    'docs.uploadNoTags': '这个知识库还没有标签，先在「标签」里创建吧',
    'docs.uploadTagsHint': '选中的标签会写到这次上传的新文档上',
    'docs.uploadCancel': '取消',
    'docs.uploadStart': '确认上传并解析',
    'docs.uploadTagFailed': '标签没有设置成功：{reason}',
    'docs.progressUploading': '正在上传 {current}/{total}',
    'docs.progressParsing': '正在解析 {current}/{total}',
    'docs.progressDone': '解析完成，共 {count} 个文档',
    'docs.progressFailed': '有 {count} 个文档解析失败',
    'docs.progressFileUploading': '上传中',
    'docs.progressFileUploaded': '已上传',
    'docs.progressFileFailed': '上传失败',
    'task.counted': '已处理 {processed} / {total}',
    'task.failedCount': '有 {count} 项失败',
    'task.timeout': '任务没有在等待时间内结束，进度停在最后一次读到的状态',
    'task.deleting': '批量删除文档',
    'task.reparsing': '批量重新解析文档',
    'task.moving': '移动文档到其他知识库',
    'task.copying': '复制知识库',
    'task.rebuilding': '重建索引',
    'task.done': '任务已完成',
    'task.failed': '任务失败',
    'task.notDeleted': '该文档没有删除成功',
    'task.notParsed': '该文档没有重新解析',
    'docs.status.completed': '已解析',
    'docs.status.parsing': '解析中',
    'docs.status.processing': '解析中',
    'docs.status.finalizing': '生成摘要中',
    'docs.status.cancelled': '已取消',
    'docs.status.deleting': '删除中',
    'docs.status.pending': '待处理',
    'docs.status.failed': '解析失败',
    'docs.filter.folder': '目录',
    'docs.filter.tag': '标签',
    'docs.filter.status': '状态',
    'docs.filter.all': '全部',
    'docs.filter.toggle': '筛选',
    'docs.filter.active': '已选 {count} 项',
    'docs.filter.clear': '清空筛选',
    'docs.facts': '文件属性',
    'docs.order.label': '排序方向',
    'docs.filter.root': '根目录',
    'docs.sort': '排序',
    'docs.sort.updated': '更新时间',
    'docs.sort.created': '创建时间',
    'docs.sort.name': '文件名',
    'docs.order.asc': '升序',
    'docs.order.desc': '降序',
    'docs.view.list': '列表视图',
    'docs.view.grid': '卡片视图',
    'docs.selected': '已选 {count} 项',
    'docs.bulk.reparse': '批量重新解析',
    'docs.bulk.move': '批量移动',
    'docs.bulk.moveBase': '移动到其他知识库',
    'docs.moveBaseTitle': '移动到其他知识库',
    'docs.moveBaseHint': '服务端在后台移动文档，并在目标知识库里重新解析。',
    'docs.moveBasePick': '选择目标知识库',
    'docs.moveBaseNone': '没有别的知识库可以选',
    'docs.moveBaseFailed': '移动失败：{reason}',
    'docs.bulk.tag': '批量打标签',
    'docs.bulk.delete': '批量删除',
    'docs.bulk.clear': '取消选择',
    'docs.bulk.download': '批量下载',
    'docs.downloaded': '已打包下载 {count} 个文档',
    'docs.folders.manage': '管理目录',
    'docs.folders.title': '目录管理',
    'docs.folders.from': '原目录路径',
    'docs.folders.to': '新目录路径',
    'docs.folders.empty': '当前知识库还没有目录',
    'docs.folders.hint': '移动会把整个目录及其子目录一起搬走，目标目录已存在时合并',
    'docs.folders.moved': '已移动 {count} 个目录',
    'docs.rename': '重命名',
    'docs.renameTitle': '重命名文档',
    'docs.moveTitle': '移动到目录',
    'docs.folderPath': '目录路径',
    'docs.folderHint': '留空表示知识库根目录，多级目录用 / 分隔',
    'docs.tagsTitle': '文档标签',
    'docs.tagNew': '新建标签',
    'docs.tagName': '标签名称',
    'docs.tagEmpty': '请先输入标签名称',
    'docs.tagSave': '保存标签',
    'docs.reparse': '重新解析',
    'docs.cancelParse': '取消解析',
    'docs.regenerate': '重新生成摘要',
    'docs.delete': '删除',
    'docs.deleteConfirm': '确定删除「{name}」吗？删除后不可恢复。',
    'docs.batchDeleteConfirm': '确定删除选中的 {count} 个文档吗？删除后不可恢复。',
    'docs.more': '更多操作',
    'docs.tags': '标签',
    'docs.noTags': '暂无标签',
    'docs.source': '来源',
    'docs.emptyFilter': '没有符合筛选条件的文档',
    'docs.emptyFilterHint': '换个筛选条件，或者把搜索词清空',
    'docs.done': '操作已完成',
    'chunk.tab': '分块',
    'chunk.tab.content': '内容',
    'chunk.tab.questions': '预置问题',
    'chunk.tab.history': '历史版本',
    'chunk.workspace': '分块',
    'chunk.title': '分块 #{index}',
    'chunk.content': '分块内容',
    'chunk.save': '保存',
    'chunk.saved': '已保存',
    'chunk.conflict': '这个分块刚被改过，请重新打开后再保存',
    'chunk.delete': '删除分块',
    'chunk.enabled': '参与检索',
    'chunk.disabled': '已停用',
    'chunk.revision': '版本 r{revision}',
    'chunk.firstRevision': '初版',
    'chunk.chars': '字',
    'chunk.typeFilter': '分块类型',
    'chunk.typeAll': '全部类型',
    'chunk.type.text': '正文',
    'chunk.type.parent_text': '父级正文',
    'chunk.type.image_ocr': '图片 OCR',
    'chunk.type.image_caption': '图片描述',
    'chunk.type.image_vector': '图片向量',
    'chunk.type.summary': '摘要',
    'chunk.type.entity': '实体',
    'chunk.type.relationship': '关系',
    'chunk.type.faq': '问答',
    'chunk.type.web_search': '网页搜索',
    'chunk.type.table_summary': '表格摘要',
    'chunk.type.table_column': '表格列',
    'chunk.type.wiki_page': 'Wiki 页面',
    'chunk.empty': '这个文档还没有分块',
    'chunk.emptyHint': '文档解析之后，分块会出现在这里',
    'chunk.questionsHint': '预置问题是这个分块的其它问法，会被单独索引',
    'chunk.questionsEmpty': '这个分块还没有预置问题',
    'chunk.questionsRegenerate': '生成预置问题',
    'chunk.questionsRegenerated': '已重新生成预置问题',
    'chunk.question': '预置问题',
    'chunk.questionPlaceholder': '写下一个预置问题',
    'chunk.questionAdd': '新增',
    'chunk.questionSave': '保存',
    'chunk.questionEdit': '编辑',
    'chunk.questionDelete': '删除',
    'chunk.historyEmpty': '这个分块还没有历史版本',
    'chunk.revert': '回滚到此版本',
    'chunk.reverted': '已回滚到所选版本',
    'chunk.index.processing': '索引中',
    'chunk.index.failed': '索引失败',
    'search.placeholder': '输入要检索的内容',
    'search.run': '检索',
    'search.hint': '混合检索会同时使用向量索引与关键词索引，并返回命中的原文片段',
    'search.empty': '没有检索到相关内容',
    'search.hits': '共 {count} 条命中',
    'search.hitsGrouped': '共 {hits} 条命中，来自 {documents} 个文档',
    'search.groupCount': '{count} 命中 · 最高 {score}',
    'search.score': '得分',
    'search.chunkNo': '第 {index} 段',
    'search.match.keyword': '关键词命中',
    'search.match.vector': '向量命中',
    'search.startTitle': '还没有开始检索',
    'search.startHint': '输入关键词后按回车，或点击右侧的检索按钮。检索会同时使用向量索引与关键词索引，并回到命中的原文段落。',
    'search.examples': '试试这些',
    'search.enterHint': '键检索',
    'search.exampleScope': '{name} 的适用范围',
    'search.exampleWho': '{name} 由谁负责',
    'search.exampleWhen': '{name} 何时生效',
    'search.exampleWhat': '{name} 是什么',
    'wiki.search': '搜索 Wiki 页面',
    'wiki.all': '全部',
    'wiki.index': '索引',
    'wiki.summary': '摘要',
    'wiki.entity': '实体',
    'wiki.concept': '概念',
    'wiki.pages': '页面',
    'wiki.links': '链接',
    'wiki.orphans': '孤立页面',
    'wiki.empty': '这个知识库里还没有 Wiki 页面',
    'wiki.disabled': '这个知识库没有开启 Wiki',
    'wiki.disabledHint': 'Wiki 由服务按知识库配置生成。请在知识库设置里打开 Wiki 生成，再重新解析文档。',
    'wiki.noSelection': '在左侧选择一个页面查看内容',
    'wiki.backToIndex': '返回索引',
    'wiki.edit': '编辑页面',
    'wiki.new': '新建页面',
    'wiki.save': '保存',
    'wiki.cancel': '取消',
    'wiki.delete': '删除页面',
    'wiki.deleteConfirm': '确定删除 Wiki 页面「{name}」吗？删除后不可恢复。',
    'wiki.history': '版本历史',
    'wiki.revert': '恢复此版本',
    'wiki.lint': '链接检查',
    'wiki.autoFix': '自动修复',
    'wiki.fixed': '已修复 {count} 处问题',
    'wiki.title': '标题',
    'wiki.slug': '页面标识',
    'wiki.slugHint': '只能用小写字母、数字和连字符',
    'wiki.content': '正文',
    'wiki.type': '页面类型',
    'wiki.type.index': '索引',
    'wiki.type.summary': '摘要',
    'wiki.type.entity': '实体',
    'wiki.type.concept': '概念',
    'wiki.type.synthesis': '综述',
    'wiki.type.comparison': '对比',
    'wiki.type.other': '其他',
    'wiki.filter.all': '全部',
    'wiki.filter.knowledge': '知识',
    'wiki.filterEmpty': '当前页里没有这个类型的页面',
    'wiki.searchPlaceholder': '搜索 Wiki 页面',
    'wiki.pager': '分页',
    'wiki.detail': '页面内容',
    'wiki.list': '页面列表',
    'wiki.selectHint': '在左侧选择一个页面查看内容',
    'wiki.notIndexed': '这个知识库还没有生成 Wiki 索引',
    'wiki.pageEmpty': '这个页面还没有内容',
    'wiki.updatedAt': '更新于 {time}',
    'wiki.viewInGraph': '在图谱中查看',
    'common.error': '出错了',
    'wiki.pageEmptyHint': '页面存在，但正文为空。',
    'wiki.status': '状态',
    'wiki.published': '已发布',
    'wiki.draft': '草稿',
    'wiki.archived': '已归档',
    'wiki.loading': '正在加载…',
    'wiki.health': '健康分',
    'wiki.issues': '{count} 个问题',
    'wiki.severity.error': '严重',
    'wiki.severity.warning': '警告',
    'wiki.severity.info': '提示',
    'wiki.conflict': '页面已被他人修改（当前版本 {version}），请刷新后再保存',
    'wiki.saved': '页面已保存',
    'wiki.deleted': '页面已删除',
    'wiki.reverted': '已恢复到该版本',
    'wiki.synthesis': '综述',
    'wiki.comparison': '对比',
    'graph.hint': '拖动空白处平移，滚轮缩放，拖动节点会带动邻居，点击节点打开页面',
    'graph.relayout': '重新布局',
    'graph.fitView': '适应画布',
    'graph.search': '搜索页面名称',
    'graph.notFound': '没有匹配的页面',
    'graph.backToOverview': '返回全库总览',
    'graph.disabled': '该知识库没有开启知识图谱',
    'graph.empty': '这个知识库里没有可展示的图谱数据',
    'graph.disabledHint': '图谱来自 Wiki 页面之间的链接。请先在知识库设置里打开 Wiki 生成，再重新解析文档。',
    'graph.nodes': '{count} 个节点',
    'graph.edges': '{count} 条关系',
    'graph.nodesUnit': '节点',
    'graph.edgesUnit': '关系',
    'graph.legend.index': '索引',
    'graph.legend.summary': '摘要',
    'graph.legend.entity': '实体',
    'graph.legend.concept': '概念',
    'graph.legend.synthesis': '综述',
    'graph.legend.comparison': '对比',
    'graph.fitView': '适应屏幕',
    'graph.showArrows': '显示箭头',
    'graph.hideArrows': '隐藏箭头',
    'graph.hideUnlinked': '隐藏无关联页面',
    'graph.showUnlinked': '显示无关联页面',
    'graph.canvasLabel': '知识图谱：{nodes} 个节点、{edges} 条关系。点击节点打开对应页面',
    'graph.modeOverview': '全库总览',
    'graph.modeEgo': '聚焦展开',
    'graph.expandDepth': '展开范围',
    'graph.expandHint': '先点击一个节点作为中心，再调整展开范围',
    'graph.backToOverview': '回到总览',
    'graph.scope': '展开范围',
    'graph.scope.overview': '概览',
    'graph.scope.d1': '1 层',
    'graph.scope.d2': '2 层',
    'graph.scope.all': '全部',
    'gallery.hint': '知识库中的图片资产',
    'gallery.empty': '这个知识库里还没有图片',
    'gallery.ocr': 'OCR 文本',
    'gallery.source': '来源文档',
    'gallery.loading': '正在加载图片…',
    'error.title': '出错了',
    'error.hint': '请在插件配置里检查服务地址与 API Key',
    'settings.section': '知识库设置',
    'settings.loading': '正在读取插件配置…',
    'settings.loadError': '插件配置服务尚未就绪，请刷新插件页面后重试。',
    'settings.card.connection': '连接',
    'settings.card.connectionDesc': 'CntokenWorld 知识库服务地址与凭据。凭据只写入本机配置，不会回显。',
    'settings.card.tools': '工具',
    'settings.card.toolsDesc': '按需关闭工具；名称前缀决定模型看到的工具名。',
    'settings.card.advanced': '高级',
    'settings.card.advancedDesc': '检索条数、片段长度与超时。',
    'settings.field.baseUrl': '服务地址',
    'settings.field.baseUrlHint': '服务根地址，插件会自动补全 /api/v1。必填，请填写你自己的知识库服务地址。',
    'settings.field.apiKey': 'API Key',
    'settings.field.apiKeySet': '已配置密钥。留空表示不修改，勾选右侧可清除。',
    'settings.field.apiKeyUnset': '尚未配置密钥。留空表示不修改。',
    'settings.field.apiKeySetPlaceholder': '已配置（留空不修改）',
    'settings.field.apiKeyPlaceholder': '输入 API Key',
    'settings.field.clearApiKey': '清除已保存的密钥',
    'settings.field.tenantId': '租户 ID',
    'settings.field.tenantIdHint': '可选，作为 X-Tenant-ID 发送；留空表示单租户部署。',
    'settings.field.agentId': '服务端 Agent',
    'settings.field.agentIdHint': '可选。填写后 ask 走服务端 agent 流水线，否则走普通 RAG。',
    'settings.field.toolPrefix': '工具名前缀',
    'settings.field.toolPrefixHint': '例如 cntokenworld_kb，最终工具名为 <前缀>_search。',
    'settings.field.maxResults': '检索条数',
    'settings.field.maxResultsHint': '单次检索返回的最大片段数。',
    'settings.field.maxChunkChars': '片段长度',
    'settings.field.maxChunkCharsHint': '每个片段保留的最大字符数。',
    'settings.field.requestTimeoutMs': '请求超时',
    'settings.field.requestTimeoutMsHint': '单次 REST 调用超时，单位毫秒。',
    'settings.field.chatTimeoutMs': '问答超时',
    'settings.field.chatTimeoutMsHint': '流式问答超时，单位毫秒。',
    'settings.field.resourceUrls': '资源链接',
    'settings.field.resourceUrlsHint': 'handle 保留私有句柄，public 请求公开可访问链接。',
    'settings.option.handle': 'handle（私有句柄）',
    'settings.option.public': 'public（公开链接）',
    'settings.tool.listKnowledgeBases': '列出知识库',
    'settings.tool.search': '检索片段',
    'settings.tool.readDocument': '读取原文',
    'settings.tool.ask': '带引用问答',
    'settings.save': '保存配置',
    'settings.saving': '保存中…',
    'settings.reset': '放弃改动',
    'settings.saved': '已保存，配置已生效',
    'settings.noChange': '没有需要保存的改动',
    'settings.conflict': '保存失败：配置已被其他窗口改动，请重试',
    'settings.saveFailed': '保存失败：{error}',
    'settings.err.baseUrlEmpty': '服务地址不能为空：请填写你的知识库服务地址（插件不预置默认地址）',
    'settings.err.baseUrlInvalid': '服务地址必须是以 http:// 或 https:// 开头的绝对地址',
    'settings.err.number': '{field} 必须是正整数',
    'settings.err.toolPrefix': '工具名前缀只能包含小写字母、数字和下划线，且以字母开头',
    'settings.err.noTool': '至少保留一个工具',
    'settings.footer': '保存后，从左侧边栏的「知识库」入口打开知识库面板，即可浏览文档、Wiki、图谱与画廊。',
    'settings.summary.unconfigured': '尚未配置',
    'settings.summary.noBaseUrl': '未设置服务地址',
    'settings.summary.baseCount': '{count} 个知识库',
    'scope.label': '知识库',
    'scope.all': '全部知识库',
    'scope.picker': '选择本对话使用的知识库',
    'scope.selectAll': '全选',
    'scope.selectedCount': '已选 {count} / {total}',
    'scope.off': '禁用知识库检索',
    'scope.offHint': '开启后，本次对话不会检索任何知识库',
    'scope.disabled': '已禁用检索',
    'scope.empty': '凭据可见的知识库为空',
    'scope.loading': '正在读取知识库…',
    'scope.failed': '知识库列表读取失败',
    'scope.selected': '已选 {count} 个',
    'scope.hint': '勾选本次对话可以检索的知识库',
    'scope.reset': '恢复默认',
    'scope.retry': '重试',
    'scope.onlyOne': '当前凭据只可见一个知识库：{name}',
    'meeting.label': '会议录音',
    'meeting.hint': '会议录音：录音后文字实时转写，可存入知识库',
    'meeting.live': '正在录音',
    'meeting.done': '会议记录',
    'meeting.placeholder': '开始说话，文字会实时出现在这里',
    'meeting.stop': '停止录音',
    'meeting.start': '开始录音',
    'meeting.report': '生成报告',
    'meeting.reporting': '正在生成报告…',
    'meeting.reportTitle': '会议报告',
    'meeting.reportType': '报告类型',
    'meeting.reportTypeMeeting': '本次会议',
    'meeting.reportTypeWeekly': '本周汇总',
    'meeting.reportTypeMonthly': '本月汇总',
    'meeting.reportTypeTemplate': '我的模板',
    'meeting.templateNone': '还没有自己的模板',
    'meeting.templateEmpty': '还没有自己的报告模板。写一段提示词，报告就会按它来写。',
    'meeting.templateEmptyReport': '点「生成报告」，按你选的模板写这份报告',
    'meeting.templateName': '模板名称',
    'meeting.templatePrompt': '提示词',
    'meeting.templatePromptHint': '例如：把这次讨论整理成客户拜访纪要，只保留需求、报价和下一步。',
    'meeting.templateNew': '新模板',
    'meeting.templateAdd': '新建模板',
    'meeting.templateUse': '用它生成',
    'meeting.templateUsing': '使用中',
    'meeting.templateDelete': '删除模板',
    'meeting.templateBuiltin': '内置报告',
    'meeting.templateBuiltinHint': '留空则用内置提示词，写上自己的提示词就按你的来',
    'meeting.templateBuiltinPromptHint': '留空使用内置提示词',
    'meeting.templateOwn': '我的模板',
    'meeting.templateOwnHint': '自己写的提示词，会作为一个独立的报告类型出现',
    'meeting.templateReset': '还原',
    'meeting.templatePick': '模板',
    'meeting.templateBuiltinTag': '内置',
    'meeting.templateBuiltinLabel': '内置提示词',
    'meeting.templateOverrideOn': '这份报告将按你写的提示词来写。',
    'meeting.templateOverrideOff': '留空即用内置提示词；写上自己的提示词就按你的来。',
    'meeting.templateOwnNote': '自己的模板会作为一种独立的报告类型出现在报告类型下拉里。',
    'meeting.reportEmptyOwn': '点「生成报告」，报告按你写的提示词来写',
    'meeting.transcript': '录音原文',
    'meeting.tabTranscript': '录音原文',
    'meeting.tabReport': '会议报告',
    'meeting.tabTemplates': '报告模板',
    'meeting.resume': '继续录制',
    'meeting.rerecord': '重新录制',
    'meeting.reportEmpty': '录音结束后点「生成报告」，报告会显示在这里',
    'meeting.weekEmpty': '点「生成报告」，把本周的全部录音汇总成一份报告',
    'meeting.monthEmpty': '点「生成报告」，把本月的全部录音汇总成一份报告',
    'meeting.copy': '复制',
    'meeting.copyHint': '复制会议报告（未生成报告时复制录音原文）',
    'meeting.save': '存入知识库',
    'meeting.close': '关闭',
    'meeting.back': '返回',
    'meeting.noSession': '录音会话已结束，无法生成报告',
    'meeting.hostGone': '录音服务已重启或会话已失效，录音已中断',
    'meeting.kbLabel': '知识库：',
    'meeting.title': '会议标题',
    'meeting.empty': '还没有可保存的文字',
    'meeting.noBase': '请先选择知识库',
    'meeting.noBases': '没有可选知识库',
    'meeting.saved': '已保存到知识库',
    'meeting.copied': '已复制到剪贴板',
    'meeting.step.host': '正在连接识别服务…',
    'meeting.step.mic': '正在打开麦克风…',
    'meeting.selftest': '自检',
    'meeting.selftest.running': '正在自检…',
    'meeting.selftest.host': '识别服务',
    'meeting.selftest.mic': '麦克风',
    'meeting.selftest.audio': '音频引擎',
    'meeting.selftest.capture': '采集接口',
    'meeting.selftest.on': '已开启',
    'meeting.selftest.off': '未开启',
    'meeting.selftest.ok': '正常',
    'meeting.selftest.bad': '失败',
    'meeting.selftest.available': '可用',
    'meeting.selftest.missing': '不可用',
    'meeting.versionPersonal': '个人录音',
    'meeting.versionMeeting': '会议录音',
    'meeting.versionSwitch': '录音版本',
    'meeting.versionPersonalHint': '个人录音：边说边出字，调用实时识别服务',
    'meeting.versionMeetingHint': '会议录音：录音结束后统一转写，并区分说话人',
    'meeting.versionPersonalUnavailable': '语音识别服务未启用，请先在插件设置里开启',
    'meeting.meetingHint': '会议录音：边说边出实时字幕，录音结束后统一转写并区分说话人',
    'meeting.transcribing': '正在转写，请稍候…',
    'meeting.speakers': '说话人',
    'meeting.speaker': '说话人 {n}',
    'meeting.speakerEmpty': '说话人信息不可用',
    'meeting.versionUnavailable': '会议识别服务未启用，请先在插件设置里开启',
    'settings.card.asr': '语音识别',
    'settings.card.asrDesc': '会议录音的实时转写服务地址与凭据。凭据只写入本机配置，不会回显。',
    'settings.field.asrEnabled': '启用语音识别',
    'settings.field.asrEnabledHint': '关闭后，编辑器下方的麦克风按钮不可用。',
    'settings.field.asrUrl': '识别服务地址',
    'settings.field.asrUrlHint': 'FunASR 在线服务的 WebSocket 地址，例如 wss://asr.example.com/ws。插件会把 http:// 改写为 ws://、https:// 改写为 wss://。',
    'settings.field.asrToken': '访问令牌',
    'settings.field.asrTokenSet': '已配置令牌。留空表示不修改，勾选右侧可清除。',
    'settings.field.asrTokenUnset': '尚未配置令牌。留空表示不修改。',
    'settings.field.asrTokenPlaceholder': '输入访问令牌',
    'settings.field.asrTokenSetPlaceholder': '已配置（留空不修改）',
    'settings.field.clearAsrToken': '清除已保存的令牌',
    'settings.field.asrMode': '识别模式',
    'settings.field.asrModeHint': '2pass 边说边出字并在句尾纠错；online 只出实时字；offline 整段转写。',
    'settings.field.asrHotwords': '热词',
    'settings.field.asrHotwordsHint': '每行一个热词，可跟权重，例如「通义千问 20」。',
    'settings.field.asrLanguage': '识别语种',
    'settings.field.asrLanguageHint': '按服务支持的语种填写，例如 zh 或 en。',
    'settings.option.asrMode2pass': '2pass（实时 + 纠错）',
    'settings.option.asrModeOnline': 'online（仅实时）',
    'settings.option.asrModeOffline': 'offline（整段）',
    'settings.err.asrUrlInvalid': '识别服务地址必须是以 ws://、wss://、http:// 或 https:// 开头的绝对地址（http 会自动按 ws 处理）',
    'settings.asrSelftest': '自检识别服务',
    'settings.asrTesting': '正在自检…',
    'settings.asrHost': '识别服务',
    'settings.asrOn': '已开启',
    'settings.asrOff': '未开启',
    'settings.asrAddress': '地址',
    'settings.asrAddressProblem': '地址问题',
    'settings.asrConnection': '连接',
    'settings.asrOk': '正常',
    'settings.asrBad': '失败',
    'settings.asrMic': '麦克风',
    'settings.asrAudio': '音频引擎',
    'settings.asrCapture': '采集接口',
    'settings.asrAvailable': '可用',
    'settings.asrMissing': '不可用',
    'settings.card.asrMeeting': '会议识别（说话人分离）',
    'settings.card.asrMeetingDesc': '会议录音的说话人分离服务地址与凭据。录音结束后统一转写，按说话人区分发言。凭据只写入本机配置，不会回显。',
    'settings.field.asrMeetingEnabled': '启用会议识别',
    'settings.field.asrMeetingEnabledHint': '关闭后，录音版本里不能选择「会议录音」。',
    'settings.field.asrMeetingUrl': '会议识别服务地址',
    'settings.field.asrMeetingUrlHint': '说话人分离服务的 WebSocket 地址，例如 wss://asr.example.com/meeting。插件会把 http:// 改写为 ws://、https:// 改写为 wss://。',
    'settings.field.asrMeetingToken': '会议识别访问令牌',
    'settings.field.asrMeetingTokenSet': '已配置令牌。留空表示不修改，勾选右侧可清除。',
    'settings.field.asrMeetingTokenUnset': '尚未配置令牌。留空表示不修改。',
    'settings.field.asrMeetingTokenPlaceholder': '输入访问令牌',
    'settings.field.asrMeetingTokenSetPlaceholder': '已配置（留空不修改）',
    'settings.field.clearAsrMeetingToken': '清除已保存的令牌',
    'settings.field.asrMeetingHotwords': '热词',
    'settings.field.asrMeetingHotwordsHint': '每行一个热词，可跟权重，例如「通义千问 20」。',
    'settings.field.asrMeetingLanguage': '识别语种',
    'settings.field.asrMeetingLanguageHint': '按服务支持的语种填写，例如 zh 或 en。',
    'settings.err.asrMeetingUrlInvalid': '会议识别服务地址必须是以 ws://、wss://、http:// 或 https:// 开头的绝对地址（http 会自动按 ws 处理）',
    'settings.err.asrMeetingUrlEmpty': '启用会议识别时必须填写会议识别服务地址',
    'settings.asrMeetingSelftest': '自检会议识别',
    'settings.asrMeetingTesting': '正在自检…',
    'settings.asrMeetingHost': '会议识别服务',
    'settings.asrMeetingOn': '已开启',
    'settings.asrMeetingOff': '未开启',
    'settings.asrMeetingAddress': '地址',
    'settings.asrMeetingAddressProblem': '地址问题',
    'settings.asrMeetingConnection': '连接',
  },
  en: {
    'panel.label': 'Knowledge base',
    'tab.docs': 'Documents',
    'tab.wiki': 'Wiki',
    'tab.graph': 'Graph',
    'tab.gallery': 'Gallery',
    'tab.search': 'Retrieval',
    'tab.faq': 'Q&A',
    'tab.faqSearch': 'Q&A search',
    'header.base': 'Knowledge base',
    'header.search': 'Search file names',
    'header.searchBases': 'Search knowledge bases',
    'header.refresh': 'Refresh',
    'header.settings': 'Plugin settings',
    'kb.back': 'Knowledge bases',
    'kb.empty': 'No knowledge base is visible yet',
    'kb.emptyHint': 'Create one with the button in the top right, or ask an admin to share one with you',
    'kb.noDescription': 'No description',
    'kb.documents': '{count} documents',
    'kb.quota': 'Storage',
    'kb.quotaUnavailable': 'Quota unavailable',
    'kb.overview.bases': 'Knowledge bases',
    'kb.overview.basesHint': 'visible to this credential',
    'kb.overview.documents': 'Documents',
    'kb.overview.documentsHint': 'across every base',
    'kb.overview.unready': 'Not ready',
    'kb.overview.unreadyHint': 'no embedding model, parsing blocked',
    'kb.overview.ready': 'Ready',
    'kb.overview.readyHint': 'searchable',
    'kb.repair': 'Repair',
    'kb.open': 'Open',
    'kb.cap.wiki': 'Wiki',
    'kb.cap.graph': 'Graph',
    'kb.cap.vector': 'Vector search',
    'kb.cap.keyword': 'Keyword search',
    'kb.cap.faq': 'Q&A',
    'kb.new': 'New knowledge base',
    'kb.newTitle': 'New knowledge base',
    'kb.editTitle': 'Manage knowledge base',
    'kb.name': 'Name',
    'kb.namePlaceholder': 'e.g. Product manuals, customer FAQ, company policies',
    'kb.description': 'Description',
    'kb.descriptionPlaceholder': 'What does this knowledge base hold? (optional, helps you find it later)',
    'kb.emptyName': 'Enter a name first',
    'kb.created': 'Knowledge base created',
    'kb.updated': 'Knowledge base updated',
    'kb.duplicate': 'Copy the settings',
    'kb.duplicateHint': 'Create an empty knowledge base that inherits the current settings (models, indexing switches), without documents',
    'kb.duplicated': 'A new knowledge base with the same settings was created',
    'kb.copyContent': 'Copy the content',
    'kb.rebuildHint': 'Re-parse documents and rebuild the index; use after uploading new documents or changing settings',
    'kb.copyContentHint': 'Copies the documents into a new knowledge base; the service does it in the background',
    'kb.copyDone': 'The content was copied into a new knowledge base',
    'kb.copyNoTask': 'The service sent no task, so the progress cannot be followed',
    'kb.rebuild': 'Rebuild the index',
    'kb.rebuildDone': 'The rebuild task was submitted',
    'kb.profile': 'Generate the profile',
    'kb.profileHint': 'Regenerate the one-line profile shown on the library card',
    'kb.profileDone': 'The profile was generated',
    'kb.delete': 'Delete the knowledge base',
    'kb.deleteHint': 'Delete this knowledge base and all its documents; this cannot be undone',
    'kb.deleteConfirm': 'Delete the knowledge base "{name}"? Its documents are deleted as well and this cannot be undone.',
    'kb.deleted': 'Knowledge base deleted',
    'kb.manage': 'Manage the knowledge base',
    'kb.embeddingModel': 'Embedding model',
    'kb.embeddingModelHint': 'A knowledge base without an embedding model cannot parse its documents',
    'kb.summaryModel': 'Summary model',
    'kb.summaryModelHint': 'Generates document summaries; pick "Not used" to skip — the default is fine for most cases',
    'kb.noEmbeddingModel': '(no embedding model available)',
    'kb.noSummaryModel': 'Not used',
    'kb.embeddingRequired': 'Pick an embedding model first',
    'kb.modelsUnavailable': 'The model list cannot be read; check the service address and the key',
    'kb.modelMissing': 'This knowledge base has no embedding model, so its documents fail to parse. Pick a model and save it; the failed documents are indexed again.',
    'kb.modelMissingShort': 'No embedding model: the documents cannot be parsed',
    'kb.modelsRepaired': 'The models changed; the index is being rebuilt',
    'kb.modelRepair': 'Add the model and rebuild the index',
    'kbSettings.title': 'Knowledge base settings',
    'kbSettings.subtitle': 'How {name} is parsed, indexed and stored',
    'kbSettings.group.models': 'Models',
    'kbSettings.group.modelsDesc': 'The model each pipeline uses',
    'kbSettings.group.indexing': 'Indexing and pipelines',
    'kbSettings.group.indexingDesc': 'Which pipelines are on',
    'kbSettings.field.vectorEnabled': 'Vector search',
    'kbSettings.field.vectorEnabledHint': 'Recall by meaning',
    'kbSettings.field.keywordEnabled': 'Keyword search',
    'kbSettings.field.keywordEnabledHint': 'Recall by the words themselves',
    'kbSettings.field.wikiEnabled': 'Wiki pages',
    'kbSettings.field.wikiEnabledHint': 'Write wiki pages while a document is ingested',
    'kbSettings.field.graphEnabled': 'Knowledge graph',
    'kbSettings.field.graphEnabledHint': 'Extract entities and relations',
    'kbSettings.field.autoGenerate': 'Generate wiki pages',
    'kbSettings.field.autoGenerateHint': 'The pages can still be edited by hand',
    'kbSettings.field.extractionGranularity': 'Extraction granularity',
    'kbSettings.field.extractionGranularityHint': 'How much detail a wiki page keeps',
    'kbSettings.field.wikiSynthesisModelId': 'Wiki synthesis model',
    'kbSettings.field.wikiSynthesisModelIdHint': 'The model that writes the wiki pages',
    'kbSettings.field.questionModelId': 'Question model',
    'kbSettings.field.questionModelIdHint': 'Write the preset questions of a chunk',
    'kbSettings.field.autoTagModelId': 'Auto-tagging model',
    'kbSettings.field.autoTagModelIdHint': 'Attach existing tags on its own',
    'kbSettings.field.profileModelId': 'Profile model',
    'kbSettings.field.profileModelIdHint': 'Write the profile of the knowledge base',
    'kbSettings.field.embeddingModelId': 'Embedding model',
    'kbSettings.field.embeddingModelIdHint': 'Without one the documents cannot be parsed',
    'kbSettings.field.summaryModelId': 'Summary model',
    'kbSettings.field.summaryModelIdHint': 'Writes the document summaries and the profile',
    'kbSettings.value.granularity.focused': 'Focused',
    'kbSettings.value.granularity.standard': 'Standard',
    'kbSettings.value.granularity.exhaustive': 'Exhaustive',
    'kbSettings.model.none': 'Not used',
    'kbSettings.model.inherit': 'The summary model',
    'kbSettings.type.document': 'Document',
    'kbSettings.type.faq': 'Questions and answers',
    'kbSettings.type.wiki': 'Wiki',
    'kbSettings.entry': 'Settings',
    'kbSettings.save': 'Save the settings',
    'kbSettings.saving': 'Saving…',
    'kbSettings.saved': 'The settings were saved',
    'kbSettings.noChange': 'There is nothing to save',
    'kbSettings.reset': 'Discard the changes',
    'kbSettings.loadError': 'The settings could not be read',
    'kbSettings.saveFailed': 'Saving failed: {reason}',
    'kbSettings.changed': '{count} change(s)',
    'kbSettings.modelsUnavailable': 'The model list cannot be read; check the service address and the key',
    'kb.type': 'Knowledge base type',
    'kb.type.document': 'Document',
    'kb.type.documentHint': 'Holds files, parsed and retrieved as documents',
    'kb.type.faq': 'Q&A',
    'kb.type.faqHint': 'Holds question and answer entries, read and written as entries',
    'kb.indexing.title': 'Indexing strategy',
    'kb.indexing.hint': 'Pick any combination; adjust later in the knowledge base settings',
    'kb.indexing.rag': 'RAG retrieval',
    'kb.indexing.ragHint': 'Chunk, embed and keyword-index the documents for hybrid retrieval',
    'kb.indexing.wiki': 'Wiki knowledge base',
    'kb.indexing.wikiHint': 'Generate interlinked wiki pages automatically, building a structured knowledge system',
    'kb.faqIndexMode': 'Indexed text',
    'kb.faqIndexMode.question_answer': 'Question and answer',
    'kb.faqIndexMode.question_only': 'Question only',
    'kb.faqQuestionIndexMode': 'Question indexing',
    'kb.faqQuestionIndexMode.combined': 'Together',
    'kb.faqQuestionIndexMode.separate': 'Separately',
    'kb.faqType': 'Q&A knowledge base',
    'kb.modelMissingFaq': 'This knowledge base has no embedding model, so the Q&A search cannot run. Pick a model and save.',
    'faq.searchPlaceholder': 'Search the entries',
    'faq.newEntry': 'New entry',
    'faq.editTitle': 'Edit the entry',
    'faq.edit': 'Edit',
    'faq.save': 'Save',
    'faq.saved': 'Entry saved',
    'faq.deleted': '{count} entries deleted',
    'faq.delete': 'Delete',
    'faq.deleteTitle': 'Delete the entry',
    'faq.deleteConfirm': 'Delete "{name}"? It cannot be undone.',
    'faq.question': 'The question',
    'faq.questionPlaceholder': 'How a user would ask it',
    'faq.answers': 'Answers',
    'faq.answerPlaceholder': 'How the assistant answers',
    'faq.addAnswer': 'Add an answer',
    'faq.similarQuestions': 'Similar questions',
    'faq.similarQuestionsHint': 'These phrasings reach this entry too',
    'faq.similarPlaceholder': 'Another phrasing',
    'faq.addSimilar': 'Add a phrasing',
    'faq.removeSimilar': 'Remove this phrasing',
    'faq.similarAdded': 'The phrasing was added',
    'faq.similarRemoved': 'The phrasing was removed',
    'faq.negativeQuestions': 'Questions that must not match',
    'faq.negativeQuestionsHint': 'These phrasings never reach this entry',
    'faq.negativePlaceholder': 'A phrasing that must not match',
    'faq.addNegative': 'Add a negative',
    'faq.removeLine': 'Remove this line',
    'faq.answerStrategy': 'Answer strategy',
    'faq.answerStrategy.all': 'All the answers',
    'faq.answerStrategy.random': 'One at random',
    'faq.answerStrategyHint': 'An entry may carry several answers; the strategy says how many come back',
    'faq.tag': 'Tag',
    'faq.noTag': 'Untagged',
    'faq.enabled': 'Serve this entry',
    'faq.enabledShort': 'Enabled',
    'faq.enabledHint': 'A disabled entry is not retrieved',
    'faq.disabled': 'Disabled',
    'faq.recommended': 'Recommended',
    'faq.recommendedHint': 'A recommended entry comes back first',
    'faq.updatedAt': 'Updated {time}',
    'faq.noAnswers': 'No answer yet',
    'faq.noSimilar': 'No similar question yet',
    'faq.noNegative': 'No negative question yet',
    'faq.empty': 'This knowledge base has no entries yet',
    'faq.emptyHint': 'Write one with "New entry", or import a file',
    'faq.emptyFiltered': 'No entry matches the filters',
    'faq.emptyFilteredHint': 'Try another filter, or clear the search box',
    'faq.loadFailed': 'The entries could not be read',
    'faq.filterKeyword': 'Search: {keyword}',
    'faq.filterTagValue': 'Tag: {name}',
    'faq.noSelection': 'Pick an entry on the left',
    'faq.noSelectionHint': 'Click any row to see its answers, similar questions and negatives here',
    'faq.answerCount': '{count} answers',
    'faq.similarCount': '{count} similar',
    'faq.selected': '{count} selected',
    'faq.bulkEnable': 'Enable',
    'faq.bulkDisable': 'Disable',
    'faq.bulkRecommend': 'Recommend',
    'faq.bulkUnrecommend': 'Unrecommend',
    'faq.bulkTag': 'Tag',
    'faq.bulkNoTag': 'No tag',
    'faq.bulkDelete': 'Delete',
    'faq.bulkMore': 'Bulk actions',
    'faq.bulkTagTitle': 'Tag the entries',
    'faq.bulkTagHint': 'The tag of the {count} selected entries becomes the one below.',
    'faq.bulkTagHintShort': '"No tag" moves those entries back to the untagged group.',
    'faq.bulkTagChoose': 'Pick a tag',
    'faq.bulkApply': 'Apply',
    'faq.deleteConfirmBulk': 'Delete the {count} selected entries? It cannot be undone.',
    'faq.bulkDone': '{count} entries updated',
    'faq.filterStatus': 'State',
    'faq.filterTag': 'Tag',
    'faq.filterHint': 'State and tag decide which entries appear; the order only arranges them.',
    'faq.import': 'Import',
    'faq.export': 'Export',
    'faq.exported': 'The entries were exported',
    'faq.importTitle': 'Import the entries',
    'faq.importStart': 'Start the import',
    'faq.importPick': 'Choose a file',
    'faq.importChange': 'Another file',
    'faq.importMode': 'How to import',
    'faq.importMode.append': 'Append',
    'faq.importMode.appendHint': 'Keep what is there and add the entries of the file',
    'faq.importMode.replace': 'Replace',
    'faq.importMode.replaceHint': 'Replace the entries that are there with the entries of the file',
    'faq.importFormats': 'The JSON file the export writes, and a CSV with the service headings: several values inside one cell are joined by ##.',
    'faq.importProgress': '{processed} of {total} done',
    'faq.importSuccess': '{count} imported',
    'faq.importFailed': '{count} failed',
    'faq.importFailedUnknown': 'No reason was given',
    'faq.importStatus.pending': 'Queued',
    'faq.importStatus.processing': 'Importing',
    'faq.importStatus.completed': 'Done',
    'faq.importStatus.failed': 'Failed',
    'faq.searchHint': 'The Q&A search uses the knowledge base\'s own endpoints: a higher vector threshold asks for a closer answer, the match count says how many answers come back.',
    'faq.threshold': 'Vector threshold',
    'faq.thresholdHint': '0 to 1; higher is stricter',
    'faq.matchCount': 'Match count',
    'faq.matchCountHint': 'At most {count} entries',
    'faq.matchCountResult': '{count} hits',
    'faq.matchedQuestion': 'Matched: {question}',
    'common.loading': 'Loading…',
    'common.cancel': 'Cancel',
    'conn.title': 'Cannot reach the knowledge base service',
    'conn.hint': 'The service did not answer. The address may be wrong, the service may be down, or the network may be blocking it.',
    'conn.configure': 'Configure',
    'conn.dialogTitle': 'Connection settings',
    'conn.saveAndRetry': 'Save and retry',
    'conn.saveFailed': 'Saving failed; the configuration may have changed in another window. Try again.',
    'conn.clearKey': 'Clear the stored API key',
    'common.retry': 'Retry',
    'common.empty': 'Nothing here yet',
    'common.close': 'Close',
    'common.total': '{count} items',
    'common.prev': 'Previous',
    'common.previous': 'Previous page',
    'common.next': 'Next',
    'common.download': 'Download the original file',
    'common.copy': 'Copy link',
    'common.copied': 'Copied',
    'common.unknown': 'Unknown',
    'common.confirm': 'Confirm',
    'docs.hint': 'Click a file to preview it',
    'docs.summary': 'Summary',
    'docs.preview': 'File preview',
    'docs.noNativePreview': 'The browser cannot render this format; switch to "Parsed content" to see what the service extracted',
    'docs.zoomIn': 'Zoom in',
    'docs.zoomOut': 'Zoom out',
    'docs.zoomFit': 'Fit width',
    'docs.info': 'File info',
    'docs.size': 'Size',
    'docs.type': 'Type',
    'docs.status': 'Parse status',
    'docs.updated': 'Updated',
    'docs.created': 'Created',
    'docs.folder': 'Folder',
    'docs.segments': '{count} chunks',
    'docs.empty': 'This knowledge base has no files yet',
    'docs.emptyHint': 'Use “Add document” to upload files, import a web page or write one in place',
    'docs.noSelection': 'Pick a file on the left to see its details',
    'docs.noSelectionHint': 'Click any row in the list to see its preview, summary and segments here',
    'docs.add': 'Add document',
    'docs.addFile': 'Upload a file',
    'docs.addFolder': 'Upload a folder',
    'docs.addUrl': 'Import a web page',
    'docs.addManual': 'Write online',
    'docs.uploading': 'Uploading {current}/{total}: {name}',
    'docs.uploaded': '{count} file(s) uploaded',
    'docs.uploadFailed': 'Upload failed: {name} — {reason}',
    'docs.failedNotice': '{count} document(s) failed to parse',
    'docs.failedRetry': 'Parse again',
    'docs.tooLarge': 'The file is larger than 50 MB and cannot be uploaded',
    'docs.urlTitle': 'Import a web page',
    'docs.urlLabel': 'Page address',
    'docs.urlPlaceholder': 'Enter the page URL, for example https://example.com',
    'docs.urlHint': 'The service fetches the page and parses its text',
    'docs.manualTitle': 'Write a Markdown document',
    'docs.manualName': 'Title',
    'docs.manualPlaceholder': 'Markdown is supported: # headings, lists, code blocks',
    'docs.manualDraft': 'Save as draft',
    'docs.manualPublish': 'Publish',
    'docs.manualEmpty': 'Enter a title and some content first',
    'docs.inProgress': 'Uploading…',
    'docs.uploadTitle': 'Confirm the upload',
    'docs.uploadFiles': 'Files to upload',
    'docs.uploadFilesCount': '{count} file(s)',
    'docs.uploadConfig': 'Parsing settings',
    'docs.uploadConfigHint': 'OCR and audio transcription are ticked by file type; untick what this upload should not process',
    'docs.uploadConfigIntro': 'Tick what this upload should process; what you leave unticked keeps the knowledge base settings',
    'docs.uploadExtract': 'Document summary',
    'docs.uploadQuestion': 'AI question generation',
    'docs.uploadOcr': 'Image processing / OCR',
    'docs.uploadAsr': 'Audio processing',
    'docs.uploadTags': 'Document tags',
    'docs.uploadNoTags': 'This knowledge base has no tags yet, create one under “Tags” first',
    'docs.uploadTagsHint': 'The tags you pick are written to the documents of this upload',
    'docs.uploadCancel': 'Cancel',
    'docs.uploadStart': 'Upload and parse',
    'docs.uploadTagFailed': 'The tags could not be applied: {reason}',
    'docs.progressUploading': 'Uploading {current}/{total}',
    'docs.progressParsing': 'Parsing {current}/{total}',
    'docs.progressDone': 'Parsing finished, {count} document(s)',
    'docs.progressFailed': '{count} document(s) failed to parse',
    'docs.progressFileUploading': 'Uploading',
    'docs.progressFileUploaded': 'Uploaded',
    'docs.progressFileFailed': 'Upload failed',
    'task.counted': '{processed} of {total} handled',
    'task.failedCount': '{count} failed',
    'task.timeout': 'The task did not end in time; the progress stops at the last reading',
    'task.deleting': 'Deleting documents',
    'task.reparsing': 'Parsing documents again',
    'task.moving': 'Moving documents to another knowledge base',
    'task.copying': 'Copying the knowledge base',
    'task.rebuilding': 'Rebuilding the index',
    'task.done': 'The task is finished',
    'task.failed': 'The task failed',
    'task.notDeleted': 'this document was not deleted',
    'task.notParsed': 'this document was not parsed again',
    'docs.status.completed': 'Parsed',
    'docs.status.parsing': 'Parsing',
    'docs.status.processing': 'Parsing',
    'docs.status.finalizing': 'Summarising',
    'docs.status.cancelled': 'Cancelled',
    'docs.status.deleting': 'Deleting',
    'docs.status.pending': 'Pending',
    'docs.status.failed': 'Failed',
    'docs.filter.folder': 'Folder',
    'docs.filter.tag': 'Tag',
    'docs.filter.status': 'Status',
    'docs.filter.all': 'All',
    'docs.filter.toggle': 'Filter',
    'docs.filter.active': '{count} active',
    'docs.filter.clear': 'Clear filters',
    'docs.facts': 'File facts',
    'docs.order.label': 'Sort direction',
    'docs.filter.root': 'Root folder',
    'docs.sort': 'Sort',
    'docs.sort.updated': 'Updated',
    'docs.sort.created': 'Created',
    'docs.sort.name': 'File name',
    'docs.order.asc': 'Ascending',
    'docs.order.desc': 'Descending',
    'docs.view.list': 'List view',
    'docs.view.grid': 'Card view',
    'docs.selected': '{count} selected',
    'docs.bulk.reparse': 'Reparse',
    'docs.bulk.move': 'Move',
    'docs.bulk.moveBase': 'Move to another base',
    'docs.moveBaseTitle': 'Move to another knowledge base',
    'docs.moveBaseHint': 'The service moves the documents in the background and parses them again in the target knowledge base.',
    'docs.moveBasePick': 'Pick the target knowledge base',
    'docs.moveBaseNone': 'There is no other knowledge base to move them to',
    'docs.moveBaseFailed': 'The move failed: {reason}',
    'docs.bulk.tag': 'Tag',
    'docs.bulk.delete': 'Delete',
    'docs.bulk.clear': 'Clear the selection',
    'docs.bulk.download': 'Download',
    'docs.downloaded': 'Packed {count} documents for download',
    'docs.folders.manage': 'Manage the folders',
    'docs.folders.title': 'Folder management',
    'docs.folders.from': 'Current folder path',
    'docs.folders.to': 'New folder path',
    'docs.folders.empty': 'This knowledge base has no folders yet',
    'docs.folders.hint': 'A move takes the whole subtree with it and merges into a target that already exists',
    'docs.folders.moved': 'Moved {count} folders',
    'docs.rename': 'Rename',
    'docs.renameTitle': 'Rename the document',
    'docs.moveTitle': 'Move to a folder',
    'docs.folderPath': 'Folder path',
    'docs.folderHint': 'Leave it empty for the root of the knowledge base; use / for sub folders',
    'docs.tagsTitle': 'Document tags',
    'docs.tagNew': 'New tag',
    'docs.tagName': 'Tag name',
    'docs.tagEmpty': 'Enter a tag name first',
    'docs.tagSave': 'Save the tags',
    'docs.reparse': 'Parse again',
    'docs.cancelParse': 'Cancel the parse',
    'docs.regenerate': 'Write the summary again',
    'docs.delete': 'Delete',
    'docs.deleteConfirm': 'Delete "{name}"? It cannot be undone.',
    'docs.batchDeleteConfirm': 'Delete the {count} selected document(s)? It cannot be undone.',
    'docs.more': 'More actions',
    'docs.tags': 'Tags',
    'docs.noTags': 'No tags yet',
    'docs.source': 'Source',
    'docs.emptyFilter': 'No document matches the filters',
    'docs.emptyFilterHint': 'Try another filter, or clear the search box',
    'docs.done': 'Done',
    'chunk.tab': 'Chunks',
    'chunk.tab.content': 'Content',
    'chunk.tab.questions': 'Preset questions',
    'chunk.tab.history': 'History',
    'chunk.workspace': 'Chunk',
    'chunk.title': 'Chunk #{index}',
    'chunk.content': 'Chunk content',
    'chunk.save': 'Save',
    'chunk.saved': 'Saved',
    'chunk.conflict': 'This chunk was changed just now; open it again before saving',
    'chunk.delete': 'Delete chunk',
    'chunk.enabled': 'Included in retrieval',
    'chunk.disabled': 'Disabled',
    'chunk.revision': 'Revision r{revision}',
    'chunk.firstRevision': '1st',
    'chunk.chars': 'chars',
    'chunk.typeFilter': 'Chunk type',
    'chunk.typeAll': 'All types',
    'chunk.type.text': 'Text',
    'chunk.type.parent_text': 'Parent text',
    'chunk.type.image_ocr': 'Image OCR',
    'chunk.type.image_caption': 'Image caption',
    'chunk.type.image_vector': 'Image vector',
    'chunk.type.summary': 'Summary',
    'chunk.type.entity': 'Entity',
    'chunk.type.relationship': 'Relationship',
    'chunk.type.faq': 'Q&A',
    'chunk.type.web_search': 'Web search',
    'chunk.type.table_summary': 'Table summary',
    'chunk.type.table_column': 'Table column',
    'chunk.type.wiki_page': 'Wiki page',
    'chunk.empty': 'This document has no chunks yet',
    'chunk.emptyHint': 'The chunks show up here once the document has been parsed',
    'chunk.questionsHint': 'A preset question is another way of asking for this chunk; it is indexed on its own',
    'chunk.questionsEmpty': 'This chunk has no preset questions yet',
    'chunk.questionsRegenerate': 'Generate questions',
    'chunk.questionsRegenerated': 'Preset questions regenerated',
    'chunk.question': 'Preset question',
    'chunk.questionPlaceholder': 'Write a preset question',
    'chunk.questionAdd': 'Add',
    'chunk.questionSave': 'Save',
    'chunk.questionEdit': 'Edit',
    'chunk.questionDelete': 'Delete',
    'chunk.historyEmpty': 'This chunk has no earlier revisions yet',
    'chunk.revert': 'Restore this version',
    'chunk.reverted': 'The chosen version was restored',
    'chunk.index.processing': 'Indexing',
    'chunk.index.failed': 'Index failed',
    'search.placeholder': 'Type what to look for',
    'search.run': 'Search',
    'search.hint': 'The hybrid search uses the vector and the keyword index and returns the matched passages',
    'search.empty': 'Nothing was found',
    'search.hits': '{count} hits',
    'search.hitsGrouped': '{hits} hits from {documents} documents',
    'search.groupCount': '{count} hits · best {score}',
    'search.score': 'Score',
    'search.chunkNo': 'Chunk {index}',
    'search.match.keyword': 'Keyword hit',
    'search.match.vector': 'Vector hit',
    'search.startTitle': 'No search yet',
    'search.startHint': 'Type a query and press Enter, or press the Search button. The search uses the vector and the keyword index at once, and returns the passages that matched.',
    'search.examples': 'Try these',
    'search.enterHint': 'to search',
    'search.exampleScope': 'When {name} applies',
    'search.exampleWho': 'Who is responsible for {name}',
    'search.exampleWhen': 'When {name} took effect',
    'search.exampleWhat': 'What {name} is',
    'wiki.search': 'Search wiki pages',
    'wiki.all': 'All',
    'wiki.index': 'Index',
    'wiki.summary': 'Summary',
    'wiki.entity': 'Entity',
    'wiki.concept': 'Concept',
    'wiki.pages': 'Pages',
    'wiki.links': 'Links',
    'wiki.orphans': 'Orphan pages',
    'wiki.empty': 'This knowledge base has no wiki pages yet',
    'wiki.disabled': 'Wiki is off for this knowledge base',
    'wiki.disabledHint': 'The service builds wiki pages per knowledge base. Turn wiki generation on in the knowledge base settings, then parse the documents again.',
    'wiki.noSelection': 'Pick a page on the left to read it',
    'wiki.backToIndex': 'Back to the index',
    'wiki.edit': 'Edit the page',
    'wiki.new': 'New page',
    'wiki.save': 'Save',
    'wiki.cancel': 'Cancel',
    'wiki.delete': 'Delete the page',
    'wiki.deleteConfirm': 'Delete the wiki page "{name}"? This cannot be undone.',
    'wiki.history': 'Version history',
    'wiki.revert': 'Restore this version',
    'wiki.lint': 'Link check',
    'wiki.autoFix': 'Auto fix',
    'wiki.fixed': 'Fixed {count} issues',
    'wiki.title': 'Title',
    'wiki.slug': 'Page slug',
    'wiki.slugHint': 'Only lower case letters, digits and hyphens',
    'wiki.content': 'Content',
    'wiki.type': 'Page type',
    'wiki.type.index': 'Index',
    'wiki.type.summary': 'Summary',
    'wiki.type.entity': 'Entity',
    'wiki.type.concept': 'Concept',
    'wiki.type.synthesis': 'Synthesis',
    'wiki.type.comparison': 'Comparison',
    'wiki.type.other': 'Other',
    'wiki.filter.all': 'All',
    'wiki.filter.knowledge': 'Knowledge',
    'wiki.filterEmpty': 'No page of this type on the current page',
    'wiki.searchPlaceholder': 'Search wiki pages',
    'wiki.pager': 'Pagination',
    'wiki.detail': 'Page content',
    'wiki.list': 'Page list',
    'wiki.selectHint': 'Select a page on the left to read it',
    'wiki.notIndexed': 'This knowledge base has no wiki index yet',
    'wiki.pageEmpty': 'This page has no content yet',
    'wiki.updatedAt': 'Updated {time}',
    'wiki.viewInGraph': 'View in graph',
    'common.error': 'Something went wrong',
    'wiki.pageEmptyHint': 'The page exists but its body is empty.',
    'wiki.status': 'Status',
    'wiki.published': 'Published',
    'wiki.draft': 'Draft',
    'wiki.archived': 'Archived',
    'wiki.loading': 'Loading…',
    'wiki.health': 'Health score',
    'wiki.issues': '{count} issues',
    'wiki.severity.error': 'Critical',
    'wiki.severity.warning': 'Warning',
    'wiki.severity.info': 'Note',
    'wiki.conflict': 'Someone else changed this page (current version {version}); reload before saving',
    'wiki.saved': 'Page saved',
    'wiki.deleted': 'Page deleted',
    'wiki.reverted': 'Restored to that version',
    'wiki.synthesis': 'Synthesis',
    'wiki.comparison': 'Comparison',
    'graph.hint': 'Drag to pan, scroll to zoom, drag a node to move its neighbours, click a node to open its page',
    'graph.relayout': 'Re-layout',
    'graph.fitView': 'Fit to view',
    'graph.search': 'Search an entity name',
    'graph.entityGraph': 'Load the entity graph',
    'graph.disabled': 'This knowledge base has no knowledge graph',
    'graph.empty': 'This knowledge base has no graph data to show',
    'graph.disabledHint': 'The graph comes from the links between wiki pages. Turn wiki generation on in the knowledge base settings, then parse the documents again.',
    'graph.nodes': '{count} nodes',
    'graph.edges': '{count} relations',
    'graph.nodesUnit': 'nodes',
    'graph.edgesUnit': 'relations',
    'graph.scope': 'Expand scope',
    'graph.scope.overview': 'Focus',
    'graph.scope.d1': '1 hop',
    'graph.scope.d2': '2 hops',
    'graph.scope.all': 'All',
    'graph.legend.index': 'Index',
    'graph.legend.summary': 'Summary',
    'graph.legend.entity': 'Entity',
    'graph.legend.concept': 'Concept',
    'graph.fitView': 'Fit view',
    'graph.showArrows': 'Show arrows',
    'graph.hideArrows': 'Hide arrows',
    'graph.hideUnlinked': 'Hide unlinked pages',
    'graph.showUnlinked': 'Show unlinked pages',
    'gallery.hint': 'Image assets of the knowledge base',
    'gallery.empty': 'This knowledge base has no images yet',
    'gallery.ocr': 'OCR text',
    'gallery.source': 'Source document',
    'gallery.loading': 'Loading images…',
    'error.title': 'Something went wrong',
    'error.hint': 'Check the service address and API key in the plugin settings',
    'settings.section': 'Knowledge base settings',
    'settings.loading': 'Reading the plugin configuration…',
    'settings.loadError': 'The plugin configuration service is not ready yet. Reload the plugin page and try again.',
    'settings.card.connection': 'Connection',
    'settings.card.connectionDesc': 'The CntokenWorld knowledge base service address and its credential. The credential is written to the local configuration only and never echoed back.',
    'settings.card.tools': 'Tools',
    'settings.card.toolsDesc': 'Turn tools off when they are not needed; the name prefix decides the tool names the model sees.',
    'settings.card.advanced': 'Advanced',
    'settings.card.advancedDesc': 'Result count, passage length and timeouts.',
    'settings.field.baseUrl': 'Service address',
    'settings.field.baseUrlHint': 'The service root; the plugin appends /api/v1 itself. Required, so fill in the address of your own knowledge base service.',
    'settings.field.apiKey': 'API Key',
    'settings.field.apiKeySet': 'A key is stored. Leave it empty to keep it, or tick the box to clear it.',
    'settings.field.apiKeyUnset': 'No key is stored yet. Leave it empty to keep it that way.',
    'settings.field.apiKeySetPlaceholder': 'Stored (leave empty to keep)',
    'settings.field.apiKeyPlaceholder': 'Enter the API Key',
    'settings.field.clearApiKey': 'Clear the stored key',
    'settings.field.tenantId': 'Tenant ID',
    'settings.field.tenantIdHint': 'Optional, sent as X-Tenant-ID; leave it empty for a single tenant deployment.',
    'settings.field.agentId': 'Server side agent',
    'settings.field.agentIdHint': 'Optional. With it the ask tool uses the server side agent pipeline, otherwise the plain RAG pipeline.',
    'settings.field.toolPrefix': 'Tool name prefix',
    'settings.field.toolPrefixHint': 'For example cntokenworld_kb, which makes the tool names <prefix>_search.',
    'settings.field.maxResults': 'Result count',
    'settings.field.maxResultsHint': 'How many passages one search may return.',
    'settings.field.maxChunkChars': 'Passage length',
    'settings.field.maxChunkCharsHint': 'How many characters one passage may keep.',
    'settings.field.requestTimeoutMs': 'Request timeout',
    'settings.field.requestTimeoutMsHint': 'Timeout of one REST call, in milliseconds.',
    'settings.field.chatTimeoutMs': 'Answer timeout',
    'settings.field.chatTimeoutMsHint': 'Timeout of the streaming answer, in milliseconds.',
    'settings.field.resourceUrls': 'Resource links',
    'settings.field.resourceUrlsHint': 'handle keeps private handles, public asks for publicly reachable links.',
    'settings.option.handle': 'handle (private handles)',
    'settings.option.public': 'public (public links)',
    'settings.tool.listKnowledgeBases': 'List the knowledge bases',
    'settings.tool.search': 'Search passages',
    'settings.tool.readDocument': 'Read a document',
    'settings.tool.ask': 'Answer with citations',
    'settings.save': 'Save the configuration',
    'settings.saving': 'Saving…',
    'settings.reset': 'Discard the changes',
    'settings.saved': 'Saved, the configuration is live',
    'settings.noChange': 'There is nothing to save',
    'settings.conflict': 'Saving failed: the configuration changed in another window, please try again',
    'settings.saveFailed': 'Saving failed: {error}',
    'settings.err.baseUrlEmpty': 'The service address cannot be empty: fill in the address of your own knowledge base service, the plugin ships no default.',
    'settings.err.baseUrlInvalid': 'The service address must be an absolute http:// or https:// address',
    'settings.err.number': '{field} must be a positive integer',
    'settings.err.toolPrefix': 'The tool name prefix may only hold lower case letters, digits and underscores, and must start with a letter',
    'settings.err.noTool': 'Keep at least one tool',
    'settings.footer': 'After saving, open the knowledge base panel from the Knowledge base entry in the left sidebar to browse documents, Wiki, graph and gallery.',
    'settings.summary.unconfigured': 'Not configured yet',
    'settings.summary.noBaseUrl': 'No service address',
    'settings.summary.baseCount': '{count} knowledge bases',
    'scope.label': 'Knowledge base',
    'scope.all': 'All knowledge bases',
    'scope.picker': 'Choose the knowledge bases this conversation may use',
    'scope.selectAll': 'Select all',
    'scope.selectedCount': '{count} of {total} selected',
    'scope.off': 'Disable knowledge base retrieval',
    'scope.offHint': 'When on, this conversation retrieves from no knowledge base',
    'scope.disabled': 'Retrieval off',
    'scope.empty': 'The credential sees no knowledge base',
    'scope.loading': 'Reading the knowledge bases…',
    'scope.failed': 'The knowledge bases could not be read',
    'scope.selected': '{count} selected',
    'scope.hint': 'Tick the knowledge bases this conversation may search',
    'scope.reset': 'Back to the default',
    'scope.retry': 'Retry',
    'scope.onlyOne': 'The credential sees one knowledge base: {name}',
    'meeting.label': 'Meeting recording',
    'meeting.hint': 'Meeting recording: the transcript arrives live and can be filed into a knowledge base',
    'meeting.live': 'Recording',
    'meeting.done': 'Meeting notes',
    'meeting.placeholder': 'Start speaking, the words show up here as they are recognised',
    'meeting.stop': 'Stop recording',
    'meeting.start': 'Start recording',
    'meeting.report': 'Generate report',
    'meeting.reporting': 'Generating the report…',
    'meeting.reportTitle': 'Meeting report',
    'meeting.reportType': 'Report type',
    'meeting.reportTypeMeeting': 'This meeting',
    'meeting.reportTypeWeekly': 'This week',
    'meeting.reportTypeMonthly': 'This month',
    'meeting.reportTypeTemplate': 'My templates',
    'meeting.templateNone': 'No template of your own yet',
    'meeting.templateEmpty': 'No report template of your own yet. Write a prompt and the report will follow it.',
    'meeting.templateEmptyReport': 'Press “Generate report” and the report follows the template you picked',
    'meeting.templateName': 'Template name',
    'meeting.templatePrompt': 'Prompt',
    'meeting.templatePromptHint': 'For example: turn this discussion into a customer visit note — needs, quotes and next steps only.',
    'meeting.templateNew': 'New template',
    'meeting.templateAdd': 'New template',
    'meeting.templateUse': 'Use it',
    'meeting.templateUsing': 'In use',
    'meeting.templateDelete': 'Delete template',
    'meeting.templateBuiltin': 'Built-in reports',
    'meeting.templateBuiltinHint': 'Empty keeps the built-in prompt; write your own and the report follows it',
    'meeting.templateBuiltinPromptHint': 'Empty keeps the built-in prompt',
    'meeting.templateOwn': 'My templates',
    'meeting.templateOwnHint': 'Your own prompts — each one shows up as its own report type',
    'meeting.templateReset': 'Restore',
    'meeting.templatePick': 'Template',
    'meeting.templateBuiltinTag': 'Built-in',
    'meeting.templateBuiltinLabel': 'Built-in prompt',
    'meeting.templateOverrideOn': 'The report follows the prompt you wrote.',
    'meeting.templateOverrideOff': 'Empty keeps the built-in prompt; write your own and the report follows it.',
    'meeting.templateOwnNote': 'Your own template shows up as its own report type in the report type list.',
    'meeting.reportEmptyOwn': 'Press “Generate report” and the report follows your own prompt',
    'meeting.transcript': 'Transcript',
    'meeting.tabTranscript': 'Transcript',
    'meeting.tabReport': 'Meeting report',
    'meeting.tabTemplates': 'Report templates',
    'meeting.resume': 'Resume',
    'meeting.rerecord': 'Re-record',
    'meeting.reportEmpty': 'Stop recording and click "Generate report" to see it here',
    'meeting.weekEmpty': 'Click "Generate report" to roll up every recording of this week into one report',
    'meeting.monthEmpty': 'Click "Generate report" to roll up every recording of this month into one report',
    'meeting.copy': 'Copy',
    'meeting.copyHint': 'Copy the meeting report (or the transcript if no report yet)',
    'meeting.save': 'File into knowledge base',
    'meeting.close': 'Close',
    'meeting.back': 'Back',
    'meeting.noSession': 'The recording session has ended; a report cannot be generated',
    'meeting.hostGone': 'The recording service restarted or the session expired; the recording was interrupted',
    'meeting.kbLabel': 'Knowledge base:',
    'meeting.title': 'Meeting title',
    'meeting.empty': 'There is nothing to file yet',
    'meeting.noBase': 'Pick a knowledge base first',
    'meeting.noBases': 'No knowledge base to pick',
    'meeting.saved': 'Filed into the knowledge base',
    'meeting.copied': 'Copied to the clipboard',
    'meeting.step.host': 'Connecting to the recognition service…',
    'meeting.step.mic': 'Opening the microphone…',
    'meeting.selftest': 'Self test',
    'meeting.selftest.running': 'Running the self test…',
    'meeting.selftest.host': 'Recognition service',
    'meeting.selftest.mic': 'Microphone',
    'meeting.selftest.audio': 'Audio engine',
    'meeting.selftest.capture': 'Capture API',
    'meeting.selftest.on': 'Enabled',
    'meeting.selftest.off': 'Disabled',
    'meeting.selftest.ok': 'OK',
    'meeting.selftest.bad': 'Failed',
    'meeting.selftest.available': 'Available',
    'meeting.selftest.missing': 'Unavailable',
    'meeting.versionPersonal': 'Personal recording',
    'meeting.versionMeeting': 'Meeting recording',
    'meeting.versionSwitch': 'Recording version',
    'meeting.versionPersonalHint': 'Personal recording: the words appear while you talk, against the live service',
    'meeting.versionMeetingHint': 'Meeting recording: transcribed in one pass after the recording ends, with speakers separated',
    'meeting.versionPersonalUnavailable': 'The speech recognition service is not enabled; turn it on in the plugin settings first',
    'meeting.meetingHint': 'Meeting recording: transcribed in one pass after the recording ends, with speakers separated',
    'meeting.transcribing': 'Transcribing, please wait…',
    'meeting.speakers': 'Speakers',
    'meeting.speaker': 'Speaker {n}',
    'meeting.speakerEmpty': 'Speaker information unavailable',
    'meeting.versionUnavailable': 'The meeting recognition service is not enabled; turn it on in the plugin settings first',
    'settings.card.asr': 'Speech recognition',
    'settings.card.asrDesc': 'The address and the credential of the live transcription service. The credential is written to the local configuration only and is never shown again.',
    'settings.field.asrEnabled': 'Enable speech recognition',
    'settings.field.asrEnabledHint': 'The microphone button under the composer is inactive while this is off.',
    'settings.field.asrUrl': 'Service address',
    'settings.field.asrUrlHint': 'The WebSocket address of the FunASR online service, for example wss://asr.example.com/ws. The plugin rewrites http:// to ws:// and https:// to wss://.',
    'settings.field.asrToken': 'Access token',
    'settings.field.asrTokenSet': 'A token is configured. Leave it empty to keep it, tick the box to clear it.',
    'settings.field.asrTokenUnset': 'No token yet. Leave it empty to keep it.',
    'settings.field.asrTokenPlaceholder': 'Enter the access token',
    'settings.field.asrTokenSetPlaceholder': 'Configured (empty keeps it)',
    'settings.field.clearAsrToken': 'Clear the saved token',
    'settings.field.asrMode': 'Recognition mode',
    'settings.field.asrModeHint': '2pass writes while you talk and corrects at the end of the sentence; online only writes live; offline transcribes the whole recording.',
    'settings.field.asrHotwords': 'Hot words',
    'settings.field.asrHotwordsHint': 'One hot word per line, optionally with a weight, for example "通义千问 20".',
    'settings.field.asrLanguage': 'Language',
    'settings.field.asrLanguageHint': 'The language the service supports, for example zh or en.',
    'settings.option.asrMode2pass': '2pass (live and corrected)',
    'settings.option.asrModeOnline': 'online (live only)',
    'settings.option.asrModeOffline': 'offline (whole recording)',
    'settings.err.asrUrlInvalid': 'The service address must be an absolute ws:// or wss:// address',
    'settings.asrSelftest': 'Self-test recognition',
    'settings.asrTesting': 'Running self-test…',
    'settings.asrHost': 'Recognition service',
    'settings.asrOn': 'Enabled',
    'settings.asrOff': 'Disabled',
    'settings.asrAddress': 'Address',
    'settings.asrAddressProblem': 'Address problem',
    'settings.asrConnection': 'Connection',
    'settings.asrOk': 'OK',
    'settings.asrBad': 'Failed',
    'settings.asrMic': 'Microphone',
    'settings.asrAudio': 'Audio engine',
    'settings.asrCapture': 'Capture API',
    'settings.asrAvailable': 'Available',
    'settings.asrMissing': 'Unavailable',
    'settings.card.asrMeeting': 'Meeting recognition (speaker separation)',
    'settings.card.asrMeetingDesc': 'The address and the credential of the speaker-separation service. The recording is transcribed in one pass when it ends and the sentences are attributed to speakers. The credential is written to the local configuration only and is never shown again.',
    'settings.field.asrMeetingEnabled': 'Enable meeting recognition',
    'settings.field.asrMeetingEnabledHint': 'The meeting recording version is not offered while this is off.',
    'settings.field.asrMeetingUrl': 'Meeting recognition service address',
    'settings.field.asrMeetingUrlHint': 'The WebSocket address of the speaker-separation service, for example wss://asr.example.com/meeting. The plugin rewrites http:// to ws:// and https:// to wss://.',
    'settings.field.asrMeetingToken': 'Meeting recognition access token',
    'settings.field.asrMeetingTokenSet': 'A token is configured. Leave it empty to keep it, tick the box to clear it.',
    'settings.field.asrMeetingTokenUnset': 'No token yet. Leave it empty to keep it.',
    'settings.field.asrMeetingTokenPlaceholder': 'Enter the access token',
    'settings.field.asrMeetingTokenSetPlaceholder': 'Configured (empty keeps it)',
    'settings.field.clearAsrMeetingToken': 'Clear the saved token',
    'settings.field.asrMeetingHotwords': 'Hot words',
    'settings.field.asrMeetingHotwordsHint': 'One hot word per line, optionally with a weight, for example "通义千问 20".',
    'settings.field.asrMeetingLanguage': 'Language',
    'settings.field.asrMeetingLanguageHint': 'The language the service supports, for example zh or en.',
    'settings.err.asrMeetingUrlInvalid': 'The meeting recognition service address must be an absolute ws:// or wss:// address',
    'settings.err.asrMeetingUrlEmpty': 'The meeting recognition service address is required when meeting recognition is enabled',
    'settings.asrMeetingSelftest': 'Self-test meeting recognition',
    'settings.asrMeetingTesting': 'Running self-test…',
    'settings.asrMeetingHost': 'Meeting recognition service',
    'settings.asrMeetingOn': 'Enabled',
    'settings.asrMeetingOff': 'Disabled',
    'settings.asrMeetingAddress': 'Address',
    'settings.asrMeetingAddressProblem': 'Address problem',
    'settings.asrMeetingConnection': 'Connection',
  },
}

/**
 * Ask the host for knowledge base data. The API key never reaches the
 * browser: the host performs the request with the saved credential.
 * @param {string} endpoint - the bridge endpoint, without the prefix.
 * @param {object} body - the request payload.
 * @param {number} [timeoutMs] - how long to wait for the host; defaults to
 *   30 seconds. The meeting recorder's final transcription can need longer
 *   (the speaker-separation service decodes the whole recording on CPU).
 * @returns {Promise<object>} the endpoint's value.
 */
async function bridgeRead(endpoint, body, timeoutMs = 30000) {
  const url = new URL(`${BRIDGE_PATH}/${endpoint}`, document.baseURI).toString()
  let response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body ?? {}),
      signal: AbortSignal.timeout(timeoutMs),
    })
  }
  catch (error) {
    throw new Error(`宿主桥接请求失败（${url}）：${error?.message ?? error}`)
  }
  let text
  try {
    text = await response.text()
  }
  catch (error) {
    throw new Error(`宿主桥接读取响应失败（${url}）：${error?.message ?? error}`)
  }
  let payload
  try {
    payload = JSON.parse(text)
  }
  catch {
    throw new Error(`宿主桥接返回了非 JSON 响应（HTTP ${response.status}，${url}）`)
  }
  if (!response.ok)
    throw bridgeFailure(payload?.error ?? `宿主桥接请求失败（HTTP ${response.status}，${url}）`, payload?.status ?? response.status)
  if (payload?.ok === false)
    throw bridgeFailure(payload?.error ?? `宿主桥接请求失败（${url}）`, payload?.status)
  return payload?.value ?? {}
}

/**
 * Build the error a failed bridge call throws.
 *
 * The status travels with the error, because a write that the service refused
 * as stale is answered with 409 and the caller has to tell that apart from
 * any other failure by the status, not by reading the message.
 * @param {string} message - what went wrong.
 * @param {number} [status] - the status the host reported.
 * @returns {Error} the error to throw.
 */
function bridgeFailure(message, status) {
  const failure = new Error(message)
  if (typeof status === 'number' && Number.isFinite(status))
    failure.status = status
  return failure
}

/**
 * Read one stored file through the host bridge.
 * @param {string} path - the storage handle, such as `resource://…`.
 * @returns {Promise<{url: string, contentType: string, blob: Blob}>} the bytes, as a blob and an object URL.
 */
async function bridgeBlob(path) {
  const response = await fetch(new URL(`${BRIDGE_PATH}/file`, document.baseURI).toString(), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ path }),
    signal: AbortSignal.timeout(60000),
  })
  const contentType = response.headers.get('content-type') ?? ''
  if (!response.ok || contentType.includes('application/json')) {
    const text = await response.text()
    let message = `宿主桥接读取文件失败（HTTP ${response.status}）`
    try {
      message = JSON.parse(text)?.error ?? message
    }
    catch {
      // Keep the generic message: the body was not the bridge's envelope.
    }
    throw new Error(message)
  }
  const blob = await response.blob()
  return { url: URL.createObjectURL(blob), contentType, blob }
}

/**
 * Ask the host bridge for a binary answer, such as a ZIP archive. The
 * bridge answers with the file itself, so the browser keeps the bytes and
 * the file name the host read from the service.
 * @param {string} endpoint - the bridge endpoint.
 * @param {object} body - the request body.
 * @param {number} [timeoutMs] - how long the browser waits for the answer.
 * @returns {Promise<{url: string, contentType: string, fileName: string, blob: Blob}>} the file.
 */
async function bridgePostBlob(endpoint, body, timeoutMs) {
  const response = await fetch(new URL(`${BRIDGE_PATH}/${endpoint}`, document.baseURI).toString(), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body ?? {}),
    signal: AbortSignal.timeout(typeof timeoutMs === 'number' ? timeoutMs : 120000),
  })
  const contentType = response.headers.get('content-type') ?? ''
  if (!response.ok || contentType.includes('application/json')) {
    const text = await response.text()
    let message = `宿主桥接请求失败（HTTP ${response.status}）`
    try {
      message = JSON.parse(text)?.error ?? message
    }
    catch {
      // Keep the generic message: the body was not the bridge's envelope.
    }
    throw new Error(message)
  }
  const blob = await response.blob()
  const disposition = response.headers.get('content-disposition') ?? ''
  const encoded = /filename\*\s*=\s*([^']*)'([^']*)'([^;]+)/i.exec(disposition)
  let fileName = ''
  if (encoded !== null) {
    try {
      fileName = decodeURIComponent(encoded[3].trim().replace(/^"|"$/g, ''))
    }
    catch {
      fileName = encoded[3].trim().replace(/^"|"$/g, '')
    }
  }
  else {
    const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(disposition)
    fileName = plain === null ? '' : plain[1].trim()
  }
  return { url: URL.createObjectURL(blob), contentType, fileName, blob }
}

/**
 * Send one file to the host bridge. The bytes travel as the raw request body
 * and the name as a header, so the host can forward them to the service
 * without a multipart parser in the browser.
 * @param {File} file - the file the user picked.
 * @param {object} options - the upload options.
 * @param {string} options.knowledgeBaseId - the target knowledge base.
 * @param {string} [options.displayName] - the folder-relative path.
 * @returns {Promise<object>} the created document.
 */
async function bridgeUploadFile(file, options) {
  const headers = {
    'content-type': file.type || 'application/octet-stream',
    'x-cwkb-kb': encodeURIComponent(options.knowledgeBaseId),
    'x-cwkb-name': encodeURIComponent(file.name),
    'x-cwkb-type': encodeURIComponent(file.type || 'application/octet-stream'),
  }
  if (typeof options.displayName === 'string' && options.displayName !== '')
    headers['x-cwkb-display'] = encodeURIComponent(options.displayName)
  if (options.processConfig !== null && options.processConfig !== undefined)
    headers['x-cwkb-process'] = encodeURIComponent(JSON.stringify(options.processConfig))
  const response = await fetch(new URL(`${BRIDGE_PATH}/upload-file`, document.baseURI).toString(), {
    method: 'POST',
    headers,
    body: file,
    signal: AbortSignal.timeout(300000),
  })
  const text = await response.text()
  let payload
  try {
    payload = JSON.parse(text)
  }
  catch {
    throw new Error(`宿主桥接返回了非 JSON 响应（HTTP ${response.status}）`)
  }
  if (!response.ok)
    throw new Error(payload?.error ?? `宿主桥接请求失败（HTTP ${response.status}）`)
  if (payload?.ok === false)
    throw new Error(payload?.error ?? '宿主桥接请求失败')
  return payload?.value ?? {}
}

/** Format a byte count the way the file list shows it. */
function formatSize(bytes) {
  const value = Number(bytes)
  if (!Number.isFinite(value) || value <= 0)
    return '—'
  const units = ['B', 'KB', 'MB', 'GB']
  let size = value
  let unit = 0
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024
    unit += 1
  }
  return `${size >= 100 || unit === 0 ? Math.round(size) : size.toFixed(1)} ${units[unit]}`
}

/**
 * The size of a file, or nothing at all.
 *
 * The dash that stands for "unknown" is a lie in a row of facts: it reads as a
 * value, and it pushes the real ones out of line. A file of unknown size
 * simply contributes no size.
 * @param {number} bytes - the size of the file in bytes.
 * @returns {string|null} the size to show, or nothing when it is unknown.
 */
function formatSizeOrNull(bytes) {
  const value = Number(bytes)
  if (!Number.isFinite(value) || value <= 0)
    return null
  return formatSize(value)
}

/**
 * Join the parts of a row of facts, dropping the ones that are missing.
 *
 * A separator between two facts is a promise that there are two facts. When
 * one of them is unknown the promise is broken, so the separator goes with it.
 * @param {Array<string|null|undefined>} parts - the parts of the row.
 * @returns {string} the parts that are there, joined.
 */
function joinMeta(parts) {
  return (parts ?? []).filter(part => typeof part === 'string' && part !== '').join(' · ')
}

/** Format a timestamp as a local date and time. */
function formatTime(value) {
  if (typeof value !== 'string' || value === '')
    return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime()))
    return value
  const pad = number => String(number).padStart(2, '0')
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())} ${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`
}

/**
 * A compact time for dense lists: the day and the clock, and the year only
 * when it is not the current one, so a row is not cut off by a date nobody
 * needs.
 * @param {string} value - the ISO time the service reports.
 * @returns {string} the short label.
 */
function formatTimeShort(value) {
  if (typeof value !== 'string' || value === '')
    return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime()))
    return value
  const pad = number => String(number).padStart(2, '0')
  const day = `${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`
  const clock = `${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`
  const year = parsed.getFullYear()
  return year === new Date().getFullYear() ? `${day} ${clock}` : `${year}-${day}`
}

/**
 * Whether a bridge failure says the service has a feature switched off for
 * this knowledge base, rather than something having gone wrong.
 *
 * The service answers an unconfigured feature with HTTP 400 and error code
 * 1000, so a raw red banner would read as a bug when the real answer is "turn
 * the feature on". Those states get their own explanation instead.
 * @param {string} message - the failure text the bridge produced.
 * @returns {boolean} true when the feature is simply not enabled.
 */
function featureDisabled(message) {
  return /not enabled for this knowledge base|error code:\s*1000\b/i.test(String(message ?? ''))
}

/** The human label of a document's parse status. */
function statusLabel(status) {
  const map = {
    completed: '已解析',
    parsing: '解析中',
    processing: '解析中',
    finalizing: '生成摘要中',
    cancelled: '已取消',
    deleting: '删除中',
    failed: '失败',
    pending: '待处理',
    enabled: '已启用',
    disabled: '已停用',
  }
  return map[status] ?? status ?? ''
}

/**
 * The colour a parse status wears in the badge of a document.
 * @param {string} status - the parse status of the document.
 * @returns {string} the tone the badge uses.
 */
function statusTone(status) {
  switch (String(status ?? '').toLowerCase()) {
    case 'completed':
      return 'success'
    case 'processing':
    case 'parsing':
    case 'finalizing':
      return 'info'
    case 'pending':
      return 'warning'
    case 'failed':
    case 'cancelled':
      return 'error'
    case 'deleting':
      return 'danger'
    default:
      return 'muted'
  }
}

/** The file-type badge of a document, grouped by the kind of file it is. */
function fileKind(fileType) {
  const type = String(fileType ?? '').toLowerCase()
  if (type === 'pdf')
    return 'pdf'
  if (['doc', 'docx', 'rtf', 'odt', 'wps'].includes(type))
    return 'doc'
  if (['xls', 'xlsx', 'csv', 'ods', 'et'].includes(type))
    return 'sheet'
  if (['ppt', 'pptx', 'odp', 'dps'].includes(type))
    return 'slides'
  if (['md', 'txt', 'markdown', 'json', 'xml', 'yaml', 'yml', 'html', 'htm'].includes(type))
    return 'text'
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'tiff'].includes(type))
    return 'image'
  if (['mp3', 'wav', 'm4a', 'flac', 'aac', 'ogg'].includes(type))
    return 'audio'
  if (['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(type))
    return 'video'
  return 'file'
}

/** The badge text of a document: its extension, or a short label for its kind. */
function fileBadge(fileType) {
  const type = String(fileType ?? '').toLowerCase()
  if (type !== '')
    return type.length > 4 ? type.slice(0, 4) : type
  const kind = fileKind(type)
  return { doc: 'DOC', pdf: 'PDF', sheet: 'XLS', slides: 'PPT', text: 'TXT', image: 'IMG', audio: 'AUD', video: 'VID' }[kind] ?? 'FILE'
}

/** The lower-case extension of a file, without the dot. */
function fileExtension(fileType) {
  return String(fileType ?? '').toLowerCase().replace(/^\./, '')
}

/**
 * The colour family of a document, which is the `data-family` of its type tile.
 *
 * The kinds are the ones the preview and the icons already understand; the
 * families are the smaller set a tile is tinted with, so a spreadsheet and a
 * CSV are the same green rather than two near-identical greens.
 * @param {string} fileType - the type as the service reports it.
 * @returns {string} the family name.
 */
function fileFamily(fileType) {
  const kind = fileKind(fileType)
  if (kind === 'slides')
    return 'slide'
  if (kind === 'video')
    return 'audio'
  if (['doc', 'pdf', 'sheet', 'text', 'image', 'audio'].includes(kind))
    return kind
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(fileExtension(fileType)))
    return 'archive'
  return 'other'
}

/** The wiki page types the panel knows, in the order the filters show them. */
const WIKI_TYPES = ['index', 'summary', 'entity', 'concept', 'synthesis', 'comparison']

/** The glyph each wiki page type wears. */
const WIKI_TYPE_ICONS = {
  index: 'listTree',
  summary: 'textQuote',
  entity: 'user',
  concept: 'lightbulb',
  synthesis: 'layers',
  comparison: 'sliders',
  other: 'file',
}

/**
 * The display name of a wiki page type, falling back to the raw value for a type
 * the build does not know about.
 * @param {Function} t - the locale function.
 * @param {string} pageType - the page type as the service reports it.
 * @returns {string} the label to show.
 */
function wikiTypeLabel(t, pageType) {
  const type = String(pageType ?? '')
  if (type === '')
    return ''
  return t(`wiki.type.${type}`) === `wiki.type.${type}` ? type : t(`wiki.type.${type}`)
}

/**
 * The glyph that stands for a wiki page type.
 *
 * The type is told twice — by the colour of its dot and by the word in its
 * badge — but in the article header only the word is there, and a bare word
 * in a tinted pill is a label without an identity. The glyph gives the type
 * a shape, so the badge can be read at a glance and the same shape can be
 * reused wherever a type has to be named.
 * @param {string} pageType - the wiki page type.
 * @returns {string} the name of the glyph.
 */
function wikiTypeIcon(pageType) {
  const type = String(pageType ?? '')
  if (WIKI_TYPE_ICONS[type])
    return WIKI_TYPE_ICONS[type]
  return WIKI_TYPE_ICONS.other
}

/** The CSS custom property that carries a wiki page type's colour. */
const WIKI_TYPE_COLORS = {
  index: '--cwkb-type-index',
  summary: '--cwkb-type-summary',
  entity: '--cwkb-type-entity',
  concept: '--cwkb-type-concept',
  synthesis: '--cwkb-type-synthesis',
  comparison: '--cwkb-type-comparison',
  other: '--cwkb-type-other',
}

/**
 * The colour a wiki page type wears in the graph and in the filters.
 * It is a custom property reference, so the colour follows the host theme.
 * @param {string} pageType - the wiki page type.
 * @returns {string} a CSS colour value.
 */
function typeColor(pageType) {
  const name = WIKI_TYPE_COLORS[String(pageType ?? '')] ?? WIKI_TYPE_COLORS.other
  return `var(${name})`
}

/**
 * Resolve a CSS custom property to the concrete colour the browser paints.
 * The canvas cannot read custom properties, so the graph asks for them here.
 * @param {Element} element - the element whose computed style is read.
 * @param {string} name - the custom property, with or without its dashes.
 * @param {string} fallback - the colour used when the property is missing.
 * @returns {string} the resolved colour.
 */
function resolveCssColor(element, name, fallback) {
  if (!element || typeof window === 'undefined' || !window.getComputedStyle)
    return fallback
  try {
    const value = window.getComputedStyle(element).getPropertyValue(name).trim()
    return value || fallback
  } catch {
    return fallback
  }
}

/**
 * The colour a wiki page type wears, resolved for the canvas.
 * @param {Element} element - the element whose computed style is read.
 * @param {string} pageType - the wiki page type.
 * @returns {string} the resolved colour.
 */
function typeColorResolved(element, pageType) {
  const name = WIKI_TYPE_COLORS[String(pageType ?? '')] ?? WIKI_TYPE_COLORS.other
  const fallback = name === WIKI_TYPE_COLORS.other ? '#8b93a7' : '#2f6fed'
  return resolveCssColor(element, name, fallback)
}

/**
 * Render the markdown-ish wiki text as React nodes. The wiki stores a small
 * dialect: headings, bold text, bullet lists and `[[slug|title]]` links.
 * @param {string} content - the wiki page's markdown.
 * @param {function} onLink - called with a slug when a wiki link is activated.
 * @returns {Array} the rendered blocks.
 */
function renderWikiText(content, onLink) {
  const lines = String(content ?? '').split('\n')
  const blocks = []
  let list = null
  /** Accumulating markdown-table rows, so a run of pipe lines becomes one table. */
  let table = null
  const flushList = () => {
    if (list !== null) {
      blocks.push(h('ul', { className: 'cwkb-wiki-list', key: `list-${blocks.length}` }, list))
      list = null
    }
  }
  const flushTable = () => {
    if (table === null)
      return
    const rows = table.rows
    const [head, ...body] = rows
    blocks.push(h('table', { className: 'cwkb-wiki-table', key: `table-${blocks.length}` },
      h('thead', null, h('tr', null, head.map((cell, i) => h('th', { key: i }, renderWikiInline(cell, onLink))))),
      body.length
        ? h('tbody', null, body.map((cells, r) => h('tr', { key: r }, cells.map((cell, i) => h('td', { key: i }, renderWikiInline(cell, onLink))))))
        : null,
    ))
    table = null
  }
  /** One table row's cells, from `| a | b |` (the separator row yields null). */
  const tableRow = line => {
    if (!/^\|.*\|$/.test(line))
      return undefined
    const cells = line.slice(1, -1).split('|').map(cell => cell.trim())
    if (cells.every(cell => /^:?-{3,}:?$/.test(cell)))
      return null
    return cells
  }
  for (const line of lines) {
    const trimmed = line.trim()
    if (trimmed === '') {
      flushList()
      flushTable()
      continue
    }
    const row = tableRow(trimmed)
    if (row !== undefined) {
      flushList()
      if (row === null)
        continue
      table ??= { node: null, rows: [] }
      table.rows.push(row)
      continue
    }
    flushTable()
    const heading = /^(#{1,4})\s+(.*)$/.exec(trimmed)
    if (heading) {
      flushList()
      const level = heading[1].length
      blocks.push(h(`h${Math.min(level + 2, 6)}`, { className: 'cwkb-wiki-heading', key: `h-${blocks.length}` }, renderWikiInline(heading[2], onLink)))
      continue
    }
    const bullet = /^[-*+]\s+(.*)$/.exec(trimmed)
    if (bullet) {
      list ??= []
      list.push(h('li', { key: `li-${list.length}` }, renderWikiInline(bullet[1], onLink)))
      continue
    }
    const numbered = /^(\d+)[.)]\s+(.*)$/.exec(trimmed)
    if (numbered) {
      list ??= []
      list.push(h('li', { key: `li-${list.length}` }, renderWikiInline(numbered[2], onLink)))
      continue
    }
    flushList()
    blocks.push(h('p', { className: 'cwkb-wiki-paragraph', key: `p-${blocks.length}` }, renderWikiInline(trimmed, onLink)))
  }
  flushList()
  flushTable()
  return blocks
}

/**
 * Render the inline marks of one wiki line: bold text and wiki links.
 * @param {string} text - the line's text.
 * @param {function} onLink - called with a slug when a wiki link is activated.
 * @returns {Array} the rendered inline nodes.
 */
function renderWikiInline(text, onLink) {
  const nodes = []
  const pattern = /(\*\*[^*]+\*\*)|(\[\[[^\]]+\]\])/g
  let index = 0
  let match = pattern.exec(text)
  while (match !== null) {
    if (match.index > index)
      nodes.push(text.slice(index, match.index))
    if (match[1] !== undefined) {
      nodes.push(h('strong', { key: `b-${match.index}` }, match[1].slice(2, -2)))
    }
    else {
      const inner = match[2].slice(2, -2)
      const [slug, title] = inner.split('|')
      nodes.push(h('button', {
        key: `l-${match.index}`,
        type: 'button',
        className: 'cwkb-wiki-link',
        onClick: () => onLink(slug.trim()),
      }, (title ?? slug).trim()))
    }
    index = match.index + match[0].length
    match = pattern.exec(text)
  }
  if (index < text.length)
    nodes.push(text.slice(index))
  return nodes
}
