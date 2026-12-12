# Changelog

All notable changes to Tidings are listed here. Versions follow
[Semantic Versioning](https://semver.org): MAJOR.MINOR.PATCH.

## [Unreleased]

### Added
- A GitHub Actions workflow (`BSD`) that builds and tests Tidings in FreeBSD 15 and
  OpenBSD 8.0 virtual machines and keeps the tarballs as workflow artifacts. A run takes
  15 to 30 minutes.

## [0.17.0] - 2026-12-11

### Changed
- AI briefs and translations are now the **Local AI** plugin, in the new Settings →
  Plugins section. Plugins are part of Tidings but do nothing until you turn them on;
  each shows what it does and what it sends where. Turning Local AI off removes the
  brief and Translate buttons, closes brief tabs and stops a translation under way. If
  you had chosen a model server before, Local AI stays on and keeps its settings.
- A backup no longer carries the model server and models: plugins and their settings
  stay as they are on this computer when you restore, and a backup never turns a
  plugin on.

### Security
- serde_json, which reads JSON Feeds, model server answers and backups, is updated
  from 1.0.154 to 1.0.157. Before 1.0.157, crafted JSON could get past its nesting
  limit and overflow the stack, which ends the app (RUSTSEC-2026-0650). The other two
  advisories fixed in this update (RUSTSEC-2026-0649, RUSTSEC-2026-0659) do not
  apply to the JSON Tidings reads.

## [0.16.2] - 2026-12-01

### Fixed
- Adding a YouTube channel or video by its page address failed with "http2 error:
  stream error detected: unspecific protocol error detected". YouTube's pages now
  send about 19 KB of headers, and the HTTP library Tidings uses refused more than
  16 KB over HTTP/2. Tidings now accepts up to 256 KB, as Chrome does. Existing
  YouTube feeds were not affected: the feed server sends small headers.

## [0.16.1] - 2026-11-28

### Changed
- A feed that has never loaded, such as a new feed whose server failed at the first
  try, is tried again after 5 minutes instead of at its usual interval (an hour by
  default). The wait then doubles (5, 5, 10, 20, 40 minutes) until it reaches the
  usual interval. Feeds that have loaded before keep their interval.
- When YouTube's feed server answers HTTP 503, another 5xx or 404, the error says
  that the fault is on YouTube's side and that Tidings tries again, instead of "The
  server had an error (HTTP 503)". YouTube's feed server refuses channels that exist
  for hours at a time, often many at once.

## [0.16.0] - 2026-11-23

### Added
- A language filter above the list, in folders, feed types (Podcasts, Articles, ...),
  All articles and Starred: when the list holds articles in more than one language, a
  menu shows one language at a time, with unread counts. Tidings works out each
  article's language on this computer from its title and excerpt, by the writing system
  and, for Latin letters, by common words. An article that shows no language (a release
  called "v2.4.1") goes with the usual language of its feed, else the language the feed
  declares, else Other. "Mark all as read", briefs and saved searches follow it.

### Changed
- Upgrading works out the language of every stored article once, at the first start:
  about a second for 45,000 articles.

### Fixed
- The line under the list title showed "Podcasts ·12 unread" without a space after
  the dot.

## [0.15.1] - 2026-11-23

### Changed
- The Translate button has an arrow that opens a language menu: translate this article
  into English or Arabic, or show the original, and choose the usual language. The
  button shows the usual language ("Translate · AR"), and on an article that is already
  in it, the button opens the menu. Before, Arabic had to be chosen in Settings first,
  and English articles showed no Translate button at all.

### Fixed
- Podcasts behind many tracking redirects play again, such as Team Coco's (Conan
  O'Brien Needs A Friend). Their audio links pass through four trackers, the first
  one Podroll (`pdrl.fm`), before Simplecast's own redirects: up to nine in all, and
  the media proxy allowed five, so every episode failed with "too many redirects".
  Tidings now removes Podroll, `play.podtrac.com`, `swap.fm` and `pdcn.co` prefixes
  like the trackers it already knew, and allows ten redirects for audio, video and
  images.
- The media proxy asks again once when a host does not answer within 20 seconds,
  sends a request around in circles, or closes the connection before any data;
  when the connection closes partway, it keeps what came and asks for the rest.
  Simplecast's ad server does each of these at times.

### Security
- cookie 0.18.3 (RUSTSEC-2026-0594: nonces of private cookies can repeat in a process
  that forks). Tidings uses neither private cookies nor `fork()`; Tauri uses the crate
  only for its cookie types.

## [0.15.0] - 2026-11-22

### Added
- Public Telegram channels as feeds. Paste a channel's `t.me` link (or a link to one of
  its posts) in Add Feed. Telegram has no feeds, so Tidings reads the channel's public
  web preview at `t.me/s/name`, which needs no account: the 20 newest posts at each
  refresh, with text, photos, links, forwarded-from names and the channel's photo as
  its icon. Videos show their picture and a link to watch them on Telegram. Channels
  that are private or turned the preview off get a clear error.
