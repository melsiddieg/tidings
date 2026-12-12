<script lang="ts">
  // The Translate button and its language menu, in the article toolbar.
  import Icon from '../../lib/Icon.svelte';
  import { LANGUAGE_NAMES } from '../../lib/filters';
  import { ai } from './state.svelte';
  import type { ArticleTranslation } from './translation.svelte';

  let { ext }: { ext: ArticleTranslation } = $props();
</script>

{#if ext.possible.length || ext.shown}
  <span class="split">
    <button
      class="tool"
      class:on={!!ext.shown}
      title={ext.shown
        ? 'Show the original (T)'
        : !ai.translateReady
          ? 'Translate: set up a local model'
          : ext.targets.length
            ? `Translate into ${LANGUAGE_NAMES[ext.targets[0]]} with the local model (T)`
            : 'Translate: choose a language (T)'}
      onclick={() => (ext.shown || ext.targets.length ? ext.translate() : ext.openMenu())}
    >
      {#if ext.translating}<span class="spinner"></span>{:else}<Icon name="languages" size={15} />{/if}
      <span>{ext.shown ? 'Original' : ext.targets.length ? `Translate · ${ext.targets[0].toUpperCase()}` : 'Translate'}</span>
    </button>
    <button class="tool more" class:on={!!ext.shown} bind:this={ext.menuAnchor} title="Choose the language" aria-label="Choose the translation language" onclick={() => ext.openMenu()}>
      <Icon name="chevron-down" size={12} stroke={2.2} />
    </button>
  </span>
{/if}
