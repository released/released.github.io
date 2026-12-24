[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html) · [Boot / App porting and Flash](porting.html)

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

This page covers F13, F24, G16 and G22 Boot, App and Transfer projects. Select the model and interface first, then use that role's own `.mtpj`.

## Open a project and its settings

1. Start CS+, select **File → Open Project**, and open the selected project's `.mtpj`.
2. Select **CC-RL (Build Tool)** in **Project Tree**. If properties are hidden, select **View → Property**.
3. At the top of **Property**, select the Tab listed below and expand its group. With multiple projects open, first check which project owns the selected node.
4. Under **Common Options → Build Mode**, confirm the active configuration. Existing examples use `DefaultBuild`.

| Purpose | Property operation path | Change and check |
| --- | --- | --- |
| Compiler version | Common Options → Version Select → Using compiler package version | Use the project's CC-RL version<br>Changing MCU is not a toolchain selection |
| header search paths | Compile Options → Preprocess → Additional include paths → `...` | One project-relative path per line<br>Retain the existing search order |
| Preprocessor macros | Compile Options → Preprocess → Macro definition → `...` | Retain existing macros for the selected role and interface |
| Program and vector section placement | Link Options → Section → Section start address → `...` | Edit addresses and section in Section Settings<br>Use values from the selected model's partition example |
| ROM-to-RAM copy pairs | Link Options → Section → ROM to RAM mapped section → `...` | One ROM section and RAM section pair per line<br>Retain the pairs required by the library |
| Add a library | Link Options → Library → Using libraries → `...` | F13 uses its own FSL library<br>Do not interchange F24, G16 and G22 Flash drivers |
| Automatic build hooks | Common Options → Others → Commands executed before build processing／Commands executed after build processing | Retain ordering and project-relative paths<br>Do not run hooks separately |
| HEX/MOT output | Hex Output Options → Hex Format → Hex file format | Retain the example's format<br>Check output ranges when resizing partitions |

- After changes, select **File → Save All**. The `...` button beside a field opens a multiline editor
- click **OK** when finished.

## Open and register ASM/INC files

1. Expand the project's file group in Project Tree and double-click a registered `.asm` or `.inc`.
2. For a source already on disk but absent from the tree, right-click the selected project's file group, choose **Add → Add Files**, and select the actual path.
3. An `.asm` must belong to the correct role's compiled sources. An `.inc` is text included by ASM<br>do not register a second linkable vector implementation.
4. Check build exclusion in the file node's Property. For identically named files, check the full path.
5. For generated outputs, edit their source settings first and regenerate. Direct output edits will be overwritten by the next generation.

<a id="ide-f13"></a>

## F13: Code Generator and vectors

1. Expand **Code Generator (Design Tool)** in Project Tree, open **Clock Generator**, and check the project clock.
2. Open the active Serial Array Unit, Timer Array Unit or IICA component in the same tree, then check the data channel and independent Log.
3. Click **Generate Code** after configuration, then inspect outputs and user-code regions.
4. App `ftable_RL78_F13.asm` includes `ftable.inc`. IRQ mapping sources and generation are described under [App IRQ](app-development.html#guide-app-development-3).
5. Apply partition addresses to both Boot/App using the [F13 partition procedure](flash-partition.html). After changing the linker dialog above, check map and HEX.

<a id="ide-f24"></a>

## F24: Smart Configurator and controlled startup

1. Open the **Smart Configurator** node in Project Tree, then the project's same-named `.scfg`.
2. Select **Clocks** for clock settings, then **Components**. Select the UART/IICA/timer component and adjust it in **Configure** on the right.
3. Select **Pins**, check that component's pin assignment and conflict indications, then click **Generate Code**.
4. Serial Boot actually uses `generated_projection/cstart.asm` and `f24_boot_vectors.asm`. `src/smc_gen/r_bsp/mcu/all/cstart.asm` is a different source<br>editing only it does not change the active startup.
5. Generated-source and controlled-projection ownership is described under [serial settings](serial-device.html). CAN/CAN FD use independent projects and do not inherit the serial source list.

<a id="ide-g16"></a>

## G16: Smart Configurator and option bytes

1. Open the same-named `.scfg` and visit **Clocks → Components → Pins**, checking clock, data channel and Log separately.
2. In CS+, open **CC-RL (Build Tool) → Property → Link Options → Device** and expand **Set user option byte**, **User option byte value**, **Option byte values for OCD** and **Set security option byte**.
3. Use the existing `EEF7F9` in **User option byte value** and `85` in **Option byte values for OCD**. Retain disabled/empty security option. The no-WDT `C0=EE`, 16 MHz `C2=F9` and debug `C3=85` settings are not replaced by SC IAR settings.
4. Generation and editable ownership of `ftable_RL78_G16.asm`/`ftable.inc` and `app_irq_handlers.h` are described under [App IRQ](app-development.html#guide-app-development-3).
5. Small Flash partition constraints still apply<br>see [partition examples](flash-partition.html).

<a id="ide-g22"></a>

## G22: Smart Configurator and partitions

1. Open **Clocks** from the project's same-named `.scfg` and retain its 32 MHz configuration.
2. Under **Components**, select data UART1 or IICA0 and check baud or slave address in **Configure**<br>UART0 remains Log.
3. Under **Pins**, check pin assignment, then click **Generate Code**.
4. Change the App table address in `ftable_RL78_G22.asm`/`ftable.inc` together with the linker program start. See [G22 partition examples](flash-partition.html).

## Build, output and download checks

1. Select the target project in Project Tree and choose **Build → Rebuild Project**.
2. Inspect compile, link and existing hook results in **Output**. If hidden, select **View → Output**.
3. Open `DefaultBuild` in the project directory and check the current map, addressed HEX/MOT, and App update BIN/report.
4. Before Debug or programming, check the selected project and full output path. An App update BIN and programmer HEX/MOT serve different purposes.
5. After resizing partitions, install the matching Boot before using its App. Programming and wiring are described under [model project entries](examples.html).

[Official CC-RL operation manual](https://www.renesas.com/en/document/mat/cs-integrated-development-environment-users-manual-cc-rl-build-tool-operation) · [Flash library tutorial](flash-library.html)

<!-- TASK_BODY_END -->

---

[Reading tasks](porting.html) · [Guide home](index.html)
