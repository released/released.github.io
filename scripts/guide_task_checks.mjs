import {verifyModelTasks} from './guide_model_task_checks.mjs';
import {verifyReadability} from './guide_readability_checks.mjs';
// Focused task-split journeys in the existing owned Chromium harness.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
export async function renderTaskDocument({root,evaluate},site,keys,language){
 const bodies=[];
 for(const key of keys){
  const source=await readFile(join(root,site,key+(language==='en'?'.en':'')+'.md'),'utf8');
  bodies.push(source.split('<!-- TASK_BODY_BEGIN -->')[1].split('<!-- TASK_BODY_END -->')[0].replace(/<!-- TASK_AID_BEGIN -->[^]*?<!-- TASK_AID_END -->/g,''));
 }
 const source=bodies.join('\n\n').replace(/<!-- FLASH_WORKSHOP_DOWNLOADS_BEGIN -->[^]*?<!-- FLASH_WORKSHOP_DOWNLOADS_END -->/g,'');
 await evaluate(`document.getElementById('content').innerHTML=marked.parse(${JSON.stringify(source)});document.body.setAttribute('data-guide-print','true')`);
 // Keep project references beside their model heading instead of on a tail page.
 const moved=await evaluate(`(()=>{let count=0;const markers=[...document.querySelectorAll('#content a[id^="flash-only-"]')];for(const [index,marker] of markers.entries()){let heading=(marker.parentElement.tagName==='P'?marker.parentElement:marker).nextElementSibling;while(heading&&!/^H[234]$/.test(heading.tagName))heading=heading.nextElementSibling;if(!heading)continue;const next=markers[index+1];for(const p of [...document.querySelectorAll('#content p')]){const links=[...p.querySelectorAll('a')];if(!links.length||!links.every(a=>a.hostname==='github.com'&&a.pathname.split('/').filter(Boolean).length===2&&a.pathname.split('/')[1]==='released'))continue;if(!(marker.compareDocumentPosition(p)&Node.DOCUMENT_POSITION_FOLLOWING)||(next&&!(next.compareDocumentPosition(p)&Node.DOCUMENT_POSITION_PRECEDING)))continue;if([...p.childNodes].some(n=>n.nodeType===Node.ELEMENT_NODE&&n.tagName!=='A'))continue;heading.after(p);count++;}}return count;})()`);
 const expected=source.split('\n').filter(line=>{
  if(!line.trim().startsWith('['))return false;
  const links=[...line.matchAll(/\]\(([^)]+)\)/g)].map(m=>new URL(m[1],'https://released.github.io'));
  return links.length&&links.every(url=>url.hostname==='github.com'&&url.pathname.split('/').filter(Boolean).length===2);
 }).length;
 if(keys[0]==='flash-library')assert.equal(moved,expected,'All source-owned standalone project references remain grouped with their heading');
}
export async function exportTaskPdfs({root,call,evaluate,navigate,out}){
 // Preserve the existing formal PDF names using the same rendered source bodies.
 await call('Emulation.setDeviceMetricsOverride',{width:1366,height:900,deviceScaleFactor:1,mobile:false});
 for(const language of ['zh-Hant','en'])for(const family of ['RL78','RH850','RA6']){
  const site='slide_boot_loader_for_'+family;
  const map=JSON.parse(await readFile(join(root,site,'guide-map.json'),'utf8'));
  const children=Object.keys(map.pages).filter(k=>map.pages[k].parent==='porting');
  const keys=['flash-library',...children.filter(k=>k.startsWith('flash-library-'))];
  await navigate('/'+site+'/flash-library.html?lang='+language);
  await renderTaskDocument({root,evaluate},site,keys,language);
  await evaluate(`(()=>{for(const a of document.querySelectorAll('#content a[href]')){const u=new URL(a.href);if(u.origin===location.origin){u.protocol='https:';u.host='released.github.io';a.href=u.href;}}const s=document.createElement('style');s.textContent='@media print{.guide-language-switch{display:none!important}p,li{orphans:3;widows:3}h2,h3,h4{break-after:avoid-page}}';document.head.appendChild(s);})()`);
  await call('Emulation.setEmulatedMedia',{media:'print'});
  assert.ok(await evaluate('[...document.querySelectorAll("#content table")].every(t=>t.scrollWidth<=t.clientWidth+1)'),'Print table columns fit');
  const pdf=await call('Page.printToPDF',{printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false,generateTaggedPDF:true});
  await writeFile(join(out,'FLASH_LIBRARY_WORKSHOP_'+family+'_'+language+'.pdf'),Buffer.from(pdf.data,'base64'));
  await call('Emulation.setEmulatedMedia',{media:''});
 }
 for(const family of ['RL78','RH850']){
  const site='slide_boot_loader_for_'+family;
  await navigate('/'+site+'/porting.html?lang=zh-Hant');
  await renderTaskDocument({root,evaluate},site,['porting','project-integration','flash-partition','boot-app-contract'],'zh-Hant');
  await evaluate(`(async()=>{const nodes=[...document.querySelectorAll('pre>code.language-mermaid')].map(code=>{const node=document.createElement('div');node.className='mermaid';node.textContent=code.textContent;code.parentElement.replaceWith(node);return node;});if(nodes.length){mermaid.initialize({startOnLoad:false,theme:'neutral',securityLevel:'strict'});await mermaid.run({nodes});}for(const a of document.querySelectorAll('#content a[href]')){const url=new URL(a.href);if(url.origin===location.origin)a.href='https://released.github.io'+url.pathname+url.search+url.hash;}})()`);
  await call('Emulation.setEmulatedMedia',{media:'print'});
  const pdf=await call('Page.printToPDF',{printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false,generateTaggedPDF:true});
  await writeFile(join(out,family+'_BOOT_APP_PORTING_GUIDE_zh-TW.pdf'),Buffer.from(pdf.data,'base64'));
  await call('Emulation.setEmulatedMedia',{media:''});
 }
 await exportRa6Books({call,evaluate,navigate,out});
}
export async function exportRa6Books({call,evaluate,navigate,out}){
 for(const language of ['zh-Hant','en']){
  await navigate('/slide_boot_loader_for_RA6/print.html?lang='+language);
  assert.ok(await evaluate('!!document.getElementById("porting__flash-only-ra6m3")'),'Complete RA6 book retains the detailed Flash source');
  await evaluate(`(()=>{document.body.setAttribute('data-guide-print','true');const style=document.createElement('style');style.textContent='@media print{.guide-language-switch{display:none!important}}';document.head.appendChild(style);for(const a of document.querySelectorAll('#content a[href]')){const url=new URL(a.href);if(url.origin===location.origin&&!a.getAttribute('href').startsWith('#'))a.href='https://released.github.io'+url.pathname+url.search+url.hash;}})()`);
  await call('Emulation.setEmulatedMedia',{media:'print'});
  const pdf=await call('Page.printToPDF',{printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false,generateTaggedPDF:true});
  await writeFile(join(out,'RA6_BOOTLOADER_'+language+'.pdf'),Buffer.from(pdf.data,'base64'));
  await call('Emulation.setEmulatedMedia',{media:''});
 }
}
export async function verifyTaskPages({root,call,evaluate,wait,navigate,out}){
 if(process.env.WEB_TASK_MODE==='readability'){await verifyReadability({call,evaluate,wait,navigate,out});return;}
 if(process.env.WEB_TASK_MODE==='model-labels'){await verifyModelTasks({call,evaluate,wait,navigate,out});return;}
 if(process.env.WEB_TASK_MODE==='books'){await exportRa6Books({call,evaluate,navigate,out});console.log('PASS two complete RA6 book exports');return;}
 if(process.env.WEB_TASK_MODE==='pdf'){await exportTaskPdfs({root,call,evaluate,navigate,out});console.log('PASS task-only PDF assembly: ten formal documents');return;}
 if(process.env.WEB_TASK_MODE==='tool-bookmarks'){
  const cases=[['update-confirmation','update-results'],['tool-ui-fields','field-reference'],['update-completion','update-results'],['tool-error-guidance','reports-and-recovery']],records=[];
  for(const language of ['zh-Hant','en'])for(const [anchor,page] of cases){
   await navigate('/slide_simple_renesas_isp_tool/status-and-reports.html?lang='+language+'#'+anchor);
   assert.equal(await evaluate('location.pathname'),'/slide_simple_renesas_isp_tool/'+page+'.html');
   assert.equal(await evaluate('document.documentElement.lang'),language);
   assert.ok(await evaluate('!!document.getElementById('+JSON.stringify(anchor)+')'));
   records.push({language,anchor,page});
  }
  for(const language of ['zh-Hant','en']){
   await navigate('/slide_boot_loader_for_RL78/?lang='+language+'#update-confirmation');
   assert.equal(await evaluate('location.pathname'),'/slide_simple_renesas_isp_tool/update-results.html');
   assert.equal(await evaluate('document.documentElement.lang'),language);
   records.push({language,anchor:'cross-guide update-confirmation',page:'update-results'});
  }
  await call('Emulation.setDeviceMetricsOverride',{width:1366,height:900,deviceScaleFactor:1,mobile:false});
  for(const [family,child,parent] of [['RL78','flash-library-f13','porting'],['RH850','project-integration','porting'],['RA6','flash-partition','porting'],['Tool','field-reference','status-and-reports']]){
   const site=family==='Tool'?'slide_simple_renesas_isp_tool':'slide_boot_loader_for_'+family;
   await navigate('/'+site+'/'+child+'.html?lang=en');
   const navigation=await evaluate('({pages:[...document.querySelectorAll(".guide-chapters a")].map(a=>new URL(a.href).pathname.split("/").pop().replace(/\\.html$/,"")),current:document.querySelector(".guide-chapters a[aria-current=location]")?.getAttribute("href")})');
   assert.ok(!navigation.pages.includes(child),'Child does not flatten into the primary chapter navigation');
   assert.ok(new URL(navigation.current,'https://released.github.io').pathname.endsWith('/'+parent+'.html'),'Current task parent remains identified');
   assert.ok(await evaluate('Number(getComputedStyle(document.querySelector(".guide-chapters a[aria-current=location]")).fontWeight)>=700'),'Current task parent remains visibly identified');
  }
  for(const width of [1366,390]){
   await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
   await navigate('/slide_simple_renesas_isp_tool/reports-and-recovery.html?lang=zh-Hant');
   const shot=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,'task-'+width+'.png'),Buffer.from(shot.data,'base64'));
  }
  await writeFile(join(out,'task-tool-bookmarks.json'),JSON.stringify(records,null,2)+'\n');
  console.log('PASS ten bilingual local/cross-guide compatibility routes and four compact primary-navigation parents');return;
 }
 const catalogue=JSON.parse((await readFile(join(root,'assets/guide-finder-data.js'),'utf8')).split(' = ')[1].trim().replace(/;$/,''));
 const records=[];
 await call('Emulation.setDeviceMetricsOverride',{width:1366,height:900,deviceScaleFactor:1,mobile:false});
 for(const language of ['zh-Hant','en']){
  for(const profile of catalogue.profiles){
   for(const task of ['porting','partition']){
    const url=new URL(profile.routes[task],'https://released.github.io');
    await navigate(url.pathname+'?lang='+language+url.hash);
    assert.ok(await evaluate('!!document.getElementById('+JSON.stringify(url.hash.slice(1))+')'),'Selected task anchor '+profile.key);
    assert.equal(await evaluate('document.documentElement.lang'),language);
   }
   // External bookmarks still land on the new concrete task, preserving locale.
   await navigate('/slide_boot_loader_for_'+profile.platform+'/porting.html?lang='+language+'#porting-profile-'+profile.key);
   assert.equal(await evaluate('location.pathname'),'/slide_boot_loader_for_'+profile.platform+'/project-integration.html');
   records.push({profile:profile.key,language,partition:'PASS',integration:'PASS',legacy:'PASS'});
  }
  for(const model of catalogue.models){
   await navigate('/slide_boot_loader_for_'+model.platform+'/flash-library-'+model.id+'.html?lang='+language+'#flash-only-'+model.id);
   const prerequisite=await evaluate('[...document.querySelectorAll("#content a[href]")].find(a=>new URL(a.href).pathname.endsWith("/flash-library.html")&&new URL(a.href).hash==="#flash-library-workshop")?.href');
   assert.ok(prerequisite,'Explicit common prerequisites '+model.id);
   const url=new URL(prerequisite);await navigate(url.pathname+url.search+url.hash);
   assert.ok(await evaluate('document.getElementById("content").innerText.includes("APP_LIMIT - 4")'),'Shared memory contract remains reachable');
  }
  for(const family of ['RL78','RH850','RA6']){
   await navigate('/slide_boot_loader_for_'+family+'/?lang='+language+'&task=flash');
   const result=await evaluate('document.querySelector(".guide-finder-results a")?.textContent');
   assert.ok(result.startsWith(family+' · '),'Current family first without narrowing global results');
   assert.equal(await evaluate('document.querySelectorAll(".guide-finder-results>li").length'),3);
  }
  for(const [old,id,target] of [['status-and-reports','tool-ui-fields','field-reference'],['status-and-reports','update-completion','update-results'],['status-and-reports','tool-error-guidance','reports-and-recovery']]){
   await navigate('/slide_simple_renesas_isp_tool/'+old+'.html?lang='+language+'#'+id);
   assert.equal(await evaluate('location.pathname'),'/slide_simple_renesas_isp_tool/'+target+'.html');
   assert.ok(await evaluate('!!document.getElementById('+JSON.stringify(id)+')'));
  }
 }
 for(const width of [1366,390]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  for(const [page,language] of [['slide_boot_loader_for_RL78/porting','zh-Hant'],['slide_boot_loader_for_RL78/flash-library-f13','en'],['slide_simple_renesas_isp_tool/field-reference','en'],['slide_simple_renesas_isp_tool/reports-and-recovery','zh-Hant']]){
   await navigate('/'+page+'.html?lang='+language);
   assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth+1'),false,'Contained page width '+page);
  }
  const shot=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,'task-'+width+'.png'),Buffer.from(shot.data,'base64'));
 }
 await navigate('/slide_boot_loader_for_RL78/project-integration.html?lang=en');
 const breaks=await evaluate(`(()=>{const cell=[...document.querySelectorAll('#content td')].find(n=>n.querySelector('br'));if(!cell)return null;const br=cell.querySelector('br'),before=document.createRange(),after=document.createRange();before.setStart(cell,0);before.setEndBefore(br);after.setStartAfter(br);after.setEnd(cell,cell.childNodes.length);return {a:[...before.getClientRects()].at(-1)?.y,b:[...after.getClientRects()][0]?.y};})()`);
 assert.ok(breaks&&breaks.b>breaks.a,'Table breaks produce actual separate rendered rows');
 await evaluate('document.querySelector(".skip-link").focus()');
 await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
 await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
 assert.equal(await evaluate('document.activeElement.id'),'content','Skip link keyboard activation');
 await exportTaskPdfs({root,call,evaluate,navigate,out});
 await writeFile(join(out,'task-results.json'),JSON.stringify({records,modelPrerequisites:12,currentFamilyOrdering:6,toolLegacyRoutes:6,widths:[1366,390],renderedBreaks:'PASS',keyboard:'PASS',workshopPdfs:6,portingPdfs:2},null,2)+'\n');
 console.log('PASS task pages:46 bilingual profile journeys,12 model prerequisites, current-family search, legacy bookmarks, wide/narrow layout, actual line breaks, keyboard and six PDF exports');
}
