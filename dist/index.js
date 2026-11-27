/**
 * dsh-cntokenworld-kb: a DeepSeek Harness plugin that gives the agent retrieval,
 * document reading and composed answers from a CntokenWorld KB knowledge base.
 * @module dsh-cntokenworld-kb
 */
import { CntokenWorldClient } from "./client.js";
import { resolveConfig } from "./config.js";
import { createTools } from "./tools.js";
import { Config } from "./schema.js";
import { makeBridgeRoutes } from "./bridge.js";
/** Cordis waits for the tool registry and the settings service before applying this plugin. */
export const inject = ['tools', 'settings'];
export const name = 'dsh-cntokenworld-kb';
export { Config };
export { ConfigError, normalizeBaseUrl, resolveConfig } from "./config.js";
export { CntokenWorldApiError, CntokenWorldClient } from "./client.js";
export { createTools } from "./tools.js";
/** The settings namespace of this plugin row: the `id` of the patch entry. */
const NS = 'dsh-cntokenworld-kb';
/**
 * Register the configured tools and keep them in sync with the settings page.
 *
 * The settings service owns a form for this plugin row. Every field of the
 * schema is volatile, so a save updates the live configuration in place; the
 * tool definitions read a few of those fields while they are being built,
 * which is why the registrations are rebuilt whenever the document changes.
 * @param ctx - the Cordis context, with `ctx.tools` and `ctx.settings` injected.
 * @param config - the plugin's live `config` row.
 */
export function apply(ctx, config) {
    let disposers = [];
    const disposeAll = () => {
        for (const dispose of disposers) {
            try {
                dispose();
            }
            catch {
                // A tool that is already gone must not block the re-registration.
            }
        }
        disposers = [];
    };
    const register = () => {
        disposeAll();
        let resolved;
        try {
            resolved = resolveConfig(config);
        }
        catch (error) {
            ctx.logger?.warn?.(`dsh-cntokenworld-kb: ${error.message}`);
            return;
        }
        const client = new CntokenWorldClient(resolved);
        const registered = [];
        for (const definition of createTools(client, resolved)) {
            const dispose = ctx.tools.register(definition);
            if (typeof dispose === 'function')
                disposers.push(dispose);
            registered.push(definition.name);
        }
        ctx.logger?.info(`dsh-cntokenworld-kb: registered ${registered.join(', ')} against ${resolved.baseUrl}`);
    };
    ctx.effect(() => {
        register();
        return disposeAll;
    });
    ctx.inject(['settings'], (sctx) => {
        // `auto: false` keeps the plugin out of the generic settings list; the
        // form lives on the plugin's own page in the Plugin Manager.
        sctx.effect(() => sctx.settings.configure({ auto: false }, ctx.fiber));
        sctx.on('settings/document-updated', (ns) => {
            if (String(ns) === NS)
                register();
        });
    });
    // The knowledge base panel in the plugin page cannot hold the API key, so
    // the host answers its requests itself. The routes are registered on the
    // web server, guarded by the host connection and a same-origin fence.
    ctx.inject(['webServer', 'settings'], (wctx) => {
        let connectionContext = wctx;
        ctx.inject(['connection.authentication'], (actx) => {
            connectionContext = actx;
            actx.effect(() => () => {
                if (connectionContext === actx)
                    connectionContext = wctx;
            }, 'dsh-cntokenworld-kb: bridge auth context');
        });
        wctx.effect(() => {
            const disposers = makeBridgeRoutes(
                () => {
                    const resolved = resolveConfig(config);
                    return new CntokenWorldClient(resolved);
                },
                () => {
                    try {
                        return connectionContext.get('connection');
                    }
                    catch {
                        return undefined;
                    }
                },
            ).map(route => {
                try {
                    return wctx.get('webServer').register(route);
                }
                catch (error) {
                    ctx.logger?.warn?.(`dsh-cntokenworld-kb: could not register bridge route ${route.path}: ${error?.message ?? error}`);
                    return () => { };
                }
            });
            return () => {
                for (const dispose of disposers)
                    dispose();
            };
        }, 'dsh-cntokenworld-kb: knowledge base bridge');
    });
}
