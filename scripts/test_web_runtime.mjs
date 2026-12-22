// Real Chromium regression checks using only Node built-ins and an owned profile.
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir,readdir,stat} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {resolve,join,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {optimizationResponse,verifyGuideOptimization,missingRuntimeResponse,verifyGuideMaintenance} from './guide_optimization_checks.mjs';
import {verifyReportReaders} from './guide_report_checks.mjs';
import {verifyFindability,findabilityResponse} from './guide_findability_checks.mjs';
import {verifyTaskPages} from './guide_task_checks.mjs';
import {verifyFlashWorkshop} from './flash_workshop_checks.mjs';
import {verifySiteUX} from './site_ux_checks.mjs';
import {createAdcFixtures,serveAdcResponse,verifyAdcPilot} from './adc_static_checks.mjs';
import {buildStaticReaders} from './static_reader_rollout.mjs';
import {buildLocalizedStatic} from './localized_static_projection.mjs';
import {createLocalizedFixtures,localizedFaultResponse,verifyLocalizedRollout} from './localized_static_checks.mjs';
import {pilotBaselineFiles,verifyMermaidPilot} from './mermaid_pilot_checks.mjs';
import {createStaticFixtures,dynamicTestShell,verifyStaticRollout} from './static_rollout_checks.mjs';
const root=resolve(fileURLToPath(new URL('../',import.meta.url)));
const out=process.env.WEB_TEST_OUTPUT;
assert.ok(out,'Use test_web_runtime.ps1 to allocate registered artifacts');
const results=[];
const topicOnly=process.argv.find(value=>value.startsWith('--topic='))?.slice('--topic='.length);
if(topicOnly) {
 assert.match(topicOnly,/^[-\w.]+$/,'Literal topic directory required');
 const catalog=JSON.parse(await readFile(join(root,'site-catalog.json'),'utf8'));
 assert.ok(catalog.topics.includes(topicOnly),'Topic must be declared in site catalog');
 assert.ok(!process.argv.some(value=>['--chapters','--calculators','--guide-review','--guide-interactions'].includes(value)),'Topic mode is separate from existing suites');
}
const chaptersOnly=process.argv.includes('--chapters');
const calculatorsOnly=process.argv.includes('--calculators');
const interactionsOnly=process.argv.includes('--guide-interactions');
const optimization=process.argv.includes('--guide-optimization');
const optimizationBaseline=process.argv.includes('--guide-optimization-baseline');
const maintenance=process.argv.includes('--guide-maintenance');
const reportReaders=process.argv.includes('--guide-reports');
const findability=process.argv.includes('--guide-findability')||process.argv.includes('--guide-findability-baseline');
const guidesOnly=process.argv.includes('--guide-review')||interactionsOnly;
const types={'.html':'text/html','.md':'text/plain','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.json':'application/json','.svg':'image/svg+xml','.wav':'audio/wav'};
let useBaseline=false;
const baselineFiles=new Map();
const uxMode=process.argv.includes('--site-ux');
const baselineCommit=process.env.WEB_UX_BASE_COMMIT;
const adcMode=uxMode&&process.env.WEB_UX_PHASE==='adc';
const staticAuthor=uxMode&&['static-author','static-migrate'].includes(process.env.WEB_UX_PHASE);
const staticCheck=uxMode&&['static-corpus','static-benchmark'].includes(process.env.WEB_UX_PHASE);
const staticBenchmark=staticCheck&&process.env.WEB_UX_PHASE==='static-benchmark';
const staticFixtures=staticCheck?await createStaticFixtures(root,baselineCommit):null;
const localizedCheck=uxMode&&['localized-corpus','localized-benchmark'].includes(process.env.WEB_UX_PHASE);
const localizedBenchmark=localizedCheck&&process.env.WEB_UX_PHASE==='localized-benchmark';
const mermaidPilot=uxMode&&process.env.WEB_UX_PHASE==='mermaid-pilot';
const localizedFixtures=localizedCheck?await createLocalizedFixtures(root,baselineCommit):null;
let localizedFault='';
const adcFixtures=adcMode?await createAdcFixtures(root,baselineCommit):null;
if(uxMode && baselineCommit) {
 assert.match(baselineCommit,/^[a-f0-9]{40}$/,'Exact review baseline required');
 for(const path of ['index.html','README.md','assets/app.js','assets/style.css','assets/knowledge-base.svg','notices_can/assets/app.js','notices_can/assets/style.css','slide_RH850/adc.html','slide_RH850/adc.md','option_byte_calculator/rl78/index.html','option_byte_calculator/rh850/index.html','option_byte_calculator/assets/style.css','option_byte_calculator/assets/option-ui.js']) {
  baselineFiles.set('/'+path,execFileSync('git',['show',baselineCommit+':'+path],{cwd:root,maxBuffer:8*1024*1024}));
 }
}
if(mermaidPilot)for(const [path,bytes] of await pilotBaselineFiles(root,baselineCommit))baselineFiles.set(path,bytes);
const server=createServer(async(req,res)=>{try {
 let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(path==='/favicon.ico'){res.writeHead(204).end();return;}
 if(localizedCheck&&new URL(req.url,'http://localhost').searchParams.get('locale-test')==='baseline'){
   const fixture=localizedFixtures.get(path);
   if(fixture!==undefined){if(localizedBenchmark)serveAdcResponse(req,res,'text/html',fixture);else res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fixture);return;}
 }
 if(staticCheck){
   const variant=new URL(req.url,'http://localhost').searchParams.get('static-test'),fixture=staticFixtures.get(path+'?static-test='+variant);
   if(fixture!==undefined){if(staticBenchmark)serveAdcResponse(req,res,'text/html',fixture);else res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fixture);return;}
 }
 if(adcMode&&path==='/slide_RH850/adc.html'){
   const variant=new URL(req.url,'http://localhost').searchParams.get('adc-test');
   if(variant&&adcFixtures.has(variant)){serveAdcResponse(req,res,'text/html',adcFixtures.get(variant));return;}
 }
 if(findability){const fixture=await findabilityResponse(path,root);if(fixture){res.writeHead(200,{'Content-Type':fixture.type+'; charset=utf-8'}).end(fixture.body);return;}}
 if(optimization||optimizationBaseline){const fixture=await optimizationResponse(path,root);if(fixture){res.writeHead(200,{'Content-Type':fixture.type+'; charset=utf-8'}).end(fixture.body);return;}}
 if(path==='/__error.html'||path==='/__mermaid.html'||path==='/__missing.html') {
   let shell=dynamicTestShell(await readFile(join(root,'slide_RL78/tools.html'),'utf8'));
   shell=shell.replace('data-markdown="tools.md"','data-markdown="'+(path==='/__mermaid.html'?'__mermaid.md':'missing-chapter.md')+'"');
   if(path==='/__error.html')shell=shell.replace(/<script[^>]*marked@[^]*?<\/script>/,'');
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(shell);return;
 }
 if(path==='/__mermaid.md'){res.writeHead(200,{'Content-Type':'text/plain'}).end('# Diagram recovery\n\n```mermaid\nflowchart TD\n A-->B\n```\n\n```mermaid\nnot a valid diagram\n```\n\n```mermaid\nflowchart TD\n C-->D\n```');return;}
 if(path==='/')path='/index.html';
 if(path.endsWith('/'))path+='index.html';
 const target=resolve(root,'.'+path);assert.ok(target.startsWith(root+sep));
 const original=useBaseline&&baselineFiles.has(path)?baselineFiles.get(path):await readFile(target);
 let bytes=maintenance&&extname(target)==='.html'?missingRuntimeResponse(new URL(req.url,base),original):original;
 if(localizedCheck&&localizedFault)bytes=localizedFaultResponse(path,bytes,localizedFault);
 if(adcMode||staticBenchmark||localizedBenchmark||mermaidPilot){serveAdcResponse(req,res,types[extname(target)]||'application/octet-stream',bytes);return;}
 res.writeHead(200,{'Content-Type':(types[extname(target)]||'application/octet-stream')+'; charset=utf-8'}).end(bytes);
 }catch{if(!res.headersSent)res.writeHead(404).end('Not found');else res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);assert.ok(browser,'Installed Chromium required');
const profile=join(out,'profile');await mkdir(profile);
const child=spawn(browser,['--headless=new','--disable-gpu','--no-first-run','--disable-extensions','--disable-background-networking','--disable-component-update','--disable-sync','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
if(process.env.WEB_TEST_RUN_FILE) {
 const command=". (Join-Path $env:WEB_TEST_HUB_ROOT 'scripts/test_artifact_lifecycle.ps1'); $run=Get-Content -LiteralPath $env:WEB_TEST_RUN_FILE -Raw | ConvertFrom-Json; Register-HubTestProcess -Run $run -ProcessId "+child.pid;
 execFileSync('powershell.exe',['-NoProfile','-Command',command],{windowsHide:true});
}
let socket,next=0;const pending=new Map();
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(test,label,timeout=60000){
 const until=Date.now()+timeout;
 while(Date.now()<until){
  try{if(await test())return;}catch(error){
   // A document replacement can invalidate a read-only CDP observation.
   if(!/Inspected target navigated or closed|Execution context was destroyed|Cannot find context with specified id/.test(error.message))throw error;
  }
  await pause(100);
 }
 throw Error('Timeout: '+label);
}
 async function call(method,params={},timeout=15000){const id=++next;return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method));},timeout);
 pending.set(id,{resolve:value=>{clearTimeout(timer);resolve(value);},reject:error=>{clearTimeout(timer);reject(error);}});
 socket.send(JSON.stringify({id,method,params}));
});}
 async function evaluate(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},mermaidPilot?60000:15000);if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
