import {parseDateMath} from './parseDateMath'

const CALENDAR_DATE = /^\d{4}-\d{2}-\d{2}$/
const LOCAL_DATE_TIME = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})$/
const ABSOLUTE_DATE = /^(\d{4}-\d{2}-\d{2})(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2}))?(?:\|\|[+\-/].+)?$/

export function parseCalendarDate(value: string) {
	if (!CALENDAR_DATE.test(value)) return null
	const date = new Date(`${value}T00:00:00Z`)
	return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null
}

export function parseCalendarRangeInput(input: unknown): string | undefined {
	if (typeof input !== 'string') return
	const value = input.trim()
	if (value.length > 128 || /[^\dA-Za-z +:./|-]/.test(value)) return

	const localTime = value.match(LOCAL_DATE_TIME)
	const absolute = value.match(ABSOLUTE_DATE)
	const calendarDate = (localTime ?? absolute)?.[1]
	if (!calendarDate && !value.startsWith('now')) return
	if (calendarDate && (!parseCalendarDate(calendarDate) || calendarDate < '0002-01-01')) return

	const parsed = parseDateMath(localTime ? value.replace(' ', 'T') : value)
	if (!parsed || !Number.isFinite(parsed.getTime())) return
	return localTime ? `${localTime[1]} ${localTime[2]}` : value
}

// Date-only bounds are interpreted in filter_timezone by the API. Advance the calendar day
// in UTC so the browser's timezone and daylight saving changes cannot shift the date.
export function exclusiveCalendarRangeEnd(value: string) {
	const day = parseCalendarDate(value)
	if (!day) return value
	day.setUTCDate(day.getUTCDate() + 1)
	return day.getUTCFullYear() > 9999 ? `${value}||+1d` : day.toISOString().slice(0, 10)
}

export function isCalendarRangeOrdered(from: string, to: string) {
	const end = exclusiveCalendarRangeEnd(to)
	const isInstant = (value: string) => /(?:Z|[+-]\d\d:\d\d)$/.test(value) && !value.includes('||')
	// A browser may be in a different timezone from the account. Only compare bounds
	// expressed in the same frame of reference here.
	if (isInstant(from) !== isInstant(end)) return true
	const now = new Date()
	const startDate = parseDateMath(from.replace(' ', 'T'), now)
	const endDate = parseDateMath(end.replace(' ', 'T'), now)
	return startDate !== null && endDate !== null && startDate < endDate
}
