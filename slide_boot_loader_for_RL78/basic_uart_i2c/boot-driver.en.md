[Topic index](index.html) · [Knowledge base index](https://released.github.io/)

# Boot Driver and main program

<!-- CHAPTER_SCOPE -->
Boot Driver and main program: configuration locations, operation screens, and corresponding code/document links.

- The models, clock, pin, addresses, and tool interfaces shown are conditions of the respective reference projects. They do not define a fixed configuration for every model.
- Actual settings and results follow the selected MCU manual, project configuration, linker map, and measurements<br>Original documentation and example links are retained in each section.



---

<a id="project-boot-code-modifictaion---use-smart-config-tool-to-generate-driver"></a>

## Project : boot code modification - use smart config tool to generate driver

- Smart Configurator generates the selected interface's driver for the Boot project.
- After Generate Code, confirm that `cstart.asm` and `stkinit.asm` are still registered in the project<br>If missing, add them again according to the Startup chapter.

![Project : boot code modifictaion - use smart config tool to generate driver — boot project tree 02](../img/boot_project_tree_02.jpg)

- The project integrates the required driver initialization into `boot_main.c`.
- Use the project's registered source list to exclude duplicate C/ASM implementations and avoid linking the same initialization from both Boot and App.

![Project : boot code modifictaion - use smart config tool to generate driver — boot smc 01](../img/boot_smc_01.jpg)
![Project : boot code modifictaion - use smart config tool to generate driver — boot smc 02](../img/boot_smc_02.jpg)
![Project : boot code modifictaion - use smart config tool to generate driver — boot smc 03](../img/boot_smc_03.jpg)
![Project : boot code modifictaion - use smart config tool to generate driver — boot smc 04](../img/boot_smc_04.jpg)
![Project : boot code modifictaion - use smart config tool to generate driver — boot smc 05](../img/boot_smc_05.jpg)


---

The Smart Configurator system configuration is shown below.

![Project : boot code modifictaion - use smart config tool to generate driver — smc system](../img/smc_system.jpg)

---

<a id="project-boot-code-modifictaion---boot_mainc"></a>

## Project : boot code modification - boot_main.c

* for boot_hdwinit() , will be initialized by [cstart.asm](boot-startup.html#boot_hdwinit)
  * ==copy== below function from driver and ==rename== with prefix: ==boot_== in boot_main.c for boot_hdwinit
    * bsp_init_system() 
      * copy mcu_clock_setup()
    * R_Config_PORT_Create
    * if use UART for debug or download
      * R_SAU0_Create()
      * R_Config_UART0_Start()
      * R_SAU1_Create()
      * R_Config_UART1_Start()
    * R_Config_IICA0_Create()
    * R_Config_TAU0_0_Start , for delay function (1ms)
* for boot_main() , will start with condition check and judge if need to start programming

[Topic index](index.html) · [Previous](boot-crc.html) · [Next](i2c.html)
