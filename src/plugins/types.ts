// The interface between Tidings and its built-in plugins' UI. A plugin fills the
// places below; Tidings shows them only while the plugin is on (Settings →
// Plugins). Its backend half is in src-tauri/src/plugins/<id>/.
import type { Component } from 'svelte';
import type { ArticleDetail, PluginTab } from '../lib/types';

/** What the article view tells a plugin about the article it shows. */
export interface ArticleHost {
  /** The article shown, or null while the first one loads. */
  readonly detail: ArticleDetail | null;
  /** Whether the article's images load (the toolbar's image button). */
  readonly loadImages: boolean;
}

/** Why the article view calls `loaded`: another article, the other text (full
 *  text on or off), or the same text with images on or off. */
export type ArticleChange = 'article' | 'text' | 'images';

/** A plugin's part of one article view: one per view, made by `ArticlePart.create`. */
export interface ArticleExtension {
  /** Shown instead of the article's title while set (a translation's title). */
  readonly title: string | null;
  /** While true, the plugin's `Body` takes the place of the article's text. */
  readonly replacesBody: boolean;
  /** The view shows `detail` now. */
  loaded(detail: ArticleDetail, change: ArticleChange): void;
  /** The view moves to another article: stop work for the one before. */
  leave(): void;
  /** The view closes, or the plugin is turned off. */
  close(): void;
  /** A keyboard command for the article view (`store.send`). True if handled. */
  command(name: string): boolean;
}

export interface ArticlePart<E extends ArticleExtension> {
  create(host: ArticleHost): E;
  /** Buttons in the article toolbar, after the image button. */
  Tools?: Component<{ ext: E }>;
  /** Shown instead of the article's text while `ext.replacesBody`. */
  Body?: Component<{ ext: E }>;
}

/** A kind of tab the plugin opens (`PluginTab.view`). */
export interface TabView {
  View: Component<{ tab: PluginTab }>;
  /** The tab's icon (lib/Icon.svelte names). */
  icon: string;
  /** Whether the tab shows a spinner instead of its icon. */
  busy?(tab: PluginTab): boolean;
}

export interface UiPlugin {
  /** The same id as the backend plugin (`plugins::ALL`). */
  id: string;
  /** Runs when the app starts with the plugin on, and when it is turned on. */
  start?(): void | Promise<void>;
  /** Its settings, shown under it in Settings → Plugins while it is on. */
  Settings?: Component;
  /** Buttons in the list header, before "Mark all as read". */
  ListTools?: Component;
  // `any`: each plugin has its own extension type, which only its own components see.
  article?: ArticlePart<any>;
  tabs?: Record<string, TabView>;
  /** Keys that send a command to the article view, for App.svelte and the shortcuts list. */
  keys?: { key: string; command: string; label: string }[];
}
