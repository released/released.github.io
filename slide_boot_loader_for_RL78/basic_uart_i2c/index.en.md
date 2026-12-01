[MCU CAN device guide](../) · [ISP Tool operation](../../slide_simple_renesas_isp_tool/)

<a id="uart／i2c-範例"></a>
<a id="article_top"></a>

# RL78 Basic UART/I2C Boot/App examples

- This page collects partition, startup, vector, and CRC settings for the UART/I2C examples.
- Each section applies to the reference projects listed there.
- The `RL78_F24_Basic_Boot_loader_UART` family uses an App start of `0x5000`.
- Check partitioning and interrupt handoff against that project's settings.
- The C header, fixed vectors, and metadata operation for MCU CAN device are owned by the [CAN device guide](../#device-metadata-vector-workshop).


- The division of functionality relative to the CAN golden sample is described in the [Basic/golden sample comparison](../#basic-vs-golden).
- Execution conditions during Flash erase/program operations are described in [ROM storage and RAM execution](../#flash-ram-execution).
- Algorithm selection is described in [CRC32/hardware CRC](../#crc-backends).


<a id="basic-projects"></a>

## Basic project index

- Keep each row's Boot and App under the same parent directory, retaining the listed repository names.
- Build the Boot first to generate and copy the `.fsy`, then build the matching App.
- Open the `.mtpj` with the same name as the repository.


| Pair | Boot source | App source | Configuration and checksum |
| --- | --- | --- | --- |
| Polling | [Basic UART](https://github.com/released/RL78_F24_Basic_Boot_loader_UART) | [Basic App](https://github.com/released/RL78_F24_Basic_Boot_loader_app) | UART XMODEM/optional IICA0 polling<br>Software CRC32 |
| IRQ | [Basic UART CRC](https://github.com/released/RL78_F24_Basic_Boot_loader_UART_CRC) | [Basic App CRC](https://github.com/released/RL78_F24_Basic_Boot_loader_app_CRC) | timer/IICA0 IRQ<br>Software CRC32 |
| e2 studio | [Basic UART e2](https://github.com/released/RL78_F24_Basic_Boot_loader_UART_e2) | [Basic App e2](https://github.com/released/RL78_F24_Basic_Boot_loader_app_e2) | Includes e2 studio project settings<br>Software CRC32 |
| Hardware CRC | [Basic UART HW CRC](https://github.com/released/RL78_F24_Basic_Boot_loader_UART_HW_CRC) | [Basic App HW CRC](https://github.com/released/RL78_F24_Basic_Boot_loader_app_HW_CRC) | general-purpose hardware CRC16 |

- `user_def.h` in the Boot selects UART/IICA0 and the IRQ switch.
- `ftable.inc` defines the App start.
- The `_CRC` sources currently select IICA0 IRQ/timer. Other interfaces require rebuilding the pair with the appropriate switches.
- The following code excerpts also list optional settings. The selected project's active values are authoritative.


* Introduce boot code and app code modification for RL78 
  * In this section , use RL78 F24 as example  
  <br/>


* reference document 
  * How to set up boot code and app project
  [How to Divide Boot and Flash Areas](https://www.renesas.com/en/document/man/rl78-family-c-compiler-package-cc-rl-how-divide-boot-and-flash-areas?srsltid=AfmBOoopybLnK6nMIfwPclpX1SYJL0OfZ1ZD5o9odBLUk4F70ckFtVWd)
  document no. : R20UT3475EJ0300
  <br/>

  <a id="target_MCU_flash_type"></a>
  * How to know the MCU need use which flash library type (code flash)
  [RL78 FAMILY FLASH MEMORY REPROGRAMMING SOFTWARE INTRODUCTION](https://www.renesas.com/en/document/oth/rl78-family-flash-memory-reprogramming-software-introduction?r=488891)

    * RL78 F23/F24 : Renesas Flash Driver RL78 Type 02 (document no. : R20UT5009EJ0110)
    [Renesas Flash Driver RL78 Type 02](https://www.renesas.com/en/document/mat/renesas-flash-driver-rl78-type-02-users-manual-rl78f23-and-rl78f24)
    * RL78 G22/G23/G24 : Renesas Flash Driver RL78 Type 01
    * RL78 G15/G16 : Renesas Flash Sample Program Type 01
    * RL78 x1x : Flash Self Programming Library Type01
  <br/>

![Basic project index — flash library 01](../img/flash_library_01.jpg)
![Basic project index — flash library 02](../img/flash_library_02.jpg)
![Basic project index — flash library 03](../img/flash_library_03.jpg)
![Basic project index — flash library 04](../img/flash_library_04.jpg)
![Basic project index — flash library 05](../img/flash_library_05.jpg)

__code base : polling__
* reference code base : boot code (RL78 F24)
[RL78_F24_Basic_Boot_loader_UART](https://github.com/released/RL78_F24_Basic_Boot_loader_UART)
[RL78_F24_Basic_Boot_loader_UART_e2](https://github.com/released/RL78_F24_Basic_Boot_loader_UART_e2)
<br/>

* reference code base : app code (RL78 F24)
[RL78_F24_Basic_Boot_loader_app](https://github.com/released/RL78_F24_Basic_Boot_loader_app)
[RL78_F24_Basic_Boot_loader_app_e2](https://github.com/released/RL78_F24_Basic_Boot_loader_app_e2)
<br/>

  * interface : xmodem by UART (polling)
  * interface : IICA0 (polling)
  * LDROM address : 0x0000 , size : 20K
  * APROM address : 0x5000 , size : 236K (CRC addr:3FFFC)
  * check define as below 

```c
#define ENABLE_UART_BL                                  (1)
#define ENALBE_IICA0_BL                                 (0)
```

__code base : interrupt__
* reference code base : boot code (RL78 F24)
[RL78_F24_Basic_Boot_loader_UART_CRC](https://github.com/released/RL78_F24_Basic_Boot_loader_UART_CRC)
<br/>

* reference code base : app code (RL78 F24)
[RL78_F24_Basic_Boot_loader_app_CRC](https://github.com/released/RL78_F24_Basic_Boot_loader_app_CRC)
<br/>

  * interface : xmodem by UART (polling) + TIMER interrupt
  * interface : IICA0 (interrupt) + TIMER interrupt
  * LDROM address : 0x0000 , size : 20K
  * APROM address : 0x5000 , size : 235K (CRC addr:3FBFC)
  * check define as below 

```c
#define ENABLE_UART_PRINTF                      (1)
#define ENABLE_UART_BL                          (1)

#define ENALBE_TIMER_TAU0_1_IRQ                 (1)

#define ENALBE_IICA0_BL                         (0)
#if ENALBE_IICA0_BL
#define ENALBE_IICA0_BL_USE_IRQ                 (1)
#endif
```


__code base : interrupt with hardware CRC__
* reference code base : boot code (RL78 F24)
[RL78_F24_Basic_Boot_loader_UART_HW_CRC](https://github.com/released/RL78_F24_Basic_Boot_loader_UART_HW_CRC)
<br/>

* reference code base : app code (RL78 F24)
[RL78_F24_Basic_Boot_loader_app_HW_CRC](https://github.com/released/RL78_F24_Basic_Boot_loader_app_HW_CRC)
<br/>

  * interface : xmodem by UART (polling) + TIMER interrupt
  * interface : IICA0 (interrupt) + TIMER interrupt
  * LDROM address : 0x0000 , size : 20K (0x5000)
  * APROM address : 0x5000 , size : 235K<br>CRC16 calculation ends at 0x3FBFB, stored at 0x3FBFE..0x3FBFF

refer to document :
[RL78 Family RL78 Hardware CRC Functions (R01AN3530EU0110)](https://www.renesas.com/en/document/apn/rl78-family-rl78-hardware-crc-functions?queryID=f29102cd30aa1ffab265983af4afc4fe)

download sample code :
[RL78 Family RL78 Hardware CRC Functions (R01AN3530EU0110)](https://www.renesas.com/en/document/scd/rl78-family-rl78-hardware-crc-functions?queryID=f29102cd30aa1ffab265983af4afc4fe)

<span style="color:#FF0000">
<b><u>Key point</b></u><br><br>
</span> 

* project setting for boot code and app code 
* target MCU platform flash library usage and setting
* target interface initial and receive data 

## Topic page

| Item | Contents |
| --- | --- |
| [Flash partitions and startup](architecture.html) | Settings, screens, and sources for Flash partitions and startup |
| [Boot vectors and Startup](boot-startup.html) | Settings, screens, and sources for Boot vectors and Startup |
| [Boot CRC](boot-crc.html) | Settings, screens, and sources for Boot CRC |
| [Boot Driver and main program](boot-driver.html) | Settings, screens, and sources for Boot Driver and main program |
| [I²C update packets and operation](i2c.html) | Settings, screens, and sources for I²C update packets and operation |
| [XMODEM update](xmodem.html) | Settings, screens, and sources for XMODEM updates |
| [Boot build and programming settings](boot-build.html) | Settings, screens, and sources for Boot builds and programming |
| [App vectors and main program](app.html) | Settings, screens, and sources for App vectors and main program |
| [App build and programming settings](app-build.html) | Settings, screens, and sources for App builds and programming |
| [Boot interrupts and hardware CRC](irq-crc.html) | Settings, screens, and sources for Boot interrupts and hardware CRC |
