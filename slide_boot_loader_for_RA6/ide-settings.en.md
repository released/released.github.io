[Knowledge base](https://released.github.io/) · [RA6 Bootloader](index.html) · [Boot / App porting and Flash](porting.html)

<a id="article_top"></a>

# IDE settings and special-file operations

Complete project, peripheral, linker, vector and download settings through menus, tabs and fields.

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/ide-settings.html) · [RH850](../slide_boot_loader_for_RH850/ide-settings.html) · [RA6](../slide_boot_loader_for_RA6/ide-settings.html) · [U5L](../slide_boot_loader_for_U5L/ide-settings.html)

</details>

<!-- TASK_BODY_BEGIN -->
<a id="ide-settings"></a>

## e² studio/FSP settings and special-file operations

<a id="ide-ra6m3"></a>

This page covers EK-RA6M3, `R7FA6M3AH3CFC`, with FSP `6.7.0`. UART, I2C and Xmodem each have independent Boot/App/Transfer projects.

## Toolchain and project import

1. Open the shared e² studio installation. Select **Window → Preferences → Renesas → Renesas Toolchain Integration**, confirm that **LLVM Embedded Toolchain for Arm** `22.1.0` is integrated, then click **Apply and Close**.
2. Select **File → Import → General → Existing Projects into Workspace → Next**.
3. Under **Select root directory → Browse**, select the project root and confirm its name in **Projects**. Clear **Copy projects into workspace** and click **Finish**.
4. Select the project in **Project Explorer**, right-click and choose **Build Configurations → Set Active → Debug**.
5. Right-click that project and select **Properties → C/C++ Build → Settings**. Confirm `Debug` in **Configuration** at the top.
6. In the **Toolchain** Tab, confirm LLVM<br>Retain the existing Compiler/Linker nodes in **Tool Settings**. The original project's default toolchain remains LLVM.

For a new project, use **File → New → Renesas C/C++ Project → Renesas RA**, then **Device and Tools Selection**. Select EK-RA6M3, the matching device, FSP `6.7.0`, **LLVM Embedded Toolchain for Arm** and `22.1.0`, then select a bare-metal template.

<a id="llvm-與獨立-gcc-工程"></a>
<a id="llvm-and-independent-gcc-projects"></a>

## LLVM as the default toolchain

- Since e² studio `2025-01`, LLVM is the default toolchain for new RA projects.
- These examples retain the LLVM settings selected when the original projects were created, preserving their existing FSP, linker, startup and image configuration.
- FSP `6.7.0` uses LLVM as its primary open-source toolchain and still supports a separately integrated GCC<br>The import, settings and output paths on this page refer to the existing LLVM projects.
- Each FSP project's `configuration.xml` and default linker belong to that project<br>Switching Debug/Release does not switch LLVM/GCC.
- Select paired Boot and App projects that use the same toolchain<br>Before downloading, check Project and C/C++ Application in Debug Configurations.

[e² studio default toolchain change](https://www.renesas.com/en/document/rln/e-studio-2025-01-release-note)

## FSP components, Clock, Pins and IRQ

1. Double-click `configuration.xml` at the project root in Project Explorer to open the FSP Configuration editor.
2. Select the **Clocks** Tab and check the external clock, PLL, ICLK, PCLK and FCLK. This board configuration uses a 24 MHz external clock and 120 MHz ICLK.
3. Select the **Stacks** Tab and click an existing stack in the HAL thread. In **Properties**, inspect its instance, channel, rate, callback and interrupt priority.
4. SCI7 is Log, SCI8 is UART/Xmodem ISP data, and IIC2 is I2C data. Retain the components for the selected project and keep Log separate from data.
5. To add Flash to Boot, choose **New Stack → Storage → Flash (r_flash_hp)** and name the instance `g_flash`<br>In Properties, enable Code Flash Programming and disable Data Flash Programming and Data Flash Background Operation.
6. Select the **Pins** Tab, select the actual pin, then inspect its peripheral function, direction and conflict indications.
7. Configure the IRQ callback and priority in its stack's Properties. Click **Generate Project Content**, then inspect `ra_gen/vector_data.c`, `vector_data.h` and `hal_data.c`.
8. `ra_gen` contains generated outputs. Implement callback functions in handwritten project sources and make subsequent changes through FSP settings rather than editing only the vector table.

## linker, ASM and build hooks

1. Right-click the project and select **Properties → C/C++ Build → Settings → Tool Settings**. Expand **Linker → Source** and check **Linker script**.
2. In Project Explorer, expand `script` and open the linker script actually selected by the project. If no editor is associated with the text file, right-click and choose **Open With → Text Editor**.
3. Editable partition sources and generated outputs are listed in [RA6 partition examples](flash-partition.html). For LLVM, `script/fsp.lld` includes `Debug/isp_layout.lld`<br>the latter is a build output and must not be edited directly.
4. In the same Settings window, select the **Build Steps** Tab and inspect pre-build/post-build<br>Also open `makefile.targets` at the project root to check linker preparation and packaging dependencies.
5. Under **Tool Settings → Compiler → Includes**, inspect **Include file directories**<br>In **Macro Defines** on the same page, inspect the selected role's macros.
6. `.project` and `.cproject` contain Eclipse project settings. Use Properties for ordinary changes<br>Before editing special settings files, confirm the selected project and save it to avoid overwrite by another open IDE.
7. Right-click a source file and choose **Resource Configurations → Exclude from Build** to inspect its configuration-specific source membership<br>Do not add another startup or duplicate vector implementation to the same project.

## Outputs, Debug and standalone execution

1. Select the project in Project Explorer and choose **Project → Build Project**. Open **Window → Show View → Console** to inspect the complete result, and check errors in Problems view.
2. Open that project's `Debug` directory and inspect the current ELF, map, HEX/SREC and App update BIN. An App update BIN does not replace the Boot programmer image.
3. Select **Run → Debug Configurations** and choose this project's Renesas debug configuration on the left.
4. In the **Main** Tab, check **Project** and **C/C++ Application**. Use **Browse** to select the current project's ELF.
5. In the **Debugger** Tab, check J-Link and the actual MCU<br>In the **Startup** Tab, check the existing image-loading settings. Click **Apply** before starting Debug.
6. To finish, select this project's session in **Debug** view and click **Terminate**, then restart standalone execution according to the board's power conditions. Switching editors does not terminate debug.

[Official FSP version and toolchain notes](https://github.com/renesas/fsp/releases/tag/v6.7.0) · [RA6 Flash tutorial](flash-library-ra6m3.html)

<!-- TASK_BODY_END -->

---

[Reading tasks](porting.html) · [Guide home](index.html)
