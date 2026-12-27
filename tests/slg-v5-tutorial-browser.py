import json,time,os,threading,functools,sys
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
server=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(SimpleHTTPRequestHandler,directory=str(Path(sys.argv[1] if len(sys.argv)>1 else "../deliver/众声之城_V5.0_Netlify").resolve())))
threading.Thread(target=server.serve_forever,daemon=True).start()
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1280,'height':720});errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(f'http://127.0.0.1:{server.server_port}/')
 page.locator('[data-action=start]').first.click();page.locator('[data-action=training]').click();page.locator('[data-action=chooseFaction][data-faction=R]').click()
 def state():return page.evaluate("JSON.parse(localStorage.getItem('city-slg-v50-tutorial'))")
 for i in range(100):
  page.wait_for_timeout(190)
  s=state()
  if s['round']==2 and 'player:C101' in s['reused']:
   print('PASS tutorial: six abilities, stage transition, recovery',flush=True)
   page.screenshot(path=sys.argv[2] if len(sys.argv)>2 else '../deliver/screenshots/tutorial-recovery.png');break
  layer=page.locator('.lesson-layer')
  if layer.count():
   typ=layer.get_attribute('data-type')
   if typ=='wait':continue
   if typ in ('read','feedback'):page.locator('.lesson-next').click(timeout=4000);continue
   obj=page.locator('[data-lesson-target=true]').first
   if obj.count():
    print(i,s['round'],s['phase'],obj.get_attribute('data-action'),obj.get_attribute('data-uid'),flush=True)
    obj.click(position={'x':10,'y':10},timeout=4000);continue
  if s['phase']=='action' and s['active']=='opponent':continue
  raise RuntimeError('No tutorial target '+str(s['round'])+' '+s['phase']+' '+str(s['lesson']))
 else:raise RuntimeError('tutorial did not reach archival recovery')
 assert not errors,errors
 assert page.evaluate("localStorage.getItem('city-slg-v50-save')") is None
 page.reload();page.locator('[data-action=start]').first.click();page.locator('[data-action=resumeTraining]').click()
 assert state()['round']==2
 print('PASS independent training save and refresh',flush=True)
 for i in range(120):
  page.wait_for_timeout(160);s=state()
  if s['phase']=='ending':
   page.locator('[data-action=new]').click();page.wait_for_selector('.v50-factions');break
  layer=page.locator('.lesson-layer')
  if layer.count():
   typ=layer.get_attribute('data-type')
   if typ=='wait':continue
   if typ in ('read','feedback'):page.locator('.lesson-next').click(timeout=4000);continue
   page.locator('[data-lesson-target=true]').first.click(position={'x':10,'y':10},timeout=4000);continue
  if s['phase']=='action' and s['active']=='player':
   page.locator('[data-action=stop]').click();page.locator('[data-action=confirmStop]').click();continue
 else:raise RuntimeError('training ending not reached')
 page.locator('[data-action=chooseFaction][data-faction=D]').click()
 assert state()['phase']=='ending'
 assert page.evaluate("JSON.parse(localStorage.getItem('city-slg-v50-save')).phase")=='brief'
 assert not errors,errors
 print('PASS tutorial completes three rounds and opens independent formal game',flush=True)
 b.close()
