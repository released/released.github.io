// Generate reader shells; Markdown files are the maintained teaching sources.
import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {prepareGuideShell} from '../../scripts/guide_page_metadata.mjs';
import {applyStaticReaderBody,verifyStaticReader} from '../../scripts/build_adc_static.mjs';
const topic = new URL('../', import.meta.url);
const root = new URL('../../', import.meta.url);
const pages = [
  ['index', 'NUC980 安裝過程紀錄（Chili board）', '開發架構、角色分工與閱讀順序'],
  ['environment', '1. Ubuntu VM 開發環境', 'VM 資源、Terminal、Host 工具與 APT 排錯'],
  ['configuration', '2. Buildroot 與 Chili 設定', 'Board defconfig、Linux 6.6、libusb、DTS 與 rootfs'],
  ['build', '3. Kernel configure 與 BSP 編譯', '首次建置耗時、指令用途、log、成功判準與產物'],
  ['board', '4. Chili 開機與 USB Host', 'UART baseline、開機元件、映像配置與 USB 枚舉'],
  ['libusb', '5. libusb 與 M032 LED', '介面取得、Interrupt endpoints、封包與即時播放架構'],
  ['product-uart', '6. 產品映像、UART 更新與 RGB 控制', '空白 SPI NOR 安裝、UART4 更新、RGB 命令與 Linux 原始碼'],
  ['usb-protocol', '7. USB 逐 byte 格式與 RGB 亮度', 'custom 與 vendor 封包、Report ID、CRC、色彩與亮度換算']
];
const navigation = Object.fromEntries(pages.map(([name, title]) => [name, {title}]));
const check = process.argv.includes('--check');
const existing=JSON.parse(await readFile(new URL('web-site.json',topic),'utf8'));
const optedIn=new Set(existing.pages.filter(p=>p.staticReader).map(p=>p.html));
async function project(name, text) {
  const path = new URL(name, topic);
  if (check) {
    if ((await readFile(path, 'utf8')).replace(/\r\n/g, '\n') !== text)
      throw new Error('Reader shell differs: ' + fileURLToPath(path));
  } else await writeFile(path, text);
}
for (const [name, title, description] of pages) {
  const shell = `<!doctype html>
<html lang="zh-Hant">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="NUC980 Chili board Linux 6.6 入門：${description}">
  <meta name="theme-color" content="#a97800">
  <meta name="site-repository" content="released/released.github.io">
  <title>${title} | NUC980 Chili Linux 6.6</title>
  <link rel="stylesheet" href="/notices_can/assets/style.css">
  <style>@media (max-width: 760px) { .mermaid svg { min-width: 640px; max-width: none !important; } }</style>
</head>
<body for="html-export" data-markdown="${name}.md" data-guide-runtime="2.0">
  <aside id="sidebar" class="md-sidebar-toc" aria-label="頁面目錄">
    <div class="sidebar-brand">
      <span class="brand-mark" aria-hidden="true">NU</span>
      <div><strong>NUC980 Chili</strong><small>Linux 6.6 · Buildroot · libusb</small></div>
    </div>
    <nav id="toc" class="md-toc"></nav>
  </aside>
  <main id="content" class="crossnote markdown-preview" aria-live="polite">
    <p class="loading">載入 NUC980 Chili 教學…</p>
  </main>
  <button id="sidebar-toc-btn" type="button" aria-label="開啟或關閉目錄" aria-expanded="false">≡</button>
  <a id="back-to-top" href="#article_top" aria-label="回到頁首">↑</a>
  <noscript><p class="noscript">此頁以 JavaScript 顯示 Markdown；也可直接閱讀 <a href="${name}.md">章節原稿</a>。</p></noscript>
  <script>window.webGuideNavigation = ${JSON.stringify(navigation)};</script>
  <script src="https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js" integrity="sha384-/TQbtLCAerC3jgaim+N78RZSDYV7ryeoBCVqTuzRrFec2akfBkHS7ACQ3PQhvMVi" crossorigin="anonymous"></script>
  <script defer data-guide-diagrams src="https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.min.js" integrity="sha384-rbtjAdnIQE/aQJGEgXrVUlMibdfTSa4PQju4HDhN3sR2PmaKFzhEafuePsl9H/9I" crossorigin="anonymous"></script>
  <script src="/notices_can/assets/app.js"></script>
</body>
</html>
`;
  const sourcePath=fileURLToPath(new URL(name+'.md',topic));
  let projected=await prepareGuideShell(shell,sourcePath,fileURLToPath(root));
  if(optedIn.has(name+'.html')){
    const source=await readFile(sourcePath,'utf8');
    const current=await prepareGuideShell(await readFile(new URL(name+'.html',topic),'utf8'),sourcePath,fileURLToPath(root));
    projected=applyStaticReaderBody(projected,source,verifyStaticReader(current,source),name+'.md');
  }
  await project(name+'.html',projected);
}
const dependencies = [];
for (const name of ['app.js', 'style.css']) {
  const bytes = await readFile(new URL('assets/' + name, root), 'utf8');
  const compatibility = await readFile(new URL('notices_can/assets/' + name, root), 'utf8');
  if (bytes.replace(/\r\n/g, '\n') !== compatibility.replace(/\r\n/g, '\n'))
    throw new Error('Canonical runtime and compatibility URL differ: ' + name);
  dependencies.push({path: 'notices_can/assets/' + name,
    sha256: createHash('sha256').update(bytes.replace(/\r\n/g, '\n')).digest('hex')});
}
await project('web-site.json', JSON.stringify({schema: 1, site: 'slide_NUC980_Chili_Linux_6_6',
  runtime: '2.0', pages: pages.map(([name]) => ({html: name + '.html', source: name + '.md',...(optedIn.has(name+'.html')?{staticReader:true}:{})})),
  runtimeFiles: {}, dependencies,
  sections: [{source: 'configuration.md', groups: [
    {start: 'linux-version', end: 'libusb-package', images: ['assets/01-kernel-menu.png']},
    {start: 'libusb-package', end: 'chili-dts', images: ['assets/02-libusb-search.png']},
    {start: 'chili-dts', end: 'save-check', images: ['assets/03-dts-menu.png']}
  ]}, {source: 'product-uart.md', groups: [
    {start: 'rgb-static-red-log', end: 'rgb-static-green-log', images: ['assets/rgb-command-logs/01-static-red.jpg']},
    {start: 'rgb-static-green-log', end: 'rgb-static-blue-log', images: ['assets/rgb-command-logs/02-static-green.jpg']},
    {start: 'rgb-static-blue-log', end: 'rgb-static-yellow-log', images: ['assets/rgb-command-logs/03-static-blue.jpg']},
    {start: 'rgb-static-yellow-log', end: 'rgb-static-white-log', images: ['assets/rgb-command-logs/04-static-yellow.jpg']},
    {start: 'rgb-static-white-log', end: 'rgb-brightness', images: ['assets/rgb-command-logs/05-static-white.jpg']},
    {start: 'rgb-breathing-log', end: 'rgb-blink-log', images: ['assets/rgb-command-logs/06-breathing-red.jpg']},
    {start: 'rgb-blink-log', end: 'rgb-gradient-log', images: ['assets/rgb-command-logs/07-blink-red.jpg']},
    {start: 'rgb-gradient-log', end: 'rgb-flow-log', images: ['assets/rgb-command-logs/08-gradient-green.jpg']},
    {start: 'rgb-flow-log', end: 'rgb-effect-notes', images: ['assets/rgb-command-logs/09-flow-rainbow.jpg']},
    {start: 'rgb-off-log', end: 'rgb-command-results', images: ['assets/rgb-command-logs/10-off.jpg']},
    {start: 'vendor-check-log', end: 'vendor-log-capture', images: ['assets/rgb-vendor-logs/01-check.jpg']},
    {start: 'vendor-static-red-log', end: 'vendor-static-green-log', images: ['assets/rgb-vendor-logs/02-static-red.jpg']},
    {start: 'vendor-static-green-log', end: 'vendor-static-blue-log', images: ['assets/rgb-vendor-logs/03-static-green.jpg']},
    {start: 'vendor-static-blue-log', end: 'vendor-static-yellow-log', images: ['assets/rgb-vendor-logs/04-static-blue.jpg']},
    {start: 'vendor-static-yellow-log', end: 'vendor-static-white-log', images: ['assets/rgb-vendor-logs/05-static-yellow.jpg']},
    {start: 'vendor-static-white-log', end: 'vendor-breathing-log', images: ['assets/rgb-vendor-logs/06-static-white.jpg']},
    {start: 'vendor-breathing-log', end: 'vendor-strobe-log', images: ['assets/rgb-vendor-logs/07-breathing-red.jpg','assets/rgb-vendor-logs/08-breathing-red-repeat.jpg']},
    {start: 'vendor-strobe-log', end: 'vendor-wave-log', images: ['assets/rgb-vendor-logs/09-strobe-red.jpg']},
    {start: 'vendor-wave-log', end: 'vendor-rainbow-log', images: ['assets/rgb-vendor-logs/10-wave.jpg']},
    {start: 'vendor-rainbow-log', end: 'vendor-off-log', images: ['assets/rgb-vendor-logs/11-rainbow.jpg']},
    {start: 'vendor-off-log', end: 'vendor-packet-example', images: ['assets/rgb-vendor-logs/12-off.jpg']}
  ]}]}, null, 2) + '\n');
console.log('PASS NUC980 Chili reader shells and declaration: ' + pages.length + (check ? ' (read-only)' : ''));
