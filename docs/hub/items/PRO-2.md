---
id: PRO-2
tipo: bug
titulo: La app móvil deja de reconectar tras el primer intento fallido
estado: propuesta
owner: glender222
modulos:
  - lib/core/remote/remote_client.dart
  - test/remote_protocol_test.dart
tareas:
  - id: T1
    titulo: Seguir reintentando con espera creciente cuando falla la reconexión
    asignado: null
    hecha: false
    depende_de: null
  - id: T2
    titulo: Probar caída y regreso del servidor
    asignado: null
    hecha: false
    depende_de: T1
  - id: T3
    titulo: Detectar una conexión muerta y mostrar si la laptop de verdad responde
    asignado: null
    hecha: false
    depende_de: null
  - id: T4
    titulo: Mantener la pantalla encendida y reconectar al desbloquear el celular
    asignado: null
    hecha: false
    depende_de: null
ramas_vinculadas: []
---
