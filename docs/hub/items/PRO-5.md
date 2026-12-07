---
id: PRO-5
tipo: feature
titulo: Usar HTTPS/WSS con dominio propio
estado: propuesta
owner: glender222
modulos:
  - Makefile
  - desktop-app/main.go
  - laptop-receiver/Dockerfile
tareas:
  - id: T1
    titulo: Configurar dominio y certificado TLS en el servidor
    asignado: null
    hecha: false
    depende_de: null
  - id: T2
    titulo: Reemplazar la IP fija por una URL configurable en Makefile y main.go
    asignado: null
    hecha: false
    depende_de: T1
  - id: T3
    titulo: Verificar celular, escritorio y conector de Windows por WSS
    asignado: null
    hecha: false
    depende_de: T2
ramas_vinculadas: []
---
