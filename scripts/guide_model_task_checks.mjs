// Native finder semantics for model-level tasks and neighboring profile tasks.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
export async function verifyModelTasks({call,evaluate,wait,navigate,out}){
 const records=[];
 let packetControls=0;
 for(const language of ['zh-Hant','en']){
  await navigate('/slide_simple_renesas_isp_tool/index.html?lang='+language);
  const data=await evaluate('window.webGuideFinderCatalog');
  async function select(model,bus,task,query=''){
   await evaluate(`(()=>{for(const [key,value] of Object.entries(${JSON.stringify({model,bus,task,query})}))document.getElementById('guide-finder-'+key).value=value;document.getElementById('guide-finder-task').dispatchEvent(new Event('change',{bubbles:true}));})()`);
   return evaluate('[...document.querySelectorAll(".guide-finder-results>li>a")].map(a=>({text:a.textContent,href:a.href}))');
  }
  for(const model of data.models)for(const task of ['flash','partition']){
   const title=data.tasks.find(t=>t.id===task)[language==='en'?'en':'zh'];
   for(const bus of ['',...data.profiles.filter(p=>p.model===model.id).map(p=>p.bus)]){
    const result=await select(model.id,bus,task);assert.equal(result.length,1);
    assert.equal(result[0].text,model.label+' · '+title,'Native model-level result label');
    const url=new URL(result[0].href);
    assert.equal(url.searchParams.get('bus'),bus||null,'Native destination must not invent an interface');
    assert.equal(url.searchParams.get('mcu'),model.id);assert.equal(url.searchParams.get('lang'),language);
    records.push({model:model.id,bus,task,language,label:result[0].text,path:url.pathname+url.search+url.hash});
   }
  }
  for(const profile of data.profiles){
   const result=await select(profile.model,profile.bus,'packets');
   assert.ok(result[0].text.includes(' · '+profile.busLabel+' · '),'Packet task retains the real interface');
   assert.equal(new URL(result[0].href).searchParams.get('bus'),profile.bus);
   packetControls++;
  }
  await select('ra6m3','can','flash');assert.equal(await evaluate('document.querySelectorAll(".guide-finder-results>li>a").length'),0);
  await select('f24','','flash');
  await evaluate('document.querySelector(".guide-finder-results>li>a").click()');
  await wait(()=>evaluate('location.pathname==="/slide_boot_loader_for_RL78/flash-library-f24.html" && document.readyState==="complete" && window.__webTestReady'),'Model task result activation');
  // Full-document navigate observes the final reader after the result activation.
  const path=await evaluate('location.pathname+location.search+location.hash');await navigate(path);
  assert.equal(await evaluate('document.getElementById("guide-finder-bus").value'),'','All-interface choice survives arrival');
 }
 for(const [width,language,model] of [[1366,'en','rh850'],[390,'zh-Hant','g22']]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  await navigate('/slide_simple_renesas_isp_tool/index.html?lang='+language+'&mcu='+model+'&task=flash');
  await evaluate('document.querySelector(".guide-finder").scrollIntoView()');
  assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth+1'),false,'Model-label width');
  const shot=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,'model-task-'+width+'.png'),Buffer.from(shot.data,'base64'));
 }
 await writeFile(join(out,'task-model-results.json'),JSON.stringify({records,nativeModelCases:records.length,packetControls,languages:2,widths:[1366,390]},null,2)+'\n');
 console.log('PASS native finder: '+records.length+' model-task filter/locale cases,'+packetControls+' packet controls, arrival context and desktop/narrow labels');
}
