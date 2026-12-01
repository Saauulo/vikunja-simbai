<script setup lang="ts">
import { computed } from 'vue'
import { useColorScheme } from '@/composables/useColorScheme'
import SimbaiMark from '@/assets/simbai-mark.svg?component'
import { useAuthStore } from '@/stores/auth'
import { useConfigStore } from '@/stores/config'
import { useNow } from '@vueuse/core'
import { MILLISECONDS_A_HOUR } from '@/constants/date'

const now = useNow({interval: MILLISECONDS_A_HOUR})
const authStore = useAuthStore()
const configStore = useConfigStore()
const { isDark } = useColorScheme()
const showPrideLogo = computed(() => configStore.allow_icon_changes
	&& authStore.settings.frontend_settings.allow_icon_changes
	&& now.value.getMonth() === 5)

const CustomLogo = computed(() => {
	const lightLogo = window.CUSTOM_LOGO_URL
	const darkLogo = window.CUSTOM_LOGO_URL_DARK

	if (!lightLogo && !darkLogo) return ''
	if (!darkLogo) return lightLogo
	if (!lightLogo) return darkLogo

	return isDark.value ? darkLogo : lightLogo
})
</script>

<template>
	<div>
		<img
			v-if="CustomLogo"
			:src="CustomLogo"
			alt="SIMBAI"
			class="logo"
		>
		<div
			v-else
			class="simbai-brand"
		>
			<SimbaiMark
				:class="{seasonal: showPrideLogo}"
				aria-hidden="true"
			/>
			<span>
				<strong>SIMBAI</strong>
				<small>{{ $t('simbai.workspace') }}</small>
			</span>
		</div>
	</div>
</template>

<style lang="scss" scoped>
.seasonal {
	border-block-end: 3px solid transparent;
	border-image: linear-gradient(90deg, #ed554a, #f8b840, #6bb66a, #5186db, #9259bc) 1;
}

.logo {
	max-inline-size: 168px;
	max-block-size: 48px;
	color: var(--logo-text-color);
}

.simbai-brand {
	display: flex;
	gap: .65rem;
	align-items: center;
	color: var(--logo-text-color);
	line-height: 1;

	svg {
		flex: none;
		inline-size: 2.4rem;
		block-size: 2.4rem;
	}

	strong, small {
		display: block;
	}

	strong {
		color: inherit;
		font-size: 1.2rem;
		font-weight: 800;
		letter-spacing: .08em;
	}

	small {
		margin-block-start: .24rem;
		color: var(--text-muted);
		font-size: .56rem;
		font-weight: 700;
		letter-spacing: .17em;
		text-transform: uppercase;
	}
}
</style>
