// The built-in plugins' UI. To add a plugin, add its folder here and its backend
// in src-tauri/src/plugins (see the plugin section of CLAUDE.md).
import { store } from '../lib/store.svelte';
import type { PluginTab } from '../lib/types';
import type { TabView, UiPlugin } from './types';
import ai from './ai';

export const PLUGINS: UiPlugin[] = [ai];

/** The plugins that are on now. Reactive: it follows `store.settings.plugins`. */
export function pluginsOn(): UiPlugin[] {
  return PLUGINS.filter((p) => store.pluginOn(p.id));
}

/** Starts the plugins that are on, after the store has loaded the settings. */
export function startPlugins() {
  for (const p of pluginsOn()) p.start?.();
}

/** The view of a plugin tab, while its plugin is on. */
export function tabView(tab: PluginTab): TabView | undefined {
  return pluginsOn().find((p) => p.id === tab.plugin)?.tabs?.[tab.view];
}

/** The article command for `key`, from the plugins that are on. */
export function keyCommand(key: string): string | undefined {
  for (const p of pluginsOn()) {
    const found = p.keys?.find((k) => k.key === key);
    if (found) return found.command;
  }
  return undefined;
}
