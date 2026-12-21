// Focused finder and navigation observations in the existing owned CDP runner.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {verifyNavigationFollowup} from './guide_navigation_followup_checks.mjs';
let failure='';
export async function findabilityResponse(path,root){
 if(path!=='/assets/guide-finder-data.js'||!failure)return null;
 if(failure==='missing')return {type:'text/javascript',body:'/* controlled missing catalogue */'};
 const text=await readFile(join(root,'assets/guide-finder-data.js'),'utf8');
 const data=JSON.parse(text.slice('window.webGuideFinderCatalog = '.length).trim().replace(/;$/,''));
 if(failure==='version')data.revision='0'.repeat(64);
 else data.profiles[0].routes.flow='https://invalid.example/escape';
 return {type:'text/javascript',body:'window.webGuideFinderCatalog = '+JSON.stringify(data)+';'};
}
export async function verifyFindability({root,call,evaluate,wait,navigate,out,baseline=false}){
 await navigate('/slide_simple_renesas_isp_tool/downloads.html?lang=en#sample-repositories-ra6');
 const tree=await call('Accessibility.getFullAXTree');
 const links=tree.nodes.filter(n=>n.role?.value==='link').map(n=>n.name?.value||'');
 if(baseline){
  const result={baseline:true,shortBootNames:links.filter(n=>n==='Boot').length,shortAppNames:links.filter(n=>n==='App').length,links:links.filter(n=>/Boot|App/.test(n))};
  assert.ok(result.shortBootNames>1&&result.shortAppNames>1,'Actual ambiguous standalone link names');
  await writeFile(join(out,'results-findability-baseline.json'),JSON.stringify(result,null,2)+'\n');
  console.log('OBSERVED baseline AX link names: Boot='+result.shortBootNames+', App='+result.shortAppNames);
  return;
 }
 assert.ok(links.some(n=>n==='RA6M3 I2C Boot source'),'Qualified role name');
 const data=await evaluate('window.webGuideFinderCatalog');
 await verifyNavigationFollowup({root,call,evaluate,wait,navigate,out,data});
 await navigate('/slide_simple_renesas_isp_tool/downloads.html?lang=en#sample-repositories-ra6');
 const records=[],contexts=[];
 await call('Network.setCacheDisabled',{cacheDisabled:true});
 async function set(model,bus,task,query=''){
  await evaluate(`(()=>{for(const [key,value] of Object.entries(${JSON.stringify({model,bus,task,query})})){document.getElementById('guide-finder-'+key).value=value;}document.getElementById('guide-finder-task').dispatchEvent(new Event('change',{bubbles:true}));})()`);
 }
 for(const language of ['zh-Hant','en']){
  for(const profile of data.profiles){
   await navigate('/slide_boot_loader_for_'+profile.platform+'/index.html?lang='+language);
   assert.equal(await evaluate('document.querySelector(".guide-finder").open'),true,'Home finder visible in both languages');
   for(const task of data.tasks){
    await set(profile.model,profile.bus,task.id);
    const result=await evaluate('({status:document.querySelector(".guide-finder-status").textContent,links:[...document.querySelectorAll(".guide-finder-results>li>a")].map(a=>a.href)})');
    assert.equal(result.links.length,1,profile.key+' '+task.id+' '+result.status);
    const url=new URL(result.links[0]),expected=new URL(profile.routes[task.id],'https://released.github.io');
    assert.equal(url.pathname+url.hash,expected.pathname+expected.hash);assert.equal(url.searchParams.get('lang'),language);
    records.push({profile:profile.key,language,task:task.id,path:url.pathname+url.hash});
   }
   await set(profile.model,profile.bus,'packets');
   const href=await evaluate('document.querySelector(".guide-finder-results>li>a").href');
   await evaluate('document.querySelector(".guide-finder-results>li>a").click()');
   await wait(()=>evaluate('document.readyState==="complete"&&window.__webTestReady&&!!document.querySelector(".guide-reading-context")'),'selected shared packet '+profile.key);
   const context=await evaluate('({text:document.querySelector(".guide-reading-context").textContent,back:document.querySelector(".guide-reading-context a").href,language:document.documentElement.lang})');
   assert.ok(context.text.includes(profile.label)&&context.text.includes(profile.busLabel));
   assert.equal(context.language,language);
   const back=new URL(context.back),expected=new URL(profile.routes.examples,'https://released.github.io');
   assert.equal(back.pathname+back.hash,expected.pathname+expected.hash);
   await evaluate('document.querySelector(".guide-reading-context a").click()');
   await wait(()=>evaluate('window.__webTestReady&&!!document.querySelector("#content h1")&&location.hash==='+JSON.stringify(expected.hash)),'profile return '+profile.key);
   assert.equal(await evaluate('document.getElementById("guide-finder-model").value'),profile.model);
   assert.equal(await evaluate('document.getElementById("guide-finder-bus").value'),profile.bus);
   contexts.push({profile:profile.key,language,packet:new URL(href).pathname+new URL(href).hash,back:back.pathname+back.hash});
  }
  await navigate('/slide_simple_renesas_isp_tool/downloads.html?lang='+language);
  const ax=await call('Accessibility.getFullAXTree');
  const names=ax.nodes.filter(n=>n.role?.value==='link').map(n=>n.name?.value||'');
  for(const profile of data.profiles)for(const role of Object.keys(profile.repositories)){
   const suffix=role==='transfer'?'Transfer':role==='boot'?'Boot':'App';
   assert.ok(names.includes(profile.label+' '+profile.busLabel+' '+suffix+' '+(language==='en'?'source':'原始碼')),'Actual qualified AX role '+profile.key+' '+role);
  }
 }
 await navigate('/slide_simple_renesas_isp_tool/index.html?lang=en');
 await set('ra6m3','can','examples');
 assert.equal(await evaluate('document.querySelectorAll(".guide-finder-results li").length'),0);
 assert.match(await evaluate('document.querySelector(".guide-finder-status").textContent'),/does not provide/);
 await set('g16','can-fd','examples');
 assert.equal(await evaluate('document.querySelectorAll(".guide-finder-results li").length'),0);
 await set('f24','i2c','wiring','zzzz-no-matching-entry');
 assert.equal(await evaluate('document.querySelectorAll(".guide-finder-results li").length'),0);
 await set('f24','i2c','wiring');
 await call('Emulation.setDeviceMetricsOverride',{width:1366,height:900,deviceScaleFactor:1,mobile:false});
 await evaluate('document.getElementById("guide-finder-query").focus()');
 await call('Input.insertText',{text:'PIn assignment'});
 assert.equal(await evaluate('document.querySelectorAll(".guide-finder-results li").length'),1,'Native keyword input');
 await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
 await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
 assert.ok(await evaluate('document.activeElement.id==="guide-finder-query"'),'Enter filters without activating a destination');
 const state=await evaluate('location.search');
 await evaluate(`document.querySelector(${JSON.stringify('.guide-language-switch a[lang="zh-Hant"]')}).click()`);
 await wait(()=>evaluate('window.__webTestReady&&document.documentElement.lang==="zh-Hant"'),'finder locale switch');
 assert.equal(await evaluate('document.getElementById("guide-finder-query").value'),'PIn assignment');
 assert.equal(await evaluate('document.getElementById("guide-finder-model").value'),'f24');
 assert.equal(await evaluate('document.querySelectorAll(".guide-finder-results li").length'),1);
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:1,mobile:false});
 await evaluate('document.querySelector(".guide-finder").scrollIntoView()');
 assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth+1'),false,'Narrow document width');
 const size=await evaluate('[...document.querySelectorAll(".guide-finder input,.guide-finder select,.guide-finder button")].map(n=>({width:n.getBoundingClientRect().width,height:n.getBoundingClientRect().height}))');
 assert.ok(size.every(s=>s.height>=44&&s.width>40&&s.width<=390));
 let shot=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,'finder-zh-narrow.png'),Buffer.from(shot.data,'base64'));
 await call('Emulation.setDeviceMetricsOverride',{width:1366,height:900,deviceScaleFactor:1,mobile:false});
 await navigate('/slide_simple_renesas_isp_tool/index.html?lang=en&mcu=f24&bus=i2c&task=wiring&q=pin');
 shot=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,'finder-en-desktop.png'),Buffer.from(shot.data,'base64'));
 await call('Emulation.setEmulatedMedia',{media:'print'});
 assert.equal(await evaluate('getComputedStyle(document.querySelector(".guide-finder")).display'),'none');
 await call('Emulation.setEmulatedMedia',{media:''});
 await navigate('/slide_simple_renesas_isp_tool/index.html?lang=en&mcu=../../bad&bus=invalid&task=wrong&q='+encodeURIComponent('<img onerror=alert(1)>'));
 assert.match(await evaluate('document.querySelector(".guide-finder-status").textContent'),/Invalid filter/);
 assert.equal(await evaluate('document.querySelectorAll(".guide-finder img").length'),0,'Query remains text');
 for(const kind of ['missing','version','route']){
  failure=kind;
  try{
   await navigate('/slide_boot_loader_for_RA6/index.html?lang=en');
   assert.ok(await evaluate('!!document.querySelector(".guide-finder-notice")&&!!document.querySelector("#content h1")'));
   assert.equal(await evaluate('document.querySelectorAll(".guide-finder-results a").length'),0,'Unavailable metadata never creates routes');
  }finally{failure='';}
 }
 const roleNames=data.profiles.reduce((sum,p)=>sum+Object.keys(p.repositories).length,0)*2;
 const result={profiles:data.profiles.length,languages:2,controlCases:records.length,packetRoundtrips:contexts.length,roleNames,keyboard:'PASS',localeState:state,narrow:'PASS',print:'HIDDEN',unsupported:'NO RESULTS',invalidInput:'REJECTED',missingVersionAndRoute:'STATIC READER PRESERVED',records,contexts};
 await writeFile(join(out,'results-findability.json'),JSON.stringify(result,null,2)+'\n');
 console.log('PASS '+records.length+' native DOM filter cases, '+contexts.length+' shared-packet roundtrips,'+roleNames+' AX role names, keyboard/locale/narrow/print and failure controls');
}
