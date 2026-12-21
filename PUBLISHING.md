# 網站維護與發布

網站內容由 `released/released.github.io` 的 `main` 分支管理。各主題資料夾是同一個 Git repository 的內容，不需要分別初始化或推送。

## 發布入口

在 repository 根目錄執行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\publish_site.ps1 -DryRun
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\publish_site.ps1
```

根目錄 `github_push.bat` 是本機操作入口，保留於磁碟並由 Git 忽略；原始碼 checkout 使用上述 helper。既有本機 batch 可繼續使用 `--check` 或互動發布。

- `--check` 檢查 Git 目的地、網站內容與受影響的來源契約，不修改 Git 狀態。
- 預設 commit message 為 `update`；檢查通過後，輸入 `PUSH` 才會提交與推送。
- 每次發布只有一個目標：`released/released.github.io` 的 `main`。
- 入口不會自動產生內容、建立 repository、pull、merge 或 force push。
- Git 推送完成與 Pages 部署完成分開核對。

## 主題與共用資源

- `site-catalog.json` 列出具有獨立內容宣告的主題資料夾。
- 各主題的 `web-site.json` 定義頁面、原稿與內容契約；根目錄宣告彙整全站。
- 入口站內的其他頁面由根目錄宣告管理。
- `assets/app.js` 與 `assets/style.css` 是共用 runtime 原稿。
- `notices_can/assets` 與 `notices_can_uds/assets` 保留相容網址，其內容由同步入口產生。
- 靜態正文或 Markdown 讀取完成後依實際流程圖需求載入 Mermaid；無流程圖頁面不下載該元件。
- RA6 Bootloader 的架構頁與 ISP Tool 操作頁，兩種語言的指定流程圖以既有固定版本 Mermaid 預先產生 SVG，保留原始圖表定義與放大操作；預生成圖表不可用時沿用即時 renderer。其他頁面維持原有載入方式。
- 全站查找索引 `assets/site-search.json` 由頁面宣告、標題及中英章節標題產生，開始查找時才載入。
- 首頁搜尋欄在初始 HTML 中預留位置，待共用程式就緒後啟用；首頁的 runtime URL 使用內容版本值，避免舊快取與新表單不相容。
- `README.html` 保留原有靜態內容、網站連結及書籤，沿用共用樣式；Markdown 渲染器無法載入時仍可閱讀。首頁正文變更時同步其靜態正文，外框由全站宣告產生。
- 讀取器外框包含原圖尺寸資訊。選定的大型圖片使用 `assets/previews/manifest.json` 對應的 WebP 預覽；原始圖片及連結不變。
- 首頁及單語閱讀頁採用預先產生的靜態 HTML（頁面宣告 `staticReader: true`）。雙語指南的每種語言各有預先產生的 HTML 正文，維持 `?lang=en`／`?lang=zh-Hant`、原章節錨點及導航；每次只取得指定語言的正文。Markdown 仍為內容原稿，這些頁面不需要瀏覽器下載 Markdown 或 Marked。

明確更新內容或共用資源後執行：

```powershell
node scripts/sync_web_runtime.mjs
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\build_static_readers.ps1
node scripts/deploy_web_contracts.mjs
.\github_push.bat --check
```

新增主題沿用既有資料夾與 manifest 格式，加入 catalog 後更新全站宣告；主題內不建立 `.git`。既有資料夾名稱、章節錨點及資源網址是相容性介面。

大型圖片預覽由 `scripts/build_image_previews.py` 明確產生（維護端使用 Pillow；瀏覽與一般發布檢查不需要 Pillow）。只有選定原圖變更時才重新產生；根目錄宣告檢查預覽、原圖及其他圖片的雜湊，不會自動壓縮或覆寫原圖。

靜態閱讀頁的原稿、圖片尺寸或預覽索引變更時，明確更新其 HTML：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\build_static_readers.ps1
node scripts/deploy_web_contracts.mjs
```

- 靜態產生入口使用既有 Marked 12.0.2 版本與完整性雜湊，以及已安裝的 Chromium 進行 HTML 片段解析；只有維護端產生時需要取得該程式庫。
- `build_static_readers.ps1` 更新已宣告的單語靜態頁及雙語正文。僅更新雙語來源時可使用 `build_localized_readers.ps1`，再同步共用 runtime 與彙整全站宣告。
- 發布檢查以原稿、靜態正文及圖片資訊的雜湊核對版本，維持唯讀且不下載渲染器。
- 指定 SVG 的產生契約包含 Mermaid URL、完整性雜湊、設定與共用樣式；任一輸入變更時，使用雙語或共同靜態產生入口更新，再執行發布檢查。
- 全站宣告彙整先規劃並完成內容驗證，再寫入輸出；後段邏輯檢查失敗不會先寫入前段內容。磁碟寫入失敗仍須核對實際輸出狀態。
- 新增單語閱讀頁後，先以 `deploy_web_contracts.mjs` 彙整新頁宣告，再明確使用 `build_static_readers.ps1 -MigrateSingleLanguage` 加入靜態產生範圍；一般更新僅處理已宣告的頁面。NUC980 的外框仍由 `slide_NUC980_Chili_Linux_6_6/scripts/build_pages.mjs` 維護。
- 是否拆分章節依內容完整性、資源負擔與實際量測判斷，保留舊網址及章節錨點。

