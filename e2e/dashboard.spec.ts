import { expect, test as base } from '@playwright/test'
import { THEMES } from '../src/lib/themes'

const test = base.extend<{ seenThemePicker: boolean }>({
  seenThemePicker: [true, { option: true }],
})

test.beforeEach(async ({ page, baseURL, seenThemePicker }) => {
  if (seenThemePicker && baseURL) {
    await page.addInitScript(
      ({ origin, ids }) => {
        if (window.location.origin === origin)
          localStorage.setItem('logtime.seenThemes', JSON.stringify(ids))
      },
      { origin: new URL(baseURL).origin, ids: THEMES.map(({ id }) => id) },
    )
  }
  await page.clock.setFixedTime(new Date('2026-09-09T12:00:00Z'))
  await page.route('**/api/get_log', (route) =>
    route.fulfill({
      json: {
        'hydra:member': [
          {
            totalHours:
              route.request().postDataJSON().startDate ===
              route.request().postDataJSON().endDate
                ? 2
                : 42,
          },
        ],
      },
    }),
  )
})

test.describe('first visit', () => {
  test.use({ seenThemePicker: false })

  test('introduces the themes once and lets visitors reopen the picker', async ({
    page,
  }) => {
    await page.goto('/')
    const html = page.locator('html')
    const dialog = page.getByRole('dialog', { name: 'Choose theme' })
    const picker = page.getByRole('button', { name: 'Choose theme' })

    await expect(dialog).toBeVisible()
    await expect(
      dialog.getByRole('button', { name: 'Original', pressed: true }),
    ).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Showcase' })).toBeVisible()
    await expect(
      dialog.getByRole('button', { name: 'Chronicle' }),
    ).toBeVisible()
    await expect(dialog.getByText('New', { exact: true })).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    await page.reload()
    await expect(picker).toBeVisible()
    await expect(html).toHaveAttribute('data-theme', 'dark')
    await expect(dialog).toBeHidden()
    await picker.click()
    await dialog.getByRole('button', { name: 'Showcase', exact: true }).click()
    await expect(html).toHaveAttribute('data-theme', 'showcase')

    await page.reload()
    await expect(picker).toBeVisible()
    await expect(html).toHaveAttribute('data-theme', 'showcase')
    await expect(dialog).toBeHidden()
    await page.getByLabel('Your campus login').fill('test-student')
  })

  test('announces an added theme once without switching the saved theme', async ({
    page,
    baseURL,
  }) => {
    await page.addInitScript(
      ({ origin, seenIds }) => {
        if (
          window.location.origin === origin &&
          localStorage.getItem('logtime.seenThemes') === null
        ) {
          localStorage.setItem('logtime.seenThemes', JSON.stringify(seenIds))
          localStorage.setItem('logtime.theme', 'showcase')
        }
      },
      {
        origin: new URL(baseURL!).origin,
        seenIds: THEMES.map(({ id }) => id).filter((id) => id !== 'chronicle'),
      },
    )

    await page.goto('/')
    const html = page.locator('html')
    const dialog = page.getByRole('dialog', { name: 'Choose theme' })
    const newBadge = dialog.getByText('New', { exact: true })
    await expect(dialog).toBeVisible()
    await expect(
      dialog.getByText('New theme available', { exact: true }),
    ).toBeVisible()
    await expect(newBadge).toHaveCount(1)
    await expect(
      dialog
        .getByRole('button', { name: 'Chronicle', exact: true })
        .getByText('New', { exact: true }),
    ).toBeVisible()
    await expect(html).toHaveAttribute('data-theme', 'showcase')

    await dialog.getByRole('button', { name: 'Close theme picker' }).click()
    await page.reload()
    const picker = page.getByRole('button', { name: 'Choose theme' })
    await expect(picker).toBeVisible()
    await expect(dialog).toBeHidden()
    await expect(html).toHaveAttribute('data-theme', 'showcase')
    await picker.click()
    await expect(dialog).toBeVisible()
    await expect(newBadge).toHaveCount(0)
  })
})

