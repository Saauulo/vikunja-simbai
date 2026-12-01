<template>
	<DatepickerShell
		v-model:open="isPopupOpen"
		:sheet-title="$t('misc.dateRange')"
		:selections="selections"
	>
		<template #trigger="{toggle, isOpen}">
			<slot
				name="trigger"
				:toggle="toggle"
				:is-open="isOpen"
				:button-text="buttonText"
			/>
		</template>
		<template #default>
			<component
				:is="calendarDays ? 'form' : 'div'"
				@submit.prevent="applyCalendarRange"
			>
				<div class="date-fields">
					<label class="label">
						{{ $t('input.datepickerRange.from') }}
						<input
							v-model="from"
							class="input"
							type="text"
							:aria-invalid="calendarRangeError || undefined"
						>
					</label>
					<label class="label">
						{{ $t('input.datepickerRange.to') }}
						<input
							v-model="to"
							class="input"
							type="text"
							:aria-invalid="calendarRangeError || undefined"
						>
					</label>
				</div>
				<p
					v-if="calendarRangeError"
					class="calendar-range-error"
					role="alert"
				>
					{{ $t('input.datepickerRange.invalidRange') }}
				</p>
				<XButton
					v-if="calendarDays"
					type="submit"
					variant="secondary"
					class="apply-range"
					:shadow="false"
				>
					{{ $t('input.datepickerRange.applyRange') }}
				</XButton>
			</component>

			<CalendarMonth
				mode="range"
				:range-start="rangeStart"
				:range-end="rangeEnd"
				@pick="pickDay"
			/>
		</template>
	</DatepickerShell>
</template>

<script lang="ts" setup>
import {computed, ref, watch} from 'vue'
import {useI18n} from 'vue-i18n'

import {parseDateOrString} from '@/helpers/time/parseDateOrString'
import {formatDate} from '@/helpers/time/formatDate'
import {parseDateMath} from '@/helpers/time/parseDateMath'
import {
	isCalendarRangeOrdered,
	parseCalendarDate,
	parseCalendarRangeInput,
} from '@/helpers/time/calendarDateRange'

import {useRangePick} from '@/composables/useRangePick'

import CalendarMonth from '@/components/input/datepicker/CalendarMonth.vue'
import DatepickerShell from '@/components/date/DatepickerShell.vue'
import {DATE_RANGES} from '@/components/date/dateRanges'

const props = withDefaults(defineProps<{
	// null for a side that's been cleared (the Custom option) — emitted, so accepted too.
	modelValue?: {
		dateFrom: Date | string | null,
		dateTo: Date | string | null,
	},
	calendarDays?: boolean,
}>(), {
	modelValue: () => ({dateFrom: null, dateTo: null}),
	calendarDays: false,
})

const emit = defineEmits<{
	'update:modelValue': [value: {
		dateFrom: Date | string | null,
		dateTo: Date | string | null
	}]
}>()

const {t} = useI18n({useScope: 'global'})

const from = ref('')
const to = ref('')
const calendarRangeError = ref(false)

function syncFields() {
	const {dateFrom, dateTo} = props.modelValue
	from.value = typeof dateFrom === 'string' ? dateFrom : (dateFrom?.toISOString() ?? '')
	to.value = typeof dateTo === 'string' ? dateTo : (dateTo?.toISOString() ?? '')
}

watch(() => props.modelValue, syncFields, {immediate: true})

function emitChanged() {
	const args = {
		dateFrom: from.value === '' ? null : from.value,
		dateTo: to.value === '' ? null : to.value,
	}
	emit('update:modelValue', args)
}

watch([from, to], () => {
	calendarRangeError.value = false
	if (!props.calendarDays) emitChanged()
})

function applyCalendarRange() {
	if (!props.calendarDays) return

	const start = parseCalendarRangeInput(from.value)
	const end = parseCalendarRangeInput(to.value)
	if (!start || !end || !isCalendarRangeOrdered(start, end)) {
		calendarRangeError.value = true
		return
	}

	emit('update:modelValue', {dateFrom: start, dateTo: end})
	isPopupOpen.value = false
}

function asDate(value: string): Date | null {
	if (props.calendarDays && parseCalendarDate(value)) return parseDateMath(value)
	const parsed = parseDateOrString(value, null)
	return parsed instanceof Date ? parsed : parseDateMath(value)
}

// Datemath ends are exclusive (`now/d+1d` is tomorrow 00:00), so step back into the last included day.
function asEndDate(value: string): Date | null {
	if (props.calendarDays && parseCalendarDate(value)) return parseDateMath(value)
	const parsed = parseDateOrString(value, null)
	if (parsed instanceof Date) {
		return parsed
	}
	const end = parseDateMath(value)
	return end && new Date(end.getTime() - 1)
}

const isPopupOpen = ref(false)
watch(isPopupOpen, open => {
	if (props.calendarDays && open) {
		syncFields()
		calendarRangeError.value = false
	}
})

const {rangeStart, rangeEnd, pickDay, reset: resetPendingRange} = useRangePick(
	() => asDate(from.value),
	() => asEndDate(to.value),
	(start, end) => {
		from.value = formatDate(start, props.calendarDays ? 'YYYY-MM-DD' : 'YYYY-MM-DD 00:00')
		to.value = formatDate(end, props.calendarDays ? 'YYYY-MM-DD' : 'YYYY-MM-DD 23:59')
		if (props.calendarDays) applyCalendarRange()
	},
	isPopupOpen,
)

function setDateRange(range: string[] | null) {
	resetPendingRange()
	if (range === null) {
		from.value = ''
		to.value = ''

		return
	}

	from.value = range[0] ?? ''
	to.value = range[1] ?? ''
	if (props.calendarDays) emitChanged()
}

const customRangeActive = computed<boolean>(() => {
	return !Object.values(DATE_RANGES).some(range => from.value === range[0] && to.value === range[1])
})

const selections = computed(() => [
	{
		key: 'custom',
		label: t('misc.custom'),
		active: customRangeActive.value,
		onSelect: () => setDateRange(null),
	},
	...Object.entries(DATE_RANGES).map(([text, range]) => ({
		key: text,
		label: t(`input.datepickerRange.ranges.${text}`),
		active: from.value === range[0] && to.value === range[1],
		onSelect: () => setDateRange([...range]),
	})),
])

const buttonText = computed<string>(() => {
	if (from.value === '' || to.value === '') {
		return t('task.show.select')
	}

	// Show the preset's name when the range matches one, rather than the raw datemath.
	const preset = Object.entries(DATE_RANGES).find(
		([, range]) => from.value === range[0] && to.value === range[1],
	)
	if (preset) {
		return t(`input.datepickerRange.ranges.${preset[0]}`)
	}

	return t('input.datepickerRange.fromto', {
		from: from.value,
		to: to.value,
	})
})
</script>

<style lang="scss" scoped>
.date-fields {
	display: flex;
	gap: .5rem;
	margin-block-end: .5rem;

	.label {
		flex: 1;
		min-inline-size: 0;
	}
}

.apply-range {
	margin-block-end: .75rem;
	text-transform: none;
}

.calendar-range-error {
	margin-block-end: .5rem;
	color: var(--danger);
}
</style>
