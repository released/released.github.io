// Single-language reader authoring, using the existing pinned Marked and native
// Chromium HTML fragment parsing. No new browser-side dependencies are added.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join,dirname,relative} from 'node:path';
import {loadMarked,applyStaticReaderBody,verifyStaticReader} from './build_adc_static.mjs';
import {prepareGuideShell} from './guide_page_metadata.mjs';

const normalize=s=>s.replace(/\r\n/g,'\n');
const json=async path=>JSON.parse(await readFile(path,'utf8'));
const metadata=(shell,key)=>JSON.parse(new RegExp('<script id="guide-image-'+key+'" type="application/json">([^]*?)</script>').exec(shell)?.[1]||'{}');

// This runs inside a fresh, owned Chromium document. Templates are inert:
// authoring never executes the content or its scripts and does not fetch images.
export function projectBody(shell,rendered,sizes,previews,originalHeadings=[]){
  const outer=document.createElement('template');outer.innerHTML=shell;
  const tree=outer.content,content=tree.querySelector('main#content');
  if(!content)throw Error('Missing reading area');
  const inner=document.createElement('template');inner.innerHTML=rendered;
  if(inner.content.querySelector('script,base,meta[http-equiv]'))throw Error('Active markup requires separate static review');
  content.replaceChildren(inner.content);
  const used=Object.create(null);
  const headings=[...content.querySelectorAll('h1,h2,h3'),...content.querySelectorAll('h4')];
  if(!content.querySelector('h1'))throw Error('Missing H1');
  // Match the existing reader heading placement and collision order; the rollout
  // parity suite independently compares actual runtime IDs for each page.
  headings.forEach((heading,index)=>{
    const previous=heading.previousElementSibling;
    let manual=previous&&previous.tagName==='A'&&previous.id?previous:null,container=null;
    if(!manual&&previous&&previous.tagName==='P'&&!previous.textContent.trim()&&previous.children.length===1){
      manual=previous.firstElementChild.tagName==='A'&&previous.firstElementChild.id?previous.firstElementChild:null;
      container=manual?previous:null;
    }
    let originalText=heading.textContent;
    if(originalHeadings[index]!==undefined){const original=document.createElement('span');original.innerHTML=originalHeadings[index];originalText=original.textContent;}
    const slug=originalText.trim().toLowerCase().replace(/[`~!@#$%^&*()+=\[\]{}\\|;:'",.<>/?，。；：「」『』（）]/g,'').replace(/\s+/g,'-')||'section-'+index;
    const preferred=manual?manual.id:slug;
    if(manual)manual.removeAttribute('id');if(container)container.remove();
    let id=preferred,suffix=2;while(used[id]||tree.getElementById(id))id=preferred+'-'+suffix++;
    used[id]=true;if(!heading.id)heading.id=id;
  });
  [...content.querySelectorAll('img')].forEach((img,index)=>{
    const src=img.getAttribute('src'),size=sizes[src],preview=previews[src];
    if(size){img.width=size[0];img.height=size[1];}
    if(size&&preview&&!img.hasAttribute('srcset')){
      img.srcset=preview[0]+' '+preview[1]+'w, '+src+' '+size[0]+'w';
      img.sizes='(max-width: 760px) calc(100vw - 42px), (max-width: 1274px) calc(100vw - 364px), 960px';
    }
    img.loading=index===0?'eager':'lazy';img.decoding='async';
    if(src&&!img.closest('a')){const link=document.createElement('a');link.setAttribute('href',src);img.replaceWith(link);link.appendChild(img);}
  });
  if(/<body\b[^>]*\bdata-site-home=/.test(shell)){
    const search=document.createElement('template');
    search.innerHTML='<form class="site-search" role="search" data-static-search="true"><label for="site-search-query">全站主題與章節查找</label><input id="site-search-query" type="search" maxlength="120" placeholder="例如：RL78 UART、SMBus、PWM" disabled><p class="site-search-status" role="status"></p><ul class="site-search-results"></ul><button type="button" class="site-search-more" hidden>顯示更多結果</button></form>';
    content.querySelector('h1').after(search.content);
    const firstTable=content.querySelector('table');if(firstTable)firstTable.classList.add('home-topic-table');
  }
  return content.innerHTML.trimEnd();
}

export async function buildStaticReaders({root,evaluate,migrate}){
  const rootPath=join(root,'web-site.json'),rootManifest=await json(rootPath);
  const catalog=await json(join(root,'site-catalog.json'));
  const declarations=new Map([['',rootManifest]]);
  for(const topic of catalog.topics)declarations.set(topic,await json(join(root,topic,'web-site.json')));
  const marked=await loadMarked();
  const plans=[],changedDeclarations=new Set(),excluded=[];
  for(const page of rootManifest.pages){
    if(!page.source)continue;
    const path=join(root,page.html),sourcePath=join(root,page.source);
    const original=normalize(await readFile(path,'utf8'));
    if(/<body\b[^>]*\bdata-language-page\b/.test(original)){
      assert.ok(!page.staticReader,'Localized reader cannot opt into single-language projection: '+page.html);
      excluded.push(page.html);continue;
    }
    if(!page.staticReader&&!migrate)continue;
    const owner=catalog.topics.find(t=>page.html.startsWith(t+'/'));
    const entry=owner?declarations.get(owner).pages.find(p=>owner+'/'+p.html===page.html):page;
    assert.ok(entry&&(!owner||owner+'/'+entry.source===page.source)&&!!entry.staticReader===!!page.staticReader,'Refresh the declared reader ownership before authoring: '+page.html);
    const source=await readFile(sourcePath,'utf8'),shell=await prepareGuideShell(original,sourcePath,root);
    // Recompute each projection in memory before any writes.
    const rendered=marked.parse(source,{gfm:true});assert.equal(typeof rendered,'string');
    const body=await evaluate(`(${projectBody.toString()})(${JSON.stringify(shell)},${JSON.stringify(rendered)},${JSON.stringify(metadata(shell,'sizes'))},${JSON.stringify(metadata(shell,'previews'))})`);
    assert.equal(typeof body,'string',page.html);
    const sourceLink=relative(dirname(path),sourcePath).replaceAll('\\','/');
    // Preserve literal code and Mermaid whitespace as HTML character references.
    // This also keeps generated source free of accidental trailing-space edits.
    const serialized=body.replace(/[ \t]+$/gm,run=>[...run].map(c=>c==='\t'?'&#9;':'&#32;').join(''));
    const projected=applyStaticReaderBody(shell,source,serialized,sourceLink);
    // The ADC pilot has an independently verified serialization. Preserve it when
    // already current instead of replacing it solely for HTML formatting changes.
    let output=projected;
    if(page.html==='slide_RH850/adc.html'&&page.staticReader){
      try{verifyStaticReader(shell,source);output=shell;}catch{/* Stale pilot is regenerated by the common path. */}
    }
    verifyStaticReader(output,source);
    if(output!==original)plans.push({path,content:output,page:page.html});
    if(!page.staticReader){
      page.staticReader=true;changedDeclarations.add('');
      if(owner){entry.staticReader=true;changedDeclarations.add(owner);}
    }
  }
  // Do not write any page until renderer, source, image and owner checks pass for the complete set.
  for(const plan of plans)await writeFile(plan.path,plan.content);
  for(const owner of changedDeclarations)await writeFile(join(root,owner,'web-site.json'),JSON.stringify(declarations.get(owner),null,2)+'\n');
  console.log(`PASS single-language static projection: ${rootManifest.pages.filter(p=>p.staticReader).length} declared, ${plans.length} changed pages; ${excluded.length} language-bound readers retained`);
}
