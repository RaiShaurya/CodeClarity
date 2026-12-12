"""Browser UI smoke test, using the same panel and adapter via demo transport."""
import pathlib, threading, functools
from http.server import HTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]/'browser'
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=HTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox']);page=browser.new_page();page.set_content((root/'demo.html').read_text().split('<script src=')[0]+'</body></html>');[page.add_script_tag(content=(root/f).read_text()) for f in ['adapter.js','vendor/typescript.js','engine.js','demo.js','panel.js']];page.locator('#status').filter(has_text='3 findings').wait_for(timeout=8000);page.get_by_role('button',name='Replace with ===').click();page.locator('#status').filter(has_text='2 findings').wait_for();assert 'score === 10' in page.locator('#code').input_value();page.get_by_role('button',name='Apply fix').first.click();page.locator('#status').filter(has_text='1 finding').wait_for();assert 'console.log("You win!")' in page.locator('#code').input_value();page.get_by_role('button',name='Apply fix').click();page.locator('#status').filter(has_text='0 findings').wait_for();assert 'names.length' in page.locator('#code').input_value();page.get_by_role('button',name='Try demo').click();page.locator('#status').filter(has_text='3 findings').wait_for();page.get_by_role('button',name='Replace with ===').click();page.locator('#status').filter(has_text='2 findings').wait_for();assert 'score === 10' in page.locator('#manual').input_value();page.get_by_role('button',name='Close panel').click();assert page.locator('#codeclarity-host').count()==0;browser.close();print('PASS: Chromium demo live editor, reviewed writes, reanalysis, paste mode and close')
server.shutdown()
