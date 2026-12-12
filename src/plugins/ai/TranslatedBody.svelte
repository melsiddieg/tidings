<script lang="ts">
  // A translation, shown instead of the article's text: plain text from the model
  // between the article's own images.
  import Icon from '../../lib/Icon.svelte';
  import ArticleBody from '../../components/ArticleBody.svelte';
  import { LANGUAGE_NAMES } from '../../lib/filters';
  import { ai } from './state.svelte';
  import type { ArticleTranslation } from './translation.svelte';

  let { ext }: { ext: ArticleTranslation } = $props();
  const from = $derived(ext.info?.language ? `from ${LANGUAGE_NAMES[ext.info.language]} ` : '');
</script>

{#if ext.shown}
  {@const shown = ext.shown}
  <div class="fulltext-note translation-note">
    <Icon name="languages" size={13} />
    {#if ext.translating}
      <span class="spinner"></span> Translating into {LANGUAGE_NAMES[shown.lang]}{shown.total ? ` ${shown.paragraphs.filter(Boolean).length} of ${shown.total}` : ''} with {ai.translateModel}…
      <button class="link" onclick={() => ext.stop()}>Stop</button>
    {:else}
      Translated {from}into {LANGUAGE_NAMES[shown.lang]} by {shown.model} · not checked by a person
      <button class="link" onclick={() => ext.translate()}>Original</button>
      <button class="link" onclick={() => ext.translate(true)}>Translate again</button>
      {#if ext.otherLanguage}
        {@const other = ext.otherLanguage}
        <button class="link" onclick={() => ext.translate(false, false, other)}>{LANGUAGE_NAMES[other]}</button>
      {/if}
    {/if}
  </div>
  <ArticleBody dir={shown.lang === 'ar' ? 'rtl' : 'auto'}>
    {#each ext.blocks as block, i (i)}
      {#if block.kind === 'image'}
        <!-- One of the article's images, cleaned and proxied by sanitize::render; not from the model. -->
        {@html block.html}
      {:else}
        <!-- Plain text from the model: Svelte escapes it, so it can never be markup. -->
        <p>{shown.paragraphs[block.index]}</p>
      {/if}
    {/each}
  </ArticleBody>
  {#if shown.cut}<p class="no-content">The rest of this article is too long to translate.</p>{/if}
{/if}
