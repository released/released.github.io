import {renderTaskDocument} from './guide_task_checks.mjs';
// Focused guide regressions run inside the existing owned Chromium harness.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {dynamicTestShell} from './static_rollout_checks.mjs';

const english='# Guide\n\n## Inserted\n\n## Existing\n';
const previousEnglish='# Guide\n\n## Existing\n';
const chinese='# 指南\n\n## 新增標題\n\n## 既有標題\n';
const previousChinese='# 指南\n\n## 既有標題\n';
const digest=text=>createHash('sha256').update(text).digest('hex');
let recoveryRequests=0;
const runtimeFailures=new Map();
export function missingRuntimeResponse(url,bytes){
 if(!url.searchParams.has('missing-runtime'))return bytes;
 const source=bytes.toString('utf8');
 if(!source.includes('data-language-page=')||!source.includes('src="/assets/guide-language.js"'))return bytes;
 const key=url.pathname+'?'+url.searchParams.toString(),count=(runtimeFailures.get(key)||0)+1;
 runtimeFailures.set(key,count);
 return count===1?Buffer.from(source.replace('src="/assets/guide-language.js"','src="/__missing-guide-language.js"')):bytes;
}

export async function verifyGuideMaintenance({call,evaluate,wait,navigate,base,out}){
 const records=[];
 for(const path of ['/slide_boot_loader_for_RL78/index.html','/slide_boot_loader_for_RH850/index.html','/slide_boot_loader_for_RA6/index.html','/slide_simple_renesas_isp_tool/index.html','/slide_boot_loader_for_RL78/basic_uart_i2c/index.html'])for(const width of [1366,390])for(const lang of ['zh-Hant','en']){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<761});
  await call('Page.navigate',{url:base+path+'?lang='+lang+'&missing-runtime='+width});
  await wait(()=>evaluate('!!document.querySelector(".render-error button")'),'missing language runtime');
  const state=await evaluate('({lang:document.documentElement.lang,text:document.querySelector(".render-error").textContent,button:document.querySelector(".render-error button").textContent,headings:document.querySelectorAll("#content h1").length,source:document.querySelector(".render-error a").href,md:performance.getEntriesByType("resource").filter(r=>new URL(r.name).pathname.endsWith(".md")).length,overflow:document.documentElement.scrollWidth>innerWidth+1})');
  assert.equal(state.lang,lang);assert.equal(state.headings,0);assert.equal(state.md,0,'No unverified Markdown fetch');assert.equal(state.overflow,false);
  assert.equal(state.button,lang==='en'?'Reload':'重新載入');assert.ok(state.source.endsWith('.md'));
  assert.ok(state.text.includes(lang==='en'?'language component':'語言元件'));
  if(path.includes('RA6')&&width===390){const {data}=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,'runtime-unavailable-'+lang+'.png'),Buffer.from(data,'base64'));}
  await evaluate('document.querySelector(".render-error button").focus()');await key(call,'Enter');
  await wait(()=>evaluate('window.__webTestReady&&!!document.querySelector("#content h1")&&!document.querySelector(".render-error")'),'explicit runtime reload recovery');
  assert.equal(await evaluate('document.documentElement.lang'),lang);
  records.push({path,width,lang,missing:'reported before Markdown fetch',reload:'PASS'});
 }
 await navigate('/index.html?lang=en&missing-runtime=1');
 assert.equal(await evaluate('document.body.hasAttribute("data-language-page")'),false,'Generic reader control');
 records.push({path:'/index.html',genericReader:'PASS'});
 await writeFile(join(out,'results-maintenance.json'),JSON.stringify({records},null,2)+'\n');
 console.log('PASS missing language runtime, explicit recovery and generic reader: '+records.length+' observations');
}
export async function verifyLanguageMetadataBoundary(){
 const source=await readFile(new URL('../assets/guide-language.js',import.meta.url),'utf8');
 for(const config of [undefined,{}, {pages:{}}]){
  const context={window:{webGuideLocales:config},document:{body:{getAttribute:()=> 'missing.md'},documentElement:{}},location:{href:'https://example.test/guide.html?lang=en'},URL};
  vm.runInNewContext(source,context);
  assert.equal(context.window.webGuideLanguage.contentHash,null,'Absent metadata remains a closed validation state');
  assert.equal(context.document.documentElement.lang,'en','Failure state uses the requested language');
 }
 return 3;
}
export async function optimizationResponse(path,root){
 if(path==='/__opt-content.en.md')return {type:'text/plain',body:english};
 if(path==='/__opt-content.md')return {type:'text/plain',body:chinese};
 if(!/^\/__opt-(?:skew|ok|recover|missing)\.html$/.test(path))return null;
 const fresh=path==='/__opt-ok.html'||(path==='/__opt-recover.html'&&++recoveryRequests>1);
 const page={english:'__opt-content.en.md',title:'Guide',description:'Guide',
  headings:fresh?['指南','新增標題','既有標題']:['指南','既有標題'],
  source_sha256:digest(fresh?chinese:previousChinese),english_sha256:digest(fresh?english:previousEnglish)};
 const metadata={schema:1,guideRoots:[],navigation:{},pages:path==='/__opt-missing.html'?{}:{'__opt-content.md':page}};
 let shell=dynamicTestShell(await readFile(join(root,'slide_boot_loader_for_RA6/index.html'),'utf8'));
 shell=shell.replace(/data-language-page="[^"]*"/,'data-language-page="__opt-content.md"')
  .replace(/data-markdown="[^"]*"/,'data-markdown="__opt-content.md"')
  .replace(/<script[^>]*src="[^"]*guide-routes\.js"[^>]*><\/script>/g,'')
  .replace(/<!-- GUIDE_LANGUAGE_SCRIPTS_BEGIN -->[^]*?<!-- GUIDE_LANGUAGE_SCRIPTS_END -->/,
   '<script>window.webGuideLocales='+JSON.stringify(metadata)+'</script><script src="/assets/guide-language.js"></script>');
 return {type:'text/html',body:shell};
}

