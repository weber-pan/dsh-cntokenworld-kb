/**
 * The card that follows an asynchronous task.
 *
 * Four operations run in the background on the service: deleting documents,
 * parsing documents again, moving documents into another knowledge base and
 * copying a knowledge base. The service answers with a task, and the panel
 * follows it here — how far the task is, how many items it has handled and
 * which items failed, with the reason the service gave for every one of them,
 * word for word.
 *
 * Two kinds of task come through this card. A move and a copy have a progress
 * record of their own in the service, so the card follows that record. A
 * deletion and a reparse have none: the service only says that the task was
 * accepted, so the card reads the documents the task works on and counts what
 * has happened to them.
 */

/** The pause between two reads of a task. */
const TASK_POLL_INTERVAL_MS = 2000
/** How long a task may run before the panel stops waiting for it. */
const TASK_POLL_TIMEOUT_MS = 10 * 60 * 1000
/** The parse states a document may end in. */
const TASK_PARSE_STATES = ['completed', 'failed', 'cancelled']
/** The states a task of the service may end in. */
const TASK_END_STATES = ['completed', 'failed']

/**
 * The card that follows a running task.
 *
 * The card is the only place the outcome of a task is shown, so it carries
 * everything the service said: the share of the work that is done, the number
 * of items it handled, the items that failed with their reason and the
 * message of the task itself.
 * @param {object} props - the card's own props.
 * @returns {object} the rendered card.
 */
function TaskProgressCard(props) {
  const { task, t, onClose } = props
  if (!task)
    return null
  const failed = Array.isArray(task.failed) ? task.failed : []
  const failedCount = Number(task.failedCount ?? 0)
  const percent = Math.max(0, Math.min(100, Number(task.percent ?? 0)))
  const running = task.status === 'running'
  return h('div', { className: 'cwkb-progress cwkb-progress-task', 'data-status': task.status ?? 'running' },
    h('div', { className: 'cwkb-progress-head' },
      h('span', { className: 'cwkb-progress-title' }, task.title ?? ''),
      h('span', { className: 'cwkb-progress-ratio' }, `${percent}%`),
    ),
    h('div', { className: 'cwkb-progress-bar' },
      h('div', { className: 'cwkb-progress-fill', style: { width: `${percent}%` } })),
    h('div', { className: 'cwkb-progress-meta' },
      t('task.counted', { processed: task.processed ?? 0, total: task.total ?? 0 })),
    failedCount > 0
      ? h('div', { className: 'cwkb-progress-meta cwkb-progress-failed-count' }, t('task.failedCount', { count: failedCount }))
      : null,
    task.message ? h('div', { className: 'cwkb-progress-message' }, task.message) : null,
    task.error ? h('div', { className: 'cwkb-progress-error' }, task.error) : null,
    failed.length > 0
      ? h('div', { className: 'cwkb-progress-failures' },
        failed.map((item, index) => h('div', { key: `failed-${index}`, className: 'cwkb-progress-failure' },
          h('span', { className: 'cwkb-progress-name', title: item.name }, item.name),
          h('span', { className: 'cwkb-progress-reason' }, item.reason ?? ''))))
      : null,
    running
      ? null
      : h('button', {
        type: 'button',
        className: 'cwkb-progress-close',
        onClick: onClose,
      }, t('common.close')),
  )
}

/**
 * Follow one task until it ends.
 *
 * The loop has three ways out and no fourth: the task succeeded, the task
 * failed, or the deadline passed. A loop without the deadline would keep
 * asking about a task that ended long ago, and a loop that stops on the
 * first error would give up on a service that is only busy for a moment —
 * so a read that fails is tried again, and only three failures in a row end
 * the wait.
 * @param {object} options - the options of the loop.
 * @param {Function} options.read - reads the state of the task.
 * @param {Function} options.isFinal - tells whether the state is a final one.
 * @param {Function} [options.onUpdate] - receives every state that was read.
 * @param {number} [options.timeoutMs] - how long the loop may run.
 * @param {number} [options.intervalMs] - the pause between two reads.
 * @param {string} [options.timeoutMessage] - the message of the deadline.
 * @returns {Promise<object>} the last state that was read.
 */
async function followTask(options) {
  const {
    read,
    isFinal,
    onUpdate,
    timeoutMs = TASK_POLL_TIMEOUT_MS,
    intervalMs = TASK_POLL_INTERVAL_MS,
    timeoutMessage = '',
  } = options
  const deadline = Date.now() + timeoutMs
  let misses = 0
  for (;;) {
    let state = null
    try {
      state = await read()
      misses = 0
    }
    catch (error) {
      misses += 1
      if (misses >= 3)
        throw error
    }
    if (state !== null) {
      onUpdate?.(state)
      if (isFinal(state))
        return state
    }
    if (Date.now() >= deadline)
      throw new Error(timeoutMessage === '' ? 'the task did not finish in time' : timeoutMessage)
    await new Promise(resolve => { setTimeout(resolve, intervalMs) })
  }
}

/**
 * Read the documents a task works on, with the state each one is in.
 *
 * The service has no progress record for a deletion or a reparse, so the
 * documents themselves are the record: a document that is gone has been
 * deleted, and a document that carries a new parse state has been parsed
 * again. The list of a knowledge base is paged, so the pages are read until
 * every document of the task has been seen or the list has run out.
 * @param {string} knowledgeBaseId - the knowledge base of the documents.
 * @param {string[]} ids - the documents the task works on.
 * @returns {Promise<Map<string, object>>} the documents that are still there.
 */