- Translation into Arabic. Settings → Local AI → **Translate into** chooses English (as
  before: Chinese articles, and now Arabic ones too) or Arabic (every article that is not
  in Arabic: English, Chinese and others). The Arabic text is shown right to left, with
  the article's images in place. Under a translation, a link switches to the other
  language where it fits, such as a Chinese article into Arabic. Translations are kept
  per language; the ones made before stay as English translations.

## [0.14.1] - 2026-11-22

### Fixed
- Feeds with an empty text element are read instead of failing as a whole. A YouTube
  channel with a video that has no description (an empty `<media:description>`)
  failed every refresh with "Could not read the feed: unable to parse feed: missing
  text at position …", and so did Atom feeds with an empty `<title>`, `<summary>` or
  `<content>`. This is a bug in feed-rs 3.0, the feed parser; when it refuses a feed
  for this reason, Tidings now removes the empty elements and reads it again. Feeds
  that parsed before are read exactly as before.

## [0.14.0] - 2026-11-22

### Added
- OPML import shows what a file adds before it imports it: the new feeds, the feeds you
  already follow (left out, so nothing is added twice), feeds listed twice in the file
  and entries without a usable address. Addresses that differ only in `http` or `https`,
  a leading `www.`, a trailing slash or the case of the host count as the same feed.
- When the file puts feeds you follow in other folders, the import lists them and lets
  you choose: keep your folders, where new feeds still go into the file's folders and
  folders you do not have are added at the end; or use the file's folders, which also
  moves those feeds. Folders left empty are kept, with their filter rules.
- Search also finds feeds by name or address. They show above the matching articles,
  each with the folder it is in, its unread count and a **Move** button; a click opens
  the feed. While you search, each article shows its feed's folder.
- **Move to folder** in a feed's right-click menu, and **Move feed to folder** in an
  article's, list every folder with a check on the current one.

### Changed
- OPML import matches folder names without regard to case or spaces around them, so a
  file's "ai" folder uses your "AI" folder instead of making a second one.

## [0.13.0] - 2026-11-22

### Added
- Add a feed straight into a folder: a **+** shows on a folder's row when the pointer is
  on it. The **+** at the top of the sidebar, the `…` menu and ⌘N now add to the selected
  folder, or to the folder of the selected feed; the dialog's title names the folder.
  A folder that was closed opens so the new feed shows.
- Sort the subscriptions by name, date added, unread articles or latest article,
  ascending or descending (the arrows next to Subscriptions, or the `…` menu). Folders
  come first; "Sort feeds too" can be turned off to sort only folders. Manual order is
  kept and comes back when you choose it. While the list is sorted, dragging still moves
  items into other folders.
- Change a feed's type from its right-click menu (**Change type**), for example a blog
  that the detection put under Podcasts because it attaches audio. Select several feeds
  to change them together. Automatic goes back to the detected type. This was already
  possible in the feed's properties.

## [0.12.0] - 2026-11-22

### Added
- Adding a feed finds it from more kinds of addresses. Paste an article, a YouTube video
  or playlist, a subreddit or Reddit user, a GitHub project or user, a Medium writer,
  publication or tag, or an Apple Podcasts or Overcast page. When a page names no feed,
  Tidings looks at links in the page that lead to feeds, then at the site's home page,
  then at common feed addresses, and loads each guess to check it before it offers it.
  It also tries the common addresses when the page itself is refused, as behind a bot
  check.

### Fixed
- A translation shows the article's images between its paragraphs, where they are in
  the original, instead of leaving them out. Translations made by 0.10 and 0.11 keep
  their paragraphs and get the images too.
- Translations and briefs with a model that thinks before it answers (Qwen3, Qwen3.5)
  on llama.cpp or another OpenAI-style server: Tidings now asks the model to answer at
  once (`chat_template_kwargs`), as it already did with Ollama. Before, the thinking
  could use up a passage's token limit and leave it blank. A passage that still gets no
  answer now stops the translation with an error that says what to change.
- Adding a YouTube video page no longer offers its oEmbed link as a feed: a feed link's
  type must now match exactly.
