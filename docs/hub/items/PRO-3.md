---
id: PRO-3
tipo: bug
titulo: La laptop salta diapositivas tras un corte y no avisa del celular conectado
estado: propuesta
owner: glender222
modulos:
  - desktop-app/protocol.go
  - desktop-app/protocol_test.go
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
    hecha: false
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

**Qué pasa hoy** (comprobado en una simulación con el código real)
- Si la laptop pierde el Wi-Fi, los toques se acumulan y al volver se presionan todos de golpe: en 20 s de corte, 4 diapositivas de más.
- Nunca muestra que el celular se conectó.
- No confirma que presionó la tecla, así que el celular no puede saberlo.

**Visto en el código:** si se pide un código nuevo mientras está reconectando, no hace caso. Tampoco se minimiza, y las teclas van a la ventana que está al frente.

**Cómo debe quedar:** avisa «Celular conectado», se quita del medio, confirma cada tecla y descarta las atrasadas (junto con PRO-1 T5).
