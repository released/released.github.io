// Same-source baseline/candidate and runtime-loss checks in the owned browser.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {readStaticCatalog} from './localized_static_projection.mjs';
import {mermaidPilotSources,verifyMermaidTemplates} from './mermaid_static_projection.mjs';

export async function pilotBaselineFiles(root,commit){
  assert.match(commit||'',/^[a-f0-9]{40}$/,'Exact localized baseline required');
  const read=path=>execFileSync('git',['show',commit+':'+path],{cwd:root,maxBuffer:8*1024*1024});
  const files=new Map();
  const paths=['assets/guide-static-index.js','assets/guide-static/assets/app.js'];
  const catalogue=await readStaticCatalog(root);
  for(const source of mermaidPilotSources){
    const page=source.replace(/\.md$/,'.html');paths.push(page);
    for(const item of Object.values(catalogue.pages[source].languages)){
      paths.push(item.body);
      const current=(await readFile(join(root,item.source),'utf8')).replace(/\r\n/g,'\n');
      assert.equal(current,read(item.source).toString('utf8').replace(/\r\n/g,'\n'),'Same canonical source '+item.source);
    }
  }
  for(const path of paths)files.set('/'+path,read(path));
  return files;
}

export async function verifyMermaidPilot({root,call,evaluate,wait,navigate,pause,base,out,baselineCommit,sample,setBaseline}){
  const catalogue=await readStaticCatalog(root);
  const manifest=JSON.parse(await readFile(join(root,'web-site.json'),'utf8'));
  for(const source of mermaidPilotSources)for(const item of Object.values(catalogue.pages[source].languages)){
    const body=await readFile(join(root,item.body),'utf8');verifyMermaidTemplates(body,true);
    assert.throws(()=>verifyMermaidTemplates(body.replace(/<template data-guide-mermaid="true">[^]*?<\/template>/,''),true),/Incomplete static diagram projection/);
    assert.throws(()=>verifyMermaidTemplates(body,false),/outside declared scope/);
  }
  const viewport=width=>call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<=760});
  // Cold observations still require an acknowledged empty browser cache. The
  // owned profile's disk-cache operation has a separate bounded deadline.
  const clearCache=()=>call('Network.clearBrowserCache',{},60000);
  await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:false});
  await call('Page.addScriptToEvaluateOnNewDocument',{source:`addEventListener('guide:content-ready',()=>{
    const c=document.getElementById('content'),n=s=>s.replace(/\\s+/g,' ').trim();
    window.__pilotBody={text:n(c.textContent),headings:[...c.querySelectorAll('h1,h2,h3,h4')].map(x=>[x.id,x.textContent]),links:[...c.querySelectorAll('a[href]')].map(x=>[x.getAttribute('href'),n(x.textContent)]),literal:[...c.querySelectorAll('pre,code')].map(x=>x.textContent)};
  });`});
  const snapshot=()=>evaluate(`(()=>{const n=s=>s.replace(/\\s+/g,' ').trim(),r=performance.getEntriesByType('resource'),svgs=[...document.querySelectorAll('#content .mermaid svg')];return {
    content:performance.getEntriesByName('guide-content')[0]?.startTime,ready:performance.getEntriesByName('guide-complete')[0]?.startTime,
    transfer:(performance.getEntriesByType('navigation')[0]?.transferSize||0)+r.reduce((s,x)=>s+x.transferSize,0),mermaid:r.filter(x=>x.name.includes('mermaid@')).map(x=>({transfer:x.transferSize,end:x.responseEnd})),body:window.__pilotBody,
    diagrams:svgs.map(svg=>({labels:[...svg.querySelectorAll('text,foreignObject')].map(x=>n(x.textContent)).filter(Boolean).sort(),title:svg.querySelector('title')?.textContent||'',description:svg.querySelector('desc')?.textContent||'',role:svg.getAttribute('role'),w:svg.viewBox.baseVal.width,h:svg.viewBox.baseVal.height})),
    invalid:svgs.flatMap(svg=>[...svg.querySelectorAll('[marker-start],[marker-end],[marker-mid]')].flatMap(x=>['marker-start','marker-end','marker-mid'].map(a=>/url\\(["']?#([^"')]+)["']?\\)/.exec(x.getAttribute(a)||'')?.[1]).filter(id=>id&&!document.getElementById(id))).concat(['aria-labelledby','aria-describedby'].flatMap(a=>(svg.getAttribute(a)||'').split(/\\s+/).filter(id=>id&&!document.getElementById(id))))),
    zoom:document.querySelectorAll('#content .diagram-zoom').length,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),pictures:[...document.querySelectorAll('#content img')].map(i=>[i.getAttribute('src'),i.complete,i.naturalWidth])
  };})()`);
  const sameDiagram=(a,b)=>{assert.deepEqual(b.body,a.body,'Visible text, source code, links and anchors');assert.deepEqual(b.diagrams.map(({w,h,...shape})=>shape),a.diagrams.map(({w,h,...shape})=>shape),'Diagram labels and accessible semantics');};
  const observations=[],controls=new Map();
  await viewport(1366);
  if(sample==='pilot-recovery'){
    // Correctness is independently runnable without a disk-cache benchmark.
    await call('Network.setCacheDisabled',{cacheDisabled:true});setBaseline(true);
    try{for(const source of mermaidPilotSources)for(const lang of ['zh-Hant','en']){
      const html=source.replace(/\.md$/,'.html');await navigate('/'+html+'?lang='+lang);
      const state=await snapshot();assert.equal(state.diagrams.length,2);assert.deepEqual(state.invalid,[]);controls.set(html+' '+lang,state);
    }}finally{setBaseline(false);}
  }else{
    await call('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:200000,uploadThroughput:100000});
    try{
    // A resumed final round retains earlier complete paired observations as
    // separate evidence, without claiming the interrupted run was successful.
    for(const round of sample==='pilot-final'?[2]:[0,1,2])for(const source of mermaidPilotSources)for(const lang of ['zh-Hant','en']){
      const html=source.replace(/\.md$/,'.html'),url='/'+html+'?lang='+lang,key=html+' '+lang;
      const paired={};
      for(const old of round%2?[false,true]:[true,false]){
        setBaseline(old);await call('Page.navigate',{url:'about:blank'});await clearCache();
        for(const cold of [true,false]){
          await navigate(url);const state=await snapshot();
          assert.ok(Number.isFinite(state.content)&&Number.isFinite(state.ready)&&state.diagrams.length===2&&state.zoom===2);
          assert.ok(state.diagrams.every(x=>x.w>0&&x.h>0&&x.labels.length>0));assert.deepEqual(state.invalid,[]);assert.ok(state.overflow<=1);
          if(!old)assert.deepEqual(state.mermaid,[],'No live renderer on pilot');
          else assert.equal(state.mermaid.length,1,'Baseline renderer');
          if(cold)paired[old?'old':'candidate']=state;
          observations.push({round,html,lang,old,cold,content:state.content,ready:state.ready,transfer:state.transfer,mermaid:state.mermaid,pictures:state.pictures});
          if(cold)await call('Page.navigate',{url:'about:blank'});
        }
      }
      sameDiagram(paired.old,paired.candidate);controls.set(key,paired.old);
      console.log('PASS pilot timings '+(round+1)+' '+key);
      await writeFile(join(out,'mermaid-pilot-performance.json'),JSON.stringify({baselineCommit,network:{downloadBps:200000,latencyMs:100,gzip:true,cache:'max-age=600 ETag'},observations},null,2));
    }
    }finally{setBaseline(false);await call('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});}
    if(sample==='pilot-final'){console.log('PASS resumed pilot performance round');return;}
  }
  // Both pilots remain usable on narrow screens even with the CDN unavailable.
  await call('Network.setBlockedURLs',{urls:['*cdn.jsdelivr.net/npm/mermaid@*']});
  try{
    for(const source of mermaidPilotSources)for(const lang of ['zh-Hant','en']){
      const html=source.replace(/\.md$/,'.html');await viewport(390);await navigate('/'+html+'?lang='+lang);
      const state=await snapshot();sameDiagram(controls.get(html+' '+lang),state);assert.deepEqual(state.invalid,[]);assert.ok(state.overflow<=1);
      const zoom=await evaluate(`(()=>{const b=document.querySelector('.diagram-zoom');b.scrollIntoView({block:'start'});b.click();const expanded=b.getAttribute('aria-pressed')==='true'&&b.nextElementSibling.classList.contains('diagram-expanded');b.click();return expanded&&b.getAttribute('aria-pressed')==='false';})()`);assert.ok(zoom,'Diagram zoom');
      await pause(200);const name=source.includes('RA6')?'ra6':'isp';
      const {data}=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,'pilot-'+name+'-'+lang+'.png'),Buffer.from(data,'base64'));
    }
  }finally{await call('Network.setBlockedURLs',{urls:[]});}
  await viewport(1366);await navigate('/slide_boot_loader_for_RL78/architecture.html?lang=zh-Hant');
  const live=await snapshot();assert.ok(live.diagrams.length>0&&live.mermaid.length===1&&live.zoom===live.diagrams.length);assert.deepEqual(live.invalid,[]);
  await navigate('/slide_boot_loader_for_RL78/index.html?lang=zh-Hant');
  const noDiagram=await snapshot();assert.equal(noDiagram.diagrams.length,0);assert.deepEqual(noDiagram.mermaid,[]);
  console.log('PASS existing live diagram and diagram-free controls');
  // Exercise main runtime failure, the actual native original links and reload
  // action in every guide family, including a nested chapter in both locales.
  const representatives=['slide_boot_loader_for_RL78/index.html','slide_boot_loader_for_RH850/index.html','slide_boot_loader_for_RA6/index.html','slide_simple_renesas_isp_tool/index.html','slide_boot_loader_for_RL78/basic_uart_i2c/index.html'];
  const failures=[];
  // These are fault/recovery checks, not cache measurements. Bypass cached
  // resources so each blocked request actually reaches the fault boundary.
  await call('Network.setCacheDisabled',{cacheDisabled:true});
  for(const html of representatives)for(const lang of ['zh-Hant','en']){
    await viewport(390);const page=manifest.pages.find(x=>x.html===html);
    await navigate('/'+html+'?lang='+lang);const anchor=await evaluate('document.querySelector("#content h1").id');
    const url='/'+html+'?lang='+lang+'&task=examples#'+encodeURIComponent(anchor);
    await call('Page.navigate',{url:'about:blank'});
    await call('Network.setBlockedURLs',{urls:['*/assets/guide-static/assets/app.js']});
    try{
      await call('Page.navigate',{url:base+url});
      await wait(()=>evaluate('document.querySelector("[data-guide-loading]")?.textContent.includes("unavailable")'),'Missing primary runtime');
      const state=await evaluate(`({links:[...document.querySelectorAll('.loading a[lang]')].map(a=>[a.lang,new URL(a.href).pathname]),retry:!!document.querySelector('[data-guide-reload]'),body:!!document.querySelector('#content h1'),overflow:document.documentElement.scrollWidth>innerWidth+1})`);
      assert.deepEqual(state.links,[['zh-Hant','/'+catalogue.pages[page.source].languages['zh-Hant'].source],['en','/'+catalogue.pages[page.source].languages.en.source]]);assert.ok(state.retry&&!state.body&&!state.overflow);
    }finally{await call('Network.setBlockedURLs',{urls:[]});}
    await evaluate('document.querySelector("[data-guide-reload]").click()');
    await wait(()=>evaluate('window.__webTestReady&&!!document.querySelector("#content h1")&&!document.querySelector(".loading,.render-error")'),'Primary runtime retry');
    assert.equal(await evaluate('location.pathname+location.search+location.hash'),url);
    failures.push({html,lang,recovery:'PASS'});console.log('PASS missing primary runtime/reload '+html+' '+lang);
  }
  for(const [label,blocked] of [['locale','*/assets/guide-language.js'],['catalogue','*/assets/guide-static-index.js'],['body','*/assets/guide-static/slide_boot_loader_for_RL78/index.en.html*']]){
    await call('Page.navigate',{url:'about:blank'});await call('Network.setBlockedURLs',{urls:[blocked]});
    try{
      await call('Page.navigate',{url:base+'/slide_boot_loader_for_RL78/index.html?lang=en'});
      await wait(()=>evaluate('!!document.querySelector(".render-error button")'),'Localized error '+label);
      assert.equal(await evaluate('new URL(document.querySelector(".render-error a").href).pathname'),'/slide_boot_loader_for_RL78/index.en.md');
      assert.ok(await evaluate('!document.querySelector("#content h1")'));
    }finally{await call('Network.setBlockedURLs',{urls:[]});}
    await evaluate('document.querySelector(".render-error button").click()');await wait(()=>evaluate('window.__webTestReady&&!!document.querySelector("#content h1")'),'Localized error recovery '+label);
    failures.push({component:label,recovery:'PASS'});console.log('PASS missing '+label+' English source and retry');
  }
  await call('Network.setCacheDisabled',{cacheDisabled:false});
  await writeFile(join(out,'mermaid-pilot-recovery.json'),JSON.stringify(failures,null,2));
  console.log('PASS static Mermaid pilot and original-source recovery');
}
