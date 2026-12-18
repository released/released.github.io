// Focused ADC experiment; all split variants exist only in the owned loopback server.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {prepareGuideShell} from './guide_page_metadata.mjs';
import {verifyStaticReader} from './build_adc_static.mjs';

const route='/slide_RH850/adc.html';
const pathFor=variant=>route+(variant==='static'?'':'?adc-test='+variant);
const ids=['article_adc','smart-config-–-adc-sampling','smart-config-–-adc'];
const groups=['split-config','split-sampling','split-examples'];
const labels=['ADC 設定','ADC Sampling','ADC 範例程式'];
const imgCounts=[6,2,8];
const imageCount=body=>(body.match(/<img\b/g)||[]).length;

export async function createAdcFixtures(root,baselineCommit){
  assert.match(baselineCommit||'',/^[a-f0-9]{40}$/,'Use an exact accepted ADC baseline');
  const original=name=>execFileSync('git',['show',baselineCommit+':slide_RH850/'+name],{cwd:root,encoding:'utf8'}).replace(/\r\n/g,'\n');
  const sourcePath=join(root,'slide_RH850/adc.md');
  const source=(await readFile(sourcePath,'utf8')).replace(/\r\n/g,'\n');
  assert.equal(source,original('adc.md'),'Actual ADC source preserved for the comparison');
  const candidate=await readFile(join(root,'slide_RH850/adc.html'),'utf8');
  const body=verifyStaticReader(candidate,source);
  assert.equal(imageCount(body),16);
  const offsets=ids.map(id=>body.indexOf(`<h2 id="${id}">`));
  assert.ok(offsets[0]>0&&offsets[0]<offsets[1]&&offsets[1]<offsets[2]);
  const intro=body.slice(0,offsets[0]);
  const sections=offsets.map((start,i)=>body.slice(start,offsets[i+1]??body.length));
  const fixtures=new Map([['dynamic',original('adc.html')],['dynamic-preview',await prepareGuideShell(original('adc.html'),sourcePath,root)]]);
  assert.deepEqual(sections.map(imageCount),imgCounts);
  for(let i=0;i<groups.length;i++){
    const nav='<nav aria-label="ADC 章節" class="adc-split-nav">'+groups.map((group,j)=>`<a href="${pathFor(group)}"${j===i?' aria-current="page"':''}>${labels[j]}</a>`).join(' · ')+'</nav>\n';
    const content=intro+nav+sections[i];
    const html=candidate.replace(/<!-- STATIC_READER_PINS [^]*?<!-- STATIC_READER_END -->/,()=>content);
    fixtures.set(groups[i],html);
  }
  return fixtures;
}

// Mirror the observed Pages cache policy and compression only for this experiment.
// Responses are from an owned loopback server; the real external Marked CDN is unchanged.
export function serveAdcResponse(req,res,type,bytes){
  const body=Buffer.isBuffer(bytes)?bytes:Buffer.from(bytes);
  const textual=/^(?:text\/|application\/(?:javascript|json))/.test(type);
  const gzip=textual&&/\bgzip\b/.test(req.headers['accept-encoding']||'');
  const payload=gzip?gzipSync(body):body;
  const etag='"'+createHash('sha256').update(payload).digest('hex')+'"';
  const headers={'Content-Type':type+(textual?'; charset=utf-8':''),'Cache-Control':'max-age=600',ETag:etag,Vary:'Accept-Encoding'};
  if(req.headers['if-none-match']===etag){res.writeHead(304,headers).end();return;}
  res.writeHead(200,{...headers,...(gzip?{'Content-Encoding':'gzip'}:{}),'Content-Length':payload.length}).end(payload);
}

