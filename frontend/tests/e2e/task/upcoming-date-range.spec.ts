import {test, expect} from '../../support/fixtures'
import type {Page} from '@playwright/test'
import {ProjectFactory} from '../../factories/project'
import {TaskFactory} from '../../factories/task'
import {UserFactory} from '../../factories/user'
import {login} from '../../support/authenticateUser'

function dateKey(date: Date) {
	const month = String(date.getMonth() + 1).padStart(2, '0')
	const day = String(date.getDate()).padStart(2, '0')
	return `${date.getFullYear()}-${month}-${day}`
}

async function pickPreset(page: Page, name: string) {
	const popup = page.locator('.datepicker-with-range-container .popup')
	const trigger = page.getByRole('button', {name: 'Select a date range'})

	await trigger.click()
	await popup.locator('.selections').getByRole('button', {name, exact: true}).click()
	await expect(page).toHaveTitle('Upcoming | SIMBAI Workspace')
	await expect(trigger).toContainText(name)
	if (!await popup.isVisible()) {
		await trigger.click()
	}

	return popup.locator('.calendar-month__cell:is(.is-selected, .is-in-range) button')
}

test.describe('Upcoming date range picker', () => {
	test('highlights a datemath preset in the calendar', async ({authenticatedPage: page}) => {
		await page.goto('/tasks/by/upcoming')

		const today = new Date()
		const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (today.getDay() + 6) % 7)
		const week = Array.from({length: 7}, (_, i) => dateKey(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)))

		const thisWeek = await pickPreset(page, 'This Week')
		await expect(thisWeek).toHaveCount(7)
		await expect(thisWeek.first()).toHaveAttribute('data-date', week[0])
		await expect(thisWeek.last()).toHaveAttribute('data-date', week[6])

		await page.keyboard.press('Escape')

		// The end of `now/d+1d` is exclusive, so tomorrow must not be highlighted.
		const todayRange = await pickPreset(page, 'Today')
		await expect(todayRange).toHaveCount(1)
		await expect(todayRange).toHaveAttribute('data-date', dateKey(today))
	})

	test.describe('calendar days in the account timezone', () => {
		test.use({timezoneId: 'America/New_York'})

		test('includes the full last day across the spring clock change', async ({page, apiContext}) => {
			const [user] = await UserFactory.create(1, {timezone: 'Europe/Madrid'})
			const [project] = await ProjectFactory.create(1, {owner_id: user.id})
			const tasks = [
				{title: 'Before range', due_date: '2026-03-28T22:59:59Z'},
				{title: 'First moment', due_date: '2026-03-28T23:00:00Z'},
				{title: 'Last minute', due_date: '2026-03-29T21:59:59Z'},
				{title: 'Following midnight', due_date: '2026-03-29T22:00:00Z'},
				{title: 'Undated task'},
			]
			await TaskFactory.seed(TaskFactory.table, tasks.map((task, i) => ({
				...TaskFactory.factory(),
				...task,
				id: i + 1,
				index: i + 1,
				project_id: project.id,
				created_by_id: user.id,
			})))
			await login(page, apiContext, user)
			await page.goto('/tasks/by/upcoming?from=2026-03-01&to=2026-03-31')

			const trigger = page.getByRole('button', {name: /Select a date range/})
			await trigger.click()
			const day = page.locator('button[data-date="2026-03-29"]')
			await day.click()
			await day.click()
			await expect(page).toHaveURL(/[?&]from=2026-03-29&to=2026-03-29/)
			await expect(trigger).toHaveAttribute('aria-expanded', 'false')
			const results = page.getByTestId('showTasks')
			await expect(results.getByText('First moment')).toBeVisible()
			await expect(results.getByText('Last minute')).toBeVisible()
			await expect(results.getByText('Before range')).toHaveCount(0)
			await expect(results.getByText('Following midnight')).toHaveCount(0)
			await expect(results.getByText('Undated task')).toHaveCount(0)

			await results.getByRole('checkbox', {name: 'Show overdue tasks'}).press('Space')
			await expect(results.getByText('Before range')).toBeVisible()
			await results.getByText('Show tasks without date', {exact: true}).click()
			await expect(results.getByText('Undated task')).toBeVisible()
			await page.reload()
			await expect(results.getByText('Last minute')).toBeVisible()
			await expect(results.getByText('Undated task')).toBeVisible()
			await expect(results.getByText('Following midnight')).toHaveCount(0)
		})
	})

	test('waits for a valid custom range before updating the URL', async ({authenticatedPage: page}) => {
		await page.goto('/tasks/by/upcoming')
		await page.getByRole('button', {name: /Select a date range/}).click()
		const popup = page.locator('.datepicker-with-range-container .popup')
		const from = popup.getByRole('textbox', {name: 'From'})
		const to = popup.getByRole('textbox', {name: 'To'})
		await from.fill('2026-04-02')
		await to.fill('2026-04-01')
		await popup.getByRole('button', {name: 'Apply range'}).click()
		await expect(popup.getByRole('alert')).toHaveText('Enter a valid start and end date in order.')
		await expect(page).toHaveURL(/\/tasks\/by\/upcoming$/)

		await to.fill('2026-04-02||+2d')
		await to.press('Enter')
		await expect(page).toHaveURL(url =>
			url.searchParams.get('from') === '2026-04-02' && url.searchParams.get('to') === '2026-04-02||+2d',
		)
		await expect(popup).toBeHidden()
		await expect(page.getByTestId('showTasks').getByText('No tasks in this date range.')).toBeVisible()
	})

	test('opens further result pages and resets the page when changing filters', async ({authenticatedPage: page}) => {
		const [project] = await ProjectFactory.create()
		await TaskFactory.create(51, {
			project_id: project.id,
			title: 'Paginated task',
			due_date: '2026-12-02T12:00:00Z',
		})
		await page.goto('/tasks/by/upcoming?from=2026-12-01&to=2026-12-03')
		const results = page.getByTestId('showTasks')
		await expect(results.getByText('Paginated task', {exact: true})).toHaveCount(50)
		await results.getByRole('link', {name: 'Goto page 2'}).click()
		await expect(page).toHaveURL(/[?&]page=2/)
		await expect(results.getByText('Paginated task', {exact: true})).toHaveCount(1)
		await results.getByRole('checkbox', {name: 'Show overdue tasks'}).press('Space')
		await expect(page).not.toHaveURL(/[?&]page=2/)
		await expect(results.getByText('Paginated task', {exact: true})).toHaveCount(50)
	})

	for (const width of [390, 1440]) {
		test(`shows recovery and a compact Spanish empty state at ${width}px`, async ({page, apiContext}) => {
			await page.setViewportSize({width, height: 900})
			const [user] = await UserFactory.create(1, {language: 'es-ES'})
			await login(page, apiContext, user)
			let fail = true
			await page.route(url => url.pathname === '/api/v2/tasks', route => {
				if (!fail) return route.continue()
				return route.fulfill({
					status: 503,
					json: {message: 'Service unavailable'},
				})
			})

			await page.goto('/tasks/by/upcoming')
			const results = page.getByTestId('showTasks')
			await expect(results.getByRole('heading', {name: 'Próximas', level: 1})).toBeVisible()
			await expect(results.getByRole('checkbox', {name: 'Incluir tareas sin fecha'})).toBeVisible()
			await expect(results.getByRole('alert')).toContainText('No se pudieron cargar las tareas.')
			await expect(results.getByText('No hay tareas en este rango.')).toHaveCount(0)

			fail = false
			await results.getByRole('button', {name: 'Reintentar'}).click()
			await expect(results.getByText('No hay tareas en este rango.')).toBeVisible()
			await expect(results.getByRole('alert')).toHaveCount(0)
			await expect(results.locator('.tasks-empty-icon')).toHaveCSS('inline-size', '48px')
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
		})
	}
})
