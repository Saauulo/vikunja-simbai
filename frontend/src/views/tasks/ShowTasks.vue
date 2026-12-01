<template>
	<div
		v-cy="'showTasks'"
		class="is-max-width-desktop has-text-start"
	>
		<component
			:is="showAll ? 'h2' : 'h1'"
			class="tasks-title"
		>
			{{ pageTitle }}
		</component>
		<Message
			v-if="filteredLabels.length > 0"
			class="label-filter-info mbe-2"
		>
			<i18n-t
				keypath="task.show.filterByLabel"
				tag="span"
				class="filter-label-text"
			>
				<template #label>
					<XLabel
						v-for="label in filteredLabels"
						:key="label.id"
						:label="label"
					/>
				</template>
			</i18n-t>
			<BaseButton
				v-tooltip="$t('task.show.clearLabelFilter')"
				class="clear-filter-button"
				:aria-label="$t('task.show.clearLabelFilter')"
				@click="clearLabelFilter"
			>
				<Icon icon="times" />
			</BaseButton>
		</Message>
		<Message
			v-if="savedFilterIgnored"
			class="mbe-2"
		>
			{{ $t('task.show.savedFilterIgnored') }}
		</Message>
		<div
			v-if="!showAll"
			class="show-tasks-options"
		>
			<DatepickerWithRange
				:model-value="dateRange"
				calendar-days
				@update:modelValue="setDate"
			>
				<template #trigger="{toggle, isOpen}">
					<XButton
						class="range-button"
						variant="secondary"
						icon="calendar"
						:shadow="false"
						:aria-expanded="isOpen"
						@click.prevent.stop="toggle()"
					>
						<span class="is-sr-only">{{ $t('task.show.select') }}. </span>
						{{ rangeTitle }}
					</XButton>
				</template>
			</DatepickerWithRange>
			<FancyCheckbox
				:model-value="showNulls"
				@update:modelValue="show => setOption('showNulls', show)"
			>
				{{ $t('task.show.noDates') }}
			</FancyCheckbox>
			<FancyCheckbox
				:model-value="showOverdue"
				@update:modelValue="show => setOption('showOverdue', show)"
			>
				{{ $t('task.show.overdue') }}
			</FancyCheckbox>
		</div>

		<div
			class="task-results"
			:aria-busy="isFetching"
		>
			<Message
				v-if="isError"
				variant="danger"
			>
				<div class="task-results-error">
					<p>{{ $t(hasTasks ? 'task.show.refreshError' : 'task.show.loadError') }}</p>
					<XButton
						variant="secondary"
						:shadow="false"
						:loading="isFetching"
						@click="isFetching || updateTasks()"
					>
						{{ $t('sharing.retry') }}
					</XButton>
				</div>
			</Message>
			<Card
				v-if="hasTasks"
				:padding="false"
				class="has-overflow"
				:has-content="false"
				:loading="isFetching"
			>
				<ul class="p-2 tasks">
					<li
						v-for="task in tasks"
						:key="task.id"
					>
						<SingleTaskInProject
							:show-project="true"
							:the-task="task"
							:can-mark-as-done="(projectList.projects[task.project_id]?.max_permission ?? 0) > PERMISSIONS.READ"
							@taskUpdated="updateTasks"
						/>
					</li>
				</ul>
			</Card>
			<div
				v-else-if="isSuccess && !isFetching && page <= Math.max(totalPages, 1)"
				class="tasks-empty"
				role="status"
			>
				<SimbaiMark
					v-if="!showAll"
					class="tasks-empty-icon"
					aria-hidden="true"
					focusable="false"
				/>
				<p>{{ $t(showAll ? 'task.show.noTasks' : 'task.show.noTasksInRange') }}</p>
			</div>
			<div
				v-else-if="showLoading"
				role="status"
			>
				<Loading
					variant="small"
					aria-hidden="true"
				/>
				<span class="is-sr-only">{{ $t('misc.loading') }}</span>
			</div>
			<Pagination
				v-if="!showAll && totalPages > 1"
				:total-pages="totalPages"
				:current-page="page"
			/>
		</div>
	</div>
</template>

