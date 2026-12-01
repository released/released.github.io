[Topic index](index.html) · [Knowledge base index](https://released.github.io/)

# XMODEM update

<!-- CHAPTER_SCOPE -->
XMODEM update: configuration locations, operation screens, and corresponding code/document links.

- The models, clock, pin, addresses, and tool interfaces shown are conditions of the respective reference projects. They do not define a fixed configuration for every model.
- Actual settings and results follow the selected MCU manual, project configuration, linker map, and measurements<br>Original documentation and example links are retained in each section.



---

<a id="project-boot-code-modifictaion---xmodem-update-flow"></a>

## Project : boot code modification - xmodem update flow

below is at xmodem update when g_app_required_update == 1
![Project : boot code modifictaion - xmodem update flow — xmodem code 01](../img/xmodem_code_01.jpg)

when trig update flow , will wait for xmodem from PC host
![Project : boot code modifictaion - xmodem update flow — xmodem erase](../img/xmodem_erase.jpg)

use teraterm , to send file under xmodem
![Project : boot code modifictaion - xmodem update flow — xmodem send](../img/xmodem_send.jpg)

when under transmit binary file
![Project : boot code modifictaion - xmodem update flow — xmodem under xfer](../img/xmodem_under_xfer.jpg)

trasmit time , update RL78 F24 app code : 236K
* with boot code enable log message (xmodem.c , check debug3) , spent 41 sec
![Project : boot code modifictaion - xmodem update flow — xmodem under xfer2](../img/xmodem_under_xfer2.jpg)
* without boot code enable log message (xmodem.c , check debug3) , spent 40 sec
![Project : boot code modifictaion - xmodem update flow — xmodem under xfer3](../img/xmodem_under_xfer3.jpg)

when update app code finish
![Project : boot code modifictaion - xmodem update flow — xmodem program finish](../img/xmodem_program_finish.jpg)

[Topic index](index.html) · [Previous](i2c.html) · [Next](boot-build.html)
