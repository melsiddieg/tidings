// The Local AI plugin's backend commands (src-tauri/src/plugins/ai/commands.rs).
import { call } from '../../lib/api';
import type { ListQuery } from '../../lib/types';
import type { AiConfig, Brief, BriefInfo, TranslateLang, Translation, TranslationInfo } from './types';

export const aiApi = {
  config: () => call<AiConfig>('ai_config'),
  saveConfig: (config: AiConfig) => call<AiConfig>('save_ai_config', { config }),
  models: () => call<string[]>('ai_models'),
  makeBrief: (query: ListQuery, title: string) => call<Brief>('make_brief', { query, title }),
  briefs: () => call<BriefInfo[]>('briefs'),
  brief: (id: number) => call<Brief | null>('brief', { id }),
  deleteBrief: (id: number) => call<void>('delete_brief', { id }),
  translationInfo: (id: number, fullText: boolean, loadImages: boolean) =>
    call<TranslationInfo>('translation_info', { id, fullText, loadImages }),
  /** `lang` null: the usual language from the plugin's settings. */
  translate: (id: number, fullText: boolean, again = false, lang: TranslateLang | null = null) =>
    call<Translation>('translate_article', { id, fullText, again, lang }),
  stopTranslation: () => call<void>('stop_translation'),
};
