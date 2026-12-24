// The search index contains page titles and headings, not private records or full documents.
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const decode = value => value.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
function headings(markdown) {
  let fence=null;
  const result=[];
  for (const line of markdown.split(/\r?\n/)) {
    const marker=/^\s*(`{3,}|~{3,})(.*)$/.exec(line);
    if (marker) {
      if (fence && marker[1][0]===fence[0] && marker[1].length>=fence.length && !marker[2].trim()) fence=null;
      else if (!fence) fence=marker[1];
      continue;
    }
    if (fence) continue;
    const heading=/^\s*#{1,6}\s+(.+)$/.exec(line);
    if (heading) result.push(heading[1].replace(/<[^>]*>/g,'').replace(/[`*]/g,''));
  }
  return result;
}
export async function buildSearchIndex(root,pages,localizedReaders,readProjected=path=>readFile(path,'utf8')) {
  const english=new Map(localizedReaders.map(item=>[item.source,item.english]));
  const entries=[];
  for (const page of pages) {
    const html=await readProjected(join(root,page.html));
    const title=/<title>([^<]+)<\/title>/.exec(html)?.[1];
    if (!title) throw Error('Missing search title: '+page.html);
    const description=/<meta name="description" content="([^"]*)"/.exec(html)?.[1]||'';
    const terms=[description];
    if (page.source) {
      terms.push(...headings(await readFile(join(root,page.source),'utf8')));
      if (english.has(page.source)) terms.push(...headings(await readFile(join(root,english.get(page.source)),'utf8')));
    }
    entries.push({path:'/'+page.html.replace(/index\.html$/,''),title:decode(title),terms:decode([...new Set(terms)].join(' '))});
  }
  entries.sort((a,b)=>a.path.localeCompare(b.path));
  return JSON.stringify({schema:1,pages:entries})+'\n';
}

// Retain the existing standalone HTML body and every historical anchor. The Tool
// entry synchronizer still owns its original platform rows and marked block.
export function prepareLegacyHome(legacy,index) {
  // Git checkouts on Windows may use CRLF; the retained body markers are lines.
  legacy=legacy.replace(/\r\n?/g,'\n');
  index=index.replace(/\r\n?/g,'\n');
  const existing=/<!-- LEGACY_STATIC_BODY_BEGIN -->\n([^]*?)\n<!-- LEGACY_STATIC_BODY_END -->/.exec(legacy);
  const previous=/<div class="crossnote markdown-preview\s*">\s*([^]*?)\s*<\/div>\s*<div class="md-sidebar-toc">/.exec(legacy);
  const body=existing?.[1]??previous?.[1];
  if (!body || !body.includes('RL78_CAN_ENTRY_BEGIN') || !body.includes('id="article_top"')) throw Error('Legacy homepage body missing');
  let html=index.replace(/<body\b[^>]*>/,tag=>tag.replace(/\sdata-markdown="[^"]*"/,'').replace(/\sdata-static-reader="[^"]*"/,'').replace('<body','<body data-static-reader="true"'));
  html=html.replace(/<main\b[^>]*id="content"[^>]*>[^]*?<\/main>/,main=>main.slice(0,main.indexOf('>')+1).replace(' aria-live="polite"','')+'\n<!-- LEGACY_STATIC_BODY_BEGIN -->\n'+body+'\n<!-- LEGACY_STATIC_BODY_END -->\n  </main>');
  html=html.replace(/^[\t ]*<script\b[^>]*src="https:\/\/cdn\.jsdelivr\.net\/npm\/marked@[^>]+><\/script>\r?\n/gm,'');
  // The historic body has no pre-rendered search controls and can keep its
  // original script URL (also used by the existing local reference verifier).
  html=html.replace(/src="assets\/app\.js\?v=[a-f0-9]{16}"/,'src="assets/app.js"');
  html=html.replace(/<noscript>[^]*?<\/noscript>/,'<noscript><style>.md-sidebar-toc,#sidebar-toc-btn,#back-to-top{display:none!important}.markdown-preview{left:0!important;width:100%!important}</style></noscript>');
  return html;
}
