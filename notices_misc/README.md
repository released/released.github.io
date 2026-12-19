# 開發工具與流程筆記

Git repository 同步操作與 Windows 批次入口的說明頁。

- [線上頁面](https://released.github.io/notices_misc/)
- 可編輯原稿：index.md；網頁入口：index.html。
- examples/ 提供先預覽、明確確認、僅 fast-forward 的同步範例。
- 頁面沿用 /notices_can/assets/ 的共用樣式與 Markdown／Mermaid renderer。

## 範例

sync_all_repo.bat 與 sync_repositories.ps1 放在相同資料夾。
預設只預覽；加上 -Apply 並輸入 SYNC 才 fetch／快轉。
本機修改、歷史分岔或 ignored 檔案衝突會停止，保留原有內容。
完整操作與條件見 [說明頁](index.md)。

## 預覽與維護

在 `released.github.io` repository 根目錄啟動 HTTP server，再開啟 `/notices_misc/`。
正文由 Markdown 原稿預先產生為靜態 HTML；流程圖在需要時載入共用 Mermaid 元件。

- `github_push.bat --check`：轉交集中站的目的地、分支與內容檢查。
- `github_push.bat`：轉交集中站的互動發布入口。
- 發布目標為 `released/released.github.io` 的 `main`，參照 [網站維護與發布](../PUBLISHING.md)。
- 個人設定與工程驗證紀錄不列入公開內容。