async function readTaskDocuments(knowledgeBaseId, ids) {
  const wanted = new Set(ids ?? [])
  const found = new Map()
  let page = 1
  let total = 0
  for (;;) {
    const value = await bridgeRead('documents', { knowledgeBaseId, page, pageSize: 100 })
    const documents = Array.isArray(value?.documents) ? value.documents : []
    total = typeof value?.total === 'number' ? value.total : documents.length
    for (const document of documents) {
      if (wanted.has(document.id))
        found.set(document.id, document)
    }
    if (found.size === wanted.size)
      break
    if (documents.length === 0 || page * 100 >= total)
      break
    page += 1
  }
  return found
}

/**
 * Whether a document has been parsed again since a task was submitted.
 *
 * The state of a document is not enough on its own: a document that was
 * parsed yesterday still carries the state of that run and would look
 * finished at once. The timestamp of the document settles it — the service
 * writes the row again when it starts the new parse.
 * @param {object} document - the document as the panel sees it.
 * @param {number} startedAt - when the task was submitted, in milliseconds.
 * @returns {boolean} whether the document was parsed again.
 */
function isReparsed(document, startedAt) {
  if (document === undefined || document === null)
    return false
  const status = String(document.parseStatus ?? '').toLowerCase()
  if (!TASK_PARSE_STATES.includes(status))
    return false
  const updated = new Date(document.updatedAt ?? 0).getTime()
  return Number.isFinite(updated) && updated > startedAt
}

/**
 * Follow a task the service keeps a progress record for.
 *
 * A move between knowledge bases and a copy of a knowledge base both answer
 * with a task id, and the service answers with the progress of that task
 * until it ends.
 * @param {object} options - the options of the task.
 * @param {string} options.endpoint - the bridge endpoint of the progress.
 * @param {string} options.taskId - the task the service answered with.
 * @param {Function} options.onUpdate - receives every progress record.
 * @param {string} [options.timeoutMessage] - the message of the deadline.
 * @param {number} [options.timeoutMs] - how long the task may run.
 * @returns {Promise<object>} the last progress record.
 */
async function followServerTask(options) {
  const { endpoint, taskId, onUpdate, timeoutMessage = '', timeoutMs } = options
  return followTask({
    read: async () => {
      const value = await bridgeRead(endpoint, { taskId })
      return value?.progress ?? {}
    },
    isFinal: record => TASK_END_STATES.includes(String(record?.status ?? '').toLowerCase()),
    onUpdate,
    timeoutMessage,
    ...timeoutMs === undefined ? {} : { timeoutMs },
  })
}

/**
 * The state of a task the service keeps a progress record for, as the card
 * shows it. The service's own words are kept as they are: the message of the
 * task and the reason it failed are what the user has to act on.
 * @param {object} record - the progress record of the service.
 * @returns {object} the state of the card.
 */
function taskStateFromServerRecord(record) {
  const status = String(record?.status ?? '').toLowerCase()
  const total = Number(record?.total ?? 0)
  const processed = Number(record?.processed ?? 0)
  const failed = Number(record?.failed ?? 0)
  const percent = Number.isFinite(Number(record?.progress))
    ? Number(record.progress)
    : (total > 0 ? Math.round((processed / total) * 100) : 0)
  return {
    status: status === 'failed' ? 'failed' : (status === 'completed' ? 'done' : 'running'),
    percent,
    processed,
    total,
    failedCount: failed,
    failed: [],
    message: String(record?.message ?? ''),
    error: String(record?.error ?? ''),
  }
}

/**
 * Follow a task and keep the card in step with it.
 *
 * The hook owns the card's state: the caller says which task to follow and
 * how to read it, and the hook keeps the card up to date until the task
 * ends. A finished task leaves its final state on the card, so the user can
 * read what happened before the card is closed.
 * @param {Function} t - the translation function of the panel.
 * @returns {object} the state of the card and the functions that drive it.
 */
function useTaskRunner(t) {
  const [task, setTask] = useState(null)
  /** The number of the running task: a new one makes the old one stale. */
  const runId = useRef(0)

  /**
   * Follow a task until it ends and put its state on the card.
   *
   * The builder is called with every state that was read and once more when
   * the task ends, so a builder can tell the running task from the finished
   * one — a document that did not make it is only a failure when the task is
   * over.
   * @param {object} options - the options of the task.
   * @param {string} options.title - the title of the card.
   * @param {Function} options.read - reads the state of the task.
   * @param {Function} options.isFinal - tells whether the state is final.
   * @param {Function} options.build - turns a state into the state of the card.
   * @param {number} [options.timeoutMs] - how long the task may run.
   * @returns {Promise<object>} the last state, or nothing when the task failed.
   */
  const runTask = async (options) => {
    const { title, read, isFinal, build, timeoutMs } = options
    const id = runId.current + 1
    runId.current = id
    const alive = () => runId.current === id
    let last = null
    setTask({ title, status: 'running', ...build(null, false) })
    try {
      const state = await followTask({
        read,
        isFinal,
        timeoutMs,
        timeoutMessage: t('task.timeout'),
        onUpdate: value => {
          last = value
          if (alive())
            setTask({ title, status: 'running', ...build(value, false) })
        },
      })
      if (alive())
        setTask({ title, status: 'done', ...build(state, true) })
      return state
    }
    catch (failure) {
      if (alive()) {
        setTask({
          title,
          status: 'failed',
          ...build(last, true),
          error: failure?.message ?? String(failure),
        })
      }
      return null
    }
  }

  /** Close the card and stop the task that runs, if any. */
  const dismissTask = () => {
    runId.current += 1
    setTask(null)
  }

  return { task, runTask, dismissTask }
}
