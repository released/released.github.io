// Observe the actual shared reader, then export the authored workshop only.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
export async function verifyFlashWorkshop({call,evaluate,navigate,out}){
 const models=[['f13','RL78'],['f24','RL78'],['g16','RL78'],['g22','RL78'],['rh850','RH850'],['ra6m3','RA6']],records=[],pdf=[];
 async function preparePdf(){
  await evaluate(`(()=>{document.body.setAttribute('data-guide-print','true');const style=document.createElement('style');style.textContent='@media print{.guide-language-switch{display:none!important}}';document.head.appendChild(style);for(const a of document.querySelectorAll('#content a[href]')){const u=new URL(a.href);if(u.origin!==location.origin)continue;const internal=u.pathname===location.pathname&&u.hash&&document.getElementById(decodeURIComponent(u.hash.slice(1)));a.href=internal?u.hash:'https://released.github.io'+u.pathname+u.search+u.hash;}})()`);
  await call('Emulation.setEmulatedMedia',{media:'print'});
  assert.ok(await evaluate('[...document.querySelectorAll("#content table")].every(t=>getComputedStyle(t).display==="table"&&t.scrollWidth<=t.clientWidth+1)'),'Print tables expose all columns');
 }
 await call('Emulation.setDeviceMetricsOverride',{width:1366,height:900,deviceScaleFactor:1,mobile:false});
 for(const language of ['zh-Hant','en']){
  for(const [model,platform] of models){
   await navigate('/slide_simple_renesas_isp_tool/index.html?lang='+language);
   const link=await evaluate(`(()=>{const a=[...document.querySelectorAll('#content a')].find(a=>new URL(a.href).hash==='#flash-only-${model}');return a?.href;})()`);
   assert.ok(link,'Home quick entry '+model);
   await evaluate(`(()=>{document.getElementById('guide-finder-model').value=${JSON.stringify(model)};document.getElementById('guide-finder-task').value='flash';document.getElementById('guide-finder-task').dispatchEvent(new Event('change',{bubbles:true}));})()`);
   const found=await evaluate('[...document.querySelectorAll(".guide-finder-results>li>a")].map(a=>a.href)');
   assert.equal(found.length,1);assert.equal(new URL(found[0]).hash,'#flash-only-'+model);
   await navigate(new URL(link).pathname+new URL(link).search+new URL(link).hash);
   const state=await evaluate(`(()=>{let h=document.querySelector('#flash-only-${model}');while(h&&!/^H[234]$/.test(h.tagName))h=h.nextElementSibling;return {title:h?.textContent||'',text:document.getElementById('content').innerText,lang:document.documentElement.lang};})()`);
   assert.equal(state.lang,language);assert.ok(state.title.includes(model==='rh850'?'RH850':model==='ra6m3'?'RA6M3':model.toUpperCase()));
   assert.ok(state.text.includes('APP_LIMIT - 4')&&state.text.includes('0xEDB88320'));
   assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth+1'),false,'Wide content fits '+model);
   records.push({model,platform,language,entry:new URL(link).pathname+new URL(link).hash});
  }
  for(const platform of ['RL78','RH850','RA6']){
   await navigate('/slide_boot_loader_for_'+platform+'/porting.html?lang='+language+'#flash-library-workshop');
   // Export the real rendered source range, without unrelated older porting sections.
   await evaluate(`(()=>{const c=document.getElementById('content'),w=document.createTreeWalker(c,NodeFilter.SHOW_COMMENT);let n,start,end;while(n=w.nextNode()){if(n.data.trim()==='FLASH_LIBRARY_WORKSHOP_BEGIN')start=n;if(n.data.trim()==='FLASH_LIBRARY_WORKSHOP_END')end=n;}if(!start||!end)throw Error('Workshop source markers');const r=document.createRange();r.setStartAfter(start);r.setEndBefore(end);const copy=r.cloneContents(),h=document.createElement('h1');h.textContent=${JSON.stringify(platform+' · Flash library / IDE')};c.replaceChildren(h,copy);})()`);
   await preparePdf();
   const result=await call('Page.printToPDF',{printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false,generateTaggedPDF:true});
   const name='FLASH_LIBRARY_WORKSHOP_'+platform+'_'+language+'.pdf',bytes=Buffer.from(result.data,'base64');
   await writeFile(join(out,name),bytes);pdf.push({name,bytes:bytes.length});
   await call('Emulation.setEmulatedMedia',{media:''});
  }
 }
 await navigate('/slide_simple_renesas_isp_tool/index.html?lang=en&task=flash&q=FSL');
 assert.deepEqual(await evaluate('[...document.querySelectorAll(".guide-finder-results>li>a")].map(a=>new URL(a.href).hash)'),['#flash-only-f13'],'Vendor keyword does not leak to other models');
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:1,mobile:false});
 await navigate('/slide_boot_loader_for_RA6/porting.html?lang=zh-Hant#flash-only-ra6m3');
 assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth+1'),false,'Narrow text/table overflow remains contained');
 const shot=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,'workshop-ra6-narrow.png'),Buffer.from(shot.data,'base64'));
 await call('Emulation.setDeviceMetricsOverride',{width:1366,height:900,deviceScaleFactor:1,mobile:false});
 await navigate('/slide_boot_loader_for_RL78/porting.html?lang=en#flash-only-g22');
 const wide=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,'workshop-g22-desktop.png'),Buffer.from(wide.data,'base64'));
 // The RA6 full book includes this changed chapter and retains its formal filenames.
 for(const language of ['zh-Hant','en']){
  await navigate('/slide_boot_loader_for_RA6/print.html?lang='+language);
  assert.ok(await evaluate('!!document.getElementById("porting__flash-only-ra6m3")'));
  await preparePdf();
  const result=await call('Page.printToPDF',{printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false,generateTaggedPDF:true});
  await writeFile(join(out,'RA6_BOOTLOADER_'+language+'.pdf'),Buffer.from(result.data,'base64'));
 }
 await writeFile(join(out,'workshop-results.json'),JSON.stringify({records,pdf,narrow:'PASS',formalBook:'RA6 bilingual exported; no firmware build or board operation'},null,2)+'\n');
 console.log('PASS 12 bilingual model quick-entry journeys, rendered vendor/IDE steps, six workshop PDFs and two RA6 books; narrow layout');
}
