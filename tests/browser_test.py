"""Run with local site at http://127.0.0.1:8000; needs Python playwright, Pillow, PyMuPDF and openpyxl."""
import io, os, tempfile, json, zipfile, hashlib, wave
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import fitz
import openpyxl

def run():
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
        tmp=Path(tmp)
        im=Image.new('RGBA',(96,64),(22,100,160,160)); im.save(tmp/'sample.png')
        (tmp/'data.csv').write_text('name,city\nShakthi,Chennai\n',encoding='utf-8')
        (tmp/'sample.txt').write_text('Hello NOAH\nவணக்கம்',encoding='utf-8')
        with wave.open(str(tmp/'sample.wav'),'wb') as w:
            w.setnchannels(1);w.setsampwidth(2);w.setframerate(8000);w.writeframes(b'\x00\x00'*8000)
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None,headless=True,args=['--no-sandbox'])
        page=browser.new_page(viewport={'width':1440,'height':1050},accept_downloads=True)
        errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto('http://127.0.0.1:8000/');page.wait_for_selector('.tool-card')
        assert page.locator('.tool-card').count()==43, page.locator('.tool-card').count()
        page.screenshot(path=str(Path.cwd().parent/'noah-desktop.png'))
        page.locator('[data-home-format=jpg]').click()
        assert page.locator('#search').input_value()=='jpg'
        assert 0<page.locator('.tool-card').count()<43
        page.locator('#search').fill('')
        def tool(id,files,options=None):
            page.locator(f'[data-tool="{id}"]').click()
            page.locator('#workInput').set_input_files([str(x) for x in files])
            for k,v in (options or {}).items():
                field=page.locator(f'[data-setting="{k}"]')
                if field.evaluate('e=>e.tagName')=='SELECT':field.select_option(str(v))
                else:field.fill(str(v))
            page.locator('#runTool').click()
            page.wait_for_function("document.querySelector('#results a') || !document.querySelector('#workError').hidden",timeout=30000)
            assert page.locator('#workError').is_hidden(), page.locator('#workError').text_content()
            res=[]
            for a in page.locator('#results a').all():
                with page.expect_download() as d:a.click()
                dl=d.value;path=tmp/('out-'+dl.suggested_filename);dl.save_as(path);res.append(path)
            page.locator('#closeWork').click()
            return res
        jpg=tool('image-convert',[tmp/'sample.png'],{'format':'jpg'})[0]
        assert Image.open(jpg).format=='JPEG'
        img=tool('image-resize',[tmp/'sample.png'],{'width':48,'height':0,'format':'png'})[0]
        assert Image.open(img).size==(48,32)
        photo=tool('application-photo',[tmp/'sample.png'],{'width':200,'height':230,'target':50})[0]
        assert Image.open(photo).size==(200,230)
        sign=tool('application-signature',[tmp/'sample.png'],{'width':140,'height':60,'target':20})[0]
        assert Image.open(sign).size==(140,60)
        bundle=tool('application-certificates',[tmp/'sample.png'])[0]
        with fitz.open(bundle) as doc:assert len(doc)==1
        pdf=tool('image-pdf',[tmp/'sample.png'])[0]
        with fitz.open(pdf) as doc:assert len(doc)==1 and len(doc[0].get_images())==1
        csvjson=tool('csv-json',[tmp/'data.csv'])[0]
        assert json.loads(csvjson.read_text())==[{'name':'Shakthi','city':'Chennai'}]
        xlsx=tool('csv-excel',[tmp/'data.csv'])[0]
        wb=openpyxl.load_workbook(xlsx);assert wb.active['A2'].value=='Shakthi'
        csv=tool('excel-csv',[xlsx])[0]
        assert 'Shakthi,Chennai' in csv.read_text()
        docx=tool('text-docx',[tmp/'sample.txt'])[0]
        with zipfile.ZipFile(docx) as z:assert 'word/document.xml' in z.namelist()
        txt=tool('docx-text',[docx])[0];assert 'வணக்கம்' in txt.read_text()
        archive=tool('zip-create',[tmp/'sample.txt',tmp/'data.csv'])[0]
        with zipfile.ZipFile(archive) as z:assert z.testzip() is None and len(z.namelist())==2
        files=tool('zip-extract',[archive]);assert len(files)==2
        digest=tool('hash',[tmp/'sample.txt'])[0]
        assert hashlib.sha256((tmp/'sample.txt').read_bytes()).hexdigest() in digest.read_text()
        wav=tool('audio-wav',[tmp/'sample.wav'],{'start':0,'end':.25})[0]
        with wave.open(str(wav)) as w:assert abs(w.getnframes()/w.getframerate()-.25)<.02
        page.locator('[data-tool="pdf-merge"]').click()
        assert page.locator('#runTool').is_disabled()
        page.locator('#closeWork').click()
        (tmp/'fake.jpg').write_bytes((tmp/'sample.png').read_bytes())
        page.locator('[data-tool="image-convert"]').click()
        page.locator('#workInput').set_input_files(str(tmp/'fake.jpg'))
        page.wait_for_function("document.querySelector('#compatibilityNotice').dataset.status==='mismatch'")
        assert page.locator('#runTool').is_disabled()
        assert 'does not match' in page.locator('#compatibilityText').inner_text()
        page.locator('#closeWork').click()
        page.locator('#quickInput').set_input_files(str(tmp/'sample.png'))
        assert page.locator('#workTitle').inner_text()=='Choose what to do'
        assert page.locator('#processPanel').is_hidden()
        assert page.locator('#fileHeading').inner_text()=='1 file selected'
        assert 'sample.png' in page.locator('#fileList').inner_text()
        assert page.locator('#finderRecommendations .action-card').count()==6
        page.wait_for_function("document.querySelector('#finderRecommendations [data-format=jpg]').dataset.status==='match'")
        page.locator('#finderRecommendations [data-format="jpg"]').click()
        assert page.locator('[data-setting="format"]').input_value()=='jpg'
        assert page.locator('#workTitle').inner_text()=='Convert images'
        assert page.locator('#finderPanel').is_hidden()
        assert page.locator('#processPanel').is_visible()
        page.locator('#finderToggle').click()
        assert page.locator('#processPanel').is_hidden()
        assert 'sample.png' in page.locator('#fileList').inner_text()
        page.locator('#finderSearch').fill('PNG to WebP')
        page.locator('#finderList [data-tool="image-convert"]').click()
        assert page.locator('[data-setting="format"]').input_value()=='webp'
        page.locator('#finderToggle').click()
        page.locator('#finderSearch').fill('CSV to JSON')
        page.locator('#finderList [data-tool="csv-json"]').click()
        assert page.locator('#runTool').is_disabled()
        assert page.locator('#replaceFiles').is_visible()
        assert 'sample.png' in page.locator('#fileList').inner_text()
        page.locator('#replaceInput').set_input_files(str(tmp/'data.csv'))
        page.wait_for_function("document.querySelector('#runTool').disabled===false")
        assert 'data.csv' in page.locator('#fileList').inner_text()
        assert 'sample.png' not in page.locator('#fileList').inner_text()
        page.locator('#finderToggle').click()
        page.locator('#finderAll').click()
        assert page.locator('#finderList .finder-item').count()==43
        page.locator('#finderFormats [data-format="pdf"]').click()
        assert page.locator('#finderList [data-tool="pdf-docx"]').count()==1
        page.locator('#finderList [data-tool="pdf-docx"]').click()
        assert page.locator('#runTool').is_disabled()
        page.locator('#finderToggle').click()
        page.locator('#finderAll').click()
        assert page.locator('#finderList .finder-item').count()==43
        page.locator('#finderAvailable').click()
        assert page.locator('#finderList .finder-item').count()==28
        page.locator('#finderCompatible').click()
        assert page.locator('#finderList .finder-item').count()>0
        assert page.locator('#finderList [data-status="disabled"]').count()==0
        page.locator('#closeWork').click()
        page.locator('#search').fill('checksum');assert page.locator('.tool-card').count()==1;page.locator('#search').fill('')
        page.locator('#filters button').filter(has_text='Images').click();assert page.locator('.tool-card').count()==7
        page.locator('#filters button').filter(has_text='All tools').click()
        page.locator('#themeToggle').click();assert page.locator('html').get_attribute('data-theme')=='dark'
        page.screenshot(path=str(Path.cwd().parent/'noah-dark.png'))
        page.locator('#themeToggle').click()
        page.locator('#contactBtn').click();assert page.locator('#contactDialog').is_visible();page.locator('#closeContact').click()
        page.set_viewport_size({'width':390,'height':844});page.goto('http://127.0.0.1:8000/');page.wait_for_selector('.tool-card')
        assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
        page.locator('#quickInput').set_input_files(str(tmp/'sample.png'))
        page.wait_for_selector('#finderRecommendations [data-format=jpg]')
        assert page.evaluate("document.querySelector('#workDialog').scrollWidth <= document.querySelector('#workDialog').clientWidth")
        page.locator('#finderRecommendations [data-format=jpg]').click()
        assert page.locator('#finderToggle').is_visible()
        assert page.locator('#processPanel').is_visible()
        page.locator('#finderToggle').click()
        page.locator('#finderAll').click()
        assert page.locator('#finderList .finder-item').count()==43
        assert page.evaluate("document.querySelector('#workDialog').scrollWidth <= document.querySelector('#workDialog').clientWidth")
        page.locator('#closeWork').click()
        page.screenshot(path=str(Path.cwd().parent/'noah-mobile.png'))
        assert not errors,errors
        print('PASS: 15 real-file conversion checks, guided quick actions, search/filter, theme, contact, and mobile overflow. No page errors.')
        browser.close()
if __name__=='__main__':run()
