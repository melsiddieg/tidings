// Fake backend for `npm run dev` in a normal browser (UI work only).
// It is loaded only in development and never ships in release builds.
import type { ArticleDetail, ArticleItem, Feed, Folder, ListQuery, Rule, SavedSearch, Scope, Settings } from './types';
import type { AiConfig, Brief, Translation, TranslationBlock } from '../plugins/ai/types';

type Handler = (p: unknown) => void;
const listeners = new Map<string, Set<Handler>>();

export function listen(event: string, handler: Handler): () => void {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event)!.add(handler);
  return () => listeners.get(event)?.delete(handler);
}

function emit(event: string, payload: unknown) {
  listeners.get(event)?.forEach((h) => h(payload));
}

const now = Math.floor(Date.now() / 1000);

const folders: Folder[] = [
  { id: 1, parentId: null, title: 'Technology', position: 0, expanded: true, pinned: 0 },
  { id: 2, parentId: null, title: 'World News', position: 1, expanded: true, pinned: 0 },
  { id: 3, parentId: null, title: 'Science', position: 2, expanded: false, pinned: 0 },
  { id: 4, parentId: 1, title: 'Linux & Free Software', position: 0, expanded: true, pinned: 0 },
];

function feed(id: number, folderId: number | null, title: string, url: string, extra: Partial<Feed> = {}): Feed {
  return {
    id, folderId, title, feedTitle: title, customTitle: null, url, siteUrl: url.replace(/\/feed.*|\/rss.*/, ''),
    description: null, position: 100 + id, iconVersion: null, updateInterval: null, retentionMode: null,
    retentionValue: null, fullText: false, paused: false, lastFetched: now - 600, lastSuccess: now - 600,
    lastError: null, unread: 0, total: 0, pinned: 0, feedType: 'article', typeOverride: null,
    detectedType: extra.feedType ?? 'article', local: false, createdAt: now - 86_400 * (40 - id * 2), newest: null, ...extra,
  };
}

const feeds: Feed[] = [
  feed(1, 1, 'Ars Technica', 'https://feeds.arstechnica.com/arstechnica/index'),
  feed(2, 1, 'The Verge', 'https://www.theverge.com/rss/index.xml'),
  feed(3, 4, 'LWN.net', 'https://lwn.net/headlines/rss'),
  feed(4, 4, 'Planet KDE', 'https://planet.kde.org/global/atom.xml'),
  feed(5, 2, 'BBC News · World', 'https://feeds.bbci.co.uk/news/world/rss.xml'),
  feed(6, 2, 'Al Jazeera', 'https://www.aljazeera.com/xml/rss/all.xml'),
  feed(7, 3, 'Quanta Magazine', 'https://www.quantamagazine.org/feed/'),
  feed(8, 3, 'NASA Image of the Day', 'https://www.nasa.gov/rss/image_of_the_day.rss'),
  feed(9, null, 'Daring Fireball', 'https://daringfireball.net/feeds/main'),
  feed(10, null, 'Julia Evans', 'https://jvns.ca/atom.xml', { lastError: 'The server took too long to respond' }),
  feed(11, null, 'LINUX Unplugged', 'https://feeds.fireside.fm/linuxunplugged/rss', { feedType: 'podcast' }),
  feed(12, 4, 'Tauri releases', 'https://github.com/tauri-apps/tauri/releases.atom', { feedType: 'code' }),
  feed(13, 4, 'Lobsters: rust', 'https://lobste.rs/t/rust.rss', { feedType: 'discussion' }),
  feed(14, null, 'Computerphile', 'https://www.youtube.com/feeds/videos.xml?channel_id=UC9-y-6csu5WGm29I7JiwpnA', { feedType: 'video' }),
  feed(15, null, 'Framasoft', 'https://framatube.org/feeds/videos.xml?videoChannelId=1', { feedType: 'video' }),
];

const TITLES = [
  'The quiet revolution in open-source hardware design',
  'Why your next laptop might run on a RISC-V chip',
  'Inside the team rebuilding the Linux scheduler from scratch',
  'KDE Plasma 6.4 brings smarter window tiling and HDR improvements',
  'Leaders meet in Geneva as ceasefire talks enter a third week',
  'A record harvest season, and the farmers who made it happen',
  'Mathematicians finally prove a 60-year-old conjecture about knots',
  'A spiral galaxy, seen edge-on, glows with newborn stars',
  'On the virtue of boring technology',
  'How DNS actually works, explained with comics',
  'The browser engines that power almost everything you read',
  'What the new EU rules mean for app stores',
  'Kernel 6.12 lands with real-time support merged at last',
  'Akregator turns 20: a look back at the KDE feed reader',
  'Satellite images show the scale of spring flooding',
  'Why the world’s oldest trees keep surprising scientists',
  'Quantum error correction passes an important milestone',
  'A small team, a big telescope, and a very long night',
  'Notes on writing software that lasts',
  'Debugging a mysterious network slowdown, step by step',
  'The economics of keeping old phones working',
  'Electric ferries are quietly changing how cities move',
  'GNOME and KDE agree on a shared notifications spec',
  'تقرير: الطاقة الشمسية تتصدر الاستثمارات الجديدة في المنطقة',
];

