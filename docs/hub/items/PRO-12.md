---
id: PRO-12
tipo: feature
titulo: "Controlar cada programa: PowerPoint, Google Slides, Canva, PDF y videos"
estado: propuesta
owner: glender222
modulos:
  - lib/features/remote/presentation/remote_screen.dart
  - lib/core/remote/remote_models.dart
  - desktop-app/injector_windows.go
  - desktop-app/injector_linux.go
  - laptop-receiver/key_injector.mjs
  - laptop-receiver/windows_agent.mjs
tareas:
  - id: T1
    titulo: Reconocer el programa que está al frente y enviar su atajo para iniciar
    asignado: glender222
    hecha: false
    depende_de: null
  - id: T2
    titulo: Pantalla negra propia que funcione igual en todos los programas
    asignado: glender222
    hecha: false
    depende_de: null
  - id: T3
    titulo: Probar en PowerPoint, Google Slides, Canva y PDF, con videos
    asignado: null
    hecha: false
    depende_de: T1
  - id: T4
    titulo: "App: mostrar qué programa se está controlando"
    asignado: glender222
    hecha: false
    depende_de: null
  - id: T5
    titulo: Botón para reproducir y pausar videos
    asignado: glender222
    hecha: false
    depende_de: null
ramas_vinculadas: []
---

**Meta:** un solo control que sirva con lo que la gente usa para exponer, incluido reproducir y pausar videos.

**Qué pasa hoy:** «Iniciar» siempre envía F5 y «Negro» siempre envía B, sin mirar el programa. No hay botón de video.

| Programa | Pasar | Iniciar | Video | Pantalla negra |
|---|---|---|---|---|
| PowerPoint de escritorio | flechas | F5 | Alt+P (solo videos insertados desde un archivo, no en línea) | B |
| Google Slides | flechas | Ctrl+F5 | K (por probar mientras se presenta) | B |
| PowerPoint web | flechas | Ctrl+F5 | no figura | no figura |
| Canva | flechas | Ctrl+Alt+P (por probar) | Espacio (por probar) | no: B desenfoca |
| PDF en Chrome | flechas (probado en Chromium) | botón Presentar | no aplica | no tiene |
| PDF en Adobe Reader | flechas (por probar) | Ctrl+L | no aplica | por confirmar |

**Cómo debe quedar:** la persona elige una vez con qué expone, la app lo recuerda y muestra solo los botones que sirven ahí.

Fuentes: [Google Slides](https://support.google.com/docs/answer/1696717?hl=en), [PowerPoint](https://support.microsoft.com/en-us/topic/use-keyboard-shortcuts-to-deliver-powerpoint-presentations-1524ffce-bd2a-45f4-9a7f-f18b992b93a0). Lo de Canva sale de listas de terceros. **Falta probar en los programas reales (T3).**
