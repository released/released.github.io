// Read-only product-document contracts; configuration snapshot is source-projected.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const names = ['index','environment','configuration','build','board','libusb','product-uart','usb-protocol'];
const docs = Object.fromEntries(await Promise.all(names.map(async name =>
  [name, (await readFile(new URL(name + '.md', root), 'utf8')).replace(/\r\n?/g,'\n')])));
for (const [name, text] of Object.entries(docs)) {
  const prose = text.replace(/^```[^\n]*\n[^]*?^```\s*$/gm, '').replace(/`[^`]*`/g, '').replace(/<[^>]*>/g, '');
  assert(!/\bRD\b/.test(prose), 'Audience label in public prose: ' + name);
  assert(!/12\s*MiB\s*(?:Kernel\s*)?(?:分區|partition|layout)/i.test(text), 'Superseded partition instructions: ' + name);
  assert(!/m032-usb-probe-src-\d+|nuc980-chili-linux66-transfer-\d+/.test(text), 'Unavailable private archive: ' + name);
}
const urls = [
  'https://github.com/released/NUC980_Linux_USB_RGB_UART_Update',
  'https://forum.nuvoton.com/zh/mcu-nudeveloper-ecosystem/bsp-example-code/12502',
  'https://github.com/released/M031BSP_RGBLED_SPI_PDMA_USB',
  'https://github.com/released/simple_rgb_led_tool'
];
for (const name of ['index', 'product-uart'])
  for (const url of urls) assert(docs[name].includes(url), 'Missing example/tool link: ' + name + ' ' + url);
assert(docs['product-uart'].includes('M032TD2AE'), 'Custom MCU scope missing');
assert(docs['product-uart'].includes('/raw/refs/heads/main/build/NUC980AppUpdater.exe'), 'Prebuilt GUI link missing');
const macros = docs['product-uart'].match(/```c\n([^]*?DATA_FLASH_BASE[^]*?)```/)[1];
assert.deepEqual([...macros.matchAll(/^#define\s+DATA_FLASH_BASE\s+(0x[\da-f]+)/gmi)].map(m => parseInt(m[1],16)), [0x1f800], 'One active SE macro in the documented example');
for (const [chip, base] of [['M032KI','7F800'], ['M032SE','1F800'], ['M032LD','F800']])
  assert(new RegExp('DATA_FLASH_BASE\\s+0x'+base+'\\s+// for '+chip,'i').test(macros), 'Missing Data Flash variant: '+chip);
const layout = JSON.parse(await readFile(new URL('contracts/chili-layout.json', root), 'utf8'));
assert.equal(layout.flash_bytes,32*1024*1024);
assert.equal(layout.kernel[1],16*1024*1024);
assert.equal(layout.kernel[0]+layout.kernel[1],layout.dtb[0]);
assert.equal(layout.dtb[0]+layout.dtb[1],layout.rootfs[0]);
assert.equal(layout.rootfs[0]+layout.rootfs[1],layout.flash_bytes);
const partitions = [...docs['product-uart'].matchAll(/label\s*=\s*"(kernel|dtb|rootfs)";\s*reg\s*=\s*<([^>]+)>;/g)];
assert.equal(partitions.length,3);
for (const [,name,cells] of partitions)
  assert.deepEqual(cells.trim().split(/\s+/).map(v=>parseInt(v,16)),layout[name], 'Documented DTS differs: '+name);
for (const [key, values] of [['loadkernel',[layout.kernel_read_ram,...layout.kernel]],['loaddtb',[layout.dtb_ram,...layout.dtb]]]) {
  const line=docs['product-uart'].match(new RegExp('^'+key+'=sf read ([^\\n]+)$','m'))[1];
  assert.deepEqual(line.trim().split(/\s+/).map(v=>parseInt(v,16)),values,'Documented U-Boot read differs: '+key);
}
assert(docs.libusb.includes('目前 libusb CLI 沒有 `play`'), 'Actual CLI capability boundary missing');
console.log('PASS 8 chapters: neutral copy, example/download links, Data Flash variants and 16 MiB partition contracts');
