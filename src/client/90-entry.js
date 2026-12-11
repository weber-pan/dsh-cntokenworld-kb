/**
 * The plugin's browser half.
 *
 * It contributes five things to the Harness page:
 * - the **知识库** entry in the left sidebar, which opens the plugin's own
 *   global panel in the main column;
 * - the panel itself, with the knowledge base's documents, wiki, graph and
 *   gallery;
 * - the configuration form on the plugin's page in the Plugin Manager;
 * - a **知识库设置** section in the Harness settings window, next to the
 *   general and model settings;
 * - a knowledge base picker under the composer, which decides the scope of
 *   the conversation it belongs to.
 */

/**
 * Register everything the plugin contributes to the page.
 * @param {object} ctx - the browser half's Cordis context.
 * @returns {void} nothing.
 */
function apply(ctx) {
  installSettingsStyles()
  installPanelStyles()
  installFaqStyles()
  installScopeStyles()
  installMeetingStyles()
  // The refinement sheet corrects the sheets above, so it has to be injected
  // after all of them: a correction that arrives earlier is one that loses.
  installRefineStyles()
  setHostContext(ctx)
  ctx.effect(() => ctx.locale.register(NS, DICT), 'dsh-cntokenworld-kb: dictionary')
  const bound = ctx.locale.bind(NS)
  const ROW_KEY = `${NS}#${NS}`
  // The configuration form keeps the plugin's own page in the Plugin Manager.
  ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
    name: 'plugins.row.config',
    key: ROW_KEY,
  }, (props) => (props?.view === 'summary'
    ? h(SettingsSummary, { ctx, t: props?.t ?? bound })
    : h(SettingsPage, { ...props, ctx, t: props?.t ?? bound }))))
  ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
    name: 'plugins.bundle.config',
    key: NS,
  }, (props) => h(SettingsPage, { ...props, ctx, t: props?.t ?? bound })))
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
  // The knowledge base settings, next to the general and model settings. The
  // label is a thunk, so it follows the active locale without a new
  // registration.
  ctx.slots.inject('settings.section', () => ctx.slots.register({
    name: 'settings.section',
    id: NS,
    order: 15,
    label: () => bound('settings.section'),
    locale: NS,
  }, (props) => h(KnowledgeSettingsSection, { ...props, ctx, t: props?.t ?? bound })))
  // The icon of that section: the host renders it only when the id matches the
  // section it belongs to.
  ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
    name: 'settings.section.icon',
    id: NS,
    order: 15,
  }, (props) => h(KnowledgeSettingsIcon, props)))
  // The picker under the composer: it sets the scope of the conversation the
  // composer belongs to, and the retrieval tools read that scope.
  ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
    name: 'conversation.composer.dock',
    id: `${PANEL_ID}-scope`,
    order: 2,
    label: () => bound('scope.label'),
    locale: NS,
  }, (props) => h(KnowledgeScopePicker, { ...props, t: props?.t ?? bound })))
  // The microphone under the composer: it records the meeting, shows the live
  // transcript and files the minutes into a knowledge base.
  ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
    name: 'conversation.composer.dock',
    id: `${PANEL_ID}-meeting`,
    order: 3,
    label: () => bound('meeting.label'),
    locale: NS,
  }, (props) => h(MeetingDock, { ...props, t: props?.t ?? bound })))
}