<script setup lang="ts">
import {computed, watch, watchEffect} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {useRouteQuery} from '@vueuse/router'
import {useI18n} from 'vue-i18n'

import {formatDate} from '@/helpers/time/formatDate'
import {
	exclusiveCalendarRangeEnd,
	parseCalendarDate,
} from '@/helpers/time/calendarDateRange'
import {setTitle} from '@/helpers/setTitle'

import BaseButton from '@/components/base/BaseButton.vue'
import Icon from '@/components/misc/Icon'
import Message from '@/components/misc/Message.vue'
import Loading from '@/components/misc/Loading.vue'
import Pagination from '@/components/misc/Pagination.vue'
import FancyCheckbox from '@/components/input/FancyCheckbox.vue'
import SingleTaskInProject from '@/components/tasks/partials/SingleTaskInProject.vue'
import DatepickerWithRange from '@/components/date/DatepickerWithRange.vue'
import XLabel from '@/components/tasks/partials/Label.vue'
import {DATE_RANGES} from '@/components/date/dateRanges'
import SimbaiMark from '@/assets/simbai-mark.svg?component'
import {useAuthStore} from '@/stores/auth'
import {useProjects} from '@/composables/useProjects'
import {useLabels} from '@/composables/useLabels'
import {normalizePageNumber} from '@/client/queries/pagination'
import type {TaskFilterParams, TaskScope} from '@/client/queries/tasks'
import {useTasks} from '@/composables/useTasks'
import {useClampedPage} from '@/composables/useClampedPage'
import {useDelayedLoading} from '@/composables/useDelayedLoading'
import {PERMISSIONS} from '@/constants/permissions'

const props = withDefaults(defineProps<{
	dateFrom?: string,
	dateTo?: string,
	showNulls?: boolean,
	showOverdue?: boolean,
	labelIds?: string[],
}>(), {
	showNulls: false,
	showOverdue: false,
	dateFrom: undefined,
	dateTo: undefined,
	labelIds: undefined,
})

const emit = defineEmits<{
	'tasksLoaded': [loaded: true],
	'clearLabelFilter': [],
}>()

const authStore = useAuthStore()
const projectList = useProjects()
const {getLabelById} = useLabels()

const route = useRoute()
const router = useRouter()
const {t, locale} = useI18n({useScope: 'global'})

const showAll = computed(() => typeof props.dateFrom === 'undefined' || typeof props.dateTo === 'undefined')
const dateRange = computed(() => ({
	dateFrom: props.dateFrom ?? null,
	dateTo: props.dateTo ?? null,
}))
const routePage = useRouteQuery('page', '1', {transform: normalizePageNumber})
const page = computed({
	get: () => showAll.value ? 1 : routePage.value,
	set: value => { routePage.value = value },
})
const filterIdUsedOnOverview = computed(() => authStore.settings?.frontend_settings?.filter_id_used_on_overview)

const filteredLabels = computed(() => {
	if (!props.labelIds || props.labelIds.length === 0) {
		return []
	}
	return props.labelIds
		.map(id => getLabelById(Number(id)))
		.filter(label => label !== null && label !== undefined)
})

const savedFilterIgnored = computed(() => {
	return filteredLabels.value.length > 0
		&& filterIdUsedOnOverview.value
		&& typeof projectList.projects[filterIdUsedOnOverview.value] !== 'undefined'
})

const pageTitle = computed(() => t(showAll.value ? 'task.show.titleCurrent' : 'navigation.upcoming'))
const rangeTitle = computed(() => {
	const {dateFrom, dateTo} = dateRange.value
	if (!dateFrom || !dateTo) return t('task.show.select')

	const preset = Object.entries(DATE_RANGES).find(([, values]) => dateFrom === values[0] && dateTo === values[1])
	if (preset) return t(`input.datepickerRange.ranges.${preset[0]}`)

	const startDay = parseCalendarDate(dateFrom)
	const endDay = parseCalendarDate(dateTo)
	if (startDay && endDay && startDay <= endDay) {
		const formatter = new Intl.DateTimeFormat(locale.value, {
			day: 'numeric',
			month: 'short',
			year: 'numeric',
			timeZone: 'UTC',
		})
		return formatter.formatRange(startDay, endDay)
	}

	return t('input.datepickerRange.fromto', {
		from: formatDate(dateFrom, 'lll') || dateFrom,
		to: formatDate(dateTo, 'lll') || dateTo,
	})
})