export async function verifyAdcPilot({root,call,evaluate,wait,navigate,pause,base,out,baselineCommit}){
  const candidate=await readFile(join(root,'slide_RH850/adc.html'),'utf8');
  const source=await readFile(join(root,'slide_RH850/adc.md'),'utf8');
  assert.ok(verifyStaticReader(candidate,source).includes('R_Config_ADCA0_ScanGroup1_Start()'));
  assert.throws(()=>verifyStaticReader(candidate,source+'\nchanged'),/Stale static reader source/);
  assert.throws(()=>verifyStaticReader(candidate.replace('R_Config_ADCA0_ScanGroup1_Start()','invalid()'),source),/Static reader body differs/);
  assert.throws(()=>verifyStaticReader(candidate.replace('960],','959],'),source),/Stale static reader image hints/);
  assert.throws(()=>verifyStaticReader(candidate.replace('data-static-reader="true"',''),source),/Missing static reader/);
  assert.throws(()=>verifyStaticReader(candidate.replace('<body ','<body data-language-page="true" '),source),/Localized readers retain/);
  assert.throws(()=>verifyStaticReader(candidate.replace('</body>','<script src="https://example.invalid/marked@12.0.2"></script></body>'),source),/must not require Marked/);
  console.log('PASS static source, body, image binding and no-runtime-renderer counterchecks');

  await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:false});
  await call('Page.addScriptToEvaluateOnNewDocument',{source:`window.__adc={shift:0,lcp:null,firstImage:null,domText:null};
    try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)__adc.shift+=e.value;}).observe({type:'layout-shift',buffered:true});}catch{}
    try{new PerformanceObserver(l=>{for(const e of l.getEntries())__adc.lcp=e.startTime;}).observe({type:'largest-contentful-paint',buffered:true});}catch{}
    new MutationObserver(()=>{if(__adc.domText===null&&document.querySelector('#content h1'))__adc.domText=performance.now();}).observe(document,{childList:true,subtree:true});
    const adcImageTimer=setInterval(()=>{const i=document.querySelector('#content img');if(i&&i.complete&&i.naturalWidth>0){__adc.firstImage=performance.now();clearInterval(adcImageTimer);}},20);`});
  const viewport=width=>call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<=760});
  const capture=async name=>writeFile(join(out,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));
  const snapshot=()=>evaluate(`(()=>{const n=performance.getEntriesByType('navigation')[0];return {content:performance.getEntriesByName('guide-content')[0]?.startTime,ready:performance.getEntriesByName('guide-complete')[0]?.startTime,domText:__adc.domText,firstImage:__adc.firstImage,fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,lcp:__adc.lcp,shift:__adc.shift,nav:n&&{responseStart:n.responseStart,responseEnd:n.responseEnd,transferSize:n.transferSize,encodedBodySize:n.encodedBodySize},resources:performance.getEntriesByType('resource').map(e=>({path:e.name.startsWith(location.origin)?new URL(e.name).pathname:e.name,start:e.startTime,responseStart:e.responseStart,end:e.responseEnd,transferSize:e.transferSize,encodedBodySize:e.encodedBodySize,decodedBodySize:e.decodedBodySize,initiator:e.initiatorType})),images:document.querySelectorAll('#content img').length,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth)}})()`);
  const structure=()=>evaluate(`(()=>({text:document.getElementById('content').innerText.replace(/\\s+/g,' ').trim(),headings:[...document.querySelectorAll('#content h1,#content h2,#content h3,#content h4')].map(h=>[h.id,h.textContent]),images:[...document.querySelectorAll('#content img')].map(i=>[i.getAttribute('src'),i.alt,i.width,i.height]),links:[...document.querySelectorAll('#content a[href]')].filter(a=>!a.hasAttribute('data-unused')).map(a=>a.getAttribute('href')).map(h=>new URL(h,location.href).href),code:[...document.querySelectorAll('#content pre')].map(p=>p.innerText)}))()`);
  async function firstPicture(){
    await wait(()=>evaluate('(()=>{const i=document.querySelector("#content img");return !!i&&i.complete&&i.naturalWidth>0})()'),'first ADC picture');
    await wait(()=>evaluate('__adc.firstImage!==null'),'first image timing');
  }
  await viewport(1366);
  const measurements=[];
  const variants=['dynamic','dynamic-preview','static','split-config'];
  await call('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:200000,uploadThroughput:100000});
  for(let round=0;round<3;round++){
    // Rotate order to limit warm connection/order bias, clearing HTTP cache per pair.
    const order=variants.slice(round).concat(variants.slice(0,round));
    for(const variant of order){
      await call('Page.navigate',{url:'about:blank'});await call('Network.clearBrowserCache');
      for(const cold of [true,false]){
        await navigate(pathFor(variant));await firstPicture();
        const data=await snapshot();
        assert.equal(data.images,variant==='split-config'?6:16);assert.equal(data.overflow,0);
        assert.ok(Number.isFinite(data.content)&&Number.isFinite(data.firstImage));
        assert.equal(data.resources.some(r=>/marked@/.test(r.path)),variant.startsWith('dynamic'),'Marked request only for dynamic reader');
        assert.equal(data.resources.some(r=>r.path.endsWith('/adc.md')),variant.startsWith('dynamic'),'Markdown request only for dynamic reader');
        measurements.push({round,variant,cold,...data});
        if(cold)await call('Page.navigate',{url:'about:blank'});
      }
      console.log('PASS paired ADC round '+(round+1)+': '+variant);
    }
  }
  await call('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  await writeFile(join(out,'adc-performance.json'),JSON.stringify({baselineCommit,viewport:1366,network:{latencyMs:100,downloadBps:200000,cache:'max-age=600; gzip text; ETag conditional; actual CDN'},measurements},null,2));

  // Independent structure comparison against the actual browser-rendered baseline.
  await navigate(pathFor('dynamic'));const original=await structure();
  await navigate(route);const published=await structure();
  assert.deepEqual(published,original,'Original content, anchors, image/links and code preserved');
  assert.deepEqual(published.headings.map(h=>h[0]),['adc',...ids]);
  assert.equal(published.images.length,16);
  await capture('adc-desktop');
  for(let i=0;i<groups.length;i++){
    await navigate(pathFor(groups[i]));
    const section=await structure();
    assert.equal(section.images.length,imgCounts[i]);assert.ok(section.headings.some(h=>h[0]===ids[i]));
    if(i===groups.length-1)assert.deepEqual(section.code,original.code);
    if(i<groups.length-1){
      await evaluate(`document.querySelector('.adc-split-nav a[href="${pathFor(groups[i+1])}"]').click()`);
      await wait(()=>evaluate(`location.search==="?adc-test=${groups[i+1]}"&&!!document.getElementById(${JSON.stringify(ids[i+1])})&&window.__webTestReady`),'split navigation');
    }
  }
  console.log('PASS full ADC source parity and three split prototype sections');

  await viewport(390);await navigate(route+'#'+encodeURIComponent(ids[1]));
  assert.ok(await evaluate(`Math.abs(document.getElementById(${JSON.stringify(ids[1])}).getBoundingClientRect().top)<120`),'Direct legacy bookmark reaches sampling');
  assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
  await capture('adc-mobile');
  await viewport(1366);await navigate(route);
  const preview='img/slide_extend_RH850142_2.png';
  await evaluate(`document.querySelector('img[src="${preview}"]').scrollIntoView({block:'center'})`);
  await wait(()=>evaluate(`(()=>{const i=document.querySelector('img[src="${preview}"]');return i.complete&&i.naturalWidth>0&&i.currentSrc.includes('/assets/previews/')})()`),'static preview decoded');
  await capture('adc-preview');
  await evaluate(`document.querySelector('img[src="${preview}"]').closest('a').click()`);
  await wait(()=>evaluate(`document.getElementById('image-viewer').open&&document.getElementById('image-full').src.endsWith('${preview}')&&document.getElementById('image-full').naturalWidth===1419`),'original image in viewer');
  await evaluate('document.getElementById("image-close").click()');

  // Runtime unavailable: native document, links and anchors are still present.
  await call('Page.navigate',{url:'about:blank'});await call('Network.clearBrowserCache');await call('Network.setBlockedURLs',{urls:['*marked@12.0.2*','*/adc.md','*/notices_can/assets/app.js']});
  await call('Page.navigate',{url:base+route+'#article_adc'});
  await wait(()=>evaluate('document.readyState==="complete"&&!!document.getElementById("article_adc")&&!window.webGuideRuntime'),'static reader without renderer or app');
  assert.equal(await evaluate('document.querySelectorAll("#content img").length'),16);
  assert.ok(await evaluate('document.querySelector("#content img").closest("a").href.endsWith("slide_extend_RH850139.png")'));
  await call('Network.setBlockedURLs',{urls:['*/assets/previews/*.webp','*marked@12.0.2*','*/adc.md']});
  await call('Page.navigate',{url:'about:blank'});await call('Network.clearBrowserCache');await navigate(route);
  await evaluate(`document.querySelector('img[src="${preview}"]').scrollIntoView({block:'center'})`);
  await wait(()=>evaluate(`(()=>{const i=document.querySelector('img[src="${preview}"]');return i.complete&&i.naturalWidth===1419&&!i.hasAttribute('srcset')})()`),'blocked static preview falls back to original');
  await call('Network.setBlockedURLs',{urls:[]});
  console.log('PASS original image viewer, narrow layout/bookmark, renderer/CDN unavailable and preview recovery');
}