test('Original switches between light and dark and remembers its appearance', async ({
  page,
}) => {
  await page.goto('/')
  const html = page.locator('html')
  const picker = page.getByRole('button', { name: 'Choose theme' })
  const dialog = page.getByRole('dialog', { name: 'Choose theme' })
  const appearance = dialog.getByRole('group', { name: 'Original appearance' })

  await picker.click()
  await appearance.getByRole('button', { name: 'Light', exact: true }).click()
  await expect(dialog).toBeHidden()
  await expect(html).toHaveAttribute('data-theme', 'light')
  await expect(page.locator('body')).toHaveCSS(
    'background-color',
    'rgb(243, 241, 236)',
  )

  await page.reload()
  await expect(html).toHaveAttribute('data-theme', 'light')
  await picker.click()
  await dialog.getByRole('button', { name: 'Showcase', exact: true }).click()
  await expect(html).toHaveAttribute('data-theme', 'showcase')
  await picker.click()
  await dialog.getByRole('button', { name: 'Original', exact: true }).click()
  await expect(html).toHaveAttribute('data-theme', 'light')

  await picker.click()
  await appearance.getByRole('button', { name: 'Dark', exact: true }).click()
  await expect(dialog).toBeHidden()
  await expect(html).toHaveAttribute('data-theme', 'dark')
})

test('check progress, keep every day visible, and save preferences', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Daily hours' })).toBeVisible()
  await expect(page.getByRole('progressbar')).toHaveAttribute(
    'aria-valuetext',
    'No data loaded',
  )
  await page.getByLabel('Your campus login').fill('test-student')
  await page.getByRole('button', { name: 'Check hours' }).click()
  await expect(page.getByRole('status')).toContainText(
    'Loaded for test-student',
  )
  await expect(page.getByRole('progressbar')).toHaveAttribute(
    'aria-valuetext',
    '42.0 of 120 hours',
  )
  await expect(page.locator('.remaining')).toContainText('78.0')
  await expect(page.locator('.day-card')).toHaveCount(31)
  await expect(page.locator('.day-card.is-logged')).toHaveCount(13)
  await expect(page.locator('.day-card.is-future')).toHaveCount(18)
  await expect(page.locator('header')).toHaveCount(0)
  await page.getByLabel('Required hours').fill('42')
  await expect(page.getByText('Requirement met', { exact: true })).toBeVisible()
  await expect(page.locator('.remaining')).toContainText('0.0')
  await page.getByLabel('Required hours').fill('150')
  // Include zero, short, and long sessions in visual checks.
  await page.route('**/api/get_log', (route) => {
    const { startDate, endDate } = route.request().postDataJSON()
    if (startDate !== endDate)
      return route.fulfill({ json: { totalHours: 65.1 } })
    const day = new Date(route.request().postDataJSON().startDate).getUTCDate()
    const hours = [0, 3.5, 6.2, 8.4, 10.1, 4.7, 0, 7.3, 5.8, 2.5][day % 10]
    return route.fulfill({ json: { hours } })
  })
  await page.getByRole('button', { name: 'Refresh' }).click()
  await expect(page.getByRole('status')).toContainText(
    'Loaded for test-student',
  )
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.screenshot({
    path: 'test-results/dashboard-dark.png',
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Choose theme' }).click()
  await page.getByRole('button', { name: 'Showcase', exact: true }).click()
  await page.screenshot({
    path: 'test-results/dashboard-desktop.png',
    fullPage: true,
  })
  await page.reload()
  await expect(page.getByLabel('Required hours')).toHaveValue('150')
  await expect(page.getByLabel('Your campus login')).toHaveValue('test-student')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'showcase')
  expect(errors).toEqual([])
})

