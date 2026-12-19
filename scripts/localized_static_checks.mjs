// Native Chromium coverage of bilingual HTML-body projection and source binding.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {catalogPath,readStaticCatalog,verifyLocalizedStaticPage} from './localized_static_projection.mjs';
const sha=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
const norm=s=>s.replace(/\r\n/g,'\n');
export async function createLocalizedFixtures(root,base){
  assert.match(base||'',/^[a-f0-9]{40}$/,'Exact bilingual dynamic baseline required');
  const catalogue=await readStaticCatalog(root),manifest=JSON.parse(await readFile(join(root,'web-site.json'),'utf8'));
  const fixtures=new Map();
  for(const p of manifest.pages.filter(p=>catalogue.pages[p.source])){
    const old=path=>execFileSync('git',['show',base+':'+path],{cwd:root,encoding:'utf8',maxBuffer:8000000});
    for(const locale of ['zh-Hant','en']){const source=catalogue.pages[p.source].languages[locale].source;assert.equal(norm(await readFile(join(root,source),'utf8')),norm(old(source)),'Preserve original source: '+source);}
    fixtures.set('/'+p.html,old(p.html));
  }
  return fixtures;
}
export function localizedFaultResponse(path,bytes,fault){
  if(fault==='skew'&&path==='/'+catalogPath){
    const text=bytes.toString('utf8'),catalogue=JSON.parse(text.slice('window.webGuideStaticCatalog='.length).trim().replace(/;$/,''));
    catalogue.pages['slide_boot_loader_for_RL78/index.md'].languages.en.source_sha256='0'.repeat(64);
    return Buffer.from('window.webGuideStaticCatalog='+JSON.stringify(catalogue)+';\n');
  }
  if(fault==='tamper'&&path==='/assets/guide-static/slide_boot_loader_for_RL78/index.en.html')return Buffer.concat([bytes,Buffer.from('<p>Unvalidated fixture body</p>')]);
  return bytes;
}

