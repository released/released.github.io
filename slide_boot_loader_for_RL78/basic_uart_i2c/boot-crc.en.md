[Topic index](index.html) · [Knowledge base index](https://released.github.io/)

# Boot CRC

<!-- CHAPTER_SCOPE -->
Boot CRC: configuration locations, operation screens, and corresponding code/document links.

- The models, clock, pin, addresses, and tool interfaces shown are conditions of the respective reference projects. They do not define a fixed configuration for every model.
- Actual settings and results follow the selected MCU manual, project configuration, linker map, and measurements<br>Original documentation and example links are retained in each section.



---

<a id="project-boot-code-modifictaion---add-crc-compare-1"></a>

## Project : boot code modification - add CRC compare (1)

* register CRC compare into Boot area (boot code) project 
* purpose: 
  * condition check (check and compare app code CRC , prevent jump into corrupted app code)

![Project : boot code modifictaion - add CRC compare (1) — crc 01](../img/crc_01.jpg)
![Project : boot code modifictaion - add CRC compare (1) — crc 01 2](../img/crc_01_2.jpg)
![Project : boot code modifictaion - add CRC compare (1) — crc 01 3](../img/crc_01_3.jpg)

---

<a id="project-boot-code-modifictaion---add-crc-compare-2"></a>

## Project : boot code modification - add CRC compare (2)

<br/>
<span style="color:#FF0000">
CRC in app code last 4 bytes will be added after compile at <b><u>app code project</u></b> by use SRecord tool<br/><br/>
</span>


![Project : boot code modifictaion - add CRC compare (2) — app hex output CRC](../img/app_hex_output_CRC.jpg)

[Topic index](index.html) · [Previous](boot-startup.html) · [Next](boot-driver.html)
