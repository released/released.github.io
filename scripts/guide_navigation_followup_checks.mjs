// Actual reading journeys for profile identity, shared results and extracted references.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

export async function verifyNavigationFollowup({call,evaluate,wait,navigate,out,data}){
 const journeys=[],results=[];
 for(const language of ['zh-Hant','en']){
  for(const profile of data.profiles){
   const route=new URL(profile.routes.metadata,'https://released.github.io');
   await navigate(route.pathname+'?lang='+language+'&mcu='+profile.model+'&bus='+profile.bus+route.hash);
   const sidebar=await evaluate(`(()=>{const a=[...document.querySelectorAll('#sidebar .guide-chapters a')].find(a=>new URL(a.href).pathname.endsWith('/architecture.html'));return a&&a.href;})()`);
   assert.ok(sidebar,'Visible architecture chapter');
   const target=new URL(sidebar);
   assert.equal(target.searchParams.get('mcu'),profile.model,'Sidebar keeps the selected model');
   assert.equal(target.searchParams.get('bus'),profile.bus,'Sidebar keeps the selected interface');
   assert.equal(target.searchParams.get('lang'),language);
   await evaluate(`document.querySelector('#sidebar .guide-chapters a[href="'+${JSON.stringify(sidebar)}+'"]').click()`);
   await wait(()=>evaluate('window.__webTestReady&&location.pathname.endsWith("/architecture.html")&&!!document.querySelector(".guide-reading-context")'),'selected sidebar chapter '+profile.key);
   assert.equal(await evaluate('document.getElementById("guide-finder-model").value'),profile.model);
   assert.equal(await evaluate('document.getElementById("guide-finder-bus").value'),profile.bus);
   const other=language==='en'?'zh-Hant':'en';
   await evaluate(`document.querySelector('.guide-language-switch a[lang="${other}"]').click()`);
   await wait(()=>evaluate('window.__webTestReady&&document.documentElement.lang==="'+other+'"'),'selected chapter language');
   assert.equal(await evaluate('document.getElementById("guide-finder-model").value'),profile.model);
   assert.equal(await evaluate('document.getElementById("guide-finder-bus").value'),profile.bus);
   const opposite=profile.platform==='RL78'?'RH850':'RL78';
   const cross=await evaluate(`(()=>{const a=[...document.querySelectorAll('#content a')].find(a=>new URL(a.href).pathname==='/slide_boot_loader_for_${opposite}/architecture.html'&&!a.hash);return a&&a.href;})()`);
   assert.ok(cross,'Existing family counterpart link');
   assert.equal(new URL(cross).searchParams.get('mcu'),null,'Generic incompatible family does not inherit the selection');
   journeys.push({profile:profile.key,language,sidebar:target.pathname,locale:other,crossFamily:'CLEARED'});
  }
  for(const bus of ['uart','i2c','xmodem']){
   await navigate('/slide_simple_renesas_isp_tool/index.html?lang='+language+'&bus='+bus+'&task=wiring');
   const rows=await evaluate('[...document.querySelectorAll(".guide-finder-results>li>a")].map(a=>({label:a.textContent,href:a.href}))');
   assert.deepEqual(rows.map(r=>new URL(r.href).searchParams.get('mcu')).sort(),data.models.map(m=>m.id).sort());
   assert.ok(rows.every(r=>new URL(r.href).searchParams.get('bus')===bus));
   results.push({language,bus,models:rows.length});
  }
  for(const model of data.models){
   await navigate('/slide_boot_loader_for_'+model.platform+'/serial-device.html?lang='+language+'&mcu='+model.id+'&bus=uart#guide-serial-device-5');
   await wait(()=>evaluate('window.__webTestReady&&location.pathname.endsWith("/serial-protocol.html")&&!!document.getElementById("guide-serial-device-5")'),'legacy packet bookmark '+model.id);
   assert.equal(await evaluate('document.getElementById("guide-finder-model").value'),model.id);
   assert.equal(await evaluate('document.getElementById("guide-finder-bus").value'),'uart');
  }
 }
 for(const language of ['zh-Hant','en']){
  await navigate('/slide_boot_loader_for_RH850/serial-device.html?lang='+language+'&mcu=rh850&bus=uart#serial-status-codes');
  await wait(()=>evaluate('window.__webTestReady&&location.pathname==="/slide_boot_loader_for_RL78/serial-protocol.html"&&!!document.getElementById("serial-status-codes")'),'cross-guide legacy Status bookmark');
  assert.equal(await evaluate('document.getElementById("guide-finder-model").value'),'rh850');
  assert.equal(await evaluate('document.getElementById("guide-finder-bus").value'),'uart');
 }
 await writeFile(join(out,'navigation-followup.json'),JSON.stringify({complete:false,stage:'Profile, locale and legacy journeys passed',journeys},null,2)+'\n');
 for(const [width,language,name] of [[1366,'en','serial-protocol-en-1366.png'],[390,'zh-Hant','serial-protocol-zh-390.png']]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  await navigate('/slide_boot_loader_for_RL78/serial-protocol.html?lang='+language+'&mcu=f24&bus=uart#guide-serial-device-5');
  assert.ok(await evaluate('document.querySelector("#content table").textContent.includes("0..1")'));
  assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth+1'),false,'Extracted reference remains within the viewport');
  const shot=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,name),Buffer.from(shot.data,'base64'));
 }
 await navigate('/slide_simple_renesas_isp_tool/index.html?lang=zh-Hant&bus=uart&task=wiring');
 const shot=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,'wiring-all-models-390.png'),Buffer.from(shot.data,'base64'));
 for(const query of ['XMODEM-CRC128','XMODEM CRC128']){
  await navigate('/slide_simple_renesas_isp_tool/index.html?lang=en&task=packets&q='+encodeURIComponent(query));
  const models=await evaluate('[...document.querySelectorAll(".guide-finder-results>li>a")].map(a=>new URL(a.href).searchParams.get("mcu"))');
  assert.deepEqual([...new Set(models)].sort(),data.models.map(m=>m.id).sort(),'Literal protocol spelling finds every applicable model');
 }
 for(const query of ['EBASE','INTBP']){
  await navigate('/slide_simple_renesas_isp_tool/index.html?lang=en&task=metadata&q='+query);
  const urls=await evaluate('[...document.querySelectorAll(".guide-finder-results>li>a")].map(a=>a.href)');
  assert.equal(urls.length,1);assert.equal(new URL(urls[0]).searchParams.get('mcu'),'rh850');
 }
 await call('Emulation.setDeviceMetricsOverride',{width:1366,height:900,deviceScaleFactor:1,mobile:false});
 const legacyProfileBookmarks=data.models.length*2;
 const result={complete:true,sidebarAndLocaleJourneys:journeys.length,legacyProfileBookmarks,sharedResults:results,wideNarrow:'PASS',literalTerms:'PASS',journeys};
 await writeFile(join(out,'navigation-followup.json'),JSON.stringify(result,null,2)+'\n');
 console.log('PASS '+journeys.length+' selected sidebar/locale journeys, '+legacyProfileBookmarks+' legacy profile bookmarks, '+data.models.length+'-model shared wiring results and literal-term native checks');
}
