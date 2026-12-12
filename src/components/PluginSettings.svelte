<script lang="ts">
  // Settings → Plugins: each built-in plugin with what it does and what it sends
  // where, a switch, and its own settings while it is on.
  import Icon from '../lib/Icon.svelte';
  import { api, errorText } from '../lib/api';
  import { store } from '../lib/store.svelte';
  import type { PluginInfo } from '../lib/types';
  import { PLUGINS } from '../plugins';

  let plugins = $state<PluginInfo[]>([]);
  let loadError = $state<string | null>(null);
  let busy = $state<string | null>(null);

  api
    .plugins()
    .then((list) => (plugins = list))
    .catch((e) => (loadError = errorText(e)));

  async function setOn(p: PluginInfo, on: boolean) {
    busy = p.id;
    try {
      if (await store.setPlugin(p.id, on)) {
        if (on) await PLUGINS.find((u) => u.id === p.id)?.start?.();
        store.toast(`${p.name} is ${on ? 'on' : 'off'}`, 'success');
      }
    } finally {
      busy = null;
    }
  }
</script>

<p class="intro">
  Plugins add features that are off until you turn them on. They are part of Tidings and follow the same privacy rules:
  nothing they do reaches the internet unless it says so here.
</p>
{#if loadError}
  <p class="hint">{loadError}</p>
{/if}
{#each plugins as p (p.id)}
  {@const on = store.pluginOn(p.id)}
  {@const ui = PLUGINS.find((u) => u.id === p.id)}
  <div class="card">
    <div class="row">
      <div class="row-text">
        <span class="row-title">{p.name}</span>
        <span class="hint">{p.description}</span>
        <span class="hint privacy"><Icon name="shield" size={12} /> {p.privacy}</span>
      </div>
      <button class="switch" class:on aria-pressed={on} aria-label={`Use ${p.name}`} disabled={busy === p.id} onclick={() => setOn(p, !on)}></button>
    </div>
  </div>
  {#if on && ui?.Settings}
    <div class="plugin-settings">
      <ui.Settings />
    </div>
  {/if}
{/each}

<style>
  .intro {
    margin: 0 0 12px;
    font-size: 13px;
    color: var(--text-2);
  }
  .card {
    border-radius: 12px;
    border: 1px solid var(--border);
    background: var(--bg-content);
  }
  .card + .card,
  .plugin-settings + .card {
    margin-top: 16px;
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
    padding: 12px 14px;
  }
  .row-text {
    display: grid;
    gap: 4px;
    min-width: 0;
  }
  .row-title {
    font-size: 13px;
    font-weight: 600;
  }
  .privacy {
    display: flex;
    gap: 6px;
    align-items: flex-start;
  }
  .privacy :global(svg) {
    flex: none;
    margin-top: 2px;
  }
  .plugin-settings {
    margin-top: 10px;
  }
</style>
