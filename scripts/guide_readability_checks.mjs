// Actual reader journeys for the accepted serial/report/term task boundaries.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
export async function verifyReadability({call,evaluate,wait,navigate,out}){
 const records=[];let profileContexts=0,topicCases=0;
 const tool='/slide_simple_renesas_isp_tool/';
 async function choose(model,bus,task,query=''){
  await evaluate(`(()=>{for(const [key,value] of Object.entries(${JSON.stringify({model,bus,task,query})}))document.getElementById('guide-finder-'+key).value=value;document.getElementById('guide-finder-task').dispatchEvent(new Event('change',{bubbles:true}));})()`);
  return evaluate('[...document.querySelectorAll(".guide-finder-results>li>a")].map(a=>({name:a.textContent,href:a.href}))');
 }
 for(const language of ['zh-Hant','en']){
  await navigate(tool+'index.html?lang='+language);
  const catalogue=await evaluate('window.webGuideFinderCatalog');
  for(const topic of catalogue.topics){
   const found=await choose(topic.model,'',topic.task,topic.evidence);assert.equal(found.length,1);
   const url=new URL(found[0].href);assert.equal(url.pathname+url.hash,topic.url);assert.equal(url.searchParams.get('bus'),null);
   assert.equal(found[0].name,catalogue.models.find(m=>m.id===topic.model).label+' · '+topic[language==='en'?'en':'zh']);
   topicCases++;
  }
  assert.equal((await choose('rh850','i2c','wiring','J21')).length,0);
  assert.equal((await choose('ra6m3','can','wiring','J16')).length,0);
  const api=await choose('','','flash','R_RFD_Init');assert.equal(api.length,2);
  for(const profile of catalogue.profiles.filter(p=>['uart','i2c','xmodem'].includes(p.bus))){
   await navigate(tool+profile.bus+'.html?lang='+language+'&mcu='+profile.model+'&bus='+profile.bus);
   const href=await evaluate(`([...document.querySelectorAll('#content a[href]')].find(a=>new URL(a.href).pathname===${JSON.stringify(tool+'serial-app-update.html')}&&new URL(a.href).hash==='#serial-app-update')||{}).href`);
   assert.ok(href,'Direct update task from '+profile.key);
   const url=new URL(href);assert.equal(url.searchParams.get('mcu'),profile.model);assert.equal(url.searchParams.get('bus'),profile.bus);
   profileContexts++;
  }
  // Activate a real operation link and observe the completed reader.
  await evaluate(`([...document.querySelectorAll('#content a[href]')].find(a=>new URL(a.href).pathname===${JSON.stringify(tool+'serial-app-update.html')}&&new URL(a.href).hash==='#serial-app-update')).click()`);
  await wait(()=>evaluate('location.pathname==='+JSON.stringify(tool+'serial-app-update.html')+'&&window.__webTestReady&&document.readyState==="complete"'),'Focused update task');
  assert.equal(await evaluate('document.documentElement.lang'),language);
  assert.ok(await evaluate('!!document.getElementById("serial-recovery-guidance")&&!document.getElementById("serial-device-diagnostics")&&!document.getElementById("4-i2c-master")'));
  for(const [old,anchor,site,page] of [
   ['serial-isp','serial-rl78-wiring',tool,'serial-wiring'],
   ['serial-isp','serial-app-update',tool,'serial-app-update'],
   ['serial-isp','serial-device-diagnostics',tool,'serial-diagnostics'],
   ['serial-isp','4-i2c-master',tool,'i2c-reference'],
   ['reports-and-recovery','tool-preflight',tool,'operation'],
   ['status-and-reports','tool-com-hints',tool,'operation'],
   ['reports-and-recovery','mcu-can-device-健康回覆與唯讀驗證','/slide_boot_loader_for_RL78/','reference']]){
   await navigate(tool+old+'.html?lang='+language+'#'+encodeURIComponent(anchor));
   assert.equal(await evaluate('location.pathname'),site+page+'.html');
   assert.equal(await evaluate('document.documentElement.lang'),language);
   assert.ok(await evaluate('!!document.getElementById('+JSON.stringify(anchor)+')'),'Actual legacy anchor '+anchor);
   records.push({old,anchor,page,language});
  }
  await navigate(tool+'serial-isp.html?lang='+language);
  const hrefs=await evaluate('[...document.querySelectorAll("#content a[href]")].map(a=>a.href)');
  for(const family of ['RL78','RH850','RA6'])assert.ok(hrefs.some(h=>new URL(h).pathname.startsWith('/slide_boot_loader_for_'+family+'/')));
  await navigate(tool+'reports-and-recovery.html?lang='+language);
  await evaluate(`([...document.querySelectorAll('#content a[href]')].find(a=>new URL(a.href).pathname==='/slide_boot_loader_for_RL78/reference.html'&&new URL(a.href).hash==='#can-health-reference')).click()`);
  await wait(()=>evaluate('location.pathname==="/slide_boot_loader_for_RL78/reference.html"&&window.__webTestReady&&!!document.getElementById("can-health-reference")'),'Report technical lookup link');
  assert.equal(await evaluate('document.documentElement.lang'),language);
 }
 for(const [width,page,language] of [[1366,'serial-isp','en'],[390,'serial-wiring','zh-Hant'],[1366,'reports-and-recovery','zh-Hant']]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  await navigate(tool+page+'.html?lang='+language);
  assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth+1'),false,'Reader root width');
  await evaluate('document.querySelector(".skip-link").focus()');
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
  await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
  await wait(()=>evaluate('document.activeElement.id==="content"'),'Skip-to-content focus');
  const image=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,'readability-'+page+'-'+width+'.png'),Buffer.from(image.data,'base64'));
 }
 await call('Emulation.setEmulatedMedia',{media:'print'});
 assert.equal(await evaluate('getComputedStyle(document.querySelector(".guide-finder")).display'),'none');
 await call('Emulation.setEmulatedMedia',{media:''});
 await writeFile(join(out,'readability-browser.json'),JSON.stringify({records,profileContexts,topicCases,widths:[1366,390],keyboardFocus:'PASS',print:'PASS'},null,2)+'\n');
 console.log('PASS readability: '+profileContexts+' serial profile/locale contexts,'+topicCases+' concrete topic results, '+records.length+' legacy journeys, actual update activation and width/focus/print checks');
}