test('Showcase changes the dashboard while retaining its controls', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1280, height: 812 })
  await page.goto('/')
  const html = page.locator('html')
  const picker = page.getByRole('button', { name: 'Choose theme' })
  const dialog = page.getByRole('dialog', { name: 'Choose theme' })

  await expect(html).toHaveAttribute('data-theme', 'dark')
  await picker.click()
  await dialog.getByRole('button', { name: 'Showcase', exact: true }).click()
  await expect(html).toHaveAttribute('data-theme', 'showcase')
  await expect(page.locator('body')).toHaveCSS(
    'background-color',
    'rgb(233, 233, 236)',
  )
  const summaryGrid = () =>
    page
      .locator('.summary')
      .evaluate(
        (summary) => getComputedStyle(summary, '::before').backgroundImage,
      )
  await expect.poll(summaryGrid).toContain('linear-gradient')
  await expect(page.locator('.total-hours')).toHaveCSS('font-family', /serif/i)
  const summaryColumns = () =>
    page.locator('.summary').evaluate((summary) => {
      const ruler = summary.querySelector('.ruler')!.getBoundingClientRect()
      const stats = summary.querySelector('.stats')!.getBoundingClientRect()
      return ruler.right <= stats.left ? 'beside' : 'stacked'
    })
  await expect.poll(summaryColumns).toBe('beside')
  await expect(page.locator('.chart-axis')).toBeHidden()
  const dayCards = page.locator('.day-card')
  await expect(dayCards).toHaveCount(31)
  const topOf = (index: number) =>
    dayCards.nth(index).evaluate((card) => card.getBoundingClientRect().top)
  expect(await topOf(6)).toBe(await topOf(0))
  expect(await topOf(7)).toBeGreaterThan(await topOf(0))

  await page.setViewportSize({ width: 375, height: 812 })
  await expect.poll(summaryColumns).toBe('stacked')
  expect(await topOf(2)).toBe(await topOf(0))
  expect(await topOf(3)).toBeGreaterThan(await topOf(0))
  await page.getByLabel('Your campus login').fill('test-student')
  await page.getByRole('button', { name: 'Check hours' }).click()
  await expect(page.getByRole('status')).toContainText(
    'Loaded for test-student',
  )
  const loggedNote = page.locator('.day-card.is-logged').first()
  const fill = await loggedNote.evaluate((note) => {
    const bar = note.querySelector('.day-bar')!.getBoundingClientRect()
    const bounds = note.getBoundingClientRect()
    return {
      height: bar.height / note.clientHeight,
      share: parseFloat((note as HTMLElement).style.getPropertyValue('--h')),
      width: bar.width,
      noteWidth: note.clientWidth,
      bottomGap: bounds.bottom - bar.bottom,
    }
  })
  expect(fill.height).toBeCloseTo(fill.share, 2)
  expect(fill.width).toBeCloseTo(fill.noteWidth, 0)
  expect(fill.bottomGap).toBeLessThanOrEqual(2)
  const forecast = page.locator('.day-card.is-future .day-need').first()
  expect(
    await forecast.evaluate((line) => line.getBoundingClientRect().width),
  ).toBeGreaterThan(0)
  await page.getByRole('button', { name: /^Finish by Sunday, Sep 20/ }).click()
  await expect(
    page.getByRole('button', { name: /by Sun, Sep 20/ }),
  ).toBeVisible()
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375)

  await picker.click()
  await dialog.getByRole('button', { name: 'Original', exact: true }).click()
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await expect.poll(summaryGrid).toBe('none')
  await expect(
    page.getByRole('button', { name: /by Sun, Sep 20/ }),
  ).toBeVisible()
})

test('Chronicle fills the desktop and keeps the finish planner usable on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Choose theme' }).click()
  await page.getByRole('button', { name: 'Chronicle', exact: true }).click()
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-theme', 'chronicle')
  await page.reload()
  await expect(html).toHaveAttribute('data-theme', 'chronicle')

  const layout = () =>
    page.locator('.workspace').evaluate((workspace) => {
      const summary = workspace
        .querySelector('.summary')!
        .getBoundingClientRect()
      const daily = workspace
        .querySelector('.daily-panel')!
        .getBoundingClientRect()
      if (daily.right <= summary.left) return 'board on left'
      if (summary.bottom <= daily.top) return 'summary above board'
      return 'unexpected layout'
    })
  await expect.poll(layout).toBe('board on left')

  await page.setViewportSize({ width: 375, height: 812 })
  await expect.poll(layout).toBe('summary above board')
  await page.getByLabel('Your campus login').fill('test-student')
  await page.getByRole('button', { name: 'Check hours' }).click()
  await expect(page.getByRole('status')).toContainText(
    'Loaded for test-student',
  )
  await page.getByRole('button', { name: /^Finish by Sunday, Sep 20/ }).click()
  await expect(
    page.getByRole('button', { name: /by Sun, Sep 20/ }),
  ).toBeVisible()
  await expect(page.getByRole('progressbar')).toHaveAttribute(
    'aria-valuetext',
    '42.0 of 120 hours',
  )
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375)

  await page.setViewportSize({ width: 1440, height: 900 })
  await expect.poll(layout).toBe('board on left')
  const usage = await page.locator('.workspace').evaluate((workspace) => {
    const board = workspace.querySelector('.daily-panel')!
    const summary = workspace.querySelector('.summary')!
    const grid = board.querySelector('.day-grid')!
    const lastDay = grid.querySelector('.day-card:last-of-type')!
    return {
      unusedGridHeight:
        grid.getBoundingClientRect().bottom -
        lastDay.getBoundingClientRect().bottom,
      panelBottomDifference: Math.abs(
        board.getBoundingClientRect().bottom -
          summary.getBoundingClientRect().bottom,
      ),
      pageHeight: document.documentElement.scrollHeight,
    }
  })
  expect(usage.unusedGridHeight).toBeLessThanOrEqual(16)
  expect(usage.panelBottomDifference).toBeLessThanOrEqual(2)
  expect(usage.pageHeight).toBeLessThanOrEqual(901)

  await page.setViewportSize({ width: 2560, height: 1080 })
  const shellWidth = await page
    .locator('.app-shell')
    .evaluate((shell) => shell.getBoundingClientRect().width)
  expect(shellWidth).toBeGreaterThanOrEqual(2560 * 0.95)
})

