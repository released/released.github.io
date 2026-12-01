[指南首頁](index.html) · [下一章：Buildroot 與 Chili 設定](configuration.html)

<a id="article_top"></a>

# Ubuntu VM 開發環境

本章建立用來編譯 BSP 的 Ubuntu Host。NUC980 Chili 是後續執行 ARM Linux 的 Target。

<a id="vm"></a>

## 1. 啟動原廠 VMware image

1. 由 [Nuvoton VMware image 下載入口](https://www.nuvoton.com/resource-download.jsp?tp_GUID=SW182022101516122042)取得環境，解壓至有足夠容量的磁碟。
2. 在 VMware 開啟解壓後的 `.vmx`，啟動 Ubuntu。
3. 依該下載版本的說明或已設定的帳號登入。
4. Ubuntu 桌面按 `Ctrl+Alt+T` 開啟 Terminal。

VM 硬體調整應在正常關機後進行。此流程使用 Ubuntu 20.04.6、8 vCPU、約 8 GiB RAM 的環境作設定說明；其他 Host 版本需確認 BSP 的工具相容條件與系統維護狀態。

| 資源 | 影響 | 建置期間的判讀 |
|---|---|---|
| vCPU | 編譯的並行能力 | 工作數太多仍可能受 RAM 或磁碟限制 |
| RAM／Swap | GCC、Kernel 與 linker 的工作空間 | `Killed`／OOM 訊息需檢查記憶體 |
| 可用磁碟 | 保存下載、展開 source、toolchain 與 images | 空間不足會造成解壓或寫檔失敗 |
| 網路 | Git、APT 與 source download | DNS、TLS、proxy 與上游站點均可能影響下載 |

USB passthrough 只在 Ubuntu VM 需要直接接管 PC 上的 USB device 時使用。後續 M032 接在 Chili 的 USB Host port，資料由 Chili 傳送。

<a id="terminal"></a>

## 2. Terminal 與 exit status

| 操作／符號 | 用途 |
|---|---|
| `pwd` | 顯示目前工作目錄；確認命令作用位置 |
| `cd 目錄` | 切換工作目錄 |
| `~` | 目前 Ubuntu 帳號的 Home directory |
| `Ctrl+Shift+V` | Ubuntu Terminal 貼上文字 |
| `sudo` | 以較高權限執行需要管理權限的命令 |
| `Ctrl+C` | 對前景程序提出中斷；背景 service 需另外確認 |
| `$?` | 上一個命令／pipeline 的結束狀態 |

一般情況下，exit status `0` 表示成功，非零表示失敗。指令無輸出時仍可成功；應在命令結束後立即檢查狀態，因為後續命令會覆蓋 `$?`。

```bash
make dependencies
rc=$?
printf 'dependencies exit=%s\n' "$rc"
```

`rc=$?` 保存剛結束的狀態。輸入 sudo 密碼時 Terminal 不顯示字元屬正常行為；密碼不放入 log 或 Git。

<a id="host-checks"></a>

## 3. 檢查 Host 資源與工具

執行位置：Ubuntu Terminal。

```bash
lsb_release -a
uname -m
nproc
free -h
df -h /
gcc --version
git --version
python3 --version
```

| 命令 | 為什麼執行 | 要觀察的結果 |
|---|---|---|
| `lsb_release -a` | 確認 Ubuntu release，便於對照相依套件 | Distribution／Release／Codename |
| `uname -m` | 確認 Host CPU 架構 | 此 VM 為 `x86_64` |
| `nproc` | 查可用處理器數量 | 規劃並行工作數的參考 |
| `free -h` | 查 RAM、available memory 與 Swap | 建置前與高負載時比較 |
| `df -h /` | 查根檔案系統容量 | `Avail` 需容納後續產物 |
| `gcc --version` | 確認可建置 Host 工具 | 顯示 Ubuntu GCC；此時不是 ARM compiler |
| `git --version` | 確認 source 取得工具 | 可執行、版本可記錄 |
| `python3 --version` | 確認 BSP scripts 常用 runtime | 可執行且符合所選 BSP 需求 |

`No LSB modules are available.` 這行訊息不會阻止後續 Ubuntu 版本欄位顯示。Host GCC 與 Target ARM GCC 是不同工具；開發 VM 裡有 GCC，不等於 NUC980 toolchain 已建好。

<a id="ncurses"></a>

## 4. menuconfig 的 ncurses 相依項目

`make menuconfig` 使用文字選單。若出現下列錯誤，需補 Host 的 ncurses development package：

```text
Unable to find the ncurses libraries or the required header files.
'make menuconfig' requires the ncurses libraries.
```

Ubuntu 上執行：

```bash
sudo apt update
sudo apt install libncurses-dev
```

- `apt update` 更新套件索引，讓套件管理器知道可取得的版本。
- `apt install` 安裝選單工具所需的 header 與 library；依 Terminal 顯示確認安裝內容。
- 再次執行 `make menuconfig`，能進入 Buildroot 選單即形成直接的功能確認。

其他 Host packages 由 BSP 與實際錯誤決定。先檢查 `make dependencies`，遇到缺工具時再補對應項目，避免以全面升級代替診斷。[Buildroot Host requirements](https://buildroot.org/downloads/manual/manual.html#requirement)提供上游工具需求；廠商 fork 仍以自身版本為準。

<a id="apt-lock"></a>

## 5. APT lock 的原因與處理

```text
Waiting for cache lock: Could not get lock /var/lib/dpkg/lock-frontend
```

這表示另一個套件程序正在持有 lock。lock 保護套件資料庫，同時存在多個安裝者可能破壞交易一致性。

先執行只讀查詢：

```bash
sudo fuser -v /var/lib/dpkg/lock-frontend /var/lib/dpkg/lock
ps -eo pid,ppid,stat,pcpu,args | grep -E 'apt|dpkg|unattended'
systemctl list-jobs
systemctl list-timers --all | grep apt
sudo tail -n 30 /var/log/unattended-upgrades/unattended-upgrades.log
sudo tail -n 30 /var/log/dpkg.log
```

| 查詢 | 用途 |
|---|---|
| `fuser` | 找出目前的 lock 持有者；PID 每次都可能不同 |
| `ps` | 觀察程序、父程序及目前命令 |
| `systemctl list-jobs`／`list-timers` | 查服務工作與自動更新排程 |
| `tail` | 讀取最近的 log，確認是否仍有進度 |

正常更新可等待結束。高 CPU 或短時間 log 不變不能單獨證明卡死；不要直接刪 lock file。需要中止更新時，應先確認持有者與交易狀態，依正常服務停止流程處理。[Debian dpkg FAQ](https://wiki.debian.org/Teams/Dpkg/FAQ#Q:_What_can_be_done_when_the_dpkg_lock_is_held.3F)說明程序鎖與 lock file 的差別。

確認沒有其他套件管理程序後，若先前安裝曾被中斷，可檢查：

```bash
sudo dpkg --configure -a
sudo dpkg --audit
sudo apt-get check
```

- `dpkg --configure -a` 完成已解包但尚未配置的套件。
- `dpkg --audit` 查詢部分安裝或資料庫問題。
- `apt-get check` 檢查套件相依性。

這些命令仍需要套件管理器可以取得 lock。修復完成後，再執行原本的套件安裝。

<a id="apt-restore"></a>

## 6. 曾使用 runtime mask 時的恢復

本節僅適用於曾為排錯設定 runtime mask 的環境。`mask --runtime` 在當次開機阻止 unit 啟動，單純 `start` 無法解除 mask。

先檢查目前狀態：

```bash
systemctl is-enabled apt-daily.service apt-daily-upgrade.service apt-daily.timer apt-daily-upgrade.timer unattended-upgrades.service
systemctl list-timers --all | grep apt
```

確認是此次排錯建立的 runtime mask，才解除並恢復原有排程：

```bash
sudo systemctl unmask --runtime apt-daily.service apt-daily-upgrade.service apt-daily.timer apt-daily-upgrade.timer unattended-upgrades.service
sudo systemctl daemon-reload
sudo systemctl start apt-daily.timer apt-daily-upgrade.timer
systemctl list-timers --all | grep apt
```

`daemon-reload` 重新讀取 systemd unit 狀態。原本另有管理政策或永久 mask 的環境需保留其設定；開發 VM 的安全更新排程與 BSP 建置應分別管理。

[下一章：Buildroot 與 Chili 設定 →](configuration.html)
