---
title: Talking To An OLED
description: "Using only Bare-Metal Programming to display your image on an OLED. This should be the last one on Arduino, might look into espressif chips :)"
pubDate: 'Dec 18 2026'
heroImage: '../../assets/Blog_images/Oled-talking/scary_oled.png'
tags:
  - Embedded Programming 
  - Micro-Controller
type:
  - Project
is_anchor: 'yes'
---

So peeps who spend their initial engineering days trying to communicate with an OLED just use Adafruit's library \cite{https://github.com/adafruit/Adafruit_SSD1306} {Adafruit's OLED library} which has defined multiple ISR's and layers of abstraction to make it easy for them to display their images as simply as possible. Here I'll talk about how ATMega328p chip uses the Two Wire Serial Communication to order OLED around.



## What is I2C communication

I2C communication, also alternatively refered to as TWI communication by AVR (Because of some legalities introduced by Philips), is a synchronous, half-duplex serial bus communication protocol which is mainly used by microcontrollers to talk to multiple devices like oled, displays, sensors. etc. 

In order to understand how I2C worked in the MCU, I have scoured through the reference manual for ATMega328p \cite{https://ww1.microchip.com/downloads/en/DeviceDoc/Atmel-7810-Automotive-Microcontrollers-ATmega328P_Datasheet.pdf} {ATMega328p reference manual}. The Master device (in our case it's the MCU) usually sends bits in a particular order to communicate with a particular slave device (the oled in our case) to initiate , transmit data, and end the communication.

I'll explain it step by step from start to the end.


### Setting up TWI state for machine

TWI mainly performs the communications using two in built wires/lines:-
- `SDA` :- Serial Data is responsible for carrying the data bits between the master and slave devices.
- `SCL` :- Serial Clock maintains the synchronous nature of communication between the master and the slaves.

![blog placeholder](../../assets/Blog_images/Oled-talking/i2c_master_slave.png)

Apart from pulling up the internal pull up registers for these two lines, we also need to set three bits of the TWCR register:-
- `TWEN` :- Enables the TWI serial interface.
- `TWINT` :- Needs to be written in order to be cleared (W1C hardware flag), since TWI hardware won't start the next bus operation while TWINT is set.



### Status codes

Whenever a TWI operation is completed, the TWINT bit gets set. Using this as an indicator, we can check the status code that has been returned by TWI hardware in the TWSR register. You can refer pages 186 to 195 to understand the different TWI status codes that are returned after sending certain TWI operations in specific modes.

In my source code, I have included a TWI_debug_msg function which returns the value of the TWSR register after operations using the serial monitor.



### Steps to order the OLED what to draw

Enough about the technicalities of TWI, here are the steps that I followed :-

#### TWI_init

Setup the TWI state for the machine as dicussed earlier

#### Setting Slave mode

Each device that would like to communicate with the board has an address baked into it's hardware. Using this address (it was 0x3c for my OLED), we tell the TWI hardware of our board to select the slave having this address while simultaneously setting the slave to write mode so that we can set the buffer contents for the OLED. This is done by setting the address and the mode of the slave in TWDR and sending it to the TWI hardware. With the status code returned, you can check if the slave's' address was correct and if it was pinged correctly.

#### Sending control byte

At this point I started referring the datasheet for the oled_ssd1306 \cite{https://cdn-shop.adafruit.com/datasheets/SSD1306.pdf} {Datasheet for OLED_SSD1306} to see how to provide it the commands and data. You can refer from page 20 of the datasheet to understand about the command bytes. After sending the SLAW address to the TWI hardware, we have to send a control byte to specify whether the incoming bytes will be command bytes or data bytes.

![blog placeholder](../../assets/Blog_images/Oled-talking/i2c_bus_data_format.png)

#### Creating command list for OLED

I have added a small description for each of the commands that are used. If you wish to understand more, you can go and refer the Adafruits ssd1306 begin function \cite{https://github.com/adafruit/Adafruit_SSD1306/blob/master/Adafruit_SSD1306.cpp#L496} {Adafruit_SSD1306 source code} to start up the oled.
```
    command_list[cnt++] = 0xAE ;// Switching display off
    command_list[cnt++] = 0xD5; // Setting display clock ratio frequency
    command_list[cnt++] = 0x80; // This is the value of clock ratio frequency
    command_list[cnt++] = 0xA8; // Setting multiplex
    command_list[cnt++] = 63; // This is multiplex of height-1
    command_list[cnt++] = 0xD3; // Setting display offset
    command_list[cnt++] = 0x0; // Display offset is 0
    command_list[cnt++] = 0x40 | 0x0; //Set display start line
    command_list[cnt++] = 0x8D; // Charge pump setting
    command_list[cnt++] = 0x14; // Enable charge pump during display on
    command_list[cnt++] = 0x20; // Setting addressing mode
    command_list[cnt++] = 0x0; // Horizontal Memory addressing mode
    command_list[cnt++] = 0xA1; // Set segment-remap
    command_list[cnt++] = 0xC8; // Set COMSCAN direction in descending order
    command_list[cnt++] = 0xDA; // Set COM pins
    command_list[cnt++] = 0x12; // Alternative COM pin configuration and disable COM left right remap
    command_list[cnt++] = 0x81; // Set Contrast
    command_list[cnt++] = 0xCF; // Contrast value
    command_list[cnt++] = 0xD9; // Set pre-charge period
    command_list[cnt++] = 0xF1; // Pre-charge period of total of about 1CLK in phase 1 and 15DCLK in phase 2
    command_list[cnt++] = 0xDB; // Sets Vcomh , will understand what this does in the future
    command_list[cnt++] = 0x40; // Sets its value which isnt mentioned in the documentation table
    command_list[cnt++] = 0xA4; // Sets entire display on with output following RAM content
    command_list[cnt++] = 0xA6; // Sets normal display where 1 in RAM means ON in display and vice versa
    command_list[cnt++] = 0x2E; // Deactivates scrolling
    command_list[cnt++] = 0XAF; // Display ON in normal mode
```

After getting this list ready, we just ave to send these commands one after the other and make sure that the status register isn't giving an error back.

#### Starting a new TWI connection for the data bits

Since we had already sent the control byte specifying that only command bytes are to be sent, we finish stop the current TWI connection and start a new one. In this one we perform the same procedure of specifying write mode for the slave but we send a control byte specifying that all the incoming bytes were going to be data bytes instead.

#### That's it

Just send the bytes of the image we want to display and see them on the OLED. PS:- Read through the documentation by wihtout AI assisstance to improve your brain cells. Toodles 👋