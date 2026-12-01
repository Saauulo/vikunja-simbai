<template>
	<Card :title="$t('navigation.overview')">
		<div class="admin-overview">
			<div class="admin-toolbar">
				<XButton
					variant="secondary"
					:loading="isFetching"
					:disabled="isFetching"
					@click="refetch()"
				>
					{{ $t('simbai.refresh') }}
				</XButton>
			</div>
			<p
				v-if="isError"
				role="alert"
			>
				{{ $t('simbai.adminError') }}
			</p>
			<p v-if="loading">
				{{ $t('misc.loading') }}
			</p>
			<div
				v-else-if="data"
				class="admin-overview__grid"
			>
				<div class="admin-overview__card">
					<h2 class="admin-overview__card-title">
						<RouterLink :to="{name: 'admin.users'}">
							{{ $t('admin.labels.users') }}
						</RouterLink>
					</h2>
					<p class="admin-overview__card-value">
						{{ data.users }}
					</p>
				</div>
				<div class="admin-overview__card">
					<h2 class="admin-overview__card-title">
						<RouterLink :to="{name: 'admin.projects'}">
							{{ $t('project.projects') }}
						</RouterLink>
					</h2>
					<p class="admin-overview__card-value">
						{{ data.projects }}
					</p>
				</div>
				<div class="admin-overview__card">
					<h2 class="admin-overview__card-title">
						{{ $t('admin.labels.tasks') }}
					</h2>
					<p class="admin-overview__card-value">
						{{ data.tasks }}
					</p>
				</div>
				<div class="admin-overview__card">
					<h2 class="admin-overview__card-title">
						{{ $t('team.title') }}
					</h2>
					<p class="admin-overview__card-value">
						{{ data.teams }}
					</p>
				</div>
				<div class="admin-overview__card">
					<h2 class="admin-overview__card-title">
						{{ $t('admin.overview.shares') }}
					</h2>
					<p class="admin-overview__card-value">
						{{ totalShares }}
					</p>
					<p class="admin-overview__hint admin-overview__shares-breakdown">
						{{ data.shares?.link_shares }} {{ $t('admin.overview.linkSharesShort') }}
						<span aria-hidden="true">·</span>
						{{ data.shares?.team_shares }} {{ $t('admin.overview.teamSharesShort') }}
						<span aria-hidden="true">·</span>
						{{ data.shares?.user_shares }} {{ $t('admin.overview.userSharesShort') }}
					</p>
				</div>
				<div class="admin-overview__card admin-overview__card--version">
					<h2 class="admin-overview__card-title">
						{{ $t('admin.overview.version') }}
					</h2>
					<p class="admin-overview__card-value admin-overview__card-value--version">
						{{ configStore.version }}
					</p>
				</div>
				<div class="admin-overview__card admin-overview__card--wide">
					<h2 class="admin-overview__card-title">
						{{ $t('simbai.access') }}
					</h2>
					<dl class="admin-overview__kv">
						<template
							v-for="entry in accessSettings"
							:key="entry.label"
						>
							<dt>{{ $t(entry.label) }}</dt>
							<dd>{{ $t(entry.enabled ? 'simbai.enabled' : 'simbai.disabled') }}</dd>
						</template>
					</dl>
				</div>
				<div class="admin-overview__card admin-overview__card--wide">
					<h2 class="admin-overview__card-title">
						{{ $t('admin.overview.license') }}
					</h2>
					<dl class="admin-overview__kv">
						<dt>{{ $t('simbai.publicRegistration') }}</dt>
						<dd>{{ configStore.auth.local.registration_enabled ? $t('simbai.open') : $t('simbai.closed') }}</dd>
						<template v-if="data.license?.max_users != null">
							<dt>{{ $t('simbai.accountLimit') }}</dt>
							<dd>{{ data.license.max_users || $t('admin.inviteLinks.unlimited') }}</dd>
						</template>
						<dt>{{ $t('admin.overview.licenseValidUntil') }}</dt>
						<dd>
							<TimeDisplay
								:date="data.license?.expires_at"
								:fallback="$t('admin.overview.licenseNever')"
							/>
							<span
								v-if="expiresInDays !== null"
								class="admin-overview__hint"
							>
								({{ $t('admin.overview.licenseExpiresIn', {days: expiresInDays}) }})
							</span>
						</dd>
						<dt>{{ $t('admin.overview.licenseLastVerified') }}</dt>
						<dd>
							<TimeDisplay
								:date="data.license?.validated_at"
								mode="relative"
								:fallback="$t('admin.overview.licenseNever')"
							/>
							<span
								v-if="data.license?.last_check_failed"
								class="has-text-danger admin-overview__hint"
							>
								({{ $t('admin.overview.licenseLastCheckFailed') }})
							</span>
						</dd>
						<template v-if="data.license?.features?.length">
							<dt>{{ $t('admin.overview.licenseFeatures') }}</dt>
							<dd>{{ data.license?.features?.join(', ') }}</dd>
						</template>
						<template v-if="data.license?.instance_id">
							<dt>{{ $t('admin.overview.licenseInstance') }}</dt>
							<dd><code>{{ data.license?.instance_id }}</code></dd>
						</template>
					</dl>
					<p class="admin-overview__card-action">
						<a
							href="https://github.com/Saauulo/vikunja-simbai/blob/main/licencias.md"
							target="_blank"
							rel="noopener noreferrer"
						>
							{{ $t('simbai.planGuide') }}
							<Icon
								icon="arrow-up-right-from-square"
								class="admin-overview__external-icon"
							/>
						</a>
					</p>
				</div>
			</div>
		</div>
	</Card>
