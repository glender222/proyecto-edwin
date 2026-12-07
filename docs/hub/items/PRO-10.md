---
id: PRO-10
tipo: feature
titulo: Conectar el celular escaneando el QR con la cámara, sin instalar nada
estado: propuesta
owner: glender222
modulos:
  - laptop-receiver/public/control.html
  - laptop-receiver/public/index.html
  - laptop-receiver/server.mjs
  - desktop-app/protocol.go
  - desktop-app/ui_windows.go
  - desktop-app/ui_linux.go
tareas:
  - id: T1
    titulo: "Servidor: conectar con la clave del enlace y saber si la laptop está en línea"
    asignado: null
    hecha: false
    depende_de: null
  - id: T2
    titulo: Página de control para el navegador del celular
    asignado: null
    hecha: false
    depende_de: T1
  - id: T3
    titulo: "App de escritorio: QR como enlace, confirmar la conexión y minimizarse sola"
    asignado: null
    hecha: false
    depende_de: T1
  - id: T4
    titulo: Cerrar el QR tras el primer celular, con botón «Agregar otro celular»
    asignado: null
    hecha: false
    depende_de: T3
  - id: T5
    titulo: "App móvil: leer el enlace nuevo y seguir aceptando el QR actual"
    asignado: null
    hecha: false
    depende_de: T1
  - id: T6
    titulo: Cambiar IP, sala y token por un solo código corto
    asignado: null
    hecha: false
    depende_de: T1
  - id: T7
    titulo: "Página de inicio: que el QR de la demo no se confunda con el que controla la presentación"
    asignado: null
    hecha: false
    depende_de: null
  - id: T8
    titulo: Probar en un Android y un iPhone reales
    asignado: null
    hecha: false
    depende_de: T3
ramas_vinculadas: []
---
