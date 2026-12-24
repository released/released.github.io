[Knowledge base](https://released.github.io/) · [RH850 Bootloader](index.html) · [Boot / App porting and Flash](porting.html)

<a id="article_top"></a>

# IDE settings and special-file operations

Complete project, peripheral, linker, vector and download settings through menus, tabs and fields.

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/ide-settings.html) · [RH850](../slide_boot_loader_for_RH850/ide-settings.html) · [RA6](../slide_boot_loader_for_RA6/ide-settings.html) · [U5L](../slide_boot_loader_for_U5L/ide-settings.html)

</details>

<!-- TASK_BODY_BEGIN -->
<a id="ide-settings"></a>

## CS+ settings and special-file operations

<a id="ide-rh850"></a>

- This page covers the current RH850/F1KM-S1 CAN, CAN FD, UART, I2C and Xmodem projects. Each role uses its own `.mtpj`
- another model's project is not a substitute.

## Open a project and its settings

1. In CS+, select **File → Open Project** and open the selected Boot, App or Transfer `.mtpj`.
2. Select **CC-RH (Build Tool)** in **Project Tree**, then select the required Tab in **Property**. If the panel is hidden, select **View → Property**.
3. Under **Common Options → Build Mode**, confirm `DefaultBuild`. Under **Version Select → Using compiler package version**, check the CC-RH version.

| Purpose | Property operation path | Check |
| --- | --- | --- |
| header search paths | Compile Options → Preprocess → Additional include paths → `...` | The project's own FCL, FCL_user and adapter paths |
| Preprocessor macros | Compile Options → Preprocess → Macro definition → `...` | Existing settings for the selected role, interface and CPU |
| section addresses | Link Options → Section → Section start address → `...` | Boot boundary, App entry, EBASE, INTBP, RAM and FCL reservation |
| ROM/RAM copy pairs | Link Options → Section → ROM to RAM mapped section → `...` | Retain FCL and RAM reader copy contracts |
| library | Link Options → Library → Using libraries → `...` | The selected device's FCL library<br>Retain matching library and descriptor versions |
| Automatic build hooks | Common Options → Others → Commands executed before build processing／Commands executed after build processing | Retain project-local generation, budget and image checks |
| Addressed output | Hex Output Options → Hex Format → Hex file format | Retain the project's HEX/MOT format and range |

- After changing addresses in **Section Settings**, click **OK**, then select **File → Save All**. `LinkOptionStart-0` is the stored field in `.mtpj`
- ordinary changes use the settings dialog above.

## Smart Configurator

1. Open this project's `.scfg` from its **Smart Configurator** node.
2. Under **Clocks**, check the 16 MHz external clock and 120 MHz CPU configuration.
3. Under **Components**, select the data component and inspect channel, rate and callback in **Configure**. Serial `Config_UART1` and `Config_RIIC1` are not interchangeable.
4. Retain independent UART0 Log and the project timer. Select **Pins** to check the actual pin assignment.
5. Click **Generate Code**, then rebuild this project in CS+. Ownership of user-code callbacks and handwritten adapters is described under [serial projects](serial-device.html).

## startup, ASM and the complete IRQ table

1. Expand the source group in Project Tree and open `hal/device/device_cpu.asm`. If it is not registered, right-click that project's source group, choose **Add → Add Files**, and select the actual file.
2. When modifying `Device_JumpAsm`, check App entry, EBASE, INTBP and linker settings together. See the [partition procedure](flash-partition.html).
3. In the same project, open the actually registered `boot.asm`, `cstart.asm` and App entry. Check full source paths and avoid registering a second startup.
4. An IRQ table located in a C file still requires checking vector ownership, all 512 entries, handler addresses and actual compiled sources.
5. Keep SC outputs separate from handwritten sources. Change `.scfg` or the original mapping before regenerating<br>editing only a generated output is insufficient.

## FCL and RAM regions

1. Open this project's `FCL_user/fcl_descriptor.h` from Project Tree and check FCL working RAM.
2. Return to **CC-RH → Property → Link Options → Section → Section start address → `...`** and check the FCL reservation and RAM reader using the configuration in [this model's Flash tutorial](flash-library-rh850.html).
3. For ROM-to-RAM pairs, use **ROM to RAM mapped section** in the same Tab, retaining one ROM/RAM section pair per line.
4. The linker placement alone does not initialize RAM. After rebuilding, inspect load addresses, execution addresses and startup copy order through the map and existing guards.

## Build and download target

1. Select the project, use **Build → Rebuild Project**, and inspect the result under **View → Output**.
2. Check map, HEX/MOT and App update BIN in `DefaultBuild`. An App-only change does not rebuild or overwrite its paired Boot.
3. Before Debug, select that project's debug tool in Project Tree and check the download file under **Property → Download File Settings**.
4. With an independent programmer, recheck MCU, full file path and range in that programmer's project<br>Do not reuse another open project's download file.
5. Retain debugger Work RAM and standalone requirements described in [project handoff reference](boot-app-contract.html). An App update BIN does not represent the complete addressed device image.

[Official CC-RH operation manual](https://www.renesas.com/en/document/mat/cs-integrated-development-environment-users-manual-cc-rh-build-tool-operation) · [Flash library tutorial](flash-library-rh850.html)

<!-- TASK_BODY_END -->

---

[Reading tasks](porting.html) · [Guide home](index.html)
