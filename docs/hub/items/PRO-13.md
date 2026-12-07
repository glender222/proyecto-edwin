---
id: PRO-13
tipo: feature
titulo: Conectar por Bluetooth, sin instalar nada en la laptop (Android)
estado: propuesta
owner: glender222
modulos:
  - android/app/src/main/kotlin
  - android/app/src/main/AndroidManifest.xml
  - lib/core/remote/bluetooth_client.dart
  - lib/features/connect/presentation/connect_screen.dart
tareas:
  - id: T1
    titulo: "Prueba corta con un Android y una laptop reales: decide si seguimos"
    asignado: null
    hecha: false
    depende_de: null
  - id: T2
    titulo: "App: conectarse como teclado Bluetooth (Android 9 o superior)"
    asignado: null
    hecha: false
    depende_de: T1
  - id: T3
    titulo: Guiar la primera vinculación y reconectar sola al abrir la app
    asignado: null
    hecha: false
    depende_de: T2
  - id: T4
    titulo: Ofrecer el QR en iPhone, en Android sin soporte y en PC sin Bluetooth
    asignado: null
    hecha: false
    depende_de: T2
ramas_vinculadas: []
---

**Para qué:** que la laptop no necesite ningún programa. El celular se conecta como un teclado Bluetooth, igual que los punteros de presentación, y envía las mismas teclas. No usa internet ni el servidor.

**Límites**
- Necesita Android 9 o superior, y no todos los modelos lo traen.
- iPhone no permite que una app haga de teclado: ahí queda el QR.
- La PC necesita Bluetooth.
- Android corta la conexión si la app deja de estar en pantalla, así que el celular tiene que quedarse encendido.
- El celular no ve qué programa está abierto; por eso la persona lo elige (PRO-12 T4).

**Primero T1.** Si no funciona en equipos reales, este ítem se cancela y seguimos con el QR.

Fuentes: [documentación de Android](https://developer.android.com/reference/android/bluetooth/BluetoothHidDevice), [foro de Apple](https://developer.apple.com/forums/thread/858265).
