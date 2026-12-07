---
id: PRO-13
tipo: feature
titulo: Conectar por Bluetooth, sin instalar nada en la laptop (Android)
estado: cancelada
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

**Cancelado.** El ponente está arriba, lejos de la laptop, y el Bluetooth no es confiable a esa distancia. La conexión es por Wi-Fi, con el programa en la laptop que proyecta.
