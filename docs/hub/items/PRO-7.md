---
id: PRO-7
tipo: feature
titulo: Publicar la versión 1.0.0 para descargar
estado: propuesta
owner: glender222
modulos:
  - android/app/build.gradle.kts
  - .github/workflows/release.yml
  - LICENSE
tareas:
  - id: T1
    titulo: Configurar la firma de release de Android sin subir las claves
    asignado: null
    hecha: false
    depende_de: null
  - id: T2
    titulo: Elegir y agregar una licencia
    asignado: null
    hecha: false
    depende_de: null
  - id: T3
    titulo: Publicar .exe, binario de Linux y APK en GitHub Releases
    asignado: null
    hecha: false
    depende_de: T1
  - id: T4
    titulo: Publicar el programa de Windows en Microsoft Store (MSIX), con ícono y nombre propios
    asignado: null
    hecha: false
    depende_de: null
  - id: T5
    titulo: Quitar el conector .bat que ejecuta PowerShell
    asignado: null
    hecha: false
    depende_de: null
ramas_vinculadas: []
---
