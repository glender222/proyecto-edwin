# PresentaControl — Control Remoto de Presentaciones por QR

Controla **PowerPoint, Canva, Google Slides, LibreOffice Impress o PDF** desde tu celular escaneando un código QR.

## Componentes del repositorio

1. **Web y Relay Multi-Sala (`laptop-receiver/`):**
   - Servidor Node.js ligero (`ws` + `qrcode`) desplegable en local o en Docker/Azure (`DISABLE_LOCAL_KEYS=1`).
   - Web limpia para descargar `PresentaControl.exe` (Windows) o `PresentaControl-linux` (Linux), o presentar imágenes/diapositivas directo desde el navegador.
2. **App de Escritorio Nativa en Go (`desktop-app/`):**
   - **Windows (`PresentaControl.exe`):** ventana gráfica nativa Win32 (sin consola) + inyección de teclas `user32.dll` (`KEYEVENTF_EXTENDEDKEY`).
   - **Linux (`PresentaControl-linux`):** ventana gráfica GTK3 + Cairo + inyección de teclas X11 (`libX11` / `libXtst`).
   - Se conecta por WebSocket saliente al servidor (sin abrir puertos entrantes ni bloquearse por Firewall), genera una sala propia y dibuja el QR directo en su ventana.
3. **App Móvil en Flutter (`lib/`):**
   - Escáner QR (`mobile_scanner`) + respaldo manual, control remoto con botones grandes **SIGUIENTE / ATRÁS**, **Iniciar (`F5`)**, **Negro (`B`)** y vibración háptica.

---

## Comandos principales

| Comando | Qué hace |
| :--- | :--- |
| `make desktop-build` | Compila `PresentaControl.exe` (Windows) y `PresentaControl-linux` (Linux) en `laptop-receiver/downloads/` |
| `make test-all` | Ejecuta las pruebas de Go (`desktop-app`), Node.js (`laptop-receiver`), `flutter analyze` y `flutter test` |
| `make receiver` | Levanta el servidor web/relay localmente en el puerto `3000` |
| `make run` | Ejecuta la app móvil en Android (`Pixel_7` o teléfono por `adb`) |
| `make apk` | Compila el APK de depuración (`app-debug.apk`) |
