<template>
	<div class="no-auth-wrapper">
		<div class="noauth-container">
			<div class="brand-panel">
				<div class="brand-intro">
					<p class="brand-kicker">
						SIMBAI / {{ $t('simbai.workspace') }}
					</p>
					<p class="brand-title">
						{{ $t('simbai.headline') }}
					</p>
					<p class="brand-description">
						{{ $t('simbai.description') }}
					</p>
				</div>
				<WorkspaceMotif class="brand-motif" />
			</div>
			<main
				id="main-content"
				tabindex="-1"
				class="content auth-content"
			>
				<div>
					<Logo class="auth-logo" />
					<h1
						v-if="title"
						class="title auth-title"
					>
						{{ title }}
					</h1>
					<ApiConfig v-if="shouldShowApiConfig" />
					<Message
						v-if="motd !== ''"
						class="mbe-4"
					>
						{{ motd }}
					</Message>
					<slot />
				</div>
				<Legal />
			</main>
		</div>
	</div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'

import Logo from '@/components/home/Logo.vue'
import WorkspaceMotif from '@/components/home/WorkspaceMotif.vue'
import Message from '@/components/misc/Message.vue'
import Legal from '@/components/misc/Legal.vue'
import ApiConfig from '@/components/misc/ApiConfig.vue'

import { useTitle } from '@/composables/useTitle'
import { useConfigStore } from '@/stores/config'
import { isDesktopApp } from '@/helpers/desktopAuth'

const props = withDefaults(
	defineProps<{
		showApiConfig?: boolean;
	}>(),
	{
		showApiConfig: false,
	},
)

const isDesktop = isDesktopApp()
const hasStoredApiUrl = isDesktop && localStorage.getItem('API_URL') !== null
const shouldShowApiConfig = computed(() => props.showApiConfig && (!isDesktop || hasStoredApiUrl))

const configStore = useConfigStore()
const motd = computed(() => configStore.motd)

const route = useRoute()
const { t } = useI18n({ useScope: 'global' })
const title = computed(() =>
	route.meta?.title ? t(route.meta.title as string) : '',
)
useTitle(() => title.value)
</script>

<style lang="scss" scoped>
.no-auth-wrapper {
	display: grid;
	place-items: center;
	min-block-size: 100dvh;
	padding: clamp(1rem, 4vw, 3.5rem);
	background: var(--site-background);
}

.noauth-container {
	display: grid;
	inline-size: min(100%, 65rem);
	max-inline-size: 34rem;
	border: 1px solid var(--border);
	border-radius: 1.4rem;
	background: var(--white);
	box-shadow: var(--shadow-md);

	@media screen and (min-width: $tablet) {
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		max-inline-size: none;
		min-block-size: 35rem;
	}
}

.brand-panel {
	display: none;
	flex-direction: column;
	justify-content: space-between;
	gap: 2rem;
	padding: clamp(2rem, 4vw, 3.5rem);
	border-start-start-radius: 1.3rem;
	border-end-start-radius: 1.3rem;
	background: var(--workspace-gradient);
	color: #f7f3ff;

	@media screen and (min-width: $tablet) {
		display: flex;
	}
}

.brand-kicker {
	margin-block-end: 2.75rem;
	color: #c7f5df;
	font-size: .7rem;
	font-weight: 700;
	letter-spacing: .17em;
	text-transform: uppercase;
}

.brand-title {
	max-inline-size: 12ch;
	margin-block-end: 1rem;
	font-size: clamp(2.75rem, 5.5vw, 4.5rem);
	font-weight: 800;
	line-height: 1.01;
	letter-spacing: -.055em;
}

.brand-description {
	max-inline-size: 32ch;
	color: #e5dcff;
	font-size: .95rem;
	line-height: 1.65;
}

.brand-motif {
	align-self: center;
}

.auth-content {
	display: flex;
	flex-direction: column;
	justify-content: space-between;
	gap: 1.75rem;
	min-inline-size: 0;
	margin-block-end: 0;
	padding: clamp(1.45rem, 4vw, 3rem);
}

.auth-logo {
	margin-block-end: 2.25rem;
}

.content .auth-title {
	margin-block-end: .85rem;
	font-family: $family-sans-serif;
	font-size: clamp(1.75rem, 3vw, 2.4rem);
	font-weight: 800 !important;
	letter-spacing: -.045em;
}

.auth-content :deep(.api-url-info) {
	margin-block-end: 1.15rem;
	color: var(--text-muted);
	font-size: .78rem;
	text-align: start;
	overflow-wrap: anywhere;

	br {
		display: none;
	}

	.api-config__change-button {
		margin-inline-start: .35rem;
		text-decoration: underline;
	}
}
</style>
