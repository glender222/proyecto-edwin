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

**Qué pasa hoy:** «Iniciar» siempre envía F5 y «Negro» siempre envía B, sin mirar qué programa está al frente.

| Programa | Iniciar | Pantalla negra con B |
|---|---|---|
| PowerPoint de escritorio | F5 | sí |
| Google Slides | Ctrl+F5 (F5 solo recarga la página) | sí |
| PowerPoint web | Ctrl+F5 (F5 solo recarga la página) | no figura en su ayuda |
| Canva | por confirmar | no: desenfoca (por confirmar) |

«Siguiente» y «Atrás» usan las flechas, que sirven en todos.

Sale de la ayuda oficial de [Google Slides](https://support.google.com/docs/answer/1696717?hl=en) y [PowerPoint](https://support.microsoft.com/en-us/office/use-keyboard-shortcuts-to-deliver-powerpoint-presentations-1524ffce-bd2a-45f4-9a7f-f18b992b93a0). **Falta probarlo en los programas reales (T3).**