const AUTHORS = ['Jane Doe', 'Ahmed Yousif', 'Maria Garcia', 'Lee Chen', null, 'Sam Patel'];

function svgImage(hue: number, w = 1200, h = 675): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='hsl(${hue},70%,62%)'/><stop offset='1' stop-color='hsl(${(hue + 50) % 360},65%,40%)'/></linearGradient></defs><rect width='100%' height='100%' fill='url(#g)'/><circle cx='${w * 0.72}' cy='${h * 0.3}' r='${h * 0.18}' fill='rgba(255,255,255,.25)'/><path d='M0 ${h * 0.75} Q ${w * 0.3} ${h * 0.55} ${w * 0.6} ${h * 0.72} T ${w} ${h * 0.65} V ${h} H 0Z' fill='rgba(0,0,0,.18)'/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function body(title: string, i: number): string {
  if (/[؀-ۿ]/.test(title)) {
    return `<p>أظهرت بيانات جديدة أن مشاريع الطاقة الشمسية استحوذت على الحصة الأكبر من الاستثمارات في قطاع الطاقة خلال العام الماضي، مدفوعة بانخفاض التكاليف وتحسن كفاءة الألواح.</p><p>ويقول خبراء إن هذا التحول سيستمر خلال العقد المقبل، مع توسع شبكات النقل وتخزين الطاقة.</p><blockquote>«التحول لم يعد خيارًا، بل أصبح ضرورة اقتصادية»، قال أحد المحللين.</blockquote>`;
  }
  return `
<p>${title}. It is a story that started small and grew into something much larger than anyone expected. Over the past year, a handful of people have been working on it in the open, publishing their notes, their mistakes and their progress.</p>
<figure><img src="${svgImage((i * 47) % 360)}" alt=""><figcaption>An illustration of the idea. Images in Tidings are loaded through a private proxy.</figcaption></figure>
<p>The core idea is simple: <strong>do less, but do it well</strong>. Instead of chasing every new feature, the team focused on reliability, clear interfaces and documentation that people actually read. You can <a href="https://example.com/article-${i}">read the original announcement</a> for the full background.</p>
<h2>What changed</h2>
<ul><li>Startup time dropped by more than half.</li><li>Memory use is now predictable under load.</li><li>Configuration moved to a single, documented file.</li></ul>
<blockquote>“We stopped adding knobs and started removing them. Every option we removed made the software easier to trust.”</blockquote>
<p>For developers, the most visible change is the new API. A minimal example looks like this:</p>
<pre><code>let feed = reader.subscribe("https://example.com/feed.xml")?;
for article in feed.unread() {
    println!("{}", article.title);
}</code></pre>
<p>There is still work to do, and the roadmap is public. If you want to follow along, the project posts weekly updates, and of course it has an RSS feed.</p>`;
}

let articles: (ArticleItem & { html: string; full?: string; zh?: boolean })[] = [];
for (let i = 0; i < 64; i++) {
  const f = feeds[i % feeds.length];
  const title = TITLES[i % TITLES.length];
  articles.push({
    id: i + 1,
    feedId: f.id,
    title,
    url: f.id === 15 ? `https://framatube.org/w/mockPeerTubeVideo${String(i).padStart(5, '0')}` : f.feedType === 'video' ? `https://www.youtube.com/watch?v=mockvideo${i}` : `https://example.com/${f.id}/article-${i}`,
    author: AUTHORS[i % AUTHORS.length],
    excerpt: `${title}. It is a story that started small and grew into something much larger than anyone expected. Over the past year, a handful of people have been working on it in the open.`,
    // The first half spread over two days, the rest over about two months.
    published: i < 32 ? now - i * 5400 - (i % 3) * 1200 : now - (i - 30) * 2 * 86400,
    isRead: i > 9 && i % 3 !== 0,
    isStarred: i % 11 === 2,
    isNew: i < 4,
    hasEnclosure: f.feedType === 'podcast' || i % 13 === 5,
    thumb: i % 4 === 1 ? null : svgImage((i * 47) % 360, 160, 160),
    html: body(title, i),
  });
}

// A Chinese article, for the Translate button.
const ZH = [
  '开源软件正在改变人工智能的发展方式。越来越多的公司选择公开模型的权重，让研究人员可以在自己的电脑上运行它们。',
  '这种做法降低了门槛，也让隐私更有保障：数据不必离开用户的设备。',
  '不过，专家也提醒，开放并不等于安全。模型仍然需要仔细评估，才能用在重要的场合。',
];
const ZH_EN = [
  'Open-source software is changing how artificial intelligence develops. More and more companies choose to publish the weights of their models, so researchers can run them on their own computers.',
  'This lowers the barrier, and it also protects privacy better: the data does not have to leave the user’s device.',
  'Experts warn, however, that open does not mean safe. Models still need careful evaluation before they are used where it matters.',
];
articles.unshift({
  id: 65, feedId: 1, title: '开源模型改变人工智能的发展', url: 'https://example.com/1/zh-article', author: '李明',
  excerpt: ZH[0], published: now - 900, isRead: false, isStarred: false, isNew: true, hasEnclosure: false, thumb: null,
  // Images between the paragraphs, to check that a translation keeps them in place.
  html: `<p>${ZH[0]}</p><figure><img src="${svgImage(200, 1200, 500)}" alt="模型"></figure><p>${ZH[1]}</p><p><img src="${svgImage(20, 1200, 400)}" alt="设备">${ZH[2]}</p>`,
  zh: true,
});

