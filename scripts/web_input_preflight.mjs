// Read-only prerequisites for the common authoring entry; generated hashes may change.
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {resolve,join,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {verifyImagePreviews} from './guide_page_metadata.mjs';

export async function preflightWebInputs(root,{jsonInputs=[]}={}){
 root=resolve(root);
 const required=new Set();
 function local(base,name){
  assert.equal(typeof name,'string','A declared input path is required');
  assert.ok(name&&!isAbsolute(name)&&!name.includes('\\')&&!name.includes(':')&&!name.split('/').includes('..'),'Literal local input path: '+name);
  const path=resolve(base,name),rel=relative(root,path);
  assert.ok(rel&&!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep),'Input stays in the website: '+name);
  required.add(path);return path;
 }
 async function json(path){
  required.add(path);const value=JSON.parse(await readFile(path,'utf8'));
  assert.ok(value&&typeof value==='object'&&!Array.isArray(value),'Object declaration: '+path);
  return value;
 }
 const catalog=await json(join(root,'site-catalog.json'));
 assert.ok(Array.isArray(catalog.topics)&&catalog.topics.length,'Declared topics required');
 assert.equal(new Set(catalog.topics).size,catalog.topics.length,'Unique topics');
 assert.ok(catalog.topics.every(topic=>typeof topic==='string'&&/^[-\w.]+$/.test(topic)&&!['.','..'].includes(topic)),'Literal topic directories');
 const declarations=[['',await json(join(root,'web-site.json'))]];
 for(const topic of catalog.topics)declarations.push([topic,await json(local(root,topic+'/web-site.json'))]);
 for(const [topic,manifest] of declarations){
  const base=join(root,topic);
  assert.ok(Array.isArray(manifest.pages)&&manifest.pages.length,'Reader pages required: '+topic);
  for(const page of manifest.pages){local(base,page.html);if(page.source)local(base,page.source);}
  for(const name of Object.keys(manifest.runtimeFiles||{}))local(base,name);
  for(const dependency of manifest.dependencies||[])local(root,dependency.path);
  for(const map of manifest.routeMaps||[])local(base,map);
  for(const reader of manifest.localizedReaders||[]){local(base,reader.source);local(base,reader.english);}
  for(const section of manifest.sections||[])if(section.source)local(base,section.source);
 }
 assert.ok(Array.isArray(jsonInputs),'Explicit generator JSON inputs required');
 for(const name of jsonInputs)await json(local(root,name));
 // The declaration projector writes a verifier into each existing topic directory.
 for(const topic of catalog.topics)assert.ok((await stat(join(root,topic,'scripts'))).isDirectory(),'Required topic output directory: '+topic);
 for(const name of ['README.md','README.html','scripts/sync_web_runtime.mjs','scripts/deploy_web_contracts.mjs','scripts/verify_web.mjs','scripts/guide_page_metadata.mjs','scripts/site_home_projection.mjs','scripts/build_adc_static.mjs','scripts/static_reader_rollout.mjs','scripts/build_static_readers.ps1','scripts/localized_static_projection.mjs','scripts/mermaid_static_projection.mjs','scripts/build_localized_readers.ps1','assets/previews/manifest.json'])local(root,name);
 for(const path of required)assert.ok((await stat(path)).isFile(),'Required regular input: '+path);
 await verifyImagePreviews(root);
 return {declarations:declarations.length,files:required.size};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const result=await preflightWebInputs(resolve(fileURLToPath(new URL('../',import.meta.url))));
 console.log('PASS read-only website input preflight: '+result.declarations+' declarations, '+result.files+' files');
}
