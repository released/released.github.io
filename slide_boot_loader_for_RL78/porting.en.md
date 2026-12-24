[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# Boot/App porting and Flash

Partitions, Boot installation, the debug monitor, Flash RAM execution, and CRC backends.

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/porting.html) · [RH850](../slide_boot_loader_for_RH850/porting.html) · [RA6](../slide_boot_loader_for_RA6/porting.html) · [U5L](../slide_boot_loader_for_U5L/porting.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE settings and special-file operations](ide-settings.html)
<!-- TASK_AID_END -->

<a id="porting-start"></a>

<!-- RL78_PORTING_BEGIN -->
| Reading task | Task path |
| --- | --- |
| Use the complete examples and ISP Tool | [Paired projects and integration steps](project-integration.html) |
| Change the reserved Boot capacity | [Partition change examples](flash-partition.html) |
| An existing custom Host / protocol | [Flash library and IDE tutorial](flash-library.html) |
| Look up linker, IRQ and handoff requirements | [Project and handoff reference](boot-app-contract.html) |

## Porting starting path

[Integrate an application from the paired example](project-integration.html#project-integration-walkthrough)

[Boot Flash partition resize examples](flash-partition.html#boot-partition-resize)

- The change scope determines the starting point.
- Each interface uses its own independent projects. Do not apply CAN-specific settings to serial projects.


| Change scope | Starting point | Related items to check |
| --- | --- | --- |
| Change only App functionality | Select a matching App from the [MCU/interface examples](examples.html#device-upgrade-paths)<br>edit custom_func.c, app_image_config.h, and App IRQ settings | Rebuild the App within the existing image/IRQ contract<br>check the BIN and report<br>Leave the paired Boot unchanged |
| Change the interface, rate, or address | The selected Boot/App communication header, SC/driver, and metadata profile | Boot, App, and Tool settings agree<br>Retain an independent Log |
| Port to a new MCU/board or change partitions | Create independent Transfer, Boot, and App projects from the closest MCU/interface example | Recheck the Flash library, geometry, RAM, startup, IRQ, image packaging, and board behavior |

### Minimal integration sequence

1. Use the [example index](examples.html) to select the MCU, data interface, and role<br>check installation HEX, update BIN, and [wiring](examples.html#example-wiring).
2. Check the clock, pin, SC/driver, timer, and independent Log<br>Use the standalone Transfer to confirm the data channel.
3. Configure the Boot/App according to this chapter's Flash/RAM, startup, and vector descriptions, protecting the Boot, reserved RAM, and required trailing region.
4. Configure compatible contracts through [Metadata/IRQ](app-development.html), build, and inspect the actual HEX/BIN, CRC, and app_build_report.html.
5. Initially install the Boot with a programmer, then follow [Tool operation](../slide_simple_renesas_isp_tool/index.html#tool-interfaces) to update the matching App BIN.
6. Confirm the complete image, APP_READY, installed identity, and report<br>Assess cold startup, return to the Boot, and interrupted-update recovery against their own test results.
<!-- RL78_PORTING_END -->

<!-- TASK_BODY_END -->

---

[Guide home](index.html)
