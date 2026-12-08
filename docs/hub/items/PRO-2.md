---
id: PRO-2
tipo: bug
titulo: La app móvil se queda trabada si la conexión falla una vez
estado: propuesta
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
    hecha: false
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

**Prioridad 1.** Es lo que más rompe el flujo de controlar la presentación.

**Qué pasa hoy** (comprobado con la interfaz real de la app, en una PC)
- Si el primer escaneo falla, los siguientes no hacen nada aunque todo funcione. Solo sirve cerrar y abrir la app.
- Tras un corte de 5 s, la app no vuelve a conectar y el botón para escanear otra vez tampoco responde.
- El celular muestra «Conectado» y «✓» aunque no haya ninguna laptop conectada.

**Visto en el código, sin probar en un celular:** nada mantiene la pantalla encendida ni reacciona al desbloquear.

**Causa del bloqueo:** en `lib/core/remote/remote_client.dart`, `_closeChannel()` espera `sink.close()`, que con `web_socket_channel` 3.0.3 nunca termina si el canal no llegó a conectar.

**Cómo debe quedar:** reintenta sola sin límite, reconecta al desbloquear, muestra si la laptop de verdad responde y solo pone «✓» cuando la laptop presionó la tecla (necesita PRO-1 T5 y PRO-3 T4).
