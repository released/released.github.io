[Topic index](index.html) · [Knowledge base index](https://released.github.io/)

# Flash partitions and startup

<!-- CHAPTER_SCOPE -->
Flash partitions and startup: configuration locations, operation screens, and corresponding code/document links.

- The models, clock, pin, addresses, and tool interfaces shown are conditions of the respective reference projects. They do not define a fixed configuration for every model.
- Actual settings and results follow the selected MCU manual, project configuration, linker map, and measurements<br>Original documentation and example links are retained in each section.




---

<a id="flash-architecture"></a>

## Flash partitions

- The reference project divides Code Flash into a Boot region and an App region.
- `ftable.inc`, linker settings, and the output image jointly define the boundary.


![Flash architecture — flash arch](../img/flash_arch.jpg)


<u>How to Divide Boot and Flash Areas</u>

---

<a id="scenario-boot-area-boot-code"></a>

## Startup and updating of the Boot region

* UART0 uses P15/TX and P16/RX to output startup and update status.
* __condition_check__ : 
  * detect ==flag== store in ram specific area (ex : 0xFF700) , to determine if re-boot from Flash area (app code) 
  * if no app code in app section

![Scenario : Boot area (boot code) — boot check app empty](../img/boot_check_app_empty.jpg)

![Scenario : Boot area (boot code) — boot flag check](../img/boot_flag_check.jpg)


  * base on the ==flag== or ==BUTTON presssed (active LOW)== , to determine 
    * need to stay in boot code , to receive data flow from interface (ex : I2C , UART , ...) 
    * ready to jump into Flash area (app code)


* __verify_application_chksum__ : 
  * compare CRC checksum when power on 
  * at Flash area (app code) last 4 bytes , will store ==CRC data==
  * calculate the Flash area (app code) CRC byte (==caculate_crc32_checksum==) and compare to the CRC data store in last 4 bytes of Flash area (app code)
  * if comapare error , stay in Boot area (boot code) 

![Scenario : Boot area (boot code) — boot compare check err](../img/boot_compare_check_err.jpg)

* any other custom user defined condition

* __programming Flash area (app code) flow__
  * refer the code flash sample function : Sample_CodeFlashControl and modify as : 
    * ==Sample_CodeFlashControl_Erase==
    * ==Sample_CodeFlashControl_SingleWrite==
    * __KEY POINT : SAMPLE_START_SECTION_SMP_CF__
  * after Flash area (app code) update finish , 
    * UART (xmodem , UART1 : P74/TX , P75/RX) : reboot MCU 
    * I2C (IICA0 , P62/SCL , P63/SDA): reboot MCU

xmodem
![Scenario : Boot area (boot code) — boot update finish](../img/boot_update_finish.jpg)

I2C
![Scenario : Boot area (boot code) — i2c transfer s program finish](../img/i2c_transfer_s_program_finish.jpg)

  * if CRC compare OK and no detect update inquiry , jump to Flash area (app code)

![Scenario : Boot area (boot code) — boot comapre ok jump to app](../img/boot_comapre_ok_jump_to_app.jpg)

* at project:RL78_F24_Basic_Boot_loader_UART_CRC , add timer to control reset flow
  * when entry boot code in upgrade process , count down to 30 sec and execute reboot MCU if no receive data from interface (XMODEM , IICA0)

![Scenario : Boot area (boot code) — boot timer irq couting](../img/boot_timer_irq_couting.jpg)

---

<a id="ram_flag"></a>

<a id="scenario-flash-area-app-code"></a>

## Execution and update requests in the App region

* set ==ram flag== store in ram specific area (ex : 0xFF700) 
  * change flag data and execute reset , when
    * receive interface boot command (ex : I2C , UART , ...) 

![Scenario : Flash area (app code) — app flag set](../img/app_flag_set.jpg)
![Scenario : Flash area (app code) — app flag set 2](../img/app_flag_set_2.jpg)

  * any other custom user defined condition (ex : ADC , GPIO etc)
  * use terminal (UART0 : P15/TX , P16/RX) , by press ==digit 3== ,to set ram flag and reset

![Scenario : Flash area (app code) — app digit 3](../img/app_digit_3.jpg)

* by press ==digit 1== to write data flash 
* by press ==digit 2== to read data flash

![Scenario : Flash area (app code) — app data flash wr](../img/app_data_flash_wr.jpg)

* at Flash area (app code) last 4 bytes , will add ==CRC data== after ==project compile finish==

![Scenario : Flash area (app code) — app code crc address](../img/app_code_crc_address.jpg)

[Topic index](index.html) · [Next](boot-startup.html)
