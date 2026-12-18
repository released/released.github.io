// Explicit authoring only: use the existing, integrity-pinned Marked renderer.
// Publication verifies the source, generated body and image-layout pins offline.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {prepareGuideShell} from './guide_page_metadata.mjs';

const MARKED_URL='https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js';
const MARKED_SHA384='/TQbtLCAerC3jgaim+N78RZSDYV7ryeoBCVqTuzRrFec2akfBkHS7ACQ3PQhvMVi';
const lf=text=>text.replace(/\r\n?/g,'\n');
const sha=text=>createHash('sha256').update(lf(text)).digest('hex');
const block=/<!-- STATIC_READER_PINS ([a-f0-9]{64}) ([a-f0-9]{64}) ([a-f0-9]{64}) -->\n<!-- STATIC_READER_BEGIN -->\n([^]*?)\n<!-- STATIC_READER_END -->/;
const readMetadata=(html,name)=>JSON.parse(new RegExp('<script id="guide-image-'+name+'" type="application/json">([^]*?)</script>').exec(html)?.[1]||'{}');
const imageBindings=html=>JSON.stringify([readMetadata(html,'sizes'),readMetadata(html,'previews')]);
const main=/<main\b[^>]*id="content"[^>]*>[^]*?<\/main>/;
const sizesHint='(max-width: 760px) calc(100vw - 42px), (max-width: 1274px) calc(100vw - 364px), 960px';

