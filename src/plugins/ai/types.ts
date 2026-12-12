// Types of the Local AI plugin (src-tauri/src/plugins/ai).
import type { ListQuery } from '../../lib/types';

/** The language of a translation: English or Arabic. */
export type TranslateLang = 'en' | 'ar';

/** The plugin's settings (`Config` in src-tauri/src/plugins/ai/mod.rs). */
export interface AiConfig {
  /** 'ollama' or 'openai' (LM Studio, llama.cpp); '' until one is chosen. Local servers only. */
  provider: '' | 'ollama' | 'openai';
  endpoint: string;
  /** The model that writes briefs. */
  model: string;
  /** The model that translates articles; empty uses `model`. */
  translateModel: string;
  /** The usual translation language: English (Chinese and Arabic articles) or Arabic (all others). */
  translateTo: TranslateLang;
}

/** A paragraph of a translation by its index, or one of the article's images as cleaned HTML. */
export type TranslationBlock = { kind: 'text'; index: number } | { kind: 'image'; html: string };

/** What the article view needs to offer and show a translation (`translation_info`). */
export interface TranslationInfo {
  /** "zh" (Chinese), "ar" (Arabic) or "" (another language), for the translations offered. */
  language: '' | 'zh' | 'ar';
  /** Where a translation's paragraphs and the article's images go. */
  layout: TranslationBlock[];
}

/** An article translated by the local model. */
export interface Translation {
  title: string;
  paragraphs: string[];
  model: string;
  /** The article was longer than what was translated. */
  cut: boolean;
  lang: TranslateLang;
}

/** One part of a translation while the model works ("translation-part" event). */
export interface TranslationPart {
  articleId: number;
  full: boolean;
  lang: TranslateLang;
  /** null for the title, else the paragraph's index. */
  index: number | null;
  total: number;
  text: string;
}

/** A stored brief, without its body. */
export interface BriefInfo {
  id: number;
  createdAt: number;
  title: string;
  model: string;
}

export interface BriefSource {
  id: number;
  feedId: number;
  feed: string;
  title: string;
  published: number;
}

export interface Brief extends BriefInfo {
  /** The article filter it was written from. */
  query: ListQuery;
  sections: { title: string; points: { text: string; sources: number[] }[] }[];
  sources: BriefSource[];
  articlesUsed: number;
  articlesTotal: number;
  seconds: number;
}
