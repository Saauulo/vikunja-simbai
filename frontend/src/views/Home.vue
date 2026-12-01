<template>
	<div class="workspace-home">
		<header class="workspace-hero">
			<div class="hero-copy">
				<p class="hero-kicker">
					<Icon icon="layer-group" />
					{{ $t('navigation.overview') }}
				</p>
				<h1>{{ salutation || $t('navigation.overview') }}</h1>
				<p class="hero-description">
					{{ $t('simbai.overviewDescription') }}
				</p>
			</div>
			<WorkspaceMotif class="hero-motif" />
		</header>

		<Message
			v-if="deletionScheduledAt !== null"
			variant="danger"
			class="mbe-4"
		>
			{{
				$t('user.deletion.scheduled', {
					date: formatDisplayDate(deletionScheduledAt),
					dateSince: formatDateSince(deletionScheduledAt),
				})
			}}
			<RouterLink :to="{name: 'user.settings.deletion'}">
				{{ $t('user.deletion.scheduledCancel') }}
			</RouterLink>
		</Message>
		<div class="workspace-grid">
			<div class="workspace-main">
				<section
					class="workspace-panel quick-add-panel"
					aria-labelledby="workspace-add-title"
				>
					<h2 id="workspace-add-title">
						<Icon icon="bolt" />
						{{ $t('project.kanban.addTask') }}
					</h2>
					<AddTask
						v-if="projectList.hasProjects"
						:autofocus="false"
						@tasksAdded="updateTaskKey"
					/>
					<template v-else-if="!projectList.isLoading">
						<p>{{ $t('simbai.startProject') }}</p>
						<XButton
							:to="{name: 'project.create'}"
							icon="plus"
							:shadow="false"
						>
							{{ $t('quickActions.cmds.newProject') }}
						</XButton>
					</template>
				</section>
				<ImportHint v-if="tasksLoaded" />
				<ShowTasks
					v-if="projectList.hasProjects"
					:key="showTasksKey"
					:label-ids="labelIds"
					class="overview-tasks"
					@tasksLoaded="tasksLoaded = true"
					@clearLabelFilter="handleClearLabelFilter"
				/>
			</div>
			<nav
				class="workspace-panel workspace-links"
				aria-labelledby="workspace-links-title"
			>
				<h2 id="workspace-links-title">
					{{ $t('simbai.quickLinks') }}
				</h2>
				<ul>
					<li
						v-for="link in workspaceLinks"
						:key="link.route"
					>
						<RouterLink :to="{name: link.route}">
							<span class="workspace-link-icon"><Icon :icon="link.icon" /></span>
							<span>{{ $t(link.label) }}</span>
							<Icon
								icon="angle-right"
								class="workspace-link-arrow"
							/>
						</RouterLink>
					</li>
				</ul>
			</nav>
		</div>
		<section
			v-if="authStore.settings.frontend_settings.show_last_viewed !== false && projectHistory.length > 0"
			class="workspace-history"
			aria-labelledby="workspace-history-title"
		>
			<h2 id="workspace-history-title">
				{{ $t('home.lastViewed') }}
			</h2>
			<ProjectCardGrid
				v-cy="'projectCardGrid'"
				:projects="projectHistory"
				:show-even-number-of-projects="true"
			/>
		</section>
	</div>
</template>

<script lang="ts" setup>
import {ref, computed, watch} from 'vue'
import {useRoute, useRouter} from 'vue-router'

import Message from '@/components/misc/Message.vue'
import ShowTasks from '@/views/tasks/ShowTasks.vue'
import ProjectCardGrid from '@/components/project/partials/ProjectCardGrid.vue'
import AddTask from '@/components/tasks/AddTask.vue'
import ImportHint from '@/components/home/ImportHint.vue'
import WorkspaceMotif from '@/components/home/WorkspaceMotif.vue'

import {getHistory} from '@/modules/projectHistory'
import {parseDateOrNull} from '@/helpers/parseDateOrNull'
import {parseQuickAddPrefill, QUICK_ADD_PREFILL_PARAMS} from '@/helpers/quickAddPrefill'
import {formatDateSince, formatDisplayDate} from '@/helpers/time/formatDate'
import {useDaytimeSalutation} from '@/composables/useDaytimeSalutation'

import {useProjects} from '@/composables/useProjects'
import {useAuthStore} from '@/stores/auth'
import {useBaseStore} from '@/stores/base'

const workspaceLinks = [
	{route: 'projects.index', label: 'project.projects', icon: 'layer-group'},
	{route: 'tasks.range', label: 'navigation.upcoming', icon: 'calendar'},
	{route: 'teams.index', label: 'team.title', icon: 'users'},
] as const

const salutation = useDaytimeSalutation()

const authStore = useAuthStore()
const projectList = useProjects()
const route = useRoute()
const router = useRouter()
const baseStore = useBaseStore()

watch(() => route.query, query => {
	const prefill = parseQuickAddPrefill(query)
	if (prefill === null) {
		return
	}
	baseStore.setQuickActionsActive(true, prefill)
	// Stripped so a reload doesn't open the dialog again.
	const rest = {...query}
	QUICK_ADD_PREFILL_PARAMS.forEach(param => delete rest[param])
	router.replace({name: 'home', query: rest})
}, {immediate: true})

