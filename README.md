# PinLab — Virtual ESP32 Sensor Lab

**Wire it, simulate it, ship the code.** PinLab is a browser-based virtual lab for ESP32 sensor prototyping. Students who don't have hardware yet (or don't want to fry a sensor finding out) can pick a sensor, see exactly how it wires to an ESP32 DevKit, watch realistic live readings respond to a simulated environment, set an alarm rule, and export starter Arduino sketches — all without installing anything.

Built during Syntax Hacks 2026 (Dec 14, 2026 – Jan 17, 2027).

## Try it

Open the [live demo](https://123awdwdwd.github.io/pinlab-esp32-virtual-lab/) or run it locally (below). Pick a sensor on the left, drag the environment sliders, and watch the readings, chart, and alarm react. Then copy or download the generated `.ino` sketch.

To try the wiring challenge, select **HC-SR04**. Compare the direct ECHO connection with one using a level shifter. A blocked connection pauses distance readings, alarms, and sketch export. Choose the correct connection, move the distance slider, and observe the alarm and sketch.

## Features

- **4 simulated sensors** — DHT22 (temperature + humidity), HC-SR04 (ultrasonic distance), LDR module (ambient light), PIR HC-SR501 (motion)
- **Visual wiring diagram** — pin-by-pin connections to an ESP32 DevKit for the selected sensor
- **Live environment simulation** — temperature, humidity, light, and obstacle-distance sliders drive noisy, drifting sensor signals in real time
- **Live multi-channel chart** — 60 seconds of signal history on a canvas chart
- **Alarm rules** — pick a metric, threshold, and direction; the alarm state (and the buzzer pin in the generated code) follows your rule
- **Code generation** — clean, commented Arduino sketches per sensor, with the alarm rule baked in; one-click copy or `.ino` download
- **Heat-wave scenario** — one click runs a scripted environment change so you can watch thresholds trip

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

To use the generated code on real hardware: install the Arduino IDE with the ESP32 board package, install the `DHT sensor library` (Adafruit) if you use the DHT22 sketch, paste the sketch, select your board and port, and check your wiring before uploading. The sketches have not been verified on physical hardware here.

**Hardware note:** A typical HC-SR04 emits 5 V on ECHO; use a suitable level shifter before the ESP32 input and a common ground. Never wire its 5 V ECHO straight to GPIO 18. ESP32 GPIO 26 is a logic signal, not a buzzer power supply. Use an appropriate driver or module. See [Espressif ESP32 FAQ](https://docs.espressif.com/projects/esp-faq/en/latest/hardware-related/hardware-design.html) and [Adafruit HC-SR04 pinout](https://learn.adafruit.com/ultrasonic-sonar-distance-sensors/pinouts).

## How it works

Everything is one self-contained `index.html` (vanilla HTML/CSS/JS, canvas chart, inline SVG wiring diagram). The simulator models each sensor with a base value from the environment sliders plus slow sinusoidal drift and random noise, sampled twice a second. The code generator templates a sketch per sensor and injects your alarm rule.

## Screenshots

See the images on the Devpost page: main lab view with live chart, wiring diagram, and generated code panel.

## AI tools disclosure

Per Syntax Hacks rules: this project was built with AI assistance (Muse, an AI assistant) for code generation and documentation, directed and reviewed by the author. ChatGPT assisted with the release review, wiring notes, and validation fixes. No third-party code, templates, or assets are included — the HTML/CSS/JS is original to this project and has zero runtime dependencies.

## License

MIT — see [LICENSE](LICENSE).
