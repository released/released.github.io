// Explicit authoring step. Publication checks projections without generating them.
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve,join,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {prepareGuideShell} from './guide_page_metadata.mjs';
import {buildSearchIndex,prepareLegacyHome} from './site_home_projection.mjs';
import {verifyStaticReader} from './build_adc_static.mjs';
import {existsSync} from 'node:fs';
import {catalogPath,runtimePath,readStaticCatalog,localizedShell,verifyLocalizedStaticPage,verifyLocalizedInventory} from './localized_static_projection.mjs';
export async function deployWebContracts(root,check=false) {
const planned=new Map();
const catalog=JSON.parse(await readFile(join(root,'site-catalog.json'),'utf8'));
const old=JSON.parse(await readFile(join(root,'web-site.json'),'utf8'));
const master=await readFile(join(root,'scripts/verify_web.mjs'));
const digest=b=>createHash('sha256').update(b.toString('utf8').replace(/\r\n/g,'\n')).digest('hex');
async function project(path,content) {
 const bytes=Buffer.from(content);
 if(check){if(bytes.toString('utf8').replace(/\r\n/g,'\n')!==(await readFile(path,'utf8')).replace(/\r\n/g,'\n'))throw Error('Projection differs: '+path);}
 else {
  let previous;
  try{previous=await readFile(path);}catch(error){if(error.code!=='ENOENT')throw error;}
  if(planned.has(path))throw Error('Repeated projection destination: '+path);
  if(!previous||!previous.equals(bytes))planned.set(path,bytes);
 }
}
const projectedText=async path=>planned.has(path)?planned.get(path).toString('utf8'):readFile(path,'utf8');
const topics=catalog.topics;
if(new Set(topics).size!==topics.length||topics.some(n=>!/^[-\w.]+$/.test(n)||n==='.'||n==='..'))throw Error('Invalid topic catalog');
const pages=old.pages.filter(p=>!topics.some(t=>p.html.startsWith(t+'/')));
const runtimeFiles={};
for(const name of ['app.js','style.css'])runtimeFiles['assets/'+name]=digest(await readFile(join(root,'assets',name)));
const sections=[],routeMaps=[],localizedReaders=[];
const staticLocales=existsSync(join(root,catalogPath))?await readStaticCatalog(root):null;
const seenLocales=new Set();
if(staticLocales){
 if(staticLocales.schema!==1||!staticLocales.pages)throw Error('Invalid static locale catalogue');
 await verifyLocalizedInventory(root,staticLocales);
 runtimeFiles[catalogPath]=digest(await readFile(join(root,catalogPath)));
 runtimeFiles[runtimePath]=digest(await readFile(join(root,runtimePath)));
 if(runtimeFiles[runtimePath]!==runtimeFiles['assets/app.js'])throw Error('Localized compatibility runtime differs');
}
for(const topic of topics) {
 const site=join(root,topic);
 const declaration=JSON.parse(await readFile(join(site,'web-site.json'),'utf8'));
 for(const page of declaration.pages)pages.push({...page,html:topic+'/'+page.html,...(page.source?{source:topic+'/'+page.source}:{})});
 for(const [path,hash] of Object.entries(declaration.runtimeFiles||{}))runtimeFiles[topic+'/'+path]=hash;
 for(const dep of declaration.dependencies||[]) {
  if(runtimeFiles[dep.path]&&runtimeFiles[dep.path]!==dep.sha256)throw Error('Incompatible shared runtime: '+dep.path);
  runtimeFiles[dep.path]=dep.sha256;
 }
 for(const reader of declaration.localizedReaders||[])localizedReaders.push({...reader,source:topic+'/'+reader.source,english:topic+'/'+reader.english});
 for(const section of declaration.sections||[])sections.push({...section,source:topic+'/'+section.source});
 for(const map of declaration.routeMaps||[])routeMaps.push(topic+'/'+map);
 await project(join(site,'scripts/verify_web.mjs'),master);
}
// Discover new entry-owned pages explicitly; topic declarations remain authoritative.
async function walk(folder) {
 for(const item of await readdir(folder,{withFileTypes:true})) {
    if(item.name==='internal' && folder.split(/[\\/]/).at(-1)==='docs')continue;
  if(['.git','node_modules','output','scripts','tests','data',...topics].includes(item.name))continue;
  const path=join(folder,item.name);
  if(item.isDirectory()){await walk(path);continue;}
  if(!item.name.endsWith('.html')||item.name==='README.html')continue;
  const html=await readFile(path,'utf8');
  const staticSource=/<body\b[^>]*\bdata-static-reader="true"[^>]*>/.test(html)&&/<body\b[^>]*\bdata-markdown="[^"]+"/.test(html);
  if(!staticSource&&!/marked@|option-ui\.js|landing-shell/.test(html))continue;
  const name=relative(root,path).split(sep).join('/');
  if(pages.some(p=>p.html===name))continue;
  const source=/data-markdown="([^"]+)"/.exec(html)?.[1]||'index.md';
  pages.push({html:name,...(staticSource||/marked@/.test(html)?{source:relative(root,join(folder,source)).split(sep).join('/')}:{}) ,...(staticSource?{staticReader:true}:{})});
 }
}
await walk(root);
const localizedSources=new Set(localizedReaders.map(r=>r.source));
for(const page of pages) {
 const path=join(root,page.html);
 let html=await readFile(path,'utf8');
 if(page.source) {
   html=await prepareGuideShell(html,join(root,page.source),root,runtimeFiles);
   const languageShell=/<body\b[^>]*\bdata-language-page=/.test(html);
   if(languageShell!==localizedSources.has(page.source))throw Error('Localized reader declaration differs: '+page.html);
   if(languageShell){
     if(staticLocales){html=localizedShell(html);await verifyLocalizedStaticPage(root,page,html,staticLocales,runtimeFiles);seenLocales.add(page.source);}
     else if(/<script\b[^>]*\bdata-localized-static\b/.test(html))throw Error('Missing localized static catalogue: '+page.html);
   }
   if(!!page.staticReader!==/<body\b[^>]*\bdata-static-reader="true"/.test(html))throw Error('Static reader declaration differs: '+page.html);
   if(page.staticReader)verifyStaticReader(html,await readFile(join(root,page.source),'utf8'));
 }
 const marker='<meta name="site-repository" content="released/released.github.io">';
 const updated=html.includes(marker)?html:html.replace('</head>',marker+'\n</head>');
 if(updated===html&&!html.includes(marker))throw Error('Missing HTML head: '+page.html);
 await project(path,updated);
}
if(staticLocales&&(seenLocales.size!==Object.keys(staticLocales.pages).length||Object.keys(staticLocales.pages).some(p=>!seenLocales.has(p))))throw Error('Localized static catalogue differs from declared reader scope');
const search=await buildSearchIndex(root,pages,localizedReaders,projectedText);
await project(join(root,'assets/site-search.json'),search);
runtimeFiles['assets/site-search.json']=digest(Buffer.from(search));
runtimeFiles['assets/previews/manifest.json']=digest(await readFile(join(root,'assets/previews/manifest.json')));
const legacyPath=join(root,'README.html');
await project(legacyPath,prepareLegacyHome(await projectedText(legacyPath),await projectedText(join(root,'index.html'))));
const manifest={schema:1,site:'released.github.io',publication:{owner:'released',repository:'released.github.io',branch:'main'},runtime:'2.0',pages:pages.sort((a,b)=>a.html.localeCompare(b.html)),runtimeFiles:Object.fromEntries(Object.entries(runtimeFiles).sort()),dependencies:[],sections,routeMaps,localizedReaders};
await project(join(root,'web-site.json'),JSON.stringify(manifest,null,2)+'\n');
// Complete logical validation before materializing any candidate. A subsequent
// filesystem write error still requires reconciliation; this is not a disk transaction.
for(const [path,bytes] of planned)await writeFile(path,bytes);
console.log('PASS consolidated manifest and verifier projections: '+pages.length+' pages'+(check?' (read-only)':''));
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 await deployWebContracts(resolve(fileURLToPath(new URL('../',import.meta.url))),process.argv.includes('--check'));
}
