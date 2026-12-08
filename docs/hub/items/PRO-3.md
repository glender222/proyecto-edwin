---
id: PRO-3
tipo: bug
titulo: La laptop salta diapositivas tras un corte y no avisa del celular conectado
estado: en_curso
owner: glender222
modulos:
  - desktop-app/protocol.go
  - desktop-app/protocol_test.go
  - desktop-app/view.go
  - desktop-app/ui_windows.go
  - desktop-app/ui_linux.go
tareas:
  - id: T1
    titulo: Enviar a la app de escritorio la cantidad de celulares conectados (server.mjs, coordinar con PRO-1)
    asignado: glender222
    hecha: true
    depende_de: null
  - id: T2
    titulo: Crear sala nueva aunque se pida durante una reconexión
    asignado: glender222
    hecha: true
    depende_de: null
  - id: T3
    titulo: Probar ambos casos en Go y Node.js
    asignado: glender222
    hecha: true
    depende_de: T1
  - id: T4
    titulo: Confirmar al celular cada tecla presionada y descartar las atrasadas
    asignado: glender222
    hecha: true
    depende_de: null
  - id: T5
    titulo: Minimizar la ventana sola cuando se conecta el celular
    asignado: glender222
    hecha: true
    depende_de: null
ramas_vinculadas: []
---

**Estado:** resuelto en la rama de PRO-14, que todavía no está en `main`.

**Qué pasaba** (comprobado en una simulación con el código real)
- Si la laptop perdía el Wi-Fi, los toques se acumulaban y al volver se presionaban todos de golpe: en 20 s de corte, 4 diapositivas de más.
- Nunca mostraba que el celular se había conectado.
- No confirmaba que había presionado la tecla, así que el celular no podía saberlo.
- Si se pedía un código nuevo mientras reconectaba, no hacía caso.

**Cómo queda:** avisa que el ponente está conectado, se quita del medio, confirma cada tecla y descarta las atrasadas.
