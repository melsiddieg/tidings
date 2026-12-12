<script lang="ts">
  // The Local AI plugin's settings: the model server and its models, and the usual
  // translation language. Shown in Settings → Plugins while the plugin is on.
  import { untrack } from 'svelte';
  import Icon from '../../lib/Icon.svelte';
  import { errorText } from '../../lib/api';
  import { aiApi } from './api';
  import { ai } from './state.svelte';
  import type { AiConfig } from './types';

  const c = $derived(ai.config);

  // Text fields are saved when they lose focus or on Enter.
  let endpoint = $state(untrack(() => ai.config.endpoint));
  let model = $state(untrack(() => ai.config.model));
  let translateModel = $state(untrack(() => ai.config.translateModel));
  let models = $state<string[] | null>(null);
  let modelsError = $state<string | null>(null);
  let loading = $state(false);

  const PROVIDERS: { id: AiConfig['provider']; label: string; address: string }[] = [
    { id: 'ollama', label: 'Ollama', address: 'http://127.0.0.1:11434' },
    { id: 'openai', label: 'LM Studio, llama.cpp or another OpenAI-style server', address: 'http://127.0.0.1:1234' },
  ];
  const usualAddress = $derived(PROVIDERS.find((p) => p.id === c.provider)?.address ?? '');
  /** The model server is another machine: what a brief sends crosses the network. */
  const remote = $derived.by(() => {
    try {
      const host = new URL(c.endpoint || usualAddress).hostname.replace(/^\[|\]$/g, '');
      return !(host === 'localhost' || host.endsWith('.localhost') || host === '::1' || host.startsWith('127.'));
    } catch {
      return false;
    }
  });

  /** Asks the model server which models it has. Also shows whether it answers. */
  async function loadModels() {
    if (!c.provider) return;
    loading = true;
    modelsError = null;
    try {
      models = await aiApi.models();
      if (models.length === 0) modelsError = 'The server answered, but it has no models. Download one first (for example: ollama pull qwen3:4b).';
    } catch (e) {
      models = null;
      modelsError = errorText(e);
    } finally {
      loading = false;
    }
  }

  async function setProvider(id: AiConfig['provider']) {
    if (id === c.provider) return;
    models = null;
    modelsError = null;
    if (await ai.save({ provider: id, endpoint: '', model: '', translateModel: '' })) {
      endpoint = '';
      model = '';
      translateModel = '';
      loadModels();
    }
  }

  async function saveEndpoint() {
    if (endpoint.trim() === c.endpoint) return;
    if (await ai.save({ endpoint: endpoint.trim() })) loadModels();
    else endpoint = c.endpoint;
  }

  async function saveModel(name: string) {
    model = name.trim();
    if (model === c.model) return;
    if (!(await ai.save({ model }))) model = c.model;
  }

  async function saveTranslateModel(name: string) {
    translateModel = name.trim();
    if (translateModel === c.translateModel) return;
    if (!(await ai.save({ translateModel }))) translateModel = c.translateModel;
  }

  function onEnter(fn: () => void) {
    return (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        fn();
      }
    };
  }

  // Load the saved settings, then ask the server for its models.
  $effect(() => {
    untrack(async () => {
      await ai.load();
      endpoint = ai.config.endpoint;
      model = ai.config.model;
      translateModel = ai.config.translateModel;
      loadModels();
    });
  });
</script>

