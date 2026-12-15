"""Compile the actual PinLab output for the generic ESP32 Dev Module."""
import os
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

with TemporaryDirectory() as folder, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page()
    page.goto(Path("index.html").resolve().as_uri())
    page.set_default_timeout(5000)
    for sensor in ("dht22", "combo", "hcsr04", "ldr", "pir"):
        page.click(f'[data-id="{sensor}"]')
        if sensor == "hcsr04":
            page.click("#wireShift")
        for band in ([0] if sensor == "pir" else [0, 2]):
            if band:
                if sensor == "dht22":
                    page.select_option("#alarmMetric", "hum")
                page.fill("#band", str(band))
            assert page.is_enabled("#download")
            code = page.text_content("#code")
            assert "void loop()" in code
            name = f"lab_{sensor}_{band}"
            path = Path(folder) / name
            path.mkdir()
            (path / f"{name}.ino").write_text(code, encoding="utf-8")
            print("Compiling", name, flush=True)
            run(["arduino-cli", "compile", "--fqbn", "esp32:esp32:esp32",
                 "--jobs", "2", str(path)], check=True)
    browser.close()
