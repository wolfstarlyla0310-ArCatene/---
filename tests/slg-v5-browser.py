import json, os, threading, functools, sys, time
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
out=Path(sys.argv[2] if len(sys.argv)>2 else 'docs/v5-screenshots');out.mkdir(exist_ok=True,parents=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for f,w,h in [('R',1920,1080),('D',1366,768),('R',1280,720),('D',1440,900)]:
  page=b.new_page(viewport={'width':w,'height':h}); errors=[]; missing=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('response',lambda r:missing.append(r.url) if r.status>=400 else None)
  page.goto(url);page.wait_for_selector('.city-menu')
  page.evaluate("localStorage.setItem('city-settings',JSON.stringify({volume:70,motion:false,fast:true,redrawGuideSeen:true}))")
  page.reload();page.wait_for_selector(".city-menu")
  def click(sel): page.locator(sel).first.click(timeout=5000)
  def state(): return page.evaluate("JSON.parse(localStorage.getItem('city-slg-v50-save'))")
  def check(label):
   page.wait_for_timeout(90)
   bad=page.evaluate("""()=>{let shell=document.querySelector('.v42-shell,.city-menu'),r=shell.getBoundingClientRect();return {outer:document.documentElement.scrollHeight>innerHeight+2||document.documentElement.scrollWidth>innerWidth+2,missing:[...shell.querySelectorAll('img')].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src),overflow:[...shell.querySelectorAll('.v42-card,.v42-prose,.v50-news,.v50-feedback,.v50-faction,.v42-refill-panel,.v42-modal-content,.v42-card p,.v42-unit,.v42-actions')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&b.height&&(b.left<r.left-3||b.right>r.right+3||b.top<r.top-3||b.bottom>r.bottom+3||e.scrollHeight>e.clientHeight+4||e.scrollWidth>e.clientWidth+4)}).map(e=>[e.className,e.textContent.slice(0,40)])}}""")
   results.append({'size':[w,h],'faction':f,'page':label,**bad})
   if w==1920:page.screenshot(path=str(out/(label+'.png')))
   print(f,w,h,label,bad,flush=True)
   assert not bad['outer'] and not bad['missing'] and not bad['overflow'],(label,bad)
  check('menu');click('[data-action=start]');check('intro');click('[data-action=new]');check('faction');click(f'[data-action=chooseFaction][data-faction={f}]');check('brief1');click('[data-action=start]');check('redraw')
  click('.v42-redraw-grid .v42-card');click('[data-action=confirmRedraw]');check('redrawResult');click('[data-action=finishRedraw]')
  for n in range(1,4):
   if n>1:check('brief'+str(n));click('[data-action=start]');check('refill'+str(n));click('[data-action=finishRefill]')
   page.wait_for_selector('.v42-board');check('board'+str(n))
   if n==1:
    page.wait_for_function("JSON.parse(localStorage.getItem('city-slg-v50-save')).active==='player'",timeout=15000)
    icon=page.locator('.hand-grid .v42-ability-icon').first
    if icon.count():
     icon.hover();page.wait_for_selector('.v42-ability-tooltip');check('ability-tooltip')
     icon.locator('xpath=ancestor::article').locator('[data-action=detail]').click();page.wait_for_selector('.v42-ability-details');check('ability-detail');click('[data-action=close]')
    click('[data-action=deck]');check('discard');click('[data-action=deckZone][data-zone=deck]');check('deck');click('[data-action=close]')
    # select one legal normal or linked card, then native drag onto its lane.
    for candidate in page.locator('.hand-grid .v42-card').all():
     u=candidate.get_attribute('data-uid')
     if u.split(':')[1] in ['C109','C110','C306','C206','C108']:continue
     row=next((r for r in ['government','media','platform'] if r in candidate.get_attribute('class').split()),None)
     if row:
      candidate.drag_to(page.locator('[data-lane="player-'+row+'"]'),source_position={'x':20,'y':20},target_position={'x':20,'y':10})
      page.wait_for_timeout(200)
      assert any(x.get('uid')==u and x['op']=='play' for x in state()['log']),u
      check('drag');break

   # real click deployment, then stop after up to 3 cards; never write game state.
   for j in range(3):
    page.wait_for_function("(()=>{let s=JSON.parse(localStorage.getItem('city-slg-v50-save'));return s.phase!=='action'||s.active==='player'})()",timeout=15000)
    if state()['phase']!='action':break
    cards=page.locator('.hand-grid .v42-card')
    found=False
    for k in range(cards.count()):
     c=cards.nth(k);uid=c.get_attribute('data-uid')
     if uid.split(':')[1] in ['C109','C110','C306','C206','C108']:continue
     c.click(position={'x':30,'y':20});lane=page.locator('.v42-lane.legal')
     if lane.count(): lane.first.click(position={'x':20,'y':10});found=True;break
    if not found:break
   if state()['phase']=='action':
    page.wait_for_function("(()=>{let s=JSON.parse(localStorage.getItem('city-slg-v50-save'));return s.phase!=='action'||s.active==='player'})()",timeout=15000)
    if state()['phase']=='action':click('[data-action=stop]');click('[data-action=confirmStop]')
   page.wait_for_function("JSON.parse(localStorage.getItem('city-slg-v50-save')).phase==='roundResult'",timeout=20000)
   if page.locator('[data-action=mainDraft]').count():click('[data-action=mainDraft]')
   check('result'+str(n));click('[data-action=story]');check('story'+str(n));click('[data-action=nextRound]')
  check('ending');assert state()['round']==3 and len(state()['history'])==3
  # reload/resume actual saved result
  page.reload();page.wait_for_selector('.city-menu');click('.city-tools a:nth-child(1)');page.wait_for_selector('.v50-editions');check('resumed')
  print('errors',errors,'http',missing,flush=True);assert not errors and not missing
  page.close()
 b.close()
(out/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
