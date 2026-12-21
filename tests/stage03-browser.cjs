const fs=require("node:fs"),assert=require("node:assert/strict");
(async()=>{
 const pages=await(await fetch("http://127.0.0.1:9383/json/list")).json(),p=pages.find(p=>p.type==="page"&&p.url.includes("tower.html"));assert(p);
 const ws=new WebSocket(p.webSocketDebuggerUrl),pending=new Map(),errors=[];let id=0;
 await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const v=pending.get(m.id);pending.delete(m.id);m.error?v.reject(m.error):v.resolve(m.result);}else if(m.method==="Runtime.exceptionThrown")errors.push(m.params.exceptionDetails.text)};
 const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});
 const evaluate=async expression=>{const r=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));const keepAlive=setInterval(()=>{},5000);ws.onclose=()=>{clearInterval(keepAlive);if(pending.size)process.exitCode=1};
 await send("Runtime.enable");await send("Page.enable");await send("Page.navigate",{url:p.url.replace(/test=\d+/,"test=2")});await wait(500);
 for(const [width,height] of [[1920,1080]]){
  await send("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:false});await wait(150);
  const data=await evaluate('({cards:[...document.querySelectorAll(".unit-card")].map(x=>({type:x.dataset.type,cost:x.querySelector(".card-cost").textContent,img:x.querySelector("img").naturalWidth,width:x.offsetWidth,height:x.offsetHeight,rect:x.getBoundingClientRect().toJSON()})),bg:document.querySelector(".arena").style.backgroundImage,overflow:document.documentElement.scrollWidth>innerWidth})');
  assert.equal(data.cards.length,5);assert.deepEqual(data.cards.map(x=>x.cost),["◆ 50","◆ 100","◆ 150","◆ 175","◆ 150"]);assert(data.cards.every(c=>c.img>0&&c.width===data.cards[0].width&&c.height===data.cards[0].height&&c.rect.right<=width));assert(data.bg.includes("bg_stage_03"));assert(!data.overflow);
  console.log(width+"x"+height+" PASS five equal cards / decoded assets");
 }
 fs.writeFileSync("docs/web-stage03.jpg",Buffer.from((await send("Page.captureScreenshot",{format:"jpeg",quality:80})).data,"base64"));console.log("initial screenshot saved");await evaluate('document.querySelector("#restart").click()');await wait(250);
 const rect=await evaluate('document.querySelector("[data-type=library]").getBoundingClientRect().toJSON()');
 const sx=rect.x+rect.width/2,sy=rect.y+rect.height/2;
 await send("Input.dispatchMouseEvent",{type:"mouseMoved",x:sx,y:sy,buttons:0});await send("Input.dispatchMouseEvent",{type:"mousePressed",x:sx,y:sy,button:"left",buttons:1,clickCount:1});
 for(let k=1;k<=8;k++){await send("Input.dispatchMouseEvent",{type:"mouseMoved",x:sx+(250-sx)*k/8,y:sy+(230-sy)*k/8,button:"left",buttons:1});await wait(20);}
 await send("Input.dispatchMouseEvent",{type:"mouseReleased",x:250,y:230,button:"left",buttons:0,clickCount:1});await wait(120);
 assert(await evaluate('document.querySelector("[data-type=library]").disabled'));assert((await evaluate('document.querySelector("#stats").innerText')).includes("社会资源 450"));
 await evaluate('document.querySelector("#pause").click()');const paused=await evaluate('document.querySelector("#stats").innerText');await wait(700);assert.equal(await evaluate('document.querySelector("#stats").innerText'),paused);await evaluate('document.querySelector("#pause").click()');
 await evaluate('document.querySelector("#speed").click();document.querySelector("#speed").click();document.querySelector("#speed").click()');assert.equal(await evaluate('document.querySelector("#speed").textContent'),"▶ 3×");await wait(200);
 fs.writeFileSync("docs/web-stage03-in-battle.jpg",Buffer.from((await send("Page.captureScreenshot",{format:"jpeg",quality:80})).data,"base64"));
 assert.deepEqual(errors,[]);console.log("PASS drag, cooldown, pause/resume, restart, 3x, no JS errors");ws.close();
})().catch(e=>{console.error(e);process.exit(1)});




