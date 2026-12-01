import {describe, expect, it} from 'vitest'
import {
	exclusiveCalendarRangeEnd,
	isCalendarRangeOrdered,
	parseCalendarRangeInput,
} from './calendarDateRange'

describe('calendar date ranges', () => {
	it.each([
		['2024-02-29', '2024-03-01'],
		['2026-03-29', '2026-03-30'],
		['2026-12-31', '2027-01-01'],
		['2026-03-29T21:59:00Z', '2026-03-29T21:59:00Z'],
		['now/w+1w', 'now/w+1w'],
	])('calculates the exclusive end for %s', (input, end) => {
		expect(exclusiveCalendarRangeEnd(input)).toBe(end)
	})

	it.each([
		[' 2026-03-29 ', '2026-03-29'],
		['2026-03-29T12:30', '2026-03-29 12:30'],
		['2026-03-29T23:59:30.001+02:00', '2026-03-29T23:59:30.001+02:00'],
		['2026-03-29||+1d', '2026-03-29||+1d'],
		['now/d+7d', 'now/d+7d'],
	])('accepts supported range input %s', (input, expected) => {
		expect(parseCalendarRangeInput(input)).toBe(expected)
	})

	it.each([
		[null],
		[['2026-03-29', '2026-03-30']],
		['2026-02-29'],
		['2026-03-29 24:00'],
		['now/d+'],
		["now' || done = true"],
	])('rejects invalid input %j', input => {
		expect(parseCalendarRangeInput(input)).toBeUndefined()
	})

	it('accepts a single calendar day and rejects a reversed range', () => {
		expect(isCalendarRangeOrdered('2026-03-29', '2026-03-29')).toBe(true)
		expect(isCalendarRangeOrdered('2026-03-30', '2026-03-29')).toBe(false)
	})
})
