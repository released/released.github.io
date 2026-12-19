// Paired actual-DOM and performance checks for declared single-language readers.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {verifyStaticReader} from './build_adc_static.mjs';

const norm=s=>s.replace(/\r\n/g,'\n');
const sha=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
const splitPage='slide_RL78/debug.html';
const markedTag='<script src="https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js" integrity="sha384-/TQbtLCAerC3jgaim+N78RZSDYV7ryeoBCVqTuzRrFec2akfBkHS7ACQ3PQhvMVi" crossorigin="anonymous"></script>';

// The legacy dynamic-reader error tests remain real dynamic fixtures after migration.
export function dynamicTestShell(html){
  if(/<script\b[^>]*\bdata-localized-static\b/.test(html))return html
    .replace(/<script\b[^>]*\bdata-localized-static\b[^>]*><\/script>/,markedTag)
    .replace('src="/assets/guide-static/assets/app.js"','src="/notices_can/assets/app.js"');
  if(!/<body\b[^>]*data-static-reader="true"/.test(html))return html;
  return html.replace(/\sdata-static-reader="true"/,'')
    .replace(/(<main\b[^>]*id="content"[^>]*>)[^]*?<\/main>/,'$1<p class="loading">Loading fixture</p></main>')
    .replace(/(<script\b[^>]*src="[^" ]*assets\/app\.js"[^>]*>)/,markedTag+'$1');
}

export async function createStaticFixtures(root,baseline){
  assert.match(baseline||'',/^[a-f0-9]{40}$/,'Exact prior static rollout baseline required');
  const manifest=JSON.parse(await readFile(join(root,'web-site.json'),'utf8'));
  const before=path=>execFileSync('git',['show',baseline+':'+path],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});
  const fixtures=new Map();
  for(const p of manifest.pages.filter(p=>p.staticReader)){
    assert.equal(norm(await readFile(join(root,p.source),'utf8')),norm(before(p.source)),'Unchanged source: '+p.source);
    fixtures.set('/'+p.html+'?static-test=baseline',before(p.html));
    if(p.html===splitPage){
      const html=await readFile(join(root,p.html),'utf8'),body=verifyStaticReader(html,await readFile(join(root,p.source),'utf8'));
      const end=body.indexOf('<h2 id="renesas-flash-programmer-2">');assert.ok(end>0,'Existing first debug chapter boundary');
      const first=body.slice(0,end)+'<p><a href="debug.html#renesas-flash-programmer-2">其他除錯章節</a></p>';
      assert.ok((first.match(/<img\b/g)||[]).length>0&&(first.match(/<img\b/g)||[]).length<(body.match(/<img\b/g)||[]).length);
      fixtures.set('/'+p.html+'?static-test=split',html.replace(/<!-- STATIC_READER_PINS [^]*?<!-- STATIC_READER_END -->/,()=>first));
    }
  }
  return fixtures;
}

