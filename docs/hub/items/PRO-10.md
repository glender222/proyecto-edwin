---
id: PRO-10
tipo: feature
titulo: "Para después: controlar desde el navegador, sin instalar la app"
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
    titulo: "App de escritorio: mostrar el QR como enlace"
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
    asignado: glender222
    hecha: false
    depende_de: null
  - id: T8
    titulo: Probar en un Android y un iPhone reales
    asignado: null
    hecha: false
    depende_de: T3
ramas_vinculadas: []
---

**Aplazado.** Primero, que el flujo de la app funcione bien (PRO-2, PRO-1, PRO-3 y PRO-12). Esto se retoma al publicar, junto con PRO-5 y PRO-7.

**Idea:** que el QR sea un enlace `https://…/c#CLAVE` que la cámara normal del celular abra en el navegador, con el mismo control que la app.

**Lo que ya se probó en un prototipo** (navegador emulado, con la latencia real de 157 ms)
- Del enlace al control listo: 1,1 s.
- Una página HTML propia pesa unos 2 KB comprimida; Flutter web, unos 2,9 MB.
- Sin HTTPS, el navegador no deja mantener la pantalla encendida.

Falta probar en celulares reales (T8).
