[Knowledge base](https://released.github.io/) · [U5L Bootloader](index.html) · [Boot / App porting and Flash](porting.html)

<a id="article_top"></a>

# U5L4 Flash library and IDE implementation

Create model-specific Boot / App projects and configure Flash, RAM, IRQ and handoff.

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/flash-library.html) · [RH850](../slide_boot_loader_for_RH850/flash-library.html) · [RA6](../slide_boot_loader_for_RA6/flash-library.html) · [U5L](../slide_boot_loader_for_U5L/flash-library-u5l4.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE settings and special-file operations](ide-settings.html#ide-u5l4)
<!-- TASK_AID_END -->

<!-- TASK_AID_BEGIN -->
**Common prerequisites:** [Memory contract, project setup and acceptance](flash-library.html#flash-library-workshop)
<!-- TASK_AID_END -->

<a id="flash-only-u5l4"></a>

## U5L4 Flash library and IDE implementation

1. Copy and rename the paired projects in e² studio, verify MCU, ROM／RAM and every internal project path, and retain the original board initialization.

2. Retain `Device_FlashInit()` and the RFD28F RAM execution path in `drv_flash.c`. `Device_FlashBegin(size)` establishes a bounded update session.

3. Call `Device_FlashErase(address)` before the first data in a new logical group, then feed `Device_FlashWriteWord(address, data)` sequentially to assemble each 512-byte physical write. Pad the final partial unit with FF and remain inside App bounds.

4. Use `Device_FlashRead(address, data, size)` for ECC-safe reads. Restore read mode, caches and interrupt state after programming, then perform the custom integrity check.

5. Replace the Middleware packet entry with the custom protocol and the image validation entry with the selected verification method<br>also update App packaging and Tool／Host acceptance conditions. Keep the example Metadata while updates still use the existing ISP Tool.

6. Retain App update services and the return-to-Boot mechanism after a complete reply, or provide an independent hardware entry. Errors, power loss and invalid App must leave a recoverable Boot entry.

<!-- TASK_BODY_END -->

---

[Reading tasks](porting.html) · [Guide home](index.html)