// Two Arabic articles, for the language menu above the list.
const AR = [
  'تتجه شركات كثيرة إلى نشر نماذجها مفتوحة المصدر، حتى يتمكن الباحثون من تشغيلها على أجهزتهم.',
  'ويرى خبراء أن هذا يحمي خصوصية المستخدمين، لأن البيانات لا تغادر الجهاز.',
];
for (const [i, title] of ['الذكاء الاصطناعي يغير طريقة عملنا', 'حلقة جديدة عن تاريخ الخط العربي'].entries()) {
  articles.unshift({
    id: 66 + i, feedId: i === 0 ? 1 : 2, title, url: `https://example.com/ar-${i}`, author: 'سارة',
    excerpt: AR[i], published: now - 1800 - i * 3600, isRead: false, isStarred: false, isNew: false, hasEnclosure: false, thumb: null,
    html: AR.map((p) => `<p>${p}</p>`).join(''),
  });
}

/** language::detect, simplified: by the writing system only. */
function mockLanguage(a: ArticleItem): string {
  const text = `${a.title} ${a.excerpt ?? ''}`;
  return /[\u0600-\u06FF]/.test(text) ? 'ar' : /[\u4E00-\u9FFF]/.test(text) ? 'zh' : 'en';
}

/** translate::layout, simplified: paragraphs in order and the images between them. */
function mockLayout(html: string): TranslationBlock[] {
  let index = 0;
  return [...html.matchAll(/<img[^>]*>|<p>(?:<img[^>]*>)?[^<]+<\/p>/g)].flatMap((m): TranslationBlock[] => {
    const image = m[0].match(/<img[^>]*>/)?.[0];
    const text = m[0].startsWith('<p>') ? [{ kind: 'text', index: index++ } as const] : [];
    return image ? [{ kind: 'image', html: image }, ...text] : text;
  });
}

let settings: Settings = {
  refreshInterval: 60, refreshOnStartup: true, retentionMode: 'count', retentionCount: 1000, retentionDays: 90,
  loadImages: true, stripTracking: true, httpsOnly: false, proxy: '',
  userAgent: 'Mozilla/5.0 (compatible; Tidings/0.1; feed reader)', markReadDelay: 0, linkTarget: 'tab',
  theme: 'system', accent: 'ember', readerFont: 'serif', readerSize: 18, viewMode: 'widescreen', dockBadge: true,
  concurrency: 6, videoPlayer: '', plugins: ['ai'],
};

/** plugins::ALL. The demo starts with Local AI on. */
const PLUGINS = [
  {
    id: 'ai',
    name: 'Local AI',
    description: 'Briefs that summarize the articles the list shows, and translations of articles into English or Arabic, written by a language model on this computer or your local network.',
    privacy: 'Sends the model server you choose the titles, feed names, dates and short excerpts of the articles in a brief, or the text of the article you translate. Only servers on this computer or your local network are allowed, never the internet.',
  },
];
let aiConfig: AiConfig = { provider: 'ollama', endpoint: '', model: 'qwen3:4b', translateModel: '', translateTo: 'en' };

/** plugins::require */
function requirePlugin(id: string) {
  if (!settings.plugins.includes(id)) throw `${PLUGINS.find((p) => p.id === id)?.name} is off. Turn it on in Settings → Plugins.`;
}

function counts() {
  for (const f of feeds) {
    f.unread = articles.filter((a) => a.feedId === f.id && !a.isRead).length;
    f.total = articles.filter((a) => a.feedId === f.id).length;
    f.newest = articles.filter((a) => a.feedId === f.id).reduce<number | null>((n, a) => Math.max(n ?? 0, a.published), null);
  }
}

function inScope(a: ArticleItem, scope: Scope): boolean {
  if (scope.kind === 'all') return true;
  if (scope.kind === 'starred') return a.isStarred;
  if (scope.kind === 'feed') return a.feedId === scope.id;
  if (scope.kind === 'type') return feeds.find((f) => f.id === a.feedId)?.feedType === scope.type;
  const ids = new Set<number>([scope.id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const f of folders) if (f.parentId != null && ids.has(f.parentId) && !ids.has(f.id)) { ids.add(f.id); grew = true; }
  }
  const folderId = feeds.find((f) => f.id === a.feedId)?.folderId;
  return folderId != null && ids.has(folderId);
}

function inRange(a: ArticleItem, since?: number | null, until?: number | null): boolean {
  return (since == null || a.published >= since) && (until == null || a.published < until);
}

function query(q: ListQuery) {
  const words = q.query.toLowerCase().split(/\s+/).filter(Boolean);
  return articles
    .filter((a) => inScope(a, q.scope))
    .filter((a) => (q.filter === 'unread' ? !a.isRead : q.filter === 'new' ? a.isNew : q.filter === 'starred' ? a.isStarred : true))
    .filter((a) => words.every((w) => `${a.title} ${a.excerpt}`.toLowerCase().includes(w)))
    .filter((a) => inRange(a, q.since, q.until))
    .filter((a) => !q.feedType || feeds.find((f) => f.id === a.feedId)?.feedType === q.feedType)
    .filter((a) => !q.language || mockLanguage(a) === q.language)
    .sort((a, b) => (q.oldestFirst ? a.published - b.published : b.published - a.published))
    .slice(q.offset, q.offset + q.limit);
}

