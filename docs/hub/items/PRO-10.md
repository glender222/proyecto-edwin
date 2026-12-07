---
id: PRO-10
tipo: feature
titulo: Conectar el celular escaneando el QR con la cámara, sin instalar nada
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
    titulo: "App de escritorio: QR como enlace, confirmar la conexión y minimizarse sola"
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
    asignado: null
    hecha: false
    depende_de: null
  - id: T8
    titulo: Probar en un Android y un iPhone reales
    asignado: null
    hecha: false
    depende_de: T3
ramas_vinculadas: []
---

**Meta:** que alguien que nunca usó PresentaControl controle su presentación en segundos, solo con la cámara del celular.

**Flujo**
1. La laptop muestra el QR. El QR es un enlace `https://…/c#CLAVE` y la clave la genera la laptop.
2. La cámara normal del celular abre el enlace y aparece el control en el navegador (Android y iPhone).
3. La laptop confirma «Celular conectado» y la ventana se minimiza sola.

**Diseño propuesto (pendiente de aprobar)**
- La sala se deriva de la clave, así que el servidor no guarda nada: si se reinicia, todos se reconectan solos.
- La laptop guarda la lista de celulares admitidos. El QR se cierra al entrar el primero, para que nadie del público tome el control.
- El celular solo confirma un toque cuando la laptop responde que presionó la tecla.
- El servidor revisa cada 4 s que las conexiones sigan vivas.
- Página HTML propia (unos 2 KB comprimida) en lugar de Flutter web (unos 2,9 MB).
- El QR y las apps actuales siguen funcionando durante el cambio.

**Medido en un prototipo** (navegador emulado, con la latencia real de 157 ms)
- Del enlace a «Listo»: 1,1 s.
- Del toque a la tecla: 160 ms.
- Servidor reiniciado: vuelve solo en 1,5 s.
- Celular 5 s sin red: vuelve solo en 3,5 s.

Falta probar en celulares reales (T8).

**Orden:** después de PRO-1 (mismo `server.mjs`) y de PRO-5 (sin HTTPS el navegador no deja mantener la pantalla encendida). La T3 resuelve también lo principal de PRO-3.
