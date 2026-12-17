# PinLab — Virtual ESP32 Sensor Lab

**Wire it, simulate it, ship the code.** PinLab is a browser-based virtual lab for ESP32 sensor prototyping. Students who don't have hardware yet (or don't want to fry a sensor finding out) can pick a sensor, see exactly how it wires to an ESP32 DevKit, watch realistic live readings respond to a simulated environment, set an alarm rule, and export starter Arduino sketches — all without installing anything.

Built during Syntax Hacks 2026 (Dec 14, 2026 – Jan 17, 2027).

[Launch PinLab](https://123awdwdwd.github.io/pinlab-esp32-virtual-lab/) · [Launch PinLab Pro](https://123awdwdwd.github.io/pinlab-esp32-virtual-lab/pro.html) · [Watch or download the 48-second walkthrough](docs/demo.mp4)

![PinLab showing live temperature and humidity during the heat wave](docs/lab.jpg)

## PinLab Pro

The Pro bench extends PinLab from one sensor at a time to a free-form lab:

- **8 draggable modules** — DHT22, HC-SR04, LDR, OLED, LED, buzzer, soil moisture, MQ-2
- **Pin-by-pin jumper wiring** with red dashed warnings for wrong power, ADC, or input-only connections
- **6 experiment presets**, environment sliders, and alarm thresholds
- **6-channel oscilloscope** with CSV export and a serial monitor
- **Arduino and MicroPython code generation** from the actual wiring on the bench
- **Fault injection and diagnosis** — loose contact, missing I2C pull-up, power sag, and more, with guided troubleshooting
- **Reloadable presets** to reset the bench to a known wiring setup; custom wiring is not saved

Open `pro.html` in a browser, or use the live demo. No build step, no dependencies, no API keys. Generated sketches target the standard Arduino-ESP32 core and MicroPython; they have not been validated on physical hardware here. Check wiring and voltage levels before connecting real modules — a typical HC-SR04 ECHO pin outputs 5 V and needs a level shifter before an ESP32 input.

## PinLab 2.2

- **First visit** — the five-step guide links directly to the lab controls. Close it whenever you like. Reopen it from the header area.
- **Mobile** — a sticky navigation bar links to sensors, the live plot, wiring, alarms and code. Tap either end of a wire in sequence, starting on the sensor.
- **Themes** — the header switches between light and dark layouts. The browser remembers this preference. The chart, board and code retain dark backgrounds for contrast.
- **Firmware checks** — [ESP32 sketches](https://github.com/123awdwdwd/pinlab-esp32-virtual-lab/actions/workflows/esp32.yml) builds nine programs directly from the browser generator for ESP32 Dev Module. The build checks syntax and linking. Actual wiring, timing and measurements still require hardware validation.

## PinLab 2.1

- **Inspect a trace.** Click the chart to pause and read the nearest sample. Use the left and right arrows to move the cursor. A dash marks a gap. Select a 10, 30 or 60 second window. The report follows your selected view. CSV retains up to 120 samples.
- **Control time.** Playback speeds range from 0.5× to 4×. Each step advances 0.5 simulation seconds. Pausing stops the clock and heat wave. Editing controls still previews new readings. Clear samples resets the clock and plot while preserving your settings. The serial pause button only freezes the text display.
- **Reduce alarm chatter.** Set a threshold above 30 °C and hysteresis of 3 °C. After a reading above 30 °C, the alarm remains on until temperature drops to 27 °C or lower. Below-threshold rules reverse the direction. In joint mode the light condition must still hold. The generated sketch uses the same logic. Zero preserves the original behavior.
- **Exchange projects.** Expand Experiment projects to save a named configuration locally or export JSON. Send this file to another user to import it. Loading replaces configuration and clears history. Scores, samples and fault attempts are excluded from project files. Import accepts PinLab v1 JSON up to 64 KiB.

## PinLab 2.0

- **Interactive wiring** — drag a gold sensor terminal to a board contact or select each end by tap or keyboard. Clear the leads to start from scratch. Restore wiring loads the preset. Each mode remembers its own connections. Incorrect or missing leads suspend the affected experiment and sketch export. The drawing groups the available contacts for practice and does not reproduce the physical pin order.
- **Fault lab** — diagnose a separate simulated DHT22 using five samples at a time. Change the reference temperature to distinguish a broken line, interference, constant offset or frozen output. Select a diagnosis and repair, verify the response and review elapsed time and score. Wrong submissions cost 10 points each. This exercise does not affect the main task score.
- **Report** — use Report → Print / PDF and choose Save as PDF in a compatible browser. The A4 layout includes the wiring (when enabled), chart, up to eight recent rows for the selected mode, alarm summary and latest completed fault exercise. History is limited to the last 120 samples across modes.

## Try it

Open the [live demo](https://123awdwdwd.github.io/pinlab-esp32-virtual-lab/) or run it locally (below). Pick a sensor on the left, drag the environment sliders, and watch the readings, chart, and alarm react. Then copy or download the generated `.ino` sketch.

To try the wiring challenge, select **HC-SR04**. Compare the direct ECHO connection with one using a level shifter. A blocked connection pauses distance readings, alarms, and sketch export. Choose the correct connection, move the distance slider, and observe the alarm and sketch.

### Three experiments

1. **Debug a connection.** In the DHT22 wiring card, select GPIO 26 for DATA. Read why the sketch expects GPIO 4, then correct it. The pin quiz checks the selected signal against the sketch. It does not rewire the simulation. The separate HC-SR04 voltage challenge gates actual simulated distance data.
2. **Compare a close obstacle with a timeout.** With ECHO shifted, set distance to 25 cm and use the default below-50 rule. Select *Simulate no echo*. The alarm stops and the CSV distance field becomes blank.
3. **Combine two sensors.** Choose **DHT22 + LDR**, set 35 °C and 200 lux. The default rule requires both temperature above 30 °C and light below 500 lux. Raise light to 900 lux to clear the alarm. Both conditions appear in the exported sketch.

Five tasks award 20 points each, once per browser profile. Guided demo actions earn no points. Exit the demo to restore the prior readings, plots and settings. Starting a demo stops a running heat wave. Language changes reload the page. Alarm rules, environment controls, wiring choices and scores persist in local storage when available. Samples and running timers are session-only.

## Features

- **4 simulated sensors** — DHT22 (temperature + humidity), HC-SR04 (ultrasonic distance), LDR module (ambient light), PIR HC-SR501 (motion)
- **Visual wiring diagram** — pin-by-pin connections to an ESP32 DevKit for the selected sensor
- **Live environment simulation** — temperature, humidity, light, and obstacle-distance sliders drive noisy, drifting sensor signals in real time
- **Live multi-channel chart** — 60 seconds of signal history on a canvas chart
- **Alarm rules** — pick a metric, threshold, and direction; the alarm state (and the buzzer pin in the generated code) follows your rule
- **Code generation** — clean, commented Arduino sketches per sensor, with the alarm rule baked in; one-click copy or `.ino` download
- **Heat-wave scenario** — one click runs a scripted environment change so you can watch thresholds trip

- **Serial monitor and CSV** — pause the display without stopping sampling. Export up to 120 recent samples with elapsed simulation seconds, active sensor, measurements, echo status, motion and alarm. Alarm is 1, 0 or NA when evaluation is unavailable.
- **Independent alarm rules** — temperature −5…45 °C, humidity 10…95 %RH, light 0…2000 lux and distance 2…300 cm. These limits match the virtual controls.
- **English interface** — the competition version is fully in English, including sketches and CSV column names.

## Setup steps

The browser simulator has no build step, runtime dependencies, or API keys. Hardware use is separate.

```bash
git clone https://github.com/123awdwdwd/pinlab-esp32-virtual-lab.git
cd pinlab-esp32-virtual-lab
# Option A: just open the file
open index.html        # macOS; use xdg-open on Linux, or double-click on Windows
# Option B: serve it
python3 -m http.server 8000
# then visit http://localhost:8000
```

To use the generated code on real hardware: install the Arduino IDE with the ESP32 board package, install the `DHT sensor library` (Adafruit) for DHT22 or DHT22 + LDR, paste the sketch, select your board and port, and check your wiring before uploading. The sketches have not been verified on physical hardware here.

**Hardware note:** A typical HC-SR04 emits 5 V on ECHO; use a suitable level shifter before the ESP32 input and a common ground. Never wire its 5 V ECHO straight to GPIO 18. ESP32 GPIO 26 is a logic signal, not a buzzer power supply. Use an appropriate driver or module. See [Espressif ESP32 FAQ](https://docs.espressif.com/projects/esp-faq/en/latest/hardware-related/hardware-design.html) and [Adafruit HC-SR04 pinout](https://learn.adafruit.com/ultrasonic-sonar-distance-sensors/pinouts).

## Architecture

Keep index.html, style.css and js/ together. Classic scripts support opening the project directly from disk.

```mermaid
flowchart TD
    Controls[Environment and sensor controls] --> Lab[lab.js rules and sampler]
    Demo[demo.js isolated session] --> Lab
    Sensors[sensors.js signals and wiring] --> Lab
    Lab --> Studio[studio.js playback, measurement and projects]
    Lab --> Bench[bench.js wiring, faults and reports]
    Lab --> Chart[chart.js history and thresholds]
    Lab --> Export[sketch.js Arduino export]
    Lab --> Monitor[Serial monitor and CSV]
    Lab --> Storage[Local settings and scores]
    Language[language.js translations] --> Controls
```

## Simulation limits

The browser adds random noise and gradual drift to slider values. It samples at a nominal 2 Hz. Background tabs may slow down. The chart uses simulation time. The monitor does not connect to a physical serial port. PIR events are random or manually triggered, and light is an uncalibrated linear estimate. Real sensors have different sampling intervals, tolerances and failure modes. This is a teaching model with predefined wiring checks, not an electrical circuit solver or a firmware emulator. The generated sketches have not been validated on hardware.

## Browser tests

From the repository root, with Python 3.12:

```sh
python -m pip install playwright==1.55.0
python -m playwright install chromium
python tests/browser.py
```

Set CHROMIUM to use an existing Chromium executable. GitHub Actions runs this suite on pushes and pull requests. Tests cover alarm limits, sensor switching, demonstration isolation, fault handling, task scoring, both downloads, saved settings and responsive layout.

## Run the firmware checks locally

Install the browser test dependencies above, Arduino CLI 1.2.2 and pyserial. From the project root run

```sh
arduino-cli core update-index
arduino-cli core install esp32:esp32@3.0.7
arduino-cli lib install "DHT sensor library@1.4.6"
python tests/compile.py
```

The suite checks DHT22 temperature and humidity, joint DHT22 and LDR, HC-SR04, LDR and PIR. Each adjustable mode runs with hysteresis off and on. No device is connected or flashed.

## AI tools disclosure

Per Syntax Hacks rules: this project was built with AI assistance (Muse, an AI assistant) for code generation and documentation, directed and reviewed by the author. ChatGPT assisted with implementation, localization, tests, the recorded walkthrough and documentation. No third-party code, templates, or assets are included — the HTML/CSS/JS is original to this project and has zero runtime dependencies.

## License

MIT — see [LICENSE](LICENSE).
