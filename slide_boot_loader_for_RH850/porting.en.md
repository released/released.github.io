[Knowledge base](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# Boot/App porting and Flash

Addresses, HAL entry points, FCL RAM execution, startup and image handoff.

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/porting.html) · [RH850](../slide_boot_loader_for_RH850/porting.html) · [RA6](../slide_boot_loader_for_RA6/porting.html) · [U5L](../slide_boot_loader_for_U5L/porting.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE settings and special-file operations](ide-settings.html)
<!-- TASK_AID_END -->

<a id="porting-start"></a>

<!-- RH850_PORTING_CHAPTER_BEGIN -->
| Reading task | Task path |
| --- | --- |
| Use the complete examples and ISP Tool | [Paired projects and integration steps](project-integration.html) |
| Change the reserved Boot capacity | [Partition change examples](flash-partition.html) |
| An existing custom Host / protocol | [Flash library and IDE tutorial](flash-library.html) |
| Look up linker, IRQ and handoff requirements | [Project and handoff reference](boot-app-contract.html) |

## Porting starting path

[Integrate an application from the paired example](project-integration.html#project-integration-walkthrough)

[Boot Flash partition resize examples](flash-partition.html#boot-partition-resize)

1. Select Boot / App / Transfer from [RH850 MCU / interface examples](examples.html#device-upgrade-paths), then check [Board wiring](examples.html#example-wiring) first.
2. Use [Shared change scope and minimum integration order](../slide_boot_loader_for_RL78/porting.html#porting-start) to choose App functionality, communication settings or new-board scope<br>That sequence is maintained in the RL78 chapter.
3. Replace platform-specific portions with the RH850 contracts below, then build and validate using this chapter.

| RH850 platform item | Implementation to check | Chapter entry |
| --- | --- | --- |
| Clock／pin | R7F701684, X1 16 MHz / CPU 120 MHz and actual interface / independent Log routing | [Projects and wiring](examples.html#example-wiring) |
| Flash／RAM | 64 KiB Boot for this family<br>FCL copy / prepare and required RAM regions must be checked for the target device | [Flash / RAM layout](boot-app-contract.html#guide-porting-3) |
| Startup／IRQ | R8V1, EBASE / INTBP, 512-entry IRQ table<br>ECC initialization skips 16-byte retention RAM | [Startup and IRQ](boot-app-contract.html#guide-porting-5) |
| Pairing and outputs | Actual metadata, entry / IRQ / CRC and App update BIN<br>App-only build preserves paired Boot | [Configuration and build](boot-app-contract.html#guide-porting-10) |
<!-- RH850_PORTING_CHAPTER_END -->

<!-- TASK_BODY_END -->

---

[Guide home](index.html)