- A feed found on a page no longer takes the page's title (on an article, the
  article's title) or a title such as "RSS"; it keeps the title the feed gives itself.

### Security
- url 2.5.9 (RUSTSEC-2026-0592, stack overflow in `Url::origin()` on nested `blob:`
  URLs). Tidings does not call `Url::origin()`, and neither do Tauri, wry or reqwest.

## [0.11.0] - 2026-11-21

### Added
- Backup and restore (Settings → Archive & data, the `…` menu, or File on macOS): one
  file with your feeds, folders, articles with their read and starred state, settings,
  rules, saved searches, briefs and translations. Before a restore, Tidings shows what
  the backup holds and copies the current data to `tidings-before-restore.db` in the
  data folder. A restore never turns off a proxy, "HTTPS only" or tracker removal that
  is on now, and keeps this computer's video player. Restoring reads the file like one
  from the internet: only the rows of the tables Tidings knows are copied, each value
  checked, never the file's own tables, triggers or views.
- Export starred articles to one HTML or Markdown file, with the full text where it was
  loaded. Images are left out unless you ask for them.

## [0.10.0] - 2026-11-21

### Added
- Translate Chinese articles into English with the local model that writes AI briefs:
  a Translate button (or `T`) on articles that are mostly Chinese. The translation
  appears paragraph by paragraph and is kept with the article until the article or its
  text changes. Settings → Local AI (renamed from AI briefs) can name a model for
  translations only.
- Filter rules (Settings → Rules): when the title, the text, the author or the link
  contains certain words, mark the article as read, star it or delete it, for all
  feeds, a folder or one feed. Rules run on new articles, and on stored ones when you
  ask, after a count and, for deleting, a confirmation. Words match whole and in any
  case; `crypto*` matches the start of a word; Chinese matches inside sentences.
  Starred articles are never deleted or marked as read by a rule.
- Saved searches: keep a list (feed or folder, read filter, search words, dates, feed
  type) under a name in the sidebar, with its unread count.
- Feed health (`…` menu): feeds that fail, feeds quiet for six months or more, and
  paused feeds, with retry, pause, resume and unsubscribe.

## [0.9.6] - 2026-11-13

### Security
Fixes from a fourth audit, of 0.9.5.
- A podcast or video address could still make the media engine fetch addresses by
  itself, also on the local network and without the proxy. A streaming playlist (HLS)
  placed after an ID3 tag passed the playlist check, because the file started with
  binary bytes; GStreamer removes the tag and then plays the playlist. The check now
  skips ID3v2 and APEv2 tags at the start of a file, fetching further when a tag holds
  megabytes of cover art, and checks what follows. A file with more than 16 MB or 16
  tags at its start is refused.
- A tiny animated GIF could make the web view allocate 1 GB: the limits covered the
  frames, not the picture they are drawn on. An animated GIF now keeps its frames
  only up to 2400 pixels on a side, and frames times picture size are limited.
- Deeply nested HTML in a feed could keep Tidings busy for many seconds (50,000
  nested elements: 19 seconds) and stop the window. HTML that nests more than 200
  deep is now shown as plain text, HTML is cut at 2 MB, and titles at 500 characters.
  Reader mode, feed discovery and favicon lookup skip such pages. Articles are now
  cleaned for display outside the main thread.
- With no proxy set, Tidings used the system's proxy (`HTTP_PROXY` and the macOS
  proxy settings). Such a proxy could also reach private addresses behind a public
  name. An empty proxy setting now always means a direct connection, and mpv, IINA
  and yt-dlp no longer get proxy variables from the environment either.
- Exporting OPML to a name that is a symbolic link overwrote the file it pointed to.
  The export now writes a new file and moves it over the name.
- yt-dlp's output is read up to 16 MB ("Listen"); its error output keeps only the end.
- Reader pages kept in memory hold at most 16 MB of HTML together.
- ammonia 4.2.5 (RUSTSEC-2026-0533, mutation XSS with SVG and MathML). Tidings'
  allowed tags were not affected: they include neither SVG, MathML nor the raw text
  elements the attack needs.

### Fixed
- The audio server on 127.0.0.1 (Linux and the BSDs) retried a failed accept at
  once, without waiting. An error that keeps coming back, such as too many open
  files, kept one processor core busy. It now waits 100 ms between tries. (This also
  made the macOS build of the tests hang.)

## [0.9.5] - 2026-11-11

### Security
Notes from the review of 0.9.4.
- A refresh now empties the database's write-ahead log when it is done. A refresh
  applies the archive rule, which clears the text of old articles; that text could
  stay in the log until the cleanup that runs every six hours.