const projectHistory = computed(() => {
	// If we don't check this, it tries to load the project background right after logging out	
	if(!authStore.authenticated) {
		return []
	}
	
	return getHistory()
		.map(l => projectList.projects[l.id])
		.filter(l => Boolean(l))
})

const tasksLoaded = ref(false)

const deletionScheduledAt = computed(() => parseDateOrNull(authStore.info?.deletion_scheduled_at))

// Extract label IDs from query parameter
const labelIds = computed(() => {
	const labelsParam = route.query.labels
	if (!labelsParam) {
		return undefined
	}
	return Array.isArray(labelsParam) ? labelsParam.filter((id): id is string => id !== null) : [labelsParam]
})

// This is to reload the tasks list after adding a new task through the global task add.
// FIXME: Should use pinia (somehow?)
const showTasksKey = ref(0)

function updateTaskKey() {
	showTasksKey.value++
}

function handleClearLabelFilter() {
	const query = {...route.query}
	delete query.labels
	router.push({
		name: route.name as string,
		query,
	})
}
</script>

<style scoped lang="scss">
.workspace-home {
	max-inline-size: 76rem;
	margin-inline: auto;
	padding-block-end: 3rem;
	container-type: inline-size;

	h2 {
		color: var(--text-strong);
		font-family: $family-sans-serif;
		font-size: 1.05rem;
		font-weight: 700 !important;
		letter-spacing: -.015em;
	}
}

.workspace-hero {
	position: relative;
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 1rem;
	min-block-size: 12.75rem;
	padding: clamp(1.25rem, 4cqi, 2.5rem);
	border-radius: 1.1rem;
	background: var(--workspace-gradient);
	color: #ffffff;

	h1 {
		margin-block: .85rem .65rem;
		font-family: $family-sans-serif;
		font-size: clamp(1.85rem, 5.5cqi, 3.2rem);
		font-weight: 800 !important;
		line-height: 1.08;
		letter-spacing: -.045em;
		overflow-wrap: anywhere;
	}
}

.hero-copy {
	min-inline-size: 0;
}

.hero-kicker {
	display: inline-flex;
	gap: .55rem;
	align-items: center;
	padding: .35rem .65rem;
	border: 1px solid #dbd0ff55;
	border-radius: .4rem;
	background: #eadfff14;
	color: #e5dcff;
	font-size: .66rem;
	font-weight: 800;
	letter-spacing: .12em;
	text-transform: uppercase;

	svg {
		color: #c7f5df;
	}
}

.hero-description {
	max-inline-size: 48ch;
	color: #e5dcff;
	font-size: .9rem;
}

.hero-motif {
	display: none;
	flex: 0 0 31%;
	max-inline-size: 17rem;

	@container (min-width: 34rem) {
		display: grid;
	}
}

.workspace-grid {
	display: grid;
	gap: 1rem;
	align-items: start;
	margin-block-start: 1.25rem;

	@container (min-width: 34rem) {
		grid-template-columns: minmax(0, 1fr) clamp(10.75rem, 29cqi, 16rem);
	}
}

.workspace-main {
	display: grid;
	gap: 1.25rem;
	min-inline-size: 0;
}

.workspace-panel {
	min-inline-size: 0;
	padding: clamp(1rem, 2.5cqi, 1.4rem);
	border: 1px solid var(--border);
	border-radius: var(--panel-radius);
	background: var(--white);

	h2 {
		margin-block-end: .85rem;
	}
}

.quick-add-panel {
	h2 {
		display: flex;
		gap: .5rem;
		align-items: center;

		svg {
			color: var(--workspace-accent);
			font-size: .9rem;
		}
	}

	p {
		margin-block-end: .8rem;
		color: var(--text-muted);
	}
}

.workspace-links li + li {
	border-block-start: 1px solid var(--border);
}

.workspace-links a {
	display: flex;
	gap: .65rem;
	align-items: center;
	min-block-size: 3rem;
	padding: .35rem .25rem;
	border-radius: .4rem;
	color: var(--text-strong);
	font-size: .8rem;
	font-weight: 700;

	&:hover {
		background: var(--workspace-tint);
		color: var(--workspace-accent);
	}
}

.workspace-link-icon {
	display: grid;
	flex: none;
	place-items: center;
	inline-size: 1.8rem;
	block-size: 1.8rem;
	border-radius: .45rem;
	background: var(--workspace-tint);
	color: var(--workspace-accent);
}

.workspace-link-arrow {
	flex: none;
	margin-inline-start: auto;
	color: var(--text-muted);

	[dir="rtl"] & {
		transform: scaleX(-1);
	}
}

.overview-tasks {
	inline-size: 100%;

	:deep(.title) {
		font-family: $family-sans-serif;
		font-size: 1.05rem;
		font-weight: 700 !important;
		letter-spacing: -.02em;
	}

	:deep(.tasks-empty) {
		margin-block-start: 0;
		padding: 1.25rem 1rem;
		border: 1px dashed var(--border);
		border-radius: .75rem;
		background: var(--white);
		color: var(--text-muted);
		font-size: .9rem;
	}

	:deep(.llama-cool) {
		display: none;
	}
}

.workspace-history {
	margin-block-start: 1.5rem;

	h2 {
		margin-block-end: .75rem;
	}
}
</style>
