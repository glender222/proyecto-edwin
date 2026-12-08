---
id: PRO-12
tipo: feature
titulo: "Controlar cada programa: PowerPoint, Google Slides, Canva, PDF y videos"
estado: en_curso
owner: glender222
modulos:
  - desktop-app/presenter.go
  - desktop-app/presenter_test.go
  - desktop-app/desktop_windows.go
  - desktop-app/desktop_linux.go
  - lib/features/remote/presentation/remote_screen.dart
  - lib/core/remote/remote_models.dart
tareas:
  - id: T1
    titulo: Reconocer el programa que está al frente y enviar su atajo para iniciar
    asignado: glender222
    hecha: true
    depende_de: null
  - id: T2
    titulo: Pantalla negra propia que funcione igual en todos los programas
    asignado: glender222
    hecha: true
    depende_de: null
  - id: T3
    titulo: Probar en PowerPoint, Google Slides, Canva y PDF, con videos
    asignado: null
    hecha: false
    depende_de: T1
  - id: T4
    titulo: "App: mostrar qué programa se está controlando"
    asignado: glender222
    hecha: true
    depende_de: null
  - id: T5
    titulo: Botón para reproducir y pausar videos
    asignado: glender222
    hecha: true
    depende_de: null
ramas_vinculadas: []
---

**Meta:** un solo control que sirva con lo que la gente usa para exponer, incluido reproducir y pausar videos.

**Estado:** hecho en la rama de PRO-14, que todavía no está en `main`. Falta T3.

**Cómo queda:** la laptop reconoce sola qué programa está al frente y presiona su atajo; nadie tiene que elegir nada. La app muestra qué programa controla. La pantalla negra es propia y funciona igual en todos. Los atajos de cada programa están en el README.

**Probado de verdad:** LibreOffice, PDF en Firefox y en Chromium, y VLC, en Linux. El programa de Windows abre y responde en Wine.

**Falta probar (T3):** Windows real con PowerPoint, Google Slides, Canva y Adobe Reader. El atajo para iniciar Canva sale de listas de terceros, y pausar videos dentro de Canva está sin confirmar.

**Límite conocido:** Chrome y Edge no tienen atajo para su modo «Presentar» en un PDF. Con F11 quedan a la vista su barra y las miniaturas; en Firefox o Adobe Reader se ve limpio.

Fuentes: [Google Slides](https://support.google.com/docs/answer/1696717?hl=en), [PowerPoint](https://support.microsoft.com/en-us/topic/use-keyboard-shortcuts-to-deliver-powerpoint-presentations-1524ffce-bd2a-45f4-9a7f-f18b992b93a0).
