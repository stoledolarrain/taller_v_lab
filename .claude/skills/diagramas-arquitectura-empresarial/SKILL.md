---
name: diagramas-arquitectura-empresarial
description: >-
  Use this skill when the user asks to design, generate, or export high-level enterprise architecture diagrams, network topologies, multi-tier infrastructure maps, service integration layers, or business process mappings, and save them as JPG/PNG images in a dedicated project folder.
---

# Generador de Diagramas de Arquitectura Empresarial (Multi-Tier & JPG Export)

Disena y renderiza diagramas arquitectonicos multi-capa (TOGAF / C4 / Redes) exportados como **JPG/PNG** de alta resolucion.

## Procedimiento
1. **Crear carpeta del proyecto** (ej. `02_Tecnologia_Operativa/proyectos/<nombre_proyecto>/`):
   - `diagrama_arquitectura.html`: Lienzo SVG/HTML5 autosuficiente.
   - `diagrama_arquitectura.jpg`: Imagen final de alta definicion.
   - `especificaciones.md` y `metadata.json`.
2. **Generar lienzo HTML5/SVG**: Organizar en 5 capas (Red Externa, Red Interna, Computo/ERP/OT, Integracion, Negocio), con iconos vectoriales, flujos etiquetados y tablas alineadas. Consultar [references/capas-y-estilos.md](references/capas-y-estilos.md) y [references/plantilla-diagrama.html](references/plantilla-diagrama.html) al construir el lienzo.
3. **Exportar a JPG**:
   - **Playwright MCP**: Abrir `file:///...diagrama_arquitectura.html` con viewport `1920x1080` o `2560x1440` y capturar JPG.
   - **Script Python (opcional)**: Playwright/Selenium si se requiere exportacion masiva. Ver [references/guia-generacion-jpg.md](references/guia-generacion-jpg.md).
