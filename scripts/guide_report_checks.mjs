// Report roundtrips and keyboard entry over the existing owned CDP runner.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
async function key(call,value){for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key:value,code:value,windowsVirtualKeyCode:{Enter:13,Escape:27,Tab:9}[value],...(value==='Enter'&&type==='keyDown'?{text:'\r',unmodifiedText:'\r'}:{})});}
export async function verifyReportReaders({root,call,evaluate,wait,navigate,base,out}){
 const narrowOnly=process.env.WEB_REPORT_NARROW_ONLY==='1';
 const catalog=JSON.parse(await readFile(process.env.WEB_OPT_PROFILE_CATALOG,'utf8'));
 const reports=JSON.parse(await readFile(join(dirname(process.env.WEB_OPT_PROFILE_CATALOG),'../../scripts/guide_report_catalog.json'),'utf8'));
 const records=[],skipped=[];
 for(const row of catalog.rows){
  if(narrowOnly&&row.platform!=='RA6'&&!row.key.startsWith('g16-'))continue;
  const site='slide_boot_loader_for_'+row.platform,bus=row.interface.toLowerCase().replace(' ','-'),model=row.key.split('-')[0];
  const anchor=(row.platform==='RL78'&&bus.startsWith('can')?'rl78-':'')+model+'-'+bus+'-update-measurements';
  const source=await readFile(join(root,site,'experiments.en.md'),'utf8'),marker='<a id="'+anchor+'">',start=source.indexOf(marker);
  assert.ok(start>=0,'Actual experiment entry '+row.key);
  const remaining=source.slice(start+marker.length),next=remaining.search(/<a id="(?:rl78-|rh850-|ra6m3-|f13-|f24-|g16-|g22-)[^"]*update-measurements">/);
  const link=/\[Summary\]\(([^)]+\.html)\)/.exec(next<0?remaining:remaining.slice(0,next));
  if(!link){assert.equal(row.key,'ra6m3-i2c','Only the pending measurement profile has no report');skipped.push({profile:row.key,reason:'No published update measurement'});continue;}
  const path=new URL(link[1],'https://released.github.io/'+site+'/experiments.html').pathname.slice(1);assert.ok(reports.includes(path),'Reviewed report '+row.key);
  for(const lang of ['zh-Hant','en']){
   const width=row.platform==='RA6'||model==='g16'?390:1366;await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<761});
   await navigate('/'+site+'/experiments.html?lang='+lang+'#'+anchor);
   const reportPath='/'+(lang==='en'?path.replace(/\.html$/,'.en.html'):path);
   const href=await evaluate('(()=>{const a=[...document.querySelectorAll("#content a[href]")].find(a=>new URL(a.href).pathname==='+JSON.stringify(reportPath)+');return a&&a.href;})()');assert.ok(href,'Selected-language report '+row.key);
   const destination=new URL(href);assert.equal(destination.searchParams.get('lang'),lang);
   // Map the inspected public URL to the same loopback files without production access.
   await call('Page.navigate',{url:base+destination.pathname+destination.search});
   await wait(()=>evaluate('location.pathname==='+JSON.stringify(reportPath)+'&&document.readyState==="complete"&&!!document.querySelector(".report-page h1")'),'static report');
   assert.equal(await evaluate('document.documentElement.lang'),lang);assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth+1'),false);
   if(width===390){assert.equal(await evaluate('getComputedStyle(document.querySelector(".report-page td")).display'),'block');assert.ok(await evaluate('document.querySelector(".report-page td").getBoundingClientRect().width>300'),'Narrow values retain a readable row width');}
   for(const choice of [lang==='en'?'zh-Hant':'en',lang]){await evaluate('document.querySelector(".guide-language-switch a[lang='+choice+']").click()');await wait(()=>evaluate('document.documentElement.lang==='+JSON.stringify(choice)+'&&!!document.querySelector(".report-page")'),'native language switch');}
   if(row.key==='ra6m3-uart'&&lang==='en'){const {data}=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,'report-en-narrow.png'),Buffer.from(data,'base64'));}
   await evaluate('window.__webTestReady=false;[...document.querySelectorAll(".report-page p a[href]")].find(a=>new URL(a.href).pathname.endsWith(".html")).click()');
   await wait(()=>evaluate('window.__webTestReady&&document.documentElement.lang==='+JSON.stringify(lang)+'&&!location.pathname.includes("/data/")'),'native report return');
   assert.equal(await evaluate('!!document.getElementById(decodeURIComponent(location.hash.slice(1)))'),true);
   records.push({profile:row.key,lang,report:reportPath,parentLink:'inspected and mapped to loopback',switch:'native PASS',return:'native PASS'});
  }
 }
 const keyboard=[];
 for(const path of (narrowOnly?[]:['/slide_boot_loader_for_RL78/porting.html','/slide_boot_loader_for_RH850/porting.html','/slide_boot_loader_for_RA6/porting.html','/slide_simple_renesas_isp_tool/operation.html','/slide_boot_loader_for_RL78/basic_uart_i2c/index.html','/slide_boot_loader_for_RA6/print.html']))for(const width of [1366,390])for(const lang of ['zh-Hant','en']){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<761});await navigate(path+'?lang='+lang);await key(call,'Tab');
  assert.equal(await evaluate('document.activeElement.className'),'skip-link');assert.equal(await evaluate('document.activeElement.textContent'),lang==='en'?'Skip to content':'跳至正文');
  assert.ok(await evaluate('document.activeElement.getBoundingClientRect().top>=0'));
  if(path.includes('RA6/porting')&&width===1366&&lang==='en'){const {data}=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,'skip-en-desktop.png'),Buffer.from(data,'base64'));}
  await key(call,'Enter');assert.equal(await evaluate('document.activeElement.id'),'content');await key(call,'Tab');assert.equal(await evaluate('!!document.activeElement.closest("#content")'),true);
  await call('Emulation.setEmulatedMedia',{media:'print'});assert.equal(await evaluate('getComputedStyle(document.querySelector(".skip-link")).display'),'none');await call('Emulation.setEmulatedMedia',{media:''});
  if(width<761){await evaluate('document.querySelector("#sidebar-toc-btn").focus()');await key(call,'Enter');assert.equal(await evaluate('!!document.activeElement.closest("#sidebar")'),true);await key(call,'Escape');assert.equal(await evaluate('document.activeElement.id'),'sidebar-toc-btn');}
  keyboard.push({path,width,lang,firstTab:'PASS',enterFocus:'PASS',contentTab:'PASS',printHidden:'PASS'});
 }
 await writeFile(join(out,narrowOnly?'results-reports-narrow.json':'results-reports.json'),JSON.stringify({records,skipped,keyboard,narrowOnly},null,2)+'\n');console.log('PASS '+records.length+' report roundtrips and '+keyboard.length+' keyboard/print observations');
}
