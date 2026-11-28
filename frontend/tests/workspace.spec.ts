import { expect, test } from '@playwright/test'

test('runs a practice simulation, inspects evidence, and recomputes a mitigation', async ({ page, baseURL }) => {
  const appOrigin = new URL(baseURL!).origin
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  const remote: string[] = []
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.origin === appOrigin) await route.continue()
    else { remote.push(url.origin); await route.abort() }
  })
  await page.goto('/#overview')
  await expect(page.getByRole('heading', { name: 'Benchmark dataset' })).toBeVisible()
  await expect(page.getByText('Dataset validated')).toBeVisible()
  await page.getByRole('link', { name: 'Run a simulation' }).click()
  await page.getByLabel('Practice scenario').selectOption('CH013')
  await page.getByRole('button', { name: 'Run simulation' }).click()
  await expect(page.getByRole('heading', { name: 'Exposure results' })).toBeVisible()
  await expect(page.locator('.result-stats')).toContainText('22')
  await expect(page.getByRole('table', { name: 'Affected infrastructure components' })).toContainText('Root · High')
  await page.getByRole('combobox', { name: 'Risk', exact: true }).selectOption('Uncertain')
  await page.getByRole('table', { name: 'Affected infrastructure components' }).getByRole('button').first().click()
  await expect(page.getByRole('heading', { name: 'Path inspector' })).toBeVisible()
  await expect(page.getByText(/sets this path's weakest-link risk to Uncertain/)).toBeVisible()
  await expect(page.getByRole('table', { name: 'Dependency evidence for the strongest path' })).toContainText('observations')
  const exportEvent = page.waitForEvent('download')
  await page.getByRole('link', { name: 'CSV', exact: true }).click()
  expect((await exportEvent).suggestedFilename()).toMatch(/^blastradius-.*\.csv$/)
  await page.getByRole('link', { name: 'Test mitigation' }).click()
  await page.getByLabel('Dependency edge').selectOption('L008')
  await page.getByRole('button', { name: 'Add action' }).click()
  await page.getByRole('button', { name: 'Run comparison' }).click()
  await expect(page.getByRole('table', { name: 'Comparison of original and variant downstream impact' })
    .getByRole('row').filter({ hasText: 'Total downstream' })).toContainText('19 fewer')
  await expect(page.getByText('L008 · Removed')).toBeVisible()
  expect(errors).toEqual([])
  expect(remote).toEqual([])
})

test('explores graph filters and telemetry gaps', async ({ page }) => {
  await page.goto('/#infrastructure')
  await page.getByLabel('Search components').fill('S006')
  await expect(page.getByRole('heading', { name: 'identity-queue' })).toBeVisible()
  await page.getByRole('button', { name: 'Neighborhood' }).click()
  await expect(page.getByRole('button', { name: 'Neighborhood' })).toHaveAttribute('aria-pressed', 'true')
  const target = page.locator('.graph-node-action').filter({ hasText: 'S007' }).first()
  await target.focus()
  await target.press('Enter')
  await expect(page.getByRole('heading', { name: 'identity-adapter' })).toBeVisible()
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  await page.getByRole('button', { name: 'Cycles only' }).click()
  await expect(page.getByRole('heading', { name: 'Cycle groups' })).toBeVisible()
  await page.getByRole('link', { name: 'Evidence', exact: true }).click()
  await page.getByLabel('Telemetry coverage').selectOption('Without telemetry')
  await expect(page.getByRole('table', { name: 'Declared dependencies and historical telemetry' }).locator('tbody tr')).toHaveCount(2)
  await expect(page.getByText('This pair has no historical observations in the workbook.')).toBeVisible()
})

test('imports unseen cases, runs the practice batch, and downloads benchmark pairs', async ({ page }) => {
  await page.goto('/#evaluation')
  await page.getByLabel('Include all 36 practice changes').check()
  await page.getByLabel('Import unseen changes').setInputFiles({
    name: 'unseen.csv', mimeType: 'text/csv',
    buffer: Buffer.from('component_id,change_type,description\r\nS060,Auth incompatible,"dry run, with comma"\r\noops,Unavailable,bad ID\r\n'),
  })
  await expect(page.getByText('2 custom change records ready.')).toBeVisible()
  await page.getByRole('button', { name: 'Run batch' }).click()
  await expect(page.getByRole('table', { name: 'Scenario execution results' }).locator('tbody tr')).toHaveCount(38)
  await expect(page.locator('.evaluation-stats')).toContainText('37')
  await page.getByRole('button', { name: /Unseen-2/ }).click()
  await expect(page.getByRole('alert')).toContainText('Unknown component ID')
  await page.getByRole('button', { name: /Unseen-1/ }).click()
  await expect(page.getByRole('table', { name: 'Component and risk output pairs' })).toContainText('Changed root')
  const exportEvent = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export JSON' }).click()
  expect((await exportEvent).suggestedFilename()).toBe('blastradius-evaluation.json')
})

test('keeps overview and simulator usable at narrow widths', async ({ page }) => {
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/#overview')
    const heading = page.getByRole('heading', { name: 'Benchmark dataset' })
    await expect(heading).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const lines = await heading.evaluate(element =>
      Math.round(element.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(element).lineHeight)))
    expect(lines).toBeLessThanOrEqual(3)
    await expect(page.getByRole('link', { name: 'Run a simulation' })).toBeInViewport()
    if (width < 540) await page.getByRole('button', { name: 'Navigation', exact: true }).click()
    await page.getByRole('link', { name: 'Simulator', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Understand the impact.' })).toBeVisible()
    await page.getByLabel('Practice scenario').selectOption('CH013')
    await page.getByRole('button', { name: 'Run simulation' }).click()
    await expect(page.getByRole('heading', { name: 'Affected components' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
})


test('validates the participant workbook without activating an alternate snapshot', async ({ page }) => {
  await page.goto('/#overview')
  await page.getByText('Import a compatible workbook').click()
  await page.getByLabel('Select workbook').setInputFiles('../data/PS04_Before_It_Breaks.xlsx')
  await page.getByRole('button', { name: 'Validate workbook' }).click()
  await expect(page.getByText('60 components and 107 dependencies validated.')).toBeVisible()
  const activate = page.getByRole('button', { name: 'Activate import' })
  if (process.env.BLASTRADIUS_SMOKE_HOSTED === '1') await expect(activate).toHaveCount(0)
  else await expect(activate).toBeEnabled()
})
