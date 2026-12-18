// Derive image layout hints from existing local assets; do not create thumbnails.
import {readFile} from 'node:fs/promises';
import {dirname,resolve,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';

const previewCatalogues = new Map();
async function readPreviews(root) {
  if (!previewCatalogues.has(root)) {
    const entries = JSON.parse(await readFile(resolve(root,'assets/previews/manifest.json'),'utf8'));
    const hash = bytes => createHash('sha256').update(bytes).digest('hex');
    for (const [name, entry] of Object.entries(entries)) {
      const source = resolve(root,name);
      if (!source.startsWith(resolve(root)+sep) || !/^assets\/previews\/[a-f0-9]{24}\.webp$/.test(entry.path)) throw Error('Invalid preview path: '+name);
      if (hash(await readFile(source))!==entry.source_sha256 || hash(await readFile(resolve(root,entry.path)))!==entry.sha256 || entry.path.split('/').at(-1)!==entry.sha256.slice(0,24)+'.webp') throw Error('Stale preview: '+name);
      if (!Number.isInteger(entry.width) || entry.width<=0 || !Number.isInteger(entry.height) || entry.height<=0) throw Error('Invalid preview dimensions: '+name);
    }
    previewCatalogues.set(root,entries);
  }
  return previewCatalogues.get(root);
}
export async function verifyImagePreviews(root) { return readPreviews(root); }

function dimensions(bytes) {
  if(bytes.length>=24 && bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) {
    return [bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
  }
  if(bytes.length<4 || bytes.readUInt16BE(0)!==0xffd8) {
    const svg=/<svg\b[^>]*\bviewBox=["']\s*[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)\s*["']/i.exec(bytes.toString('utf8'));
    return svg?[Math.ceil(Number(svg[1])),Math.ceil(Number(svg[2]))]:null;
  }
  let offset=2;
  while(offset+4<=bytes.length) {
    if(bytes[offset++]!==0xff)return null;
    while(bytes[offset]===0xff)offset++;
    const marker=bytes[offset++];
    if(marker===0xd9||marker===0xda)break;
    if(marker===0x01||(marker>=0xd0&&marker<=0xd7))continue;
    if(offset+2>bytes.length)return null;
    const length=bytes.readUInt16BE(offset);
    if(length<2||offset+length>bytes.length)return null;
    if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)) {
      return length>=7?[bytes.readUInt16BE(offset+5),bytes.readUInt16BE(offset+3)]:null;
    }
    offset+=length;
  }
  return null;
}

export async function prepareGuideShell(html,sourcePath,webRoot,assetInputs) {
  let markdown=await readFile(sourcePath,'utf8');
  if (html.includes('data-language-page=')) markdown+='\n'+await readFile(sourcePath.replace(/\.md$/,'.en.md'),'utf8');
  const sizes={},previews={};
  const catalogue=await readPreviews(webRoot);
  if(assetInputs)for(const [name,entry] of Object.entries(catalogue)) {
    assetInputs[name]=entry.source_sha256;
    assetInputs[entry.path]=entry.sha256;
  }
  const prose=markdown.replace(/^\s*(`{3,}|~{3,})[^\n]*\n[^]*?^\s*\1\s*$/gm,'').replace(/`[^`\n]*`/g,'');
  const urls=[...prose.matchAll(/!\[[^\]]*\]\(<?([^\s)>]+)>?(?:\s+"[^"]*")?\)/g)].map(m=>m[1]);
  urls.push(...[...prose.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/g)].map(m=>m[1]));
  for(const url of new Set(urls)) {
    if(/^(?:[a-z]+:|\/\/)/i.test(url))continue;
    const path=resolve(url.startsWith('/')?webRoot:dirname(sourcePath),
      decodeURIComponent(url.split(/[?#]/)[0]).replace(/^\//,''));
    if(!path.startsWith(resolve(webRoot)+sep))throw Error('Image escaped web root: '+url);
    const bytes=await readFile(path);
    const name=relative(webRoot,path).split(sep).join('/');
    if(assetInputs)assetInputs[name]=createHash('sha256').update(/\.(?:png|jpe?g|webp|gif|bmp|ico)$/i.test(name)?bytes:bytes.toString('utf8').replace(/\r\n/g,'\n')).digest('hex');
    const size=dimensions(bytes);
    if(size&&size.every(n=>n>0)) {
      sizes[url]=size;
      const preview=catalogue[relative(webRoot,path).split(sep).join('/')];
      if (preview && preview.width<size[0]) {
        if (Math.abs(preview.height-preview.width*size[1]/size[0])>1) throw Error('Preview aspect ratio differs: '+url);
        previews[url]=['/'+preview.path,preview.width];
      }
    }
  }
  html=html.replace(/^[\t ]*<script\b[^>]*src="https:\/\/cdn\.jsdelivr\.net\/npm\/mermaid@[^>]+><\/script>\r?\n/gm,'');
  html=html.replace(/<script\b[^>]*src="https:\/\/cdn\.jsdelivr\.net\/npm\/mermaid@[^>]+><\/script>/g,'');
  // The static home has an authored search form that must use a compatible
  // runtime even if a visitor still has the pre-projection script cached.
  if(/<body\b[^>]*\bdata-site-home=/.test(html)&&/<body\b[^>]*\bdata-static-reader="true"/.test(html)){
    const version=createHash('sha256').update((await readFile(resolve(webRoot,'assets/app.js'),'utf8')).replace(/\r\n/g,'\n')).digest('hex').slice(0,16);
    html=html.replace(/(<script\b[^>]*src="assets\/app\.js)(?:\?v=[a-f0-9]{16})?("[^>]*>)/,(_m,start,end)=>start+'?v='+version+end);
  }
  html=html.replace(/  <script id="guide-image-(?:sizes|previews)" type="application\/json">[^]*?<\/script>\r?\n/g,'');
  if (!html.includes('class="skip-link"')) html=html.replace(/(<body\b[^>]*>)/,'$1\n  <a class="skip-link" href="#content">跳至正文</a>');
  html=html.replace(/<main\b[^>]*id="content"[^>]*>/,tag=>tag.includes('tabindex=')?tag:tag.replace('<main','<main tabindex="-1"'));
  if(Object.keys(sizes).length) {
    const metadata='  <script id="guide-image-sizes" type="application/json">'+JSON.stringify(sizes).replaceAll('<','\\u003c')+'</script>\n';
    html=/  <script\b/.test(html)?html.replace(/(  <script\b)/,metadata+'$1'):html.replace(/(<script\b)/,metadata+'$1');
  }
  if(Object.keys(previews).length) {
    const metadata='  <script id="guide-image-previews" type="application/json">'+JSON.stringify(previews).replaceAll('<','\\u003c')+'</script>\n';
    html=/  <script\b/.test(html)?html.replace(/(  <script\b)/,metadata+'$1'):html.replace(/(<script\b)/,metadata+'$1');
  }
  return html;
}
