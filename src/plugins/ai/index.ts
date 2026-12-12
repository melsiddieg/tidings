// The Local AI plugin: briefs of what the list shows and translations of articles,
// by a language model on this computer or the local network. Its backend is
// src-tauri/src/plugins/ai.
import type { UiPlugin } from '../types';
import AiSettings from './AiSettings.svelte';
import BriefButton from './BriefButton.svelte';
import BriefView from './BriefView.svelte';
import TranslateTools from './TranslateTools.svelte';
import TranslatedBody from './TranslatedBody.svelte';
import { ai, ID } from './state.svelte';
import { ArticleTranslation } from './translation.svelte';

const plugin: UiPlugin = {
  id: ID,
  start: () => ai.load(),
  Settings: AiSettings,
  ListTools: BriefButton,
  article: {
    create: (host) => new ArticleTranslation(host),
    Tools: TranslateTools,
    Body: TranslatedBody,
  },
  tabs: {
    brief: { View: BriefView, icon: 'sparkles', busy: (tab) => ai.briefsRunning.includes(tab.id) },
  },
  keys: [{ key: 't', command: 'translate', label: 'Translate an article, or show the original' }],
};

export default plugin;
