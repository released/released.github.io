// The canonical language catalogue remains Tool-owned. This independent website
// projection binds each authored language source to one pre-rendered HTML body.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {join,dirname,relative} from 'node:path';
import {loadMarked} from './build_adc_static.mjs';
import {projectBody} from './static_reader_rollout.mjs';
import {prepareGuideShell} from './guide_page_metadata.mjs';
import {mermaidPilotSources,mermaidSpec,authorMermaidTemplates,verifyMermaidTemplates} from './mermaid_static_projection.mjs';

export const catalogPath='assets/guide-static-index.js';
export const runtimePath='assets/guide-static/assets/app.js';
const prefix='window.webGuideStaticCatalog=';
const norm=s=>s.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
const sha=s=>createHash('sha256').update(norm(s)).digest('hex');
const sourceHash=s=>sha(norm(s).replace(/<!-- GUIDE_LANGUAGE_LINKS_BEGIN -->[^]*?<!-- GUIDE_LANGUAGE_LINKS_END -->\s*/g,''));
const metadata=(html,name)=>JSON.parse(new RegExp('<script id="guide-image-'+name+'" type="application/json">([^]*?)</script>').exec(html)?.[1]||'{}');
const layoutHash=html=>sha(JSON.stringify([metadata(html,'sizes'),metadata(html,'previews')]));
const localeSites=new Map();
const bodyPath=(source,lang)=>'assets/guide-static/'+source.replace(/\.md$/,'')+'.'+lang+'.html';
const inside=(text,preamble)=>{const at=text.indexOf(preamble);assert.ok(at>=0,'Missing generated catalogue');return JSON.parse(text.slice(at+preamble.length).trim().replace(/;$/,''));};
export async function readStaticCatalog(root){return inside(await readFile(join(root,catalogPath),'utf8'),prefix);}
export async function verifyLocalizedInventory(root,catalog){
  const expected=new Set([runtimePath]);
  for(const p of Object.values(catalog.pages))for(const lang of ['zh-Hant','en'])expected.add(p.languages[lang].body);
  const actual=[];
  async function walk(folder){for(const entry of await readdir(folder,{withFileTypes:true})){const path=join(folder,entry.name);assert.ok(!entry.isSymbolicLink(),'Unexpected link in localized projection '+path);if(entry.isDirectory())await walk(path);else if(entry.isFile())actual.push(relative(root,path).replaceAll('\\','/'));else throw Error('Unexpected localized projection input '+path);}}
  await walk(join(root,'assets/guide-static'));
  assert.deepEqual(actual.sort(),[...expected].sort(),'Localized projection inventory differs; review extra or missing authored files');
}
async function locales(root,site){
  const key=root+'|'+site;
  if(!localeSites.has(key))localeSites.set(key,inside(await readFile(join(root,site,'guide-languages.js'),'utf8'),'window.webGuideLocales='));
  return localeSites.get(key);
}
export function localizedShell(html){
  html=norm(html);
  assert.ok(/<body\b[^>]*\bdata-language-page="[^"]+"/.test(html),'Localized reader shell required');
  // Initial content remains usable even if the main runtime never executes.
  // The canonical Tool-owned noscript block remains unchanged.
  const key=/<body\b[^>]*\bdata-language-page="([A-Za-z0-9_./-]+\.md)"/.exec(html)?.[1];
  assert.ok(key,'Missing local source key');
  // Keep this shell identical across the Tool's cloned chapter templates. The
  // independent bootstrap derives the links from its canonical per-page key.
  const loading='<p class="loading"><span data-guide-loading>正在載入知識庫… / Loading knowledge base…</span><br><span data-guide-originals></span> <a href="" data-guide-reload>重新載入／Reload</a></p>';
  assert.ok(/<p class="loading">[^]*?<\/p>/.test(html),'Localized initial content required');
  html=html.replace(/<p class="loading">[^]*?<\/p>/,loading);
  const tag='  <script data-localized-static src="/'+catalogPath+'"></script>';
  const existing=/<script\b[^>]*\bdata-localized-static\b[^>]*><\/script>/;
  const marked=/[\t ]*<script\b[^>]*src="https:\/\/cdn\.jsdelivr\.net\/npm\/marked@[^>]+><\/script>/;
  if(existing.test(html))html=html.replace(marked,'');
  else {assert.ok(marked.test(html),'Expected the existing pinned renderer or static catalogue');html=html.replace(marked,tag);}
  const bootstrap='<script data-guide-source-links>\n  (()=>{const target=document.querySelector("[data-guide-originals]");const key=document.body.getAttribute("data-language-page").split("/").pop();target.append("直接閱讀原稿／Read the source: ");[[key,"zh-Hant","繁體中文"],[key.replace(/\\.md$/,".en.md"),"en","English"]].forEach((item,index)=>{if(index)target.append(" | ");const a=document.createElement("a");a.href=item[0];a.lang=item[1];a.textContent=item[2];target.append(a);});target.append(" · ");document.querySelector("[data-guide-reload]").addEventListener("click",event=>{event.preventDefault();location.reload();});})();\n  </script>';
  html=html.replace(/\n[\t ]*<script data-guide-source-links>[^]*?<\/script>/g,'');
  html=html.replace(tag,'  '+bootstrap+'\n'+tag);
  html=html.replace(/<script src="(?:\/notices_can\/assets\/app\.js|\/assets\/guide-static\/assets\/app\.js)"><\/script>/,'<script src="/'+runtimePath+'"></script>');
  const runtimeTag='<script src="/'+runtimePath+'"></script>';
  // Runs independently after the blocking runtime tag, including its load error.
  // Native source/reload links were already prepared by the independent bootstrap.
  const recovery='<script data-guide-recovery>\n  (()=>{const pending=document.querySelector("[data-guide-loading]");if(pending&&window.webGuideRuntime!=="2.0")pending.textContent="知識庫載入失敗／Knowledge base unavailable";})();\n  </script>';
  html=html.replace(/\n[\t ]*<script data-guide-recovery>[^]*?<\/script>/g,'');
  html=html.replace(runtimeTag,runtimeTag+'\n  '+recovery);
  assert.ok(html.includes('src="/'+runtimePath+'"')&&html.includes('src="/'+catalogPath+'"')&&!/<script\b[^>]*src="[^" ]*marked@/.test(html),'Static locale shell contract');
  return html;
}
function validateBody(body){
  assert.ok(/<h1\b[^>]*\bid="[^"]+"/.test(body),'Static localized body has a stable title');
  assert.ok(!/<(?:script|base)\b|<meta\b[^>]*\bhttp-equiv=/i.test(body),'Active markup requires separate review');
}
export async function verifyLocalizedStaticPage(root,page,html,catalog,assetInputs){
  const source=page.source,site=source.split('/')[0],key=source.slice(site.length+1);
  const entry=catalog.pages[source],binding=(await locales(root,site)).pages[key];
  assert.ok(entry&&binding,'Missing localized static binding: '+source);
  assert.equal(entry.layout_sha256,layoutHash(html),'Stale localized image hints: '+source);
  const pilot=mermaidPilotSources.has(source);
  assert.equal(entry.diagram_renderer_sha256,pilot?(await mermaidSpec(root)).pin:undefined,'Stale Mermaid projection: '+source);
  for(const lang of ['zh-Hant','en']){
    const path=lang==='en'?source.replace(/\.md$/,'.en.md'):source;
    const item=entry.languages[lang],expected=lang==='en'?binding.english_sha256:binding.source_sha256;
    assert.ok(item,'Missing static language: '+source+' '+lang);
    assert.equal(item.source,path,'Wrong canonical source');assert.equal(item.source_sha256,expected,'Static source binding mismatch: '+path);
    assert.equal(sourceHash(await readFile(join(root,path),'utf8')),expected,'Stale localized source: '+path);
    assert.equal(item.body,bodyPath(source,lang),'Unexpected generated body path');
    const body=await readFile(join(root,item.body),'utf8');validateBody(body);
    verifyMermaidTemplates(body,pilot);
    assert.equal(sha(body),item.body_sha256,'Localized body differs: '+item.body);
    if(assetInputs)assetInputs[item.body]=item.body_sha256;
  }
}
export async function buildLocalizedStatic({root,evaluate}){
  localeSites.clear();
  const manifest=JSON.parse(await readFile(join(root,'web-site.json'),'utf8')),marked=await loadMarked();
  // The source synchronizer can introduce a chapter before the aggregate is
  // refreshed. Read the authoritative topic declarations, not a stale root list.
  const topics=JSON.parse(await readFile(join(root,'site-catalog.json'),'utf8')).topics;
  const declared=manifest.pages.filter(p=>!topics.some(t=>p.html.startsWith(t+'/')));
  const expectedSources=new Set((manifest.localizedReaders||[]).filter(p=>!topics.some(t=>p.source.startsWith(t+'/'))).map(p=>p.source));
  for(const topic of topics){const own=JSON.parse(await readFile(join(root,topic,'web-site.json'),'utf8'));for(const p of own.pages)declared.push({...p,html:topic+'/'+p.html,...(p.source?{source:topic+'/'+p.source}:{})});for(const r of own.localizedReaders||[])expectedSources.add(topic+'/'+r.source);}
  const pages={},plans=new Map();
  const diagramSpec=await mermaidSpec(root);
  for(const page of declared){
    if(!page.source)continue;
    const original=norm(await readFile(join(root,page.html),'utf8'));
    const languageShell=/<body\b[^>]*\bdata-language-page=/.test(original);
    assert.equal(languageShell,expectedSources.has(page.source),'Canonical localized reader declaration differs: '+page.html);
    if(!languageShell)continue;
    assert.ok(!page.staticReader,'Localized scope cannot bypass its existing language contract');
    const source=page.source,site=source.split('/')[0],key=source.slice(site.length+1);
    const binding=(await locales(root,site)).pages[key];assert.ok(binding,'Missing authored language metadata: '+source);
    const shell=await prepareGuideShell(original,join(root,source),root),languages={};
    for(const lang of ['zh-Hant','en']){
      const path=lang==='en'?source.replace(/\.md$/,'.en.md'):source;
      const raw=await readFile(join(root,path),'utf8');
      const expected=lang==='en'?binding.english_sha256:binding.source_sha256;
      assert.equal(sourceHash(raw),expected,'Stale translated source: '+path);
      const rendered=marked.parse(raw,{gfm:true});assert.equal(typeof rendered,'string');
      const headings=lang==='en'?binding.headings.map(s=>marked.parseInline(s)):[];
      let body=await evaluate(`(${projectBody.toString()})(${JSON.stringify(shell)},${JSON.stringify(rendered)},${JSON.stringify(metadata(shell,'sizes'))},${JSON.stringify(metadata(shell,'previews'))},${JSON.stringify(headings)})`);
      if(mermaidPilotSources.has(source))body=await authorMermaidTemplates(body,diagramSpec,evaluate);
      const serialized=body.replace(/[ \t]+$/gm,run=>[...run].map(c=>c==='\t'?'&#9;':'&#32;').join(''))+'\n';
      validateBody(serialized);const bodyFile=bodyPath(source,lang);
      languages[lang]={source:path,source_sha256:expected,body:bodyFile,body_sha256:sha(serialized)};plans.set(bodyFile,serialized);
    }
    pages[source]={layout_sha256:layoutHash(shell),...(mermaidPilotSources.has(source)?{diagram_renderer_sha256:diagramSpec.pin}:{}),languages};
    plans.set(page.html,localizedShell(shell));
  }
  assert.ok(Object.keys(pages).length,'No declared localized pages');
  plans.set(catalogPath,prefix+JSON.stringify({schema:1,pages}).replaceAll('<','\\u003c')+';\n');
  // All source and render checks complete before any candidate is written.
  let changed=0;
  for(const [path,content] of plans){const target=join(root,path);let old=null;try{old=norm(await readFile(target,'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
    if(old!==content){await mkdir(dirname(target),{recursive:true});await writeFile(target,content);changed++;}}
  console.log('PASS localized static authoring: '+Object.keys(pages).length+' paired readers, '+Object.keys(pages).length*2+' language bodies, '+changed+' changed outputs');
}
