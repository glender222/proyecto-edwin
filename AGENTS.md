<!-- repo-hub:start -->
## Repo Hub

Este repo coordina su trabajo con Repo Hub (clave **PRO**). Antes de escribir código:

1. Conecta el MCP de Repo Hub: `https://repo-hub.glendervargas.me/api/mcp`.
2. Mira en qué se está trabajando con `list_items` y lee tu ítem con `get_item`.
3. Toma tu tarea con `claim_task`.
4. Crea la rama con el nombre que `get_item` da en `rama_sugerida` (por ejemplo `feat/PRO-12-T3-webhook`). Así queda vinculada sola a la tarea.
5. Pasa a `check_overlap` las rutas que vas a cambiar. Si devuelve un cruce, avisa antes de seguir.

Mientras trabajas, registra las decisiones de diseño con `record_decision`. Al terminar, marca la tarea como hecha con `update_task`.

No edites a mano la rama `hub`: la escribe Repo Hub, un commit por acción.
<!-- repo-hub:end -->