export async function verifyGuideOptimization({root,call,evaluate,wait,navigate,pause,base,out,baseline=false}){
 const records=[];
 if(!baseline)records.push({case:'R4 metadata boundary',controls:await verifyLanguageMetadataBoundary()});
 const fast=process.env.WEB_OPT_FAST==='1';
 await call('Page.navigate',{url:base+'/__opt-skew.html?lang=en'});
 if(baseline){
  await wait(()=>evaluate('!!document.querySelector("#content h2")'),'baseline skew rendering');
  const observed=await evaluate('({id:document.querySelector("#content h2").id,text:document.querySelector("#content h2").textContent})');
  assert.equal(observed.text,'Inserted');assert.equal(observed.id,'既有標題');
  records.push({case:'R4 baseline',outcome:'REPRODUCED',observed});
 }else{
  for(const lang of ['en','zh-Hant']){
   if(lang!=='en')await call('Page.navigate',{url:base+'/__opt-skew.html?lang='+lang});
   await wait(()=>evaluate('!!document.querySelector(".render-error button")'),'version mismatch '+lang);
   assert.equal(await evaluate('document.querySelectorAll("#content h1,#content h2").length'),0,'Reject before heading allocation');
   records.push({case:'R4 skew',lang,outcome:'rejected before rendering'});
   await navigate('/__opt-ok.html?lang='+lang);
   assert.equal(await evaluate('document.querySelectorAll("#content h2").length'),2,'Matching metadata renders');
   assert.equal(await evaluate('document.querySelector("#content h2").id'),'新增標題','Stable translated ID');
  }
  await call('Page.navigate',{url:base+'/__opt-recover.html?lang=en'});
  await wait(()=>evaluate('!!document.querySelector(".render-error button")'),'recoverable mismatch');
  await evaluate('document.querySelector(".render-error button").focus()');
  await key(call,'Enter');
  await wait(()=>evaluate('window.__webTestReady&&!!document.querySelector("#content h2")&&!document.querySelector(".render-error")'),'explicit reload recovers');
  await call('Page.navigate',{url:base+'/__opt-missing.html?lang=en'});
  await wait(()=>evaluate('!!document.querySelector(".render-error button")'),'missing page metadata rejected');
  assert.equal(await evaluate('document.documentElement.lang'),'en','Recovery message retains the requested language');
  assert.equal(await evaluate('document.querySelectorAll("#content h1,#content h2").length'),0,'Missing metadata cannot bypass version validation');
  records.push({case:'R4 missing page metadata',outcome:'rejected before rendering'});
  for(const path of ['/slide_simple_renesas_isp_tool/index.html','/slide_simple_renesas_isp_tool/operation.html','/slide_boot_loader_for_RL78/basic_uart_i2c/index.html'])for(const lang of ['zh-Hant','en']){
   await navigate(path+'?lang='+lang);
   assert.equal(await evaluate('document.documentElement.lang'),lang,'Shared Tool/Basic language runtime');
   records.push({case:'R4 shared-reader positive',path,lang});
  }
  const rows=JSON.parse(await readFile(process.env.WEB_OPT_PROFILE_CATALOG,'utf8')).rows;
  for(const row of rows.filter(row=>!fast&&(!process.env.WEB_OPT_PROFILE_FILTER||row.key===process.env.WEB_OPT_PROFILE_FILTER)))for(const lang of ['zh-Hant','en']){
   const root='/slide_boot_loader_for_'+row.platform+'/';
   const page={'CAN':'can-device','CAN FD':'can-fd-device','UART':'uart-device','I2C':'i2c-device','Xmodem':'xmodem-device'}[row.interface];
   await navigate(root+page+'.html?lang='+lang);
   await activate(call,evaluate,wait,'#porting-profile-'+row.key);
   await wait(()=>evaluate('location.pathname.endsWith("/project-integration.html")&&!!document.getElementById('+JSON.stringify('porting-profile-'+row.key)+')'),'selected profile');
   await activate(call,evaluate,wait,'#project-integration-walkthrough');
   const common=await evaluate('(()=>{const h=document.getElementById("project-integration-walkthrough");let n=h.nextElementSibling,text="";while(n&&n.id!=="profile-porting-paths"){text+=n.innerText||"";n=n.nextElementSibling;}return text;})()');
   assert.ok(!/IspRuntimePoll\(\)|RuntimePoll\(\)|IspProjectPoll\(\)/.test(common),'Common steps do not select another interface');
   await activate(call,evaluate,wait,'#porting-profile-'+row.key);
   const table=await evaluate('(()=>{let n=document.getElementById('+JSON.stringify('porting-profile-'+row.key)+').nextElementSibling;while(n&&n.tagName!=="TABLE")n=n.nextElementSibling;return n.innerText;})()');
   assert.ok(table.includes(row.project),'Selected Boot preserved '+row.key);
   await activate(call,evaluate,wait,'#enter-profile-'+row.key);
   await wait(()=>evaluate('!!document.getElementById('+JSON.stringify('enter-profile-'+row.key)+')'),'App return owner');
   records.push({case:'R1 full common-step roundtrip',profile:row.key,lang});
   console.log('PASS selected-interface roundtrip '+row.key+' '+lang);
  }
  for(const width of [390,760,761,1366])for(const lang of ['zh-Hant','en']){
   await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<761});
   await navigate('/slide_boot_loader_for_RA6/project-integration.html?lang='+lang);
   await evaluate('document.documentElement.style.scrollBehavior="auto";scrollTo(0,0)');await pause(100);
   assert.equal(await evaluate('document.getElementById("back-to-top").tabIndex'),-1,'Hidden control is not tabbable');
   await evaluate('document.getElementById("sidebar-toc-btn").focus()');await key(call,'Tab');
   assert.notEqual(await evaluate('document.activeElement.id'),'back-to-top','Native Tab skips the hidden control');
   if(width<=760){
    await evaluate('document.getElementById("sidebar-toc-btn").focus()');await key(call,'Enter');
    assert.ok(await evaluate('document.getElementById("sidebar").contains(document.activeElement)'),'Drawer enters keyboard focus');
    await key(call,'Escape');
    assert.equal(await evaluate('document.activeElement.id'),'sidebar-toc-btn','Escape returns focus');
    await evaluate('document.querySelector("#content a").focus()');const before=await evaluate('document.activeElement.href');
    await key(call,'Escape');assert.equal(await evaluate('document.activeElement.href'),before,'Closed drawer does not steal focus');
   }
   await evaluate('scrollTo(0,1000)');await pause(100);
   assert.equal(await evaluate('document.getElementById("back-to-top").tabIndex'),0,'Visible control is tabbable');
   await evaluate('document.getElementById("back-to-top").focus()');await key(call,'Tab');
   assert.notEqual(await evaluate('document.activeElement.id'),'back-to-top','Native Tab moves focus');
   records.push({case:'R3 keyboard',width,lang});
  }
  const {data}=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(out,'optimization.png'),Buffer.from(data,'base64'));
  for(const [family,lang,page,name] of (fast?[]:[['RA6','zh-Hant','print','RA6_BOOTLOADER_zh-Hant.pdf'],['RA6','en','print','RA6_BOOTLOADER_en.pdf'],['RL78','zh-Hant','porting','RL78_BOOT_APP_PORTING_GUIDE_zh-TW.pdf'],['RH850','zh-Hant','porting','RH850_BOOT_APP_PORTING_GUIDE_zh-TW.pdf']])){
   await call('Emulation.setDeviceMetricsOverride',{width:1100,height:900,deviceScaleFactor:1,mobile:false});
   await navigate('/slide_boot_loader_for_'+family+'/'+page+'.html?lang='+lang);
   if(page==='porting'){const site='slide_boot_loader_for_'+family,map=JSON.parse(await readFile(join(root,site,'guide-map.json'),'utf8'));await renderTaskDocument({root,evaluate},site,['porting',...Object.keys(map.pages).filter(k=>map.pages[k].parent==='porting')],lang);}
   await evaluate('(()=>{document.body.setAttribute("data-guide-print","true");const style=document.createElement("style");style.textContent="@media print{.guide-language-switch{display:none!important}}";document.head.appendChild(style);for(const a of document.querySelectorAll("#content a[href]")){const u=new URL(a.href);if(u.origin===location.origin&&!a.getAttribute("href").startsWith("#"))a.href="https://released.github.io"+u.pathname+u.search+u.hash;}})()');
   await call('Emulation.setEmulatedMedia',{media:'print'});
   assert.ok(await evaluate('[...document.querySelectorAll("#content table")].every(t=>getComputedStyle(t).display==="table"&&t.scrollWidth<=t.clientWidth+1)'),'All printed table columns visible');
   const printed=await call('Page.printToPDF',{printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false,generateTaggedPDF:true});
   const bytes=Buffer.from(printed.data,'base64');await writeFile(join(out,name),bytes);
   records.push({case:'PDF',family,lang,name,bytes:bytes.length,sha256:digest(bytes)});
   await call('Emulation.setEmulatedMedia',{media:''});
  }
 }
 await writeFile(join(out,'results-optimization.json'),JSON.stringify({baseline,records},null,2)+'\n');
 console.log((baseline?'REPRODUCED baseline version skew':'PASS focused guide optimization')+': '+records.length+' observations');
}
async function key(call,key){for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:{Enter:13,Escape:27,Tab:9}[key],...(key==='Enter'&&type==='keyDown'?{text:'\r',unmodifiedText:'\r'}:{})});}
async function activate(call,evaluate,wait,hash){
 await call('Page.bringToFront');
 const href=await evaluate('(()=>{document.documentElement.style.scrollBehavior="auto";const a=[...document.querySelectorAll("#content a")].find(a=>a.hash==='+JSON.stringify(hash)+');if(!a)throw Error("Missing guide link "+'+JSON.stringify(hash)+');a.focus();if(document.activeElement!==a)throw Error("Guide link did not receive focus: "+a.outerHTML);const u=new URL(a.href);if(u.pathname!==location.pathname||u.search!==location.search)window.__webTestReady=false;return a.href;})()');
 await key(call,'Enter');
 try{await wait(()=>evaluate('location.href==='+JSON.stringify(href)+'&&document.readyState==="complete"&&window.__webTestReady&&!document.querySelector(".loading,.render-error")'),'keyboard destination '+hash,10000);}
 catch(error){console.error(await evaluate('({expected:'+JSON.stringify(href)+',actual:location.href,active:document.activeElement.outerHTML.slice(0,300),ready:window.__webTestReady})'));throw error;}
 // Let native fragment-navigation focus finish before the next keyboard action.
 await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
}
