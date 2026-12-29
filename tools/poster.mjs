// Redraws apartment.png (convert it to public/apartment.webp), the still picture shown before (or instead of) the 3D apartment.
// Run `npm run dev -- --port 5199`, then: node tools/poster.mjs [output.png]   (needs Playwright)
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 1000, height: 800 }, deviceScaleFactor: 1.5 })
p.on('pageerror', (e) => console.error(e.message)); p.on('console', (m) => m.type() === 'error' && console.error(m.text()))
await p.goto('http://localhost:5199/tools/poster.html')
await p.waitForFunction('window.ready')
await p.waitForTimeout(500)
const url = await p.evaluate(() => document.getElementById('c').toDataURL('image/png'))
writeFileSync(process.argv[2] || 'apartment.png', Buffer.from(url.split(',')[1], 'base64'))
console.log(await p.evaluate(() => window.apt.info()))
await b.close()