function setDate({dateFrom, dateTo}: {dateFrom: Date | string | null, dateTo: Date | string | null}) {
	if (typeof dateFrom !== 'string' || typeof dateTo !== 'string') return
	if (dateFrom === props.dateFrom && dateTo === props.dateTo) return
	setFilters({from: dateFrom, to: dateTo})
}

function setOption(option: 'showOverdue' | 'showNulls', show: boolean) {
	setFilters({[option]: show ? 'true' : undefined})
}

function setFilters(filters: Record<string, string | undefined>) {
	router.push({
		query: {
			...route.query,
			...filters,
			page: undefined,
		},
	})
}

function clearLabelFilter() {
	emit('clearLabelFilter')
}

const taskScope = computed<TaskScope>(() => {
	const params: TaskFilterParams = {
		sort_by: ['due_date', 'priority', 'id'],
		order_by: ['asc', 'desc', 'desc'],
		filter: 'done = false',
		filter_include_nulls: props.showNulls,
		q: '',
		expand: ['comment_count', 'is_unread'],
		filter_timezone: authStore.settings?.timezone,
	}

	const {dateFrom, dateTo} = props
	if (dateFrom && dateTo) {
		params.filter += ` && due_date < '${exclusiveCalendarRangeEnd(dateTo)}'`
		if (!props.showOverdue) {
			params.filter += ` && due_date >= '${dateFrom}'`
		}
	}

	// Add label filtering
	if (props.labelIds && props.labelIds.length > 0) {
		const labelFilter = `labels in ${props.labelIds.join(', ')}`
		params.filter += params.filter ? ` && ${labelFilter}` : labelFilter
	}

	const filterId = filterIdUsedOnOverview.value
	let project = null
	if (showAll.value && filterId && typeof projectList.projects[filterId] !== 'undefined'
		&& (!props.labelIds || props.labelIds.length === 0)) {
		project = filterId
	}

	return {project, params}
})

const taskQuery = useTasks(taskScope, {
	enabled: () => authStore.authenticated,
	page,
	meta: {handlesError: true},
})
const {tasks, totalPages, isSuccess, isFetching, isError} = taskQuery
const hasTasks = computed(() => tasks.value.length > 0)
const showLoading = useDelayedLoading(isFetching)
useClampedPage(page, taskQuery)

function updateTasks() { return taskQuery.refetch() }

watch(taskQuery.data, data => {
	if (data) emit('tasksLoaded', true)
}, {immediate: true})
watchEffect(() => setTitle(pageTitle.value))
</script>

<style lang="scss" scoped>
.tasks {
	list-style: none;
	margin: 0;
}

.tasks-title {
	margin-block-end: 1rem;
	color: var(--text);
	font-family: $family-sans-serif;
	font-size: clamp(1.5rem, 3vw, 2rem);
	font-weight: 700;
	line-height: 1.2;
}

.show-tasks-options {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: .5rem 1rem;
	margin-block-end: 1rem;

	:deep(.base-checkbox__label) {
		align-items: center;
		min-block-size: 2rem;
	}

	:deep(.fancy-checkbox__content) {
		font-size: .9rem;
	}
}

.range-button {
	text-transform: none;
}

.task-results-error {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: .75rem;
}

.task-results > :deep(.message-wrapper) {
	margin-block-end: .75rem;
}

.tasks-empty {
	display: grid;
	justify-items: center;
	gap: .75rem;
	padding: 1.5rem 1rem;
	border: 1px dashed var(--border);
	border-radius: var(--panel-radius);
	background: var(--white);
	color: var(--text-muted);
	text-align: center;
}

.tasks-empty-icon {
	inline-size: 3rem;
	block-size: 3rem;
}

.label-filter-info {
	margin-block-end: 1rem;
	
	.clear-filter-button {
		margin-inline-start: auto;
		padding: 0.25rem 0.5rem;
		
		&:hover {
			color: var(--danger);
		}
	}

	:deep(.message.info) {
		inline-size: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
	}
}
</style>
