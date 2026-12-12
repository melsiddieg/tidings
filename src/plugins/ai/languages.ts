import type { TranslateLang } from './types';

/** The languages an article can be translated into, the usual one first. Into
 *  English: Chinese and Arabic articles. Into Arabic: every article not in Arabic,
 *  but only when Arabic is the usual language or the article is Chinese, so English
 *  readers do not get a Translate button on every English article. */
export function translationTargets(language: '' | 'zh' | 'ar', usual: TranslateLang): TranslateLang[] {
  const english = language === 'zh' || language === 'ar';
  const arabic = language !== 'ar' && (usual === 'ar' || language === 'zh');
  const all: TranslateLang[] = [...(english ? (['en'] as const) : []), ...(arabic ? (['ar'] as const) : [])];
  return all.sort((a, b) => Number(b === usual) - Number(a === usual));
}

/** Every language an article can be translated into, whatever the usual one: the
 *  Translate button's menu. English only for Chinese and Arabic articles (an English
 *  article would come back as it is); Arabic for everything not in Arabic. */
export function possibleTargets(language: '' | 'zh' | 'ar'): TranslateLang[] {
  return language === 'zh' ? ['en', 'ar'] : language === 'ar' ? ['en'] : ['ar'];
}
