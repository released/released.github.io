// Read-only RA6 publication checks; no firmware or hardware operation.
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=resolve(fileURLToPath(new URL('../',import.meta.url)));
const web=resolve(root,'..');
const source=await readFile(join(root,'index.md'),'utf8');
assert.ok(source.includes('# RA6 Bootloader')&&source.includes('EK-RA6M3 v1')&&source.includes('R7FA6M3AH3CFC'));
const contract=JSON.parse(await readFile(join(root,'web-site.json'),'utf8'));
assert.equal(contract.pages.length,16);assert.equal(contract.localizedReaders.length,17);
const catalog=JSON.parse(await readFile(join(web,'site-catalog.json'),'utf8'));
assert.ok(catalog.topics.includes('slide_boot_loader_for_RA6'));
const status=JSON.parse(await readFile(join(root,'data/evidence-status.json'),'utf8'));
assert.equal(status.evm,'EK-RA6M3 v1');assert.equal(status.mcu,'R7FA6M3AH3CFC');
assert.deepEqual(status.interfaces.map(e=>e.id),['i2c','uart','xmodem']);
assert.ok(status.interfaces.every(e=>e.board_validated===false&&e.updates.length===0&&e.transfer===null),'No board acceptance or timing is implied');
const experiments=await readFile(join(root,'experiments.md'),'utf8');
assert.equal((experiments.match(/\| 尚無實板紀錄 \| — \| — \| — \| — \| — \|/g)||[]).length,3);
const hash=text=>createHash('sha256').update(text.replace(/\r\n/g,'\n')).digest('hex');
for(const reader of contract.localizedReaders){
 const zh=await readFile(join(root,reader.source),'utf8'),en=await readFile(join(root,reader.english),'utf8');
 assert.equal(hash(zh),reader.source_sha256,'English source binding '+reader.source);
 assert.equal((zh.match(/^#{1,6} /gm)||[]).length,(en.match(/^#{1,6} /gm)||[]).length,'Heading parity '+reader.source);
 for(const text of [zh,en]){
  assert.ok(!/(?<![A-Za-z])[A-Za-z]:[\\/]|file:\/\/|localhost|127\.0\.0\.1/.test(text));
  assert.ok(!/github\.com\/released\/Sample_Project_RA6M3/.test(text),'No invented firmware repository links');
 }
}
for(const bus of ['i2c','uart','xmodem']){
 const text=await readFile(join(root,bus+'-device.md'),'utf8');
 assert.ok(text.includes('EK-RA6M3 v1')&&text.includes('R7FA6M3AH3CFC'));
 assert.ok(text.includes('../slide_boot_loader_for_RL78/'+bus+'-device.html#'+bus+'-protocol'));
}
for(const name of ['RA6_BOOTLOADER_zh-Hant.pdf','RA6_BOOTLOADER_en.pdf']){
 const bytes=await readFile(join(root,name));assert.equal(bytes.subarray(0,5).toString(),'%PDF-');assert.ok(bytes.length>10000);
}
const entries=await readdir(root);assert.ok(!entries.some(n=>/\.(hex|bin|elf|exe|pyc)$/i.test(n)||n==='draft-guide.json'));
const home=await readFile(join(web,'README.md'),'utf8');
assert.equal((home.match(/\[RA6 Bootloader\]\(/g)||[]).length,1,'One requested root entry');
console.log('PASS RA6 documents: bilingual sources, EVM, shared wire owners, empty board-evidence tables and root entry');
