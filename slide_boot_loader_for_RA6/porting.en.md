[Knowledge base](https://released.github.io/) · [RA6 Bootloader](index.html)

<a id="article_top"></a>

# Boot/App porting and Flash

Boot/App porting and Flash

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/porting.html) · [RH850](../slide_boot_loader_for_RH850/porting.html) · [RA6](../slide_boot_loader_for_RA6/porting.html) · [U5L](../slide_boot_loader_for_U5L/porting.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE settings and special-file operations](ide-settings.html)
<!-- TASK_AID_END -->

<a id="porting-start"></a>

| Reading task | Task path |
| --- | --- |
| Use the complete examples and ISP Tool | [Paired projects and integration steps](project-integration.html) |
| Change the reserved Boot capacity | [Partition change examples](flash-partition.html) |
| An existing custom Host / protocol | [Flash library and IDE tutorial](flash-library.html) |
| Look up linker, IRQ and handoff requirements | [Project and handoff reference](boot-app-contract.html) |

## Porting starting path

[Integrate an application from the paired example](project-integration.html#project-integration-walkthrough)

[Boot Flash partition resize examples](flash-partition.html#boot-partition-resize)

1. Start with `Sample_Project_RA6M3_UART_printf` for independent Log, 1-ms GPT0 and LED.
2. Select a Transfer interface and check binary RX/TX and diagnostic counters.
3. Define matching Boot/App Flash, RAM, vectors and Metadata contracts.
4. Integrate the Flash adapter and inspect the RAM closure of all busy-time IRQs, helpers and constants.
5. Install the Boot programmer image, then update App BIN through the Tool.
6. Record default/large BIN, reset and fault evidence separately in [experiments](experiments.html).

<!-- TASK_BODY_END -->

---

[Guide home](index.html)