export function verifyStaticReader(html,source){
  const normalized=lf(html);
  const match=block.exec(normalized);
  assert.ok(/<body\b[^>]*\bdata-static-reader="true"/.test(normalized)&&match,'Missing static reader projection');
  assert.ok(!/<body\b[^>]*\bdata-language-page\b/.test(normalized),'Localized readers retain their existing language/source contract');
  assert.ok(main.exec(normalized)?.[0].includes(match[0]),'Static body must be in the reading area');
  assert.ok(!/<script\b[^>]*src=["'][^"']*marked@/i.test(normalized),'Static reader must not require Marked');
  assert.ok(!/<(?:script|base)\b|<meta\b[^>]*\bhttp-equiv=/i.test(match[4]),'Active markup requires separate static review');
  assert.equal(match[1],sha(source),'Stale static reader source; regenerate explicitly');
  assert.equal(match[2],sha(match[4]),'Static reader body differs; regenerate explicitly');
  assert.equal(match[3],sha(imageBindings(normalized)),'Stale static reader image hints; regenerate explicitly');
  return match[4];
}

export async function loadMarked(){
  const response=await fetch(MARKED_URL,{redirect:'error',signal:AbortSignal.timeout(30000)});
  assert.ok(response.ok,'Marked download HTTP '+response.status);
  const bytes=Buffer.from(await response.arrayBuffer());
  assert.equal(createHash('sha384').update(bytes).digest('base64'),MARKED_SHA384,'Existing Marked integrity mismatch');
  const sandbox={module:{exports:{}}};sandbox.exports=sandbox.module.exports;
  vm.runInNewContext(bytes.toString('utf8'),sandbox,{timeout:2000});
  return sandbox.module.exports;
}

// ADC is a bounded single-language pilot. Its existing explicit section anchors
// are copied onto the corresponding headings exactly as the runtime did.
export function renderAdcBody(markdown,marked,html){
  const sizes=readMetadata(html,'sizes'),previews=readMetadata(html,'previews');
  let body=marked.parse(lf(markdown),{gfm:true}).trimEnd();
  assert.equal(typeof body,'string');
  body=body.replace('<h1>ADC</h1>','<h1 id="adc">ADC</h1>');
  body=body.replace(/(?:<p>)?<a id="([^"]+)"><\/a>(?:<\/p>)?\s*<h([2-4])>/g,'<h$2 id="$1">');
  const headings=[...body.matchAll(/<h([1-4])\b([^>]*)>/g)];
  assert.ok(headings.length&&headings.every(m=>/\bid="[^"]+"/.test(m[2])),'ADC headings require stable explicit anchors');
  const ids=headings.map(m=>/\bid="([^"]+)"/.exec(m[2])[1]);
  assert.equal(new Set(ids).size,ids.length,'Duplicate ADC heading ID');
  for(const id of ['adc','article_adc','smart-config-–-adc-sampling','smart-config-–-adc'])assert.ok(ids.includes(id),'Missing stable ADC anchor: '+id);
  let index=0;
  body=body.replace(/<img src="([^"]+)" alt="([^"]*)"\s*\/?>/g,(tag,src,alt)=>{
    assert.ok(/^img\/[\w.-]+\.png$/i.test(src)&&alt&&sizes[src],'Unrecognized ADC screenshot: '+src);
    const [w,h]=sizes[src];
    const preview=previews[src];
    const preferred=preview?` srcset="${preview[0]} ${preview[1]}w, ${src} ${w}w" sizes="${sizesHint}"`:'';
    const image=`<img src="${src}" alt="${alt}" width="${w}" height="${h}" loading="${index++?'lazy':'eager'}" decoding="async"${preferred}>`;
    return `<a href="${src}">${image}</a>`;
  });
  assert.equal((body.match(/<img\b/g)||[]).length,index,'All ADC screenshots require reserved dimensions');
  assert.ok(index,'ADC screenshots required');
  return body;
}

export function applyStaticReaderBody(html,source,body,sourceLink='index.md'){
  html=lf(html);
  assert.match(sourceLink,/^[\w./-]+\.md$/,'Literal declared Markdown link required');
  const pinned=`<!-- STATIC_READER_PINS ${sha(source)} ${sha(body)} ${sha(imageBindings(html))} -->\n<!-- STATIC_READER_BEGIN -->\n${body}\n<!-- STATIC_READER_END -->`;
  if(!html.includes('data-static-reader="true"'))html=html.replace(/<body\b/,'<body data-static-reader="true"');
  if(!/<body\b[^>]*\bdata-markdown=/.test(html))html=html.replace(/<body\b/,'<body data-markdown="'+sourceLink+'"');
  assert.ok(main.test(html),'Missing ADC reader shell');
  html=html.replace(main,tag=>tag.slice(0,tag.indexOf('>')+1).replace(' aria-live="polite"','')+'\n'+pinned+'\n  </main>');
  html=html.replace(/^[\t ]*<script\b[^>]*src="https:\/\/cdn\.jsdelivr\.net\/npm\/marked@[^>]+><\/script>\r?\n/gm,'');
  html=html.replace(/<script\b[^>]*src="https:\/\/cdn\.jsdelivr\.net\/npm\/marked@[^>]+><\/script>/g,'');
  html=html.replace(/<script\b[^>]*src="[^" ]*assets\/app\.js(?:\?v=[a-f0-9]{16})?"[^>]*>/,tag=>/\bdefer\b/.test(tag)?tag:tag.replace(/>$/,' defer>'));
  const fallback='<noscript><style>.md-sidebar-toc,#sidebar-toc-btn,#back-to-top{display:none!important}.markdown-preview{left:0!important;width:100%!important}</style><p class="noscript"><a href="'+sourceLink+'">Markdown 原稿</a></p></noscript>';
  html=/<noscript>/.test(html)?html.replace(/<noscript>[^]*?<\/noscript>/,fallback):html.replace('</body>',fallback+'\n</body>');
  verifyStaticReader(html,source);
  return html;
}

export function applyStaticAdcBody(html,source,body){return applyStaticReaderBody(html,source,body,'adc.md');}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const root=resolve(fileURLToPath(new URL('../',import.meta.url))),path=join(root,'slide_RH850/adc.html'),sourcePath=join(root,'slide_RH850/adc.md');
  const source=await readFile(sourcePath,'utf8');
  const html=await prepareGuideShell(await readFile(path,'utf8'),sourcePath,root);
  const marked=await loadMarked();
  const body=renderAdcBody(source,marked,html);
  const projected=applyStaticAdcBody(html,source,body);
  await writeFile(path,projected);
  console.log('Generated source-bound ADC HTML without a visitor-side Markdown request');
}
