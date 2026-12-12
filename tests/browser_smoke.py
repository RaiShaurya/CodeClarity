"""Chromium smoke test. A temporary manifest grants localhost access instead of clicking the toolbar."""
import json, tempfile, shutil, threading, pathlib
from http.server import HTTPServer, BaseHTTPRequestHandler
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]
class Handler(BaseHTTPRequestHandler):
 def do_GET(self):
  self.send_response(200); self.send_header('Content-Type','text/html'); self.end_headers(); self.wfile.write(b'<html><body><textarea id="code" data-language="javascript" style="width:450px;height:250px">let x = 1;\nif (x = 2) {cosnole.log(x);}</textarea></body></html>')
 def log_message(self,*a): pass
server=HTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
with tempfile.TemporaryDirectory() as temp:
 ext=pathlib.Path(temp)/'extension';shutil.copytree(root/'browser',ext)
 manifest=ext/'manifest.json';m=json.loads(manifest.read_text());m['host_permissions']=['http://127.0.0.1/*'];manifest.write_text(json.dumps(m))
 with sync_playwright() as p:
  context=p.chromium.launch_persistent_context(str(pathlib.Path(temp)/'profile'),executable_path='/usr/bin/chromium',headless=False,ignore_default_args=['--disable-extensions'],args=['--no-sandbox',f'--disable-extensions-except={ext}',f'--load-extension={ext}'])
  sw=context.service_workers[0] if context.service_workers else context.wait_for_event('serviceworker',timeout=15000)
  page=context.pages[0];page.goto(f'http://127.0.0.1:{server.server_port}/');page.locator('#code').click()
  sw.evaluate('''async () => {const tab=(await chrome.tabs.query({})).find(t=>t.url.startsWith('http://127.0.0.1'));await chrome.scripting.executeScript({target:{tabId:tab.id},world:'MAIN',files:['adapter.js']});await chrome.scripting.executeScript({target:{tabId:tab.id},files:['vendor/typescript.js','engine.js','panel.js']});}''')
  page.locator('#status').filter(has_text='2 findings').wait_for(timeout=12000)
  page.get_by_role('button',name='Replace with ===').click();page.locator('#status').filter(has_text='1 finding').wait_for();assert 'x === 2' in page.locator('#code').input_value()
  page.get_by_role('button',name='Apply fix').click();page.locator('#status').filter(has_text='0 findings').wait_for();assert 'console.log' in page.locator('#code').input_value()
  page.get_by_role('button',name='Try demo').click();page.locator('#status').filter(has_text='3 findings').wait_for();page.get_by_role('button',name='Replace with ===').click();page.locator('#status').filter(has_text='2 findings').wait_for();assert 'score === 10' in page.locator('#manual').input_value()
  page.get_by_role('button',name='Close panel').click();assert page.locator('#codeclarity-host').count()==0
  context.close();print('PASS Chromium: live read, reviewed writes, reanalysis, paste demo and close')
server.shutdown()