test('mobile cycle navigation and layout', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await page.getByLabel('Your campus login').fill('test-student')
  await page.getByRole('button', { name: 'Check hours' }).click()
  await expect(page.getByRole('status')).toContainText(
    'Loaded for test-student',
  )
  await page.getByRole('button', { name: 'Previous cycle' }).click()
  await expect(page.locator('.cycle-control')).toContainText('Jul 28 — Aug 27')
  await page.getByRole('button', { name: 'Back to current cycle' }).click()
  await expect(page.locator('.cycle-control')).toContainText('Aug 28 — Sep 27')
  await expect(page.getByRole('status')).toContainText(
    'Loaded for test-student',
  )
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
  await page.screenshot({
    path: 'test-results/dashboard-mobile.png',
    fullPage: true,
  })
  await page.setViewportSize({ width: 320, height: 740 })
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
})

test('pick a finish date from the chart on desktop and phone', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByLabel('Your campus login').fill('test-student')
  await page.getByRole('button', { name: 'Check hours' }).click()
  await expect(page.getByRole('status')).toContainText(
    'Loaded for test-student',
  )
  await expect(page.getByText('Pick a day below to finish early')).toBeVisible()
  const sep20 = page.getByRole('button', { name: /Finish by Sunday, Sep 20/ })
  await sep20.click()
  await expect(
    page.getByRole('button', { name: /by Sun, Sep 20/ }),
  ).toBeVisible()
  await expect(page.locator('.stats')).toContainText('Until Sun, Sep 20')
  await expect(page.locator('.day-card.is-finish')).toHaveCount(1)
  // Arrow keys move between days in the chart instead of changing cycles.
  await sep20.press('ArrowRight')
  await expect(
    page.getByRole('button', { name: /Finish by Monday, Sep 21/ }),
  ).toBeFocused()
  await expect(page.locator('.cycle-control')).toContainText('Aug 28 — Sep 27')
  await page.keyboard.press('Escape')
  await expect(page.getByText('Pick a day below to finish early')).toBeVisible()

  await page.setViewportSize({ width: 375, height: 812 })
  await page.getByRole('button', { name: /Finish by Thursday, Sep 10/ }).click()
  await expect(page.locator('.plan-alert')).toContainText(
    'You’d need 67-hour days. RIP.',
  )
  await page.getByRole('button', { name: /No sleep/ }).click()
  await expect(
    page.getByRole('button', { name: /by Sat, Sep 12/ }),
  ).toBeVisible()
  const fits = await page.evaluate(() =>
    [...document.querySelectorAll('.day-card, .stat-card, .controls')].every(
      (card) => {
        const rect = card.getBoundingClientRect()
        return (
          rect.bottom <= window.innerHeight &&
          card.scrollWidth <= card.clientWidth &&
          document.documentElement.scrollWidth <= window.innerWidth
        )
      },
    ),
  )
  expect(fits).toBe(true)
  await page.screenshot({ path: 'test-results/finish-date-mobile.png' })
})