- The SVG drawing code now draws nothing outside the helper process, so a later
  change cannot call it in the app by mistake.
- The release build now passes `--locked` to `cargo build` itself, not only to the
  tests that run before it.

### Fixed
- The audio server on 127.0.0.1 (Linux and the BSDs) answered a request without
  `Range` for a file smaller than 2 MB with `206` instead of `200`.

## [0.9.4] - 2026-11-11

### Security
Fixes from a third audit, of 0.9.3 on Linux.
- A crafted SVG could crash Tidings. A file of a few kilobytes with 1000 nested
  elements, or with a long chain of clip paths, masks or `<tspan>`, overflowed the
  stack of the SVG library, and a stack overflow ends the whole program. A feed's icon
  was enough, so the crash could come back at every start. SVG is now drawn in a
  separate helper process with a time limit (10 seconds) and a memory limit (512 MB).
  A crafted SVG ends only the helper, and that image is not shown.
- A feed could make the media engine connect to any address, also on the local
  network and without the proxy. If a podcast or video address answered with a
  streaming playlist (HLS or DASH), the player fetched the addresses in the playlist
  by itself: on Linux and the BSDs GStreamer does this, past Tidings' network code.
  The media proxy now refuses playlists, by their content and by their type, before
  the player gets a byte. Tidings plays single audio and video files only.
- Deleting a feed, a folder, all subscriptions or a brief now also empties the
  database's write-ahead log, as deleting articles already did.
- The upgrade to 0.9.2 kept every feed with a local network address as allowed, also
  ones from an imported OPML file. A feed from before 0.9.2 that never answered with a
  feed now loses that: its error says how to allow it again in its properties.
- The audio server on 127.0.0.1 (Linux and the BSDs) now limits connections that
  have sent no valid request to 32, and closes one after 10 seconds.
- A `Range` header with a huge offset can no longer overflow a sum in the media proxy.

### Changed
- The Linux instructions now say to prefer the `.deb`, `.rpm` or tarball over the
  AppImage: the AppImage carries its own WebKitGTK, which gets fixes only with a new
  Tidings release. The docs also list what is not sandboxed on Linux and the BSDs.
- The release build installs a fixed version of `cargo-audit`, and the BSD build
  script uses `--locked`.

## [0.9.3] - 2026-11-10

### Security
- SVG images are now drawn to a PNG in Rust, like every other image. Before, an SVG was
  passed to the web view as it came. Images that an SVG refers to are not loaded, and
  an SVG that is too complex to draw is not shown.
- The Content Security Policy no longer allows inline `<style>` elements, only `style`
  attributes. If a hole were ever found in the HTML cleaner, injected CSS would not apply.

### Changed
- macOS 12.3 or newer is now required (the stricter policy needs its WebKit). On Linux
  and the BSDs it needs WebKitGTK 2.36 or newer, which Ubuntu 22.04 and Debian 12 have.

## [0.9.2] - 2026-11-10

### Security
Fixes from a second, independent audit of 0.9.1.
- A feed could make Tidings request an address on this computer or the local network
  through the podcast and video proxy, by hiding it behind a tracking prefix
  (`https://op3.dev/e/http://127.0.0.1/...`): the address was checked before the prefix
  was removed. Every image, audio and video request is now checked where it starts,
  after any rewriting, and addresses that yt-dlp or a PeerTube site return must be public.
- A feed on the local network now needs your consent. Before, a website could name
  `http://192.168.1.1/...` as its feed and have it subscribed in one click, and a
  public-looking name that resolved to a private address was treated as a local feed.
  Tidings now asks before it connects to an address on your local network and before it
  subscribes to a feed there, and DNS no longer decides: a name that points to a private
  address is refused unless you allowed it. The upgrade keeps existing feeds whose
  address is itself private (an IP such as 192.168.1.5, or a name such as `nas.local`).
  For any other feed that should be reached on your network, turn on "Feed on my local
  network" in its properties; the option appears after a refresh was refused. Feeds from
  an OPML import start without consent.
- Consent for a local feed covers only its own host and port. Reader tabs, article
  links, videos and Listen never reach the local network any more; before, a link in
  any feed could reach the host of a local feed, on any port.
- Saved settings that could not be read or no longer validated were replaced by the
  defaults, which removed the proxy without a word. Invalid fields are now reset one by
  one, and if the proxy cannot be used or the settings cannot be read, Tidings starts
  offline and says so.
- `socks5://` proxies looked names up on this computer, outside the proxy. They are now
  saved as `socks5h://`, where the proxy does the lookups.