function detail(a: (typeof articles)[number], full = false, images = settings.loadImages): ArticleDetail {
  let html = full && a.full ? a.full : a.html;
  let blocked = 0;
  if (!images) {
    blocked = (html.match(/<img/g) ?? []).length;
    html = html.replace(/<img[^>]*>/g, '');
  }
  return {
    id: a.id, feedId: a.feedId, title: a.title, url: a.url, author: a.author, published: a.published,
    isRead: a.isRead, isStarred: a.isStarred, isNew: a.isNew, html, blockedImages: blocked,
    showingFullText: full && !!a.full, hasFullText: !!a.full,
    enclosureUrl: a.hasEnclosure ? 'https://aphid.fireside.fm/d/1437767933/c91b88f1-e824-4815-bcb8-5227818d6010/280ea95c-b8fc-4dcd-8563-0b3342ac2a54.mp3' : null,
    enclosureType: a.hasEnclosure ? 'audio/mpeg' : null,
  };
}

let searches: SavedSearch[] = [
  { id: 1, title: 'Unread Linux news', state: JSON.stringify({ scope: { kind: 'folder', id: 4 }, filter: 'unread', query: '', dateRange: { preset: 'any' }, typeFilter: null }) },
];

/** Filter rules: a simplified version of rules.rs (any phrase, as a whole word). */
let rules: Rule[] = [{ id: 1, enabled: true, feedId: null, folderId: null, field: 'title', words: 'sponsored, crypto*', action: 'delete', hits: 3 }];
function ruleMatches(r: Rule): typeof articles {
  const phrases = r.words.toLowerCase().split(/[,，]/).map((p) => p.trim()).filter(Boolean);
  const test = (text: string) =>
    phrases.some((p) => new RegExp(`(^|\\W)${p.replace(/\*$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${p.endsWith('*') ? '' : '(\\W|$)'}`, 'i').test(text));
  return articles.filter((a) => {
    if (r.feedId != null && a.feedId !== r.feedId) return false;
    if (r.folderId != null && !inScope(a, { kind: 'folder', id: r.folderId })) return false;
    if (r.action !== 'star' && a.isStarred) return false;
    if (r.action === 'read' && a.isRead) return false;
    const text = r.field === 'title' ? a.title : r.field === 'text' ? `${a.title} ${a.html.replace(/<[^>]+>/g, ' ')}` : r.field === 'author' ? a.author ?? '' : a.url ?? '';
    return test(text);
  });
}

/** The fake model translates one paragraph every 700 ms. Stop and new translations end the one that runs. */
let translationRun = 0;
const ZH_AR = [
  'تغيّر البرمجيات مفتوحة المصدر طريقة تطوّر الذكاء الاصطناعي. تختار شركات أكثر فأكثر نشر أوزان نماذجها، فيستطيع الباحثون تشغيلها على حواسيبهم.',
  'هذا يخفّض العتبة، ويحمي الخصوصية أيضاً: لا تحتاج البيانات إلى مغادرة جهاز المستخدم.',
  'لكن الخبراء يحذّرون من أن الانفتاح لا يعني الأمان. ما زالت النماذج تحتاج إلى تقييم دقيق قبل استخدامها حيث يهمّ الأمر.',
];

