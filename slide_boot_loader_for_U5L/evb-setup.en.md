[Knowledge base](https://released.github.io/) · [U5L Bootloader](index.html) · [Serial projects, EVM and wiring](serial-device.html)

<a id="article_top"></a>

# EVB power, jumper and debugging

Locate and configure power, common jumper, VCOM and the debug path on the board.

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/serial-device.html) · [RH850](../slide_boot_loader_for_RH850/serial-device.html) · [RA6](../slide_boot_loader_for_RA6/serial-device.html) · [U5L](../slide_boot_loader_for_U5L/serial-device.html)

</details>

<!-- TASK_BODY_BEGIN -->
[IDE settings and special-file operations](https://released.github.io/slide_boot_loader_for_U5L/ide-settings.html)

<a id="u5l4-board-identity"></a>

## EVM and active peripherals

| Item | Setting |
| --- | --- |
| EVM | **Y-RCAR-U5L-176PIN-PB-T1-V1** |
| Target MCU | **R7F711002AEBFP**, R-Car U5L4, QFP176, Ethernet T1S variant |
| e2 studio Alpha11 Device | **R7F711002EBFP**<br>The Device selection omits the middle `A` |
| Main crystal | **Install a 20 MHz crystal at J33**<br>Between the MCU socket and long header J26, above J4/J5<br>J33 is not a jumper position |
| PC connection | **J15 USB-C**: onboard J-Link debug/VCOM<br>The target board still needs an independent external supply |

- Orientation: **jumper/component side up, USB J15 at the bottom left, J17/J19/J24 power jacks at the top right**.
- The large central socket is MCU U1.
- The black switch at the bottom right is SW1 RESET.
- Locations follow the front views in the board manual Rev.2.02 pp.12,19.


- The interface pages describe the respective UART/Xmodem, I2C and CAN/CAN FD data pins.

- RLIN31 VCOM, OSTM0 and LED10 retain the board configuration<br>The ISP timer ISR sets flags<br>foreground code handles LED and Log.

<a id="u5l4-power-jumpers"></a>

## Power inputs and jumpers

- The default uses **external 3.3 V**, without a main board.
- Select one of the following supply options.
- The 5 V option uses the onboard regulator<br>**MCU I/O and VCOM remain at 3.3 V**.


| Connection / jumper | Board location / nearby landmark | External 3.3 V (default) | External 5 V |
| --- | --- | --- | --- |
| J17, black GND jack | Leftmost of the three large power jacks at the top right<br>black | Supply negative | Supply negative |
| J24, red 3.3 V jack | Rightmost power jack at the top right, marked 3V3 | **+3.3 V** | **Disconnected** |
| J19, red 5 V jack | Middle power jack at the top right, marked 5V0 | **Disconnected** | **+5.0 V** |
| J18, 3.3 V source | Six-pin header below J19/J24 power jacks and LED2/LED3<br>Above J21/J22 | **Bridge 3–6**, other pairs OPEN | **Bridge 1–4**, other pairs OPEN |
| J20, 5 V source | Four-pin header to the right of J22 in the right-side power area<br>Above J13 | **All OPEN** | **Bridge 3–4**, pins 1–2 OPEN |
| J21, 3.3 V current bridge | Below the power jacks, above J13<br>Left of the two adjacent vertical headers, marked P3V3 | **Bridge 1–2** | **Bridge 1–2** |
| J22, 5 V current bridge | Vertical header right of J21 and left of J20, marked P5V0 | Bridge 1–2<br>No 5 V is present<br>this is not required for MCU power in this option | **Bridge 1–2** |
| J13，A0VREFH | Six-row, three-pin header below J21/J22/J20 and above LED4–LED7 on the right<br>Top row | **Bridge 1–2** | **Bridge 1–2** |
| J13，A1VREFH | Same J13, row 2 from the top, marked A1VREFH | **Bridge 4–5** | **Bridge 4–5** |
| J13，E0VCC | Same J13, row 3 from the top, marked E0VCC | **Bridge 7–8** | **Bridge 7–8** |
| J13，E1VCC | Same J13, row 4 from the top, marked E1VCC | **Bridge 10–11** | **Bridge 10–11** |
| J13，SYSVCC | Same J13, row 5 from the top, marked SYSVCC | **Bridge 13–14** | **Bridge 13–14** |
| J13，VDDIOF | Same J13, bottom row, marked VDDIOF | **Bridge 16–17** | **Bridge 16–17** |

Both supply options use the following settings for onboard J-Link debug/VCOM:

| Component | Board location / nearby landmark | Setting | Purpose / condition |
| --- | --- | --- | --- |
| J16 | Bottom left, directly below USB J15, marked J-Link COM Port and TXD/RXD | **Bridge 1–2 and 3–4** | Native RLIN31 VCOM<br>No extra UART signal wires |
| J37 | Long LED CTRL header above LED10–LED17 and below J14/J23 at the top left<br>Pair 1–2 is at the far left | **Bridge 1–2**, leave other pairs OPEN initially | Connect LED10 |
| J12 | Below the lower-left corner of MCU U1, above J7/J8<br>three-pin header marked RESET | **Bridge 1–2** | debugger reset<br>**2–3 hold the MCU in reset** |
| J11 | Upper-left part of the SEGGER box at the bottom left, beside the left board edge<br>marked DBG I/F | **OPEN** | Onboard debug<br>Follow the guide when using an external debugger |
| J9 | Above USB J15, below and left of the SEGGER logo<br>marked RA4M2 RESET | **OPEN** | Keep RA4M2/J-Link/VCOM running |
| J34／J35／J36 | Below the MCU socket toward the right, above long header J25<br>Left to right: J34 TRST, J35 FLMD, J36 MODE | **All OPEN** | Normal user/debug mode |
| J29／J31／J38 | Above the MCU socket, below long header J27<br>Physical left-to-right order: **J29, J38, J31** | OPEN | No main board is connected in this example<br>OPEN does not disconnect every mux route |
| J14／J23 | Above J37/LED CTRL and below J30 at the top left<br>J14 on the left, J23 on the right | Leave unconnected initially | External pull-up/down supplies are not used |
| J30 | Top-left corner, left of the R-Car logo<br>long header marked PULL_DOWN/PULL_UP | Leave unconnected initially | External pull-up/down wiring is not used |
| J32 | Bottom right, left of SW1 RESET and below the GreenPAK box<br>marked ERROR OUT | Leave unconnected initially | ERROROUT monitoring is not used |
| SW1 | Black RESET switch at the bottom-right corner, below LED4–LED7/GreenPAK | **Center OFF** | Avoid the permanent-reset position |

- **J15 USB-C provides debug/VCOM communication<br>it does not replace target power through J24/J19.**
- Power off before changing jumper<br>J18 **3–6 is not 3–4**. Check the pin1 marking instead of guessing by direction.
- Select only one source in each J13 row<br>Do not combine external and main-board supplies.
- Keep J16 on its native RLIN31 VCOM path.
- See [Debug and standalone operation](#u5l4-debug-reset) for the PCB revision and debug-path comparison.

<a id="u5l4-header-numbering"></a>

## J25–J28 pin numbering

- **Board silkscreen numbers are MCU package pins**.
- In `J28/11` (silkscreen 143), `/11` is the connector-local pin in the manual<br>the board marking is **143**.
- UM Rev.2.02 Tables 7.6–7.9 provide this mapping:


| Header | Connector-local pins | Board silkscreen = MCU pins | Position in the orientation above |
| --- | --- | --- | --- |
| J25 | 1～44 | 1～44 | Below the MCU socket |
| J26 | 1～44 | 45～88 | Right of the MCU socket |
| J27 | 1～44 | 89～132 | Above the MCU socket |
| J28 | 1～44 | 133～176 | Left of the MCU socket |

- Other headers such as J16 and J37 retain their own connector pin numbering
- the MCU silkscreen mapping above does not apply to them.

<a id="u5l4-debug-reset"></a>

## Debug and standalone operation

| Path | J11 (top-left of the SEGGER box at the bottom left, DBG I/F<br>V0201/V0202) | J12 (below the lower-left corner of the MCU socket, RESET) | Conditions |
| --- | --- | --- | --- |
| Onboard J-Link OB | OPEN | 1–2 | This project uses e2 studio U5L Alpha11 for application Flash download, debugging and VCOM communication |
| External E2/E2 Lite or supported J-Link through J10 | CLOSED | 1–2 | Isolate onboard debug<br>check the 20-pin 1.27 mm cable and actual U5L tool support |
| Normal standalone operation | According to the debug path in use | OPEN | Use the GreenPAK reset path<br>check cold startup separately |

- For onboard J-Link, select J-Link ARM and R7F711002EBFP in e² studio.

- Before ISP updates, Terminate the debug session. Power off before changing J11/J12.

- Keep J9 OPEN for onboard J-Link/VCOM operation. An external debugger does not replace target power through J24/J19.

- This example preserves the existing CSA/Option Byte<br>MCU ROM programming and this guide's ISP protocol are separate paths.

<a id="u5l4-board-setup-steps"></a>

## Wiring and startup sequence

1. With power off, check the board ID, MCU, 20 MHz oscillator and PCB revision.

2. Select one supply option and configure its power and common jumper.

3. Connect the selected interface to the F24 bridge and connect GND<br>Keep VCOM separate.

4. Apply target power, then connect PC using a J15 USB data cable.

5. Select the J-Link VCOM terminal port at 115200, 8N1, with no flow control.

6. Check the selected Boot project and ELF in e² studio before download.

7. After Terminate, discover the target with ISP Tool and update the paired App through the selected interface.

<a id="u5l4-board-sources"></a>

## Wiring sources

- Renesas 176-pin Piggyback Board User’s Manual：R20UT5415ED0202，Rev.2.02，pp.12、19、25–27、32–35、52–59。

- Board schematic: D020707_04_S11_V0202, covering the power, debug/VCOM and LED circuits.

- J25–J28 numbering follows Tables 7.6–7.9<br>Check the matching schematic for J31/J38 markings on early PCB revisions.

<!-- TASK_BODY_END -->

---

[Reading tasks](serial-device.html) · [Guide home](index.html)
