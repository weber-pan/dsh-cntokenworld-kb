/**
 * The plugin's browser half.
 *
 * It contributes three things to the Harness page:
 * - the **知识库图表管理** entry in the left sidebar, which opens the plugin's
 *   own global panel in the main column;
 * - the panel itself, with the knowledge base's documents, wiki, graph and
 *   gallery;
 * - the configuration form on the plugin's page in the Plugin Manager.
 */

/**
 * Register everything the plugin contributes to the page.
 * @param {object} ctx - the browser half's Cordis context.
 * @returns {void} nothing.
 */
function apply(ctx) {
  installSettingsStyles()
  installPanelStyles()
  ctx.effect(() => ctx.locale.register(NS, DICT), 'dsh-cntokenworld-kb: dictionary')
  const bound = ctx.locale.bind(NS)
  const ROW_KEY = `${NS}#${NS}`
  // The configuration form keeps the plugin's own page in the Plugin Manager.
  ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
    name: 'plugins.row.config',
    key: ROW_KEY,
  }, (props) => (props?.view === 'summary'
    ? h(SettingsSummary, { ctx })
    : h(SettingsPage, { ...props, ctx }))))
  ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
    name: 'plugins.bundle.config',
    key: NS,
  }, (props) => h(SettingsPage, { ...props, ctx })))
  // The sidebar entry: the panel is a global one, so it belongs to the profile
  // rather than to a session.
  ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist',
    id: PANEL_ID,
    order: 20,
    label: () => bound('panel.label'),
    locale: NS,
  }, PanelIcon))
  // The panel the entry opens, in the main column.
  ctx.slots.inject('main', () => ctx.slots.register({
    name: 'main',
    key: PANEL_ID,
    locale: NS,
  }, (props) => h(KnowledgePanelPage, { ...props, ctx, t: props?.t ?? bound })))
}
