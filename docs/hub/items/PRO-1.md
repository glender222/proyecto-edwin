---
id: PRO-1
tipo: bug
titulo: Reforzar la estabilidad y validación del servidor
estado: en_curso
owner: glender222
modulos:
  - laptop-receiver/server.mjs
  - laptop-receiver/test/server.test.mjs
tareas:
  - id: T1
    titulo: Validar las entradas HTTP y WebSocket y manejar sus errores
    asignado: glender222
    hecha: true
    depende_de: null
  - id: T2
    titulo: Agregar límites de uso y de tamaño de mensajes
    asignado: glender222
    hecha: true
    depende_de: null
  - id: T3
    titulo: Revisar el acceso a la sala por defecto en modo nube
    asignado: null
    hecha: false
    depende_de: null
  - id: T4
    titulo: Cubrir los casos de error con pruebas
    asignado: glender222
    hecha: true
    depende_de: T1
  - id: T5
    titulo: Detectar conexiones muertas, reabrir la sala de la laptop tras un reinicio y reenviar su confirmación
    asignado: glender222
    hecha: true
    depende_de: null
ramas_vinculadas: []
---

**Estado:** T1, T2, T4 y T5 están resueltas en la rama de PRO-14, que todavía no está en `main`. Queda T3.