export async function verifyLocalizedRollout({root,call,evaluate,wait,navigate,pause,base,out,baselineCommit,benchmark,setFault}){
  const catalog=await readStaticCatalog(root),manifest=JSON.parse(await readFile(join(root,'web-site.json'),'utf8'));
  const pages=manifest.pages.filter(p=>catalog.pages[p.source]);assert.equal(pages.length,Object.keys(catalog.pages).length);
  const representatives=['slide_boot_loader_for_RL78/index.html','slide_boot_loader_for_RH850/index.html','slide_boot_loader_for_RA6/index.html','slide_simple_renesas_isp_tool/index.html','slide_boot_loader_for_RL78/basic_uart_i2c/index.html'];
  const sample=manifest.pages.find(p=>p.html===representatives[0]);const shell=await readFile(join(root,sample.html),'utf8');
  await verifyLocalizedStaticPage(root,sample,shell,catalog);
  for(const [label,mutate] of [['source',c=>c.pages[sample.source].languages.en.source_sha256='0'.repeat(64)],['body',c=>c.pages[sample.source].languages.en.body_sha256='0'.repeat(64)],['layout',c=>c.pages[sample.source].layout_sha256='0'.repeat(64)],['scope',c=>delete c.pages[sample.source]]]){
    const copy=structuredClone(catalog);mutate(copy);await assert.rejects(()=>verifyLocalizedStaticPage(root,sample,shell,copy));console.log('PASS offline localized '+label+' rejection');
  }
  const viewport=width=>call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<=760});
  await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:false});
  await call('Page.addScriptToEvaluateOnNewDocument',{source:`window.__locState={shift:0};
    try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)__locState.shift+=e.value;}).observe({type:'layout-shift',buffered:true});}catch{}
    try{new PerformanceObserver(l=>{for(const e of l.getEntries())__locState.lcp=e.startTime;}).observe({type:'largest-contentful-paint',buffered:true});}catch{}
    addEventListener('guide:content-ready',()=>{const c=document.getElementById('content'),n=s=>s.replace(/\\s+/g,' ').trim(),url=h=>{const u=new URL(h,location.href);if(u.origin===location.origin)u.searchParams.delete('locale-test');return u.href;};
      window.__locStructure={text:n(c.textContent),headings:[...c.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h=>[h.id,h.textContent]),ids:[...c.querySelectorAll('[id]')].map(e=>e.id),links:[...c.querySelectorAll('a[href]')].map(a=>[url(a.getAttribute('href')),n(a.textContent)]),images:[...c.querySelectorAll('img')].map(i=>[url(i.getAttribute('src')||''),i.alt,i.getAttribute('width'),i.getAttribute('height')]),literal:[...c.querySelectorAll('pre,code')].map(e=>e.textContent)};});`});
  const path=(page,lang,old=false)=>'/'+page+'?lang='+lang+(old?'&locale-test=baseline':'');
  const structure=()=>evaluate('window.__locStructure');
  const snapshot=()=>evaluate(`(()=>{const n=performance.getEntriesByType('navigation')[0],r=performance.getEntriesByType('resource');return {content:performance.getEntriesByName('guide-content')[0]?.startTime,complete:performance.getEntriesByName('guide-complete')[0]?.startTime,fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,lcp:__locState.lcp,shift:__locState.shift,transfer:(n?.transferSize||0)+r.reduce((s,e)=>s+e.transferSize,0),resources:r.map(e=>({path:e.name.startsWith(location.origin)?new URL(e.name).pathname:e.name,start:e.startTime,end:e.responseEnd,transfer:e.transferSize})),lang:document.documentElement.lang,headings:document.querySelectorAll('#content h1,#content h2,#content h3,#content h4').length,images:document.querySelectorAll('#content img').length,diagrams:document.querySelectorAll('.mermaid').length,svg:document.querySelectorAll('.mermaid svg').length,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),sidebar:document.body.hasAttribute('html-show-sidebar-toc'),invalidRefs:[...document.querySelectorAll('.mermaid svg[aria-labelledby],.mermaid svg[aria-describedby]')].flatMap(e=>['aria-labelledby','aria-describedby'].flatMap(a=>(e.getAttribute(a)||'').split(/\\s+/).filter(id=>id&&!document.getElementById(id))))}})()`);
  const shot=async name=>writeFile(join(out,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));
  function compare(expected,actual,name){assert.ok(expected&&actual,'Actual DOM '+name);for(const key of Object.keys(expected))assert.equal(sha(actual[key]),sha(expected[key]),'Localized '+key+' differs: '+name);}
  function resources(state,page,lang){
    const expected='/'+catalog.pages[page.source].languages[lang].body;
    assert.equal(state.lang,lang,'Selected language '+page.html);
    assert.deepEqual(state.resources.filter(r=>r.path.startsWith('/assets/guide-static/')&&r.path.endsWith('.html')).map(r=>r.path),[expected],'Only selected pre-rendered body: '+page.html);
    assert.ok(!state.resources.some(r=>/marked@|\.md$/.test(r.path)),'No runtime Markdown or Marked: '+page.html);
    assert.equal(state.svg,state.diagrams,'Actual diagrams: '+page.html);assert.deepEqual(state.invalidRefs,[]);
  }
  await viewport(1366);
  if(benchmark){
    const chosen=['slide_boot_loader_for_RL78/index.html','slide_boot_loader_for_RA6/architecture.html','slide_simple_renesas_isp_tool/operation.html'];
    const observations=[];
    await call('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:200000,uploadThroughput:100000});
    for(let round=0;round<3;round++)for(const html of chosen)for(const lang of ['zh-Hant','en']){
      const page=pages.find(p=>p.html===html);assert.ok(page,html);
      for(const old of round%2?[false,true]:[true,false]){
        await call('Page.navigate',{url:'about:blank'});await call('Network.clearBrowserCache');
        for(const cold of [true,false]){
          await navigate(path(html,lang,old));const state=await snapshot();assert.ok(Number.isFinite(state.content)&&state.headings&&state.svg===state.diagrams);
          if(!old)resources(state,page,lang);
          observations.push({round,html,lang,old,cold,...state});if(cold)await call('Page.navigate',{url:'about:blank'});
        }
      }
      await writeFile(join(out,'localized-performance.json'),JSON.stringify({baselineCommit,network:{downloadBps:200000,latencyMs:100,gzip:true,cache:'max-age=600 ETag'},observations},null,2));
      console.log('PASS bilingual timings '+(round+1)+' '+html+' '+lang);
    }
    await call('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});return;
  }
  const records=[];
  for(const page of pages)for(const lang of ['zh-Hant','en']){
    const name=page.html+' '+lang;
    await viewport(1366);await evaluate('window.__locStructure=null');await call('Page.navigate',{url:base+path(page.html,lang,true)});
    await wait(()=>evaluate('!!window.__locStructure && !!document.querySelector("#content h1") && location.search.includes("locale-test=baseline")'),'Dynamic source DOM '+name);
    const expected=await structure();
    await navigate(path(page.html,lang));const actual=await structure(),state=await snapshot();
    compare(expected,actual,name);resources(state,page,lang);assert.ok(state.sidebar&&state.overflow<=1,'Desktop reader '+name);
    await viewport(390);await pause(100);const narrow=await snapshot();assert.ok(!narrow.sidebar&&narrow.overflow<=1,'Narrow reader '+name);
    records.push({page:page.html,lang,headings:state.headings,images:state.images,diagrams:state.diagrams,aligned:sha(actual),desktop:state.overflow,narrow:narrow.overflow});
    if(records.length%10===0){await writeFile(join(out,'localized-corpus.json'),JSON.stringify(records,null,2));console.log('PASS localized DOM '+records.length+'/'+pages.length*2+' '+name);}
  }
  await writeFile(join(out,'localized-corpus.json'),JSON.stringify(records,null,2));
  // Fresh narrow loads and real language links retain both the original route and anchor.
  for(const html of representatives){
    const p=pages.find(p=>p.html===html);assert.ok(p);
    await viewport(390);await navigate(path(html,'zh-Hant'));resources(await snapshot(),p,'zh-Hant');
    const id=await evaluate('document.querySelector("#content h2[id]")?.id || document.querySelector("#content h1[id]").id');
    await evaluate('location.hash='+JSON.stringify(id));await pause(150);
    await evaluate('document.querySelector(\'.guide-language-switch a[lang="en"]\').click()');
    await wait(()=>evaluate(`window.__webTestReady&&document.documentElement.lang==='en'&&location.pathname===${JSON.stringify('/'+html)}&&!!document.getElementById(${JSON.stringify(id)})`),'English switch and stable anchor '+html);
    assert.equal(await evaluate('decodeURIComponent(location.hash.slice(1))'),id);
    resources(await snapshot(),p,'en');assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
    if(html===representatives[0])await shot('localized-en-mobile');
    await evaluate('document.querySelector(\'.guide-language-switch a[lang="zh-Hant"]\').click()');await wait(()=>evaluate('window.__webTestReady&&document.documentElement.lang==="zh-Hant"'),'Return locale '+html);
  }
  await viewport(1366);await navigate('/slide_simple_renesas_isp_tool/index.html?lang=en&mcu=f24&bus=i2c&task=wiring');
  assert.ok(await evaluate('document.querySelectorAll(".guide-finder-results li").length>0'),'Existing guide finder query and filters');await shot('localized-en-desktop');
  const failurePath=path(representatives[0],'en');
  for(const fault of ['skew','tamper','missing-catalogue','missing-language','missing-body']){
    await call('Page.navigate',{url:'about:blank'});await call('Network.clearBrowserCache');setFault(fault);
    if(fault.startsWith('missing-'))await call('Network.setBlockedURLs',{urls:[fault==='missing-catalogue'?'*/assets/guide-static-index.js':fault==='missing-language'?'*/assets/guide-language.js':'*/assets/guide-static/*.html*']});
    try{
      await call('Page.navigate',{url:base+failurePath});await wait(()=>evaluate('!!document.querySelector(".render-error button")'),'Localized failure '+fault);
      const state=await evaluate('({headings:document.querySelectorAll("#content h1").length,lang:document.documentElement.lang,source:document.querySelector(".render-error a")?.href,requests:performance.getEntriesByType("resource").filter(r=>new URL(r.name).pathname.startsWith("/assets/guide-static/")&&new URL(r.name).pathname.endsWith(".html")).length})');
      assert.equal(state.headings,0);assert.equal(state.lang,'en');assert.equal(new URL(state.source).pathname,'/'+catalog.pages[sample.source].languages.en.source);
      if(['skew','missing-catalogue','missing-language'].includes(fault))assert.equal(state.requests,0,'Reject before body fetch: '+fault);
      if(fault==='tamper')assert.equal(state.requests,1,'Actual tampered body received');
    }finally{setFault('');await call('Network.setBlockedURLs',{urls:[]});}
    await navigate(failurePath);assert.ok(await evaluate('!!document.querySelector("#content h1")&&!document.querySelector(".render-error")'),'Explicit reload recovery');
    console.log('PASS localized failure and recovery: '+fault);
  }
  console.log('PASS '+records.length+' real bilingual DOM comparisons, desktop/narrow, language/anchor/finder and fail-closed recovery');
}
