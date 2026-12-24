[Knowledge base](https://released.github.io/) · [U5L Bootloader](index.html) · [Boot / App porting and Flash](porting.html)

<a id="article_top"></a>

# Boot / App project and handoff reference

Look up linker, startup, Flash, RAM and project handoff requirements.

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/boot-app-contract.html) · [RH850](../slide_boot_loader_for_RH850/boot-app-contract.html) · [RA6](../slide_boot_loader_for_RA6/boot-app-contract.html) · [U5L](../slide_boot_loader_for_U5L/boot-app-contract.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE settings and special-file operations](ide-settings.html)
<!-- TASK_AID_END -->



## Project and handoff conditions

`src/PE0` owns startup and vectors. `drv_handoff.c` stops the data interface and timer, clears pending IRQ, sets VTOR, and hands off using App MSP／Thumb entry. The Flash busy path uses RAM vectors and RAM functions.

<!-- TASK_BODY_END -->

---

[Reading tasks](porting.html) · [Guide home](index.html)
