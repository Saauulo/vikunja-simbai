<template>
	<div
		v-cy="'projects-list'"
		class="content loader-container"
		:class="{'is-loading': loading}"
	>
		<h1 class="project-heading">
			{{ $t('project.projects') }}
		</h1>
		<header class="project-header">
			<input
				v-model="search"
				type="search"
				class="input project-search"
				:aria-label="$t('project.search')"
				:placeholder="$t('project.search')"
			>
			<FancyCheckbox
				v-model="showArchived"
				v-cy="'show-archived-check'"
			>
				{{ $t('project.showArchived') }}
			</FancyCheckbox>

			<div class="action-buttons">
				<XButton
					:to="{name: 'filters.create'}"
					icon="filter"
					variant="secondary"
					:shadow="false"
				>
					{{ $t('filters.create.title') }}
				</XButton>
				<XButton
					v-cy="'new-project'"
					:to="{name: 'project.create'}"
					icon="plus"
				>
					{{ $t('project.create.header') }}
				</XButton>
			</div>
		</header>

		<p
			v-if="search.trim() && !projectList.isLoading && !projects.length"
			class="empty-results"
			role="status"
		>
			{{ $t('filters.noResults') }}
		</p>
		<ProjectCardGrid
			:projects="projects"
			:show-archived="showArchived"
		/>
	</div>
</template>

<script setup lang="ts">
import {getProjectTitle} from '@/helpers/getProjectTitle'
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'

import FancyCheckbox from '@/components/input/FancyCheckbox.vue'
import ProjectCardGrid from '@/components/project/partials/ProjectCardGrid.vue'

import {useTitle} from '@/composables/useTitle'
import {useStorage} from '@vueuse/core'

import {useProjects} from '@/composables/useProjects'
import {useDelayedLoading} from '@/composables/useDelayedLoading'

const {t} = useI18n()
const projectList = useProjects()

useTitle(() => t('project.title'))
const showArchived = useStorage('showArchived', false)

const loading = useDelayedLoading(() => projectList.isLoading)
const search = ref('')
const projects = computed(() => {
	const term = search.value.trim().toLocaleLowerCase()
	return projectList.projectsArray.filter(project =>
		(showArchived.value || !project.is_archived) &&
		getProjectTitle(project).toLocaleLowerCase().includes(term),
	)
})
</script>

<style lang="scss" scoped>
.project-heading {
	font-size: clamp(1.5rem, 3vw, 2rem);
	letter-spacing: -.025em;
}

.project-header {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	padding: 1rem;
	background: var(--scheme-main);
	border: 1px solid var(--card-border-color);
	border-radius: var(--panel-radius);
	gap: 1rem;
	margin-block-end: 1rem;

	@media screen and (max-width: $tablet) {
		flex-direction: column;
		align-items: stretch;
	}
}

.action-buttons {
	display: flex;
	justify-content: space-between;
	gap: 1rem;

	@media screen and (max-width: $tablet) {
		inline-size: 100%;
		flex-direction: column;
		align-items: stretch;
	}
}

.project-search {
	flex: 1 1 14rem;
	max-inline-size: 24rem;

	@media screen and (max-width: $tablet) {
		flex: none;
		max-inline-size: none;
	}
}

.empty-results {
	text-align: center;
	padding: 2rem;
	color: var(--text-muted);
}
</style>
