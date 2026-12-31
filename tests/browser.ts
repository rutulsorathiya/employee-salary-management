import { record } from './record.ts'
import { chromium } from 'playwright-core'
import { fixture } from './fixture.ts'
import assert from 'node:assert/strict'
import { money } from '../apps/web/src/utils/money.ts'

import { startTestWeb } from '../apps/web/test-server.ts'
const f = await fixture(startTestWeb)
try {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const errors: string[] = []
    page.on('pageerror', (err) => {
      errors.push(err.message)
      console.error(err.message)
    })
    page.setDefaultTimeout(10000)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const link = (name: string) => page.getByRole('link', { name, exact: true })
    const label = (name: string) => page.getByLabel(name, { exact: true })

    async function checkStatus(label: 'Active' | 'Inactive') {
      const status = page.locator('.employee-status').first()
      assert.equal(await status.innerText(), label)
      const color = await status.evaluate((el) => getComputedStyle(el, '::before').backgroundColor)
      assert.equal(color, label === 'Active' ? 'rgb(8, 116, 94)' : 'rgb(196, 46, 46)')
    }

    async function choose(name: string, option: string) {
      await page.getByRole('combobox', { name }).click()
      const menu = page.getByRole('listbox')
      await menu.waitFor()
      const bounds = await menu.boundingBox()
      assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= page.viewportSize()!.width)
      await menu.getByRole('option', { name: option, exact: true }).click()
      await menu.waitFor({ state: 'hidden' })
    }

    async function checkLoading(path: string, navigate: () => Promise<unknown>, selector: string) {
      if (process.env.RECORD) return navigate()

      const release = f.holdReads(path)
      try {
        await Promise.all([
          page.waitForRequest(
            (req) => req.method() === 'GET' && new URL(req.url()).pathname.endsWith(path),
          ),
          navigate(),
        ])
        await page
          .locator(selector + ' .MuiSkeleton-root')
          .first()
          .waitFor({ timeout: 5000 })
        assert.equal(await page.getByRole('progressbar').count(), 0)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      } finally {
        release()
      }
      await page.locator(selector).first().waitFor({ state: 'hidden' })
    }

    const pause = async () => {
      if (process.env.RECORD) await page.waitForTimeout(1900)
    }
    await page.goto(f.origin + '/employees')
    await page.waitForURL(f.origin + '/login')
    await button('Sign in').waitFor()
    assert.equal(await page.title(), 'HR Sign In | Employee Salary Management')
    assert.notEqual(f.origin, f.base)
    const finish = process.env.RECORD ? record(page) : undefined
    try {
      if (!process.env.RECORD) {
        await button('Sign in').click()
        await page.getByText('Enter your work email.').waitFor({ timeout: 3000 })
        await page.getByText('Enter your password.').waitFor()
        assert.equal(await page.getByRole('alert').count(), 0)
        assert.equal(await page.locator('[aria-invalid=true]').count(), 2)
        await page.locator('[name=email]').fill('invalid')
        await button('Sign in').click()
        await page.getByText('Enter a valid work email.').waitFor()
        await page.locator('[name=email]').fill(f.credentials.email)
        const password = page.locator('[name=password]')
        await password.fill('wrong-password')
        assert.equal(await password.getAttribute('type'), 'password')
        await button('Show password').click()
        assert.equal(await password.getAttribute('type'), 'text')
        assert.equal(await password.inputValue(), 'wrong-password')
        await button('Hide password').press('Enter')
        assert.equal(await password.getAttribute('type'), 'password')
        assert.equal(await password.inputValue(), 'wrong-password')
        assert.equal(await page.getByRole('alert').count(), 0)
        await button('Sign in').click()
        await page
          .getByRole('alert')
          .filter({ hasText: 'Email or password is incorrect.' })
          .waitFor()
        assert.equal(await page.locator('[aria-invalid=true]').count(), 0)
      }
      await page.locator('[name=email]').fill(f.credentials.email)
      await page.locator('[name=password]').fill(f.credentials.password)
      await pause()
      const dashboardRequest = page.waitForRequest(
        (r) => r.method() === 'GET' && r.url().startsWith(f.base + '/api/analytics/dashboard'),
      )
      await button('Sign in').click()
      await page.waitForURL(f.origin + '/dashboard')
      assert.ok((await dashboardRequest).headers().authorization?.startsWith('Bearer '))
      assert.equal(await page.locator('.MuiSnackbar-root').count(), 0)
      await page.getByText('9,900', { exact: true }).waitFor()
      assert.equal(await page.title(), 'Dashboard | Employee Salary Management')
      if (!process.env.RECORD) {
        const navigation = page.getByRole('navigation', { name: 'Main navigation' })
        const sidebarWidth = () =>
          navigation.evaluate(async (el) => {
            await Promise.all(el.getAnimations().map((animation) => animation.finished))
            return el.clientWidth
          })
        const expandedWidth = await sidebarWidth()
        const iconPosition = () =>
          link('Employees')
            .locator('svg')
            .evaluate((el) => el.getBoundingClientRect().x)
        const expandedIcon = await iconPosition()
        assert.equal(await link('Dashboard').getAttribute('aria-current'), 'page')
        await button('Collapse sidebar').click()
        assert.ok((await sidebarWidth()) < expandedWidth)
        assert.equal(await iconPosition(), expandedIcon)
        assert.equal(await navigation.evaluate((el) => el.scrollWidth === el.clientWidth), true)
        assert.ok(await link('Employees').isVisible())
        await button('Expand sidebar').click()
        assert.equal(await sidebarWidth(), expandedWidth)
      }
      const reloadToken = page.waitForResponse(f.base + '/api/auth/refresh')
      await checkLoading(
        '/analytics/dashboard',
        () => page.reload(),
        '[aria-label="Loading dashboard"]',
      )
      assert.equal((await reloadToken).status(), 200)
      await page.getByText('9,900', { exact: true }).waitFor()

      await page.getByText('Promotion to team lead').waitFor()
      assert.equal(await page.locator('.filters').count(), 0)
      await link('Analytics').click()
      await page.getByText('Monthly salary revisions').waitFor()
      assert.equal(await page.getByText('Recent salary revisions').count(), 0)

      let refreshes = 0
      const expired = new Set<string>()
      let oldBearer = ''
      page.on('request', (request) => {
        if (request.url() === f.base + '/api/auth/refresh' && request.method() === 'POST')
          refreshes++
      })
      await page.route('**/api/analytics/**', async (route) => {
        const request = route.request()
        const bearer = request.headers().authorization
        if (!bearer || !request.url().includes('currency=INR')) return route.continue()
        oldBearer ||= bearer
        if (bearer !== oldBearer) return route.continue()
        expired.add(request.url())
        await route.continue({ headers: { ...request.headers(), authorization: 'Bearer expired' } })
      })
      await pause()
      await choose('Currency', 'INR')
      await page.locator('tbody tr').first().getByText('4,950', { exact: true }).waitFor()
      assert.ok(expired.size >= 2)
      assert.equal(refreshes, 1)
      await page.unroute('**/api/analytics/**')
      const totals = page.locator('tbody tr').first().locator('td').nth(2)
      const old = await totals.innerText()
      await pause()
      await checkLoading('/employees', () => link('Employees').click(), 'table[aria-busy="true"]')
      const firstEmployee = page.locator('tbody a').first()
      await firstEmployee.waitFor()
      assert.equal(await page.title(), 'Employees | Employee Salary Management')
      if (!process.env.RECORD) {
        await choose('Status', 'Inactive')
        await page.getByText('100 employees', { exact: true }).waitFor()
        await checkStatus('Inactive')
        await choose('Status', 'Active')
        await page.getByText('9,900 employees', { exact: true }).waitFor()
        await checkStatus('Active')

        const size = page.getByRole('combobox', { name: /rows per page/i })
        const limits: string[] = []
        page.on('request', (request) => {
          const url = new URL(request.url())
          if (request.method() === 'GET' && url.pathname === '/api/employees')
            limits.push(url.searchParams.get('limit') ?? '')
        })
        await size.evaluate((el) => el.scrollIntoView({ block: 'end' }))
        await size.click({ delay: 350 })
        const options = page.getByRole('listbox')
        await options.waitFor({ timeout: 2000 })
        assert.deepEqual(limits, [])
        await page.keyboard.press('Escape')
        await options.waitFor({ state: 'hidden' })
        assert.equal(await size.innerText(), '25')

        for (const limit of ['50', '10', '25']) {
          await size.click()
          const [response] = await Promise.all([
            page.waitForResponse('**/api/employees?*limit=' + limit + '*'),
            page.getByRole('option', { name: limit, exact: true }).click(),
          ])
          assert.equal((await response.json()).pagination.limit, Number(limit))
          await page
            .locator('tbody a')
            .nth(Number(limit) - 1)
            .waitFor()
          assert.equal(await page.locator('tbody a').count(), Number(limit))
          assert.equal(await size.innerText(), limit)
        }
        assert.deepEqual(limits, ['50', '10', '25'])

        const nameHeader = page.locator('th').filter({ hasText: 'Employee name' })
        const firstName = await firstEmployee.innerText()
        assert.equal(await label('Sort by').count(), 0)
        assert.equal(await nameHeader.getAttribute('aria-sort'), 'ascending')
        await Promise.all([
          page.waitForResponse('**/api/employees?*page=2*'),
          button('Go to next page').click(),
        ])
        await Promise.all([
          page.waitForResponse('**/api/employees?*sortOrder=desc*'),
          nameHeader.getByRole('button').click(),
        ])
        assert.equal(new URL(page.url()).searchParams.has('page'), false)
        assert.equal(await nameHeader.getAttribute('aria-sort'), 'descending')
        assert.ok((await firstEmployee.innerText()) > firstName)
        await Promise.all([
          page.waitForResponse('**/api/employees?*sortOrder=asc*'),
          nameHeader.getByRole('button').press('Enter'),
        ])
        assert.equal(await firstEmployee.innerText(), firstName)
      }
      await pause()
      await label('Search employees').fill('EMP-00382')
      await page.getByText('1 employee', { exact: true }).waitFor()
      await pause()
      await checkLoading(
        '/salary-history',
        () => page.locator('tbody a').first().click(),
        '[aria-label="Salary history"][aria-busy="true"]',
      )
      await page.getByText('Initial salary').waitFor()
      assert.equal(
        await page.locator('.summary div').filter({ hasText: 'Country' }).locator('b').innerText(),
        'India',
      )
      assert.equal(
        await page.title(),
        'Employee Profile & Salary History | Employee Salary Management',
      )
      const timeline = page.getByRole('list', { name: 'Salary history' })
      const entries = timeline.getByRole('listitem')
      assert.equal(await entries.count(), 3)
      assert.match(await entries.first().innerText(), /Promotion to team lead/i)
      assert.match(await entries.first().innerText(), /[+]10\.00%/)
      const original = await page.locator('.summary b').last().innerText()
      const n = BigInt(original.replace(/\D/g, '')) + 15000n
      await pause()
      await button('Revise salary').click()
      if (!process.env.RECORD) {
        await button('Save revision').click()
        await page.getByText('Enter an annual salary.').waitFor()
        await page.getByText('Enter a reason.').waitFor()
      }
      await page.locator('[name=salary]').fill(String(n))
      await page.locator('[name=reason]').fill('Annual performance review')
      await pause()
      const revisionRequests: string[] = []
      await page.route('**/api/employees/*/salary', async (route) => {
        const request = route.request()
        if (request.method() !== 'PATCH') return route.continue()
        revisionRequests.push(request.postData() ?? '')
        assert.ok(request.headers()['x-csrf-token'])
        if (revisionRequests.length > 1) return route.continue()
        await route.continue({ headers: { ...request.headers(), authorization: 'Bearer expired' } })
      })
      await button('Save revision').click()
      await entries.first().getByText('Annual performance review', { exact: true }).waitFor()
      assert.equal(revisionRequests.length, 2)
      assert.equal(revisionRequests[0], revisionRequests[1])
      assert.equal(refreshes, 2)
      await page.unroute('**/api/employees/*/salary')
      await page.getByText('Salary updated.').waitFor()
      assert.equal(
        await page.locator('.summary b').last().innerText(),
        money(String(n * 100n), 'INR'),
      )
      assert.equal(await entries.count(), 4)
      assert.ok((await entries.first().innerText()).includes(original))
      assert.ok((await entries.first().innerText()).includes('HR Manager'))
      await pause()
      await link('Analytics').click()
      await choose('Currency', 'INR')
      const expected = money(String((BigInt(old.replace(/\D/g, '')) + 15000n) * 100n), 'INR')
      await totals.filter({ hasText: expected }).waitFor()
      assert.equal(await totals.innerText(), expected)
      await pause()
      await button('Sign out').click()
      await page.waitForURL(f.origin + '/login')
      await button('Sign in').waitFor()
      assert.equal(await page.locator('.MuiSnackbar-root').count(), 0)
      await page.goto(f.origin + '/analytics')
      await page.waitForURL(f.origin + '/login')
      assert.equal((await page.request.get(f.base + '/api/employees')).status(), 401)
      await pause()
    } finally {
      await finish?.()
    }
    assert.deepEqual(errors, [])
    if (!process.env.RECORD) {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.locator('[name=email]').fill(f.credentials.email)
      await page.locator('[name=password]').fill(f.credentials.password)
      await button('Sign in').click()
      await page.getByText('9,900', { exact: true }).waitFor()
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'Mobile dashboard overflow',
      )
      await button('Open navigation').click()
      await button('Close navigation').waitFor()
      await page.keyboard.press('Escape')
      await button('Close navigation').waitFor({ state: 'hidden' })
      await button('Open navigation').click()
      await link('Employees').click()
      await button('Close navigation').waitFor({ state: 'hidden' })
      assert.equal(await button('Open navigation').getAttribute('aria-expanded'), 'false')
      await choose('Currency', 'INR')
      await button('Sort by annual salary').click()
      await page.waitForURL(/sortBy=salaryMinor/)
      assert.equal(new URL(page.url()).searchParams.get('currency'), 'INR')
      await label('Minimum').fill('100')
      await label('Maximum').fill('10')
      await button('Apply range').click()
      await page.getByText('Maximum must be at least the minimum.').waitFor()
      await link('Add employee').click()
      await button('Create employee').click()
      await page.getByText('Enter an annual salary.').waitFor()
      assert.equal(
        await page.locator('form [aria-invalid=true]:not([aria-hidden=true])').count(),
        7,
      )
      assert.equal(await page.locator('[name=employeeCode]').count(), 0)
      const data = {
        name: 'Riya Test',
        email: 'employee1@example.com',
        jobTitle: 'Engineer',
        salaryMinor: '50000.05',
      }
      for (const [key, value] of Object.entries(data))
        await page.locator('[name=' + key + ']').fill(value)
      await choose('Country', 'United Kingdom')
      await choose('Department', 'Engineering')
      await choose('Currency', 'GBP')
      await button('Create employee').click()
      await page.locator('form').getByText('This work email is already in use.').waitFor()
      assert.equal(await page.getByRole('alert').count(), 0)
      await page.locator('[name=email]').fill('riya@example.com')
      await button('Create employee').click()
      await page.getByText('Riya Test', { exact: true }).waitFor()
      await page.getByText(/EMP-\d+.*riya@example\.com/).waitFor()
      await link('Edit profile').click()
      await page.locator('[name=jobTitle]').fill('')
      await button('Save profile').click()
      await page.getByText('Enter a job title of up to 120 characters.').waitFor()
      await page.locator('[name=jobTitle]').fill('Lead engineer')
      await button('Save profile').click()
      await page.getByText('Lead engineer', { exact: true }).waitFor()
      assert.equal(
        await page.locator('.summary div').filter({ hasText: 'Country' }).locator('b').innerText(),
        'United Kingdom',
      )
      page.once('dialog', (dialog) => dialog.accept())
      await checkStatus('Active')
      await button('Deactivate').click()
      await button('Reactivate').waitFor()
      await checkStatus('Inactive')
      await page.setViewportSize({ width: 820, height: 1024 })
      await button('Open navigation').click()
      assert.equal(await link('Employees').getAttribute('aria-current'), 'page')
      await button('Sign out').click()
      await page.waitForURL(f.origin + '/login')
      await button('Sign in').waitFor()
      assert.equal(await page.locator('.MuiSnackbar-root').count(), 0)
      assert.deepEqual(errors, [])
    }
    console.log('HR browser journey passed')
  } finally {
    await browser.close()
  }
} finally {
  await f.close()
}