async function mockTranslate(id: number, full: boolean, lang: 'en' | 'ar'): Promise<Translation> {
  const run = ++translationRun;
  const a = articles.find((x) => x.id === id);
  if (!a) throw 'Article not found';
  const arabic = mockLanguage(a) === 'ar';
  if (lang === 'en' && !a.zh && !arabic) throw 'This article is already in English';
  const model = aiConfig.translateModel || aiConfig.model;
  // An English article into Arabic: one sentence per paragraph of the article.
  const count = a.zh ? ZH_EN.length : mockLayout(a.html).filter((b) => b.kind === 'text').length;
  const paragraphs = a.zh
    ? lang === 'ar' ? ZH_AR : ZH_EN
    : arabic
      ? Array.from({ length: count }, (_, i) => `This is the English translation of paragraph ${i + 1}, written by the local model.`)
      : Array.from({ length: count }, (_, i) => `هذه ترجمة الفقرة ${i + 1} من المقال إلى العربية، كتبها النموذج المحلي.`);
  const title =
    lang === 'ar'
      ? a.zh ? 'النماذج المفتوحة تغيّر تطوّر الذكاء الاصطناعي' : `ترجمة: ${a.title}`
      : arabic ? 'Translated from Arabic' : 'Open models change how AI develops';
  await wait(500);
  if (run !== translationRun) throw 'The translation was stopped';
  emit('translation-part', { articleId: id, full, lang, index: null, total: paragraphs.length, text: title });
  for (let i = 0; i < paragraphs.length; i++) {
    await wait(500);
    if (run !== translationRun) throw 'The translation was stopped';
    emit('translation-part', { articleId: id, full, lang, index: i, total: paragraphs.length, text: paragraphs[i] });
  }
  return { title, paragraphs, model, cut: false, lang };
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
let nextId = 1000;

/** Briefs written by the fake local model. */
const briefs: Brief[] = [];

function mockBrief(q: ListQuery, title: string): Brief {
  const picked = query({ ...q, offset: 0, limit: 300 });
  if (picked.length === 0) throw 'There are no articles to brief here.';
  const source = (a: (typeof articles)[number]) => ({
    id: a.id, feedId: a.feedId, feed: feeds.find((f) => f.id === a.feedId)?.title ?? '', title: a.title, published: a.published,
  });
  const ids = picked.map((a) => a.id);
  const brief: Brief = {
    id: nextId++, createdAt: Math.floor(Date.now() / 1000), title, model: aiConfig.model || 'qwen3:4b', query: q,
    sections: [
      { title: 'The main story', points: [
        { text: `${picked[0].title}. Several outlets covered it, with more detail expected later today.`, sources: ids.slice(0, 2) },
        { text: 'Reactions were mixed; the articles disagree on what happens next.', sources: ids.slice(1, 3) },
      ] },
      { title: 'Also in the news', points: picked.slice(2, 5).map((a) => ({ text: `${a.title}.`, sources: [a.id] })) },
    ].filter((s) => s.points.length > 0),
    sources: picked.slice(0, 5).map(source),
    articlesUsed: picked.length, articlesTotal: picked.length, seconds: 4.2,
  };
  briefs.unshift(brief);
  return brief;
}

export async function invoke(cmd: string, args: Record<string, any> = {}): Promise<unknown> {
  await wait(30);
  switch (cmd) {
    case 'get_tree':
      counts();
      return structuredClone({ folders, feeds, starred: articles.filter((a) => a.isStarred).length });
    case 'get_counts':
      counts();
      return { feeds: feeds.map((f) => [f.id, f.unread]), starred: articles.filter((a) => a.isStarred).length };
    case 'list_articles':
      return query(args.query).map(({ html: _h, full: _f, ...item }) => ({ ...item, thumb: settings.loadImages ? item.thumb : null }));
    case 'list_articles_full':
      return query(args.query).map((a) => detail(a, false, args.loadImages));
    case 'get_article': {
      const a = articles.find((x) => x.id === args.id);
      if (!a) throw 'Article not found';
      return detail(a, !!args.fullText, args.loadImages ?? settings.loadImages);
    }
    case 'fetch_full_text': {
      await wait(700);
      const a = articles.find((x) => x.id === args.id)!;
      a.full = a.html + '<h2>More from the full article</h2><p>This paragraph was extracted from the web page in reader mode. In the real app, Tidings downloads the page in Rust, keeps only the article text and removes everything else.</p>';
      return detail(a, true, args.loadImages ?? settings.loadImages);
    }
    case 'read_url':
      await wait(600);
      return {
        url: args.url, title: 'A page opened in reader mode', byline: 'By A. Writer', siteName: new URL(args.url).hostname,
        excerpt: null, published: new Date().toISOString(), dir: null, blockedImages: 0,
        html: '<p>This is how a linked web page looks in a reader tab. No scripts run, no cookies are stored and trackers never see you.</p>' + body('Reader mode', 3),
      };
    case 'set_read':
      for (const a of articles) if (args.ids.includes(a.id)) { a.isRead = args.read; if (args.read) a.isNew = false; }
      return null;
    case 'set_starred': {
      const a = articles.find((x) => x.id === args.id);
      if (a) a.isStarred = args.starred;
      return null;
    }
    case 'mark_all_read': {
      let n = 0;
      const typed = (a: ArticleItem) => !args.feedType || feeds.find((f) => f.id === a.feedId)?.feedType === args.feedType;
      const inLanguage = (a: ArticleItem) => !args.language || mockLanguage(a) === args.language;
      for (const a of articles) if (inScope(a, args.scope) && inRange(a, args.since, args.until) && typed(a) && inLanguage(a) && !a.isRead) { a.isRead = true; n++; }
      return n;
    }
    case 'delete_articles':
      articles = articles.filter((a) => !args.ids.includes(a.id));
      return null;
    case 'discover_feeds':
      await wait(500);
      if (!String(args.url).includes('.')) throw 'This is not a valid web address';
      {
        const host = String(args.url).replace(/^https?:\/\//, '').split(/[/:]/)[0];
        const local = /^(192\.168\.|10\.|127\.)|\.(local|lan)$/.test(host);
        if (local && !args.allowLocal) throw `local-network:${host}`;
        // A public page that names a feed on the local network.
        if (host === 'evil.example') return [{ url: 'http://192.168.1.1/feed', title: 'Router', kind: 'RSS', local: true }];
        // A public Telegram channel (telegram.rs).
        const channel = String(args.url).match(/(?:t|telegram)\.me\/(?:s\/)?([A-Za-z]\w{2,31})/);
        if (channel) return [{ url: `https://t.me/s/${channel[1]}`, title: channel[1], kind: 'Telegram', local: false }];
        // discover::site_feeds: a GitHub project has two feeds.
        const repo = String(args.url).match(/github\.com\/([\w-]+)\/([\w.-]+)/);
        if (repo) {
          return [
            { url: `https://github.com/${repo[1]}/${repo[2]}/releases.atom`, title: `Release notes from ${repo[2]}`, kind: 'Atom', local: false },
            { url: `https://github.com/${repo[1]}/${repo[2]}/commits.atom`, title: `Recent Commits to ${repo[2]}:main`, kind: 'Atom', local: false },
          ];
        }
        return [{ url: `${local ? 'http' : 'https'}://${String(args.url).replace(/^https?:\/\//, '')}/feed.xml`, title: 'Example Blog', kind: 'RSS', local }];
      }
    case 'add_feed': {
      if (/\/\/(192\.168\.|10\.|127\.)/.test(args.url) && !args.allowLocal) throw `local-network:${new URL(args.url).hostname}`;
      const id = ++nextId;
      feeds.push(feed(id, args.folderId ?? null, args.title ?? 'New feed', args.url, { createdAt: Math.floor(Date.now() / 1000) }));
      setTimeout(() => emit('feed-updated', { feedId: id, newArticles: 0, error: null }), 800);
      return id;
    }
    case 'update_feed': {
      const f = feeds.find((x) => x.id === args.id)!;
      Object.assign(f, args.patch, {
        title: args.patch.customTitle || f.feedTitle,
        feedType: args.patch.typeOverride ?? f.detectedType,
      });
      return null;
    }
    case 'set_feed_type': {
      const valid = ['podcast', 'video', 'code', 'discussion', 'newsletter', 'article'];
      if (args.feedType != null && !valid.includes(args.feedType)) throw 'Unknown feed type';
      const changed = feeds.filter((f) => args.ids.includes(f.id));
      for (const f of changed) Object.assign(f, { typeOverride: args.feedType, feedType: args.feedType ?? f.detectedType });
      return changed.length;
    }
    case 'delete_feed':
      feeds.splice(feeds.findIndex((f) => f.id === args.id), 1);
      articles = articles.filter((a) => a.feedId !== args.id);
      return null;
    case 'move_feed':
    case 'move_folder': {
      type Ref = { kind: 'feed' | 'folder'; id: number };
      const isFeed = cmd === 'move_feed';
      const parent = (isFeed ? args.folderId : args.parentId) ?? null;
      const moving = isFeed ? feeds.find((f) => f.id === args.id)! : folders.find((f) => f.id === args.id)!;
      if (isFeed) (moving as Feed).folderId = parent;
      else (moving as Folder).parentId = parent;
      const siblings: { ref: Ref; item: { position: number } }[] = [
        ...folders.filter((f) => f.parentId === parent).map((f) => ({ ref: { kind: 'folder' as const, id: f.id }, item: f })),
        ...feeds.filter((f) => f.folderId === parent).map((f) => ({ ref: { kind: 'feed' as const, id: f.id }, item: f })),
      ]
        .filter((x) => !(x.ref.kind === (isFeed ? 'feed' : 'folder') && x.ref.id === args.id))
        .sort((a, b) => a.item.position - b.item.position);
      const before: Ref | null = args.before ?? null;
      const at = before ? siblings.findIndex((x) => x.ref.kind === before.kind && x.ref.id === before.id) : -1;
      siblings.splice(at < 0 ? siblings.length : at, 0, { ref: { kind: isFeed ? 'feed' : 'folder', id: args.id }, item: moving });
      siblings.forEach((x, i) => (x.item.position = i));
      return null;
    }
    case 'set_pinned': {
      const t = args.item.kind === 'feed' ? feeds.find((f) => f.id === args.item.id) : folders.find((f) => f.id === args.item.id);
      if (t) t.pinned = args.pinned ? Math.floor(Date.now() / 1000) : 0;
      return null;
    }
    case 'create_folder':
      folders.push({ id: ++nextId, parentId: args.parentId ?? null, title: args.title, position: 999, expanded: true, pinned: 0 });
      return nextId;
    case 'rename_folder':
      folders.find((f) => f.id === args.id)!.title = args.title;
      return null;
    case 'delete_folder':
      folders.splice(folders.findIndex((f) => f.id === args.id), 1);
      return null;
    case 'set_folder_expanded':
      folders.find((f) => f.id === args.id)!.expanded = args.expanded;
      return null;
    case 'set_folders_expanded':
      for (const f of folders) if (!args.ids || args.ids.includes(f.id)) f.expanded = args.expanded;
      return null;
    case 'delete_items':
    case 'delete_all_subscriptions': {
      const before = feeds.length;
      const items: { kind: string; id: number }[] =
        cmd === 'delete_items' ? args.items : [...feeds.map((f) => ({ kind: 'feed', id: f.id })), ...folders.map((f) => ({ kind: 'folder', id: f.id }))];
      const gone = new Set(items.filter((i) => i.kind === 'folder').map((i) => i.id));
      for (let grew = true; grew; ) {
        grew = false;
        for (const f of folders) if (f.parentId != null && gone.has(f.parentId) && !gone.has(f.id)) { gone.add(f.id); grew = true; }
      }
      const feedIds = new Set(items.filter((i) => i.kind === 'feed').map((i) => i.id));
      for (const f of feeds) if (f.folderId != null && gone.has(f.folderId)) feedIds.add(f.id);
      for (let i = feeds.length - 1; i >= 0; i--) if (feedIds.has(feeds[i].id)) feeds.splice(i, 1);
      for (let i = folders.length - 1; i >= 0; i--) if (gone.has(folders[i].id)) folders.splice(i, 1);
      articles = articles.filter((a) => !feedIds.has(a.feedId));
      return before - feeds.length;
    }
    case 'refresh_feeds': {
      const total = args.feedIds?.length ?? feeds.length;
      let done = 0;
      emit('refresh-progress', { done, total });
      const tick = setInterval(() => {
        done++;
        emit('refresh-progress', { done, total });
        if (done >= total) clearInterval(tick);
      }, 180);
      return total;
    }
    case 'preview_opml':
      return {
        fileName: 'feedly-export.opml', inFile: 64, newFeeds: 11, subscribed: 52, repeated: 2, invalid: 1,
        newTitles: ['Simon Willison', 'Latent Space', 'Hacker News: Front Page', 'The Pragmatic Engineer', 'Stratechery', 'Interconnects', 'Import AI', 'One Useful Thing'],
        moveCount: 9,
        moves: [
          { title: 'LWN.net', from: 'Technology / Linux & Free Software', to: 'Linux' },
          { title: 'Planet KDE', from: 'Technology / Linux & Free Software', to: 'Linux' },
          { title: 'Ars Technica', from: 'Technology', to: 'News / Tech' },
          { title: 'The Verge', from: 'Technology', to: 'News / Tech' },
          { title: 'BBC News · World', from: 'World News', to: 'News' },
          { title: 'Al Jazeera', from: 'World News', to: 'News' },
          { title: 'Daring Fireball', from: 'No folder', to: 'Blogs' },
          { title: 'Julia Evans', from: 'No folder', to: 'Blogs' },
        ],
        newFoldersKeep: 2, newFoldersFile: 5,
      };
    case 'import_opml':
      await wait(500);
      return { feeds: 11, folders: args.layout === 'file' ? 5 : 2, moved: args.layout === 'file' ? 9 : 0, skipped: 55 };
    case 'cancel_opml_import':
      return null;
    case 'export_opml':
      return null;
    case 'backup':
      await wait(600);
      return '~/Documents/tidings-backup.tidings';
    case 'choose_backup': {
      const live = articles;
      return {
        fileName: 'tidings-backup-2026-11-20.tidings',
        createdAt: now - 86_400,
        version: '0.10.0',
        folders: folders.length,
        feeds: feeds.length,
        articles: live.length,
        unread: live.filter((a) => !a.isRead).length,
        starred: live.filter((a) => a.isStarred).length,
        rules: rules.length,
        searches: searches.length,
        localFeeds: ['nas.local:8080'],
        proxyNow: settings.proxy,
        proxyAfter: settings.proxy || 'socks5h://127.0.0.1:9050',
        offline: null,
      };
    }
    case 'restore_backup':
      await wait(1500);
      return { previous: '~/Library/Application Support/org.tidings.reader/tidings-before-restore.db', offline: null };
    case 'export_starred':
      if (!articles.some((a) => a.isStarred)) throw 'There are no starred articles to export';
      await wait(400);
      return `~/Documents/tidings-starred.${args.format === 'markdown' ? 'md' : 'html'}`;
    case 'get_settings':
      return { ...settings };
    case 'save_settings':
      settings = { ...args.settings, plugins: PLUGINS.map((p) => p.id).filter((id) => args.settings.plugins.includes(id)) };
      // plugins::stop
      if (!settings.plugins.includes('ai')) translationRun++;
      return { ...settings };
    case 'open_external':
      window.open(args.url, '_blank', 'noopener');
      return null;
    case 'video_player':
      return { name: 'mpv', path: '/usr/bin/mpv' };
    case 'play_video':
      return null;
    case 'check_components':
    case 'check_components_online': {
      const online = cmd === 'check_components_online';
      if (online) await new Promise((r) => setTimeout(r, 900));
      return [
        { id: 'tidings', name: 'Tidings', version: '0.8.0', detail: 'built 2026-11-09', status: online ? 'ok' : 'ok', message: online ? 'This is the newest release.' : 'Built recently.', command: null, link: null },
        {
          id: 'yt-dlp', name: 'yt-dlp', version: '2026.03.17', detail: '/usr/bin/yt-dlp', status: online ? 'update' : 'old',
          message: online
            ? 'yt-dlp 2026.10.26 is out. Update it with your package manager. Distribution packages are often months behind YouTube; a copy from pipx (pipx install yt-dlp) is newer, and Tidings prefers the newest.'
            : 'This version is 7 months old, and YouTube often breaks older versions. Update it with your package manager.',
          command: 'sudo apt update && sudo apt upgrade yt-dlp', link: null,
        },
        {
          id: 'webkit', name: 'WebKitGTK', version: '2.52.5', detail: 'from your system', status: online ? 'update' : 'ok',
          message: online ? 'This version has security holes fixed in 2.54.0 (WSA-2026-0006, 29 SEPTEMBER 2026). Install your system\'s updates:' : 'One series behind the newest. Your system may still be catching up.',
          command: online ? 'sudo apt update && sudo apt upgrade' : null, link: online ? 'https://webkitgtk.org/security/WSA-2026-0006.html' : null,
        },
      ];
    }
    case 'plugins':
      return PLUGINS.map((p) => ({ ...p, on: settings.plugins.includes(p.id) }));
    case 'ai_config':
      requirePlugin('ai');
      return { ...aiConfig };
    case 'save_ai_config':
      requirePlugin('ai');
      aiConfig = { ...args.config };
      return { ...aiConfig };
    case 'ai_models':
      requirePlugin('ai');
      await wait(300);
      return aiConfig.provider === 'ollama' ? ['llama3.2:latest', 'qwen3:4b'] : ['qwen3-4b-instruct-2507'];
    case 'make_brief':
      requirePlugin('ai');
      await wait(2500);
      return structuredClone(mockBrief(args.query, args.title));
    case 'feed_activity':
      return feeds.map((f) => {
        const mine = articles.filter((a) => a.feedId === f.id);
        // Daring Fireball has gone quiet in this demo.
        const newest = f.id === 9 ? now - 300 * 86400 : mine.length ? Math.max(...mine.map((a) => a.published)) : null;
        return { feedId: f.id, newest, articles: mine.length };
      });
    case 'count_articles':
      return query({ ...args.query, offset: 0, limit: 100000 }).length;
    case 'language_counts': {
      const rows = new Map<string, { language: string; total: number; unread: number }>();
      for (const a of query({ ...args.query, filter: 'all', query: '', since: null, until: null, language: null, offset: 0, limit: 100000 })) {
        const code = mockLanguage(a);
        const row = rows.get(code) ?? { language: code, total: 0, unread: 0 };
        row.total++;
        if (!a.isRead) row.unread++;
        rows.set(code, row);
      }
      return [...rows.values()].sort((x, y) => y.total - x.total || x.language.localeCompare(y.language));
    }
    case 'list_searches':
      return structuredClone(searches);
    case 'save_search': {
      const s = { id: ++nextId, title: String(args.title).trim(), state: args.search };
      searches.push(s);
      return structuredClone(s);
    }
    case 'rename_search':
      searches = searches.map((s) => (s.id === args.id ? { ...s, title: String(args.title).trim() } : s));
      return null;
    case 'delete_search':
      searches = searches.filter((s) => s.id !== args.id);
      return null;
    case 'list_rules':
      return structuredClone(rules);
    case 'save_rule': {
      const rule = { ...args.rule, words: String(args.rule.words).split(/[,，]/).map((p: string) => p.trim()).filter(Boolean).join(', ') };
      if (!rule.words) throw 'Enter the words the rule looks for';
      if (rule.id === 0) rules.push({ ...rule, id: ++nextId, hits: 0 });
      else rules = rules.map((r) => (r.id === rule.id ? { ...rule, hits: r.hits } : r));
      return structuredClone(rules.find((r) => r.id === (rule.id || nextId)));
    }
    case 'delete_rule':
      rules = rules.filter((r) => r.id !== args.id);
      return null;
    case 'count_rule_matches':
      await wait(150);
      return ruleMatches(args.rule).length;
    case 'apply_rule': {
      const rule = rules.find((r) => r.id === args.id)!;
      const hit = ruleMatches(rule);
      for (const a of hit) {
        if (rule.action === 'read') a.isRead = true;
        if (rule.action === 'star') a.isStarred = true;
      }
      if (rule.action === 'delete') articles = articles.filter((a) => !hit.includes(a));
      rule.hits += hit.length;
      return hit.length;
    }
    case 'translation_info': {
      requirePlugin('ai');
      const a = articles.find((x) => x.id === args.id);
      if (!a) throw 'Article not found';
      const d = detail(a, !!args.fullText, args.loadImages);
      return { language: a.zh ? 'zh' : mockLanguage(a) === 'ar' ? 'ar' : '', layout: mockLayout(d.html) };
    }
    case 'translate_article':
      requirePlugin('ai');
      return mockTranslate(args.id, !!args.fullText, args.lang ?? aiConfig.translateTo);
    case 'stop_translation':
      translationRun++;
      return null;
    case 'briefs':
      requirePlugin('ai');
      return briefs.map(({ id, createdAt, title, model }) => ({ id, createdAt, title, model }));
    case 'brief':
      requirePlugin('ai');
      return structuredClone(briefs.find((b) => b.id === args.id) ?? null);
    case 'delete_brief':
      requirePlugin('ai');
      briefs.splice(briefs.findIndex((b) => b.id === args.id), 1);
      return null;
    case 'audio_stream':
      await new Promise((r) => setTimeout(r, 600));
      return { url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', mime: 'audio/mpeg', duration: 372 };
    case 'peertube_video':
      return { title: 'What is PeerTube?', url: 'https://example.com/what-is-peertube-720.mp4', label: '720p', duration: 114 };
    case 'search_peertube':
      return [
        { title: `${args.query} (mirror)`, url: 'https://tube.example/videos/watch/9c9de5e8-0a1e-484a-b099-e80766180a6d', channel: 'Mirrors', host: 'tube.example', duration: 754, thumbnail: svgImage(200, 160, 90), published: null },
        { title: 'A different video with a similar title', url: 'https://video.example/w/kkGMgK9ZtnKfYAgnEtQxbv', channel: 'Someone else', host: 'video.example', duration: 61, thumbnail: null, published: null },
      ];
    case 'set_badge':
      return null;
    case 'app_info':
      return { version: '0.1.0', dataDir: '~/Library/Application Support/org.tidings.reader', platform: 'web' };
  }
  throw `Unknown command ${cmd}`;
}
