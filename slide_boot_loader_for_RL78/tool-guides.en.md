[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# Tool operation and communication-test entries

Topic links for downloads, updates, reports, MCU host, and Custom Transfer.

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and MCU family comparison</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/tool-guides.html) · [RH850](../slide_boot_loader_for_RH850/tool-guides.html) · [RA6](../slide_boot_loader_for_RA6/tool-guides.html) · [U5L](../slide_boot_loader_for_U5L/tool-guides.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| Tool and other operation entries | [Read](#tool-links) | [RH850](../slide_boot_loader_for_RH850/tool-guides.html#tool-links) |
| Download and operation entries | [Read](#downloads) | [RH850](../slide_boot_loader_for_RH850/tool-guides.html#downloads) |
| F24 (MCU CAN host): App project and vector settings | [Read](#host-app-engineering) | [RH850](../slide_boot_loader_for_RH850/tool-guides.html#host-app-engineering) |
| Update policy and communication rates | [Read](#image-update-policy) | [RH850](../slide_boot_loader_for_RH850/tool-guides.html#image-update-policy) |
| Update confirmation and validation records | [Read](#status-and-report-tasks) | [RH850](../slide_boot_loader_for_RH850/tool-guides.html#status-and-report-tasks) |
| CAN FD App update operation | [Read](#can-fd-update) | [RH850](../slide_boot_loader_for_RH850/tool-guides.html#can-fd-update) |
| CAN FD Custom Transfer communication tests | [Read](#can-fd-custom-transfer) | [RH850](../slide_boot_loader_for_RH850/tool-guides.html#can-fd-custom-transfer) |
| Shared serial-interface operation | [Read](#uart-device-operation) | [RH850](../slide_boot_loader_for_RH850/tool-guides.html#uart-device-operation) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<a id="tool-links"></a>

## Tool and other operation entries

<a id="共用-tool-操作"></a>

| Operation goal | Direct entry |
| --- | --- |
| Connect the Host and inspect the BIN | [COM / Host](../slide_simple_renesas_isp_tool/operation.html#tool-operation) / [BIN fields](/slide_simple_renesas_isp_tool/field-reference.html#tool-ui-fields) |
| Update the Device App | [CAN／CAN FD](../slide_simple_renesas_isp_tool/can-update.html)／[UART／Xmodem／I2C](../slide_simple_renesas_isp_tool/serial-isp.html#serial-device-operation) |
| View update results | [Completion guidance](/slide_simple_renesas_isp_tool/update-results.html#update-completion) / [HTML report](/slide_simple_renesas_isp_tool/reports-and-recovery.html#update-html-report) |
| Verify communication | [Custom Transfer](../slide_simple_renesas_isp_tool/custom-transfer.html#custom-transfer) |
| Compare data flow and Flash writes | [Layer-by-layer CAN update walkthrough](../slide_simple_renesas_isp_tool/can-protocol.html#can-update-walkthrough) |
| Update the Host App | [Misc operations](../slide_simple_renesas_isp_tool/host-firmware.html#host-bridge-firmware) |

<!-- PUBLIC_RESOURCES_BEGIN -->
<a id="downloads"></a>

## Download and operation entries

[Downloads and operation entry points](https://released.github.io/slide_simple_renesas_isp_tool/downloads.html#downloads)
<!-- PUBLIC_RESOURCES_END -->

<!-- F24_APP_IRQ_BEGIN -->
<a id="host-app-engineering"></a>

## F24 (MCU CAN host): App project and vector settings

[F24 (MCU CAN host): App project and vector configuration](https://released.github.io/slide_simple_renesas_isp_tool/host-firmware.html#host-app-engineering)
<!-- F24_APP_IRQ_END -->

<!-- COMMON_IMAGE_POLICY_BEGIN -->
<a id="image-update-policy"></a>

## Update policy and communication rates

[Update policy and communication rates](https://released.github.io/slide_simple_renesas_isp_tool/operation.html#image-update-policy)
<!-- COMMON_IMAGE_POLICY_END -->

<!-- UPDATE_EVIDENCE_BEGIN -->
<a id="status-and-report-tasks"></a>

## Update confirmation and validation records

[Update confirmation and validation records](https://released.github.io/slide_simple_renesas_isp_tool/status-and-reports.html#status-and-report-tasks)
<!-- UPDATE_EVIDENCE_END -->

<!-- FD_UPDATE_BEGIN -->
<a id="can-fd-update"></a>

## CAN FD App update operation

[CAN FD App update operations](https://released.github.io/slide_simple_renesas_isp_tool/can-fd.html#can-fd-update)
<!-- FD_UPDATE_END -->

<!-- FD_TRANSFER_BEGIN -->
<a id="can-fd-custom-transfer"></a>

## CAN FD Custom Transfer communication tests

[CAN FD Custom Transfer communication test](https://released.github.io/slide_simple_renesas_isp_tool/custom-transfer.html#can-fd-custom-transfer)
<!-- FD_TRANSFER_END -->

<!-- UART_TOOL_GUIDE_BEGIN -->
<a id="uart-device-operation"></a>

## Shared serial-interface operation

[Shared serial interface operations](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html#uart-device-operation)
<!-- UART_TOOL_GUIDE_END -->

---

[Previous: Interface experiments](experiments.html) · [Guide home](index.html)