- OPML import: one tag with tens of thousands of attributes took minutes to parse
  (quick-xml 0.38). quick-xml is updated to 0.42 and such tags are ignored. `lru` is
  updated to 0.18 for an advisory that did not affect Tidings.
- Deleting or archiving an article now also clears its title, link and author, not only
  its text, and empties the database's write-ahead log.
- OPML exports are written so that only you can read them (mode 0600).
- A password in a feed address is no longer shown in the sidebar or in error messages.
- More address ranges count as not public (NAT64, 6to4, Teredo and other special ranges).
- SVG images over 1 MB are not shown, and SVG is served with a `sandbox` policy.
- Images marked as 0 or 1 pixel on one side are dropped as counting pixels.
- A feed is read up to 5,000 items, and at most two feeds are parsed at once.
- yt-dlp is no longer started when Tidings opens. Its version is read when you open
  Settings → Security, and remembered for the notice at startup.
- Releases: build actions are pinned to commits, jobs have read-only permissions, and a
  release stops when `cargo audit` or `npm audit` finds a known vulnerability.

### Changed
- The security table in the docs now says what Tidings really contacts and stores:
  icons and list thumbnails are fetched without opening an article, external players
  make their own connections, and tabs, positions and cached images are kept by the
  web view outside the database.

## [0.9.1] - 2026-11-09

### Security
Fixes from a security and privacy audit of the code.
- A feed can no longer gain access to your local network by changing its DNS. Whether a
  feed is on a private network is now recorded once, at its first fetch after you add it
  (for existing feeds: at the first fetch after this update). Before, any feed whose
  address resolved to a private address at the time of a request was fetched there, so
  the owner of a public feed could point its name at a device on your network. A feed
  on a private host can also no longer redirect to another host. If a feed really moves
  into your local network, remove it and add it again.
- AI briefs: a model server given by name (such as `gpu-box.lan`) must now resolve to
  this computer or the local network. On someone else's network, the name could have
  led to a server on the internet. Settings also warns when the server is another machine.
- An OPML file with thousands of nested folders crashed Tidings on import. Folders
  nested deeper than 32 levels are now refused.
- Crafted images in a feed could use several gigabytes of memory. Images are now decoded
  at most four at a time with 192 MB each, and the image cache holds at most 64 MB.
- If the saved proxy setting cannot be used at startup, Tidings now stays offline and
  says so, instead of connecting without the proxy.

## [0.9.0] - 2026-11-09

### Added
- AI briefs with a local model. The sparkles button above the article list writes a short
  brief of what the list shows (a folder, a feed type, unread, a date range): a few
  topics, each with points that link to their source articles. It opens in a tab;
  earlier briefs stay available. The model runs on this computer or your local network,
  never in the cloud: Ollama, or LM Studio, llama.cpp's llama-server or another server
  with an OpenAI-style API (Settings → AI briefs). Tidings sends it only the titles,
  feed names, dates and short excerpts of those articles. Off by default.
- Settings → Security shows whether Tidings and the programs it relies on are up to
  date: Tidings itself, yt-dlp, and WebKitGTK on Linux and the BSDs (on macOS, WebKit
  comes with macOS updates). Each finding says what to do, matched to how the program
  was installed: `brew upgrade yt-dlp`, `uv tool upgrade yt-dlp`, `pipx upgrade
  yt-dlp`, your distribution's update command, or the releases page.
  - Without going online, Tidings checks how old each one is, at every start. When
    something needs an update, a notice appears (at most once a week) and the Settings
    button shows a dot.
  - "Check now" asks GitHub for the newest Tidings and yt-dlp releases and webkitgtk.org
    for its latest security advisory, so it can say when a version has known security
    holes. It goes through your proxy and runs only when you click it; Tidings still
    makes no automatic update checks.

