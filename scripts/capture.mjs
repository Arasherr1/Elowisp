// node scripts/capture.mjs http://localhost:5173/ home.png
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'

const [url = 'http://localhost:5173/', path = 'home.png'] = process.argv.slice(2)
const { WIDTH = 360, HEIGHT = 640, DPR = 2, CHROMIUM_PATH } = process.env
const browser = await chromium.launch({
  executablePath: CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})

try {
  const page = await browser.newPage({
    viewport: { width: Number(WIDTH), height: Number(HEIGHT) },
    deviceScaleFactor: Number(DPR),
    isMobile: true,
    hasTouch: true,
  })
  page.setDefaultTimeout(90_000)
  const report = error => {
    console.error(error)
    process.exitCode = 1
  }
  page.on('pageerror', report)
  page.on('console', message => {
    if (message.type() === 'error') report(message.text())
  })
  await page.goto(url)
  const canvas = page.locator('canvas').first()
  await canvas.waitFor()
  await page.evaluate(async () => {
    await document.fonts.ready
    for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame)
    // Freeze the captured page before software WebGL queues more frames.
    window.requestAnimationFrame = () => 0
  })
  console.log(path, await canvas.evaluate(({ width, height, dataset }) => ({
    width, height, dataset: { ...dataset },
  })))
  if(await page.locator('[data-action=start]').count())
    await page.locator('[data-action=start]').waitFor({state:'visible'})
  await page.screenshot({ path, animations:'disabled' })
} finally {
  await browser.close()
}
