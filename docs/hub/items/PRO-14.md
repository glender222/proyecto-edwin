---
id: PRO-14
tipo: feature
titulo: Conectar con un código de 6 números
estado: propuesta
owner: glender222
modulos:
  - laptop-receiver/server.mjs
  - laptop-receiver/public
  - desktop-app/protocol.go
  - desktop-app/ui_windows.go
  - desktop-app/ui_linux.go
  - lib/features/connect/presentation/connect_screen.dart
  - lib/core/remote
  - lib/core/config/app_config.dart
tareas:
  - id: T1
    titulo: "Servidor: entrar con el código, un celular a la vez y límite de intentos"
    asignado: glender222
    hecha: false
    depende_de: null
  - id: T2
    titulo: "Laptop: código en grande, que se oculta al conectar, y botón «Nuevo ponente»"
    asignado: null
    hecha: false
    depende_de: T1
  - id: T3
    titulo: "App: escribir el código y volver sola a la presentación"
    asignado: null
    hecha: false
    depende_de: T1
  - id: T4
    titulo: Probar el flujo completo con una presentación real
    asignado: null
    hecha: false
    depende_de: T3
ramas_vinculadas: []
---
