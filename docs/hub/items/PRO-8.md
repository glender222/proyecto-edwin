---
id: PRO-8
tipo: chore
titulo: Unificar el nombre de la app y limpiar restos de la plantilla
estado: propuesta
owner: glender222
modulos:
  - lib/core/config/app_config.dart
  - lib/features
  - android/app/src/main/AndroidManifest.xml
  - .env.example.json
tareas:
  - id: T1
    titulo: "Elegir un solo nombre: PresentaControl, SlideQR o Proyecto Edwin"
    asignado: null
    hecha: false
    depende_de: null
  - id: T2
    titulo: Aplicar el nombre en Android, iOS y la app
    asignado: null
    hecha: false
    depende_de: T1
  - id: T3
    titulo: Quitar API_BASE_URL, que no se usa
    asignado: glender222
    hecha: false
    depende_de: null
  - id: T4
    titulo: Quitar o hacer real el contador de diapositivas de demostración
    asignado: null
    hecha: false
    depende_de: null
ramas_vinculadas: []
---
