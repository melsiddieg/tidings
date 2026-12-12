// Translation in one article view: the Local AI plugin's part of ArticleView. The
// translation is shown instead of the article, filled part by part while the
// local model works.
import { errorText, on } from '../../lib/api';
import { store } from '../../lib/store.svelte';
import type { ArticleDetail } from '../../lib/types';
import type { ArticleChange, ArticleExtension, ArticleHost } from '../types';
import { aiApi } from './api';
import { possibleTargets, translationTargets } from './languages';
import { ai } from './state.svelte';
import type { TranslateLang, TranslationBlock, TranslationInfo, TranslationPart } from './types';

interface Shown {
  title: string | null;
  paragraphs: string[];
  total: number;
  model: string | null;
  cut: boolean;
  lang: TranslateLang;
}

export class ArticleTranslation implements ArticleExtension {
  /** The translation shown instead of the article. */
  shown = $state<Shown | null>(null);
  translating = $state(false);
  /** The article's language and the layout of its translation. */
  info = $state<TranslationInfo | null>(null);
  /** The Translate button, where its language menu opens. */
  menuAnchor: HTMLElement | undefined = $state();
  // Counts up with each translation, so a stopped one leaves the next one alone.
  private run = 0;
  private infoToken = 0;
  private unlisten: (() => void) | null = null;
  private closed = false;
  private host: ArticleHost;

  constructor(host: ArticleHost) {
    this.host = host;
    on<TranslationPart>('translation-part', (part) => this.onPart(part)).then((stop) => {
      if (this.closed) stop();
      else this.unlisten = stop;
    });
  }

  get title(): string | null {
    return this.shown?.title ?? null;
  }

  get replacesBody(): boolean {
    return this.shown != null;
  }

  /** The languages the Translate button offers at one click, the usual one first. */
  get targets(): TranslateLang[] {
    return this.info ? translationTargets(this.info.language, ai.config.translateTo) : [];
  }

  /** Every language the button's menu offers. */
  get possible(): TranslateLang[] {
    return this.info ? possibleTargets(this.info.language) : [];
  }

  get otherLanguage(): TranslateLang | undefined {
    return this.shown ? this.possible.find((t) => t !== this.shown?.lang) : undefined;
  }

  /** The translation in the article's layout, as far as it is done: each paragraph
   *  once the model has translated it, and each image once the text before it is there. */
  get blocks(): TranslationBlock[] {
    if (!this.shown) return [];
    const paragraphs = this.shown.paragraphs;
    const layout = this.info?.layout.length
      ? this.info.layout
      : paragraphs.map((_, index): TranslationBlock => ({ kind: 'text', index }));
    const out: TranslationBlock[] = [];
    let textBefore = true;
    for (const block of layout) {
      if (block.kind === 'text') {
        textBefore = paragraphs[block.index] != null;
        if (textBefore) out.push(block);
      } else if (textBefore) out.push(block);
    }
    return out;
  }

  loaded(detail: ArticleDetail, change: ArticleChange) {
    const t = ++this.infoToken;
    aiApi
      .translationInfo(detail.id, detail.showingFullText, this.host.loadImages)
      .then((info) => {
        if (t !== this.infoToken) return;
        this.info = info;
        if (change === 'images') return;
        if (change === 'text') {
          // The other text of the same article: translate it in the same language.
          const lang = this.shown?.lang ?? ai.translated.get(detail.id);
          if (lang) this.translate(false, true, lang);
          return;
        }
        // An article translated before in this session shows translated again.
        const again = ai.translated.get(detail.id);
        if (again && translationTargets(info.language, ai.config.translateTo).includes(again)) this.translate(false, false, again);
      })
      .catch(() => {
        if (t === this.infoToken) this.info = null;
      });
  }

  leave() {
    // A translation of the article before stops: the model works for the one shown.
    if (this.translating) aiApi.stopTranslation();
    this.run++;
    this.infoToken++;
    this.shown = null;
    this.translating = false;
    this.info = null;
  }

  close() {
    this.leave();
    this.closed = true;
    this.unlisten?.();
  }

  command(name: string): boolean {
    if (name !== 'translate') return false;
    if (this.targets.length || this.shown) this.translate();
    else this.openMenu();
    return true;
  }

  private onPart(part: TranslationPart) {
    const detail = this.host.detail;
    const shown = this.shown;
    if (!this.translating || !shown || part.articleId !== detail?.id || part.full !== detail.showingFullText || part.lang !== shown.lang) return;
    shown.total = part.total;
    if (part.index == null) shown.title = part.text;
    else shown.paragraphs[part.index] = part.text;
  }

  /** The Translate button's menu: translate into either language, and the usual one. */
  openMenu() {
    if (!this.menuAnchor || !this.host.detail) return;
    const usual = ai.config.translateTo;
    store.openMenuAt(this.menuAnchor, [
      ...this.possible.map((lang) => ({
        label: lang === 'ar' ? 'Translate into Arabic (العربية)' : 'Translate into English',
        checked: this.shown?.lang === lang,
        action: () => this.translate(false, false, lang),
      })),
      ...(this.shown ? [{ label: 'Show the original', checked: false, action: () => this.translate() }] : []),
      { separator: true },
      { label: 'Usually translate into English', checked: usual === 'en', action: () => ai.save({ translateTo: 'en' }) },
      { label: 'Usually translate into Arabic', checked: usual === 'ar', action: () => ai.save({ translateTo: 'ar' }) },
    ]);
  }

  /** Shows the article translated into `lang` (the usual language for this article
   *  when none is given), or the original again. `again` asks the model anew;
   *  `keep` translates again in the same language, for other text. */
  async translate(again = false, keep = false, lang: TranslateLang | null = null) {
    const d = this.host.detail;
    if (!d) return;
    if (this.shown && !again && !keep && !lang) {
      if (this.translating) aiApi.stopTranslation();
      this.run++;
      this.shown = null;
      this.translating = false;
      ai.translated.delete(d.id);
      return;
    }
    const target = lang ?? this.shown?.lang ?? this.targets[0];
    if (!target) return;
    if (!ai.translateReady) return ai.openSettings();
    const run = ++this.run;
    ai.translated.set(d.id, target);
    this.shown = { title: null, paragraphs: [], total: 0, model: null, cut: false, lang: target };
    this.translating = true;
    try {
      const t = await aiApi.translate(d.id, d.showingFullText, again, target);
      if (run === this.run && this.host.detail?.id === d.id && this.shown) {
        this.shown = { title: t.title, paragraphs: t.paragraphs, total: t.paragraphs.length, model: t.model, cut: t.cut, lang: t.lang ?? target };
      }
    } catch (e) {
      if (run !== this.run || this.host.detail?.id !== d.id) return;
      this.shown = null;
      if (errorText(e) !== 'The translation was stopped') {
        ai.translated.delete(d.id);
        store.error(e);
      }
    } finally {
      if (run === this.run && this.host.detail?.id === d.id) this.translating = false;
    }
  }

  stop() {
    aiApi.stopTranslation();
    if (this.shown && this.shown.paragraphs.length === 0) this.shown = null;
    this.translating = false;
  }
}