test('partial failures and recovery do not invent missing hours', async ({
  page,
}) => {
  let fail = true
  await page.route('**/api/get_log', async (route) => {
    if (
      fail &&
      route.request().postDataJSON().startDate.startsWith('2026-09-01')
    )
      await route.fulfill({ status: 503, body: 'Unavailable' })
    else
      await route.fulfill({
        json: {
          hours:
            route.request().postDataJSON().startDate ===
            route.request().postDataJSON().endDate
              ? 2
              : 42,
        },
      })
  })
  await page.goto('/')
  await page.getByLabel('Your campus login').fill('test-student')
  await page.getByRole('button', { name: 'Check hours' }).click()
  await expect(page.getByRole('status')).toContainText('1 day unavailable')
  await expect(page.getByRole('progressbar')).toHaveAttribute(
    'aria-valuetext',
    '42.0 of 120 hours',
  )
  await expect(page.locator('.remaining')).toContainText('78.0')
  await expect(
    page.locator('.day-status').filter({ hasText: /^Unavailable$/ }),
  ).toHaveCount(1)
  fail = false
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByRole('progressbar')).toHaveAttribute(
    'aria-valuetext',
    '42.0 of 120 hours',
  )
  await page.getByRole('button', { name: 'Next cycle' }).click()
  await expect(page.getByRole('status')).toContainText(
    'This cycle hasn’t started',
  )
  await expect(page.getByRole('progressbar')).toHaveAttribute(
    'aria-valuetext',
    'No data loaded',
  )
})

test('late-night plan keeps already logged hours separate from the remaining workload', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-11-09T23:04:00Z'))
  await page.route('**/api/get_log', (route) => {
    const { startDate, endDate } = route.request().postDataJSON()
    return route.fulfill({
      json: { totalHours: startDate === endDate ? 9 : 96 },
    })
  })
  await page.goto('/')
  await page.getByLabel('Your campus login').fill('test-student')
  await page.getByRole('button', { name: 'Check hours' }).click()
  await page
    .getByRole('button', {
      name: 'Finish by Tuesday, Nov 10: 23.0 h a day, 1.0 h more today',
    })
    .click()
  const needed = page
    .locator('.stat-card')
    .filter({ has: page.getByRole('heading', { name: 'Needed per day' }) })
  await expect(needed.locator('p')).toContainText('23.0')
  await expect(needed).toContainText('+1 h today')
  await expect(needed.locator('.today-needed')).toBeVisible()
  await expect(page.locator('.remaining')).toHaveText('24.0')
  for (const [width, height] of [
    [1366, 768],
    [375, 812],
    [320, 740],
  ]) {
    await page.setViewportSize({ width, height })
    await expect(needed.locator('.today-needed')).toBeVisible()
    expect(
      await page.evaluate(() => ({
        width: document.documentElement.scrollWidth <= window.innerWidth,
        height: document.documentElement.scrollHeight <= window.innerHeight,
        stats: [...document.querySelectorAll('.stat-card')].every(
          (card) =>
            card.scrollHeight <= card.clientHeight &&
            card.scrollWidth <= card.clientWidth,
        ),
      })),
      `${width}x${height}`,
    ).toEqual({ width: true, height: true, stats: true })
  }
  await page.screenshot({ path: 'test-results/late-night-plan-mobile.png' })
  await page
    .getByRole('button', { name: 'Finish by Monday, Nov 9: not possible' })
    .click()
  await expect(
    page.getByRole('heading', { name: 'Needed today' }),
  ).toBeVisible()
  await expect(page.locator('.plan-alert')).toContainText(
    'Not enough hours left',
  )
})

for (const timezoneId of ['UTC', 'America/New_York', 'Asia/Tokyo']) {
  test.describe(`campus date from ${timezoneId}`, () => {
    test.use({ timezoneId })
    test('does not advance November dates at 23:00', async ({ page }) => {
      for (const [instant, expectedDate] of [
        ['2026-11-09T22:59:59Z', '2026-11-09'],
        ['2026-11-09T23:00:00Z', '2026-11-09'],
        ['2026-11-09T23:59:59Z', '2026-11-09'],
        ['2026-11-10T00:00:00Z', '2026-11-10'],
      ]) {
        await page.clock.setFixedTime(new Date(instant))
        await page.goto('/')
        await expect(page.locator('.day-card.is-today time')).toHaveAttribute(
          'datetime',
          expectedDate,
        )
      }
    })
  })
}

