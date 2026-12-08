---
id: PRO-4
tipo: bug
titulo: Permitir escanear el QR y conectarse desde iPhone
estado: propuesta
owner: glender222
modulos:
  - ios/Runner/Info.plist
tareas:
  - id: T1
    titulo: Agregar el permiso de cámara (NSCameraUsageDescription)
    asignado: null
    hecha: false
    depende_de: null
  - id: T2
    titulo: Configurar el acceso a la red local
    asignado: null
    hecha: false
    depende_de: null
  - id: T3
    titulo: Probar en un iPhone real
    asignado: null
    hecha: false
    depende_de: T1
  - id: T4
    titulo: Mantener la pantalla encendida y recordar la sesión en iPhone (hoy solo en Android, lib/core/device/device.dart)
    asignado: null
    hecha: false
    depende_de: null
ramas_vinculadas: []
---