</template>

<script setup lang="ts">
import {computed} from 'vue'
import dayjs from 'dayjs'
import Card from '@/components/misc/Card.vue'
import Icon from '@/components/misc/Icon'
import TimeDisplay from '@/components/misc/TimeDisplay.vue'
import {useQuery} from '@tanstack/vue-query'
import {adminOverviewQuery} from '@/client/queries/admin'
import {useConfigStore} from '@/stores/config'

const configStore = useConfigStore()

const {data, isPending: loading, isError, isFetching, refetch} = useQuery(adminOverviewQuery())

const accessSettings = computed(() => [
	{label: 'simbai.localAuth', enabled: configStore.auth.local.enabled},
	{label: 'simbai.ldap', enabled: configStore.auth.ldap.enabled},
	{label: 'simbai.oidc', enabled: configStore.auth.openid_connect.enabled},
	{label: 'simbai.totp', enabled: configStore.totp_enabled},
	{label: 'simbai.shareLinks', enabled: configStore.link_sharing_enabled},
])

const expiresInDays = computed<number | null>(() => {
	const expires_at = data.value?.license?.expires_at
	if (!expires_at) return null
	return Math.max(0, dayjs(expires_at).diff(dayjs(), 'day'))
})

const totalShares = computed<number>(() => {
	const shares = data.value?.shares
	if (!shares) return 0
	return (shares.link_shares ?? 0) + (shares.team_shares ?? 0) + (shares.user_shares ?? 0)
})

</script>

<style lang="scss" scoped>
.admin-toolbar {
	display: flex;
	justify-content: flex-end;
	margin-block-end: 1rem;
}

.admin-overview__grid {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr));
	gap: 1rem;
}

@media screen and (min-width: $tablet) {
	.admin-overview__grid {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
}

@media screen and (min-width: $desktop) {
	.admin-overview__grid {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
}

.admin-overview__card {
	position: relative;
	background: var(--white);
	border: 1px solid var(--grey-200);
	border-radius: var(--panel-radius);
	padding: 1.25rem;
}

.admin-overview__card:not(.admin-overview__card--wide) {
	min-block-size: 6rem;
}

.admin-overview__card--version {
	container-type: inline-size;
}

.admin-overview__card-title {
	font-size: 0.85rem;
	color: var(--grey-600);
	text-transform: uppercase;
	letter-spacing: 0.03em;
	margin-block-end: 0.5rem;
}

.admin-overview__card-value {
	font-size: 2rem;
	font-weight: 700;
	color: var(--workspace-accent);
	font-variant-numeric: tabular-nums;
}

.admin-overview__card-value--version {
	font-size: clamp(0.9rem, 8cqi, 1.75rem);
	word-break: break-all;
	overflow-wrap: anywhere;
}

.admin-overview__card--wide {
	grid-column: 1 / -1;
}

.admin-overview__kv {
	display: grid;
	grid-template-columns: fit-content(45%) minmax(0, 1fr);
	overflow-wrap: anywhere;

	@media screen and (width <= 36rem) {
		grid-template-columns: minmax(0, 1fr);

		dt:not(:first-child) {
			margin-block-start: .5rem;
		}
	}
	column-gap: 1rem;
	row-gap: 0.25rem;
	margin-block-start: 1rem;
	font-size: 0.9rem;

	dt {
		font-weight: 600;
		color: var(--grey-700);
	}

	dd {
		margin: 0;
	}
}

.admin-overview__hint {
	color: var(--grey-600);
	margin-inline-start: 0.25rem;
}

.admin-overview__card-action {
	margin-block-start: 1rem;
}

.admin-overview__shares-breakdown {
	margin: .5rem 0 0;
	font-size: 0.75rem;
	color: var(--grey-500);
	text-align: start;
}

.admin-overview__external-icon {
	margin-inline-start: 0.35em;
	font-size: 0.85em;
	opacity: 0.7;
}
</style>