test('prediction keeps the unfinished hour and trusts a reported 36-hour day', async ({
  page,
}) => {
  await page.route('**/api/get_log', (route) => {
    const { startDate, endDate } = route.request().postDataJSON()
    return route.fulfill({
      json: { totalHours: startDate === endDate ? 36 : 119 },
    })
  })
  for (const instant of ['2026-11-09T23:55:00Z', '2026-11-09T23:59:59.999Z']) {
    await page.clock.setFixedTime(new Date(instant))
    await page.goto('/')
    await page.getByLabel('Your campus login').fill('test-student')
    await page.getByRole('button', { name: 'Check hours' }).click()
    await page
      .getByRole('button', {
        name: 'Finish by Monday, Nov 9: 1.0 h more today',
      })
      .click()
    await expect(page.locator('.day-card.is-today .day-hours')).toHaveText(
      '36.0',
    )
    await expect(page.getByRole('progressbar')).toHaveAttribute(
      'aria-valuetext',
      '119.0 of 120 hours',
    )
    await expect(page.locator('.plan-alert')).toHaveCount(0)
    await expect(page.getByLabel('Unreported hours')).toHaveCount(0)
  }
  await page.clock.setFixedTime(new Date('2026-11-10T00:00:00Z'))
  await page.goto('/')
  await page.getByRole('button', { name: 'Check hours' }).click()
  await expect(page.locator('.day-card.is-today time')).toHaveAttribute(
    'datetime',
    '2026-11-10',
  )
  await expect(
    page
      .locator('.day-card')
      .filter({ has: page.locator('time[datetime="2026-11-09"]') })
      .getByRole('button'),
  ).toHaveCount(0)
})

test('two hours remaining uses one hour today and one tomorrow', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-11-09T23:59:59Z'))
  await page.setViewportSize({ width: 375, height: 812 })
  await page.route('**/api/get_log', (route) => {
    const { startDate, endDate } = route.request().postDataJSON()
    return route.fulfill({
      json: { totalHours: startDate === endDate ? 36 : 118 },
    })
  })
  await page.goto('/')
  await page.getByLabel('Your campus login').fill('test-student')
  await page.getByRole('button', { name: 'Check hours' }).click()
  await page
    .getByRole('button', {
      name: 'Finish by Tuesday, Nov 10: 1.0 h a day, 1.0 h more today',
    })
    .click()
  const needed = page
    .locator('.stat-card')
    .filter({ has: page.getByRole('heading', { name: 'Needed per day' }) })
  await expect(needed.locator('p')).toContainText('1.0')
  await expect(needed.locator('.today-needed')).toHaveText('+1 h today')
  await expect(needed.locator('.today-needed')).toBeVisible()
  await expect(page.locator('.remaining')).toHaveText('2.0')
  await expect(page.locator('.day-card.is-today .day-hours')).toHaveText('36.0')
  await expect(page.getByRole('progressbar')).toHaveAttribute(
    'aria-valuetext',
    '118.0 of 120 hours',
  )
  await expect(page.locator('.plan-alert')).toHaveCount(0)
})

test('all daily cards fit the viewport and dark background fills the page', async ({
  page,
}) => {
  await page.route('**/api/get_log', (route) =>
    route.fulfill({
      json: {
        hours:
          route.request().postDataJSON().startDate ===
          route.request().postDataJSON().endDate
            ? 10.5
            : 136.5,
      },
    }),
  )
  await page.goto('/')
  await page.getByLabel('Required hours').fill('999')
  await page.getByLabel('Your campus login').fill('test-student')
  await page.getByRole('button', { name: 'Check hours' }).click()
  await expect(page.getByRole('status')).toContainText(
    'Loaded for test-student',
  )
  for (const [width, height] of [
    [1920, 1080],
    [1366, 768],
    [1280, 720],
    [1024, 600],
    [768, 1024],
    [820, 1180],
    [880, 660],
    [601, 740],
    [375, 812],
    [320, 740],
  ]) {
    await page.setViewportSize({ width, height })
    const layout = await page.evaluate(() => ({
      pageFits:
        document.documentElement.scrollHeight <= window.innerHeight &&
        document.documentElement.scrollWidth <= window.innerWidth,
      cardsFit: [
        ...document.querySelectorAll(
          '.day-card, .stat-card, .summary, .controls',
        ),
      ].every((card) => {
        const rect = card.getBoundingClientRect()
        return (
          rect.bottom <= window.innerHeight &&
          rect.top >= 0 &&
          card.scrollHeight <= card.clientHeight &&
          card.scrollWidth <= card.clientWidth
        )
      }),
    }))
    expect(layout, width + 'x' + height).toEqual({
      pageFits: true,
      cardsFit: true,
    })
  }
  // Dark is the default theme, even when the device prefers light.
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  const backgrounds = await page.evaluate(() =>
    [
      document.documentElement,
      document.body,
      document.getElementById('root')!,
    ].map((element) => getComputedStyle(element).backgroundColor),
  )
  expect(new Set(backgrounds).size).toBe(1)
  expect(backgrounds[0]).toBe('rgb(18, 18, 17)')
})
