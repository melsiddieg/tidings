// State and actions of the Local AI plugin: its settings, briefs in tabs, and the
// articles translated in this session.
import { errorText } from '../../lib/api';
import { store } from '../../lib/store.svelte';
import type { ListQuery, PluginTab } from '../../lib/types';
import { aiApi } from './api';
import type { AiConfig, BriefInfo, TranslateLang } from './types';

export const ID = 'ai';

/** What a brief tab holds: the stored brief, once written, and the filter it is of. */
export interface BriefTab {
  briefId: number | null;
  query?: ListQuery;
}

export function briefTab(tab: PluginTab): BriefTab {
  return tab.data as unknown as BriefTab;
}

const EMPTY: AiConfig = { provider: '', endpoint: '', model: '', translateModel: '', translateTo: 'en' };

class AiState {
  config = $state<AiConfig>({ ...EMPTY });
  /** Briefs are set up: a model server and a model. */
  briefReady = $derived(this.config.provider !== '' && this.config.model.trim() !== '');
  /** Translations are set up: the same server, and a model for them or for briefs. */
  translateReady = $derived(this.config.provider !== '' && (this.config.translateModel.trim() || this.config.model.trim()) !== '');
  translateModel = $derived(this.config.translateModel || this.config.model);
  /** Articles translated in this session, and into which language: they show
   *  translated when opened again. */
  translated = new Map<number, TranslateLang>();
  /** Brief tabs whose brief is being written, and the error of each that failed. */
  briefsRunning = $state<string[]>([]);
  briefErrors = $state<Record<string, string>>({});

  async load() {
    try {
      this.config = await aiApi.config();
    } catch (err) {
      store.error(err);
    }
  }

  async save(patch: Partial<AiConfig>): Promise<boolean> {
    const previous = $state.snapshot(this.config);
    const next = { ...previous, ...patch };
    this.config = next;
    try {
      this.config = await aiApi.saveConfig(next);
      return true;
    } catch (err) {
      this.config = previous;
      store.error(err);
      return false;
    }
  }

  openSettings() {
    store.dialog = { kind: 'settings', section: 'plugins' };
  }

  /** Writes a brief of what the list shows now, in a new tab. */
  makeBrief() {
    if (!this.briefReady) return this.openSettings();
    const data: BriefTab = { briefId: null, query: store.listQuery(0) };
    const tab: PluginTab = { id: `b${Date.now().toString(36)}`, kind: 'plugin', plugin: ID, view: 'brief', title: store.listTitle(), transient: true, data: { ...data } };
    store.openTab(tab, false);
    this.runBrief(tab.id);
  }

  /** Writes the brief of a brief tab (again). */
  async runBrief(tabId: string) {
    const tab = store.tabs.find((t) => t.id === tabId);
    if (!tab || tab.kind !== 'plugin' || this.briefsRunning.includes(tabId)) return;
    const query = $state.snapshot(briefTab(tab).query) as ListQuery | undefined;
    if (!query) return;
    this.briefsRunning = [...this.briefsRunning, tabId];
    const { [tabId]: _old, ...errors } = this.briefErrors;
    this.briefErrors = errors;
    try {
      const brief = await aiApi.makeBrief(query, tab.title);
      store.updateTab(tabId, { transient: false, data: { briefId: brief.id, query } });
    } catch (err) {
      this.briefErrors = { ...this.briefErrors, [tabId]: errorText(err) };
    } finally {
      this.briefsRunning = this.briefsRunning.filter((id) => id !== tabId);
    }
  }

  /** Writes a stored brief again, from the same articles, in its tab. */
  rewriteBrief(tabId: string, query: ListQuery) {
    store.updateTab(tabId, { transient: true, data: { briefId: null, query } });
    this.runBrief(tabId);
  }

  /** Opens a stored brief, or its tab if it is open. */
  openBrief(info: BriefInfo) {
    const existing = store.tabs.find((t) => t.kind === 'plugin' && t.plugin === ID && briefTab(t).briefId === info.id);
    if (existing) return store.activateTab(existing.id);
    store.openTab({ id: `b${info.id}-${Date.now().toString(36)}`, kind: 'plugin', plugin: ID, view: 'brief', title: info.title, data: { briefId: info.id } }, false);
  }

  async deleteBrief(tabId: string, id: number) {
    try {
      await aiApi.deleteBrief(id);
      store.closeTab(tabId);
    } catch (err) {
      store.error(err);
    }
  }
}

export const ai = new AiState();