共用閱讀器改動可使用隔離 Chromium 檢查：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\test_site_ux.ps1 -Phase journeys
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\test_site_ux.ps1 -Phase corpus
```

ADC 靜態閱讀與拆頁比較可使用 `-Phase adc -BaselineCommit <完整動態版本 SHA>`。
測試的拆分頁面僅由隔離本機服務提供，不屬於正式網站。

靜態閱讀頁的逐頁內容與版面比較使用 `-Phase static-corpus -BaselineCommit <完整基準 SHA>`；代表性載入及拆頁原型使用 `-Phase static-benchmark`，同樣提供完整基準 SHA。

雙語實際內容、語言切換及失敗復原使用 `-Phase localized-corpus -BaselineCommit <完整基準 SHA>`；代表性載入量測使用 `-Phase localized-benchmark`。
指定 SVG 的同來源冷暖比較與主閱讀器故障復原使用 `-Phase mermaid-pilot -BaselineCommit <完整雙語靜態基準 SHA>`。

## 外部文件來源

Tool／Bootloader 部分章節由對應 Tool repository 的文件同步產生。原稿與同步入口仍由該專案管理，網站上的同步產物集中在此 repository。

- 這些主題有變動時，發布檢查會比對 canonical 文件；不會自動同步或略過失敗。
- RL78、RH850、RA6、U5L 共用 Tool 的 `scripts/sync_bootloader_guides.mjs`，以 Markdown 與 JavaScript 維護章節、雙語和頁面投影。
- RL78 移植章節的完整內容由 Tool 的 `docs/RL78_BOOT_APP_PORTING_GUIDE_zh-TW.md` 維護。
  共用入口套用既有公開範圍轉換後，同步中英兩版。
  舊的 `sync_rl78_porting_guide.ps1` 轉交共用入口，`-CheckOnly` 保持唯讀。
- 檢查範圍包含遠端版本到待推送版本的差異，以及工作區修改。
  已提交且工作區乾淨的候選版本，仍須通過受影響主題的來源檢查。
- RA6 與其他 MCU 一樣，需要來源 checkout 供唯讀比對。
- 共用指南同步先規劃章節、路由、入口及雙語輸出，完成檢查後才寫入。
  翻譯缺漏或路由／入口驗證失敗時，保留原有輸出。檔案寫入本身的 I/O 失敗仍須檢查實際磁碟狀態。
- 共用入口在規劃前，以 `scripts/web_input_preflight.mjs` 檢查全站 catalog、內容宣告及必要輸入。
  這包含各指南的 `guide-map.json` 與宣告中的頁面、原稿及共用資源。
  宣告無法解析或必要檔案不存在時，不寫入指南。
  這項前置檢查不提供多檔案寫入的交易保證。
- 雙語來源與翻譯仍由既有 `guide-languages.js` 綁定。網站靜態產生入口另將每種語言的正文、來源及圖檔資訊雜湊記錄於 `assets/guide-static-index.js`，分語言 HTML 正文集中於 `assets/guide-static/`。
- 瀏覽器核對所選語言的原稿綁定與 HTML 正文雜湊後才呈現章節及目錄；版本不符、語言元件或正文無法載入時，提供原稿與重新載入入口。版本核對使用 Web Crypto，預覽使用 HTTPS 或 loopback HTTP。
- 雙語外框在載入外部程式前依原稿識別值提供中英文原稿連結與重新載入入口；主閱讀器載入失敗時仍可操作。停用 JavaScript 時則使用既有原稿連結。
- 既有 Tool 同步更新中英 Markdown 後，須明確更新靜態正文再發布。若彙整因靜態來源過期而停止，確認 canonical 中英來源同步成功後執行：

  ```powershell
  powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\build_localized_readers.ps1
  node scripts/sync_web_runtime.mjs
  node scripts/deploy_web_contracts.mjs
  ```

  再使用既有 CheckOnly／發布入口；其他來源或同步錯誤仍需先確認，發布不會自動產生內容。
- Tool checkout 位置由 `WEB_PUBLISH_REFERENCE_ROOT` 或忽略的 `github_push.local.psd1` 中 `ReferenceRoot` 提供。
- 其他主題的更新不要求無關的 Tool checkout。
- 個人設定、工程紀錄與測試產物不屬於公開網站內容。
- 公開報告摘要由 Tool 的 `guide_report_shell.mjs` 維護共用外框。
  `guide_report_catalog.json` 列出已審閱的摘要網址。
  原網址保留繁中摘要，對應的 `.en.html` 提供英文摘要。
  語言切換與返回指南使用靜態連結，保留語言及章節。
  原始欄位摘錄與 JSON 保留來源內容。
- 雙語指南外框提供鍵盤可用的「跳至正文」連結。
  連結由共用投影產生，啟動後將焦點移至正文，列印時隱藏。
