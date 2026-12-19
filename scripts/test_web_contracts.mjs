import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {verifyStaticReader} from './build_adc_static.mjs';
import {deployWebContracts} from './deploy_web_contracts.mjs';
const root=resolve(fileURLToPath(new URL('../',import.meta.url)));
const scratch=process.env.WEB_TEST_OUTPUT;assert.ok(scratch,'Registered test output required');
const site=join(scratch,'synthetic-site');await mkdir(site);
const html='<!doctype html><html lang="zh-Hant"><head><meta name="viewport" content="width=device-width"><meta name="description" content="Synthetic"><title>Test</title></head><body data-guide-runtime="2.0"><a class="skip-link" href="#content">Content</a><main id="content" tabindex="-1"></main><button id="sidebar-toc-btn" aria-label="Menu"></button><a id="back-to-top" aria-label="Top"></a><script src="https://example.invalid/marked@1.js" integrity="sha384-test" crossorigin="anonymous"></script></body></html>';
const good='# Synthetic\n\n<a id="capture"></a>\n\n![Capture](image.svg)\n\n<a id="review"></a>\n\nReview\n';
const manifest={schema:1,site:'synthetic-site',pages:[{html:'index.html',source:'index.md'}],sections:[{source:'index.md',groups:[{start:'capture',end:'review',images:['image.svg']}]}]};
await writeFile(join(site,'index.html'),html);await writeFile(join(site,'index.md'),good);await writeFile(join(site,'image.svg'),'<svg xmlns="http://www.w3.org/2000/svg"/>');await writeFile(join(site,'web-site.json'),JSON.stringify(manifest));
function run(){return execFileSync(process.execPath,[join(root,'scripts/verify_web.mjs'),site],{encoding:'utf8',stdio:['ignore','pipe','pipe']});}
assert.match(run(),/PASS baseline/);
await writeFile(join(site,'index.html'),html.replace('class="skip-link"','class="other-link"'));assert.throws(run,/Missing keyboard content entry/);
await writeFile(join(site,'index.html'),html.replace('</body>','<script src="https://example.invalid/mermaid@1.js" integrity="sha384-test" crossorigin="anonymous"></script></body>'));assert.throws(run,/Eager Mermaid script/);
await writeFile(join(site,'index.html'),html);
const binary=Buffer.from([0xff]);
await writeFile(join(site,'sample.png'),binary);
await writeFile(join(site,'web-site.json'),JSON.stringify({...manifest,runtimeFiles:{'sample.png':createHash('sha256').update(binary).digest('hex')}}));
assert.match(run(),/PASS baseline/);
await writeFile(join(site,'sample.png'),Buffer.from([0xfe]));
assert.throws(run,/Runtime drift/);
await writeFile(join(site,'web-site.json'),JSON.stringify(manifest));
for(const [label,body,pattern]of [
 ['empty alt',good.replace('![Capture]','![]'),/Empty screenshot alt/],
 ['missing image',good.replace('(image.svg)','(absent.svg)'),/Missing resource/],
 ['section image drift',good.replace('![Capture](image.svg)','').replace('Review','![Capture](image.svg)\n\nReview'),/outside its operation section/],
 ['duplicate anchor',good+'\n<a id="review"></a>',/Duplicate explicit anchor/]
]){await writeFile(join(site,'index.md'),body);assert.throws(run,pattern);console.log('PASS negative contract '+label);}
await writeFile(join(site,'index.md'),good);await writeFile(join(site,'extra.html'),html);assert.throws(run,/Unregistered reader page/);console.log('PASS negative contract undeclared page');
const staticShell=html.replace('<body ','<body data-static-reader="true" data-markdown="index.md" ').replace(/<script[^>]*marked@[^>]*><\/script>/,'');
await writeFile(join(site,'extra.html'),staticShell);assert.throws(run,/Unregistered reader page/);console.log('PASS negative contract undeclared static page');
await writeFile(join(site,'extra.html'),'<p>Non-reader fixture</p>');
await writeFile(join(site,'index.html'),staticShell);assert.throws(run,/Static reader declaration differs/);
await writeFile(join(site,'web-site.json'),JSON.stringify({...manifest,pages:[{...manifest.pages[0],staticReader:true}]}));assert.match(run(),/PASS baseline/);console.log('PASS static reader declaration control');
const adcHTML=await readFile(join(root,'slide_RH850/adc.html'),'utf8'),adcSource=await readFile(join(root,'slide_RH850/adc.md'),'utf8');
assert.ok(verifyStaticReader(adcHTML,adcSource));
assert.throws(()=>verifyStaticReader(adcHTML.replace(/\r\n/g,'\n').replace('<!-- STATIC_READER_BEGIN -->\n','<!-- STATIC_READER_BEGIN -->\n<script>/* Inert in the old Markdown template; not in a static document. */</script>\n'),adcSource),/Active markup requires/);
console.log('PASS static active markup control');

// A late validation error must not materialize an earlier page or verifier.
const projection=join(scratch,'planned-projection');
for(const folder of ['assets/previews','scripts','topic/scripts'])await mkdir(join(projection,folder),{recursive:true});
const initialFiles={
  'site-catalog.json':JSON.stringify({topics:['topic']}),
  'web-site.json':JSON.stringify({pages:[{html:'index.html'}]}),
  'topic/web-site.json':JSON.stringify({pages:[{html:'late.html',source:'late.md'}]}),
  'scripts/verify_web.mjs':'// New canonical verifier\n',
  'topic/scripts/verify_web.mjs':'// Previous verifier\n',
  'assets/app.js':'// Runtime\n','assets/style.css':'/* Runtime */\n','assets/previews/manifest.json':'{}',
  'index.html':html,
  'topic/late.html':html,
  'README.html':'<!-- LEGACY_STATIC_BODY_BEGIN -->\n<!-- RL78_CAN_ENTRY_BEGIN --><h1 id="article_top">Legacy</h1>\n<!-- LEGACY_STATIC_BODY_END -->\n'
};
for(const [path,value] of Object.entries(initialFiles))await writeFile(join(projection,path),value);
await assert.rejects(()=>deployWebContracts(projection),/late\.md/);
for(const [path,value] of Object.entries(initialFiles))assert.equal(await readFile(join(projection,path),'utf8'),value,'Unchanged earlier projection '+path);
await assert.rejects(()=>readFile(join(projection,'assets/site-search.json')),/ENOENT/);
await writeFile(join(projection,'topic/late.md'),'# Late control\n');
await deployWebContracts(projection);
assert.equal(await readFile(join(projection,'topic/scripts/verify_web.mjs'),'utf8'),initialFiles['scripts/verify_web.mjs']);
assert.match(await readFile(join(projection,'index.html'),'utf8'),/site-repository/);
await deployWebContracts(projection,true);
console.log('PASS planned projection rejection, unchanged outputs and recovery');
