const fs=require("node:fs"),assert=require("node:assert/strict");
(async()=>{
 const pages=await (await fetch("http://127.0.0.1:9381/json/list")).json(),p=pages.find(p=>p.type==="page"&&p.url.includes("tower.html"));
 assert(p,"missing browser test page");
 const ws=new WebSocket(p.webSocketDebuggerUrl),pending=new Map(),errors=[];let id=0;
 await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const v=pending.get(m.id);pending.delete(m.id);m.error?v.reject(m.error):v.resolve(m.result);}else if(m.method==="Runtime.exceptionThrown")errors.push(m.params.exceptionDetails.text)};
 const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});
 const evalJS=async expression=>{const r=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const mouse=(type,x,y)=>send("Input.dispatchMouseEvent",{type,x,y,...(type==="mouseMoved"?{button:"left",buttons:1}:{button:"left",buttons:type==="mousePressed"?1:0,clickCount:1})});
 await send("Runtime.enable");await send("Page.enable");await send("Emulation.setDeviceMetricsOverride",{width:1920,height:1080,deviceScaleFactor:1,mobile:false});const secondURL=p.url.replace(/test=\d+/,"test=1");await send("Page.navigate",{url:secondURL});
 await wait(500);await evalJS('document.querySelector("#restart").click()');await wait(150);
 let info=await evalJS('({cards:[...document.querySelectorAll(".unit-card")].map(x=>({type:x.dataset.type,cost:x.querySelector(".card-cost").textContent,img:x.querySelector("img").naturalWidth,rect:x.getBoundingClientRect().toJSON()})),bg:document.querySelector(".arena").style.backgroundImage,stats:document.querySelector("#stats").innerText})');
 assert.equal(info.cards.length,4);assert.deepEqual(info.cards.map(x=>x.type),["library","press","government","school"]);assert.deepEqual(info.cards.map(x=>x.cost),["◆ 50","◆ 100","◆ 150","◆ 175"]);assert(info.cards.every(x=>x.img>0&&x.rect.right<=1920));assert(info.bg.includes("bg_stage_02"));
 fs.writeFileSync("docs/web-stage02.png",Buffer.from((await send("Page.captureScreenshot",{format:"png"})).data,"base64"));
 const pos=info.cards[0].rect,sx=pos.x+pos.width/2,sy=pos.y+pos.height/2;
await send("Input.dispatchMouseEvent",{type:"mouseMoved",x:sx,y:sy,buttons:0});
assert(await evalJS('!!document.elementFromPoint('+sx+','+sy+').closest(".unit-card")'));
await evalJS('window.dragTrace=[];for(const t of ["pointerdown","pointermove","pointerup","lostpointercapture"])document.addEventListener(t,e=>window.dragTrace.push([t,e.target.className,e.buttons,e.pointerId,e.clientX,e.clientY]),true)');await mouse("mousePressed",sx,sy);
for(let step=1;step<=8;step++){await mouse("mouseMoved",sx+(250-sx)*step/8,sy+(230-sy)*step/8);await wait(22);}
await mouse("mouseReleased",250,230);await wait(150);
 assert(await evalJS('document.querySelector("[data-type=library]").disabled'));assert((await evalJS('document.querySelector("#stats").innerText')).includes("社会资源 350"));
 const school=info.cards[3].rect,tx=school.x+school.width/2,ty=school.y+school.height/2;await send("Input.dispatchMouseEvent",{type:"mouseMoved",x:tx,y:ty,buttons:0});await mouse("mousePressed",tx,ty);for(let k=1;k<=8;k++){await mouse("mouseMoved",tx+(430-tx)*k/8,ty+(360-ty)*k/8);await wait(20);}await mouse("mouseReleased",430,360);await wait(120);assert(await evalJS('document.querySelector("[data-type=school]").disabled'));await evalJS('document.querySelector("#speed").click();document.querySelector("#speed").click();document.querySelector("#speed").click()');assert.equal(await evalJS('document.querySelector("#speed").textContent'),"▶ 3×");
 await wait(7800);fs.writeFileSync("docs/web-stage02-in-battle.png",Buffer.from((await send("Page.captureScreenshot",{format:"png"})).data,"base64"));const third=secondURL.replace(/test=1/,"test=2");await send("Page.navigate",{url:third});await wait(700);
 assert.equal(await evalJS('document.querySelectorAll(".unit-card").length'),5);
 assert(await evalJS('[...document.querySelectorAll(".unit-card")].every(x=>x.getBoundingClientRect().right<=innerWidth&&x.querySelector("img").naturalWidth>0)'));
 assert.deepEqual(errors,[]);console.log("PASS Stage02 background, 4 reference cards/costs, drag deployment and cooldown, 3x control, Stage03 5 cards, no JS errors");ws.close();
})().catch(e=>{console.error(e);process.exit(1)});




