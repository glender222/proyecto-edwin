---
id: DEC-3
item: PRO-12
titulo: La laptop usa el atajo propio de cada programa
autor: glender222
fecha: 2026-12-07
---

## Contexto

F5 y B solo sirven en algunos programas: F5 recarga la página en un navegador y B no pone la pantalla en negro en Canva. Tampoco hay una tecla común para los videos.

## Decisión

El programa de la laptop mira qué ventana está al frente y presiona el atajo que ese programa entiende. La lista está en desktop-app/presenter.go. Si no lo reconoce, para los videos usa la tecla multimedia, que no mueve diapositivas. La pantalla negra es una ventana propia que tapa todas las pantallas sin quitarle el foco a la presentación, y se quita sola si el ponente sale.
