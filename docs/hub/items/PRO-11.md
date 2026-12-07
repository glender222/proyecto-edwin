---
id: PRO-11
tipo: feature
titulo: Recordar la laptop para no volver a escanear
estado: propuesta
owner: glender222
modulos:
  - desktop-app/protocol.go
  - laptop-receiver/public/control.html
  - lib/core/remote/remote_client.dart
tareas:
  - id: T1
    titulo: "Laptop: opción «Es mi laptop» que guarda su clave (apagada por defecto)"
    asignado: null
    hecha: false
    depende_de: null
  - id: T2
    titulo: "Celular: conectarse solo a la última laptop al abrir"
    asignado: null
    hecha: false
    depende_de: T1
  - id: T3
    titulo: Botón para olvidar los celulares guardados
    asignado: null
    hecha: false
    depende_de: T1
ramas_vinculadas: []
---

**Meta:** la segunda vez, abrir la app y controlar, sin escanear.

Solo conviene en la laptop propia. En una PC compartida (aula, laboratorio), recordar celulares permitiría que alguien controle la exposición del siguiente, por eso la opción va apagada por defecto.

**Orden:** después de PRO-1 T5, porque usa la misma capacidad de la laptop para reabrir su sala. No depende de PRO-10.