async function navigate(path){
 await evaluate('window.__webTestReady=false');
 const navigation=await call('Page.navigate',{url:base+path});
 // A hash-only navigation has no loader or new ready event. Reload the requested
 // URL so this full-document verifier observes the real reader lifecycle.
 if(!navigation.loaderId)await call('Page.reload',{ignoreCache:false});
 await wait(()=>evaluate('document.readyState==="complete" && window.__webTestReady && !!document.querySelector("#content h1")'),'render '+path);
 await wait(()=>evaluate('window.webGuideRuntime==="2.0" && [...document.querySelectorAll(".mermaid")].every(n=>n.querySelector("svg"))'),'diagrams '+path);await pause(250);
}
async function verifyGuidePage(path) {
 const broken=await evaluate('[...document.querySelectorAll("svg[aria-labelledby],svg[aria-describedby]")].flatMap(n=>["aria-labelledby","aria-describedby"].flatMap(a=>(n.getAttribute(a)||"").split(/\\s+/).filter(Boolean).filter(id=>!document.getElementById(id))))');
 assert.deepEqual(broken,[],'SVG accessible references '+path);
 const markers=await evaluate('[...document.querySelectorAll("svg [marker-start],svg [marker-end],svg [marker-mid]")].flatMap(n=>["marker-start","marker-end","marker-mid"].flatMap(a=>{const m=/url\\(["\\\']?#([^"\\\')]+)["\\\']?\\)/.exec(n.getAttribute(a)||"");return m&&!document.getElementById(m[1])?[m[1]]:[];}))');
 assert.deepEqual(markers,[],'SVG arrow references '+path);
 const chinese=await evaluate('([...document.querySelectorAll("#content h2,#content h3")].find(h=>/[^\\x00-\\x7f]/.test(h.id))||{}).id');
 if(chinese) {
  await evaluate('document.documentElement.style.scrollBehavior="auto";const h=document.getElementById('+JSON.stringify(chinese)+');scrollTo(0,scrollY+h.getBoundingClientRect().top-Math.round(innerHeight*.2)+2);');
  // A short document may clamp the requested position to its end. The reading
  // contract then selects the last section, even when the requested title is higher.
  const expected = await evaluate('(()=>{const headings=[...document.querySelectorAll("#content h2,#content h3,#content h4")];if(scrollY>0&&scrollY+innerHeight>=document.documentElement.scrollHeight-2)return headings.at(-1).id;if(scrollY===0&&document.getElementById('+JSON.stringify(chinese)+').getBoundingClientRect().top>innerHeight*.2)return headings[0].id;return '+JSON.stringify(chinese)+';})()');
  try {
   await wait(()=>evaluate('!![...document.querySelectorAll("#toc a.active")].find(a=>decodeURIComponent(a.hash.slice(1))==='+JSON.stringify(expected)+')'),'Chinese TOC / page-end state '+path,3000);
  } catch(error) {
   console.error(await evaluate('({target:'+JSON.stringify(chinese)+',top:document.getElementById('+JSON.stringify(chinese)+').getBoundingClientRect().top,line:innerHeight*.2,scroll:scrollY,active:[...document.querySelectorAll("#toc a.active")].map(a=>a.hash)})'));
   throw error;
  }
 }
 if(/^\/slide_(boot_loader_for_|simple_renesas)/.test(path)) {
  assert.equal(await evaluate('[...document.querySelectorAll("#content img")].filter(i=>!i.hasAttribute("width")||!i.hasAttribute("height")).length'),0,'image intrinsic sizes '+path);
 }
}

