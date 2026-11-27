"""Takes the README screenshots and runs a quick end-to-end check. Serve the repo on :8765 first:
   python3 -m http.server 8765"""
import asyncio, os
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
URL = 'http://localhost:8765/'
OUT = ROOT + '/screenshots/'
FLAT = '.top,.sticky{position:static!important}'  # so full-page captures don't paint the sticky bars mid-page
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')

async def shot(pg, name, full=True):
    await pg.add_style_tag(content=FLAT) if full else None
    await pg.screenshot(path=OUT + name, full_page=full)
    if full: await pg.evaluate("document.querySelectorAll('style').forEach(s=>{if(s.textContent.includes('position:static!important'))s.remove()})")

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        errors = []
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = await ctx.new_page()
        pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errors.append(str(e)))
        await pg.goto(URL)
        await shot(pg, '01-mobile-start.png', full=False)
        await pg.select_option('#deptSel', 'physics')
        await pg.click('.opt:has-text("Statistics")')
        letters = ['A+', 'A', 'A-', 'B+', 'A', 'A+', 'B', 'A']
        for i, s in enumerate(await pg.query_selector_all('select.grade')): await s.select_option(letters[i % len(letters)])
        await pg.evaluate('window.scrollTo(0, 260)')
        await shot(pg, '02-mobile-physics-y1.png', full=False)
        print('sticky:', (await pg.inner_text('#sticky')).replace('\n', ' '))
        await pg.fill('[data-typed="y2"]', '3.40'); await pg.dispatch_event('[data-typed="y2"]', 'change')
        print('result:', (await pg.inner_text('#resultCard .big')).replace('\n', ' '))
        overflow = await pg.evaluate('document.documentElement.scrollWidth > window.innerWidth')
        print('horizontal overflow on mobile:', overflow)
        await shot(pg, '03-mobile-physics-full.png')
        await pg.select_option('#deptSel', 'geography'); await pg.click('.opt:has-text("Group B")')
        await shot(pg, '04-mobile-geography-routes.png')
        await pg.click('[data-level="masters"]'); await pg.select_option('#deptSel', 'statistics')
        await shot(pg, '05-mobile-masters-statistics.png')
        await pg.select_option('#deptSel', 'botany')
        await pg.fill('.manual-row >> nth=0 >> .m-name', 'Plant Taxonomy'); await pg.fill('.manual-row >> nth=0 >> .m-cr', '4')
        await pg.select_option('.manual-row >> nth=0 >> select', 'A')
        await shot(pg, '06-mobile-manual-entry.png')
        print('manual sticky:', (await pg.inner_text('#sticky')).replace('\n', ' '))
        await pg.click('[data-level="honours"]'); await pg.select_option('#deptSel', 'statistics'); await pg.select_option('#sylSel', '2024')
        await pg.click('[data-year="y2"]')
        await shot(pg, '07-mobile-new-syllabus-y2.png')
        await pg.select_option('#sylSel', '2013'); await pg.click('[data-year="y4"]')
        await pg.click('#themeBtn'); await pg.set_viewport_size({'width': 1280, 'height': 900})
        await shot(pg, '08-desktop-dark-statistics-y4.png')
        await pg.click('#themeBtn')
        await pg.select_option('#deptSel', 'physics')
        await pg.click('#extras summary'); await pg.check('#marksToggle'); await pg.click('[data-year="y3"]')
        await pg.fill('.mark >> nth=0', '78'); await pg.fill('.mark >> nth=1', '62')
        await pg.fill('#targetIn', '3.50')
        await shot(pg, '09-desktop-marks-and-extras.png')
        print('target:', await pg.inner_text('#targetOut'))
        await pg.reload()
        print('after reload:', await pg.eval_on_selector('#deptSel', 'e=>e.value'), (await pg.inner_text('#resultCard .big')).replace('\n', ' '))
        await pg.click('#extras summary'); await pg.uncheck('#marksToggle')
        await pg.select_option('#deptSel', 'cse'); await pg.click('[data-year="y4"]')
        await shot(pg, '10-desktop-cse-y4.png')
        await pg.select_option('#deptSel', 'physics')
        await pg.emulate_media(media='print'); await pg.evaluate("window.dispatchEvent(new Event('beforeprint'))")
        await pg.screenshot(path=OUT + '11-print-preview.png', full_page=True)
        await pg.pdf(path=OUT + '11-print.pdf')
        print('console errors:', errors)
        await b.close()
asyncio.run(main())
