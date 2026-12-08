// Read-only RA6 publication checks; no firmware or hardware operation.
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=process.argv[2]?resolve(process.argv[2]):resolve(fileURLToPath(new URL('../',import.meta.url)));
const web=resolve(root,'..');
const source=await readFile(join(root,'index.md'),'utf8');
assert.ok(source.includes('# RA6 Bootloader')&&source.includes('EK-RA6M3 v1')&&source.includes('R7FA6M3AH3CFC'));
const contract=JSON.parse(await readFile(join(root,'web-site.json'),'utf8'));
const pageNames=contract.pages.map(item=>item.html);
for(const name of ['index','architecture','protocols','examples','can-device','can-fd-device','uart-device','i2c-device','xmodem-device','app-development','serial-device','porting','experiments','reference','tool-guides','print','project-integration','flash-partition','boot-app-contract','flash-library','flash-library-ra6m3'])assert.ok(pageNames.includes(name+'.html'),'Required RA6 reader '+name);
const declared=JSON.parse(await readFile(join(root,'guide-map.json'),'utf8'));
assert.deepEqual([...pageNames].sort(),Object.keys(declared.pages).map(key=>key+'.html').sort());
assert.equal(contract.localizedReaders.length,contract.pages.length+1,'One localized reader per page plus README');
const catalog=JSON.parse(await readFile(join(web,'site-catalog.json'),'utf8'));
assert.ok(catalog.topics.includes('slide_boot_loader_for_RA6'));
const status=JSON.parse(await readFile(join(root,'data/evidence-status.json'),'utf8'));
const footprint=JSON.parse(await readFile(join(root,'data/boot_flash_usage.json'),'utf8'));
assert.equal(footprint.platform,'RA6');
for(const row of footprint.rows){
 for(const suffix of ['.md','.en.md']){
  const body=await readFile(join(root,row.interface.toLowerCase()+'-device'+suffix),'utf8');
  const line=body.split('\n').find(line=>line.startsWith('| Boot Flash '));
  assert.ok(line,'Boot footprint table '+row.interface);
  assert.deepEqual([...line.matchAll(/`([\d,]+)`/g)].map(m=>Number(m[1].replaceAll(',',''))),
   ['load_section_bytes','occupied_address_span_bytes','reserved_bytes','contiguous_tail_free_bytes'].map(key=>row[key]),'Portable footprint matches the visible table');
 }
}
assert.equal(status.evm,'EK-RA6M3 v1');assert.equal(status.mcu,'R7FA6M3AH3CFC');
assert.deepEqual(status.interfaces.map(e=>e.id),['i2c','uart','xmodem']);
const [i2c,uart,xmodem]=status.interfaces;
assert.ok(i2c.board_validated,'Source-bound I2C board evidence');
assert.deepEqual(i2c.updates.map(r=>r.input_bytes),[23044,65536,131072,262144,524288,1048576,1998848]);
assert.ok(i2c.updates.every(r=>r.result==='PASS'&&r.i2c_speed_hz===100000&&r.i2c_address_7bit==='0x20'&&r.link_retries===0));
assert.ok(i2c.updates.every(r=>!Object.hasOwn(r,'bridge_uart_rx_errors')&&!Object.hasOwn(r,'bridge_uart_rx_drops')),'No fabricated I2C counter evidence');
assert.ok(uart.board_validated);
assert.deepEqual(uart.updates.map(r=>r.input_bytes),[21508,65536,131072,262144,524288,1048576,1998848]);
assert.ok(uart.updates.every(r=>r.result==='PASS'&&r.bridge_uart_rx_errors===0));
assert.equal(uart.previous_warnings.length,1);
assert.equal(uart.previous_warnings[0].result,'PASS_WITH_WARNINGS');
assert.equal(uart.previous_warnings[0].bridge_uart_rx_errors,26);
assert.ok(xmodem.board_validated);
assert.deepEqual(xmodem.updates.map(r=>r.input_bytes),[22532,65536,131072,262144,524288,1048576,1998848]);
assert.equal(xmodem.current_boot_profile,'faci_atomic1_log_disabled');
assert.equal(xmodem.previous_log_enabled_updates.length,6);
assert.equal(xmodem.additional_updates.length,1);
assert.equal(xmodem.previous_baselines[0].boot_profile,'earlier_boot_without_per_page_log');
for(const record of [...i2c.updates,...uart.updates,...xmodem.updates]){
 assert.equal(record.installed_metadata_bytes_match,256);
 assert.equal(record.last_confirmed,'app_confirmed');
 assert.equal(record.host_counter_assessment,'UNAVAILABLE');
 if(record.interface!=='I2C ISP')assert.equal(record.bridge_uart_rx_drops,0);
 assert.match(record.image_crc32,/^0x[0-9A-F]{8}$/);
 assert.match(record.source_report,/^update_\d{8}_\d{6}_\d+_\d+_\d+_\d+\.json$/);
 for(const key of ['source_report_sha256','image_sha256'])assert.match(record[key],/^[a-f0-9]{64}$/);
 assert.ok(record.phases_ms.write>0&&record.phases_ms.app_confirmation>0&&record.elapsed_ms>record.phases_ms.write);
 const slug={'XMODEM-CRC128':'xmodem','UART ISP':'uart','I2C ISP':'i2c'}[record.interface];
 const stem='data/ra6m3_'+slug+'_'+record.input_bytes+'b'+(record.boot_profile==='faci_atomic1_log_disabled'?'_log_off':'');
 assert.deepEqual(JSON.parse(await readFile(join(root,stem+'.json'),'utf8')),record,'Portable source binding');
 const html=await readFile(join(root,stem+'.html'),'utf8');
 assert.ok(html.includes(record.source_report_sha256)&&html.includes(record.result)&&html.includes(String(record.elapsed_ms)));
}
assert.ok(uart.transfer.result==='PASS'&&uart.transfer.cases===3&&uart.transfer.flash_written===false);
assert.ok(i2c.transfer.result==='PASS'&&i2c.transfer.cases===3&&i2c.transfer.live_info_refreshes===3&&i2c.transfer.flash_written===false);
assert.equal(i2c.transfer.diagnostic_log_drop_notices,6);
assert.deepEqual(JSON.parse(await readFile(join(root,'data/ra6m3_i2c_transfer.json'),'utf8')),i2c.transfer);
assert.deepEqual(JSON.parse(await readFile(join(root,'data/ra6m3_uart_transfer.json'),'utf8')),uart.transfer);
assert.ok(xmodem.transfer.result==='PASS'&&xmodem.transfer.cases===3&&xmodem.transfer.crc128_streams===3&&!xmodem.transfer.flash_written);
assert.deepEqual(JSON.parse(await readFile(join(root,'data/ra6m3_xmodem_transfer.json'),'utf8')),xmodem.transfer);
const experiments=await readFile(join(root,'experiments.md'),'utf8');
assert.equal((experiments.match(/\| 尚無實板紀錄 \| — \|/g)||[]).length,0);
assert.equal((experiments.match(/\| App BIN \| Bytes \| CRC32 \|/g)||[]).length,5);
assert.ok(experiments.includes('PASS_WITH_WARNINGS')&&experiments.includes('Bridge RX errors +26'));
for(const record of uart.updates)assert.ok(experiments.includes('data/ra6m3_uart_'+record.input_bytes+'b.json'));
for(const record of i2c.updates)assert.ok(experiments.includes('data/ra6m3_i2c_'+record.input_bytes+'b.json'));
assert.ok(experiments.includes('ra6m3-i2c-transfer-measurements'));
for(const record of xmodem.updates)assert.ok(experiments.includes('data/ra6m3_xmodem_'+record.input_bytes+'b_log_off.json'));
for(const record of xmodem.previous_log_enabled_updates){
 assert.equal(record.boot_profile,'faci_atomic1_per_page_log');
 assert.deepEqual(JSON.parse(await readFile(join(root,'data/ra6m3_xmodem_'+record.input_bytes+'b.json'),'utf8')),record);
}
assert.equal(xmodem.additional_updates[0].elapsed_ms,3238491);
assert.equal(xmodem.additional_updates[0].link_retries,1);
assert.ok(!Object.hasOwn(xmodem.additional_updates[0],'boot_profile'));
assert.ok(experiments.includes('RA6M3_BOOT_LOG_ENABLE=0'));
assert.ok(experiments.includes('FACI 指令保護與完整回覆／重置條件保持啟用'));
assert.ok(experiments.includes('Boot 逐頁 Log 開啟的獨立量測')&&experiments.includes('逐頁文字輸出'));
const hash=text=>createHash('sha256').update(text.replace(/\r\n/g,'\n')).digest('hex');
// Repository references use the reviewed navigation projection and real bus evidence.
const finderPrefix='window.webGuideFinderCatalog = ';
const finderText=await readFile(join(web,'assets/guide-finder-data.js'),'utf8');
assert.ok(finderText.startsWith(finderPrefix));
const finder=JSON.parse(finderText.slice(finderPrefix.length).trim().replace(/;$/,''));
assert.equal(finder.schema,1);
const ra6Profiles=finder.profiles.filter(profile=>profile.platform==='RA6');
assert.equal(ra6Profiles.length,3);
const repositoryUrls=new Set();
for(const profile of ra6Profiles){
 assert.ok(status.interfaces.some(bus=>bus.id===profile.bus&&bus.board_validated),'Selected interface board evidence');
 assert.deepEqual(Object.keys(profile.repositories).sort(),['app','boot','transfer']);
 for(const url of Object.values(profile.repositories))repositoryUrls.add(url);
}
assert.equal(repositoryUrls.size,9);
function publicRa6Reference(value){
 if(!/^https:\/\/github\.com\/released\/Sample_Project_RA6M3_[A-Za-z0-9_]+(?:\/blob\/main\/[A-Za-z0-9_.+/-]+)?$/.test(value)||value.includes('..'))return false;
 const url=new URL(value),parts=url.pathname.split('/');
 return repositoryUrls.has(url.origin+'/'+parts[1]+'/'+parts[2]);
}
for(const url of repositoryUrls)assert.ok(publicRa6Reference(url));
assert.ok(!publicRa6Reference('https://github.com/released/Sample_Project_RA6M3_Unknown'));
assert.ok(!publicRa6Reference('https://github.com/unknown/Sample_Project_RA6M3_UART_Transfer'));
assert.ok(!publicRa6Reference([...repositoryUrls][0]+'/blob/main/../private.c'));
for(const reader of contract.localizedReaders){
 const zh=await readFile(join(root,reader.source),'utf8'),en=await readFile(join(root,reader.english),'utf8');
 const source=zh.replace(/<!-- GUIDE_LANGUAGE_LINKS_BEGIN -->[^]*?<!-- GUIDE_LANGUAGE_LINKS_END -->\s*/g,'');
 assert.equal(hash(source),reader.source_sha256,'English source binding '+reader.source);
 assert.equal((zh.match(/^#{1,6} /gm)||[]).length,(en.match(/^#{1,6} /gm)||[]).length,'Heading parity '+reader.source);
 for(const text of [zh,en]){
  assert.ok(!/(?<![A-Za-z])[A-Za-z]:[\\/]|file:\/\/|localhost|127\.0\.0\.1/.test(text));
  for(const url of text.matchAll(/https:\/\/github\.com\/released\/Sample_Project_RA6M3[^\s)<>"\]]*/g))assert.ok(publicRa6Reference(url[0]),'Reviewed public firmware repository reference: '+url[0]);
 }
}
for(const bus of ['i2c','uart','xmodem']){
 const text=await readFile(join(root,bus+'-device.md'),'utf8');
 assert.ok(text.includes('EK-RA6M3 v1')&&text.includes('R7FA6M3AH3CFC'));
 assert.ok(text.includes('../slide_boot_loader_for_RL78/'+bus+'-device.html#'+bus+'-protocol'));
 for(const suffix of ['.md','.en.md'])assert.ok((await readFile(join(root,'architecture'+suffix),'utf8')).includes('id="boot-flow-ra6m3-'+bus+'"'));
}
for(const suffix of ['.md','.en.md']){
 const text=await readFile(join(root,'architecture'+suffix),'utf8');
 assert.ok(text.includes('MSP/PSP')&&text.includes('VTOR/MSP')&&text.includes('FSP'));
}
for(const name of ['RA6_BOOTLOADER_zh-Hant.pdf','RA6_BOOTLOADER_en.pdf']){
 const bytes=await readFile(join(root,name));assert.equal(bytes.subarray(0,5).toString(),'%PDF-');assert.ok(bytes.length>10000);
}
const entries=await readdir(root);assert.ok(!entries.some(n=>/\.(hex|bin|elf|exe|pyc)$/i.test(n)||n==='draft-guide.json'));
const home=await readFile(join(web,'README.md'),'utf8');
assert.equal(home.split('\n').filter(line=>line.startsWith('| [RA6 Bootloader](')).length,1,'One primary RA6 platform row; task shortcuts may link it too');
console.log('PASS RA6 documents: bilingual sources, model flows, I2C/UART/Xmodem passes and Transfer, independent earlier measurements and root entry');
