---
id: PRO-12
tipo: bug
titulo: Los botones «Iniciar» y «Negro» no sirven en todos los programas
estado: propuesta
owner: glender222
modulos:
  - desktop-app/injector_windows.go
  - desktop-app/injector_linux.go
  - laptop-receiver/key_injector.mjs
  - laptop-receiver/windows_agent.mjs
tareas:
  - id: T1
    titulo: Reconocer el programa que está al frente y enviar su atajo para iniciar
    asignado: null
    hecha: false
    depende_de: null
  - id: T2
    titulo: Pantalla negra propia que funcione igual en todos los programas
    asignado: null
    hecha: false
    depende_de: null
  - id: T3
    titulo: Probar en PowerPoint, Google Slides, Canva y PDF
    asignado: null
    hecha: false
    depende_de: T1
ramas_vinculadas: []
---
