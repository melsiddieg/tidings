<script lang="ts">
  // The list header's brief button: a brief of what the list shows, in a new tab.
  import Icon from '../../lib/Icon.svelte';
  import { ai } from './state.svelte';
</script>

<button
  class="icon-btn"
  title={ai.briefReady ? `Write a brief of these articles with ${ai.config.model}, on this computer` : 'AI briefs: set up a local model'}
  onclick={() => ai.makeBrief()}
>
  <Icon name="sparkles" size={16} />
</button>
