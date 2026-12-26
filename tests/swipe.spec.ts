import { test, expect, chromium } from '@playwright/test'
import { resolve } from 'node:path'

test('One back per swipe, respects scroll areas and popup settings', async () => {
  const path = resolve('dist')
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    args: [`--disable-extensions-except=${path}`, `--load-extension=${path}`],
  })
  try {
    const popup = await context.newPage()
    await popup.goto('chrome://extensions')
    const id = await popup.locator('extensions-item').filter({hasText:'X Swipe Back'}).getAttribute('id')
    await popup.goto(`chrome-extension://${id}/index.html`)
    await expect(popup.getByRole('radio').first()).toBeChecked()
    await popup.locator('main').screenshot({path: 'test-results/popup.png'})
    const page = await context.newPage()
    await page.route('https://x.com/**', route => route.fulfill({
      contentType:'text/html',
      body:'<html style="overscroll-behavior:none"><body><div style="overflow:auto;width:200px"><div style="width:500px;height:80px"></div></div></body></html>',
    }))
    await page.goto('https://x.com/home')
    await page.evaluate(() => {
      history.pushState({}, '', '/first')
      history.pushState({}, '', '/second')
    })
    const wheel = async (x:number,y=0) => {
      await page.waitForTimeout(360)
      await page.mouse.wheel(x,y)
    }
    const current = () => expect(page).toHaveURL('https://x.com/second')
    const css = () => page.evaluate(() => getComputedStyle(document.documentElement).overscrollBehavior)
    await expect.poll(css).toBe('auto none')
    // Simulate a page that suppresses horizontal history navigation.
    await page.evaluate(() => {
      document.body.dataset.events = ''
      document.addEventListener('wheel', e => {
        if (e.deltaY) document.body.dataset.blocked = String(e.defaultPrevented)
        document.body.dataset.events += e.deltaX < 0 ? 'x' : 'y'
        if (e.deltaX < 0) e.preventDefault()
      }, { passive: false })
    })
    const body = page.locator('body')
    await page.mouse.move(400,300)
    await wheel(-180)
    await wheel(0,100)
    await expect(body).toHaveAttribute('data-events', 'y')
    await current()
    await page.mouse.move(40,40)
    await wheel(-180)
    await expect(body).toHaveAttribute('data-events', 'yx')
    await popup.getByText('スワイプで戻る').click()
    await expect.poll(css).toBe('none')
    await page.mouse.move(40,40)
    await wheel(-180)
    await page.mouse.move(400,300)
    await wheel(-150,300)
    await wheel(160)
    await wheel(-40)
    const checkVerticalScroll = async () => {
      await page.evaluate(() => delete document.body.dataset.blocked)
      await page.mouse.wheel(0,100)
      await expect(body).toHaveAttribute('data-blocked', 'false')
    }
    await checkVerticalScroll()
    await current()
    await wheel(-70)
    await page.mouse.wheel(-49,0)
    await page.waitForTimeout(60)
    await current()
    await page.mouse.wheel(-1,0)
    await expect(page).toHaveURL('https://x.com/first')
    await page.mouse.wheel(-180,0)
    await checkVerticalScroll()
    await page.waitForTimeout(100)
    await expect(page).toHaveURL('https://x.com/first')
    await page.goForward()
    await popup.getByText('Chrome 標準').click()
    await expect.poll(css).toBe('auto none')
    await popup.getByRole('radio').last().click()
    await expect.poll(css).toBe('none')
    await wheel(-200)
    await page.waitForTimeout(100)
    await current()
    await popup.reload()
    await expect(popup.getByRole('radio').last()).toBeChecked()
  } finally {
    await context.close()
  }
})
