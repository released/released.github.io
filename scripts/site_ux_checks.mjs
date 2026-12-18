// Shared reader, resource and initial-layout acceptance in the existing owned Chromium runner.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';

export async function verifySiteUX({root,call,evaluate,wait,navigate,pause,base,out,baselineCommit,setBaseline}) {
  const manifest=JSON.parse(await readFile(join(root,'web-site.json'),'utf8'));
  const records=[],measurements=[];
  const readerPages=manifest.pages.filter(p=>p.source);
  const phase=process.env.WEB_UX_PHASE||'all';
  if(phase==='benchmark')assert.ok(baselineCommit,'Benchmark requires exact baseline commit');
  const viewport=async width=>call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<=760});
  const shot=async name=>writeFile(join(out,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));
  await call('Network.enable');
  await call('Page.addScriptToEvaluateOnNewDocument',{source:`window.__ux={shift:0,shifts:[],calculator:null};
    try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput){__ux.shift+=e.value;__ux.shifts.push({value:e.value,time:e.startTime});}}).observe({type:'layout-shift',buffered:true});}catch{}
    new MutationObserver(()=>{if(__ux.calculator===null&&document.querySelector('#model-select option')&&document.querySelector('#word-summary .summary-card'))__ux.calculator=performance.now();}).observe(document,{childList:true,subtree:true});`});
  const stats=()=>evaluate(`(()=>({url:location.href,content:performance.getEntriesByName('guide-content')[0]?.startTime,ready:performance.getEntriesByName('guide-complete')[0]?.startTime,calculator:__ux.calculator,shift:__ux.shift,shifts:__ux.shifts,mermaid:performance.getEntriesByType('resource').filter(e=>e.name.includes('mermaid@')).length,diagrams:document.querySelectorAll('.mermaid svg').length,overflow:document.documentElement.scrollWidth-innerWidth}))()`);
  async function calculator(path,count){
    await call('Page.navigate',{url:base+path});
    await wait(()=>evaluate(`location.pathname===${JSON.stringify(path)}&&document.querySelectorAll('#model-select option').length===${count}&&!!document.querySelector('#word-summary .summary-card')`),'calculator '+path);
    await pause(250);
  }
  if (baselineCommit && ['all','benchmark'].includes(phase)) {
    // Baseline and candidate are served from the same loopback host; only reviewed
    // files vary. The real CDN dependency and controlled network remain identical.
    await viewport(1366);
    await call('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:200000,uploadThroughput:100000});
    for(let round=0;round<3;round++)for(const baseline of [true,false]) {
      setBaseline(baseline);
      const samples=process.env.WEB_UX_SAMPLE==='image'?[['/slide_RH850/adc.html',0]]:[['/',0],['/slide_RH850/adc.html',0],['/option_byte_calculator/rl78/',37],['/option_byte_calculator/rh850/',4]];
      for(const [path,models] of samples) {
        await call('Page.navigate',{url:'about:blank'});await call('Network.clearBrowserCache');
        for(const cold of [true,false]) {
          if(models)await calculator(path,models);else await navigate(path);
          const observed=await stats();measurements.push({round,baseline,cold,path,...observed});
          if(!baseline&&!models&&path.includes('/adc.'))assert.equal(observed.mermaid,0,'No diagram means no Mermaid transfer');
          if(!baseline&&path==='/')assert.equal(observed.diagrams,1,'Ready includes actual diagram');
          if(cold)await call('Page.navigate',{url:'about:blank'});
        }
      }
    }
    setBaseline(false);
    await call('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
    await writeFile(join(out,'ux-performance.json'),JSON.stringify({baselineCommit,measurements},null,2));
    console.log('PASS paired baseline/candidate conditions: '+measurements.length+' observations');
  }
  if(phase==='benchmark')return;
  // Every maintained reader shares the changed runtime. Check both widths and
  // actual SVG completion, skip link and local screenshot dimensions.
  for(const page of phase==='journeys'?[]:readerPages) {
    const path='/'+page.html.replace(/index\.html$/,'');
    const widths=[];
    for(const width of [1366,390]) {
      await viewport(width);await navigate(path);
      const state=await evaluate(`(()=>({headings:document.querySelectorAll('#content h1,h2,h3').length,skip:!!document.querySelector('.skip-link[href="#content"]'),tabindex:document.getElementById('content').tabIndex,sidebar:document.body.hasAttribute('html-show-sidebar-toc'),overflow:document.documentElement.scrollWidth-innerWidth,mermaid:performance.getEntriesByType('resource').filter(e=>e.name.includes('mermaid@')).length,diagrams:document.querySelectorAll('.mermaid').length,svg:document.querySelectorAll('.mermaid svg').length,missing:[...document.querySelectorAll('#content img')].filter(i=>new URL(i.src).origin===location.origin&&/\\.(?:jpe?g|png)$/i.test(new URL(i.src).pathname)&&(!i.hasAttribute('width')||!i.hasAttribute('height'))).map(i=>i.getAttribute('src')),images:document.querySelectorAll('#content img').length,invalidRefs:[...document.querySelectorAll('.mermaid svg[aria-labelledby],.mermaid svg[aria-describedby]')].flatMap(n=>['aria-labelledby','aria-describedby'].flatMap(a=>(n.getAttribute(a)||'').split(/\\s+/).filter(Boolean).filter(id=>!document.getElementById(id))))}))()`);
      assert.ok(state.headings&&state.skip&&state.tabindex===-1,'Keyboard content entry '+path);
      assert.equal(state.sidebar,width===1366,'Responsive initial sidebar '+path);
      assert.ok(state.overflow<=1,'Whole viewport overflow '+path+' '+width);
      if(!state.diagrams)assert.equal(state.mermaid,0,'Unexpected Mermaid load '+path);
      assert.equal(state.diagrams,state.svg,'All diagrams rendered '+path);
      assert.deepEqual(state.invalidRefs,[],'SVG accessible references '+path);
      assert.deepEqual(state.missing,[],'Missing local image dimensions '+path);
      widths.push({width,...state});
    }
    records.push({path,widths});
    if(records.length%10===0) { await writeFile(join(out,'ux-pages.json'),JSON.stringify(records,null,2));console.log('PASS reader '+records.length+'/'+readerPages.length+' '+path); }
  }
  await writeFile(join(out,'ux-pages.json'),JSON.stringify(records,null,2));
  if(phase==='corpus'){console.log('PASS '+records.length+' readers at both widths');return;}
  await viewport(390);await navigate('/');
  const search=`document.getElementById('site-search-query')`;
  await evaluate(`${search}.value='RL78 UART';${search}.dispatchEvent(new Event('input',{bubbles:true}))`);
  await wait(()=>evaluate('document.querySelectorAll(".site-search-results a").length>0'),'site search results');
  const result=await evaluate('[...document.querySelectorAll(".site-search-results a")].map(a=>a.getAttribute("href"))');
  assert.ok(result.some(url=>/slide_(?:RL78|boot_loader_for_RL78)\//.test(url)),'Cross-topic RL78 UART result');
  await evaluate(`${search}.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));${search}.value='zz-no-such-topic';${search}.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}))`);
  assert.equal(await evaluate('document.querySelectorAll(".site-search-results a").length'),result.length,'IME candidate does not search');
  await evaluate(`${search}.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true}))`);
  await wait(()=>evaluate('document.querySelector(".site-search-status").textContent.includes("沒有符合")'),'empty search');
  await evaluate(`${search}.value='';${search}.dispatchEvent(new Event('input',{bubbles:true}))`);
  assert.equal(await evaluate('document.querySelectorAll(".site-search-results a").length'),0,'Clear search');
  await evaluate(`${search}.value='RL78';${search}.dispatchEvent(new Event('input',{bubbles:true}))`);
  await wait(()=>evaluate('!document.querySelector(".site-search-more").hidden'),'Broad search offers additional results');
  const firstCount=await evaluate('document.querySelectorAll(".site-search-results a").length');
  await evaluate('document.querySelector(".site-search-more").click()');
  assert.ok(await evaluate('document.querySelectorAll(".site-search-results a").length')>firstCount,'More results remain reachable');
  await evaluate(`${search}.value='';${search}.dispatchEvent(new Event('input',{bubbles:true}))`);
  assert.ok(await evaluate('document.querySelector(".home-topic-table").scrollWidth<=document.querySelector(".home-topic-table").clientWidth+1'),'Mobile home topic rows fit');
  await shot('home-mobile');
  await evaluate('document.querySelector(".skip-link").focus()');
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\r',unmodifiedText:'\r'});
  await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
  assert.equal(await evaluate('document.activeElement.id'),'content');
  await call('Network.setBlockedURLs',{urls:['*assets/site-search.json']});
  try {
    await call('Network.clearBrowserCache');
    await navigate('/');
    await evaluate(`${search}.value='RL78';${search}.dispatchEvent(new Event('input',{bubbles:true}))`);
    await wait(()=>evaluate('document.querySelector(".site-search-status").textContent.includes("無法載入")'),'Search index failure remains explicit');
    assert.ok(await evaluate('document.querySelector(".home-topic-table a")'),'Home navigation survives index failure');
  } finally { await call('Network.setBlockedURLs',{urls:[]}); }
  await evaluate(`${search}.dispatchEvent(new Event('input',{bubbles:true}))`);
  await wait(()=>evaluate('document.querySelectorAll(".site-search-results a").length>0'),'Search index explicit retry');
  await navigate('/slide_RH850_F1KM_Memory_map/');
  const width=await evaluate(`(()=>{const t=[...document.querySelectorAll('#content table')].find(t=>t.scrollWidth>t.clientWidth+2);t.scrollLeft=t.scrollWidth;return {scroll:t.scrollLeft,focus:t.tabIndex,hint:!t.previousElementSibling.hidden}})()`);
  assert.ok(width.scroll>0&&width.focus===0&&width.hint,'Scrollable memory table is discoverable');
  await evaluate('document.querySelector(".diagram-zoom").click()');
  assert.ok(await evaluate('document.querySelector(".diagram-expanded").scrollWidth>document.querySelector(".diagram-expanded").clientWidth'),'Diagram zoom preserves horizontal scroll');
  await evaluate('document.querySelector(".diagram-zoom").scrollIntoView({block:"start"})');await pause(200);await shot('diagram-mobile');
  await evaluate('document.querySelector(".diagram-zoom").click()');
  assert.equal(await evaluate('document.querySelector(".diagram-zoom").getAttribute("aria-pressed")'),'false');
  await navigate('/slide_Nuvoton_AEC_NR_operation/');
  await evaluate('document.querySelector("#content img[src*=evb_1]").scrollIntoView({block:"center"})');
  await wait(()=>evaluate('(()=>{const i=document.querySelector("#content img[src*=evb_1]");return i.complete&&i.naturalWidth>0&&i.currentSrc.includes("/assets/previews/")})()'),'Preview decode');
  await evaluate('document.querySelector("#content img[src*=evb_1]").closest("a").click()');
  assert.ok(await evaluate('document.querySelector("#image-viewer").open&&document.querySelector("#image-original").href.endsWith("/img/evb_1.jpg")'),'Original image remains available');
  await evaluate('document.querySelector("#image-close").click()');
  await call('Network.setBlockedURLs',{urls:['*assets/previews/*.webp']});
  try {
    await call('Network.clearBrowserCache');await navigate('/slide_Nuvoton_AEC_NR_operation/');
    await evaluate('document.querySelector("#content img[src*=evb_1]").scrollIntoView({block:"center"})');
    await wait(()=>evaluate('(()=>{const i=document.querySelector("#content img[src*=evb_1]");return i.complete&&i.naturalWidth>0&&i.currentSrc.endsWith("/img/evb_1.jpg")})()'),'Preview failure falls back to original');
  } finally { await call('Network.setBlockedURLs',{urls:[]}); }
  await call('Network.setBlockedURLs',{urls:['*marked@12.0.2*']});
  try {
    await call('Network.clearBrowserCache');await call('Page.navigate',{url:base+'/'});
    if(manifest.pages.find(p=>p.html==='index.html')?.staticReader)await wait(()=>evaluate('!!window.__webTestReady&&!!document.querySelector("#content h1")&&!document.querySelector(".render-error")'),'Static home remains readable without Marked');
    else await wait(()=>evaluate('!!document.querySelector(".render-error .static-reader-link")'),'Marked fallback link');
    await navigate('/README.html#renesas-平台專題');
    assert.ok(await evaluate('document.querySelector("#content h1")&&document.getElementById("renesas-平台專題")&&document.getElementById("renesas")'),'Static reader preserves legacy and canonical IDs without Marked');
  } finally { await call('Network.setBlockedURLs',{urls:[]}); }
  await call('Network.setBlockedURLs',{urls:['*mermaid@11.4.1*']});
  try {
    await call('Network.clearBrowserCache');await call('Page.navigate',{url:base+'/'});
    await wait(()=>evaluate('!!window.__webTestReady&&!!document.querySelector(".render-warning")&&!!document.querySelector("#content h1")'),'Mermaid failure keeps rendered text');
  } finally { await call('Network.setBlockedURLs',{urls:[]}); }
  for(const [family,count] of [['rl78',37],['rh850',4]]) {
    const path='/option_byte_calculator/'+family+'/';
    for(const width of [1366,390]) {
      await viewport(width);await calculator(path,count);
      const state=await evaluate(`(()=>{const select=document.querySelector('#model-select');const models=[];for(const opt of select.options){select.value=opt.value;select.dispatchEvent(new Event('change',{bubbles:true}));if(!document.querySelector('.hex-input'))throw Error('Missing model inputs');models.push(opt.value);}document.querySelector('#reset-defaults').click();return {models,state:document.body.dataset.calculatorState,disabled:select.disabled,overflow:document.documentElement.scrollWidth-innerWidth};})()`);
      assert.equal(state.models.length,count);assert.equal(state.state,'ready');assert.equal(state.disabled,false);assert.ok(state.overflow<=1);
    }
    await call('Network.setBlockedURLs',{urls:['*'+family+'-profiles.json']});
    try {
      await call('Page.navigate',{url:base+path});await wait(()=>evaluate('document.body.dataset.calculatorState==="error"&&document.querySelector("#model-select").disabled'),'Calculator profile failure');
    } finally { await call('Network.setBlockedURLs',{urls:[]}); }
    await calculator(path,count);
  }
  console.log('PASS '+records.length+' corpus readers; search/IME, table/diagram zoom, previews/original/fallback, renderer errors and both calculator families (41 profiles)');
}
