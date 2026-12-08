---
id: PRO-2
tipo: bug
titulo: La app móvil se queda trabada si la conexión falla una vez
estado: en_curso
owner: glender222
modulos:
  - lib/core/remote/remote_client.dart
  - lib/features/remote/presentation/remote_screen.dart
  - lib/features/connect/presentation/connect_screen.dart
  - test/remote_protocol_test.dart
tareas:
  - id: T1
    titulo: Seguir reintentando con espera creciente cuando falla la reconexión
    asignado: glender222
    hecha: true
    depende_de: null
  - id: T2
    titulo: Probar caída y regreso del servidor
    asignado: glender222
    hecha: true
    depende_de: T1
  - id: T3
    titulo: Detectar una conexión muerta y mostrar si la laptop de verdad responde
    asignado: glender222
    hecha: true
    depende_de: null
  - id: T4
    titulo: Mantener la pantalla encendida y reconectar al desbloquear el celular
    asignado: glender222
    hecha: true
    depende_de: null
  - id: T5
    titulo: "Corregir el bloqueo: tras un fallo no se puede volver a escanear ni salir (hacer primero)"
    asignado: glender222
    hecha: true
    depende_de: null
ramas_vinculadas: []
---

**Estado:** resuelto en la rama de PRO-14, que todavía no está en `main`. Comprobado con la app real en un Android 16 emulado. Lo de iPhone sigue en PRO-4 T4.

**Qué pasaba** (comprobado con la interfaz real de la app, en una PC)
- Si el primer escaneo fallaba, los siguientes no hacían nada aunque todo funcionara. Solo servía cerrar y abrir la app.
- Tras un corte de 5 s, la app no volvía a conectar y el botón para escanear otra vez tampoco respondía.
- El celular mostraba «Conectado» y «✓» aunque no hubiera ninguna laptop conectada.
- Nada mantenía la pantalla encendida ni reaccionaba al desbloquear.

**Causa del bloqueo:** en `lib/core/remote/remote_client.dart` se esperaba `sink.close()`, que con `web_socket_channel` 3.0.3 nunca termina si el canal no llegó a conectar.

**Cómo queda:** reintenta sola sin límite, reconecta al desbloquear, muestra si la laptop de verdad responde y avisa si un toque no llegó.
