<script lang="ts">
    import {createEventDispatcher} from 'svelte';
    import Icon from '@iconify/svelte';

    export let tagText: string
    export let width: number = 0;

    // Measured with Svelte's shared ResizeObserver. bind:clientWidth would add a hidden iframe to every tag
    // (that is how Svelte 4 implements it), which made pages with many cards slow to render.
    let borderBoxSize: ResizeObserverSize[] | undefined;
    $: if (borderBoxSize) width = borderBoxSize[0].inlineSize;

    export let removable: boolean;

    let dispatch = createEventDispatcher()

    const handleClick = () => dispatch("Remove", {text: tagText})
    export let onView = false;
    const tagBrowse = ()=>{
        dispatch("FilterTag", {text: tagText});
    }
</script>

{#if tagText !== ""}
    {#if onView}
    <button bind:borderBoxSize on:click={tagBrowse}
    class="items-center gap-1 inline-flex rounded-lg py-1 px-2 whitespace-nowrap variant-soft-primary">
        <span class="text-xs">{tagText}</span>
        {#if removable}
            <button class="h-full" on:click={handleClick} aria-label="remove tag {tagText}">
                <Icon icon="mdi:remove" />
            </button>
        {/if}
    </button>
        {:else }
    <div bind:borderBoxSize
         class="items-center gap-1 inline-flex rounded-lg py-1 px-2 whitespace-nowrap variant-soft-primary">
        <span class="text-xs">{tagText}</span>
        {#if removable}
            <button class="h-full" on:click={handleClick} aria-label="remove tag {tagText}">
                <Icon icon="mdi:remove" />
            </button>
        {/if}
    </div>
        {/if}

{/if}