---
id: PRO-3
tipo: bug
titulo: La app de escritorio no muestra el celular conectado
estado: propuesta
owner: glender222
modulos:
  - desktop-app/protocol.go
  - desktop-app/protocol_test.go
tareas:
  - id: T1
    titulo: Enviar a la app de escritorio la cantidad de celulares conectados (server.mjs, coordinar con PRO-1)
    asignado: null
    hecha: false
    depende_de: null
  - id: T2
    titulo: Crear sala nueva aunque se pida durante una reconexión
    asignado: null
    hecha: false
    depende_de: null
  - id: T3
    titulo: Probar ambos casos en Go y Node.js
    asignado: null
    hecha: false
    depende_de: T1
  - id: T4
    titulo: Confirmar al celular cada tecla presionada y descartar las atrasadas
    asignado: null
    hecha: false
    depende_de: null
  - id: T5
    titulo: Minimizar la ventana sola cuando se conecta el celular
    asignado: null
    hecha: false
    depende_de: null
ramas_vinculadas: []
---