export async function verifyStaticRollout({root,call,evaluate,wait,navigate,pause,base,out,baselineCommit,benchmark}){
  const manifest=JSON.parse(await readFile(join(root,'web-site.json'),'utf8')),pages=manifest.pages.filter(p=>p.staticReader);
  const routes=new Map();
  for(const file of manifest.routeMaps||[]){for(const target of Object.values(JSON.parse(await readFile(join(root,file),'utf8')))){
    const key=(dirname(file)+'/'+target.page).replaceAll('\\','/');const ids=routes.get(key)||[];ids.push(target.anchor);routes.set(key,ids);
  }}
  const viewport=width=>call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<=760});
  await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:false});
  await call('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.__staticState={};
    try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)__staticState.shift=(__staticState.shift||0)+e.value;}).observe({type:'layout-shift',buffered:true});}catch{}
    try{new PerformanceObserver(l=>{for(const e of l.getEntries())__staticState.lcp=e.startTime;}).observe({type:'largest-contentful-paint',buffered:true});}catch{}
    addEventListener('guide:content-ready',()=>{
      const c=document.getElementById('content'),n=s=>s.replace(/\\s+/g,' ').trim();
      const url=h=>{const u=new URL(h,location.href);if(u.origin===location.origin)u.searchParams.delete('static-test');return u.href;};
      window.__staticStructure={text:n(c.textContent), headings:[...c.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h=>[h.id,h.textContent]),ids:[...c.querySelectorAll('[id]')].map(e=>e.id),
        links:[...c.querySelectorAll('a[href]')].map(a=>[url(a.getAttribute('href')),n(a.textContent)]),images:[...c.querySelectorAll('img')].map(i=>[url(i.getAttribute('src')||''),i.alt,i.getAttribute('width'),i.getAttribute('height')]),
        literal:[...c.querySelectorAll('pre,code')].map(e=>e.textContent),controls:[...c.querySelectorAll('input,select,textarea,button')].map(e=>[e.tagName,e.id,e.getAttribute('type'),e.getAttribute('name'),e.getAttribute('value')])};
    });`});
  const structure=()=>evaluate('window.__staticStructure');
  const snapshot=()=>evaluate(`(()=>{const n=performance.getEntriesByType('navigation')[0],r=performance.getEntriesByType('resource');return {content:performance.getEntriesByName('guide-content')[0]?.startTime,complete:performance.getEntriesByName('guide-complete')[0]?.startTime,fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,lcp:__staticState.lcp,shift:__staticState.shift||0,transfer:(n?.transferSize||0)+r.reduce((s,e)=>s+e.transferSize,0),resources:r.map(e=>({path:e.name.startsWith(location.origin)?new URL(e.name).pathname:e.name,start:e.startTime,end:e.responseEnd,transfer:e.transferSize,encoded:e.encodedBodySize})),headings:document.querySelectorAll('#content h1,#content h2,#content h3,#content h4').length,images:document.querySelectorAll('#content img').length,diagrams:document.querySelectorAll('.mermaid').length,svg:document.querySelectorAll('.mermaid svg').length,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),sidebar:document.body.hasAttribute('html-show-sidebar-toc'),skip:!!document.querySelector('.skip-link'),invalidRefs:[...document.querySelectorAll('.mermaid svg[aria-labelledby],.mermaid svg[aria-describedby]')].flatMap(e=>['aria-labelledby','aria-describedby'].flatMap(a=>(e.getAttribute(a)||'').split(/\\s+/).filter(id=>id&&!document.getElementById(id))))}})()`);
  const shot=async name=>writeFile(join(out,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));
  function staticResources(state,path){assert.ok(!state.resources.some(r=>/marked@|\.md(?:$|\?)/.test(r.path)),'Static page requested a parser/source: '+path);}
  function compare(expected,actual,path){
    assert.ok(expected&&actual,'Missing DOM snapshot: '+path);
    for(const key of Object.keys(expected))assert.equal(sha(actual[key]),sha(expected[key]),`Actual DOM ${key} differs: ${path}`);
  }
  if(benchmark){
    await viewport(1366);
    await call('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:200000,uploadThroughput:100000});
    const selected=process.env.WEB_UX_SAMPLE==='home'?['index.html']:['index.html',splitPage,'slide_NUC980_Chili_Linux_6_6/product-uart.html','slide_RH850_UART_DMA/index.html'];
    const measurements=[];
    for(let round=0;round<3;round++)for(const page of selected){
      const variants=page===splitPage?['baseline','static','split']:['baseline','static'];
      const order=variants.slice(round%variants.length).concat(variants.slice(0,round%variants.length));
      for(const variant of order){
        await call('Page.navigate',{url:'about:blank'});await call('Network.clearBrowserCache');
        for(const cold of [true,false]){
          await navigate('/'+page+(variant==='static'?'':'?static-test='+variant));const data=await snapshot();
          assert.ok(Number.isFinite(data.content)&&data.headings&&data.svg===data.diagrams,'Actual content benchmark '+page);
          if(variant!=='baseline')staticResources(data,page);
          measurements.push({round,page,variant,cold,...data});
          if(cold)await call('Page.navigate',{url:'about:blank'});
        }
      }
      await writeFile(join(out,'static-performance.json'),JSON.stringify({baselineCommit,network:{downloadBps:200000,latencyMs:100,gzip:true,cache:'max-age=600 ETag'},measurements},null,2));
      console.log('PASS static benchmark round '+(round+1)+' '+page);
    }
    await call('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
    return;
  }
  const records=[];
  const checked=process.env.WEB_UX_SAMPLE==='home'?pages.filter(p=>p.html==='index.html'):pages;
  for(const p of checked){
    const path='/'+p.html;
    await viewport(1366);await navigate(path+'?static-test=baseline');const expected=await structure();
    const baselineState=await snapshot(),widths=[];
    for(const width of [1366,390]){
      await viewport(width);await navigate(path);const state=await snapshot(),actual=await structure();
      compare(expected,actual,path+' '+width);
      assert.ok(state.skip&&state.sidebar===(width===1366)&&state.overflow<=1,'Responsive reader '+path+' '+width);
      assert.equal(state.diagrams,state.svg,'Diagram rendering '+path);assert.deepEqual(state.invalidRefs,[],'Diagram ARIA IDs '+path);
      staticResources(state,path);
      for(const id of routes.get(p.html)||[])assert.ok(actual.ids.includes(id),'Mapped anchor '+p.html+'#'+id);
      widths.push({width,headings:state.headings,images:state.images,diagrams:state.diagrams,overflow:state.overflow,structureHash:sha(actual)});
    }
    records.push({path,baselineImages:baselineState.images,baselineDiagrams:baselineState.diagrams,widths});
    await writeFile(join(out,'static-corpus.json'),JSON.stringify(records,null,2));
    if(records.length%5===0)console.log('PASS static DOM parity '+records.length+'/'+checked.length+' '+path);
  }
  console.log('PASS '+records.length+' baseline comparisons and '+records.length*2+' actual static desktop/mobile observations');
  // Home search, legacy alias, real route jumps and native reading when JS is missing.
  await viewport(390);await navigate('/');
  assert.ok(await evaluate('document.querySelectorAll("form.site-search").length===1&&!document.getElementById("site-search-query").disabled'),'Hydrated search form is usable without duplication');
  await evaluate('document.getElementById("site-search-query").value="RL78 UART";document.getElementById("site-search-query").dispatchEvent(new Event("input",{bubbles:true}))');
  await wait(()=>evaluate('document.querySelectorAll(".site-search-results a").length>0'),'static home search');await shot('static-home-mobile');
  if(process.env.WEB_UX_SAMPLE==='home'){
    await call('Page.navigate',{url:'about:blank'});await call('Network.clearBrowserCache');await call('Network.setBlockedURLs',{urls:['*/assets/site-search.json']});
    try{await navigate('/');await evaluate('document.getElementById("site-search-query").value="RL78";document.getElementById("site-search-query").dispatchEvent(new Event("input",{bubbles:true}))');await wait(()=>evaluate('document.querySelector(".site-search-status").textContent.includes("無法載入")'),'home lazy index failure');}finally{await call('Network.setBlockedURLs',{urls:[]});}
    await evaluate('document.getElementById("site-search-query").dispatchEvent(new Event("input",{bubbles:true}))');await wait(()=>evaluate('document.querySelectorAll(".site-search-results a").length>0'),'home explicit retry');
  }
  await navigate('/README.html#renesas-平台專題');assert.ok(await evaluate('!!document.getElementById("renesas-平台專題")&&!!document.getElementById("renesas")'));
  await navigate('/slide_RL78/index.html#article_adc');assert.ok(await evaluate('location.pathname.endsWith("/adc.html")&&!!document.getElementById("article_adc")'));
  await navigate('/slide_RH850/index.html#article_adc');assert.ok(await evaluate('location.pathname.endsWith("/adc.html")&&!!document.getElementById("article_adc")'));
  await viewport(1366);await navigate('/slide_secure_boot_fundamentals/');
  await wait(()=>evaluate('document.querySelector("#crypto-lab")?.dataset.ready==="true"'),'existing secure boot lab');
  assert.equal(await evaluate('document.querySelector("#crypto-lab").dataset.result'),'pass');
  await evaluate('document.querySelector("#crypto-lab input[value=tampered]").click()');
  await wait(()=>evaluate('document.querySelector("#crypto-lab").dataset.result==="fail"'),'lab tampered state');
  await navigate('/slide_RL78/debug.html');await shot('static-debug');
  await call('Page.navigate',{url:'about:blank'});await call('Network.clearBrowserCache');await call('Network.setBlockedURLs',{urls:['*marked@12.0.2*','*/README.md','*/assets/app.js*']});
  try{await call('Page.navigate',{url:base+'/'});await wait(()=>evaluate('document.readyState==="complete"&&!!document.querySelector("#content h1")&&!window.webGuideRuntime'),'home native content without JS');assert.ok(await evaluate('document.querySelectorAll("#content a[href]").length>20&&document.getElementById("site-search-query").disabled'));}finally{await call('Network.setBlockedURLs',{urls:[]});}
  await call('Page.navigate',{url:'about:blank'});await navigate('/slide_Nuvoton_AEC_NR_operation/');
  await evaluate('document.querySelector("#content img[src*=evb_1]").scrollIntoView({block:"center"})');
  await wait(()=>evaluate('(()=>{const i=document.querySelector("#content img[src*=evb_1]");return i.complete&&i.naturalWidth>0&&i.currentSrc.includes("/assets/previews/")})()'),'static preview');
  await evaluate('document.querySelector("#content img[src*=evb_1]").closest("a").click()');assert.ok(await evaluate('document.querySelector("#image-viewer").open'));await evaluate('document.querySelector("#image-close").click()');
  await call('Page.navigate',{url:'about:blank'});await call('Network.clearBrowserCache');await call('Network.setBlockedURLs',{urls:['*/assets/previews/*.webp']});
  try{await navigate('/slide_Nuvoton_AEC_NR_operation/');await evaluate('document.querySelector("#content img[src*=evb_1]").scrollIntoView({block:"center"})');await wait(()=>evaluate('(()=>{const i=document.querySelector("#content img[src*=evb_1]");return i.complete&&i.naturalWidth>0&&i.currentSrc.endsWith("/img/evb_1.jpg")})()'),'static preview fallback');}finally{await call('Network.setBlockedURLs',{urls:[]});}
  if(process.env.WEB_UX_SAMPLE==='home'){
    await call('Page.navigate',{url:base+'/__error.html'});await wait(()=>evaluate('!!document.querySelector(".render-error")&&!document.body.hasAttribute("data-static-reader")'),'Dynamic renderer failure fixture');
    await call('Page.navigate',{url:base+'/__missing.html'});await wait(()=>evaluate('document.querySelector(".render-error")?.textContent.includes("404")'),'Dynamic missing Markdown fixture');
    await call('Page.navigate',{url:base+'/__mermaid.html'});await wait(()=>evaluate('window.__webTestReady&&!!document.querySelector(".render-warning")&&!!document.querySelector(".mermaid svg")'),'Dynamic diagram failure fixture');
  }
  console.log('PASS static home search, legacy routes, existing interactive lab, absent-runtime reading and preview recovery');
}
