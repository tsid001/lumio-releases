<div align="center">
  <img src="docs/assets/logo.png" alt="Lumio Logo" width="96" height="96" />
  <h1>Lumio</h1>
  <p><strong>Precision Ambient Lighting Ecosystem — ESP32-C3 Firmware, Windows Sync &amp; Android Controller</strong></p>
  <p>
    <a href="https://tsid001.github.io/lumio-releases/">Product Website</a> &bull;
    <a href="https://github.com/tsid001/lumio-releases/releases/latest">Latest Releases</a> &bull;
    <a href="#features">Features</a> &bull;
    <a href="#shortcuts">Shortcuts</a>
  </p>
</div>

---

## Downloads

| Platform | Package | Version | Link |
| :--- | :--- | :--- | :--- |
| **Windows (Installer)** | `LumioSync-Setup.exe` | `v2.3.0` | [Download Installer](https://github.com/tsid001/lumio-releases/releases/latest/download/LumioSync-Setup.exe) |
| **Windows (Portable)** | `LumioSync-Portable.exe` | `v2.3.0` | [Download Portable](https://github.com/tsid001/lumio-releases/releases/latest/download/LumioSync-Portable.exe) |
| **Android** | `LumioSync-Android.apk` | `v2.3.0` | [Download APK](https://github.com/tsid001/lumio-releases/releases/latest/download/LumioSync-Android.apk) |

---

## Features

### Smart Lamp Firmware (`v1.7` · ESP32-C3)
- **Zero-Glitch DMA LED Engine:** Hardware SPI2 GDMA output at 60 FPS with 12-bit temporal dithering and ultra-soft dimming curves.
- **Instant Bluetooth & LAN Auth:** Approval-free NimBLE GATT onboarding (`ping`, `auth`, `rename`, `wifi`) and HMAC-SHA256 authenticated UDP (`4049`) streaming.
- **Wireless OTA & Rollback:** Signed-partition local OTA (`/api/ota`) with automatic boot verification and rollback protection.
- **Smart Multi-Controller Governance:** Seamless arbitration between Windows Desktop and Android without packet collisions or flicker.
- **Lumio Lite Web Portal:** Lightweight fallback browser interface for quick Power, Brightness, White presets, Mood swatches, and Modes.

### Lumio Sync Desktop (`v2.3.0` · Windows)
- **Ultra-Lightweight Screen Sync:** DXGI Desktop Duplication capture (~1–2% CPU) across 4 profiles — **Cinema**, **Gaming**, **Ambient**, and **Audio**.
- **WASAPI Audio Visualizer:** Real-time 3-band crossover (`Low 20–250 Hz`, `Mid 250–2 kHz`, `High 2–16 kHz`) with selectable output device and sensitivity controls.
- **Full Standalone Studio:** 2000K–6500K White tuning, Mood color wheel, 7 animated Modes, 8 Atmosphere Palettes, Sleep Fade Timer, and interactive 24-hour Daily Light Curve.
- **Bluetooth Quick Connect:** Scan nearby lamps, **Ping** physically to verify the unit, assign desk placement (`Monitor` / `Room Ambient`), and provision Wi-Fi over BLE.
- **Silent Auto-Updates:** Background release version checks with permission-gated wireless lamp OTA and desktop self-update.

### Lumio Android (`v2.3.0`)
- **Complete Mobile Studio:** White, Mood, Modes, Daily Schedules, Sleep Timer, Bluetooth Quick Connect, and wireless lamp OTA.
- **Conditional Audio Visualizer:** Unlocks automatically when the lamp is paired with a PC, with live PC/Android governance handoff.
- **Self-Updating APK:** Checks for newer Android and firmware releases and launches the native package installer on approval.

### Privacy & Architecture
- **100% Local Control:** Zero cloud accounts, zero telemetry, and zero internet transmission of screen or audio data.
- **Transient Processing:** Display and microphone signals are analyzed strictly in volatile RAM and never stored or transmitted externally.

---

## Global Shortcuts (Windows)

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + Shift + L` | Toggle Sync Active / Standby |
| `Ctrl + Shift + 1` | Switch to **Cinema** |
| `Ctrl + Shift + 2` | Switch to **Gaming** |
| `Ctrl + Shift + 3` | Switch to **Ambient** |
| `Ctrl + Shift + 4` | Switch to **Audio** |
| `Ctrl + Shift + M` | Cycle Sync Modes |

---

<p align="center">Crafted by <strong>TSR</strong></p>
