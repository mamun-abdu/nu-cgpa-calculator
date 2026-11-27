import asyncio, json
from playwright.async_api import async_playwright
URL='http://localhost:8765/'
OUT='/workspace/nu-cgpa/screenshots/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errors=[]
        ctx = await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2)
        pg = await ctx.new_page()
        pg.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
        pg.on('pageerror', lambda e: errors.append(str(e)))
        await pg.goto(URL); await pg.screenshot(path=OUT+'01-mobile-start.png')
        await pg.select_option('#deptSel','physics')
        # pick statistics allied option
        await pg.click('.opt:has-text("Statistics")')
        sels = await pg.query_selector_all('select.grade')
        letters=['A+','A','A-','B+','A','A+','B','A']
        for i,s in enumerate(sels): await s.select_option(letters[i%len(letters)])
        await pg.screenshot(path=OUT+'02-mobile-physics-y1.png', full_page=True)
        txt = await pg.inner_text('#sticky'); print('sticky:', txt.replace('\n',' '))
        # year 2 typed GPA
        await pg.fill('[data-typed="y2"]','3.40')
        await pg.dispatch_event('[data-typed="y2"]','change')
        print('result:', (await pg.inner_text('#resultCard .big')).replace('\n',' '))
        # geography y1 route
        await pg.select_option('#deptSel','geography')
        await pg.click('.opt:has-text("Group B")')
        await pg.screenshot(path=OUT+'03-mobile-geography-routes.png', full_page=True)
        # masters statistics
        await pg.click('[data-level="masters"]'); await pg.select_option('#deptSel','statistics')
        await pg.screenshot(path=OUT+'04-mobile-masters-statistics.png', full_page=True)
        # manual: masters botany
        await pg.select_option('#deptSel','botany')
        await pg.fill('.manual-row >> nth=0 >> .m-name','Plant Taxonomy'); await pg.fill('.manual-row >> nth=0 >> .m-cr','4')
        await pg.select_option('.manual-row >> nth=0 >> select','A')
        await pg.screenshot(path=OUT+'05-mobile-manual-entry.png', full_page=True)
        print('manual sticky:', (await pg.inner_text('#sticky')).replace('\n',' '))
        # dark mode desktop
        await pg.click('[data-level="honours"]'); await pg.select_option('#deptSel','statistics')
        await pg.click('#themeBtn')
        await pg.set_viewport_size({'width':1280,'height':900})
        await pg.screenshot(path=OUT+'06-desktop-dark-statistics.png', full_page=True)
        await pg.click('#themeBtn')
        # extras: marks mode + target
        await pg.click('#extras summary'); await pg.check('#marksToggle'); await pg.fill('#targetIn','3.50')
        await pg.screenshot(path=OUT+'07-desktop-marks-extras.png', full_page=True)
        print('target:', await pg.inner_text('#targetOut'))
        # persistence
        await pg.reload(); print('after reload dept:', await pg.eval_on_selector('#deptSel','e=>e.value'), 'cgpa:', (await pg.inner_text('#resultCard .big')).replace('\n',' '))
        # cse semester
        await pg.uncheck('#marksToggle') if await pg.is_visible('#marksToggle') else None
        await pg.select_option('#deptSel','cse'); await pg.click('[data-year="y4"]')
        await pg.screenshot(path=OUT+'08-desktop-cse-y4.png', full_page=True)
        # print
        await pg.select_option('#deptSel','physics')
        await pg.emulate_media(media='print'); await pg.evaluate("window.dispatchEvent(new Event('beforeprint'))")
        await pg.screenshot(path=OUT+'09-print-preview.png', full_page=True)
        await pg.pdf(path=OUT+'09-print.pdf')
        print('errors:', errors)
        await b.close()
asyncio.run(main())