async function verifyGuideInteractions() {
 const guide='/slide_boot_loader_for_RL78/uart-device.html';
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await navigate(guide);
 await evaluate('document.documentElement.style.scrollBehavior="auto"');
 await evaluate('document.querySelector("#sidebar-toc-btn").click();document.querySelector("#toc details summary").focus();');
 assert.equal(await evaluate('document.activeElement.tagName'),'SUMMARY','disclosure receives keyboard focus');
 await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\r',unmodifiedText:'\r'});
 await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
 assert.equal(await evaluate('document.querySelector("#toc details").open'),true,'keyboard disclosure');
 const target=await evaluate('(()=>{const a=document.querySelector("#toc details .toc-h4");a.click();return decodeURIComponent(a.hash.slice(1));})()');
 await pause(500);
 assert.equal(await evaluate('document.body.hasAttribute("html-show-sidebar-toc")'),false,'narrow TOC selection closes drawer');
 assert.equal(await evaluate('document.activeElement.id'),target,'narrow target focus');
 assert.ok(await evaluate('!!document.querySelector("#toc details.contains-active")'),'collapsed group exposes current-section state');
 const {data:narrowImage}=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,'guide-narrow.png'),Buffer.from(narrowImage,'base64'));
 for(const width of [760,761,1366]) {
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<=760});await pause(150);
  assert.equal(await evaluate('document.body.hasAttribute("html-show-sidebar-toc")'),width>760,'drawer breakpoint '+width);
 }
 await evaluate('scrollTo(0,0)');await pause(200);
 const {data:desktopImage}=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,'guide-desktop.png'),Buffer.from(desktopImage,'base64'));
 await navigate('/slide_boot_loader_for_RL78/architecture.html');
 assert.ok(await evaluate('!!document.querySelector("svg title")'),'accessible diagram fixture follows its canonical architecture owner');
 await evaluate('document.documentElement.style.scrollBehavior="auto";document.querySelector("svg title").closest(".mermaid").scrollIntoView();');
 await pause(100);
 const {data:diagramImage}=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,'guide-diagram.png'),Buffer.from(diagramImage,'base64'));
 // Preserve the published task-page destinations (baseline 7b3bf96), not the
 // former parent pages that no longer own the promised anchors.
 for(const [alias,page,anchor] of [['app-a／b-工程驗證','device-guides.html','device-metadata-vector-workshop'],['實板驗證紀錄','reports-and-recovery.html','update-validation-scope'],['接線與速度','serial-wiring.html','serial-wiring'],['app-更新操作','serial-app-update.html','serial-app-update']]) {
  await navigate('/slide_simple_renesas_isp_tool/#'+encodeURIComponent(alias));
  assert.ok((await evaluate('location.pathname')).endsWith('/'+page),'legacy destination '+alias);
  assert.ok(await evaluate('!!document.getElementById('+JSON.stringify(anchor)+')'),'legacy target '+alias);
 }
 for(const [platform,model] of [['RL78','g22'],['RH850','rh850']]) {
  for(const bus of ['uart','i2c','xmodem']) {
   const alias='upgrade-'+model+'-'+bus;
   await navigate('/slide_boot_loader_for_'+platform+'/#'+alias);
   assert.equal(await evaluate('location.pathname'),'/slide_boot_loader_for_'+platform+'/'+bus+'-device.html','published model bookmark '+alias);
   assert.equal(await evaluate('location.hash'),'#'+alias,'published bookmark retains target '+alias);
   assert.ok(await evaluate('!!document.getElementById('+JSON.stringify(alias)+')'),'public model target '+alias);
  }
 }
 await navigate('/slide_boot_loader_for_RL78/#ram_flag');
 assert.ok((await evaluate('location.pathname')).endsWith('/basic_uart_i2c/architecture.html'),'two-stage Basic destination');
 assert.ok(await evaluate('!!document.getElementById("ram_flag")'),'two-stage Basic target');
 await call('Fetch.enable',{patterns:[{urlPattern:'*mermaid*.js',requestStage:'Request'}]});
 const blocked=[];
 const intercept=({data})=>{const m=JSON.parse(data);if(m.method==='Fetch.requestPaused')blocked.push(m.params.requestId);};socket.addEventListener('message',intercept);
 await call('Network.setCacheDisabled',{cacheDisabled:true});
 await evaluate('window.__webTestReady=false;performance.clearMarks();');
 await call('Page.navigate',{url:base+guide});
 await wait(()=>evaluate('!!document.querySelector("#content h1") && performance.getEntriesByName("guide-content").length===1'),'text before delayed diagrams');
 await wait(()=>Promise.resolve(blocked.length>0),'actual delayed Mermaid request');
 assert.equal(await evaluate('window.__webTestReady'),false,'diagrams remain pending');
 for(const requestId of blocked)await call('Fetch.failRequest',{requestId,errorReason:'Failed'});
 await call('Fetch.disable');socket.removeEventListener('message',intercept);
 await wait(()=>evaluate('window.__webTestReady && !!document.querySelector(".render-warning")'),'renderer failure preserves text');
 assert.ok(await evaluate('!!document.querySelector("#toc a")'),'navigation survives renderer failure');
 await call('Page.navigate',{url:base+'/__missing.html'});
 await wait(()=>evaluate('!!document.querySelector(".render-error button")'),'missing Markdown recovery');
 assert.ok((await evaluate('document.querySelector(".render-error").textContent')).includes('404'),'HTTP error remains visible');
 console.log('PASS guide interactions: native Enter, drawer/focus and breakpoints, old/two-stage bookmarks, delayed/failed diagrams and Markdown recovery');
}
try {
 let port;await wait(async()=>{try{port=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split(/\r?\n/)[0];return !!port;}catch{return false;}},'browser startup');
 const tabs=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((r,j)=>{socket.addEventListener('open',r,{once:true});socket.addEventListener('error',j,{once:true});});
 socket.addEventListener('message',({data})=>{const m=JSON.parse(data);if(pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}});
 await call('Page.enable');await call('Runtime.enable');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:'window.__webTestReady=false;addEventListener("guide:content-ready",()=>performance.mark("guide-content"));addEventListener("guide:ready",()=>{window.__webTestReady=true;performance.mark("guide-complete");});'});
 if(uxMode&&process.env.WEB_UX_PHASE==='localized-author'){
  await buildLocalizedStatic({root,evaluate});
 }else if(mermaidPilot){
  await verifyMermaidPilot({root,call,evaluate,wait,navigate,pause,base,out,baselineCommit,sample:process.env.WEB_UX_SAMPLE,setBaseline:value=>{useBaseline=value;}});
 }else if(localizedCheck){
  await verifyLocalizedRollout({root,call,evaluate,wait,navigate,pause,base,out,baselineCommit,benchmark:localizedBenchmark,setFault:value=>{localizedFault=value;}});
 }else if(staticAuthor){
  await buildStaticReaders({root,evaluate,migrate:process.env.WEB_UX_PHASE==='static-migrate'});
  if(existsSync(join(root,'assets/guide-static-index.js')))await buildLocalizedStatic({root,evaluate});
 }else if(staticCheck){
  await verifyStaticRollout({root,call,evaluate,wait,navigate,pause,base,out,baselineCommit,benchmark:staticBenchmark});
 }else if(adcMode){
  await verifyAdcPilot({root,call,evaluate,wait,navigate,pause,base,out,baselineCommit});
 }else if(uxMode){
  await verifySiteUX({root,call,evaluate,wait,navigate,pause,base,out,baselineCommit,setBaseline:value=>{useBaseline=value;}});
 }else if(process.argv.includes('--guide-task-pages')){
  await verifyTaskPages({root,call,evaluate,wait,navigate,base,out});
 }else if(process.argv.includes('--flash-workshop')){
  await verifyFlashWorkshop({root,call,evaluate,wait,navigate,base,out});
 }else if(findability){
  await verifyFindability({root,call,evaluate,wait,navigate,base,out,baseline:process.argv.includes('--guide-findability-baseline')});
 }else if(reportReaders){
  await verifyReportReaders({root,call,evaluate,wait,navigate,base,out});
 }else if(maintenance){
  await verifyGuideMaintenance({call,evaluate,wait,navigate,base,out});
 }else if(optimization||optimizationBaseline){
  await verifyGuideOptimization({root,call,evaluate,wait,navigate,pause,base,out,baseline:optimizationBaseline});
 }else if(!calculatorsOnly) {
 for(const site of ['']) {
  const manifest=JSON.parse(await readFile(join(root,site,'web-site.json'),'utf8'));
  for(const page of manifest.pages.filter(p=>p.source)) {
    if(topicOnly && !page.source.startsWith(topicOnly+'/'))continue;
    if(interactionsOnly)continue;
    if(guidesOnly && !/^(slide_boot_loader_for_(RL78|RH850)|slide_simple_renesas_isp_tool)\//.test(page.source) && !['README.md','notices_can/index.md','notices_can_uds/roles/index.md'].includes(page.source))continue;
   if(chaptersOnly && !(/^(slide_RL78|slide_RH850)\/(?!index\.md)/.test(page.source)||page.source.startsWith('slide_boot_loader_for_RL78/basic_uart_i2c/')&&!page.source.endsWith('/index.md')))continue;
    const path='/'+page.html.replace(/index\.html$/,'');
   await call('Emulation.setDeviceMetricsOverride',{width:1366,height:900,deviceScaleFactor:1,mobile:false});
   await navigate(path);
   const state=await evaluate('({ids:[...document.querySelectorAll("#content [id]")].map(n=>n.id), title:document.title, open:document.body.hasAttribute("html-show-sidebar-toc"), width:innerWidth, scroll:document.documentElement.scrollWidth, images:document.querySelectorAll("#content img").length,lazy:document.querySelectorAll("#content img[loading=lazy]").length})');
   assert.ok(state.open,'desktop sidebar '+path);assert.ok(state.scroll<=state.width+1,'desktop overflow '+path);
   assert.ok(state.images===0||state.lazy===state.images-1,'lazy image hints '+path);
    if(guidesOnly || topicOnly)await verifyGuidePage(path);
    if(topicOnly) {
     if(topicOnly==='slide_NUC980_Chili_Linux_6_6') {
      const displayed=await evaluate('document.getElementById("content").innerText');
      assert.ok(!/\bRD\b/.test(displayed),'Neutral visible audience wording '+path);
      assert.ok(!/12\s*MiB\s*(?:Kernel\s*)?(?:分區|partition|layout)/i.test(displayed),'Only current partition instructions '+path);
      if(page.html===topicOnly+'/index.html'||page.html===topicOnly+'/product-uart.html') {
       const links=await evaluate('[...document.querySelectorAll("#content a[href]")].map(a=>a.href)');
       for(const url of ['https://github.com/released/NUC980_Linux_USB_RGB_UART_Update','https://forum.nuvoton.com/zh/mcu-nudeveloper-ecosystem/bsp-example-code/12502','https://github.com/released/M031BSP_RGBLED_SPI_PDMA_USB','https://github.com/released/simple_rgb_led_tool'])
        assert.ok(links.includes(url),'Rendered example/tool link '+path+' '+url);
       state.exampleLinks=links.filter(url=>/github\.com\/released\/|forum\.nuvoton\.com/.test(url));
      }
      if(page.html===topicOnly+'/board.html'||page.html===topicOnly+'/libusb.html') {
       if(page.html.endsWith('/libusb.html')) {
        await evaluate('document.getElementById("cross-build").scrollIntoView({block:"start"})');await pause(150);
       }
       const {data}=await call('Page.captureScreenshot',{format:'png'});
       await writeFile(join(out,page.html.endsWith('/board.html')?'topic-board.png':'topic-libusb.png'),Buffer.from(data,'base64'));
      }
     }
     const missing=await evaluate('[...document.querySelectorAll("#content a[href^=\\"#\\"]")].map(a=>decodeURIComponent(a.hash.slice(1))).filter(id=>id&&!document.getElementById(id))');
     assert.deepEqual(missing,[],'Actual local anchor targets '+path);
     const chapter=await evaluate('(()=>{const page=location.pathname.split("/").pop().replace(/\\.html$/," ").trim()||"index";const parent=window.webGuideNavigation?.[page]?.parent;const current=[...document.querySelectorAll(".guide-chapters [aria-current]")];return {parent,current:current.map(a=>({state:a.getAttribute("aria-current"),page:new URL(a.href).pathname.split("/").pop()}))};})()');
     assert.equal(chapter.current.length,1,'One current chapter '+path);
     assert.equal(chapter.current[0].state,chapter.parent?'location':'page','Current page or declared parent '+path);
     if(chapter.parent)assert.equal(chapter.current[0].page,chapter.parent+'.html','Declared task parent '+path);
     for(const index of await evaluate('[...document.querySelectorAll("#content img")].map((_,index)=>index)')) {
      await evaluate('document.querySelectorAll("#content img")['+index+'].scrollIntoView()');
      await wait(()=>evaluate('(()=>{const img=document.querySelectorAll("#content img")['+index+'];return img.complete&&img.naturalWidth>0;})()'),'image decode '+path+' '+index);
     }
     await evaluate('scrollTo(0,0)');await pause(150);
     if(topicOnly==='slide_NUC980_Chili_Linux_6_6' && page.html===topicOnly+'/product-uart.html') {
      const images=await evaluate('(async()=>{const all=[...document.querySelectorAll("#content img")];const rows=[];for(const img of all){const response=await fetch(img.currentSrc,{method:"HEAD"});rows.push({url:img.currentSrc,alt:img.alt,width:img.naturalWidth,height:img.naturalHeight,layoutWidth:img.getAttribute("width"),layoutHeight:img.getAttribute("height"),status:response.status,mime:response.headers.get("content-type")});}return rows;})()');
      assert.equal(images.length,25,'Twenty-two command logs and three MCU porting screenshots');
      const commandImages=images.filter(image=>/\/rgb-(?:command|vendor)-logs\//.test(image.url));
      const portingImages=images.filter(image=>image.url.includes('/m032-clock-porting/'));
      assert.equal(commandImages.length,22,'Ten custom and twelve vendor command logs retained');
      assert.deepEqual(portingImages.map(image=>image.url.split('/').at(-1)),['01-disable-pll.png','02-spi0-hirc.png','03-data-flash-one-page.png'],'Porting screenshot workflow order');
      for(const image of images) {
       assert.equal(image.status,200,'Image HTTP status '+image.url);
       assert.match(image.mime,image.url.endsWith('.png')?/^image\/png/:/^image\/jpeg/,'Image MIME '+image.url);
       assert.ok(image.alt && image.width>0 && image.height>0,'Image decode/alternative '+image.url);
       assert.equal(Number(image.layoutWidth),image.width,'Declared image width '+image.url);
       assert.equal(Number(image.layoutHeight),image.height,'Declared image height '+image.url);
      }
      const expected=['01-static-red','02-static-green','03-static-blue','04-static-yellow','05-static-white','06-breathing-red','07-blink-red','08-gradient-green','09-flow-rainbow','10-off','01-check','02-static-red','03-static-green','04-static-blue','05-static-yellow','06-static-white','07-breathing-red','08-breathing-red-repeat','09-strobe-red','10-wave','11-rainbow','12-off'];
      assert.deepEqual(commandImages.map(image=>image.url.split('/').at(-1).replace('.jpg','')),expected,'Command screenshot operation order');
      for(const [anchor,name] of [['rgb-static-red-log','static'],['rgb-flow-log','flow'],['vendor-static-red-log','vendor-static'],['vendor-breathing-log','vendor-breathing']]) {
       await evaluate('document.getElementById('+JSON.stringify(anchor)+').scrollIntoView({block:"start"})');
       await pause(150);
       const {data}=await call('Page.captureScreenshot',{format:'png'});
       await writeFile(join(out,'topic-product-'+name+'.png'),Buffer.from(data,'base64'));
      }
      state.commandImages=commandImages;state.portingImages=portingImages;
      const macros=await evaluate('[...document.querySelectorAll("pre code")].map(n=>n.textContent).find(t=>t.includes("DATA_FLASH_BASE"))');
      assert.ok(macros && /^#define\s+DATA_FLASH_BASE\s+0x1F800/m.test(macros),'Rendered SE Data Flash macro');
      assert.equal(macros.split('\n').filter(line=>/^#define\s+DATA_FLASH_BASE/.test(line)).length,1,'One rendered active Data Flash selection');
      for(const [anchor,name] of [['firmware-examples','resources'],['flash-partition-tutorial','partitions'],['vendor-data-flash','data-flash'],['vendor-clock-compatibility','clock'],['clock-disable-pll-shot','pll'],['clock-spi0-hirc-shot','spi'],['clock-data-flash-shot','df']]) {
       await evaluate('document.getElementById('+JSON.stringify(anchor)+').scrollIntoView({block:"start"})');await pause(150);
       const {data}=await call('Page.captureScreenshot',{format:'png'});
       await writeFile(join(out,'topic-'+name+'-desktop.png'),Buffer.from(data,'base64'));
      }
     }
     if(topicOnly==='slide_NUC980_Chili_Linux_6_6' && page.html===topicOnly+'/usb-protocol.html') {
      for(const anchor of ['custom-frame','custom-payloads','custom-example','vendor-format','vendor-stripe','vendor-mode','vendor-extensions','rgb-brightness','protocol-source-map'])
       assert.ok(await evaluate('!!document.getElementById('+JSON.stringify(anchor)+')'),'Protocol section '+anchor);
      assert.ok(await evaluate('document.querySelectorAll("#content table").length>=15'),'Detailed protocol reference tables');
      await evaluate('document.getElementById("vendor-mode").scrollIntoView({block:"start"})');await pause(150);
      const {data}=await call('Page.captureScreenshot',{format:'png'});
      await writeFile(join(out,'topic-protocol-desktop.png'),Buffer.from(data,'base64'));
     }
     if(page.html===topicOnly+'/index.html'||page.html===topicOnly+'/configuration.html') {
      const {data}=await call('Page.captureScreenshot',{format:'png'});
      await writeFile(join(out,page.html.endsWith('/index.html')?'topic-desktop.png':'topic-configuration.png'),Buffer.from(data,'base64'));
     }
    }
   for(const mapPath of manifest.routeMaps||[]) {
    const map=JSON.parse(await readFile(join(root,site,mapPath),'utf8'));
    const folder=mapPath.includes('/')?mapPath.slice(0,mapPath.lastIndexOf('/')+1):'';
    for(const [alias,t]of Object.entries(map))if(folder+t.page===page.html)assert.ok(state.ids.includes(t.anchor),'DOM legacy target '+path+'#'+alias);
   }
   await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await pause(250);
   const narrow=await evaluate('({width:innerWidth,scroll:document.documentElement.scrollWidth,open:document.body.hasAttribute("html-show-sidebar-toc")})');
   assert.ok(!narrow.open&&narrow.scroll<=narrow.width+1,'narrow layout '+path+JSON.stringify(narrow));
   if(topicOnly==='slide_NUC980_Chili_Linux_6_6' && page.html===topicOnly+'/libusb.html') {
    await evaluate('document.getElementById("cross-build").scrollIntoView({block:"start"})');await pause(150);
    const {data}=await call('Page.captureScreenshot',{format:'png'});
    await writeFile(join(out,'topic-libusb-narrow.png'),Buffer.from(data,'base64'));
   }
   if(topicOnly==='slide_NUC980_Chili_Linux_6_6' && page.html===topicOnly+'/usb-protocol.html') {
    await evaluate('document.getElementById("custom-frame").scrollIntoView({block:"start"})');await pause(150);
    const {data}=await call('Page.captureScreenshot',{format:'png'});
    await writeFile(join(out,'topic-protocol-narrow.png'),Buffer.from(data,'base64'));
   }
   if(topicOnly==='slide_NUC980_Chili_Linux_6_6' && page.html===topicOnly+'/product-uart.html') {
    for(const [anchor,name] of [['flash-partition-tutorial','partitions'],['vendor-data-flash','data-flash'],['vendor-clock-compatibility','clock'],['clock-disable-pll-shot','pll'],['clock-spi0-hirc-shot','spi'],['clock-data-flash-shot','df']]) {
     await evaluate('document.getElementById('+JSON.stringify(anchor)+').scrollIntoView({block:"start"})');await pause(150);
     const {data}=await call('Page.captureScreenshot',{format:'png'});
     await writeFile(join(out,'topic-'+name+'-narrow.png'),Buffer.from(data,'base64'));
    }
    await evaluate('document.getElementById("rgb-flow-log").scrollIntoView({block:"start"})');await pause(150);
    const {data}=await call('Page.captureScreenshot',{format:'png'});
    await writeFile(join(out,'topic-product-narrow.png'),Buffer.from(data,'base64'));
    await evaluate('document.querySelectorAll("#content .image-link")[8].click()');
    assert.equal(await evaluate('document.getElementById("image-viewer").open'),true,'Narrow original-size screenshot viewer');
    assert.ok(await evaluate('document.getElementById("image-full").src.endsWith("09-flow-rainbow.jpg")'),'Viewer selected Flow image');
    await wait(()=>evaluate('document.getElementById("image-full").complete && document.getElementById("image-full").naturalWidth>0'),'Viewer image decode');
    const {data:viewer}=await call('Page.captureScreenshot',{format:'png'});
    await writeFile(join(out,'topic-product-viewer.png'),Buffer.from(viewer,'base64'));
    await evaluate('document.getElementById("image-close").click()');
    assert.equal(await evaluate('document.getElementById("image-viewer").open'),false,'Image viewer closes');
   }
   if(topicOnly && page.html===topicOnly+'/build.html') {
    await evaluate('document.querySelector("#sidebar-toc-btn").click()');
    assert.equal(await evaluate('document.querySelector("#sidebar-toc-btn").getAttribute("aria-expanded")'),'true','Narrow drawer opens');
    const target=await evaluate('(()=>{const a=document.querySelector("#toc a");a.click();return decodeURIComponent(a.hash.slice(1));})()');
    await pause(250);
    assert.equal(await evaluate('document.body.hasAttribute("html-show-sidebar-toc")'),false,'Narrow drawer closes on navigation');
    assert.equal(await evaluate('document.activeElement.id'),target,'Narrow heading receives focus');
    const {data}=await call('Page.captureScreenshot',{format:'png'});
    await writeFile(join(out,'topic-narrow.png'),Buffer.from(data,'base64'));
   }
   if(topicOnly==='simple_renesas_isp_uart_tool') {
    for(const anchor of ['u5l4-evm-setup','step-1','step-2','step-3','step-4','step-5','boot-app-flow','porting','results-and-recovery']) {
     assert.ok(state.ids.includes(anchor),'Direct UART guide section '+anchor);
    }
    const title='Simple Renesas UART ISP Tool';
    const checkTitle=async()=>{
     assert.equal(await evaluate('document.title'),title,'Browser title');
     assert.equal(await evaluate('document.querySelector("#content h1").textContent'),title,'Guide heading');
     assert.equal(await evaluate('document.querySelector(".sidebar-brand strong").textContent'),title,'Sidebar title');
    };
    await checkTitle();
    const checkScreenshots=async()=>{
     const figures=await evaluate(`(async()=>{
      let step=null;
      const entries=[];
      for(const node of document.querySelectorAll("#content h3[id],#content img")){
       if(node.matches("h3")){step=node.id;continue;}
       node.loading="eager";
       entries.push([step,node]);
      }
      return await Promise.all(entries.map(async([section,img])=>{
       await img.decode();
       return [section,img.getAttribute("src").split("/").pop(),!!img.alt,
        img.width>0&&img.hasAttribute("width")&&img.hasAttribute("height"),
        !!img.closest("a.image-link")];
      }));
     })()`);
     assert.deepEqual(figures.map(([step,file])=>[step,file]),[
      ['step-1','direct-connection.png'],['step-2','bin-validation.png'],
      ['step-3','update-panel.png'],['step-3','app-before-enter-boot.png'],
      ['step-4','confirm-app-update.png'],['step-4','mcu-boot-update-log.png'],
      ['step-5','tool-update-complete.png'],['step-5','mcu-app-ready-log.png'],['step-5','log-reports.png']
     ],'Nine screenshots in the relevant operation steps');
     assert.ok(figures.every(([, ,alt,size,viewer])=>alt&&size&&viewer),'Decoded screenshots have dimensions, alt text and a viewer link');
    };
    await checkScreenshots();
    await evaluate('document.querySelector("#content a.image-link").click()');
    assert.equal(await evaluate('document.getElementById("image-viewer").open'),true,'Open original screenshot');
    await evaluate('document.getElementById("image-close").click()');
    const checkU5lPair=async()=>{
     const evb=await evaluate(`(()=>{
      const section=document.getElementById("u5l4-evm-setup");
      const items=[];
      for(let node=section.nextElementSibling;node&&!node.matches("h2");node=node.nextElementSibling)items.push(node.textContent);
      return items.join(" ");
     })()`);
     for(const fact of ['Y-RCAR-U5L-176PIN-PB-T1-V1','J18','J16','J37','J25/20','J25/21','J28/11','P00_2','P00_3','P00_4','P00_5']){
      assert.ok(evb.includes(fact),'U5L EVB section contains '+fact);
     }
     const content=await evaluate('document.querySelector("#content").textContent');
     assert.match(content,/\bSample_Project_R-CAR_U5L4_Basic_Boot_loader_UART\b/);
     assert.match(content,/\bSample_Project_R-CAR_U5L4_Basic_Boot_loader_UART_app\b/);
     assert.doesNotMatch(content,/Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART|Direct XMODEM/);
    };
    await checkU5lPair();
    assert.equal(await evaluate('document.querySelectorAll(".mermaid svg title").length'),2,'Both Boot/App flowcharts rendered with titles');
    assert.equal(await evaluate('/\\bCOM\\d+\\b/i.test(document.querySelector("#content").textContent)'),false,'COM examples use adapter roles');
    for(const homePath of ['/','/README.html']){
     const homeRows=await evaluate(`(async()=>{
      const html=await (await fetch(${JSON.stringify(homePath)},{cache:"no-store"})).text();
      const home=new DOMParser().parseFromString(html,"text/html");
      const row=home.querySelector('a[href="simple_renesas_isp_uart_tool/"]').closest("tr");
      return [row.previousElementSibling,row,row.nextElementSibling].map(item=>item.querySelector("td:first-child a").textContent);
     })()`);
     assert.deepEqual(homeRows,['Simple Renesas ISP Tool',title,'RH850 UART DMA 流程'],'Adjacent Tool and DMA rows in '+homePath);
    }

    await evaluate('location.hash="porting";');
    const english=new URL(await evaluate('document.querySelector(".guide-language-switch a[lang=en]").href'));
    assert.equal(english.hash,'#porting','Switching languages keeps the porting section');
    await navigate(english.pathname+english.search+english.hash);
    assert.equal(await evaluate('document.documentElement.lang'),'en','English guide loaded');
    await checkTitle();
    await checkU5lPair();
    await checkScreenshots();
    assert.equal(await evaluate('document.getElementById("porting").textContent'),'Porting to an MCU project');
    assert.equal(await evaluate('document.querySelectorAll(".mermaid svg title").length'),2,'Both English Boot/App flowcharts rendered with titles');
    assert.equal(await evaluate('/\\bCOM\\d+\\b/i.test(document.querySelector("#content").textContent)'),false,'English COM examples use adapter roles');
    assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'English guide fits the narrow viewport');
    const {data}=await call('Page.captureScreenshot',{format:'png'});
    await writeFile(join(out,'topic-narrow.png'),Buffer.from(data,'base64'));
    await call('Emulation.setDeviceMetricsOverride',{width:1366,height:900,deviceScaleFactor:1,mobile:false});
    await pause(150);
    assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'English guide fits the desktop viewport');
    await navigate('/slide_firmware_upgrade_uart_tool/?lang=en#porting');
    assert.equal(await evaluate('location.pathname+location.search+location.hash'),'/simple_renesas_isp_uart_tool/?lang=en#porting','Published bookmark resolves to the new guide');
   }
    results.push({path,...state,contentIds:state.ids,pathname:await evaluate('location.pathname'),narrow});console.log('PASS browser '+path);
  }
 }
  if(!guidesOnly && !topicOnly) {
  for(const site of ['slide_RL78','slide_RH850','slide_boot_loader_for_RL78/basic_uart_i2c']) {
  const map=JSON.parse(await readFile(join(root,site,'legacy-routes.json'),'utf8'));
  const script=await readFile(join(root,site,'legacy-routes.js'),'utf8');
  for(const [id,target]of Object.entries(map)) {
   let changed;const location={hash:'#'+encodeURIComponent(id),search:'?check=1',replace:v=>changed=v};vm.runInNewContext(script,{location,addEventListener:()=>{}});
   assert.equal(changed,target.page==='index.html'?undefined:target.page+'?check=1#'+encodeURIComponent(target.anchor));
  }
  const [id,t]=Object.entries(map).find(([,t])=>t.page!=='index.html');await navigate('/'+site+'/#'+encodeURIComponent(id));assert.ok((await evaluate('location.pathname')).endsWith('/'+t.page));
 }
 await navigate('/slide_Nuvoton_AEC_NR_operation/');
 assert.equal(await evaluate('document.querySelectorAll("audio[preload=none]").length'),6);
 assert.equal(await evaluate('document.querySelectorAll("section[lang] h1").length'),2);
 await evaluate('document.querySelector("#content .image-link").click()');
 assert.equal(await evaluate('document.getElementById("image-viewer").open'),true);await evaluate('document.getElementById("image-close").click()');
 await call('Page.navigate',{url:base+'/__error.html'});await wait(()=>evaluate('!!document.querySelector(".render-error")'),'renderer failure');assert.ok((await evaluate('document.querySelector(".render-error a").getAttribute("href")'))==='missing-chapter.md');
 await call('Page.navigate',{url:base+'/__mermaid.html'});await wait(()=>evaluate('document.querySelectorAll(".mermaid svg").length===2 && !!document.querySelector(".render-warning")'),'per-diagram recovery');
 await navigate('/slide_secure_boot_fundamentals/');await wait(()=>evaluate('document.querySelector("#crypto-lab").dataset.ready==="true"'),'guide ready WebCrypto');
 for(const path of chaptersOnly?['/slide_RL78/uart.html','/slide_RH850/build.html','/slide_boot_loader_for_RL78/basic_uart_i2c/boot-driver.html']:['/','/notices_can_uds/roles/','/slide_RL78/uart.html','/slide_Nuvoton_AEC_NR_operation/','/slide_RH850_F1KM_Memory_map/']) {
  await call('Emulation.setDeviceMetricsOverride',{width:1366,height:900,deviceScaleFactor:1,mobile:false});await navigate(path);
  const {data}=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,'view-'+(path.replace(/\W+/g,'_')||'home')+'.png'),Buffer.from(data,'base64'));
 }
 }
 if(guidesOnly) {
  if(!interactionsOnly)await writeFile(join(out,'results-guides.json'),JSON.stringify({results,interactionsComplete:false},null,2));
  await verifyGuideInteractions();
 }
 if(topicOnly)assert.ok(results.length>0,'Selected topic has reader pages');
 await writeFile(join(out,topicOnly?'results-topic.json':interactionsOnly?'results-interactions.json':guidesOnly?'results-guides.json':chaptersOnly?'results-chapters.json':'results.json'),JSON.stringify(guidesOnly?{results,interactionsComplete:true}:results,null,2));console.log(interactionsOnly?'PASS focused interactions (page corpus not rerun)':'PASS runtime behaviors and '+results.length+' reader pages at desktop/narrow widths');
 } else {
  for(const family of ['', 'rl78/', 'rh850/']) {
   const path='/option_byte_calculator/'+family;
   await call('Page.navigate',{url:base+path});
   await wait(()=>evaluate('location.pathname==='+JSON.stringify(path)+' && document.readyState==="complete" && '+(family?'document.querySelectorAll("#model-select option").length==='+ (family==='rl78/'?37:4):'document.title==="Renesas Option Byte Calculator"')),'calculator '+path);
   let models=0;
   if(family)models=await evaluate(`(()=>{const select=document.querySelector('#model-select');for(const option of select.options){select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));if(!document.querySelector('.hex-input'))throw Error('No HEX inputs: '+option.value);}return select.options.length;})()`);
   for(const width of [1366,390]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width<600});
    await pause(150);
    assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'calculator viewport '+path+' '+width);
   }
   results.push({path,models,widths:[1366,390]});console.log('PASS calculator '+path+' '+models+' models desktop/narrow');
  }
  await writeFile(join(out,'results-calculators.json'),JSON.stringify(results,null,2));
 }
} catch(error) {
 console.error(error);
 if(socket) {
  try { console.error(await evaluate('({url:location.href,body:document.body.innerText.slice(0,2000),scripts:[...document.scripts].map(s=>s.src)})'));const {data}=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,'view-failure.png'),Buffer.from(data,'base64')); } catch {}
 }
 throw error;
} finally {
 if(socket){try{await call('Browser.close');}catch{child.kill();}socket.close();}else child.kill();
 if(child.exitCode===null&&child.signalCode===null)await Promise.race([new Promise(r=>child.once('exit',r)),pause(15000)]);
 if(child.exitCode===null&&child.signalCode===null){child.kill();await new Promise(r=>child.once('exit',r));}
 server.closeAllConnections();await new Promise(r=>server.close(r));
 await pause(2000);
}
