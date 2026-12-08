---
id: PRO-14
tipo: feature
titulo: Conectar con un código de 6 números
estado: en_curso
owner: glender222
modulos:
  - laptop-receiver/server.mjs
  - laptop-receiver/test/server.test.mjs
  - laptop-receiver/public
  - desktop-app
  - lib/features
  - lib/core
  - lib/app
  - test
  - android/app/src/main/kotlin/com/glender/slideqr/MainActivity.kt
  - README.md
tareas:
  - id: T1
    titulo: "Servidor: entrar con el código, un celular a la vez y límite de intentos"
    asignado: glender222
    hecha: true
    depende_de: null
  - id: T2
    titulo: "Laptop: código en grande, que se oculta al conectar, y botón «Nuevo ponente»"
    asignado: glender222
    hecha: true
    depende_de: T1
  - id: T3
    titulo: "App: escribir el código y volver sola a la presentación"
    asignado: glender222
    hecha: true
    depende_de: T1
  - id: T4
    titulo: Probar en un Windows real con PowerPoint, Canva y Google Slides, y con un celular físico
    asignado: null
    hecha: false
    depende_de: T3
ramas_vinculadas: []
---

**Meta:** el ponente escribe 6 números en la app y ya controla la presentación desde el escenario.

**Cómo funciona**
1. La laptop que proyecta muestra un código grande.
2. El ponente lo escribe en la app. El código desaparece de la pantalla y nadie más puede entrar con él.
3. Si se corta la red o se cierra la app, vuelve sola, sin escribir el código otra vez.
4. Para el siguiente, quien maneja la laptop pulsa «Nuevo ponente».

Incluye lo que hace falta para que sea confiable en vivo: PRO-1 (T1, T2, T4 y T5), PRO-2, PRO-3 y PRO-12.

**Estado:** T1, T2 y T3 están hechas en la rama local, sin subir todavía. Probado de punta a punta con la app en un Android 16 emulado, el servidor y el programa de Linux moviendo una presentación de LibreOffice.

**Al publicarlo:** primero el servidor, después el programa y la app. El servidor nuevo acepta el programa y la app anteriores; el servidor anterior no reconoce el código de 6 números.
