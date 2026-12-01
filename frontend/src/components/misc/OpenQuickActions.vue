<script setup lang="ts">
import BaseButton from '@/components/base/BaseButton.vue'
import {useBaseStore} from '@/stores/base'
import {onBeforeUnmount, onMounted} from 'vue'
import {eventToShortcutString} from '@/helpers/shortcut'
import {isAppleDevice} from '@/helpers/isAppleDevice'

const baseStore = useBaseStore()

// See https://github.com/github/hotkey/discussions/85#discussioncomment-5214660
function openQuickActionsViaHotkey(event: KeyboardEvent) {
	const shortcutString = eventToShortcutString(event)
	if (!shortcutString) return

	// On macOS, use Cmd+K (Meta+K), on other platforms use Ctrl+K (Control+K)
	const expectedShortcut = isAppleDevice() ? 'Meta+KeyK' : 'Control+KeyK'
	if (shortcutString !== expectedShortcut) return
	
	event.preventDefault()

	openQuickActions()
}

onMounted(() => {
	document.addEventListener('keydown', openQuickActionsViaHotkey)
})

onBeforeUnmount(() => {
	document.removeEventListener('keydown', openQuickActionsViaHotkey)
})

function openQuickActions() {
	baseStore.setQuickActionsActive(true)
}
</script>

<template>
	<BaseButton
		class="trigger-button"
		:title="$t('keyboardShortcuts.quickSearch')"
		:aria-label="$t('keyboardShortcuts.quickSearch')"
		@click="openQuickActions"
	>
		<Icon icon="search" />
		<span class="search-caption">{{ $t('simbai.search') }}</span>
		<kbd aria-hidden="true">{{ isAppleDevice() ? '⌘ K' : 'Ctrl K' }}</kbd>
	</BaseButton>
</template>

<style lang="scss" scoped>
.search-caption,
kbd {
	display: none;
}

@media screen and (min-width: $desktop) {
	.trigger-button {
		display: flex;
		align-items: center;
		align-self: center;
		gap: .6rem;
		padding: .45rem .7rem;
		border: 1px solid var(--card-border-color);
		border-radius: var(--control-radius);
		background: var(--panel-heading);
	}

	.search-caption,
	kbd {
		display: inline;
		color: var(--text);
		font-size: .85rem;
	}

	kbd {
		color: var(--text-muted);
		font-size: .7rem;
	}
}
</style>
