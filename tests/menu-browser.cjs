const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const pages=await (await fetch('http://127.0.0.1:9377/json/list')).json();
 const page=pages.find(p=>p.type==='page'&&p.url.endsWith('/index.html'));
 const ws=new WebSocket(page.webSocketDebuggerUrl);let next=0;const pending=new Map(),errors=[];
 await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)};
 const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++next;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const mouse=async(type,x,y)=>call('Input.dispatchMouseEvent',{type,x,y,...(type==='mouseMoved'?{}:{button:'left',clickCount:1})});
 const click=async selector=>{const p=await evaluate('(()=>{const r=document.querySelector('+JSON.stringify(selector)+').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()');await mouse('mouseMoved',...p);await mouse('mousePressed',...p);await mouse('mouseReleased',...p);await wait(90);};
 await call('Runtime.enable');await call('Page.enable');await evaluate('localStorage.removeItem("city-settings")');await call('Page.reload',{ignoreCache:true});await wait(500);
 for(const [width,height] of [[1920,1080],[1600,900],[1280,720]]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await wait(300);
  const data=await evaluate('(()=>{const m=document.querySelector(".city-menu"),mrect=m.getBoundingClientRect();const buttons=[...m.querySelectorAll("button")].map(b=>({text:b.textContent, width:b.offsetWidth,height:b.offsetHeight,rect:b.getBoundingClientRect().toJSON()}));return {title:m.querySelector("h1").textContent, text:m.innerText, width:mrect.width,height:mrect.height, buttons,images:[...m.querySelectorAll("img")].map(i=>[i.src,i.complete,i.naturalWidth]),overflow:document.documentElement.scrollWidth>innerWidth}})()');
  assert.equal(data.title,'众声之城');assert(!data.text.includes('1917'));assert.equal(data.buttons.length,4);
  assert(data.buttons.every(b=>b.width===data.buttons[0].width&&b.height===data.buttons[0].height));
  assert(data.images.every(i=>i[1]&&i[2]>0));assert(!data.overflow);assert(Math.abs(data.width/data.height-16/9)<.01);
  assert(data.buttons.every(b=>b.rect.x>=0&&b.rect.y>=0&&b.rect.right<=width&&b.rect.bottom<=height));
  const shot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync('docs/menu-'+width+'x'+height+'.png',Buffer.from(shot.data,'base64'));
  console.log(width+'x'+height,'PASS',data.buttons.map(b=>b.width+'x'+b.height).join(','));
 }
 const position=await evaluate('(()=>{const b=document.querySelectorAll(".city-menu-button");return [...b].map(e=>{const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})})()');
 const transforms=()=>evaluate('[...document.querySelectorAll(".city-menu-button-art")].map(e=>getComputedStyle(e).transform)');
 await mouse('mouseMoved',...position[0]);await wait(390);assert((await transforms())[0].includes('1.06'));assert.equal((await transforms())[1],'none');
 await mouse('mouseMoved',...position[1]);await wait(390);assert.equal((await transforms())[0],'none');assert((await transforms())[1].includes('1.06'));
 await mouse('mousePressed',...position[1]);await wait(120);assert((await transforms())[1].includes('0.96'));await mouse('mouseReleased',...position[1]);await wait(90);assert.equal(await evaluate('document.querySelector(".document h1").textContent'),'章节选择');
 await click('#back');await click('[data-action="catalog"]');assert.equal(await evaluate('document.querySelector(".document h1").textContent'),'资料图鉴');
 await click('#back');await click('[data-action="settings"]');assert.equal(await evaluate('document.querySelector(".document h1").textContent'),'游戏设置');
 await click('#settings-motion');await click('#back');assert(await evaluate('document.querySelector(".city-menu").classList.contains("city-reduced-motion")'));
 await click('[data-action="start"]');assert(await evaluate('!!document.querySelector("#fight")'));await click('#fight');assert(await evaluate('!!document.querySelector(".arena") && !!document.querySelector("#speed")'));
 assert.deepEqual(errors,[]);console.log('PASS hover, press, stable sibling, settings, start, chapter, catalog, battle; JS errors:',errors.length);
 ws.close();
})().catch(e=>{console.error(e);process.exit(1)});


