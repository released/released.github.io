[Knowledge base](https://released.github.io/) · [U5L Bootloader](index.html) · [Boot / App porting and Flash](porting.html)

<a id="article_top"></a>

# IDE settings and special-file operations

Complete project, peripheral, linker, vector and download settings through menus, tabs and fields.

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/ide-settings.html) · [RH850](../slide_boot_loader_for_RH850/ide-settings.html) · [RA6](../slide_boot_loader_for_RA6/ide-settings.html) · [U5L](../slide_boot_loader_for_U5L/ide-settings.html)

</details>

<!-- TASK_BODY_BEGIN -->
<a id="ide-settings"></a>

## e² studio settings and special-file operations

<a id="ide-u5l4"></a>

This page covers the R-Car U5L4 CAN, CAN FD, I2C, UART and Xmodem Boot/App projects. They use their own BSP and GCC configuration, rather than the RA6 FSP Stacks workflow.

## Import, copy and select a project

1. In e² studio, select **File → Import → General → Existing Projects into Workspace → Next**.
2. Under **Select root directory → Browse**, select the chosen project's `e2studio` directory. Clear **Copy projects into workspace**, confirm the name and click **Finish**.
3. To create an independent copy, first copy the complete project root containing both `src` and `e2studio`, then import the copy. Copying only the Eclipse `e2studio` node omits relative sources.
4. Select the copy in Project Explorer and choose **Rename** from its context menu. Under **Properties → Resource → Linked Resources**, confirm that source links still refer to the copy.
5. Right-click and select **Build Configurations → Set Active → Debug**.
6. Open **Properties → C/C++ Build → Settings** and check **Configuration** at the top and the **Toolchain** Tab. Retain GNU Arm Embedded `13.2.1.arm-13-7`.

## Compiler, linker and special sources

1. In that window, select **Tool Settings → GNU Arm Cross C Compiler → Includes** and inspect the project's include directories.
2. Under **Preprocessor**, check the selected Boot/App and data-interface macros. Do not overwrite them with another project's settings.
3. Expand **GNU Arm Cross C Linker → General → Script files (-T)** and check the actual relative path to `src/config/section.ld`.
4. In Project Explorer, expand the linked `src → config` and open `section.ld`. If no dedicated editor is available, right-click and select **Open With → Text Editor**.
5. When changing Boot/App ROM start and length, also update the image contract and packaging geometry as described in the [partition procedure](flash-partition.html). Retain RAM execution regions and copy tables.
6. Under `src → PE0`, open `cstart_pe0.s`, `vecttable_pe0.s` and `app_entry.s`. Check startup, vectors and App entry separately<br>they are not ordinary headers.
7. Right-click a source and select **Resource Configurations → Exclude from Build** to check whether it is compiled in the active configuration<br>Preserve project-relative locations when adding sources.
8. Inspect hooks under **Settings → Build Steps**, and open `e2studio/makefile.targets` to check packaging dependencies. Ordinary Build automatically runs the existing project steps.

## Build and download configuration

1. Select the target project in Project Explorer, then choose **Project → Build Project**.
2. Open **Window → Show View → Console** to open Console, check the project name and errors<br>Inspect the ELF, map and images in `e2studio/Debug`.
3. Select **Run → Debug Configurations** and choose this project's Renesas debug configuration on the left.
4. In the **Main** Tab, check **Project** and **C/C++ Application**. Use **Browse** to select the current project's ELF.
5. In the **Debugger** Tab, select J-Link ARM and the IDE-listed device `R7F711002EBFP`. The chip is marked `R7F711002AEBFP`<br>see [EVM setup](evb-setup.html) for the mapping.
6. In the **Startup** Tab, check loading settings and click **Apply** before starting Debug. Check Boot/App programming ranges separately from the App update BIN.
7. To finish, select this project's session in **Debug** view and click **Terminate**, then restart according to EVM setup. Power, jumpers and header pin mapping are documented in [EVM setup](evb-setup.html).

[U5L project settings](serial-device.html) · [Flash/handoff requirements](boot-app-contract.html)

<!-- TASK_BODY_END -->

---

[Reading tasks](porting.html) · [Guide home](index.html)