### Fixed
- Listen failed with "The audio of this video could not be played" for most regular
  YouTube videos, while Shorts worked. YouTube now gives a new stream address a start
  time a few seconds ahead (`available_at` in yt-dlp's output) and refuses requests
  before it with HTTP 403; yt-dlp waits for it when it downloads, Tidings did not. It
  affected videos with several audio tracks (YouTube's automatic dubbing), which most
  Shorts lack. Tidings now waits for that time (Listen takes a few seconds longer to
  start), then reads the first bytes before playing, so a stream YouTube still refuses
  gets a clear message instead.

## [0.8.0] - 2026-11-09

### Added
- Listen to a video: the Listen button (or `L`) plays only the sound of a YouTube, Vimeo
  or similar video in Tidings' podcast player, with its speed control, saved position and
  media keys. yt-dlp finds the audio stream, and Tidings streams it through its own media
  proxy, like a podcast; the web view never contacts the video site. It uses much less
### Fixed
- Listen failed with "The audio of this video could not be played" for most regular
  YouTube videos, while Shorts worked. YouTube now gives a new stream address a start
  time a few seconds ahead (`available_at` in yt-dlp's output) and refuses requests
  before it with HTTP 403; yt-dlp waits for it when it downloads, Tidings did not. It
  affected videos with several audio tracks (YouTube's automatic dubbing), which most
  Shorts lack. Tidings now waits for that time (Listen takes a few seconds longer to
  start), then reads the first bytes before playing, so a stream YouTube still refuses
  gets a clear message instead.

  data than the video (about 60 MB for an hour). It works with any proxy setting,
  Tor (`socks5h://`) included, and when a stream address expires or Tor changes its
  exit, Tidings asks yt-dlp for a new one and goes on from the same place. Needs
  yt-dlp; on macOS, the copy inside IINA is used when no other is installed.

### Security
- Every image is re-encoded in Rust before the web view shows it. Tidings decodes
  article images, thumbnails, video posters and feed icons with pure-Rust decoders and
  memory limits, then writes a new JPEG, PNG or GIF. WebKit's own image libraries
  (libwebp, libjpeg-turbo, libpng and others) never parse a file from the internet,
  so a crafted image cannot reach a bug in them, like the libwebp bug exploited in 2023.
  - Photos stay JPEG; PNG, icons, lossless WebP and images with transparency become PNG.
    Animated GIFs keep all their frames.
  - Images larger than 2400 pixels are scaled down. EXIF rotation is applied, and
    metadata and color profiles are dropped.
  - AVIF images are no longer shown, and animated WebP and PNG show only their first
    frame. Tidings no longer asks image hosts for AVIF, so sites that offer several
    formats send one it can re-encode.

## [0.7.1] - 2026-11-08

### Fixed
- "Watch video" could open mpv and then close it with no video and no error, mostly for
  YouTube. Tidings gave mpv a PATH with the system folders before `~/.local/bin`, so mpv
  ran an old yt-dlp from the distribution (apt) instead of a newer one installed with
  pipx or uv. That old yt-dlp found the video, but its streams did not open.
  - Programs are now looked up in `~/.local/bin` and `~/bin` first, as Debian's and
    Ubuntu's `~/.profile` does.
  - When several copies of yt-dlp are installed, mpv gets the newest, whichever folder
    it is in.
  - A failure after the first 20 seconds is now shown too. Before, Tidings stopped
    watching mpv after that.
  - The error names the stream host that did not open. When the yt-dlp mpv used is more
    than three months old, the error gives its version and path and says to update it.
- mpv opened 4K and vertical videos (YouTube Shorts) in a window as large as the video,
  which ran off the screen. mpv's window now opens at most 60% of the screen's width and
  height; smaller videos keep their size. If your `mpv.conf` sets a window size
  (`autofit`, `geometry` or `window-scale`), Tidings leaves it to that. IINA is unchanged.

## [0.7.0] - 2026-11-08

### Added
- Filter a folder by feed type. When a folder (or All articles, or Starred) holds more
  than one kind of feed, icons above the list show each type with its unread count:
  podcasts, videos, code & releases, discussions, newsletters and articles. Click one to
  see only that type; "Mark all as read" then marks only those articles. Choosing another
  feed or folder goes back to all types.

## [0.6.0] - 2026-11-07

### Added
- Select several feeds and folders in the sidebar with ⌘/Ctrl-click (one by one) or
  Shift-click (a range), then delete them in one step: with the "Delete…" button that
  appears at the bottom of the sidebar, the `Delete` key, or the right-click menu.
- Settings → Archive & data → "Remove all…" deletes every subscription to start over.
  Settings stay.
- Expand or collapse all folders: a button next to "Subscriptions", the sidebar's "…"
  menu, and "Expand/Collapse all inside" on a folder's right-click menu. Option/Alt-click
  on a folder's arrow opens or closes the folder and everything inside it.

### Changed
- Folders created by an OPML import start closed, so a large import does not fill the
  sidebar.

## [0.5.0] - 2026-11-07

### Added
- Watch videos in mpv or IINA. Articles that link to a YouTube, Vimeo, Dailymotion, Odysee
  or PeerTube video, or carry a video file, show a "Watch video" card and a toolbar button
  (shortcut `W`). Clicking a video link inside an article also opens the player. The
  site's own player never loads, so no site JavaScript, cookies or account are involved.
  Tidings finds mpv or IINA by itself, or uses the program set in Settings → Reading. mpv
  needs yt-dlp for these sites. With a proxy set, only mpv and IINA with an `http://` proxy
  can play videos; Tidings refuses otherwise, so videos never bypass a SOCKS proxy such as
  Tor.
- PeerTube videos play inside Tidings. For a PeerTube link, Tidings asks the instance for
  the video's files, picks one up to 720p, and streams it through its media proxy like
  podcast audio. Attached video files play the same way.
- "Find on PeerTube" for YouTube and other videos: searches Sepia Search for the title and
  lists PeerTube videos to play here or in mpv/IINA. It runs only when you click it.

### Changed
- Videos and podcasts buffer less. The media proxy keeps the last 48 MB it fetched in
  memory, in 2 MB blocks, and fetches the next 6 MB in the background while you play.
  Before, every request from the player waited for a new round trip to the host.

## [0.4.2] - 2026-11-07

### Fixed
- The macOS app could crash after running for a while. When the web view cancelled a
  `tidings://` request (an image while you switch articles, or podcast audio while it
  seeks or buffers) just as the answer arrived, WebKit threw an error that the web view
  library normally ignores. Release builds were set to stop on any Rust panic
  (`panic = "abort"`), which kept that error from being handled and ended the app. Release
  builds no longer use that setting. A panic in a background task also no longer closes
  the app on any system.

## [0.4.1] - 2026-11-07

### Security
- Feeds could make Tidings send requests into your local network. Feed refreshes, full
  text, reader tabs and favicons used a network client with no private-address check, so a
  feed could redirect its refresh to an address such as `192.168.1.1`, or link to one from
  an article set to "always load full text". These requests now follow the same rule as
  images: private and local addresses are refused, in the first URL, in every redirect and
  in DNS answers. A feed you add yourself on a private host (a NAS or a self-hosted reader)
  still works, and so do links to that same host.
- With a proxy set, redirects to private addresses and local names are now refused too,
  for images and audio as well as pages. Before, a proxy turned these checks off.
- A refused request now says "Blocked: this address is on a private or local network"
  instead of a generic connection error.

## [0.4.0] - 2026-11-06

### Added
- Feed types. Podcasts, Videos, Code & releases, Discussions, Newsletters and Articles get
  their own views in the sidebar. Tidings works the type out from the feed's address and
  from the media in its recent items, and you can choose it yourself in the feed's
  properties. Existing feeds are sorted when you upgrade.
- A date filter next to the read-state filter: Today, Yesterday, Last 7 days, Last 30 days,
  This year, Older than 30 days or a custom range. "Mark all as read" follows it.

## [0.3.2] - 2026-11-06

### Added
- FreeBSD and OpenBSD. `scripts/build-bsd.sh` builds Tidings natively on either system
  and makes a portable tarball; `install.sh` is now plain POSIX sh so it works there too.
  Podcast audio uses the same 127.0.0.1 server as Linux, since the BSDs also play media
  through WebKitGTK and GStreamer.

### Fixed
- Podcast episodes on Linux stopped after the first minute or two. The audio server
  answered each request with one 2 MB slice, and WebKitGTK took that slice for the whole
  file. It now answers like a normal web server, with one response up to the end of the
  file, filled slice by slice from the audio host. Seeking had the same problem and is
  fixed too.
- After seeking in an episode on Linux, the play button kept showing a spinner while the
  audio was already playing.

## [0.3.1] - 2026-11-06

### Fixed
- Podcast playback on Linux. WebKitGTK plays media through GStreamer, which cannot read
  the app's `tidings://` URLs, so episodes failed with "This episode could not be played".
  On Linux, audio now comes from a small server that listens only on 127.0.0.1, on a
  random port, and only answers URLs that carry a random secret token. It uses the same
  media proxy as before, so tracker stripping and the proxy setting still apply.

## [0.3.0] - 2026-11-06

### Added
- Favorites. Right-click a feed or folder and choose "Add to Favorites"; favorites
  appear in their own sidebar section under All articles and Starred.

### Changed
- Feeds and folders now share one order, so a feed can sit above or between folders.
  Drag any feed or folder onto the top or bottom edge of another row to place it
  before or after; drop on the middle of a folder to move it inside. Your existing
  order is kept when you upgrade.

## [0.2.0] - 2026-11-06

### Added
- Podcast player. Episodes with audio show a Play button; a player bar at the bottom
  of the window has play/pause, back 15 s, forward 30 s, seeking, speed (0.8×–2×) and
  volume. Playback resumes where you stopped, and finished episodes are marked read.
  Shift+P plays or pauses; system media keys work where the web view supports them.
- Audio streams through Tidings' own media proxy in byte ranges, so seeking works,
  podcast hosts never see the web view, and the proxy setting (for example Tor)
  applies to audio too.
- Known podcast tracking redirects (Podtrac, Chartable, Podsights, Magellan, OP3,
  Podscribe and others) are skipped when "Remove tracking parameters" is on.

### Changed
- Feeds up to 50 MB are accepted (large podcast archives such as BSD Now are about 19 MB).
- Feeds are parsed on a background thread, so big feeds do not slow the app down.

## [0.1.0] - 2026-11-06

First release.

### Reading
- RSS 0.9x/1.0/2.0, Atom and JSON Feed.
- Widescreen, normal and combined layouts.
- Articles and linked pages open in tabs; links open in a script-free reader mode.
- Full-text extraction for feeds that only send summaries (per article or per feed).
- Filters (all, unread, new, starred), search, next/previous unread across feeds.
- Keyboard navigation modeled on Akregator (`?` lists the shortcuts).
- Right-to-left text support; light, dark, sepia and system themes; six accent colors.

### Subscriptions
- Nested folders; drag and drop to move feeds and folders, and to reorder folders
  (drop on the top or bottom edge of a folder to place it before or after).
- Feed autodiscovery from a website address.
- OPML import and export.
- Per-feed name, update interval, archive rule, full-text and pause options.

### Privacy and security
- No telemetry, accounts or update checks.
- Feed HTML cleaned in Rust; strict Content Security Policy; navigation locked to the app.
- Images loaded through a local proxy that blocks private network addresses.
- Tracking parameters and known tracking pixels removed.
- Optional HTTP/SOCKS5 proxy (Tor), HTTPS-only mode, generic user agent.
- Local SQLite database with owner-only permissions and `secure_delete`.

### Platforms
- macOS 11+ (universal: Apple silicon and Intel).
- Linux x86_64: `.deb`, `.rpm`, AppImage and a portable tarball (glibc 2.34+).

[Unreleased]: https://github.com/melsiddieg/tidings/compare/v0.17.0...HEAD
[0.17.0]: https://github.com/melsiddieg/tidings/compare/v0.16.2...v0.17.0
[0.16.2]: https://github.com/melsiddieg/tidings/compare/v0.16.1...v0.16.2
[0.16.1]: https://github.com/melsiddieg/tidings/compare/v0.16.0...v0.16.1
[0.16.0]: https://github.com/melsiddieg/tidings/compare/v0.15.1...v0.16.0
[0.15.1]: https://github.com/melsiddieg/tidings/compare/v0.15.0...v0.15.1
[0.15.0]: https://github.com/melsiddieg/tidings/compare/v0.14.1...v0.15.0
[0.14.1]: https://github.com/melsiddieg/tidings/compare/v0.14.0...v0.14.1
[0.14.0]: https://github.com/melsiddieg/tidings/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/melsiddieg/tidings/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/melsiddieg/tidings/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/melsiddieg/tidings/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/melsiddieg/tidings/compare/v0.9.6...v0.10.0
[0.9.6]: https://github.com/melsiddieg/tidings/compare/v0.9.5...v0.9.6
[0.9.5]: https://github.com/melsiddieg/tidings/compare/v0.9.4...v0.9.5
[0.9.4]: https://github.com/melsiddieg/tidings/compare/v0.9.3...v0.9.4
[0.9.3]: https://github.com/melsiddieg/tidings/compare/v0.9.2...v0.9.3
[0.9.2]: https://github.com/melsiddieg/tidings/compare/v0.9.1...v0.9.2
[0.9.1]: https://github.com/melsiddieg/tidings/compare/v0.9.0...v0.9.1
[0.9.0]: https://github.com/melsiddieg/tidings/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/melsiddieg/tidings/compare/v0.7.1...v0.8.0
[0.7.1]: https://github.com/melsiddieg/tidings/compare/v0.7.0...v0.7.1
[0.7.0]: https://github.com/melsiddieg/tidings/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/melsiddieg/tidings/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/melsiddieg/tidings/compare/v0.4.2...v0.5.0
[0.4.2]: https://github.com/melsiddieg/tidings/compare/v0.4.1...v0.4.2
[0.4.1]: https://github.com/melsiddieg/tidings/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/melsiddieg/tidings/compare/v0.3.2...v0.4.0
[0.3.2]: https://github.com/melsiddieg/tidings/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/melsiddieg/tidings/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/melsiddieg/tidings/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/melsiddieg/tidings/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/melsiddieg/tidings/releases/tag/v0.1.0