<div class="card">
  <div class="row stack">
    <div class="row-text">
      <span class="row-title">Model server</span>
      <span class="hint">
        The program that runs the model, on this computer or your local network. A brief summarizes the articles the list
        shows (a folder, a type, a date range) in a few topics, with links to its sources.
      </span>
    </div>
    <div class="providers">
      {#each PROVIDERS as p (p.id)}
        <label class="radio"><input type="radio" checked={c.provider === p.id} onchange={() => setProvider(p.id)} /> {p.label}</label>
      {/each}
    </div>
  </div>
  {#if c.provider}
    <div class="row stack">
      <div class="row-text">
        <span class="row-title">Server address</span>
        <span class="hint">Only this computer or your local network. Leave empty for {usualAddress}{c.provider === 'openai' ? ' (LM Studio; llama.cpp’s llama-server uses port 8080)' : ''}.</span>
      </div>
      <input class="input mono" bind:value={endpoint} onblur={saveEndpoint} onkeydown={onEnter(saveEndpoint)} placeholder={usualAddress} spellcheck="false" autocomplete="off" />
      {#if remote}
        <span class="hint">
          <Icon name="alert" size={12} /> This server is another machine. Briefs and translations send it article text over your
          network{(c.endpoint || usualAddress).startsWith('https:') ? '' : ', unencrypted'}. Use it only on a network you trust.
        </span>
      {/if}
    </div>
    <div class="row stack">
      <div class="row-text">
        <span class="row-title">Model for briefs</span>
        <span class="hint">
          {#if loading}Asking the server for its models…
          {:else if modelsError}{modelsError}
          {:else if models}The server is running. Small instruction models (3–8B, such as Qwen3 4B Instruct or Llama 3.2 3B) write briefs in about a minute.
          {:else}Choose the model that writes briefs.{/if}
        </span>
      </div>
      <div class="inline">
        {#if models && models.length > 0}
          <select class="input" value={model} onchange={(e) => saveModel((e.currentTarget as HTMLSelectElement).value)}>
            {#if !models.includes(model)}<option value={model}>{model || 'Choose a model…'}</option>{/if}
            {#each models as m (m)}<option value={m}>{m}</option>{/each}
          </select>
        {:else}
          <input class="input mono" bind:value={model} onblur={() => saveModel(model)} onkeydown={onEnter(() => saveModel(model))} placeholder="qwen3:4b" spellcheck="false" autocomplete="off" />
        {/if}
        <button class="btn small" onclick={loadModels} disabled={loading}>
          {#if loading}<span class="spinner"></span>{:else}<Icon name="refresh" size={13} />{/if}Check server
        </button>
      </div>
    </div>
    <div class="row stack">
      <div class="row-text">
        <span class="row-title">Translation model</span>
        <span class="hint">
          Translates an article when you click Translate (or press T), paragraph by paragraph. Qwen models (for example
          qwen3:4b) translate Chinese and Arabic well; larger models translate better.
        </span>
      </div>
      <div class="inline">
        {#if models && models.length > 0}
          <select class="input" value={translateModel} onchange={(e) => saveTranslateModel((e.currentTarget as HTMLSelectElement).value)}>
            <option value="">Same as briefs</option>
            {#if translateModel && !models.includes(translateModel)}<option value={translateModel}>{translateModel}</option>{/if}
            {#each models as m (m)}<option value={m}>{m}</option>{/each}
          </select>
        {:else}
          <input class="input mono" bind:value={translateModel} onblur={() => saveTranslateModel(translateModel)} onkeydown={onEnter(() => saveTranslateModel(translateModel))} placeholder="Same as briefs" spellcheck="false" autocomplete="off" />
        {/if}
      </div>
    </div>
    <div class="row">
      <div class="row-text">
        <span class="row-title">Translate into</span>
        <span class="hint">
          {c.translateTo === 'ar'
            ? 'Every article not in Arabic gets a Translate button. Arabic articles can be translated into English.'
            : 'Chinese and Arabic articles get a Translate button. Chinese articles can also be translated into Arabic.'}
        </span>
      </div>
      <select class="input" value={c.translateTo} onchange={(e) => ai.save({ translateTo: (e.currentTarget as HTMLSelectElement).value as 'en' | 'ar' })}>
        <option value="en">English</option>
        <option value="ar">Arabic (العربية)</option>
      </select>
    </div>
  {/if}
</div>

<style>
  /* The same rows as the rest of Settings (SettingsDialog.svelte). */
  .card {
    border-radius: 12px;
    border: 1px solid var(--border);
    background: var(--bg-content);
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
    padding: 12px 14px;
  }
  .row + .row {
    border-top: 1px solid var(--border);
  }
  .row.stack {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }
  .row-text {
    display: grid;
    gap: 2px;
    min-width: 0;
  }
  .row-title {
    font-size: 13px;
    font-weight: 500;
  }
  .mono {
    font-family: var(--font-mono);
    font-size: 12px;
  }
  .inline {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  .providers {
    display: grid;
    gap: 6px;
  }
  .radio {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: var(--text-2);
  }
  .radio input[type='radio'] {
    accent-color: var(--accent);
    margin: 0;
  }
</style>
